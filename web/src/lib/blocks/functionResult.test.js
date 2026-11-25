import { describe, expect, it } from "vitest";
import { isPendingRun } from "./functionResult";
describe("a queued function run is not a success", () => {
    it("spots Blocks' queued answer and leaves real answers alone", () => {
        expect(isPendingRun({ runId: "4d93", status: "QUEUED" })).toBe(true);
        expect(isPendingRun({ runId: "4d93", status: "Running" })).toBe(true);
        expect(isPendingRun({ receiptNo: "R-000017", paid: 2250 })).toBe(false);
        expect(isPendingRun({ runId: "4d93", status: "SUCCEEDED" })).toBe(false);
        expect(isPendingRun(undefined)).toBe(false);
    });
});
