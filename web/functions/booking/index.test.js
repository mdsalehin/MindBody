import { describe, expect, it } from "vitest";
import { attendWindow, bdPhone, canFixNoShow, decideBooking, decideJoin, lineNumber, portalSummary, overCapacity as overCap, decideCancel, overCapacity, pickPass, promotionMode, studioCancelEffects, waitlistOrder } from "./index.js";

const NOW = Date.parse("2026-11-25T06:00:00Z");
const h = (n) => new Date(NOW + n * 3_600_000).toISOString();
const types = new Map([
  ["pack", { kind: "visits", coversClasses: true }],
  ["month", { kind: "time", coversClasses: true }],
  ["gym", { kind: "time", coversClasses: false }]
]);
const session = { startAt: h(24), capacity: 2, status: "Scheduled" };

describe("which pass books the class (BR-01, BR-02)", () => {
  const pass = (id, type, endH, extra = {}) => ({ itemId: id, passTypeId: type, startDate: h(-100), endDate: h(endH), visitsLeft: 5, status: "active", ...extra });
  it("uses the class pass ending first, skipping gym-only, empty and frozen ones", () => {
    const passes = [pass("a", "month", 500), pass("b", "pack", 300), pass("c", "gym", 200), pass("d", "pack", 250, { visitsLeft: 0 }), pass("e", "month", 260, { frozenFrom: h(0), frozenUntil: h(48) })];
    expect(pickPass({ passes, types, startAt: session.startAt })?.itemId).toBe("b");
  });
  it("finds nothing when no pass covers the class day", () => {
    expect(pickPass({ passes: [pass("a", "month", 10)], types, startAt: session.startAt })).toBeUndefined();
  });
});

describe("booking (BR-01, BR-03)", () => {
  const base = { session, memberId: "m", pass: { itemId: "p" }, now: NOW };
  it("books while a seat is free, taking a credit only from a visits pass", () => {
    expect(decideBooking({ ...base, bookings: [], passKind: "visits" })).toEqual({ ok: true, result: "booked", creditTaken: true });
    expect(decideBooking({ ...base, bookings: [], passKind: "time" })).toEqual({ ok: true, result: "booked", creditTaken: false });
  });
  it("puts a full class's next person on the waitlist without a credit", () => {
    const bookings = [{ memberId: "x", status: "booked" }, { memberId: "y", status: "booked" }, { memberId: "z", status: "waitlist" }];
    expect(decideBooking({ ...base, bookings, passKind: "visits" })).toEqual({ ok: true, result: "waitlist", creditTaken: false, position: 2 });
  });
  it("counts people already checked in as holding a seat", () => {
    const bookings = [{ memberId: "x", status: "attended" }, { memberId: "y", status: "booked" }];
    expect(decideBooking({ ...base, bookings, passKind: "visits" })).toMatchObject({ result: "waitlist", position: 1 });
    expect(decideBooking({ ...base, bookings: [{ memberId: "m", status: "attended" }] })).toEqual({ ok: false, error: "already" });
  });
  it("refuses no pass, a second place, and a started or cancelled class", () => {
    expect(decideBooking({ ...base, pass: undefined, bookings: [] })).toEqual({ ok: false, error: "no_pass" });
    expect(decideBooking({ ...base, bookings: [{ memberId: "m", status: "waitlist" }] })).toEqual({ ok: false, error: "already" });
    expect(decideBooking({ ...base, session: { ...session, startAt: h(-1) }, bookings: [] })).toEqual({ ok: false, error: "session_closed" });
    expect(decideBooking({ ...base, session: { ...session, status: "Cancelled" }, bookings: [] })).toEqual({ ok: false, error: "session_closed" });
  });
});

describe("cancelling (BR-05, BR-06)", () => {
  it("gives the credit back only inside the free window", () => {
    const booking = { status: "booked", creditTaken: true };
    expect(decideCancel({ booking, session, freeCancelHours: 12, now: NOW })).toEqual({ ok: true, result: "cancelled", creditBack: true, frees: true });
    expect(decideCancel({ booking, session: { ...session, startAt: h(5) }, freeCancelHours: 12, now: NOW })).toEqual({ ok: true, result: "late", creditBack: false, frees: true });
    expect(decideCancel({ booking: { status: "waitlist" }, session, freeCancelHours: 12, now: NOW })).toEqual({ ok: true, result: "left-waitlist", creditBack: false, frees: false });
    expect(decideCancel({ booking, session: { ...session, startAt: h(-1) }, freeCancelHours: 12, now: NOW })).toEqual({ ok: false, error: "started" });
  });
});

