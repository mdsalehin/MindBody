import { describe, expect, it } from "vitest";
import { attendOpen, cancelPreview, sortForList } from "./bookingRules";
const NOW = Date.parse("2026-11-25T06:00:00Z");
const h = (n) => new Date(NOW + n * 3_600_000).toISOString();
describe("booking list and cancel preview (FR-BKG-04)", () => {
    it("says whether the credit comes back", () => {
        expect(cancelPreview("booked", h(24), 12, NOW)).toBe("free");
        expect(cancelPreview("booked", h(5), 12, NOW)).toBe("late");
        expect(cancelPreview("booked", h(5), null, NOW)).toBe("late");
        expect(cancelPreview("waitlist", h(5), 12, NOW)).toBe("leave-waitlist");
        expect(cancelPreview("booked", h(-1), 12, NOW)).toBe("started");
    });
    it("lists booked people, then the waitlist in line order", () => {
        const { booked, waiting } = sortForList([
            { status: "waitlist", waitSince: h(-1) }, { status: "booked", bookedAt: h(-3) }, { status: "waitlist", waitSince: h(-2) }, { status: "cancelled" }
        ]);
        expect(booked).toHaveLength(1);
        expect(waiting.map((w) => w.waitSince)).toEqual([h(-2), h(-1)]);
    });
});
describe("check-in window (FR-CHK-03)", () => {
    it("opens 30 minutes before and closes 30 minutes after", () => {
        const cls = { startAt: h(1), endAt: h(2), status: "Scheduled" };
        expect(attendOpen(cls, NOW)).toBe(false);
        expect(attendOpen(cls, NOW + 31 * 60_000)).toBe(true);
        expect(attendOpen(cls, NOW + 151 * 60_000)).toBe(false);
    });
});
