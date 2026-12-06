// "Drifting away" (FR-GROW-03): active members who haven't come for 14 days. One tap sends them a
// ready message (email, since the demo has no SMS); the same person gets it at most once in 30 days.
export const DRIFT_DAYS = 14;
export const WINBACK_GAP_DAYS = 30;
const DAY = 86_400_000;

type Member = { itemId: string; status?: string | null; joinedOn?: string | null };
type Pass = { memberId: string; status: string; endDate: string; frozenUntil?: string | null };
type Visit = { memberId: string; at: string; result?: string | null };
type Notice = { memberId: string; kind: string; sentAt: string; status: string };

/** A member counts as active while a pass runs that isn't frozen right now. */
const running = (p: Pass, now: number) => p.status === "active" && Date.parse(p.endDate) >= now && !(p.frozenUntil && Date.parse(p.frozenUntil) >= now);

export function driftingAway<M extends Member>({ members, passes, visits, now }: { members: readonly M[]; passes: readonly Pass[]; visits: readonly Visit[]; now: number }) {
  const out: { member: M; daysAway: number }[] = [];
  for (const m of members) {
    if (m.status === "archived" || !passes.some((p) => p.memberId === m.itemId && running(p, now))) continue;
    const seen = visits.filter((v) => v.memberId === m.itemId && v.result !== "blocked").map((v) => Date.parse(v.at));
    const last = seen.length ? Math.max(...seen) : Date.parse(m.joinedOn ?? "");
    if (!Number.isFinite(last)) continue;
    const daysAway = Math.floor((now - last) / DAY);
    if (daysAway >= DRIFT_DAYS) out.push({ member: m, daysAway });
  }
  return out.sort((a, b) => b.daysAway - a.daysAway);
}

/** When this member was last sent the "we miss you" message (a failed send doesn't count). */
export function lastWinback(notices: readonly Notice[], memberId: string): string | undefined {
  return notices.filter((n) => n.memberId === memberId && n.kind === "winback" && n.status !== "failed").map((n) => n.sentAt).sort().pop();
}

export const canWinback = (notices: readonly Notice[], memberId: string, now: number) => {
  const last = lastWinback(notices, memberId);
  return !last || now - Date.parse(last) >= WINBACK_GAP_DAYS * DAY;
};
