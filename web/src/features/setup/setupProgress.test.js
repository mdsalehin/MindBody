import { describe, expect, it } from "vitest";
import { clampGrace, defaultPass, doneSteps, isCapacityValid, isGraceValid, isSetupDone, passProblem } from "./setupProgress";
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
describe("first pass", () => {
    it("suggests a monthly pass for a gym and a class pack for a studio", () => {
        expect(defaultPass("gym")).toMatchObject({ kind: "time", durationDays: 30, price: 1500 });
        expect(defaultPass("studio")).toMatchObject({ kind: "visits", visits: 8 });
    });
    it("counts the pass step once an active pass exists", () => {
        expect(doneSteps({ businessType: "gym", name: "Flow" }, [], [], [{ isActive: true }]).has("pass")).toBe(true);
        expect(doneSteps({ businessType: "gym", name: "Flow" }, [], [], [{ isActive: false }]).has("pass")).toBe(false);
    });
    it("explains what is wrong with a pass", () => {
        const good = defaultPass("gym");
        expect(passProblem(good)).toBeUndefined();
        expect(passProblem({ ...good, name: "" })).toBe("wizard.pass.error.name");
        expect(passProblem({ ...good, durationDays: 0 })).toBe("wizard.pass.error.days");
        expect(passProblem({ ...defaultPass("studio"), visits: 0 })).toBe("wizard.pass.error.visits");
        expect(passProblem({ ...good, price: -5 })).toBe("wizard.pass.error.money");
    });
});
