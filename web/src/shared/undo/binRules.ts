// The bin (FR-EASY-04): removed things stay restorable for 30 days, then drop out of the bin.
export const BIN_DAYS = 30;
export const UNDO_SECONDS = 8;
const DAY = 86_400_000;

/** Days left to restore something removed at `archivedAt`; 0 or less means it is gone from the bin. */
export function daysLeft(archivedAt: string | null | undefined, now: number): number {
  const at = Date.parse(archivedAt ?? "");
  if (!Number.isFinite(at)) return 0;
  return Math.ceil((at + BIN_DAYS * DAY - now) / DAY);
}

export const inBin = (archivedAt: string | null | undefined, now: number) => daysLeft(archivedAt, now) > 0;
