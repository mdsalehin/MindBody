import { ArrowLeft, CheckCircle2, Search, Ticket } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Alert } from "../../shared/ui/Alert";
import { FormField } from "../../shared/ui/FormField";
import { Photo } from "../../shared/ui/Photo";
import { useRecords, useStudioId } from "../studio/model";
import type { Member, PassType } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { callFunction, COUNTER_FUNCTION_ID, FunctionError } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { maskPhone, matchesSearch } from "../members/memberRules";
import { toDateInput } from "../schedule/scheduling";
import { isFirstPass, saleTotal, sellable, taka } from "./saleRules";
import { MethodPicker } from "./MethodPicker";
import { cleanTrx, methodProblem } from "./methodRules";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { PaperDateField } from "../../shared/ui/PaperDateField";

type MemberRow = Member & WithId;
type PassRow = PassType & WithId;
type Receipt = { receiptNo: string; endDate: string; total: number; paid: number; due: number };

const ERRORS: Record<string, TranslationKey> = {
  promise_needed: "sell.error.promise",
  bad_amount: "sell.error.amount",
  intro_not_allowed: "sell.error.intro",
  no_member: "sell.error.member",
  trx_needed: "method.error.needed",
  trx_bad: "method.error.bad",
  trx_used: "method.error.used",
  bad_method: "method.error.method",
  future_date: "paper.error.future",
  backdate_owner_only: "paper.error.ownerOnly",
  too_old: "paper.error.tooOld",
  bad_date: "paper.error.bad",
  no_pass: "sell.error.pass",
  network: "staff.error.network",
  pending: "ui.error.pending"
};

