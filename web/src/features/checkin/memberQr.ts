// The member's QR card (FR-CHK-01): the code holds only "PULSE-M:" and the member's record id,
// nothing personal. Scanning it at the desk (camera or a USB scanner that types it) checks them in.
const PREFIX = "PULSE-M:";

export const qrText = (memberId: string) => `${PREFIX}${memberId}`;

/** The member id inside a scanned code, or undefined when it isn't one of our cards. */
export function memberIdFromQr(text: string): string | undefined {
  const t = text.trim();
  if (!t.toUpperCase().startsWith(PREFIX)) return undefined;
  const id = t.slice(PREFIX.length).trim();
  return /^[A-Za-z0-9-]{8,64}$/.test(id) ? id : undefined;
}
