// Pure helpers for finding the signed-in person's studio; no Blocks client here, so tests can import them.

// The data-rules test (docs/demo/phase1-design.md §4b) left rows with this studioId in dev.
export const TEST_STUDIO = "rule-test";

export type StaffLink = { itemId: string; studioId?: string; fullName?: string; status?: string; isArchived?: boolean };

export type MyStudio = { studioId: string; staffId: string; fullName: string };

// A person belongs to the studio of their StaffMember row (StaffMember.userId = their IAM user id).
// Archived or disabled rows don't count. If several studios match, the first wins: one person
// in several studios comes with multi-organization, which is postponed.
export function pickMyStudio(rows: StaffLink[]): MyStudio | undefined {
  const row = rows.find((candidate) =>
    Boolean(candidate.studioId) &&
    candidate.studioId !== TEST_STUDIO &&
    candidate.isArchived !== true &&
    (candidate.status ?? "active") === "active"
  );
  if (!row?.studioId) return undefined;
  return { studioId: row.studioId, staffId: row.itemId, fullName: row.fullName ?? "" };
}
