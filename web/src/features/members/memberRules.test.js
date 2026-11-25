import { describe, expect, it } from "vitest";
import { displayPhone, findByPhone, maskPhone, matchesSearch, nextMemberNo, normalizePhone, toAsciiDigits } from "./memberRules";
describe("phone numbers (FR-ACC-04)", () => {
    it("accepts 11 digits starting 01 and the +880 form", () => {
        expect(normalizePhone("01712344567")).toBe("+8801712344567");
        expect(normalizePhone("+880 1712-344567")).toBe("+8801712344567");
        expect(normalizePhone("8801712344567")).toBe("+8801712344567");
        expect(normalizePhone("০১৭১২৩৪৪৫৬৭")).toBe("+8801712344567");
    });
    it("refuses anything else", () => {
        for (const bad of ["", "1712344567", "0171234456", "017123445678", "01212344567", "+44 7700 900123"])
            expect(normalizePhone(bad)).toBeUndefined();
    });
    it("formats and masks", () => {
        expect(displayPhone("+8801712344567")).toBe("01712-344567");
        expect(maskPhone("+8801712344567")).toBe("…567");
    });
});
describe("search (FR-EASY-09)", () => {
    const rahim = { fullName: "Rahim Uddin", phone: "+8801712344567", memberNo: "M-0001" };
    it("finds by part of the name, last digits or member number", () => {
        expect(matchesSearch(rahim, "rah")).toBe(true);
        expect(matchesSearch(rahim, "4567")).toBe(true);
        expect(matchesSearch(rahim, "৪৫৬৭")).toBe(true);
        expect(matchesSearch(rahim, "m-0001")).toBe(true);
        expect(matchesSearch(rahim, "")).toBe(true);
    });
    it("does not match the middle of a phone number or other names", () => {
        expect(matchesSearch(rahim, "1712")).toBe(false);
        expect(matchesSearch(rahim, "karim")).toBe(false);
    });
    it("turns Bangla digits into ASCII", () => {
        expect(toAsciiDigits("০৯ abc")).toBe("09 abc");
    });
});
describe("member numbers and duplicates", () => {
    it("continues after the highest number", () => {
        expect(nextMemberNo(["M-0001", "M-0020", null, "X-9"])).toBe("M-0021");
        expect(nextMemberNo([])).toBe("M-0001");
    });
    it("finds the member who already has a phone", () => {
        expect(findByPhone([{ phone: "+8801712344567", id: 1 }], "+8801712344567")?.id).toBe(1);
        expect(findByPhone([{ phone: "+8801712344567" }], "+8801812344567")).toBeUndefined();
    });
});
import { maskMemberPhone as maskForAnyRole, matchesSearch as searchAnyRole } from "./memberRules";
describe("instructors only get the last digits (FR-SAFE-06)", () => {
    it("shows …567 from phoneLast4 when the full phone is hidden", () => {
        expect(maskForAnyRole({ phone: null, phoneLast4: "4567" })).toBe("…567");
        expect(maskForAnyRole({ phone: "+8801712344567" })).toBe("…567");
        expect(searchAnyRole({ fullName: "Rahim Uddin", phone: null, phoneLast4: "4567" }, "4567")).toBe(true);
        expect(searchAnyRole({ fullName: "Rahim Uddin", phone: null, phoneLast4: "4567" }, "9999")).toBe(false);
    });
});
