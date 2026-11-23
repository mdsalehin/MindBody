import { describe, expect, it } from "vitest";
import { clampGrace, doneSteps, isSetupDone } from "./setupProgress";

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
  it("keeps grace days between 0 and 15", () => {
    expect(clampGrace("4")).toBe(4);
    expect(clampGrace(-2)).toBe(0);
    expect(clampGrace(40)).toBe(15);
    expect(clampGrace("abc")).toBe(3);
    expect(clampGrace(2.6)).toBe(3);
  });
});