describe("the waitlist (BR-04, FR-BKG-01, FR-BKG-03)", () => {
  it("promotes first in line; offers instead when the class is under 2 hours away", () => {
    const list = [{ itemId: "2", status: "waitlist", waitSince: h(-1) }, { itemId: "1", status: "waitlist", waitSince: h(-3) }, { itemId: "x", status: "booked" }];
    expect(waitlistOrder(list).map((b) => b.itemId)).toEqual(["1", "2"]);
    expect(promotionMode(session, NOW)).toBe("auto");
    expect(promotionMode({ ...session, startAt: h(1) }, NOW)).toBe("offer");
  });
  it("finds who took the last seat second", () => {
    const booked = [{ itemId: "a", status: "booked", bookedAt: h(-2) }, { itemId: "c", status: "booked", bookedAt: h(0) }, { itemId: "b", status: "booked", bookedAt: h(-1) }];
    expect(overCapacity(booked, 2).map((b) => b.itemId)).toEqual(["c"]);
  });
});

describe("class check-in by booking (FR-CHK-03)", () => {
  const cls = { startAt: h(1), endAt: h(2), status: "Scheduled" };
  it("opens 30 minutes before and closes 15 minutes after the class (BR-07)", () => {
    expect(attendWindow(cls, NOW)).toBe("too_early");
    expect(attendWindow(cls, NOW + 31 * 60_000)).toBe("open");
    expect(attendWindow(cls, NOW + 135 * 60_000)).toBe("open");
    expect(attendWindow(cls, NOW + 136 * 60_000)).toBe("too_late");
    expect(attendWindow({ ...cls, status: "Cancelled" }, NOW + 60 * 60_000)).toBe("cancelled");
  });
  it("lets staff correct a wrong no-show until 24 hours after the class (FR-CHK-05)", () => {
    expect(canFixNoShow(cls, NOW + 135 * 60_000)).toBe(false);
    expect(canFixNoShow(cls, NOW + 136 * 60_000)).toBe(true);
    expect(canFixNoShow(cls, NOW + (2 + 24) * 3_600_000)).toBe(true);
    expect(canFixNoShow(cls, NOW + (2 + 24) * 3_600_000 + 60_000)).toBe(false);
    expect(canFixNoShow({ ...cls, status: "Cancelled" }, NOW + 3 * 3_600_000)).toBe(false);
  });
});

describe("the studio cancels a class (BR-08)", () => {
  it("cancels every active place and returns used credits", () => {
    const effects = studioCancelEffects([
      { itemId: "a", status: "booked", creditTaken: true }, { itemId: "b", status: "booked", creditTaken: false },
      { itemId: "c", status: "waitlist", creditTaken: false }, { itemId: "d", status: "cancelled", creditTaken: true }
    ]);
    expect(effects.map((e) => [e.bookingId, e.creditBack])).toEqual([["a", true], ["b", false], ["c", false]]);
  });
});

describe("the member's own page (M2.3)", () => {
  it("shows running passes, money due, and next week's classes with my place", () => {
    const member = { itemId: "m", fullName: "Nusrat Jahan", memberNo: "M-0009" };
    const passes = [
      { itemId: "p1", passTypeId: "pack", endDate: h(500), visitsLeft: 9, status: "active", due: 300 },
      { itemId: "p2", passTypeId: "month", endDate: h(-5), status: "active", due: 0 }
    ];
    const sessions = [
      { itemId: "s1", classTypeId: "y", instructorId: "t", startAt: h(20), endAt: h(21), capacity: 2, status: "Scheduled" },
      { itemId: "s2", classTypeId: "y", instructorId: "t", startAt: h(30), endAt: h(31), capacity: 1, status: "Scheduled" },
      { itemId: "s3", classTypeId: "y", instructorId: "t", startAt: h(300), endAt: h(301), capacity: 5, status: "Scheduled" }
    ];
    const bookings = [
      { itemId: "b1", sessionId: "s1", memberId: "m", status: "booked" },
      { itemId: "b2", sessionId: "s2", memberId: "x", status: "booked" },
      { itemId: "b3", sessionId: "s2", memberId: "m", status: "waitlist", waitSince: h(-1) }
    ];
    const out = portalSummary({ member, passes, types, bookings, sessions, classTypes: new Map([["y", { name: "Yoga Flow" }]]), staff: new Map([["t", { fullName: "Tania Rahman" }]]), now: NOW });
    expect(out.passes.map((p) => p.visitsLeft)).toEqual([9]);
    expect(out.due).toBe(300);
    expect(out.classes.map((c) => [c.sessionId, c.seatsLeft, c.myStatus, c.position])).toEqual([["s1", 1, "booked", null], ["s2", 0, "waitlist", 1]]);
    expect(out.classes[0].instructor).toBe("Tania Rahman");
  });
});

