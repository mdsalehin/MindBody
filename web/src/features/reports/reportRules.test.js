import { describe, expect, it } from "vitest";
import { buildReport, endingSoon, periodOf, toCsv } from "./reportRules";
const at = (day, time = "10:00:00") => new Date(`${day}T${time}`).toISOString();
describe("report periods", () => {
    it("covers a day, a Saturday-to-Friday week and a calendar month", () => {
        expect(periodOf("day", "2026-11-24")).toMatchObject({ from: "2026-11-24", to: "2026-11-24" });
        // 2026-11-24 is a Tuesday; its week starts Saturday 21 November.
        expect(periodOf("week", "2026-11-24")).toMatchObject({ from: "2026-11-21", to: "2026-11-27" });
        expect(periodOf("week", "2026-11-21").from).toBe("2026-11-21");
        const feb = periodOf("month", "2028-02-10");
        expect(feb).toMatchObject({ from: "2028-02-01", to: "2028-02-29" });
        expect(feb.days).toHaveLength(29);
    });
});
describe("the owner's report (FR-REP-01)", () => {
    const period = periodOf("week", "2026-11-24");
    const payments = [
        { amount: 2500, method: "cash", status: "paid", receivedAt: at("2026-11-22"), receivedByStaffId: "own" },
        { amount: 1500, method: "cash", status: "paid", receivedAt: at("2026-11-24"), receivedByStaffId: "desk" },
        { amount: 500, method: "cash", status: "voided", receivedAt: at("2026-11-24"), receivedByStaffId: "desk" },
        { amount: 900, method: "cash", status: "paid", receivedAt: at("2026-11-10"), receivedByStaffId: "desk" }
    ];
    const visits = [
        { memberId: "a", at: at("2026-11-22"), result: "ok" },
        { memberId: "a", at: at("2026-11-23"), result: "ok" },
        { memberId: "b", at: at("2026-11-24"), result: "grace" },
        { memberId: "c", at: at("2026-11-24"), result: "blocked" }
    ];
    const passes = [
        { memberId: "a", startDate: at("2026-11-01"), endDate: at("2026-12-01"), status: "active", due: 0 },
        { memberId: "b", startDate: at("2026-10-01"), endDate: at("2026-11-23"), status: "active", due: 1000 },
        { memberId: "d", startDate: at("2026-11-01"), endDate: at("2026-12-01"), status: "voided", due: 700 }
    ];
    const closes = [{ staffId: "desk", closedAt: at("2026-11-24", "20:00:00"), expected: 1500, counted: 1400, difference: -100 }];
    const report = buildReport({ period, payments, visits, passes, closes, now: Date.parse(at("2026-11-24", "21:00:00")) });
    it("adds income without voided payments, by method", () => {
        expect(report.income).toBe(4000);
        expect(report.byMethod).toEqual([{ method: "cash", amount: 4000, count: 2 }]);
        expect(report.voided).toEqual({ count: 1, amount: 500 });
    });
    it("counts visits, visitors and people turned away", () => {
        expect(report).toMatchObject({ visits: 3, visitors: 2, turnedAway: 1 });
        expect(report.perDay.find((d) => d.day === "2026-11-24")).toEqual({ day: "2026-11-24", income: 1500, visits: 1 });
    });
    it("counts active members and money still due (voided passes left out)", () => {
        expect(report.activeMembers).toBe(1);
        expect(report.dueNow).toBe(1000);
    });
    it("sets each person's cash taken against their cash closes", () => {
        expect(report.perStaff).toEqual([
            { staffId: "own", taken: 2500, handedOver: 0, difference: 0, closes: 0 },
            { staffId: "desk", taken: 1500, handedOver: 1400, difference: -100, closes: 1 }
        ]);
    });
});
describe("CSV export (FR-REP-02)", () => {
    it("quotes, keeps Bangla, and defuses formulas", () => {
        const csv = toCsv(["name", "note"], [["রহিম", 'said "hi", left'], ["=HYPERLINK(x)", "+8801712"], ["-500", null]]);
        expect(csv.startsWith("﻿")).toBe(true);
        expect(csv).toContain('রহিম,"said ""hi"", left"');
        expect(csv).toContain("'=HYPERLINK(x),+8801712");
        expect(csv).toContain("-500,\r\n");
    });
});
describe("passes ending soon (Today page)", () => {
    it("counts members whose last pass ends in the next 3 days", () => {
        const now = Date.parse("2026-11-25T06:00:00Z");
        const day = (n) => new Date(now + n * 86_400_000).toISOString();
        const passes = [
            { memberId: "a", endDate: day(2), status: "active" },
            { memberId: "b", endDate: day(2), status: "active" }, { memberId: "b", endDate: day(32), status: "active" },
            { memberId: "c", endDate: day(5), status: "active" },
            { memberId: "d", endDate: day(1), status: "cancelled" }
        ];
        expect(endingSoon(passes, now)).toBe(1);
    });
});
