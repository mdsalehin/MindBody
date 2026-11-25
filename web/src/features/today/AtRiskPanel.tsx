import { HeartPulse } from "lucide-react";
import { useRecords } from "../studio/model";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { maskMemberPhone } from "../members/memberRules";
import { useRoads } from "../members/useRoads";

/** New members away 7 days or more on their Road to 5 (FR-COM-03): the people to call today. */
export function AtRiskPanel({ showPhone }: { showPhone: boolean }) {
  const { t } = useT();
  const members = (useRecords("member").data ?? []).filter((m) => m.status !== "archived");
  const roads = useRoads();
  const atRisk = members.map((m) => ({ m, road: roads.get(m.itemId) })).filter((x) => x.road?.atRisk)
    .sort((a, b) => (b.road?.daysAbsent ?? 0) - (a.road?.daysAbsent ?? 0));
  if (atRisk.length === 0) return null;
  return (
    <div className="panel at-risk">
      <h2><HeartPulse size={18} aria-hidden="true" /> {t("road.atRiskTitle", { count: atRisk.length })}</h2>
      <p className="muted-text small-text">{t("road.atRiskText")}</p>
      <ul className="checkin-list">
        {atRisk.slice(0, 8).map(({ m, road }) => (
          <li key={m.itemId}>
            <span className="tabular">{t("road.progress", { count: road!.count })}</span>
            <span><strong>{m.fullName}</strong> <small className="muted-text">{showPhone ? m.phone : maskMemberPhone(m)}</small></span>
            <span className="pill pill-bad">{t("road.away", { days: road!.daysAbsent })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
