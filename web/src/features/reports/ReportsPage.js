import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { FormField } from "../../shared/ui/FormField";
import { Alert } from "../../shared/ui/Alert";
import { byId, useRecords } from "../studio/model";
import { callFunction, COUNTER_FUNCTION_ID } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { toDateInput } from "../schedule/scheduling";
import { taka } from "../sell/saleRules";
import { signedTaka } from "../cash/cashRules";
import { buildReport, periodOf, toCsv } from "./reportRules";
const KINDS = ["day", "week", "month"];
function download(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
// The owner's numbers (FR-REP-01): income by method, check-ins, active members and each
// person's cash against their cash closes, for a day, a week or a month. Plus "Export all"
// (FR-REP-02): members, passes, payments and visits as CSV files that open in Excel.
export function ReportsPage() {
    const { t, language } = useT();
    const [kind, setKind] = useState("day");
    const [anchor, setAnchor] = useState(() => toDateInput(new Date()));
    const [exporting, setExporting] = useState(false);
    const [exported, setExported] = useState();
    const payments = useRecords("payment").data ?? [];
    const visits = useRecords("checkIn").data ?? [];
    const passes = useRecords("memberPass").data ?? [];
    const closes = useRecords("cashDay").data ?? [];
    const members = useRecords("member").data ?? [];
    const staffRows = useRecords("staff").data ?? [];
    const passTypes = byId(useRecords("passType").data);
    const staff = byId(staffRows);
    const memberById = byId(members);
    const period = periodOf(kind, anchor);
    const report = useMemo(() => buildReport({ period: periodOf(kind, anchor), payments, visits, passes, closes, now: Date.now() }), [kind, anchor, payments, visits, passes, closes]);
    const fullDate = (day) => new Date(`${day}T12:00:00`).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" });
    const shortDate = (day) => new Date(`${day}T12:00:00`).toLocaleDateString(dateLocale(language), { weekday: "short", day: "numeric", month: "short" });
    const stamp = (iso) => (iso ? `${toDateInput(new Date(iso))} ${new Date(iso).toTimeString().slice(0, 5)}` : "");
    const day = (iso) => (iso ? toDateInput(new Date(iso)) : "");
    async function exportAll() {
        setExporting(true);
        setExported(undefined);
        const who = (id) => memberById.get(id);
        const files = [
            ["members", toCsv(["Member no", "Name", "Phone", "Email", "Gender", "Joined", "Status"], members.map((m) => [m.memberNo, m.fullName, m.phone, m.email, m.gender, day(m.joinedOn), m.status])), members.length],
            ["passes", toCsv(["Member no", "Member", "Pass", "Starts", "Ends", "Visits left", "Price", "Paid", "Due", "Promised date", "Status"], passes.map((p) => [who(p.memberId)?.memberNo, who(p.memberId)?.fullName, passTypes.get(p.passTypeId)?.name, day(p.startDate), day(p.endDate), p.visitsLeft, p.price, p.paid, p.due, day(p.promisedDate), p.status])), passes.length],
            ["payments", toCsv(["Receipt", "Received", "Member no", "Member", "Amount", "Kind", "Method", "TrxID", "Taken by", "Status", "Void reason", "Note", "Cash closed", "Entered later at"], payments.map((p) => [p.receiptNo, stamp(p.receivedAt), who(p.memberId)?.memberNo, who(p.memberId)?.fullName, p.amount, p.kind || "payment", p.method, p.trxId, staff.get(p.receivedByStaffId)?.fullName, p.status, p.voidReason, p.note, p.cashDayId ? "yes" : "no", p.backdated ? stamp(p.enteredAt) : ""])), payments.length],
            ["visits", toCsv(["Time", "Member no", "Member", "Result", "Checked in by"], visits.map((v) => [stamp(v.at), who(v.memberId)?.memberNo, who(v.memberId)?.fullName, v.result, staff.get(v.byStaffId)?.fullName])), visits.length]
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
        }
        catch {
            setExported(t("reports.export.notLogged", { rows }));
        }
        finally {
            setExporting(false);
        }
    }
    const tiles = [
        ["reports.tile.income", taka(report.income), [
                report.refunds.count ? t("reports.tile.refunds", { count: report.refunds.count, amount: taka(report.refunds.amount) }) : t("reports.tile.payments", { count: report.payments }),
                report.voided.count ? t("reports.tile.voided", { count: report.voided.count, amount: taka(report.voided.amount) }) : ""
            ].filter(Boolean).join(" · ")],
        ["reports.tile.visits", String(report.visits), t("reports.tile.visitors", { count: report.visitors, away: report.turnedAway })],
        ["reports.tile.active", String(report.activeMembers), t("reports.tile.activeAt", { date: fullDate(period.to) })],
        ["reports.tile.due", taka(report.dueNow), t("reports.tile.dueNote")]
    ];
    return (_jsxs("section", { className: "reports", children: [_jsx(PageHeader, { title: t("nav.reports"), subtitle: t("reports.subtitle"), help: t("help.reports") }), _jsxs("div", { className: "panel reports-bar", children: [_jsx("div", { className: "segmented", role: "group", "aria-label": t("reports.period"), children: KINDS.map((k) => _jsx("button", { type: "button", className: kind === k ? "on" : "", "aria-pressed": kind === k, onClick: () => setKind(k), children: t(`reports.kind.${k}`) }, k)) }), _jsx(FormField, { label: t("reports.date"), type: "date", value: anchor, max: toDateInput(new Date()), onChange: (e) => setAnchor(e.target.value || toDateInput(new Date())) }), _jsx("p", { className: "reports-range", children: period.from === period.to ? fullDate(period.from) : `${fullDate(period.from)} – ${fullDate(period.to)}` })] }), _jsx("div", { className: "reports-tiles", children: tiles.map(([key, value, note]) => (_jsxs("div", { className: "panel reports-tile", children: [_jsx("span", { className: "muted-text", children: t(key) }), _jsx("b", { className: "tabular", children: value }), note ? _jsx("small", { className: "muted-text", children: note }) : null] }, key))) }), _jsxs("div", { className: "reports-grid", children: [_jsxs("div", { children: [_jsx("h2", { className: "payments-sub", children: t("reports.byMethod") }), report.byMethod.length === 0 ? _jsx("p", { className: "muted-text", children: t("reports.noMoney") }) : (_jsx(DataTable, { rows: report.byMethod.map((m) => ({ ...m, itemId: m.method })), columns: [
                                    { key: "method", header: t("reports.col.method"), render: (m) => (m.method === "cash" ? t("sell.cash") : m.method) },
                                    { key: "count", header: t("reports.col.count"), render: (m) => _jsx("span", { className: "tabular", children: m.count }) },
                                    { key: "amount", header: t("payments.col.amount"), render: (m) => _jsx("span", { className: "tabular", children: taka(m.amount) }) }
                                ] }))] }), _jsxs("div", { children: [_jsx("h2", { className: "payments-sub", children: t("reports.perStaff") }), report.perStaff.length === 0 ? _jsx("p", { className: "muted-text", children: t("reports.noMoney") }) : (_jsx(DataTable, { rows: report.perStaff.map((s) => ({ ...s, itemId: s.staffId })), columns: [
                                    { key: "who", header: t("payments.col.by"), render: (s) => staff.get(s.staffId)?.fullName ?? "—" },
                                    { key: "taken", header: t("reports.col.taken"), render: (s) => _jsx("span", { className: "tabular", children: taka(s.taken) }) },
                                    { key: "handed", header: t("reports.col.handed"), render: (s) => (s.closes ? _jsx("span", { className: "tabular", children: taka(s.handedOver) }) : _jsx("span", { className: "muted-text", children: t("reports.notClosed") })) },
                                    { key: "diff", header: t("cash.col.diff"), render: (s) => (!s.closes ? "—" : s.difference === 0
                                            ? _jsx("span", { className: "pill pill-good", children: t("cash.match") })
                                            : _jsx("span", { className: "pill pill-bad tabular", children: signedTaka(s.difference) })) }
                                ] }))] })] }), kind !== "day" ? (_jsxs(_Fragment, { children: [_jsx("h2", { className: "payments-sub", children: t("reports.perDay") }), _jsx(DataTable, { rows: report.perDay.map((d) => ({ ...d, itemId: d.day })), columns: [
                            { key: "day", header: t("reports.col.day"), render: (d) => shortDate(d.day) },
                            { key: "income", header: t("reports.tile.income"), render: (d) => _jsx("span", { className: "tabular", children: d.income ? taka(d.income) : "—" }) },
                            { key: "visits", header: t("reports.tile.visits"), render: (d) => _jsx("span", { className: "tabular", children: d.visits || "—" }) }
                        ] })] })) : null, _jsxs("div", { className: "panel reports-export", children: [_jsxs("div", { children: [_jsx("h2", { children: t("reports.export.title") }), _jsx("p", { className: "muted-text", children: t("reports.export.text") })] }), _jsxs("button", { className: "primary-button", disabled: exporting, onClick: () => void exportAll(), children: [_jsx(Download, { size: 16, "aria-hidden": "true" }), " ", exporting ? t("reports.export.working") : t("reports.export.button")] }), exported ? _jsx(Alert, { tone: "info", children: exported }) : null] })] }));
}
