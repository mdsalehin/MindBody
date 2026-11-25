import { describe, expect, it } from "vitest";
import { memberIdFromQr, qrText } from "./memberQr";
describe("member QR card (FR-CHK-01)", () => {
    it("round-trips the member id and ignores other codes", () => {
        const id = "0a54d196-c31c-4c00-9ead-a19dc6898abe";
        expect(memberIdFromQr(qrText(id))).toBe(id);
        expect(memberIdFromQr(` pulse-m:${id} `)).toBe(id);
        expect(memberIdFromQr("https://example.com")).toBeUndefined();
        expect(memberIdFromQr("PULSE-M:<script>")).toBeUndefined();
    });
});
