// Pure helpers for the owner's first-time setup; no Blocks calls, so tests can import them.

export const SETUP_STEPS = ["type", "details", "branches", "rooms", "grace"] as const;
export type SetupStep = (typeof SETUP_STEPS)[number];

type StudioLike = { businessType?: string | null; name?: string | null } | undefined;
type Archivable = { isArchived?: boolean | null };

export const GRACE_MIN = 0;
export const GRACE_MAX = 14; // FR-SET-02: grace days 0–14
export const CAPACITY_MIN = 1;
export const CAPACITY_MAX = 500; // FR-SET-04: room capacity 1–500

/** The steps already done, read from the studio's own data. */
export function doneSteps(studio: StudioLike, branches: Archivable[], rooms: Archivable[]): Set<SetupStep> {
  const done = new Set<SetupStep>();
  if (studio?.businessType === "gym" || studio?.businessType === "studio") done.add("type");
  if ((studio?.name ?? "").trim().length >= 2) done.add("details");
  if (branches.some((row) => !row.isArchived)) done.add("branches");
  if (rooms.some((row) => !row.isArchived)) done.add("rooms");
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
