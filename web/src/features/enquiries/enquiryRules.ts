import { normalizePhone } from "../members/memberRules";
import { toDateInput } from "../schedule/scheduling";

// The enquiry book (FR-GROW-07): name and phone are enough. When that phone later becomes a
// member, the enquiry counts as joined; the follow-up day shows on Today.

type Enquiry = { itemId: string; fullName: string; phone: string; followUpOn?: string | null; isArchived?: boolean | null; CreatedDate?: string | null };
type Member = { itemId: string; phone: string; joinedOn?: string | null; status?: string | null };

const same = (a: string, b: string) => (normalizePhone(a) ?? a) === (normalizePhone(b) ?? b);
const dayOf = (iso?: string | null) => (iso ? toDateInput(new Date(iso)) : "");

/** The member this enquiry became: same phone, joined on or after the day the enquiry was written. */
export function joinedAs<M extends Member>(enquiry: Enquiry, members: readonly M[]): M | undefined {
  const asked = dayOf(enquiry.CreatedDate);
  return members.find((m) => same(m.phone, enquiry.phone) && (!asked || !m.joinedOn || dayOf(m.joinedOn) >= asked));
}

/** Enquiries to call back today: not removed, not joined yet, follow-up day is today. */
export function followUpsFor<E extends Enquiry>(enquiries: readonly E[], members: readonly Member[], today: string): E[] {
  return enquiries.filter((e) => !e.isArchived && e.followUpOn === today && !joinedAs(e, members));
}

/** One month ("yyyy-mm"): how many asked, and how many enquiries became members that month. */
export function monthStats(enquiries: readonly Enquiry[], members: readonly Member[], month: string) {
  const live = enquiries.filter((e) => !e.isArchived);
  const asked = live.filter((e) => dayOf(e.CreatedDate).startsWith(month)).length;
  const joined = live.filter((e) => dayOf(joinedAs(e, members)?.joinedOn).startsWith(month)).length;
  return { asked, joined };
}
