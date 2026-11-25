// The owner's report (FR-REP-01) and the data export (FR-REP-02). Pure functions; the page
// passes in the rows it already has. Days are the browser's local days ("yyyy-mm-dd").
import { toDateInput } from "../schedule/scheduling";

export type PeriodKind = "day" | "week" | "month";
export type Period = { from: string; to: string; days: string[] };

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return toDateInput(d);
};

/**
 * The days a report covers. A week runs Saturday to Friday (the usual week in Bangladesh);
 * a month is the calendar month. `to` is the last day, inclusive.
 */
export function periodOf(kind: PeriodKind, anchor: string): Period {
  let from = anchor;
  let to = anchor;
  if (kind === "week") {
    const weekday = new Date(`${anchor}T12:00:00`).getDay(); // 0 Sunday … 6 Saturday
    from = addDays(anchor, -((weekday + 1) % 7));
    to = addDays(from, 6);
  } else if (kind === "month") {
    from = `${anchor.slice(0, 7)}-01`;
    const next = new Date(`${from}T12:00:00`);
    next.setMonth(next.getMonth() + 1);
    to = addDays(toDateInput(next), -1);
  }
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return { from, to, days };
}

type Pay = { amount: number; method: string; status: string; receivedAt: string; receivedByStaffId: string; kind?: string | null };
type Visit = { memberId: string; at: string; result: string };
type Pass = { memberId: string; startDate: string; endDate: string; status: string; due: number };
type Close = { staffId: string; closedAt: string; expected: number; counted: number; difference: number };

export type Report = {
  income: number;
  byMethod: { method: string; amount: number; count: number }[];
  payments: number;
  voided: { count: number; amount: number };
  refunds: { count: number; amount: number };
  visits: number;
  visitors: number;
  turnedAway: number;
  activeMembers: number;
  dueNow: number;
  perStaff: { staffId: string; taken: number; handedOver: number; difference: number; closes: number }[];
  perDay: { day: string; income: number; visits: number }[];
};

const live = (p: Pass) => p.status !== "archived" && p.status !== "voided";

/**
 * The numbers for one period. Income counts paid payments only (voided ones are listed apart),
 * so it matches the Payments page and the "payment.taken" / "payment.voided" log rows. Cash per
 * staff sets what each person took against what their cash closes in the period counted.
 * Active members: people with a pass running at the end of the period (or now, if sooner).
 */
export function buildReport({ period, payments, visits, passes, closes, now }: { period: Period; payments: readonly Pay[]; visits: readonly Visit[]; passes: readonly Pass[]; closes: readonly Close[]; now: number }): Report {
  const inPeriod = (iso: string) => {
    const day = toDateInput(new Date(iso));
    return day >= period.from && day <= period.to;
  };
  const pays = payments.filter((p) => inPeriod(p.receivedAt));
  const paid = pays.filter((p) => p.status !== "voided");
  const voided = pays.filter((p) => p.status === "voided");
  const methods = new Map<string, { amount: number; count: number }>();
  for (const p of paid) {
    const m = methods.get(p.method || "cash") ?? { amount: 0, count: 0 };
    methods.set(p.method || "cash", { amount: m.amount + p.amount, count: m.count + 1 });
  }
  const visitRows = visits.filter((v) => inPeriod(v.at));
  const cameIn = visitRows.filter((v) => v.result !== "blocked");

  const endOfPeriod = new Date(`${period.to}T23:59:59`).getTime();
  const at = Math.min(endOfPeriod, now);
  const activeMembers = new Set(passes.filter((p) => live(p) && Date.parse(p.startDate) <= at && Date.parse(p.endDate) >= at).map((p) => p.memberId)).size;

  const staffIds = new Set([...paid.map((p) => p.receivedByStaffId), ...closes.filter((c) => inPeriod(c.closedAt)).map((c) => c.staffId)]);
  const perStaff = [...staffIds].map((staffId) => {
    const mine = closes.filter((c) => c.staffId === staffId && inPeriod(c.closedAt));
    return {
      staffId,
      taken: paid.filter((p) => p.receivedByStaffId === staffId).reduce((s, p) => s + p.amount, 0),
      handedOver: mine.reduce((s, c) => s + c.counted, 0),
      difference: mine.reduce((s, c) => s + c.difference, 0),
      closes: mine.length
    };
  }).sort((a, b) => b.taken - a.taken);

  return {
    income: paid.reduce((s, p) => s + p.amount, 0),
    byMethod: [...methods].map(([method, v]) => ({ method, ...v })).sort((a, b) => b.amount - a.amount),
    payments: paid.filter((p) => p.amount > 0).length,
    refunds: { count: paid.filter((p) => p.amount < 0).length, amount: -paid.filter((p) => p.amount < 0).reduce((s, p) => s + p.amount, 0) },
    voided: { count: voided.length, amount: voided.reduce((s, p) => s + p.amount, 0) },
    visits: cameIn.length,
    visitors: new Set(cameIn.map((v) => v.memberId)).size,
    turnedAway: visitRows.length - cameIn.length,
    activeMembers,
    dueNow: passes.filter(live).reduce((s, p) => s + (p.due > 0 ? p.due : 0), 0),
    perStaff,
    perDay: period.days.map((day) => ({
      day,
      income: paid.filter((p) => toDateInput(new Date(p.receivedAt)) === day).reduce((s, p) => s + p.amount, 0),
      visits: cameIn.filter((v) => toDateInput(new Date(v.at)) === day).length
    }))
  };
}

/** One CSV cell: quoted when it holds a comma, quote or line break; formulas defused. */
function cell(value: unknown): string {
  let text = value == null ? "" : String(value);
  // A cell starting with = + - @ is run as a formula by Excel; a leading ' keeps it text.
  if (/^[=+\-@]/.test(text) && !/^[+-]?\d[\d,.]*$/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** A CSV file with a byte-order mark, so Excel opens Bangla text correctly. */
export function toCsv(header: readonly string[], rows: readonly (readonly unknown[])[]): string {
  return "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

/**
 * Members whose pass ends within `days` (and who have no later pass): the people to remind or
 * offer a renewal today. Cancelled, voided and archived passes don't count.
 */
export function endingSoon(passes: readonly { memberId: string; endDate: string; status: string }[], now: number, days = 3): number {
  const live = passes.filter((p) => !["archived", "voided", "cancelled"].includes(p.status));
  const latest = new Map<string, number>();
  for (const p of live) latest.set(p.memberId, Math.max(latest.get(p.memberId) ?? 0, Date.parse(p.endDate)));
  return [...latest.values()].filter((end) => end >= now && end <= now + days * 86_400_000).length;
}
