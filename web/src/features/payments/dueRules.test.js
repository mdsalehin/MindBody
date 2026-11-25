import { describe, expect, it } from "vitest";
import { daysOverdue, dueList, income } from "./dueRules";
const NOW = Date.parse("2026-12-05T10:00:00Z");
describe("dues", () => {
    it("counts whole days past the promise", () => {
        expect(daysOverdue("2026-11-30T12:00:00Z", NOW)).toBe(4);
        expect(daysOverdue("2026-12-10T12:00:00Z", NOW)).toBe(0);
        expect(daysOverdue(null, NOW)).toBe(0);
    });
    it("lists money due, oldest promise first", () => {
        const list = dueList([
            { id: "b", due: 500, promisedDate: "2026-12-01" },
            { id: "x", due: 0, promisedDate: "2026-11-01" },
            { id: "a", due: 1000, promisedDate: "2026-11-20" },
            { id: "v", due: 300, status: "voided", promisedDate: "2026-11-01" }
        ]);
        expect(list.map((p) => p.id)).toEqual(["a", "b"]);
    });
    it("leaves voided payments out of income", () => {
        expect(income([{ amount: 2500, status: "paid" }, { amount: 500, status: "voided" }, { amount: 1500 }])).toBe(4000);
    });
});
