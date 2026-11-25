import { describe, expect, it } from "vitest";
import { findClashes, occurrencesOf, startOfWeek } from "./scheduling";
const base = { startTime: "07:00", startDate: "2026-11-16", durationMinutes: 60 }; // 16 Nov 2026 is a Monday
describe("occurrencesOf", () => {
    it("makes one class per chosen weekday for each week", () => {
        const result = occurrencesOf({ ...base, daysOfWeek: [1, 3], weeks: 2 }); // Mon + Wed
        expect(result.map((o) => o.startAt.getDate())).toEqual([16, 18, 23, 25]);
        expect(result[0]?.startAt.getHours()).toBe(7);
        expect(result[0]?.endAt.getHours()).toBe(8);
    });
    it("counts weeks from the start date, not from Monday", () => {
        // Starts Wed 18th; one week runs to Tue 24th, so the only Monday is the 23rd.
        const result = occurrencesOf({ ...base, startDate: "2026-11-18", daysOfWeek: [1], weeks: 1 });
        expect(result.map((o) => o.startAt.getDate())).toEqual([23]);
    });
    it("rejects bad input with a clear message", () => {
        expect(() => occurrencesOf({ ...base, daysOfWeek: [], weeks: 1 })).toThrow("Pick at least one day.");
        expect(() => occurrencesOf({ ...base, daysOfWeek: [1], weeks: 0 })).toThrow("Weeks must be between");
        expect(() => occurrencesOf({ ...base, startTime: "7am", daysOfWeek: [1], weeks: 1 })).toThrow("Time must look like");
    });
});
describe("findClashes", () => {
    const monday7 = { startAt: new Date(2026, 10, 16, 7, 0), endAt: new Date(2026, 10, 16, 8, 0) };
    it("flags the same room at an overlapping time", () => {
        const existing = [{ itemId: "s1", roomId: "r1", instructorId: "other", startAt: new Date(2026, 10, 16, 7, 30), endAt: new Date(2026, 10, 16, 8, 30) }];
        expect(findClashes([monday7], "r1", "i1", existing)).toEqual([{ when: monday7.startAt, reason: "room", otherId: "s1" }]);
    });
    it("flags the same instructor in another room", () => {
        const existing = [{ itemId: "s2", roomId: "r2", instructorId: "i1", startAt: monday7.startAt, endAt: monday7.endAt }];
        expect(findClashes([monday7], "r1", "i1", existing)[0]?.reason).toBe("instructor");
    });
    it("allows back-to-back classes", () => {
        const existing = [{ roomId: "r1", instructorId: "i1", startAt: new Date(2026, 10, 16, 8, 0), endAt: new Date(2026, 10, 16, 9, 0) }];
        expect(findClashes([monday7], "r1", "i1", existing)).toEqual([]);
    });
});
describe("startOfWeek", () => {
    it("returns Monday for a Sunday", () => {
        expect(startOfWeek(new Date(2026, 10, 22)).getDate()).toBe(16);
    });
});
describe("holidays (FR-SET-06)", () => {
    it("leaves holiday dates out of a new weekly class", async () => {
        const { planClasses } = await import("./scheduling");
        const rule = { daysOfWeek: [1, 3], startTime: "07:00", startDate: "2026-12-07", weeks: 4, durationMinutes: 60 };
        const plan = planClasses(rule, "r1", "i1", [], new Set(["2026-12-09"]));
        expect(plan.occurrences).toHaveLength(7);
        expect(plan.skipped).toHaveLength(1);
    });
});
