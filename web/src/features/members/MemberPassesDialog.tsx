import { RotateCcw, Snowflake } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { FormField } from "../../shared/ui/FormField";
import { byId, useRecords, useStudioId } from "../studio/model";
import type { Member, MemberPass } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { callFunction, COUNTER_FUNCTION_ID, FunctionError } from "../../lib/blocks/functions";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { taka } from "../sell/saleRules";

type PassRow = MemberPass & WithId;
type Action = { kind: "freeze" | "refund"; pass: PassRow };

const DAY = 86_400_000;
const ERRORS: Record<string, TranslationKey> = {
  freeze_not_allowed: "freeze.error.notAllowed",
  already_frozen: "freeze.error.already",
  not_running: "freeze.error.notRunning",
  bad_days: "freeze.error.days",
  reason_needed: "refund.error.reason",
  bad_amount: "refund.error.amount",
  owner_only: "refund.error.ownerOnly",
  network: "staff.error.network"
};

/** running | frozen | ended | cancelled, for the pill. */
export function passState(p: MemberPass, now: number): "running" | "frozen" | "ended" | "cancelled" | "future" {
  if (p.status === "cancelled") return "cancelled";
  if (p.frozenFrom && p.frozenUntil && Date.parse(p.frozenFrom) <= now && Date.parse(p.frozenUntil) > now) return "frozen";
  if (Date.parse(p.endDate) < now) return "ended";
  if (Date.parse(p.startDate) > now) return "future";
  return "running";
}

