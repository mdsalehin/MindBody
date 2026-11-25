import { describe, expect, it } from "vitest";
import { daysLeft, inBin } from "./binRules";
const NOW = Date.parse("2026-11-24T12:00:00Z");
const ago = (days) => new Date(NOW - days * 86_400_000).toISOString();
describe("the bin (FR-EASY-04)", () => {
    it("keeps removed things 30 days", () => {
        expect(daysLeft(ago(0), NOW)).toBe(30);
        expect(daysLeft(ago(29.5), NOW)).toBe(1);
        expect(inBin(ago(29.5), NOW)).toBe(true);
        expect(inBin(ago(30.1), NOW)).toBe(false);
    });
    it("leaves out things removed before the bin existed", () => {
        expect(inBin(undefined, NOW)).toBe(false);
        expect(inBin(null, NOW)).toBe(false);
    });
});
