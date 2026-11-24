import { taka } from "../sell/saleRules";

type Paid = { receivedByStaffId: string; status: string; cashDayId?: string | null; amount: number };

/** The cash one person should hand over: their paid payments no close has covered yet (same rule as the server). */
export function openCash(payments: readonly Paid[], staffId: string): { expected: number; count: number } {
  const open = payments.filter((p) => p.receivedByStaffId === staffId && p.status !== "voided" && !p.cashDayId);
  return { expected: open.reduce((sum, p) => sum + p.amount, 0), count: open.length };
}

/** "+৳200" or "−৳500". */
export const signedTaka = (n: number) => `${n < 0 ? "−" : "+"}${taka(Math.abs(n))}`;
