import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { HeartPulse } from "lucide-react";
import { useRecords } from "../studio/model";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { maskMemberPhone } from "../members/memberRules";
import { useRoads } from "../members/useRoads";
/** New members away 7 days or more on their Road to 5 (FR-COM-03): the people to call today. */
export function AtRiskPanel({ showPhone }) {
    const { t } = useT();
    const members = (useRecords("member").data ?? []).filter((m) => m.status !== "archived");
    const roads = useRoads();
    const atRisk = members.map((m) => ({ m, road: roads.get(m.itemId) })).filter((x) => x.road?.atRisk)
        .sort((a, b) => (b.road?.daysAbsent ?? 0) - (a.road?.daysAbsent ?? 0));
    if (atRisk.length === 0)
        return null;
    return (_jsxs("div", { className: "panel at-risk", children: [_jsxs("h2", { children: [_jsx(HeartPulse, { size: 18, "aria-hidden": "true" }), " ", t("road.atRiskTitle", { count: atRisk.length })] }), _jsx("p", { className: "muted-text small-text", children: t("road.atRiskText") }), _jsx("ul", { className: "checkin-list", children: atRisk.slice(0, 8).map(({ m, road }) => (_jsxs("li", { children: [_jsx("span", { className: "tabular", children: t("road.progress", { count: road.count }) }), _jsxs("span", { children: [_jsx("strong", { children: m.fullName }), " ", _jsx("small", { className: "muted-text", children: showPhone ? m.phone : maskMemberPhone(m) })] }), _jsx("span", { className: "pill pill-bad", children: t("road.away", { days: road.daysAbsent }) })] }, m.itemId))) })] }));
}
