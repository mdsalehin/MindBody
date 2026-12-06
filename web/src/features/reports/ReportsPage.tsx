import { Download } from "lucide-react";
import { downloadCsv } from "../../shared/download";
import { useMemo, useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { FormField } from "../../shared/ui/FormField";
import { Alert } from "../../shared/ui/Alert";
import { byId, useRecords } from "../studio/model";
import { callFunction, COUNTER_FUNCTION_ID } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { toDateInput } from "../schedule/scheduling";
import { taka } from "../sell/saleRules";
import { signedTaka } from "../cash/cashRules";
import { buildReport, periodOf, toCsv } from "./reportRules";
import { expensesIn, profitOf } from "../expenses/expenseRules";
import type { PeriodKind } from "./reportRules";

const KINDS: PeriodKind[] = ["day", "week", "month"];

const download = downloadCsv;

// The owner's numbers (FR-REP-01): income by method, check-ins, active members and each
// person's cash against their cash closes, for a day, a week or a month. Plus "Export all"
// (FR-REP-02): members, passes, payments and visits as CSV files that open in Excel.
export function ReportsPage() {
  const { t, language } = useT();
  const [kind, setKind] = useState<PeriodKind>("day");
  const [anchor, setAnchor] = useState(() => toDateInput(new Date()));
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState<string | undefined>();
  const payments = useRecords("payment").data ?? [];
  const visits = useRecords("checkIn").data ?? [];
  const passes = useRecords("memberPass").data ?? [];
  const closes = useRecords("cashDay").data ?? [];
  const members = useRecords("member").data ?? [];
  const expenseRows = useRecords("expense").data ?? [];
  const staffRows = useRecords("staff").data ?? [];
  const passTypes = byId(useRecords("passType").data);
  const staff = byId(staffRows);
  const memberById = byId(members);

  const period = periodOf(kind, anchor);
  const report = useMemo(() => buildReport({ period: periodOf(kind, anchor), payments, visits, passes, closes, now: Date.now() }), [kind, anchor, payments, visits, passes, closes]);
  const fullDate = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" });
  const shortDate = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(dateLocale(language), { weekday: "short", day: "numeric", month: "short" });
  const stamp = (iso?: string | null) => (iso ? `${toDateInput(new Date(iso))} ${new Date(iso).toTimeString().slice(0, 5)}` : "");
  const day = (iso?: string | null) => (iso ? toDateInput(new Date(iso)) : "");

  async function exportAll() {
    setExporting(true);
    setExported(undefined);
    const who = (id: string) => memberById.get(id);
    const files: [string, string, number][] = [
      ["members", toCsv(["Member no", "Name", "Phone", "Email", "Gender", "Joined", "Status"],
        members.map((m) => [m.memberNo, m.fullName, m.phone, m.email, m.gender, day(m.joinedOn), m.status])), members.length],
      ["passes", toCsv(["Member no", "Member", "Pass", "Starts", "Ends", "Visits left", "Price", "Paid", "Due", "Promised date", "Status"],
        passes.map((p) => [who(p.memberId)?.memberNo, who(p.memberId)?.fullName, passTypes.get(p.passTypeId)?.name, day(p.startDate), day(p.endDate), p.visitsLeft, p.price, p.paid, p.due, day(p.promisedDate), p.status])), passes.length],
      ["payments", toCsv(["Receipt", "Received", "Member no", "Member", "Amount", "Kind", "Method", "TrxID", "Taken by", "Status", "Void reason", "Note", "Cash closed", "Entered later at"],
        payments.map((p) => [p.receiptNo, stamp(p.receivedAt), who(p.memberId)?.memberNo, who(p.memberId)?.fullName, p.amount, p.kind || "payment", p.method, p.trxId, staff.get(p.receivedByStaffId)?.fullName, p.status, p.voidReason, p.note, p.cashDayId ? "yes" : "no", p.backdated ? stamp(p.enteredAt) : ""])), payments.length],
      ["visits", toCsv(["Time", "Member no", "Member", "Result", "Checked in by"],
        visits.map((v) => [stamp(v.at), who(v.memberId)?.memberNo, who(v.memberId)?.fullName, v.result, staff.get(v.byStaffId)?.fullName])), visits.length]
    ];
    const today = toDateInput(new Date());
    for (const [name, text] of files) {
      download(`pulse-studio-${name}-${today}.csv`, text);
      await new Promise((r) => window.setTimeout(r, 400));
    }
    const rows = files.reduce((s, f) => s + f[2], 0);
    try {
      await callFunction(COUNTER_FUNCTION_ID, "exported", { what: files.map((f) => f[0]), rows });
      setExported(t("reports.export.done", { rows }));
    } catch {
      setExported(t("reports.export.notLogged", { rows }));
    } finally {
      setExporting(false);
    }
  }

  // FR-BD-05: the same days' expenses, and the real profit (income − expenses).
  const spent = expensesIn(expenseRows, period.from, period.to);
  const profit = profitOf(report.income, spent.total);
  const tiles: [TranslationKey, string, string?][] = [
    ["reports.tile.income", taka(report.income), [
      report.refunds.count ? t("reports.tile.refunds", { count: report.refunds.count, amount: taka(report.refunds.amount) }) : t("reports.tile.payments", { count: report.payments }),
      report.voided.count ? t("reports.tile.voided", { count: report.voided.count, amount: taka(report.voided.amount) }) : ""
    ].filter(Boolean).join(" · ")],
    ["reports.tile.visits", String(report.visits), t("reports.tile.visitors", { count: report.visitors, away: report.turnedAway })],
    ["reports.tile.active", String(report.activeMembers), t("reports.tile.activeAt", { date: fullDate(period.to) })],
    ["reports.tile.due", taka(report.dueNow), t("reports.tile.dueNote")],
    ["reports.tile.expenses", taka(spent.total), t("expenses.count", { count: spent.count })],
    ["reports.tile.profit", profit < 0 ? `−${taka(-profit)}` : taka(profit), t("reports.tile.profitNote")]
  ];

  return (
    <section className="reports">
      <PageHeader title={t("nav.reports")} subtitle={t("reports.subtitle")} help={t("help.reports")} />

      <div className="panel reports-bar">
        <div className="segmented" role="group" aria-label={t("reports.period")}>
          {KINDS.map((k) => <button key={k} type="button" className={kind === k ? "on" : ""} aria-pressed={kind === k} onClick={() => setKind(k)}>{t(`reports.kind.${k}` as TranslationKey)}</button>)}
        </div>
        <FormField label={t("reports.date")} type="date" value={anchor} max={toDateInput(new Date())} onChange={(e) => setAnchor(e.target.value || toDateInput(new Date()))} />
        <p className="reports-range">{period.from === period.to ? fullDate(period.from) : `${fullDate(period.from)} – ${fullDate(period.to)}`}</p>
      </div>

      <div className="reports-tiles">
        {tiles.map(([key, value, note]) => (
          <div key={key} className="panel reports-tile">
            <span className="muted-text">{t(key)}</span>
            <b className="tabular">{value}</b>
            {note ? <small className="muted-text">{note}</small> : null}
          </div>
        ))}
      </div>

      <div className="reports-grid">
        <div>
          <h2 className="payments-sub">{t("reports.byMethod")}</h2>
          {report.byMethod.length === 0 ? <p className="muted-text">{t("reports.noMoney")}</p> : (
            <DataTable rows={report.byMethod.map((m) => ({ ...m, itemId: m.method }))} columns={[
              { key: "method", header: t("reports.col.method"), render: (m) => (m.method === "cash" ? t("sell.cash") : m.method) },
              { key: "count", header: t("reports.col.count"), render: (m) => <span className="tabular">{m.count}</span> },
              { key: "amount", header: t("payments.col.amount"), render: (m) => <span className="tabular">{taka(m.amount)}</span> }
            ]} />
          )}
        </div>
        <div>
          <h2 className="payments-sub">{t("reports.perStaff")}</h2>
          {report.perStaff.length === 0 ? <p className="muted-text">{t("reports.noMoney")}</p> : (
            <DataTable rows={report.perStaff.map((s) => ({ ...s, itemId: s.staffId }))} columns={[
              { key: "who", header: t("payments.col.by"), render: (s) => staff.get(s.staffId)?.fullName ?? "—" },
              { key: "taken", header: t("reports.col.taken"), render: (s) => <span className="tabular">{taka(s.taken)}</span> },
              { key: "handed", header: t("reports.col.handed"), render: (s) => (s.closes ? <span className="tabular">{taka(s.handedOver)}</span> : <span className="muted-text">{t("reports.notClosed")}</span>) },
              { key: "diff", header: t("cash.col.diff"), render: (s) => (!s.closes ? "—" : s.difference === 0
                ? <span className="pill pill-good">{t("cash.match")}</span>
                : <span className="pill pill-bad tabular">{signedTaka(s.difference)}</span>) }
            ]} />
          )}
        </div>
      </div>

      {kind !== "day" ? (
        <>
          <h2 className="payments-sub">{t("reports.perDay")}</h2>
          <DataTable rows={report.perDay.map((d) => ({ ...d, itemId: d.day }))} columns={[
            { key: "day", header: t("reports.col.day"), render: (d) => shortDate(d.day) },
            { key: "income", header: t("reports.tile.income"), render: (d) => <span className="tabular">{d.income ? taka(d.income) : "—"}</span> },
            { key: "visits", header: t("reports.tile.visits"), render: (d) => <span className="tabular">{d.visits || "—"}</span> }
          ]} />
        </>
      ) : null}

      <div className="panel reports-export">
        <div>
          <h2>{t("reports.export.title")}</h2>
          <p className="muted-text">{t("reports.export.text")}</p>
        </div>
        <button className="primary-button" disabled={exporting} onClick={() => void exportAll()}><Download size={16} aria-hidden="true" /> {exporting ? t("reports.export.working") : t("reports.export.button")}</button>
        {exported ? <Alert tone="info">{exported}</Alert> : null}
      </div>
    </section>
  );
}
