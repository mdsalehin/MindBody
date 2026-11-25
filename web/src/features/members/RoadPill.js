import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useT } from "../../lib/i18n/LocalizationProvider";
/** "Road to 5: 2/5" for a new member; red when they have been away 7 days (FR-COM-03). */
export function RoadPill({ road }) {
    const { t } = useT();
    if (road.state === "settled" || road.state === "missed")
        return null;
    if (road.state === "done")
        return _jsx("span", { className: "pill pill-good road-pill", children: t("road.done") });
    return (_jsxs("span", { className: `pill ${road.atRisk ? "pill-bad" : "pill-info"} road-pill`, title: road.atRisk ? t("road.awayHint", { days: road.daysAbsent }) : "", children: [t("road.progress", { count: road.count }), road.atRisk ? ` · ${t("road.away", { days: road.daysAbsent })}` : ""] }));
}
