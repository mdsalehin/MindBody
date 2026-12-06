import { describe, expect, it } from "vitest";
import { addDays, mailTime, noShows, noticeText, remindersFor, roadNudges } from "./index.js";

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

describe("Road to 5 nudge (FR-COM-03)", () => {
  const NOW = Date.parse("2026-11-25T06:00:00Z");
  const ago = (d) => new Date(NOW - d * 86_400_000).toISOString();
  const members = [
    { itemId: "away", joinedOn: ago(12), status: "active" },
    { itemId: "fresh", joinedOn: ago(3), status: "active" },
    { itemId: "old", joinedOn: ago(90), status: "active" },
    { itemId: "done", joinedOn: ago(20), status: "active" }
  ];
  const visits = [
    { memberId: "away", at: ago(11), result: "ok" },
    ...[19, 18, 17, 16, 15].map((d) => ({ memberId: "done", at: ago(d), result: "ok" }))
  ];
  it("nudges a new member away 7 days, once", () => {
    expect(roadNudges({ members, visits, notices: [], now: NOW })).toEqual([{ kind: "road-nudge", refId: "away", memberId: "away", count: 1, away: 11 }]);
    expect(roadNudges({ members, visits, notices: [{ kind: "road-nudge", refId: "away", status: "sent" }], now: NOW })).toEqual([]);
    expect(noticeText("road-nudge", { studio: "Flow", member: "Shakil", count: 1, away: 11 }).message).toContain("1 of your first 5");
  });
});

describe("automatic no-show (M2.2)", () => {
  const NOW = Date.parse("2026-11-25T12:00:00Z");
  const sessions = [
    { itemId: "done", endAt: "2026-11-25T10:00:00Z", status: "Scheduled" },
    { itemId: "justEnded", endAt: "2026-11-25T11:45:00Z", status: "Scheduled" },
    { itemId: "off", endAt: "2026-11-24T10:00:00Z", status: "Cancelled" },
    { itemId: "later", endAt: "2026-11-26T10:00:00Z", status: "Scheduled" }
  ];
  it("marks only booked places whose check-in has closed", () => {
    const bookings = [
      { itemId: "b1", sessionId: "done", status: "booked" },
      { itemId: "b2", sessionId: "done", status: "attended" },
      { itemId: "b3", sessionId: "done", status: "cancelled" },
      { itemId: "b4", sessionId: "justEnded", status: "booked" },
      { itemId: "b5", sessionId: "off", status: "booked" },
      { itemId: "b6", sessionId: "later", status: "booked" },
      { itemId: "b7", sessionId: "done", status: "no-show" }
    ];
    expect(noShows({ sessions, bookings, now: NOW })).toEqual(["b1"]);
  });
  it("marks a no-show 15 minutes after the class ends (BR-07)", () => {
    const bookings = [{ itemId: "b4", sessionId: "justEnded", status: "booked" }];
    expect(noShows({ sessions, bookings, now: NOW + 60_000 })).toEqual(["b4"]);
  });
});

describe("hourly run (M2.2)", () => {
  it("sends emails only from 07:00 studio time", () => {
    expect(mailTime("2026-11-26T00:59:00Z", "Asia/Dhaka")).toBe(false); // 06:59 Dhaka
    expect(mailTime("2026-11-26T01:00:00Z", "Asia/Dhaka")).toBe(true); // 07:00 Dhaka
    expect(mailTime("2026-11-26T17:30:00Z", "Asia/Dhaka")).toBe(true); // 23:30 Dhaka: still today; the log stops repeats
    expect(mailTime("2026-11-26T20:00:00Z", "Asia/Dhaka")).toBe(false); // 02:00 Dhaka next day
  });
});

import { winbackAllowed, noticeText as winbackText } from "./index.js";
describe("winback (FR-GROW-03)", () => {
  const now = Date.parse("2026-12-06T10:00:00Z");
  const ago = (d) => new Date(now - d * 86_400_000).toISOString();
  it("allows one message per member in 30 days; failed sends don't count", () => {
    expect(winbackAllowed([], "m1", now)).toBe(true);
    expect(winbackAllowed([{ memberId: "m1", kind: "winback", sentAt: ago(10), status: "sent" }], "m1", now)).toBe(false);
    expect(winbackAllowed([{ memberId: "m1", kind: "winback", sentAt: ago(10), status: "failed" }], "m1", now)).toBe(true);
    expect(winbackAllowed([{ memberId: "m1", kind: "winback", sentAt: ago(30), status: "sent" }], "m1", now)).toBe(true);
    expect(winbackAllowed([{ memberId: "m2", kind: "winback", sentAt: ago(1), status: "sent" }], "m1", now)).toBe(true);
  });
  it("the message names the days away", () => {
    expect(winbackText("winback", { studio: "Flow Fitness", member: "Karim", away: 16 }).message).toContain("16 days");
  });
});

