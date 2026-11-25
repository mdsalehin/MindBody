import { taka } from "../sell/saleRules";
/** The cash one person should hand over: their paid payments no close has covered yet (same rule as the server). */
export function openCash(payments, staffId) {
    // Only cash is in the drawer: bKash, card and bank money is not counted (same rule as the server).
    const open = payments.filter((p) => p.receivedByStaffId === staffId && p.status !== "voided" && !p.cashDayId && (p.method || "cash") === "cash");
    return {
        expected: open.reduce((sum, p) => sum + p.amount, 0),
        count: open.length,
        // FR-PAY-08: paper money entered later is shown on its own line.
        addedLater: open.filter((p) => p.backdated).reduce((sum, p) => sum + p.amount, 0)
    };
}
/** "+৳200" or "−৳500". */
export const signedTaka = (n) => `${n < 0 ? "−" : "+"}${taka(Math.abs(n))}`;
