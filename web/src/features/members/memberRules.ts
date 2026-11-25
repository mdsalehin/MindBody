import { soundsLike } from "./nameMatch";
// Pure rules for members; no Blocks calls, so tests can import them.

const BANGLA_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Bangla digits (৪৫৬৭) to ASCII (4567); everything else unchanged. */
export function toAsciiDigits(text: string): string {
  return text.replace(/[০-৯]/g, (d) => String(BANGLA_DIGITS.indexOf(d)));
}

/**
 * A Bangladesh mobile number as "+8801XXXXXXXXX", or undefined when it isn't one.
 * FR-ACC-04: 11 digits starting 01, or the +880 form. Spaces, dashes and Bangla digits are fine.
 */
export function normalizePhone(input: string): string | undefined {
  const digits = toAsciiDigits(input).replace(/[\s\-().]/g, "");
  const local = digits.startsWith("+880") ? `0${digits.slice(4)}` : digits.startsWith("880") ? `0${digits.slice(3)}` : digits;
  return /^01[3-9]\d{8}$/.test(local) ? `+88${local}` : undefined;
}

/** "+8801712344567" as "01712-344567" for reading. */
export function displayPhone(phone: string): string {
  const local = phone.startsWith("+88") ? phone.slice(3) : phone;
  return local.length === 11 ? `${local.slice(0, 5)}-${local.slice(5)}` : phone;
}

/** FR-SAFE-06: instructors see only the last 3 digits ("…567"). */
export function maskPhone(phone: string | null | undefined): string {
  const digits = String(phone ?? "").replace(/\D/g, "");
  return digits.length >= 3 ? `…${digits.slice(-3)}` : "…";
}

/**
 * A member's phone as "…456". Instructors never receive the full number (FR-SAFE-06: Blocks
 * hides the phone column from them), so this falls back to phoneLast4.
 */
export const maskMemberPhone = (m: { phone?: string | null; phoneLast4?: string | null }) => maskPhone(m.phone || m.phoneLast4);

type Searchable = { fullName?: string | null; phone?: string | null; phoneLast4?: string | null; memberNo?: string | null };

/**
 * FR-EASY-09: part of a name (any case, Bangla or English spelling), the last digits of the
 * phone (Bangla or ASCII digits), or the member number. Instructors only have phoneLast4.
 */
export function matchesSearch(member: Searchable, query: string): boolean {
  const q = toAsciiDigits(query).trim().toLowerCase();
  if (!q) return true;
  if ((member.fullName ?? "").toLowerCase().includes(q)) return true;
  if ((member.memberNo ?? "").toLowerCase().includes(q)) return true;
  const digits = q.replace(/\D/g, "");
  if (digits.length >= 3 && digits === q.replace(/[\s-]/g, "")) return (member.phone || member.phoneLast4 || "").replace(/\D/g, "").endsWith(digits);
  // FR-EASY-09: "রহিম" finds "Rahim" and "Hossain" finds "হোসেন".
  return soundsLike(member.fullName ?? "", query);
}

/** The next member number after the highest existing one: M-0001, M-0002, … */
export function nextMemberNo(existing: (string | null | undefined)[]): string {
  const highest = existing.reduce((max, no) => {
    const n = Number(/^M-(\d+)$/.exec(no ?? "")?.[1] ?? 0);
    return n > max ? n : max;
  }, 0);
  return `M-${String(highest + 1).padStart(4, "0")}`;
}

/** The member who already has this phone in the studio, if any (FR-ACC-04: no duplicates). */
export function findByPhone<T extends { phone?: string | null }>(members: T[], phone: string): T | undefined {
  return members.find((member) => member.phone === phone);
}
