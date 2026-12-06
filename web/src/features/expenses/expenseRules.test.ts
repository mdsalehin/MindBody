import { describe, expect, it } from "vitest";
import { expensesIn, profitOf } from "./expenseRules";

const rows = [
  { kind: "rent", amount: 20000, spentOn: "2026-12-01" },
  { kind: "bill", amount: 3500, spentOn: "2026-12-05" },
  { kind: "salary", amount: 15000, spentOn: "2026-12-31" },
  { kind: "other", amount: 800, spentOn: "2026-11-30" },
  { kind: "bill", amount: 999, spentOn: "2026-12-10", isArchived: true }
];

describe("expense book (FR-BD-05)", () => {
  it("adds only the period's expenses and leaves removed ones out", () => {
    const month = expensesIn(rows, "2026-12-01", "2026-12-31");
    expect(month.total).toBe(38500);
    expect(month.count).toBe(3);
    expect(month.byKind.find((k) => k.kind === "bill")?.amount).toBe(3500);
  });
  it("profit is income minus expenses, and can be a loss", () => {
    expect(profitOf(60000, 38500)).toBe(21500);
    expect(profitOf(30000, 38500)).toBe(-8500);
  });
});
