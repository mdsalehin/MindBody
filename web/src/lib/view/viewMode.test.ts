import { describe, expect, it } from "vitest";
import { columnsFor, readViewMode, SIMPLE_MAX_COLUMNS } from "./viewMode";

describe("view mode", () => {
  it("starts new users in Simple and remembers Detailed", () => {
    expect(readViewMode(null)).toBe("simple");
    expect(readViewMode("nonsense")).toBe("simple");
    expect(readViewMode("detailed")).toBe("detailed");
  });
  it("Simple keeps only everyday columns", () => {
    const cols = [{ key: "no", detailed: true }, { key: "name" }, { key: "phone" }, { key: "branch", detailed: true }, { key: "road" }, { key: "edit" }];
    expect(columnsFor(cols, "simple").map((c) => c.key)).toEqual(["name", "phone", "road", "edit"]);
    expect(columnsFor(cols, "simple").length).toBeLessThanOrEqual(SIMPLE_MAX_COLUMNS);
    expect(columnsFor(cols, "detailed")).toHaveLength(6);
  });
});