describe("self sign-up on the studio link (FR-ACC-05)", () => {
  const desk = { itemId: "m1", studioId: "s1", phone: "+8801712345678", email: "Rina@example.com", status: "active", userId: "" };
  it("reads a Bangladesh mobile in any usual form", () => {
    expect(bdPhone("01712-345678")).toBe("+8801712345678");
    expect(bdPhone("+880 1712 345678")).toBe("+8801712345678");
    expect(bdPhone("12345")).toBe("");
  });
  it("links the member the desk already created when phone and email match", () => {
    expect(decideJoin({ members: [desk], phone: desk.phone, email: "rina@example.com", studioId: "s1" })).toEqual({ link: desk });
  });
  it("creates a new member when nobody in the studio has the phone", () => {
    expect(decideJoin({ members: [], phone: desk.phone, email: "x@example.com", studioId: "s1" })).toEqual({ create: true });
    expect(decideJoin({ members: [desk], phone: desk.phone, email: "x@example.com", studioId: "s2" })).toEqual({ create: true });
  });
  it("keeps the phone unique per studio", () => {
    expect(decideJoin({ members: [desk], phone: desk.phone, email: "other@example.com", studioId: "s1" })).toEqual({ error: "phone_taken" });
    expect(decideJoin({ members: [{ ...desk, userId: "u9" }], phone: desk.phone, email: desk.email, studioId: "s1" })).toEqual({ error: "phone_has_login" });
  });
  it("needs a phone, and a studio link for someone new", () => {
    expect(decideJoin({ members: [], phone: "", email: "x@example.com", studioId: "s1" })).toEqual({ error: "no_phone" });
    expect(decideJoin({ members: [], phone: desk.phone, email: "x@example.com", studioId: "" })).toEqual({ error: "no_member_link" });
  });
});

describe("number in line when many book the last seat at once (FR-BKG-02)", () => {
  const at = (s) => `2026-11-25T06:00:0${s}.000Z`;
  it("counts simultaneous bookings that are about to move to the line", () => {
    const rows = [
      { itemId: "n", status: "booked", bookedAt: at(0) },
      { itemId: "w", status: "booked", bookedAt: at(1) },
      { itemId: "x", status: "booked", bookedAt: at(2) },
      { itemId: "y", status: "waitlist", bookedAt: at(3), waitSince: at(3) },
      { itemId: "z", status: "waitlist", bookedAt: at(4), waitSince: at(4) }
    ];
    expect(["x", "y", "z"].map((id) => lineNumber(rows, 2, id))).toEqual([1, 2, 3]);
  });
  it("gives 0 when the place is not in the list yet", () => {
    expect(lineNumber([], 2, "q")).toBe(0);
  });
});

describe("first saved, first served (the last seat under simultaneous bookings)", () => {
  it("gives the seat to the place saved first, even if another request started earlier", () => {
    const rows = [
      { itemId: "n", status: "booked", bookedAt: "2026-11-26T08:00:00.000Z", CreatedDate: "2026-11-26T08:00:01.000Z" },
      { itemId: "early", status: "booked", bookedAt: "2026-11-26T08:27:32.269Z", CreatedDate: "2026-11-26T08:27:33.479Z" },
      { itemId: "saved", status: "booked", bookedAt: "2026-11-26T08:27:32.466Z", CreatedDate: "2026-11-26T08:27:33.405Z" }
    ];
    expect(overCap(rows, 2).map((b) => b.itemId)).toEqual(["early"]);
  });
  it("numbers the line by save time, so a place not visible yet always comes later", () => {
    const rows = [
      { itemId: "a", status: "waitlist", waitSince: "2026-11-26T08:27:20.748Z", CreatedDate: "2026-11-26T08:27:21.100Z" },
      { itemId: "b", status: "waitlist", waitSince: "2026-11-26T08:27:20.746Z", CreatedDate: "2026-11-26T08:27:21.300Z" }
    ];
    expect([lineNumber(rows, 2, "a"), lineNumber(rows, 2, "b")]).toEqual([1, 2]);
    expect(lineNumber(rows.slice(0, 1), 2, "a")).toBe(1);
  });
});
