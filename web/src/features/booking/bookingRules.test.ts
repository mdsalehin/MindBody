import { describe, expect, it } from "vitest";
import { attendOpen, canFixNoShow, cancelPreview, sortForList } from "./bookingRules";

const NOW = Date.parse("2026-11-25T06:00:00Z");
const h = (n: number) => new Date(NOW + n * 3_600_000).toISOString();

describe("booking list and cancel preview (FR-BKG-04)", () => {
  it("says whether the credit comes back", () => {
    expect(cancelPreview("booked", h(24), 12, NOW)).toBe("free");
    expect(cancelPreview("booked", h(5), 12, NOW)).toBe("late");
    expect(cancelPreview("booked", h(5), null, NOW)).toBe("late");
    expect(cancelPreview("waitlist", h(5), 12, NOW)).toBe("leave-waitlist");
    expect(cancelPreview("booked", h(-1), 12, NOW)).toBe("started");
  });
  it("lists booked people, then the waitlist in line order (first saved first)", () => {
    const { booked, waiting } = sortForList([
      { status: "waitlist", CreatedDate: h(-1) }, { status: "booked", CreatedDate: h(-3) }, { status: "waitlist", CreatedDate: h(-2) }, { status: "cancelled" }
    ]);
    expect(booked).toHaveLength(1);
    expect(waiting.map((w) => w.CreatedDate)).toEqual([h(-2), h(-1)]);
  });
});

describe("check-in window (FR-CHK-03)", () => {
  it("opens 30 minutes before and closes 15 minutes after (BR-07)", () => {
    const cls = { startAt: h(1), endAt: h(2), status: "Scheduled" };
    expect(attendOpen(cls, NOW)).toBe(false);
    expect(attendOpen(cls, NOW + 31 * 60_000)).toBe(true);
    expect(attendOpen(cls, NOW + 135 * 60_000)).toBe(true);
    expect(attendOpen(cls, NOW + 136 * 60_000)).toBe(false);
  });
  it("offers 'Was here' for a no-show until 24 hours after the class (FR-CHK-05)", () => {
    const cls = { startAt: h(1), endAt: h(2), status: "Scheduled" };
    expect(canFixNoShow(cls, NOW + 135 * 60_000)).toBe(false);
    expect(canFixNoShow(cls, NOW + 136 * 60_000)).toBe(true);
    expect(canFixNoShow(cls, NOW + 26 * 3_600_000 + 60_000)).toBe(false);
  });
});
