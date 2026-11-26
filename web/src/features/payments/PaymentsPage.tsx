import { Ban, Banknote, CheckCircle2, Lock } from "lucide-react";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { byId, useRecords, useStudioId } from "../studio/model";
import type { MemberPass, Payment } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { callFunction, COUNTER_FUNCTION_ID, FunctionError } from "../../lib/blocks/functions";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { maskPhone } from "../members/memberRules";
import { toDateInput } from "../schedule/scheduling";
import { taka } from "../sell/saleRules";
import { daysOverdue, dueList, income } from "./dueRules";
import { PaperDateField } from "../../shared/ui/PaperDateField";
import { MethodPicker } from "../sell/MethodPicker";
import { cleanTrx, methodProblem } from "../sell/methodRules";

type PaymentRow = Payment & WithId;
type PassRow = MemberPass & WithId;

const ERRORS: Record<string, TranslationKey> = {
  promise_needed: "sell.error.promise",
  bad_amount: "payments.error.amount",
  reason_needed: "payments.error.reason",
  owner_only: "payments.error.ownerOnly",
  already_voided: "payments.error.alreadyVoided",
  day_closed: "payments.error.dayClosed",
  refund_no_void: "payments.error.refundNoVoid",
  trx_needed: "method.error.needed",
  trx_bad: "method.error.bad",
  trx_used: "method.error.used",
  bad_method: "method.error.method",
  future_date: "paper.error.future",
  backdate_owner_only: "paper.error.ownerOnly",
  too_old: "paper.error.tooOld",
  bad_date: "paper.error.bad",
  network: "staff.error.network",
  pending: "ui.error.pending"
};
const errorText = (t: (key: TranslationKey) => string, caught: unknown) => t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown");

