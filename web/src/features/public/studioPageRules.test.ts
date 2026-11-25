import { describe, expect, it } from "vitest";
import { passesOnSale, studioFromPath, upcomingClasses } from "./studioPageRules";

const NOW = Date.parse("2026-11-26T06:00:00Z");
const h = (n: number) => new Date(NOW + n * 3_600_000).toISOString();

describe("a studio's own page (FR-COM-04)", () => {
  it("reads the studio from the link", () => {
    expect(studioFromPath("/studio/demo-flow-fitness")).toBe("demo-flow-fitness");
    expect(studioFromPath("/studio/")).toBeUndefined();
    expect(studioFromPath("/studio/a/b")).toBeUndefined();
  });
  it("shows the next 7 days of classes in order, without cancelled or past ones", () => {
    const kinds = [{ itemId: "y", name: "Yoga Flow", color: "#0d7a62" }];
    const s = (start: number, status = "Scheduled") => ({ classTypeId: "y", startAt: h(start), endAt: h(start + 1), status });
    const list = upcomingClasses([s(30), s(5), s(8, "Cancelled"), s(-2), s(24 * 8)], kinds, NOW);
    expect(list.map((c) => c.startAt)).toEqual([h(5), h(30)]);
    expect(list[0]?.name).toBe("Yoga Flow");
  });
  it("lists passes on sale, cheapest first", () => {
    const p = (name: string, price: number, isActive = true) => ({ name, kind: "time", durationDays: 30, visits: 0, price, isActive });
    expect(passesOnSale([p("Monthly", 3000), p("Old", 100, false), p("Pack", 2400)]).map((x) => x.name)).toEqual(["Pack", "Monthly"]);
  });
});
