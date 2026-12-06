import { describe, expect, it } from "vitest";
import { canWinback, driftingAway } from "./drifting";

const now = Date.parse("2026-12-06T10:00:00Z");
const day = (n: number) => new Date(now - n * 86_400_000).toISOString();
const members = [
  { itemId: "away20", joinedOn: day(200) },
  { itemId: "came3", joinedOn: day(200) },
  { itemId: "expired", joinedOn: day(200) },
  { itemId: "frozen", joinedOn: day(200) },
  { itemId: "never", joinedOn: day(15) },
  { itemId: "gone", joinedOn: day(200), status: "archived" }
];
const future = day(-10);
const passes = ["away20", "came3", "never", "gone"].map((memberId) => ({ memberId, status: "active", endDate: future }))
  .concat([{ memberId: "expired", status: "active", endDate: day(1) }, { memberId: "frozen", status: "active", endDate: future, frozenUntil: day(-3) } as never]);
const visits = [
  { memberId: "away20", at: day(20) }, { memberId: "away20", at: day(30) },
  { memberId: "came3", at: day(3) },
  { memberId: "expired", at: day(40) },
  { memberId: "away20", at: day(2), result: "blocked" }
];

describe("drifting away (FR-GROW-03)", () => {
  it("lists active members away 14 days or more, longest first", () => {
    const list = driftingAway({ members, passes, visits, now });
    expect(list.map((x) => [x.member.itemId, x.daysAway])).toEqual([["away20", 20], ["never", 15]]);
  });
  it("sends the message to one person at most once in 30 days", () => {
    const notices = [{ memberId: "away20", kind: "winback", sentAt: day(10), status: "sent" }, { memberId: "never", kind: "winback", sentAt: day(5), status: "failed" }];
    expect(canWinback(notices, "away20", now)).toBe(false);
    expect(canWinback(notices, "never", now)).toBe(true);
    expect(canWinback([{ memberId: "away20", kind: "winback", sentAt: day(31), status: "sent" }], "away20", now)).toBe(true);
  });
});
