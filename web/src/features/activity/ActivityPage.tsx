import { ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { FormField } from "../../shared/ui/FormField";
import { byId, useRecords } from "../studio/model";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { toDateInput } from "../schedule/scheduling";
import { taka } from "../sell/saleRules";
import { signedTaka } from "../cash/cashRules";
import { describe, filterLog, MONEY } from "./activityRules";
import { useViewMode } from "../../lib/view/ViewModeProvider";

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
  const [kind, setKind] = useState<"all" | "money" | "staff">("all");
  const time = (iso: string) => new Date(iso).toLocaleString(dateLocale(language), day ? { hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  // Person and kind filters are part of the Detailed view (FR-EASY-11); Simple shows everyone.
  const { detailed } = useViewMode();
  const who = detailed ? staffId : "";
  const what = detailed ? kind : "all";
  const shown = useMemo(() => filterLog(rows.data ?? [], { day, staffId: who, kind: what }, (iso) => toDateInput(new Date(iso))), [rows.data, day, who, what]);

  function sentence(row: (typeof shown)[number]) {
    const { key, vars } = describe(row);
    const shownVars = Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, k === "difference" ? signedTaka(Number(v)) : MONEY_VARS.has(k) ? taka(Number(v)) : k === "role" ? t(`role.${v}` as TranslationKey) : v]));
    return t(key as TranslationKey, shownVars);
  }

  return (
    <section className="activity">
      <PageHeader title={t("nav.activity")} subtitle={t("activity.subtitle")} help={t("help.activity")} />
      <p className="activity-lock"><ShieldCheck size={16} aria-hidden="true" /> {t("activity.locked")}</p>
      <div className="panel activity-filters">
        <FormField label={t("activity.day")} type="date" value={day} max={toDateInput(new Date())} onChange={(e) => setDay(e.target.value)} />
        {detailed ? (<>
        <label className="form-field"><span>{t("activity.who")}</span>
          <select value={staffId} onChange={(e) => setStaffId(e.target.value)}>
            <option value="">{t("activity.everyone")}</option>
            {staffRows.map((s) => <option key={s.itemId} value={s.itemId}>{s.fullName}</option>)}
          </select>
        </label>
        <label className="form-field"><span>{t("activity.kind")}</span>
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="all">{t("activity.kind.all")}</option>
            <option value="money">{t("activity.kind.money")}</option>
            <option value="staff">{t("activity.kind.staff")}</option>
          </select>
        </label>
        </>) : null}
        {day ? <button type="button" className="link-button" onClick={() => setDay("")}>{t("activity.allDays")}</button> : null}
      </div>
      {shown.length === 0 && !rows.isLoading ? <p className="muted-text">{t("activity.none")}</p> : (
        <ul className="activity-list">
          {shown.map((row) => (
            <li key={row.itemId} className={MONEY.has(row.action) ? "money" : "people"}>
              <span className="tabular activity-time">{time(row.at)}</span>
              <span className="activity-who">{staff.get(row.actorStaffId)?.fullName ?? t("activity.system")}</span>
              <span className="activity-what">{sentence(row)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
