import { CheckCircle2, Lock } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { FormField } from "../../shared/ui/FormField";
import { Alert } from "../../shared/ui/Alert";
import { byId, useRecords, useStudioId } from "../studio/model";
import { callFunction, COUNTER_FUNCTION_ID, FunctionError } from "../../lib/blocks/functions";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { taka } from "../sell/saleRules";
import { openCash, signedTaka } from "./cashRules";

const ERRORS: Record<string, TranslationKey> = {
  reason_needed: "cash.error.reason",
  bad_amount: "cash.error.amount",
  nothing_to_close: "cash.error.nothing",
  network: "staff.error.network",
  pending: "ui.error.pending"
};

type Closed = { expected: number; counted: number; difference: number; payments: number };

// End of day (FR-PAY-04, BR-13): each person counts the cash in hand and hands it over. The app
// shows what it expects (their payments since their last close); a difference needs a reason.
// After the close those payments are locked: they can't be voided any more.
export function CashPage() {
  const { t, language } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const me = useMyStudio();
  const { roles } = useAppRoles();
  const isOwner = hasAnyRole(roles, ["owner"]);
  const payments = useRecords("payment").data ?? [];
  const staff = byId(useRecords("staff").data);
  const days = (useRecords("cashDay").data ?? [])
    .filter((d) => isOwner || d.staffId === me?.staffId)
    .sort((a, b) => b.closedAt.localeCompare(a.closedAt));
  const open = openCash(payments, me?.staffId ?? "");
  const [counted, setCounted] = useState("");
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [closed, setClosed] = useState<Closed | undefined>();
  const amount = counted === "" ? NaN : Number(counted);
  const difference = Number.isFinite(amount) ? amount - open.expected : 0;
  const when = (iso: string) => new Date(iso).toLocaleString(dateLocale(language), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  function review(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    if (!Number.isInteger(amount) || amount < 0) { setError(t("cash.error.amount")); return; }
    if (difference !== 0 && note.trim().length < 3) { setError(t("cash.error.reason")); return; }
    setConfirming(true);
  }

  async function save() {
    setBusy(true);
    try {
      setClosed(await callFunction<Closed>(COUNTER_FUNCTION_ID, "closeday", { counted: amount, note: note.trim() || undefined }));
      await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
      setCounted(""); setNote("");
    } catch (caught) {
      setError(t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown"));
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <section className="cash">
      <PageHeader title={t("nav.cash")} subtitle={t("cash.subtitle")} help={t("help.cash")} />

      {closed ? (
        <div className="panel sell-done" role="status">
          <CheckCircle2 size={40} aria-hidden="true" />
          <h2>{t("cash.done.title")}</h2>
          <p>{t("cash.done.text", { counted: taka(closed.counted), count: closed.payments })}</p>
          {closed.difference !== 0 ? <p className="cash-diff bad">{t("cash.done.diff", { diff: signedTaka(closed.difference) })}</p> : null}
          <button className="primary-button" onClick={() => setClosed(undefined)}>{t("import.close")}</button>
        </div>
      ) : (
        <form className="panel cash-close" onSubmit={review}>
          <h3>{t("cash.mine")}</h3>
          <p className="cash-expected">{t("cash.expected")} <b className="tabular">{taka(open.expected)}</b></p>
          <p className="muted-text">{open.count ? t("cash.openCount", { count: open.count }) : t("cash.openNone")}</p>
          {open.addedLater ? <p className="paper-note">{t("paper.cashLine", { amount: taka(open.addedLater) })}</p> : null}
          <div className="form-grid">
            <FormField label={t("cash.counted")} type="number" min={0} value={counted} onChange={(e) => { setCounted(e.target.value); setConfirming(false); }} />
            {counted !== "" && Number.isFinite(amount) ? (
              <p className={`cash-diff ${difference === 0 ? "good" : "bad"}`} aria-live="polite">
                {difference === 0 ? t("cash.match") : t(difference < 0 ? "cash.short" : "cash.over", { diff: taka(Math.abs(difference)) })}
              </p>
            ) : null}
            {difference !== 0 && counted !== "" ? <FormField label={t("cash.reason")} required value={note} onChange={(e) => setNote(e.target.value)} /> : null}
          </div>
          {error ? <Alert tone="error">{error}</Alert> : null}
          {confirming ? (
            <div className="sell-confirm" role="alertdialog" aria-label={t("sell.confirmTitle")}>
              <p>{t("cash.confirm", { counted: taka(amount), expected: taka(open.expected) })}</p>
              <div className="form-actions">
                <button type="button" className="icon-button" disabled={busy} onClick={() => setConfirming(false)}>{t("sell.edit")}</button>
                <button type="button" className="primary-button" disabled={busy} onClick={() => void save()}>{busy ? t("sell.saving") : t("cash.yes")}</button>
              </div>
            </div>
          ) : (
            <div className="form-actions"><button className="primary-button" disabled={counted === ""}><Lock size={16} aria-hidden="true" /> {t("cash.close")}</button></div>
          )}
        </form>
      )}

      <h2 className="payments-sub">{isOwner ? t("cash.history.all") : t("cash.history.mine")}</h2>
      {days.length === 0 ? <p className="muted-text">{t("cash.history.none")}</p> : (
        <DataTable
          rows={days}
          columns={[
            { key: "when", header: t("cash.col.when"), render: (d) => when(d.closedAt) },
            { key: "who", header: t("payments.col.by"), render: (d) => staff.get(d.staffId)?.fullName ?? "—" },
            { key: "expected", header: t("cash.col.expected"), render: (d) => <span className="tabular">{taka(d.expected)}</span> },
            { key: "counted", header: t("cash.col.counted"), render: (d) => <span className="tabular">{taka(d.counted)}</span> },
            { key: "diff", header: t("cash.col.diff"), render: (d) => d.difference === 0
              ? <span className="pill pill-good">{t("cash.match")}</span>
              : <span className="pill pill-bad tabular">{signedTaka(d.difference)}</span> },
            { key: "note", detailed: true, header: t("cash.col.note"), render: (d) => d.note || "—" }
          ]}
        />
      )}
    </section>
  );
}
