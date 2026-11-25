import { describe, expect, it } from "vitest";
import { parseCsv, parseDate, planImport, templateCsv, TEMPLATE_HEADERS } from "./importRules";
const ctx = (over = {}) => ({
    existingPhones: new Set(["+8801711111111"]),
    existingMemberNos: ["M-0020"],
    branches: [{ itemId: "b1", name: "Dhanmondi" }, { itemId: "b2", name: "Uttara" }],
    passes: [{ itemId: "p1", name: "Monthly Gym" }],
    defaultBranchId: "b1",
    today: new Date("2026-11-23T10:00:00Z"),
    ...over
});
describe("parseCsv", () => {
    it("reads quotes, commas and line breaks", () => {
        expect(parseCsv('a,"b, c","d ""e"""\r\n1,2,3\n')).toEqual([["a", "b, c", 'd "e"'], ["1", "2", "3"]]);
    });
    it("round-trips the template", () => {
        expect(parseCsv(templateCsv())[0]).toEqual([...TEMPLATE_HEADERS]);
    });
});
describe("parseDate", () => {
    it("reads the common forms and refuses impossible dates", () => {
        expect(parseDate("30/11/2026")).toBe("2026-11-30");
        expect(parseDate("2026-03-01")).toBe("2026-03-01");
        expect(parseDate(46000)).toBe("2025-12-09");
        expect(parseDate(new Date(Date.UTC(2026, 0, 5)))).toBe("2026-01-05");
        expect(parseDate("31/02/2026")).toBeUndefined();
        expect(parseDate("next week")).toBeUndefined();
    });
});
describe("planImport (FR-BD-03)", () => {
    const heading = [...TEMPLATE_HEADERS];
    it("imports good rows with member numbers and marks bad rows with a reason", () => {
        const plan = planImport([
            heading,
            ["Rahim Uddin", "01712345678", "", "male", "Uttara", "01/03/2026", "Monthly Gym", "30/11/2026"],
            ["", "01712345679"],
            ["Karim", "12345"],
            ["Sadia", "01812345678", "", "", "Banani"],
            ["Nusrat", "01912345678", "", "", "", "", "Platinum", "01/12/2026"],
            ["Mim", "01612345678", "", "", "", "", "Monthly Gym", "soon"],
            ["Tanvir", "01512345678"]
        ], ctx());
        expect(plan.good.map((g) => [g.fullName, g.memberNo, g.homeLocationId])).toEqual([["Rahim Uddin", "M-0021", "b2"], ["Tanvir", "M-0022", "b1"]]);
        expect(plan.good[0]).toMatchObject({ phone: "+8801712345678", passTypeId: "p1", passEndsOn: "2026-11-30", joinedOn: "2026-03-01T00:00:00.000Z" });
        expect(plan.good[1]?.joinedOn).toBe("2026-11-23T00:00:00.000Z");
        expect(plan.bad.map((b) => [b.line, b.problem.key])).toEqual([
            [3, "import.error.name"], [4, "import.error.phone"], [5, "import.error.branch"], [6, "import.error.pass"], [7, "import.error.date"]
        ]);
    });
    it("adds nobody twice: existing phones are skipped, repeats in the file are flagged", () => {
        const plan = planImport([["Old member", "01711111111"], ["New", "01722222222"], ["New again", "01722222222"]], ctx());
        expect(plan.alreadyMembers).toBe(1);
        expect(plan.good).toHaveLength(1);
        expect(plan.bad[0]?.problem).toEqual({ key: "import.error.twice", vars: { line: 2 } });
    });
    it("plans 500 rows quickly", () => {
        const rows = Array.from({ length: 500 }, (_, i) => [`Member ${i}`, `0171${String(i).padStart(7, "0")}`]);
        const started = Date.now();
        expect(planImport(rows, ctx()).good).toHaveLength(500);
        expect(Date.now() - started).toBeLessThan(1000);
    });
});
