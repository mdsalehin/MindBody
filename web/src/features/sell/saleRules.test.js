import { describe, expect, it } from "vitest";
import { isFirstPass, saleTotal, sellable } from "./saleRules";
const monthly = { price: 1500, admissionFee: 1000, isIntroOffer: false, isActive: true };
const intro = { price: 500, admissionFee: 0, isIntroOffer: true, isActive: true };
describe("sale preview", () => {
    it("adds the admission fee on a first pass only, unless waived", () => {
        expect(saleTotal(monthly, [], false)).toEqual({ total: 2500, admission: 1000 });
        expect(saleTotal(monthly, [], true)).toEqual({ total: 1500, admission: 0 });
        expect(saleTotal(monthly, [{ status: "expired" }], false)).toEqual({ total: 1500, admission: 0 });
    });
    it("offers intro passes only to first-timers and hides stopped passes", () => {
        expect(sellable([monthly, intro, { ...monthly, isActive: false }], [])).toHaveLength(2);
        expect(sellable([monthly, intro], [{ status: "active" }])).toEqual([monthly]);
        expect(isFirstPass([{ status: "voided" }, { status: "archived" }])).toBe(true);
    });
});
