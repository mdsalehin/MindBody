import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { FormField } from "../../shared/ui/FormField";
import { byId, useRecords } from "../studio/model";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { toDateInput } from "../schedule/scheduling";
import { taka } from "../sell/saleRules";
import { signedTaka } from "../cash/cashRules";
import { describe, filterLog, MONEY } from "./activityRules";
const MONEY_VARS = new Set(["total", "paid", "due", "amount", "from", "to", "fee", "expected", "counted"]);
// "Who did what" for the owner (FR-SAFE-01): every sale, payment, void, due change, fee waiver,
// cash close and staff change, with who and when. Filter by day, person and kind. Read only:
// the Data rules let only the server write it and nobody edit it, the owner included.
export function ActivityPage() {
    const { t, language } = useT();
    const rows = useRecords("auditLog");
    const staffRows = useRecords("staff").data ?? [];
    const staff = byId(staffRows);
    const [day, setDay] = useState(() => toDateInput(new Date()));
    const [staffId, setStaffId] = useState("");
    const [kind, setKind] = useState("all");
    const time = (iso) => new Date(iso).toLocaleString(dateLocale(language), day ? { hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    const shown = useMemo(() => filterLog(rows.data ?? [], { day, staffId, kind }, (iso) => toDateInput(new Date(iso))), [rows.data, day, staffId, kind]);
    function sentence(row) {
        const { key, vars } = describe(row);
        const shownVars = Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, k === "difference" ? signedTaka(Number(v)) : MONEY_VARS.has(k) ? taka(Number(v)) : k === "role" ? t(`role.${v}`) : v]));
        return t(key, shownVars);
    }
    return (_jsxs("section", { className: "activity", children: [_jsx(PageHeader, { title: t("nav.activity"), subtitle: t("activity.subtitle"), help: t("help.activity") }), _jsxs("p", { className: "activity-lock", children: [_jsx(ShieldCheck, { size: 16, "aria-hidden": "true" }), " ", t("activity.locked")] }), _jsxs("div", { className: "panel activity-filters", children: [_jsx(FormField, { label: t("activity.day"), type: "date", value: day, max: toDateInput(new Date()), onChange: (e) => setDay(e.target.value) }), _jsxs("label", { className: "form-field", children: [_jsx("span", { children: t("activity.who") }), _jsxs("select", { value: staffId, onChange: (e) => setStaffId(e.target.value), children: [_jsx("option", { value: "", children: t("activity.everyone") }), staffRows.map((s) => _jsx("option", { value: s.itemId, children: s.fullName }, s.itemId))] })] }), _jsxs("label", { className: "form-field", children: [_jsx("span", { children: t("activity.kind") }), _jsxs("select", { value: kind, onChange: (e) => setKind(e.target.value), children: [_jsx("option", { value: "all", children: t("activity.kind.all") }), _jsx("option", { value: "money", children: t("activity.kind.money") }), _jsx("option", { value: "staff", children: t("activity.kind.staff") })] })] }), day ? _jsx("button", { type: "button", className: "link-button", onClick: () => setDay(""), children: t("activity.allDays") }) : null] }), shown.length === 0 && !rows.isLoading ? _jsx("p", { className: "muted-text", children: t("activity.none") }) : (_jsx("ul", { className: "activity-list", children: shown.map((row) => (_jsxs("li", { className: MONEY.has(row.action) ? "money" : "people", children: [_jsx("span", { className: "tabular activity-time", children: time(row.at) }), _jsx("span", { className: "activity-who", children: staff.get(row.actorStaffId)?.fullName ?? t("activity.system") }), _jsx("span", { className: "activity-what", children: sentence(row) })] }, row.itemId))) }))] }));
}