// One member's passes (FR-PAS-04, FR-PAY-05): freeze a running pass for some days (the front
// desk or the owner), or pay money back (the owner only), optionally ending the pass today.
// The counter function checks every rule again and writes the log.
export function MemberPassesDialog({ member, onClose }: { member: Member & WithId; onClose: () => void }) {
  const { t, language } = useT();
  const { roles } = useAppRoles();
  const isOwner = hasAnyRole(roles, ["owner"]);
  const types = byId(useRecords("passType").data);
  const passes = (useRecords("memberPass").data ?? [])
    .filter((p) => p.memberId === member.itemId && p.status !== "archived" && p.status !== "voided")
    .sort((a, b) => b.endDate.localeCompare(a.endDate));
  const [action, setAction] = useState<Action | undefined>();
  const [done, setDone] = useState<string | undefined>();
  const now = Date.now();
  const date = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" });

  return (
    <Modal title={t("memberPasses.title", { name: member.fullName })} onClose={onClose}>
      <div className="member-passes">
        {done ? <Alert tone="info">{done}</Alert> : null}
        {passes.length === 0 ? <p className="muted-text">{t("memberPasses.none")}</p> : (
          <ul className="member-pass-list">
            {passes.map((p) => {
              const type = types.get(p.passTypeId);
              const state = passState(p, now);
              const canFreeze = Boolean(type?.allowFreeze) && state === "running";
              const canRefund = isOwner && p.paid > 0 && state !== "cancelled";
              return (
                <li key={p.itemId} className={`member-pass is-${state}`}>
                  <div className="member-pass-head">
                    <strong>{type?.name ?? "—"}</strong>
                    <span className={`pill ${state === "running" ? "pill-good" : state === "frozen" ? "pill-info" : state === "cancelled" ? "pill-bad" : "pill-neutral"}`}>
                      {state === "frozen" && p.frozenUntil ? t("memberPasses.frozenUntil", { date: date(p.frozenUntil) }) : t(`memberPasses.state.${state}` as TranslationKey)}
                    </span>
                  </div>
                  <p className="muted-text">
                    {date(p.startDate)} – {date(p.endDate)} · {t("memberPasses.paid", { paid: taka(p.paid) })}{p.due > 0 ? ` · ${t("memberPasses.due", { due: taka(p.due) })}` : ""}
                    {p.frozenDays ? ` · ${t("memberPasses.frozenDays", { days: p.frozenDays, max: type?.maxFreezeDays ?? 0 })}` : ""}
                  </p>
                  {action?.pass.itemId === p.itemId ? (
                    action.kind === "freeze"
                      ? <FreezeForm pass={p} maxDays={(type?.maxFreezeDays ?? 0) - (p.frozenDays ?? 0)} fee={type?.freezeFee ?? 0} memberName={member.fullName} passName={type?.name ?? ""} date={date}
                          onCancel={() => setAction(undefined)} onDone={(text) => { setAction(undefined); setDone(text); }} />
                      : <RefundForm pass={p} memberName={member.fullName} onCancel={() => setAction(undefined)} onDone={(text) => { setAction(undefined); setDone(text); }} />
                  ) : (canFreeze || canRefund) ? (
                    <div className="form-actions member-pass-actions">
                      {canFreeze ? <button type="button" className="icon-button" onClick={() => { setDone(undefined); setAction({ kind: "freeze", pass: p }); }}><Snowflake size={14} aria-hidden="true" /> {t("freeze.button")}</button> : null}
                      {canRefund ? <button type="button" className="icon-button" onClick={() => { setDone(undefined); setAction({ kind: "refund", pass: p }); }}><RotateCcw size={14} aria-hidden="true" /> {t("refund.button")}</button> : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
        <div className="form-actions"><button type="button" className="icon-button" onClick={onClose}>{t("import.close")}</button></div>
      </div>
    </Modal>
  );
}

function useSave() {
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  return async <T,>(path: string, body: Record<string, unknown>) => {
    const result = await callFunction<T>(COUNTER_FUNCTION_ID, path, body);
    await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
    return result;
  };
}

function FreezeForm({ pass, maxDays, fee, memberName, passName, date, onCancel, onDone }: {
  pass: PassRow; maxDays: number; fee: number; memberName: string; passName: string;
  date: (iso: string) => string; onCancel: () => void; onDone: (text: string) => void;
}) {
  const { t } = useT();
  const save = useSave();
  const [days, setDays] = useState(Math.min(7, Math.max(1, maxDays)));
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const newEnd = new Date(Date.parse(pass.endDate) + days * DAY).toISOString();

  function review(event: FormEvent) {
    event.preventDefault();
    if (!Number.isInteger(days) || days < 1 || days > maxDays) { setError(t("freeze.error.days", { max: maxDays })); return; }
    setError(undefined);
    setConfirming(true);
  }

  async function go() {
    setBusy(true);
    try {
      const r = await save<{ endDate: string; receiptNo: string }>("freeze", { memberPassId: pass.itemId, days });
      onDone(t("freeze.done", { name: memberName, days, date: date(r.endDate) }) + (r.receiptNo ? ` ${t("freeze.doneFee", { fee: taka(fee), receipt: r.receiptNo })}` : ""));
    } catch (caught) {
      setError(t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown", { max: maxDays }));
      setConfirming(false);
      setBusy(false);
    }
  }

  return (
    <form className="member-pass-form" onSubmit={review}>
      <FormField label={t("freeze.days", { max: maxDays })} type="number" min={1} max={maxDays} value={days} onChange={(e) => { setDays(e.target.value === "" ? 0 : Number(e.target.value)); setConfirming(false); }} />
      <p className="muted-text small-text">{fee > 0 ? t("freeze.feeNote", { fee: taka(fee) }) : t("freeze.noFee")}</p>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {confirming ? (
        <div className="sell-confirm" role="alertdialog" aria-label={t("sell.confirmTitle")}>
          <p>{t("freeze.confirm", { name: memberName, pass: passName, days, from: date(pass.endDate), to: date(newEnd) })}{fee > 0 ? ` ${t("freeze.confirmFee", { fee: taka(fee) })}` : ""}</p>
          <div className="form-actions">
            <button type="button" className="icon-button" disabled={busy} onClick={() => setConfirming(false)}>{t("sell.edit")}</button>
            <button type="button" className="primary-button" disabled={busy} onClick={() => void go()}>{busy ? t("sell.saving") : t("freeze.yes")}</button>
          </div>
        </div>
      ) : (
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onCancel}>{t("ui.cancel")}</button>
          <button className="primary-button">{t("sell.review")}</button>
        </div>
      )}
    </form>
  );
}

function RefundForm({ pass, memberName, onCancel, onDone }: { pass: PassRow; memberName: string; onCancel: () => void; onDone: (text: string) => void }) {
  const { t } = useT();
  const save = useSave();
  const [amount, setAmount] = useState(pass.paid);
  const [reason, setReason] = useState("");
  const [endPass, setEndPass] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();

  function review(event: FormEvent) {
    event.preventDefault();
    if (!Number.isInteger(amount) || amount <= 0 || amount > pass.paid) { setError(t("refund.error.amount", { max: taka(pass.paid) })); return; }
    if (reason.trim().length < 3) { setError(t("refund.error.reason")); return; }
    setError(undefined);
    setConfirming(true);
  }

  async function go() {
    setBusy(true);
    try {
      const r = await save<{ receiptNo: string }>("refund", { memberPassId: pass.itemId, amount, reason: reason.trim(), endPass });
      onDone(t("refund.done", { amount: taka(amount), name: memberName, receipt: r.receiptNo }) + (endPass ? ` ${t("refund.doneEnded")}` : ""));
    } catch (caught) {
      setError(t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown", { max: taka(pass.paid) }));
      setConfirming(false);
      setBusy(false);
    }
  }

  return (
    <form className="member-pass-form" onSubmit={review}>
      <FormField label={t("refund.amount", { max: taka(pass.paid) })} type="number" min={1} max={pass.paid} value={amount} onChange={(e) => { setAmount(e.target.value === "" ? 0 : Number(e.target.value)); setConfirming(false); }} />
      <FormField label={t("refund.reason")} required value={reason} onChange={(e) => { setReason(e.target.value); setConfirming(false); }} />
      <label className="check-field"><input type="checkbox" checked={endPass} onChange={(e) => { setEndPass(e.target.checked); setConfirming(false); }} /><span>{t("refund.endPass")}</span></label>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {confirming ? (
        <div className="sell-confirm" role="alertdialog" aria-label={t("sell.confirmTitle")}>
          <p>{t("refund.confirm", { amount: taka(amount), name: memberName, reason: reason.trim() })}{endPass ? ` ${t("refund.confirmEnd")}` : ""}</p>
          <div className="form-actions">
            <button type="button" className="icon-button" disabled={busy} onClick={() => setConfirming(false)}>{t("sell.edit")}</button>
            <button type="button" className="primary-button danger" disabled={busy} onClick={() => void go()}>{busy ? t("sell.saving") : t("refund.yes")}</button>
          </div>
        </div>
      ) : (
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onCancel}>{t("ui.cancel")}</button>
          <button className="primary-button">{t("sell.review")}</button>
        </div>
      )}
    </form>
  );
}
