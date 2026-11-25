import { AlertTriangle, Banknote, CalendarClock, DoorOpen } from "lucide-react";
import type { ReactNode } from "react";
import { useRecords } from "../studio/model";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { toDateInput } from "../schedule/scheduling";
import { taka } from "../sell/saleRules";
import { daysOverdue, dueList } from "../payments/dueRules";
import { buildReport, endingSoon, periodOf } from "../reports/reportRules";

function go(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function Tile({ icon, label, value, note, to, tone }: { icon: ReactNode; label: string; value: string; note: string; to: string; tone?: "warn" }) {
  return (
    <a className={`panel today-tile ${tone === "warn" ? "warn" : ""}`} href={to} onClick={(e) => { e.preventDefault(); go(to); }}>
      <span className="today-tile-head">{icon} {label}</span>
      <b className="tabular">{value}</b>
      <small className="muted-text">{note}</small>
    </a>
  );
}

/**
 * Today at a glance on the Today page (FR-EASY-01, FR-REP-01): the owner sees income, check-ins,
 * money due and passes ending soon; the front desk sees the money they took, check-ins and dues.
 * Same numbers as the Reports and Payments pages.
 */
export function TodayNumbers({ isOwner }: { isOwner: boolean }) {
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

  return (
    <div className="today-numbers">
      {isOwner
        ? <Tile icon={<Banknote size={16} aria-hidden="true" />} label={t("todayNum.income")} value={taka(report.income)} note={t("todayNum.payments", { count: report.payments })} to="/reports" />
        : <Tile icon={<Banknote size={16} aria-hidden="true" />} label={t("todayNum.mine")} value={taka(mine?.taken ?? 0)} note={t("todayNum.mineNote")} to="/cash" />}
      <Tile icon={<DoorOpen size={16} aria-hidden="true" />} label={t("todayNum.visits")} value={String(report.visits)} note={t("todayNum.visitors", { count: report.visitors, away: report.turnedAway })} to="/check-in" />
      <Tile icon={<AlertTriangle size={16} aria-hidden="true" />} label={t("todayNum.due")} value={taka(report.dueNow)} note={late ? t("todayNum.late", { count: dues.length, late }) : t("todayNum.dueCount", { count: dues.length })} to="/payments" tone={late ? "warn" : undefined} />
      {isOwner ? <Tile icon={<CalendarClock size={16} aria-hidden="true" />} label={t("todayNum.ending")} value={String(endingSoon(passes, now))} note={t("todayNum.endingNote")} to="/members" /> : null}
    </div>
  );
}
