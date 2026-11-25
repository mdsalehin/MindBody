// FR-COM-04: what a studio's own page shows. Pure, so tests can import it.

export type PageClass = { startAt: string; endAt: string; name: string; color: string };
export type PagePass = { name: string; kind: string; durationDays: number; visits: number; price: number };

type Session = { classTypeId: string; startAt: string; endAt: string; status: string };
type Kind = { itemId: string; name: string; color: string };
type Pass = { name: string; kind: string; durationDays: number; visits: number; price: number; isActive: boolean };

const DAY = 86_400_000;

/** "/studio/<id>" → the studio id, or undefined. */
export function studioFromPath(path: string): string | undefined {
  return /^\/studio\/([A-Za-z0-9_-]{3,64})\/?$/.exec(path)?.[1];
}

/** The next 7 days of classes in time order, without cancelled ones. */
export function upcomingClasses(sessions: Session[], kinds: Kind[], now: number): PageClass[] {
  const byId = new Map(kinds.map((k) => [k.itemId, k]));
  return sessions
    .filter((s) => s.status !== "Cancelled" && Date.parse(s.startAt) > now && Date.parse(s.startAt) <= now + 7 * DAY)
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .map((s) => ({ startAt: s.startAt, endAt: s.endAt, name: byId.get(s.classTypeId)?.name ?? "", color: byId.get(s.classTypeId)?.color ?? "" }));
}

/** Passes on sale, cheapest first. */
export function passesOnSale(passes: Pass[]): PagePass[] {
  return passes
    .filter((p) => p.isActive !== false)
    .sort((a, b) => (a.price ?? 0) - (b.price ?? 0))
    .map((p) => ({ name: p.name, kind: p.kind, durationDays: p.durationDays ?? 0, visits: p.visits ?? 0, price: p.price ?? 0 }));
}
