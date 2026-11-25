import { describe, expect, it } from "vitest";
import { isTyping, shortcutFor } from "./shortcuts";
describe("keyboard shortcuts (FR-PRO-01)", () => {
    const body = { tagName: "BODY" };
    it("maps the keys", () => {
        expect(shortcutFor({ key: "/", target: body })).toBe("search");
        expect(shortcutFor({ key: "C", target: body })).toBe("checkin");
        expect(shortcutFor({ key: "p", target: body })).toBe("payments");
        expect(shortcutFor({ key: "n", target: body })).toBe("newMember");
        expect(shortcutFor({ key: "?", target: body })).toBe("help");
        expect(shortcutFor({ key: "x", target: body })).toBeUndefined();
    });
    it("stays quiet while typing or with Ctrl/Cmd", () => {
        expect(shortcutFor({ key: "c", target: { tagName: "INPUT", type: "search" } })).toBeUndefined();
        expect(shortcutFor({ key: "c", target: { tagName: "TEXTAREA" } })).toBeUndefined();
        expect(shortcutFor({ key: "c", ctrlKey: true, target: body })).toBeUndefined();
        expect(isTyping({ tagName: "INPUT", type: "checkbox" })).toBe(false);
    });
});
