// Ways to pay at the counter (FR-PAY-01) and the wallet TrxID rule (FR-SAFE-03, BR-22).
// Same rule as the counter function, so the form can say what's wrong before saving.
export const METHODS = ["cash", "bkash", "nagad", "rocket", "card", "bank"] as const;
export type Method = (typeof METHODS)[number];
export const WALLETS: readonly Method[] = ["bkash", "nagad", "rocket"];
export const isWallet = (m: string) => (WALLETS as readonly string[]).includes(m);

/** "" when fine, else the error code the server would give. */
export function methodProblem(method: string, trxId: string): "" | "trx_needed" | "trx_bad" {
  if (!isWallet(method)) return "";
  const id = trxId.trim().toUpperCase().replace(/\s+/g, "");
  if (!id) return "trx_needed";
  return /^[A-Z0-9]{8,12}$/.test(id) ? "" : "trx_bad";
}

export const cleanTrx = (trxId: string) => trxId.trim().toUpperCase().replace(/\s+/g, "");
