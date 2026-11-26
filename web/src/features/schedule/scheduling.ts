// Pure scheduling rules: no Blocks calls here, so they can be unit-tested.

export type Occurrence = { startAt: Date; endAt: Date };

export type RuleInput = {
  /** 0 = Sunday ... 6 = Saturday. */
  daysOfWeek: number[];
  /** "HH:MM" in the studio's local time (the browser's time zone for now). */
  startTime: string;
  /** First day the rule applies, "YYYY-MM-DD". */
  startDate: string;
  weeks: number;
  durationMinutes: number;
};

export type BookedSlot = { itemId?: string; roomId: string; instructorId: string; startAt: Date; endAt: Date };

/** `busyFrom`–`busyTo`: the class already in that room or with that instructor (FR-SCH-03 names it). */
export type Clash = { when: Date; reason: "room" | "instructor"; otherId?: string; busyFrom: Date; busyTo: Date };

export const MAX_WEEKS = 52;

function parseTime(value: string): { hours: number; minutes: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) throw new Error(`Time must look like 07:30, got "${value}".`);
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) throw new Error(`Time "${value}" is not a real time.`);
  return { hours, minutes };
}

function parseDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error(`Date must look like 2026-11-16, got "${value}".`);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** Every dated class a weekly rule produces, in time order. */
export function occurrencesOf(rule: RuleInput): Occurrence[] {
  if (rule.daysOfWeek.length === 0) throw new Error("Pick at least one day.");
  if (rule.weeks < 1 || rule.weeks > MAX_WEEKS) throw new Error(`Weeks must be between 1 and ${MAX_WEEKS}.`);
  if (rule.durationMinutes < 5 || rule.durationMinutes > 240) throw new Error("A class must be 5 to 240 minutes long.");
  const { hours, minutes } = parseTime(rule.startTime);
  const first = parseDate(rule.startDate);
  const days = new Set(rule.daysOfWeek);
  const result: Occurrence[] = [];
  for (let offset = 0; offset < rule.weeks * 7; offset++) {
    const day = new Date(first.getFullYear(), first.getMonth(), first.getDate() + offset, hours, minutes);
    if (!days.has(day.getDay())) continue;
    result.push({ startAt: day, endAt: new Date(day.getTime() + rule.durationMinutes * 60_000) });
  }
  return result;
}

function overlaps(a: { startAt: Date; endAt: Date }, b: { startAt: Date; endAt: Date }): boolean {
  return a.startAt < b.endAt && b.startAt < a.endAt;
}

/**
 * The new classes that would double-book a room or an instructor.
 * Back-to-back classes (one ends 08:00, next starts 08:00) are allowed.
 */
export function findClashes(candidates: Occurrence[], roomId: string, instructorId: string, existing: BookedSlot[]): Clash[] {
  const clashes: Clash[] = [];
  for (const candidate of candidates) {
    for (const slot of existing) {
      if (!overlaps(candidate, slot)) continue;
      const busy = { when: candidate.startAt, otherId: slot.itemId, busyFrom: slot.startAt, busyTo: slot.endAt };
      if (slot.roomId === roomId) clashes.push({ ...busy, reason: "room" });
      else if (slot.instructorId === instructorId) clashes.push({ ...busy, reason: "instructor" });
    }
  }
  return clashes;
}

export type ExistingSession = { itemId?: string; roomId: string; instructorId: string; startAt: string; endAt: string; status: string };

/** `skipped`: dates left out because the studio is closed that day (FR-SET-06). */
export type Plan = { occurrences: Occurrence[]; clashes: Clash[]; error: string; skipped: Date[] };

/**
 * What "Add class" would create, checked against the classes already on the
 * calendar. Cancelled classes free their room and instructor.
 */
export function planClasses(rule: RuleInput, roomId: string, instructorId: string, existing: ExistingSession[], holidays: Set<string> = new Set()): Plan {
  try {
    const all = occurrencesOf(rule);
    const occurrences = all.filter((o) => !holidays.has(toDateInput(o.startAt)));
    const skipped = all.filter((o) => holidays.has(toDateInput(o.startAt))).map((o) => o.startAt);
    const booked = existing
      .filter((s) => s.status !== "Cancelled")
      .map((s) => ({ itemId: s.itemId, roomId: s.roomId, instructorId: s.instructorId, startAt: new Date(s.startAt), endAt: new Date(s.endAt) }));
    return { occurrences, clashes: findClashes(occurrences, roomId, instructorId, booked), error: "", skipped };
  } catch (error) {
    return { occurrences: [], clashes: [], error: (error as Error).message, skipped: [] };
  }
}

/** Monday 00:00 of the week that contains `date`. */
export function startOfWeek(date: Date): Date {
  const day = (date.getDay() + 6) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - day);
}

export function toDateInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
