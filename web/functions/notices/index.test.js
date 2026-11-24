import { describe, expect, it } from "vitest";
import { addDays, noticeText, remindersFor } from "./index.js";

const TZ = "Asia/Dhaka";
const today = "2026-11-24";
const at = (day, time = "10:00:00") => new Date(`${day}T${time}+06:00`).toISOString();
const members = [{ itemId: "m1", status: "active" }, { itemId: "m2", status: "archived" }];

describe("morning reminders (FR-COM-01, FR-GROW-01)", () => {
  it("counts days on the calendar", () => {
    expect(addDays("2026-11-30", 3)).toBe("2026-12-03");
  });

  it("reminds about a pass ending in 3 days, unless renewed", () => {
    const ending = { itemId: "p1", memberId: "m1", endDate: at("2026-11-27", "23:59:00"), due: 0, status: "active" };
    expect(remindersFor({ passes: [ending], members, notices: [], today, timeZone: TZ })).toEqual([{ kind: "expiry", refId: "p1", memberId: "m1", passId: "p1" }]);
    const renewal = { itemId: "p2", memberId: "m1", endDate: at("2026-12-27"), due: 0, status: "active" };
    expect(remindersFor({ passes: [ending, renewal], members, notices: [], today, timeZone: TZ })).toEqual([]);
    expect(remindersFor({ passes: [{ ...ending, memberId: "m2" }], members, notices: [], today, timeZone: TZ })).toEqual([]);
  });

  it("reminds about money due once per promise, on the day or after", () => {
    const owing = { itemId: "p3", memberId: "m1", endDate: at("2026-12-20"), due: 1000, promisedDate: at("2026-11-23"), status: "active" };
    const first = remindersFor({ passes: [owing], members, notices: [], today, timeZone: TZ });
    expect(first).toEqual([{ kind: "due", refId: "p3:2026-11-23", memberId: "m1", passId: "p3" }]);
    expect(remindersFor({ passes: [owing], members, notices: [{ kind: "due", refId: "p3:2026-11-23", status: "sent" }], today, timeZone: TZ })).toEqual([]);
    expect(remindersFor({ passes: [owing], members, notices: [{ kind: "due", refId: "p3:2026-11-23", status: "failed" }], today, timeZone: TZ })).toHaveLength(1);
    expect(remindersFor({ passes: [{ ...owing, promisedDate: at("2026-11-26") }], members, notices: [], today, timeZone: TZ })).toEqual([]);
    expect(remindersFor({ passes: [{ ...owing, status: "voided" }], members, notices: [], today, timeZone: TZ })).toEqual([]);
  });

  it("writes plain words", () => {
    expect(noticeText("due", { studio: "Flow", member: "Farhana", pass: "Monthly", due: "BDT 1,000", promised: "23 November 2026" }).message).toContain("BDT 1,000");
  });
});
