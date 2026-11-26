// What the desk sees before cancelling a booking (FR-BKG-04): same rule as the booking function.
const HOUR = 3_600_000;

export type CancelPreview = "leave-waitlist" | "free" | "late" | "started";

export function cancelPreview(status: string, startAt: string, freeCancelHours: number | null | undefined, now: number): CancelPreview {
  const start = Date.parse(startAt);
  if (start <= now) return "started";
  if (status === "waitlist") return "leave-waitlist";
  return start - now >= (freeCancelHours ?? 12) * HOUR ? "free" : "late";
}

/**
 * Booked first, then the waitlist in line order. Both follow the booking function's rule: first
 * saved (Blocks' CreatedDate), first served.
 */
export function sortForList<T extends { status: string; bookedAt?: string | null; CreatedDate?: string | null }>(rows: readonly T[]) {
  const savedAt = (b: T) => String(b.CreatedDate || b.bookedAt || "");
  const bySave = (a: T, b: T) => savedAt(a).localeCompare(savedAt(b));
  // A no-show held a place, so it stays in the list (marked "Didn't come").
  const booked = rows.filter((b) => b.status === "booked" || b.status === "attended" || b.status === "no-show").sort(bySave);
  const waiting = rows.filter((b) => b.status === "waitlist").sort(bySave);
  return { booked, waiting };
}

const MIN = 60_000;
/** BR-07: check-in closes 15 minutes after the class ends; an unchecked place is then a no-show. */
export const CHECKIN_CLOSES_MIN = 15;

/** Check-in by booking is open from 30 minutes before the class to 15 minutes after it ends (FR-CHK-03, BR-07). */
export function attendOpen(session: { startAt: string; endAt: string; status: string }, now: number): boolean {
  return session.status !== "Cancelled" && now >= Date.parse(session.startAt) - 30 * MIN && now <= Date.parse(session.endAt) + CHECKIN_CLOSES_MIN * MIN;
}

/** FR-CHK-05: after check-in closes, staff can correct a wrong no-show until 24 hours after the class ends. */
export function canFixNoShow(session: { endAt: string; status: string }, now: number): boolean {
  const end = Date.parse(session.endAt);
  return session.status !== "Cancelled" && now > end + CHECKIN_CLOSES_MIN * MIN && now <= end + 24 * 60 * MIN;
}