// Money in, and money still owed. The owner sees every payment and can void one with a reason;
// the front desk sees the payments they took. Both see the due list and take instalments.
export function PaymentsPage() {
  const { t, language } = useT();
  const { roles } = useAppRoles();
  const isOwner = hasAnyRole(roles, ["owner"]);
  const me = useMyStudio();
  const [day, setDay] = useState(() => toDateInput(new Date()));
  const [voiding, setVoiding] = useState<PaymentRow | null>(null);
  const [collecting, setCollecting] = useState<PassRow | null>(null);
  const payments = useRecords("payment");
  const passes = useRecords("memberPass").data ?? [];
  const members = byId(useRecords("member").data);
  const staff = byId(useRecords("staff").data);
  const passTypes = byId(useRecords("passType").data);
  const time = (iso: string) => new Date(iso).toLocaleTimeString(dateLocale(language), { hour: "numeric", minute: "2-digit" });
  const date = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" });

  const rows = useMemo(() => (payments.data ?? [])
    .filter((p) => toDateInput(new Date(p.receivedAt)) === day && (isOwner || p.receivedByStaffId === me?.staffId))
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)), [payments.data, day, isOwner, me?.staffId]);
  const dues = dueList(passes);
  const now = Date.now();

  return (
    <section>
      <PageHeader title={t("nav.payments")} subtitle={isOwner ? t("payments.subtitle.owner") : t("payments.subtitle.desk")} help={t("help.payments")} />

      <div className="panel payments-day">
        <div className="payments-day-bar">
          <FormField label={t("payments.day")} type="date" value={day} max={toDateInput(new Date())} onChange={(e) => setDay(e.target.value || toDateInput(new Date()))} />
          <p className="payments-total">{t("payments.income")} <b className="tabular">{taka(income(rows))}</b></p>
        </div>
        {rows.length === 0 && !payments.isLoading ? <p className="muted">{t("payments.none")}</p> : (
          <DataTable
            rows={rows}
            columns={[
              { key: "receipt", detailed: true, header: t("payments.col.receipt"), render: (p) => <span className="tabular">{p.receiptNo}</span> },
              { key: "time", header: t("payments.col.time"), render: (p) => time(p.receivedAt) },
              { key: "member", header: t("members.col.name"), render: (p) => members.get(p.memberId)?.fullName ?? "—" },
              { key: "amount", header: t("payments.col.amount"), render: (p) => <span className={`tabular ${p.status === "voided" ? "voided" : ""} ${p.amount < 0 ? "refund-amount" : ""}`}>{p.amount < 0 ? `−${taka(-p.amount)}` : taka(p.amount)}</span> },
              { key: "method", header: t("sell.method"), render: (p) => <span>{t(`method.${p.method || "cash"}` as TranslationKey)}{p.trxId ? <small className="muted-text tabular"> · {p.trxId}</small> : null}</span> },
              { key: "by", detailed: true, header: t("payments.col.by"), render: (p) => staff.get(p.receivedByStaffId)?.fullName ?? "—" },
              { key: "status", header: t("staff.col.status"), render: (p) => p.status === "voided"
                ? <span className="pill pill-neutral" title={p.voidReason}>{t("payments.voided")}: {p.voidReason}</span>
                : p.kind === "refund" ? <span className="pill pill-bad" title={p.note ?? ""}>{t("payments.refund")}: {p.note}</span>
                : p.kind === "freeze-fee" ? <span className="pill pill-info">{t("payments.freezeFee")}</span>
                : p.kind === "upgrade" ? <span className="pill pill-good" title={p.note ?? ""}>{t("payments.upgrade")}</span>
                : <span className="pill pill-good">{t("payments.paid")}</span> },
              { key: "late", header: "", render: (p) => p.backdated ? <span className="pill pill-warn" title={p.enteredAt ? t("paper.enteredAt", { when: date(p.enteredAt) + " " + time(p.enteredAt) }) : ""}>{t("paper.pill")}</span> : null },
              ...(isOwner ? [{ key: "void", header: "", render: (p: PaymentRow) => p.status === "voided" || p.kind === "refund" ? null : p.cashDayId ? (
                <span className="muted-text" title={t("payments.lockedHint")}><Lock size={14} aria-hidden="true" /> {t("payments.locked")}</span>
              ) : (
                <button className="link-button" onClick={() => setVoiding(p)}><Ban size={14} aria-hidden="true" /> {t("payments.void")}</button>
              ) }] : [])
            ]}
          />
        )}
      </div>

      <h2 className="payments-sub">{t("payments.dues.title")}</h2>
      {dues.length === 0 ? <EmptyState icon={<CheckCircle2 size={28} />} title={t("payments.dues.none")} description={t("payments.dues.noneText")} /> : (
        <DataTable
          rows={dues}
          columns={[
            { key: "member", header: t("members.col.name"), render: (p) => {
              const m = members.get(p.memberId);
              return <span><strong>{m?.fullName ?? "—"}</strong> <span className="muted-text">{m ? maskPhone(m.phone) : ""}</span></span>;
            } },
            { key: "pass", header: t("passes.col.name"), render: (p) => passTypes.get(p.passTypeId)?.name ?? "—" },
            { key: "due", header: t("payments.dues.amount"), render: (p) => <strong className="tabular">{taka(p.due)}</strong> },
            { key: "promised", header: t("payments.dues.promised"), render: (p) => {
              const late = daysOverdue(p.promisedDate, now);
              return p.promisedDate
                ? <span className={late ? "due-late" : ""}>{date(p.promisedDate)}{late ? ` · ${t("payments.dues.late", { days: late })}` : ""}</span>
                : "—";
            } },
            { key: "take", header: "", render: (p) => <button className="primary-button" onClick={() => setCollecting(p)}><Banknote size={14} aria-hidden="true" /> {t("payments.take")}</button> }
          ]}
        />
      )}

      {voiding ? <VoidDialog payment={voiding} memberName={members.get(voiding.memberId)?.fullName ?? ""} onClose={() => setVoiding(null)} /> : null}
      {collecting ? <CollectDialog pass={collecting} memberName={members.get(collecting.memberId)?.fullName ?? ""} phone={members.get(collecting.memberId)?.phone ?? ""} onClose={() => setCollecting(null)} /> : null}
    </section>
  );
}

function VoidDialog({ payment, memberName, onClose }: { payment: PaymentRow; memberName: string; onClose: () => void }) {
  const { t } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (reason.trim().length < 3) { setError(t("payments.error.reason")); return; }
    setBusy(true);
    try {
      await callFunction(COUNTER_FUNCTION_ID, "void", { paymentId: payment.itemId, reason: reason.trim() });
      await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
      onClose();
    } catch (caught) {
      setError(errorText(t, caught));
      setBusy(false);
    }
  }

  return (
    <Modal title={t("payments.voidTitle", { receipt: payment.receiptNo })} onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        <p className="full">{t("payments.voidText", { amount: taka(payment.amount), name: memberName })}</p>
        <FormField label={t("payments.voidReason")} required value={reason} onChange={(e) => setReason(e.target.value)} />
        {error ? <Alert tone="error">{error}</Alert> : null}
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onClose}>{t("ui.cancel")}</button>
          <button className="primary-button danger" disabled={busy}>{t("payments.void")}</button>
        </div>
      </form>
    </Modal>
  );
}

