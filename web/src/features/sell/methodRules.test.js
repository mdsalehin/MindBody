import { describe, expect, it } from "vitest";
import { cleanTrx, methodProblem } from "./methodRules";
describe("payment method and TrxID (FR-PAY-01, FR-SAFE-03)", () => {
    it("asks wallets for a TrxID of 8–12 letters or digits", () => {
        expect(methodProblem("cash", "")).toBe("");
        expect(methodProblem("bkash", "")).toBe("trx_needed");
        expect(methodProblem("nagad", "12-3")).toBe("trx_bad");
        expect(methodProblem("rocket", " 9ab3cd71ef ")).toBe("");
        expect(methodProblem("card", "")).toBe("");
        expect(cleanTrx(" 9ab3 cd71ef ")).toBe("9AB3CD71EF");
    });
});
