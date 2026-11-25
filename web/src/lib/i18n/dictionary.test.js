import { describe, expect, it } from "vitest";
import { defaultDictionary } from "./dictionary";
import { bnDictionary } from "./dictionary.bn";
import { format } from "./format";
const blocksFiles = import.meta.glob("../../../blocks/localization/common.*.json", { eager: true, import: "default" });
const keys = Object.keys(defaultDictionary).sort();
describe("translations", () => {
    it("has a Bangla value for every key", () => {
        for (const key of keys) {
            const value = bnDictionary[key];
            expect(value?.trim(), key).toBeTruthy();
        }
        expect(Object.keys(bnDictionary).sort()).toEqual(keys);
    });
    it.each(["en-US", "bn-BD"])("blocks/localization/common.%s.json has exactly the dictionary keys", (language) => {
        const file = blocksFiles[`../../../blocks/localization/common.${language}.json`];
        expect(file).toBeDefined();
        expect(Object.keys(file ?? {}).sort()).toEqual(keys);
    });
    it("fills placeholders", () => {
        expect(format("{done} of {total} done", { done: 2, total: 5 })).toBe("2 of 5 done");
        expect(format("Hi {name}", {})).toBe("Hi {name}");
    });
});
describe("cloud text", () => {
    it("ignores Blocks' placeholder for unpublished keys", async () => {
        const { usableCloudText } = await import("./format");
        expect(usableCloudText("[ KEY MISSING ]")).toBeUndefined();
        expect(usableCloudText("[KEY MISSING]")).toBeUndefined();
        expect(usableCloudText("  ")).toBeUndefined();
        expect(usableCloudText("Sell pass")).toBe("Sell pass");
    });
});
