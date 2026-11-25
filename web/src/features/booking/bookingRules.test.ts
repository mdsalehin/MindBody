import { describe, expect, it } from "vitest";
import { cancelPreview, sortForList } from "./bookingRules";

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
  it("lists booked people, then the waitlist in line order", () => {
    const { booked, waiting } = sortForList([
      { status: "waitlist", waitSince: h(-1) }, { status: "booked", bookedAt: h(-3) }, { status: "waitlist", waitSince: h(-2) }, { status: "cancelled" }
    ]);
    expect(booked).toHaveLength(1);
    expect(waiting.map((w) => w.waitSince)).toEqual([h(-2), h(-1)]);
  });
});
