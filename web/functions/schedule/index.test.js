import { describe, expect, it } from "vitest";
import { checkSessions, findClashes, localDay, onHolidays, overlaps } from "./index.js";

const at = (h, m = 0) => `2026-12-07T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00.000Z`;

describe("schedule checks (FR-SCH-03, FR-SCH-04, FR-SET-06)", () => {
  const tania = { itemId: "s1", roomId: "r1", instructorId: "tania", startAt: at(7), endAt: at(8), status: "Scheduled" };

  it("blocks Tania at 07:30 while she teaches 07:00–08:00", () => {
    expect(findClashes([{ startAt: at(7, 30), endAt: at(8, 30) }], "r2", "tania", [tania])).toEqual([{ startAt: at(7, 30), reason: "instructor", otherId: "s1", otherStartAt: at(7), otherEndAt: at(8) }]);
  });

  it("blocks the same room and allows back-to-back", () => {
    expect(findClashes([{ startAt: at(7, 15), endAt: at(7, 45) }], "r1", "rafi", [tania])[0]?.reason).toBe("room");
    expect(findClashes([{ startAt: at(8), endAt: at(9) }], "r1", "tania", [tania])).toEqual([]);
  });

  it("ignores cancelled classes", () => {
    expect(findClashes([{ startAt: at(7), endAt: at(8) }], "r1", "tania", [{ ...tania, status: "Cancelled" }])).toEqual([]);
  });

  it("checks the session list", () => {
    expect(checkSessions([])).toBe("no_sessions");
    expect(checkSessions([{ startAt: at(7), endAt: at(7, 3) }])).toBe("bad_times");
    expect(checkSessions([{ startAt: at(7), endAt: at(12) }])).toBe("bad_times");
    expect(checkSessions(Array.from({ length: 365 }, () => ({ startAt: at(7), endAt: at(8) })))).toBe("too_many");
    expect(checkSessions([{ startAt: at(7), endAt: at(8) }])).toBeUndefined();
  });

  it("finds classes on a holiday by the studio's local day", () => {
    // 2026-12-15 20:00 UTC is already 16 December in Dhaka (UTC+6).
    expect(localDay("2026-12-15T20:00:00.000Z", "Asia/Dhaka")).toBe("2026-12-16");
    expect(onHolidays([{ startAt: "2026-12-15T20:00:00.000Z", endAt: "2026-12-15T21:00:00.000Z" }], new Set(["2026-12-16"]), "Asia/Dhaka")).toHaveLength(1);
    expect(overlaps({ startAt: at(7), endAt: at(8) }, { startAt: at(8), endAt: at(9) })).toBe(false);
  });
});
