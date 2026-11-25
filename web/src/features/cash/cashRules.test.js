import { describe, expect, it } from "vitest";
import { openCash, signedTaka } from "./cashRules";
describe("cash to hand over", () => {
    it("counts my paid payments not yet closed", () => {
        const rows = [
            { receivedByStaffId: "me", status: "paid", cashDayId: "", amount: 1500 },
            { receivedByStaffId: "me", status: "voided", cashDayId: "", amount: 500 },
            { receivedByStaffId: "me", status: "paid", cashDayId: "x", amount: 700 },
            { receivedByStaffId: "you", status: "paid", cashDayId: "", amount: 900 }
        ];
        expect(openCash(rows, "me")).toEqual({ expected: 1500, count: 1, addedLater: 0 });
        expect(openCash([...rows, { receivedByStaffId: "me", status: "paid", cashDayId: "", amount: 300, backdated: true }], "me")).toEqual({ expected: 1800, count: 2, addedLater: 300 });
        expect(openCash([...rows, { receivedByStaffId: "me", status: "paid", cashDayId: "", amount: 2000, method: "bkash" }], "me").expected).toBe(1500);
        expect(signedTaka(-500)).toMatch(/^−৳/);
    });
});
