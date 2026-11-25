import { useMemo } from "react";
import { useRecords } from "../studio/model";
import { roadTo5 } from "./roadRules";
import type { Road } from "./roadRules";

/** Road to 5 for every member, from their check-ins that let them in. */
export function useRoads(): Map<string, Road> {
  const members = useRecords("member").data;
  const checkIns = useRecords("checkIn").data;
  return useMemo(() => {
    const visits = new Map<string, string[]>();
    for (const c of checkIns ?? []) if (c.result !== "blocked") visits.set(c.memberId, [...(visits.get(c.memberId) ?? []), c.at]);
    const now = Date.now();
    return new Map((members ?? []).map((m) => [m.itemId, roadTo5(m.joinedOn, visits.get(m.itemId) ?? [], now)]));
  }, [members, checkIns]);
}
