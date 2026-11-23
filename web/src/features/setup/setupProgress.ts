// Pure helpers for the owner's first-time setup; no Blocks calls, so tests can import them.

// FR-EASY-02: six questions build the studio: type, details with opening hours, branches, rooms, a first pass, grace days.
export const SETUP_STEPS = ["type", "details", "branches", "rooms", "pass", "grace"] as const;
export type SetupStep = (typeof SETUP_STEPS)[number];

type StudioLike = { businessType?: string | null; name?: string | null } | undefined;
type Archivable = { isArchived?: boolean | null };
type Activatable = { isActive?: boolean | null };

export const GRACE_MIN = 0;
export const GRACE_MAX = 14; // FR-SET-02: grace days 0–14
export const CAPACITY_MIN = 1;
export const CAPACITY_MAX = 500; // FR-SET-04: room capacity 1–500

/** The steps already done, read from the studio's own data. */
export function doneSteps(studio: StudioLike, branches: Archivable[], rooms: Archivable[], passes: Activatable[] = []): Set<SetupStep> {
  const done = new Set<SetupStep>();
  if (studio?.businessType === "gym" || studio?.businessType === "studio") done.add("type");
  if ((studio?.name ?? "").trim().length >= 2) done.add("details");
  if (branches.some((row) => !row.isArchived)) done.add("branches");
  if (rooms.some((row) => !row.isArchived)) done.add("rooms");
  if (passes.some((row) => row.isActive !== false)) done.add("pass");
  return done;
}

/** A studio is ready once it has a type, a name, a branch and a room. Grace days always has a value. */
export function isSetupDone(studio: StudioLike, branches: Archivable[], rooms: Archivable[]): boolean {
  const done = doneSteps(studio, branches, rooms);
  return done.has("type") && done.has("details") && done.has("branches") && done.has("rooms");
}

/** True for a whole number of grace days inside the allowed range. */
export function isGraceValid(value: unknown): boolean {
  const n = Number(value);
  return Number.isInteger(n) && n >= GRACE_MIN && n <= GRACE_MAX;
}

/** True for a whole number of people a room can hold, inside the allowed range. */
export function isCapacityValid(value: unknown): boolean {
  const n = Number(value);
  return Number.isInteger(n) && n >= CAPACITY_MIN && n <= CAPACITY_MAX;
}

/** Grace days as a whole number inside the allowed range. */
export function clampGrace(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 3;
  return Math.min(GRACE_MAX, Math.max(GRACE_MIN, n));
}

/** A sensible first pass for the business type; the owner edits it before saving. */
export function defaultPass(businessType: string | undefined) {
  return businessType === "studio"
    ? { name: "8-class pack", kind: "visits" as const, durationDays: 60, visits: 8, price: 2400, admissionFee: 0 }
    : { name: "Monthly Gym", kind: "time" as const, durationDays: 30, visits: 0, price: 1500, admissionFee: 1000 };
}

/** The reason a pass form can't be saved, as a translation key, or undefined when it can. */
export function passProblem(pass: { name: string; kind: string; durationDays: number; visits: number; price: number; admissionFee: number }): string | undefined {
  if (pass.name.trim().length < 2) return "wizard.pass.error.name";
  if (!Number.isInteger(pass.durationDays) || pass.durationDays < 1 || pass.durationDays > 3650) return "wizard.pass.error.days";
  if (pass.kind === "visits" && (!Number.isInteger(pass.visits) || pass.visits < 1 || pass.visits > 1000)) return "wizard.pass.error.visits";
  if (!Number.isInteger(pass.price) || pass.price < 0 || !Number.isInteger(pass.admissionFee) || pass.admissionFee < 0) return "wizard.pass.error.money";
  return undefined;
}
