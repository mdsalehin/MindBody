// Turns an AuditLog row into one plain sentence (FR-SAFE-01). The functions write `before` and
// `after` as JSON text; anything unreadable falls back to the bare action name.

export type LogRow = { actorStaffId: string; action: string; entity: string; entityId: string; before: string; after: string; at: string };
export type Sentence = { key: string; vars: Record<string, string | number> };

const KNOWN = new Set(["pass.sold", "payment.taken", "payment.voided", "due.changed", "fee.waived", "cash.closed", "staff.invited", "staff.enabled", "staff.disabled", "studio.created", "data.exported", "pass.frozen", "payment.refunded", "pass.cancelled", "pass.upgraded"]);
export const MONEY = new Set(["pass.sold", "payment.taken", "payment.voided", "due.changed", "fee.waived", "cash.closed", "pass.frozen", "payment.refunded", "pass.cancelled", "pass.upgraded"]);

function parse(text: string): Record<string, unknown> {
  try {
    const value: unknown = text ? JSON.parse(text) : {};
    return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const num = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0) || 0);
const str = (v: unknown) => (v == null ? "" : String(v));

/** The sentence key and its values; money values are numbers so the page can format them. */
export function describe(row: LogRow): Sentence {
  const before = parse(row.before);
  const after = parse(row.after);
  if (!KNOWN.has(row.action)) return { key: "activity.other", vars: { action: row.action } };
  switch (row.action) {
    case "pass.sold": return { key: "activity.pass.sold", vars: { member: str(after.member), pass: str(after.pass), total: num(after.total), paid: num(after.paid), due: num(after.due) } };
    case "payment.taken": return after.statedAt
      ? { key: "activity.payment.takenLate", vars: { amount: num(after.amount), receipt: str(after.receiptNo), date: str(after.statedAt).slice(0, 16).replace("T", " ") } }
      : { key: "activity.payment.taken", vars: { amount: num(after.amount), receipt: str(after.receiptNo) } };
    case "payment.voided": return { key: "activity.payment.voided", vars: { amount: num(before.amount), receipt: str(before.receiptNo), reason: str(after.reason) } };
    case "due.changed": return { key: "activity.due.changed", vars: { from: num(before.due), to: num(after.due) } };
    case "fee.waived": return { key: "activity.fee.waived", vars: { fee: num(after.fee), reason: str(after.reason) } };
    case "cash.closed": return { key: num(after.difference) === 0 ? "activity.cash.closed" : "activity.cash.closedDiff", vars: { expected: num(after.expected), counted: num(after.counted), difference: num(after.difference), reason: str(after.note) } };
    case "pass.frozen": return { key: "activity.pass.frozen", vars: { pass: str(after.pass), days: num(after.days), fee: num(after.fee) } };
    case "payment.refunded": return { key: "activity.payment.refunded", vars: { amount: num(after.amount), receipt: str(after.receiptNo), reason: str(after.reason) } };
    case "pass.upgraded": return { key: "activity.pass.upgraded", vars: { from: str(before.pass), to: str(after.pass), days: num(after.daysLeft), charge: num(after.charge) } };
    case "pass.cancelled": return { key: "activity.pass.cancelled", vars: { reason: str(after.reason) } };
    case "data.exported": return { key: "activity.data.exported", vars: { what: Array.isArray(after.what) ? (after.what as unknown[]).join(", ") : "", rows: num(after.rows) } };
    case "staff.invited": return { key: "activity.staff.invited", vars: { email: str(after.email), role: str(after.role) } };
    default: return { key: `activity.${row.action}`, vars: {} };
  }
}

/** Rows for one local day ("yyyy-mm-dd", empty = every day) and one person (empty = everyone), newest first. */
export function filterLog<T extends LogRow>(rows: readonly T[], { day, staffId, kind }: { day: string; staffId: string; kind: "all" | "money" | "staff" }, localDay: (iso: string) => string): T[] {
  return rows
    .filter((r) => (!day || localDay(r.at) === day) && (!staffId || r.actorStaffId === staffId))
    .filter((r) => kind === "all" || (kind === "money") === MONEY.has(r.action))
    .sort((a, b) => b.at.localeCompare(a.at));
}
