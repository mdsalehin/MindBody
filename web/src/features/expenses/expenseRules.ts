// The owner's expense book (FR-BD-05): three fields (what, how much, when) and the real profit:
// income − expenses for the same days.
export const EXPENSE_KINDS = ["rent", "bill", "salary", "other"] as const;
export type ExpenseKind = (typeof EXPENSE_KINDS)[number];

type Expense = { kind: string; amount: number; spentOn: string; isArchived?: boolean | null };

/** Expenses on the local days from..to (both "yyyy-mm-dd", inclusive); removed ones don't count. */
export function expensesIn(rows: readonly Expense[], from: string, to: string) {
  const live = rows.filter((r) => !r.isArchived && r.spentOn >= from && r.spentOn <= to);
  const byKind = EXPENSE_KINDS.map((kind) => ({ kind, amount: live.filter((r) => r.kind === kind).reduce((s, r) => s + (r.amount || 0), 0) }));
  return { total: live.reduce((s, r) => s + (r.amount || 0), 0), count: live.length, byKind };
}

/** Real profit: the period's income (after refunds and voids) minus its expenses. */
export const profitOf = (income: number, expenses: number) => income - expenses;
