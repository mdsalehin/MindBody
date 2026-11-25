import { describe, expect, it } from "vitest";
import { roadMatches, roadTo5 } from "./roadRules";

const NOW = Date.parse("2026-11-25T06:00:00Z");
const ago = (d: number) => new Date(NOW - d * 86_400_000).toISOString();

describe("Road to 5 (FR-COM-03)", () => {
  it("counts visits in the first 30 days", () => {
    expect(roadTo5(ago(10), [ago(9), ago(5)], NOW)).toEqual({ state: "on-road", count: 2, daysAbsent: 5, atRisk: false });
    expect(roadTo5(ago(20), [ago(19), ago(18), ago(16), ago(12), ago(3)], NOW)).toMatchObject({ state: "done", count: 5 });
  });
  it("flags a new member away 7 days or more, counting from joining when they never came", () => {
    expect(roadTo5(ago(12), [ago(11)], NOW)).toMatchObject({ state: "on-road", count: 1, daysAbsent: 11, atRisk: true });
    expect(roadTo5(ago(8), [], NOW)).toMatchObject({ state: "on-road", count: 0, daysAbsent: 8, atRisk: true });
    expect(roadTo5(ago(3), [], NOW)).toMatchObject({ atRisk: false });
  });
  it("ends after 30 days", () => {
    expect(roadTo5(ago(40), [ago(39), ago(38)], NOW)).toMatchObject({ state: "missed", count: 2, atRisk: false });
    expect(roadTo5(ago(400), [], NOW).state).toBe("settled");
    expect(roadTo5(null, [], NOW).state).toBe("settled");
  });
  it("filters the Members list by road", () => {
    const away = roadTo5(ago(9), [], NOW);
    const done = roadTo5(ago(9), [ago(5), ago(4), ago(3), ago(2), ago(1)], NOW);
    expect(roadMatches(away, "atRisk")).toBe(true);
    expect(roadMatches(away, "onRoad")).toBe(true);
    expect(roadMatches(done, "onRoad")).toBe(false);
    expect(roadMatches(done, "done")).toBe(true);
    expect(roadMatches(undefined, "all")).toBe(true);
    expect(roadMatches(undefined, "atRisk")).toBe(false);
  });
});
