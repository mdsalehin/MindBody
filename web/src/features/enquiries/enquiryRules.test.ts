import { describe, expect, it } from "vitest";
import { followUpsFor, joinedAs, monthStats } from "./enquiryRules";

const enquiries = [
  { itemId: "e1", fullName: "Rina", phone: "+8801711000001", followUpOn: "2026-12-06", CreatedDate: "2026-12-01T05:00:00Z" },
  { itemId: "e2", fullName: "Sumon", phone: "01711000002", followUpOn: "2026-12-06", CreatedDate: "2026-12-02T05:00:00Z" },
  { itemId: "e3", fullName: "Old", phone: "+8801711000003", followUpOn: "2026-12-06", CreatedDate: "2026-11-20T05:00:00Z", isArchived: true },
  { itemId: "e4", fullName: "Later", phone: "+8801711000004", followUpOn: "2026-12-09", CreatedDate: "2026-11-25T05:00:00Z" }
];
const members = [
  { itemId: "m2", phone: "+8801711000002", joinedOn: "2026-12-04T06:00:00Z" },
  { itemId: "m4", phone: "+8801711000004", joinedOn: "2026-11-01T06:00:00Z" }
];

describe("enquiry book (FR-GROW-07)", () => {
  it("an enquiry is joined when that phone became a member on or after the enquiry", () => {
    expect(joinedAs(enquiries[1]!, members)?.itemId).toBe("m2");
    // m4 was already a member before the enquiry was written: not a conversion.
    expect(joinedAs(enquiries[3]!, members)).toBeUndefined();
  });
  it("Today shows only open enquiries whose follow-up day is today", () => {
    expect(followUpsFor(enquiries, members, "2026-12-06").map((e) => e.itemId)).toEqual(["e1"]);
  });
  it("counts the month's enquiries and how many of them joined", () => {
    expect(monthStats(enquiries, members, "2026-12")).toEqual({ asked: 2, joined: 1 });
    expect(monthStats(enquiries, members, "2026-11")).toEqual({ asked: 1, joined: 0 });
  });
});