// Sell a pass for cash (FR-PAY-01, FR-GROW-01, FR-EASY-08). Find the member, pick a pass,
// enter what is paid now, confirm in one plain sentence, then show the receipt number.
// The counter function saves it and checks every rule again.
export function SellPage() {
  const { t, language } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const members = (useRecords("member").data ?? []).filter((m) => m.status !== "archived");
  const passTypes = useRecords("passType").data ?? [];
  const memberPasses = useRecords("memberPass").data ?? [];
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get("q") ?? "");
  const [member, setMember] = useState<MemberRow | undefined>();
  const [pass, setPass] = useState<PassRow | undefined>();
  const [amount, setAmount] = useState(0);
  const [promisedDate, setPromisedDate] = useState("");
  const [waive, setWaive] = useState(false);
  const [waiveReason, setWaiveReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [receipt, setReceipt] = useState<Receipt | undefined>();
  const [paperAt, setPaperAt] = useState<string | undefined>();
  const [method, setMethod] = useState("cash");
  const [trxId, setTrxId] = useState("");
  const isOwner = hasAnyRole(useAppRoles().roles, ["owner"]);

  // From the check-in page's Renew button: /sell?member=<id> opens with that member chosen.
  const [wanted, setWanted] = useState(() => new URLSearchParams(window.location.search).get("member") ?? "");
  useEffect(() => {
    if (!wanted) return;
    const found = members.find((m) => m.itemId === wanted);
    if (found) { setMember(found); setWanted(""); }
  }, [wanted, members]);

  const matches = useMemo(() => (query.trim().length >= 2 ? members.filter((m) => matchesSearch(m, query)).slice(0, 8) : []), [members, query]);
  const held = member ? memberPasses.filter((p) => p.memberId === member.itemId) : [];
  const options = sellable(passTypes, held);
  const first = isFirstPass(held);
  const price = pass ? saleTotal(pass, held, waive) : undefined;
  const due = price ? price.total - amount : 0;
  const day = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "long", year: "numeric" });

  function pickPass(next: PassRow) {
    setPass(next);
    setAmount(saleTotal(next, held, waive).total);
    setError(undefined);
  }

  function toggleWaive(on: boolean) {
    setWaive(on);
    if (pass) setAmount(saleTotal(pass, held, on).total);
  }

  function review(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    if (!pass || !price) return;
    if (!Number.isInteger(amount) || amount <= 0 || amount > price.total) { setError(t("sell.error.amount")); return; }
    if (due > 0 && !promisedDate) { setError(t("sell.error.promise")); return; }
    if (waive && waiveReason.trim().length < 3) { setError(t("sell.error.waiveReason")); return; }
    const wrongTrx = methodProblem(method, trxId);
    if (wrongTrx) { setError(t(ERRORS[wrongTrx] ?? "staff.error.unknown")); return; }
    setConfirming(true);
  }

  async function save() {
    if (!member || !pass) return;
    setSaving(true);
    setError(undefined);
    try {
      const result = await callFunction<Receipt>(COUNTER_FUNCTION_ID, "sell", {
        memberId: member.itemId, passTypeId: pass.itemId, amount, method, trxId: method === "cash" ? undefined : cleanTrx(trxId),
        promisedDate: due > 0 ? new Date(`${promisedDate}T12:00:00`).toISOString() : undefined,
        waiveReason: waive ? waiveReason.trim() : undefined,
        at: paperAt
      });
      await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
      setReceipt(result);
      setConfirming(false);
    } catch (caught) {
      const code = caught instanceof FunctionError ? caught.code : "unknown";
      setError(t(ERRORS[code] ?? "staff.error.unknown"));
      setConfirming(false);
    } finally {
      setSaving(false);
    }
  }

  function startOver() {
    setMember(undefined); setPass(undefined); setAmount(0); setPromisedDate(""); setWaive(false); setWaiveReason("");
    setReceipt(undefined); setError(undefined); setQuery(""); setPaperAt(undefined); setMethod("cash"); setTrxId("");
  }

  if (receipt && member) {
    return (
      <section className="sell">
        <div className="panel sell-done" role="status">
          <CheckCircle2 size={40} aria-hidden="true" />
          <h2>{t("sell.done.title", { receipt: receipt.receiptNo })}</h2>
          <p>{t("sell.done.text", { amount: taka(receipt.paid), name: member.fullName, date: day(receipt.endDate) })}</p>
          {receipt.due > 0 ? <p className="sell-due">{t("sell.done.due", { due: taka(receipt.due), date: day(new Date(`${promisedDate}T12:00:00`).toISOString()) })}</p> : null}
          <button className="primary-button" onClick={startOver}>{t("sell.another")}</button>
        </div>
      </section>
    );
  }

  return (
    <section className="sell">
      <PageHeader title={t("nav.sell")} subtitle={t("sell.subtitle")} help={t("help.sell")} />

      {!member ? (
        <div className="panel sell-step">
          <h3>{t("sell.step.member")}</h3>
          <label className="search-box">
            <Search size={16} aria-hidden="true" />
            <input type="search" autoFocus value={query} placeholder={t("members.searchPlaceholder")} aria-label={t("members.search")} onChange={(e) => setQuery(e.target.value)} />
          </label>
          {matches.length ? (
            <ul className="sell-matches">
              {matches.map((m) => (
                <li key={m.itemId}>
                  <button onClick={() => { setMember(m); setPass(undefined); }}>
                    <Photo fileId={m.photoFileId} name={m.fullName} size={36} />
                    <span><strong>{m.fullName}</strong><small>{m.memberNo} · {maskPhone(m.phone)}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : query.trim().length >= 2 ? <p className="muted-text">{t("members.noMatch.text")}</p> : null}
        </div>
      ) : (
        <form className="panel sell-step" onSubmit={review}>
          <div className="sell-member">
            <Photo fileId={member.photoFileId} name={member.fullName} size={48} />
            <span><strong>{member.fullName}</strong><small>{member.memberNo} · {maskPhone(member.phone)}{first ? ` · ${t("sell.firstPass")}` : ""}</small></span>
            <button type="button" className="link-button" onClick={() => { setMember(undefined); setPass(undefined); }}><ArrowLeft size={14} aria-hidden="true" /> {t("sell.changeMember")}</button>
          </div>

          <h3>{t("sell.step.pass")}</h3>
          {options.length === 0 ? <Alert tone="info">{t("sell.noPasses")}</Alert> : (
            <div className="sell-passes" role="radiogroup" aria-label={t("sell.step.pass")}>
              {options.map((p) => (
                <label key={p.itemId} className={`sell-pass ${pass?.itemId === p.itemId ? "on" : ""}`}>
                  <input type="radio" name="pass" checked={pass?.itemId === p.itemId} onChange={() => pickPass(p)} />
                  <Ticket size={18} aria-hidden="true" />
                  <b>{p.name}</b>
                  <span className="tabular">{taka(p.price)}</span>
                  <small>{p.kind === "visits" ? t("passes.uses.visits", { visits: p.visits, days: p.durationDays }) : t("passes.uses.unlimited", { days: p.durationDays })}</small>
                </label>
              ))}
            </div>
          )}

          {pass && price ? (
            <>
              {first && pass.admissionFee > 0 ? (
                <div className="sell-admission">
                  <p>{waive ? t("sell.admissionWaived") : t("sell.admission", { fee: taka(pass.admissionFee) })}</p>
                  <label className="check-field"><input type="checkbox" checked={waive} onChange={(e) => toggleWaive(e.target.checked)} /><span>{t("sell.waive")}</span></label>
                  {waive ? <FormField label={t("sell.waiveReason")} required value={waiveReason} onChange={(e) => setWaiveReason(e.target.value)} /> : null}
                </div>
              ) : null}
              <p className="sell-total">{t("sell.total")} <b className="tabular">{taka(price.total)}</b></p>
              <div className="form-grid">
                <FormField label={t("sell.paidNow")} type="number" value={amount} onChange={(e) => setAmount(e.target.value === "" ? 0 : Number(e.target.value))} />
                <MethodPicker method={method} trxId={trxId} onMethod={(m) => { setMethod(m); setConfirming(false); }} onTrx={(v) => { setTrxId(v); setConfirming(false); }} />
                <PaperDateField isOwner={isOwner} onChange={(at) => { setPaperAt(at); setConfirming(false); }} />
                {due > 0 ? <FormField label={t("sell.promisedDate", { due: taka(due) })} type="date" required min={toDateInput(new Date())} value={promisedDate} onChange={(e) => setPromisedDate(e.target.value)} /> : null}
              </div>
              {error ? <Alert tone="error">{error}</Alert> : null}
              {confirming ? (
                <div className="sell-confirm" role="alertdialog" aria-label={t("sell.confirmTitle")}>
                  <p>{method === "cash"
                    ? t("sell.confirm", { amount: taka(amount), name: member.fullName, phone: maskPhone(member.phone), pass: pass.name })
                    : t("sell.confirmMethod", { amount: taka(amount), method: t(`method.${method}` as TranslationKey), trx: cleanTrx(trxId) || "—", name: member.fullName, phone: maskPhone(member.phone), pass: pass.name })}</p>
                  {due > 0 ? <p>{t("sell.confirmDue", { due: taka(due) })}</p> : null}
                  {paperAt ? <p className="paper-note">{t("paper.confirm", { when: new Date(paperAt).toLocaleString(dateLocale(language), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) })}</p> : null}
                  <div className="form-actions">
                    <button type="button" className="icon-button" disabled={saving} onClick={() => setConfirming(false)}>{t("sell.edit")}</button>
                    <button type="button" className="primary-button" disabled={saving} onClick={() => void save()}>{saving ? t("sell.saving") : t("sell.yes")}</button>
                  </div>
                </div>
              ) : (
                <div className="form-actions"><button className="primary-button">{t("sell.review")}</button></div>
              )}
            </>
          ) : null}
        </form>
      )}
    </section>
  );
}
