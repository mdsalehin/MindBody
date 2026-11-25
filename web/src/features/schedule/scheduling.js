// Pure scheduling rules: no Blocks calls here, so they can be unit-tested.
export const MAX_WEEKS = 52;
function parseTime(value) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
    if (!match)
        throw new Error(`Time must look like 07:30, got "${value}".`);
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59)
        throw new Error(`Time "${value}" is not a real time.`);
    return { hours, minutes };
}
function parseDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match)
        throw new Error(`Date must look like 2026-11-16, got "${value}".`);
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}
/** Every dated class a weekly rule produces, in time order. */
export function occurrencesOf(rule) {
    if (rule.daysOfWeek.length === 0)
        throw new Error("Pick at least one day.");
    if (rule.weeks < 1 || rule.weeks > MAX_WEEKS)
        throw new Error(`Weeks must be between 1 and ${MAX_WEEKS}.`);
    if (rule.durationMinutes < 5 || rule.durationMinutes > 240)
        throw new Error("A class must be 5 to 240 minutes long.");
    const { hours, minutes } = parseTime(rule.startTime);
    const first = parseDate(rule.startDate);
    const days = new Set(rule.daysOfWeek);
    const result = [];
    for (let offset = 0; offset < rule.weeks * 7; offset++) {
        const day = new Date(first.getFullYear(), first.getMonth(), first.getDate() + offset, hours, minutes);
        if (!days.has(day.getDay()))
            continue;
        result.push({ startAt: day, endAt: new Date(day.getTime() + rule.durationMinutes * 60_000) });
    }
    return result;
}
function overlaps(a, b) {
    return a.startAt < b.endAt && b.startAt < a.endAt;
}
/**
 * The new classes that would double-book a room or an instructor.
 * Back-to-back classes (one ends 08:00, next starts 08:00) are allowed.
 */
export function findClashes(candidates, roomId, instructorId, existing) {
    const clashes = [];
    for (const candidate of candidates) {
        for (const slot of existing) {
            if (!overlaps(candidate, slot))
                continue;
            if (slot.roomId === roomId)
                clashes.push({ when: candidate.startAt, reason: "room", otherId: slot.itemId });
            else if (slot.instructorId === instructorId)
                clashes.push({ when: candidate.startAt, reason: "instructor", otherId: slot.itemId });
        }
    }
    return clashes;
}
/**
 * What "Add class" would create, checked against the classes already on the
 * calendar. Cancelled classes free their room and instructor.
 */
export function planClasses(rule, roomId, instructorId, existing, holidays = new Set()) {
    try {
        const all = occurrencesOf(rule);
        const occurrences = all.filter((o) => !holidays.has(toDateInput(o.startAt)));
        const skipped = all.filter((o) => holidays.has(toDateInput(o.startAt))).map((o) => o.startAt);
        const booked = existing
            .filter((s) => s.status !== "Cancelled")
            .map((s) => ({ itemId: s.itemId, roomId: s.roomId, instructorId: s.instructorId, startAt: new Date(s.startAt), endAt: new Date(s.endAt) }));
        return { occurrences, clashes: findClashes(occurrences, roomId, instructorId, booked), error: "", skipped };
    }
    catch (error) {
        return { occurrences: [], clashes: [], error: error.message, skipped: [] };
    }
}
/** Monday 00:00 of the week that contains `date`. */
export function startOfWeek(date) {
    const day = (date.getDay() + 6) % 7;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() - day);
}
export function toDateInput(date) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
