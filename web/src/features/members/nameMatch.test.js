import { describe, expect, it } from "vitest";
import { soundsLike } from "./nameMatch";
describe("Bangla and English names match (FR-EASY-09)", () => {
    it("finds English names from Bangla typing", () => {
        expect(soundsLike("Rahim Uddin", "রহিম")).toBe(true);
        expect(soundsLike("Karim Hossain", "হোসেন")).toBe(true);
        expect(soundsLike("Farhana Begum", "ফারহানা")).toBe(true);
        expect(soundsLike("Tanvir Ahmed", "তানভীর")).toBe(true);
        expect(soundsLike("Sumaiya Akter", "সুমাইয়া")).toBe(true);
        expect(soundsLike("Arif Chowdhury", "চৌধুরী")).toBe(true);
        expect(soundsLike("Jannatul Ferdous", "জান্নাতুল")).toBe(true);
        expect(soundsLike("Rahim Uddin", "রহিম উদ্দিন")).toBe(true);
    });
    it("finds Bangla names from English typing, with spelling slack", () => {
        expect(soundsLike("রহিম উদ্দিন", "Rahim")).toBe(true);
        expect(soundsLike("শাকিল আহমেদ", "Shakil")).toBe(true);
        expect(soundsLike("Karim Hossain", "Hosen")).toBe(true);
    });
    it("doesn't match different names or too-short typing", () => {
        expect(soundsLike("Karim Hossain", "রহিম")).toBe(false);
        expect(soundsLike("Nusrat Jahan", "Rahim")).toBe(false);
        expect(soundsLike("Rahim Uddin", "ra")).toBe(false);
    });
});
import { matchesSearch } from "./memberRules";
describe("member search uses it", () => {
    it("finds Rahim by রহিম, and still by phone digits", () => {
        const rahim = { fullName: "Rahim Uddin", memberNo: "M-0001", phone: "+8801712344567" };
        expect(matchesSearch(rahim, "রহিম")).toBe(true);
        expect(matchesSearch(rahim, "৪৫৬৭")).toBe(true);
        expect(matchesSearch(rahim, "করিম")).toBe(false);
    });
});
