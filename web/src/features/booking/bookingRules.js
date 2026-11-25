// What the desk sees before cancelling a booking (FR-BKG-04): same rule as the booking function.
const HOUR = 3_600_000;
export function cancelPreview(status, startAt, freeCancelHours, now) {
    const start = Date.parse(startAt);
    if (start <= now)
        return "started";
    if (status === "waitlist")
        return "leave-waitlist";
    return start - now >= (freeCancelHours ?? 12) * HOUR ? "free" : "late";
}
/** Booked first in booking order, then the waitlist in line order. */
export function sortForList(rows) {
    const booked = rows.filter((b) => b.status === "booked" || b.status === "attended").sort((a, b) => String(a.bookedAt).localeCompare(String(b.bookedAt)));
    const waiting = rows.filter((b) => b.status === "waitlist").sort((a, b) => String(a.waitSince).localeCompare(String(b.waitSince)));
    return { booked, waiting };
}
const MIN = 60_000;
/** Check-in by booking is open from 30 minutes before the class to 30 minutes after it ends (FR-CHK-03). */
export function attendOpen(session, now) {
    return session.status !== "Cancelled" && now >= Date.parse(session.startAt) - 30 * MIN && now <= Date.parse(session.endAt) + 30 * MIN;
}
