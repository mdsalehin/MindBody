import { useT } from "../../lib/i18n/LocalizationProvider";
import type { Road } from "./roadRules";

/** "Road to 5: 2/5" for a new member; red when they have been away 7 days (FR-COM-03). */
export function RoadPill({ road }: { road: Road }) {
  const { t } = useT();
  if (road.state === "settled" || road.state === "missed") return null;
  if (road.state === "done") return <span className="pill pill-good road-pill">{t("road.done")}</span>;
  return (
    <span className={`pill ${road.atRisk ? "pill-bad" : "pill-info"} road-pill`} title={road.atRisk ? t("road.awayHint", { days: road.daysAbsent }) : ""}>
      {t("road.progress", { count: road.count })}{road.atRisk ? ` · ${t("road.away", { days: road.daysAbsent })}` : ""}
    </span>
  );
}