function CollectDialog({ pass, memberName, phone, onClose }: { pass: PassRow; memberName: string; phone: string; onClose: () => void }) {
  const { t } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const [amount, setAmount] = useState(pass.due);
  const [promisedDate, setPromisedDate] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [receipt, setReceipt] = useState<string | undefined>();
  const [paperAt, setPaperAt] = useState<string | undefined>();
  const [method, setMethod] = useState("cash");
  const [trxId, setTrxId] = useState("");
  const { roles } = useAppRoles();
  const left = pass.due - amount;

  function review(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    if (!Number.isInteger(amount) || amount <= 0 || amount > pass.due) { setError(t("payments.error.amount")); return; }
    if (left > 0 && !promisedDate) { setError(t("sell.error.promise")); return; }
    const wrongTrx = methodProblem(method, trxId);
    if (wrongTrx) { setError(t(ERRORS[wrongTrx] ?? "staff.error.unknown")); return; }
    setConfirming(true);
  }

  async function save() {
    setBusy(true);
    try {
      const result = await callFunction<{ receiptNo: string }>(COUNTER_FUNCTION_ID, "pay", {
        memberPassId: pass.itemId, amount, promisedDate: left > 0 ? new Date(`${promisedDate}T12:00:00`).toISOString() : undefined, at: paperAt,
        method, trxId: method === "cash" ? undefined : cleanTrx(trxId)
      });
      await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
      setReceipt(result.receiptNo);
    } catch (caught) {
      setError(errorText(t, caught));
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={t("payments.takeTitle", { name: memberName })} onClose={onClose}>
      {receipt ? (
        <div className="form-grid" role="status">
          <p className="full"><strong>{t("sell.done.title", { receipt })}</strong> · {t("payments.taken", { amount: taka(amount) })}</p>
          <div className="form-actions"><button className="primary-button" onClick={onClose}>{t("import.close")}</button></div>
        </div>
      ) : (
        <form className="form-grid" onSubmit={review}>
          <p className="full">{t("payments.owes", { due: taka(pass.due) })}</p>
          <FormField label={t("sell.paidNow")} type="number" value={amount} onChange={(e) => setAmount(e.target.value === "" ? 0 : Number(e.target.value))} />
          {left > 0 ? <FormField label={t("sell.promisedDate", { due: taka(left) })} type="date" required min={toDateInput(new Date())} value={promisedDate} onChange={(e) => setPromisedDate(e.target.value)} /> : null}
          <MethodPicker method={method} trxId={trxId} onMethod={(m) => { setMethod(m); setConfirming(false); }} onTrx={(v) => { setTrxId(v); setConfirming(false); }} />
          <PaperDateField isOwner={hasAnyRole(roles, ["owner"])} onChange={(at) => { setPaperAt(at); setConfirming(false); }} />
          {error ? <Alert tone="error">{error}</Alert> : null}
          {confirming ? (
            <div className="sell-confirm full" role="alertdialog" aria-label={t("sell.confirmTitle")}>
              <p>{method === "cash" ? t("payments.confirm", { amount: taka(amount), name: memberName, phone: maskPhone(phone) })
                : t("payments.confirmMethod", { amount: taka(amount), method: t(`method.${method}` as TranslationKey), trx: cleanTrx(trxId) || "—", name: memberName, phone: maskPhone(phone) })}</p>
              {paperAt ? <p className="paper-note">{t("paper.confirm", { when: new Date(paperAt).toLocaleString() })}</p> : null}
              <div className="form-actions">
                <button type="button" className="icon-button" disabled={busy} onClick={() => setConfirming(false)}>{t("sell.edit")}</button>
                <button type="button" className="primary-button" disabled={busy} onClick={() => void save()}>{busy ? t("sell.saving") : t("sell.yes")}</button>
              </div>
            </div>
          ) : (
            <div className="form-actions">
              <button type="button" className="icon-button" onClick={onClose}>{t("ui.cancel")}</button>
              <button className="primary-button">{t("sell.review")}</button>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}
