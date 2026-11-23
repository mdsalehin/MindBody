// Pure rules for the due list (FR-COM-02, FR-GROW-01); no Blocks calls, so tests can import them.

const DAY = 86_400_000;
type Owing = { due: number; status?: string | null; promisedDate?: string | null };

/** Whole days past the promised date (0 when not yet due or no date). */
export function daysOverdue(promisedDate: string | null | undefined, now: number): number {
  const promised = Date.parse(promisedDate ?? "");
  if (!Number.isFinite(promised)) return 0;
  return Math.max(0, Math.floor((now - promised) / DAY));
}

/** Passes with money due, oldest promise first (no date sorts first: it has waited longest). */
export function dueList<T extends Owing>(passes: T[]): T[] {
  return passes
    .filter((p) => p.due > 0 && p.status !== "archived" && p.status !== "voided")
    .sort((a, b) => (Date.parse(a.promisedDate ?? "") || 0) - (Date.parse(b.promisedDate ?? "") || 0));
}

/** Money taken: paid payments only; voided ones don't count as income (FR-SAFE-02). */
export function income(payments: { amount: number; status?: string | null }[]): number {
  return payments.filter((p) => p.status !== "voided").reduce((sum, p) => sum + p.amount, 0);
}
