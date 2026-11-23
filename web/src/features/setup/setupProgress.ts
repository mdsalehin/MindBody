// Pure helpers for the owner's first-time setup; no Blocks calls, so tests can import them.

export const SETUP_STEPS = ["type", "details", "branches", "rooms", "grace"] as const;
export type SetupStep = (typeof SETUP_STEPS)[number];

type StudioLike = { businessType?: string | null; name?: string | null } | undefined;
type Archivable = { isArchived?: boolean | null };

export const GRACE_MIN = 0;
export const GRACE_MAX = 15;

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

/** Grace days as a whole number inside the allowed range. */
export function clampGrace(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 3;
  return Math.min(GRACE_MAX, Math.max(GRACE_MIN, n));
}
