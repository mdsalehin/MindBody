import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import { AlertTriangle, Banknote, CalendarClock, DoorOpen } from "lucide-react";
import { useRecords } from "../studio/model";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { toDateInput } from "../schedule/scheduling";
import { taka } from "../sell/saleRules";
import { daysOverdue, dueList } from "../payments/dueRules";
import { buildReport, endingSoon, periodOf } from "../reports/reportRules";
function go(path) {
    window.history.pushState({}, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
}
function Tile({ icon, label, value, note, to, tone }) {
    return (_jsxs("a", { className: `panel today-tile ${tone === "warn" ? "warn" : ""}`, href: to, onClick: (e) => { e.preventDefault(); go(to); }, children: [_jsxs("span", { className: "today-tile-head", children: [icon, " ", label] }), _jsx("b", { className: "tabular", children: value }), _jsx("small", { className: "muted-text", children: note })] }));
}
/**
 * Today at a glance on the Today page (FR-EASY-01, FR-REP-01): the owner sees income, check-ins,
 * money due and passes ending soon; the front desk sees the money they took, check-ins and dues.
 * Same numbers as the Reports and Payments pages.
 */
export function TodayNumbers({ isOwner }) {
    const { t } = useT();
    const me = useMyStudio();
    const payments = useRecords("payment").data ?? [];
    const visits = useRecords("checkIn").data ?? [];
    const passes = useRecords("memberPass").data ?? [];
    const closes = useRecords("cashDay").data ?? [];
    const now = Date.now();
    const report = buildReport({ period: periodOf("day", toDateInput(new Date())), payments, visits, passes, closes, now });
    const dues = dueList(passes);
    const late = dues.filter((p) => daysOverdue(p.promisedDate, now) > 0).length;
    const mine = report.perStaff.find((s) => s.staffId === me?.staffId);
    return (_jsxs("div", { className: "today-numbers", children: [isOwner
                ? _jsx(Tile, { icon: _jsx(Banknote, { size: 16, "aria-hidden": "true" }), label: t("todayNum.income"), value: taka(report.income), note: t("todayNum.payments", { count: report.payments }), to: "/reports" })
                : _jsx(Tile, { icon: _jsx(Banknote, { size: 16, "aria-hidden": "true" }), label: t("todayNum.mine"), value: taka(mine?.taken ?? 0), note: t("todayNum.mineNote"), to: "/cash" }), _jsx(Tile, { icon: _jsx(DoorOpen, { size: 16, "aria-hidden": "true" }), label: t("todayNum.visits"), value: String(report.visits), note: t("todayNum.visitors", { count: report.visitors, away: report.turnedAway }), to: "/check-in" }), _jsx(Tile, { icon: _jsx(AlertTriangle, { size: 16, "aria-hidden": "true" }), label: t("todayNum.due"), value: taka(report.dueNow), note: late ? t("todayNum.late", { count: dues.length, late }) : t("todayNum.dueCount", { count: dues.length }), to: "/payments", tone: late ? "warn" : undefined }), isOwner ? _jsx(Tile, { icon: _jsx(CalendarClock, { size: 16, "aria-hidden": "true" }), label: t("todayNum.ending"), value: String(endingSoon(passes, now)), note: t("todayNum.endingNote"), to: "/members" }) : null] }));
}
