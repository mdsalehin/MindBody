// What the desk sees before cancelling a booking (FR-BKG-04): same rule as the booking function.
const HOUR = 3_600_000;

export type CancelPreview = "leave-waitlist" | "free" | "late" | "started";

export function cancelPreview(status: string, startAt: string, freeCancelHours: number | null | undefined, now: number): CancelPreview {
  const start = Date.parse(startAt);
  if (start <= now) return "started";
  if (status === "waitlist") return "leave-waitlist";
  return start - now >= (freeCancelHours ?? 12) * HOUR ? "free" : "late";
}

/** Booked first in booking order, then the waitlist in line order. */
export function sortForList<T extends { status: string; bookedAt?: string | null; waitSince?: string | null }>(rows: readonly T[]) {
  const booked = rows.filter((b) => b.status === "booked").sort((a, b) => String(a.bookedAt).localeCompare(String(b.bookedAt)));
  const waiting = rows.filter((b) => b.status === "waitlist").sort((a, b) => String(a.waitSince).localeCompare(String(b.waitSince)));
  return { booked, waiting };
}
