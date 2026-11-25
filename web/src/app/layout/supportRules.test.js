import { describe, expect, it } from "vitest";
import { supportLink, supportOpen, waNumber } from "./supportRules";
describe("Help on WhatsApp (FR-EASY-06)", () => {
    it("opens WhatsApp with the studio and screen written in", () => {
        expect(waNumber("+880 1700-000000")).toBe("8801700000000");
        const url = supportLink("+8801700000000", "Flow Fitness", "Payments");
        expect(url.startsWith("https://wa.me/8801700000000?text=")).toBe(true);
        expect(decodeURIComponent(url.split("text=")[1] ?? "")).toContain("Studio: Flow Fitness\nScreen: Payments");
    });
    it("knows support hours in Dhaka time", () => {
        expect(supportOpen(new Date("2026-11-24T04:00:00Z"))).toBe(true); // 10:00 Dhaka
        expect(supportOpen(new Date("2026-11-24T15:30:00Z"))).toBe(false); // 21:30 Dhaka
        expect(supportOpen(new Date("2026-11-23T20:00:00Z"))).toBe(false); // 02:00 Dhaka
    });
});
