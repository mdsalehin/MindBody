import { describe, expect, it } from "vitest";
import { blankPass, passFormProblem, passRow } from "./passRules";
describe("pass types (FR-PAS-01..04)", () => {
    it("makes a day pass, a month, three months and a 10-class pack with one form", () => {
        const base = blankPass("gym");
        const day = { ...base, name: "Day pass", durationDays: 1, price: 300 };
        const month = { ...base, name: "1 month", durationDays: 30, price: 1500 };
        const quarter = { ...base, name: "3 months", durationDays: 90, price: 4000 };
        const pack = { ...base, name: "10-class pack", kind: "visits", visits: 10, durationDays: 60, coversClasses: true, price: 2500, allowFreeze: false };
        for (const pass of [day, month, quarter, pack])
            expect(passFormProblem(pass)).toBeUndefined();
    });
    it("checks the freeze rules only when freezing is allowed", () => {
        const pass = { ...blankPass("gym"), name: "Monthly", price: 1500 };
        expect(passFormProblem({ ...pass, maxFreezeDays: 0 })).toBe("passes.error.freezeDays");
        expect(passFormProblem({ ...pass, freezeFee: -1 })).toBe("passes.error.freezeFee");
        expect(passFormProblem({ ...pass, allowFreeze: false, maxFreezeDays: 0 })).toBeUndefined();
    });
    it("saves visits and freeze values only where they apply", () => {
        const row = passRow({ ...blankPass("gym"), name: " Monthly ", visits: 9, allowFreeze: false, maxFreezeDays: 15, freezeFee: 200 });
        expect(row).toMatchObject({ name: "Monthly", visits: 0, maxFreezeDays: 0, freezeFee: 0 });
    });
    it("starts gyms on a monthly pass and studios on a class pack", () => {
        expect(blankPass("gym")).toMatchObject({ kind: "time", coversClasses: false, allowFreeze: true });
        expect(blankPass("studio")).toMatchObject({ kind: "visits", visits: 10, coversClasses: true });
    });
});
