import { describe, expect, it } from "vitest";
import { pickMyStudio } from "./myStudio";
describe("pickMyStudio", () => {
    it("returns the studio of the person's staff row", () => {
        expect(pickMyStudio([{ itemId: "s1", studioId: "demo-flow-fitness", fullName: "Nadia Akter", status: "active", isArchived: false }])).toEqual({
            studioId: "demo-flow-fitness",
            staffId: "s1",
            fullName: "Nadia Akter"
        });
    });
    it("skips disabled, archived, test and studio-less rows", () => {
        expect(pickMyStudio([
            { itemId: "a", studioId: "x", status: "disabled" },
            { itemId: "b", studioId: "x", isArchived: true },
            { itemId: "c", studioId: "rule-test" },
            { itemId: "d", studioId: "" },
            { itemId: "e" }
        ])).toBeUndefined();
    });
    it("returns nothing for a person with no staff row", () => {
        expect(pickMyStudio([])).toBeUndefined();
    });
    it("treats a row without a status as active", () => {
        expect(pickMyStudio([{ itemId: "s2", studioId: "y" }])?.studioId).toBe("y");
    });
});
