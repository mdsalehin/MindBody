import { describe, expect, it } from "vitest";
import { clampGrace, doneSteps, isCapacityValid, isGraceValid, isSetupDone } from "./setupProgress";

describe("setup progress", () => {
  it("a brand-new studio from the admin has a type and a name, nothing else", () => {
    const studio = { businessType: "gym", name: "Iron Temple" };
    expect([...doneSteps(studio, [], [])].sort()).toEqual(["details", "type"]);
    expect(isSetupDone(studio, [], [])).toBe(false);
  });

  it("is done with a branch and a room", () => {
    expect(isSetupDone({ businessType: "studio", name: "Flow" }, [{ isArchived: false }], [{}])).toBe(true);
  });

  it("ignores archived branches and rooms", () => {
    expect(isSetupDone({ businessType: "gym", name: "Flow" }, [{ isArchived: true }], [{ isArchived: false }])).toBe(false);
  });

  it("needs a known business type", () => {
    expect(doneSteps({ businessType: "", name: "Flow" }, [], []).has("type")).toBe(false);
    expect(doneSteps(undefined, [], []).size).toBe(0);
  });
});

describe("clampGrace", () => {
  it("keeps grace days between 0 and 14", () => {
    expect(clampGrace("4")).toBe(4);
    expect(clampGrace(-2)).toBe(0);
    expect(clampGrace(40)).toBe(14);
    expect(clampGrace("abc")).toBe(3);
    expect(clampGrace(2.6)).toBe(3);
  });
});

describe("PRD ranges", () => {
  it("grace days must be a whole number from 0 to 14 (FR-SET-02)", () => {
    expect([0, 3, 14].every(isGraceValid)).toBe(true);
    expect([-1, 15, 2.5, "x"].some(isGraceValid)).toBe(false);
  });

  it("room capacity must be a whole number from 1 to 500 (FR-SET-04)", () => {
    expect([1, 40, 500].every(isCapacityValid)).toBe(true);
    expect([0, 501, 12.5, ""].some(isCapacityValid)).toBe(false);
  });
});
