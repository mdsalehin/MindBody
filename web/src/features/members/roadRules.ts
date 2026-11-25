// "Road to 5" (FR-COM-03): a new member who comes 5 times in their first 30 days tends to stay.
// Visits are check-ins that let them in (ok or grace); class check-ins count too.
const DAY = 86_400_000;
export const ROAD_GOAL = 5;
export const ROAD_DAYS = 30;
export const NUDGE_AFTER_DAYS = 7;

export type Road = { state: "on-road" | "done" | "missed" | "settled"; count: number; daysAbsent: number; atRisk: boolean };

/**
 * Where a member is on the road: "on-road" inside the first 30 days with fewer than 5 visits,
 * "done" once 5 are reached in that time, "missed" after 30 days short of 5, "settled" for
 * members who joined before the road existed for them (more than 30 days ago with no record of it).
 * atRisk: on the road and away 7 days or more (counted from the last visit, or from joining).
 */
export function roadTo5(joinedOn: string | null | undefined, visits: readonly string[], now: number): Road {
  const joined = Date.parse(joinedOn ?? "");
  if (!Number.isFinite(joined)) return { state: "settled", count: 0, daysAbsent: 0, atRisk: false };
  const end = joined + ROAD_DAYS * DAY;
  const inWindow = visits.map((v) => Date.parse(v)).filter((t) => t >= joined - DAY && t <= end).sort((a, b) => a - b);
  const count = Math.min(inWindow.length, ROAD_GOAL);
  if (inWindow.length >= ROAD_GOAL) return { state: "done", count: ROAD_GOAL, daysAbsent: 0, atRisk: false };
  if (now > end) return { state: inWindow.length ? "missed" : "settled", count, daysAbsent: 0, atRisk: false };
  const last = inWindow.length ? inWindow[inWindow.length - 1]! : joined;
  const daysAbsent = Math.floor((now - last) / DAY);
  return { state: "on-road", count, daysAbsent, atRisk: daysAbsent >= NUDGE_AFTER_DAYS };
}

export type RoadFilter = "all" | "atRisk" | "onRoad" | "done";

/** The Detailed view's Road to 5 filter on the Members list. */
export function roadMatches(road: Road | undefined, filter: RoadFilter): boolean {
  if (filter === "all") return true;
  if (!road) return false;
  if (filter === "atRisk") return road.atRisk;
  if (filter === "onRoad") return road.state === "on-road";
  return road.state === "done";
}
