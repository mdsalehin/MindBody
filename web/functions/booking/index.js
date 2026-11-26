// booking: places in classes (Milestone 2.1, FR-BKG-02…05; BR-01…06).
//
// POST book   { sessionId, memberId }  → { result: "booked" | "waitlist", bookingId, position?, passName }
// POST cancel { bookingId }            → { result: "cancelled" | "late" | "left-waitlist", creditBack, promoted? }
// POST attend { bookingId }            → { result: "attended", fixed }       from 30 min before the class to 15 min after it ends (FR-CHK-03);
//                                          later, up to 24 h after the end, it corrects a wrong no-show (FR-CHK-05)
// POST walkin { sessionId, memberId }  → { result: "attended", bookingId }  book and check in at once, if a seat is free
// POST cancelSession { sessionId }     → { cancelled, creditsBack }          owner: the studio cancels a class (BR-08)
//
// POST memberAccess { memberId }       → { userId }                          owner/desk: give a member their own login (M2.3)
// POST portal { studioId? }             → the member's own page data           members only; the first call after
//                                          signing up on a studio link links or creates the member (FR-ACC-05)
//
// Instructors may only use `attend`, and only for their own classes. Members (role "member")
// may only use `portal`, `book` (for themselves) and `cancel` (their own places): they have no
// direct Data access at all, so they can never read another member's details.
//
// The owner and the front desk book on a member's behalf (FR-BKG-05); members book for
// themselves in M2.3. Reads use the caller's token; writes use the machine key (role
// pulse-service), the only role the Data rules let write Booking. Every change is logged with
// the staff member who made it.
import { createBlocksClient } from "@seliseblocks/client";

// ---- Pure rules (tested in index.test.js) ----

const HOUR = 3_600_000;
const ACTIVE = ["booked", "waitlist"];
const live = (p) => !["archived", "voided", "cancelled"].includes(p.status);

/**
 * The pass to book with (BR-01): one that covers classes, runs on the class day, isn't frozen
 * then, and has a visit left if it is a visits pass. The one ending first is used.
 */
export function pickPass({ passes, types, startAt }) {
  const at = Date.parse(startAt);
  return passes
    .filter((p) => live(p) && types.get(p.passTypeId)?.coversClasses)
    .filter((p) => Date.parse(p.startDate) <= at && Date.parse(p.endDate) >= at)
    .filter((p) => !(p.frozenFrom && p.frozenUntil && Date.parse(p.frozenFrom) <= at && Date.parse(p.frozenUntil) > at))
    .filter((p) => types.get(p.passTypeId)?.kind !== "visits" || p.visitsLeft > 0)
    .sort((a, b) => Date.parse(a.endDate) - Date.parse(b.endDate))[0];
}

/**
 * What booking a member does (BR-01…03): refuse a closed class or a second place, refuse without
 * a pass, book while a seat is free (a visits pass gives one credit), otherwise join the waitlist
 * without taking a credit.
 */
export function decideBooking({ session, bookings, memberId, pass, passKind, now }) {
  if (session.status === "Cancelled" || Date.parse(session.startAt) <= now) return { ok: false, error: "session_closed" };
  if (bookings.some((b) => b.memberId === memberId && [...ACTIVE, "attended"].includes(b.status))) return { ok: false, error: "already" };
  if (!pass) return { ok: false, error: "no_pass" };
  // Someone already checked in still holds their seat.
  const booked = bookings.filter((b) => b.status === "booked" || b.status === "attended").length;
  if (booked < session.capacity) return { ok: true, result: "booked", creditTaken: passKind === "visits" };
  const waiting = bookings.filter((b) => b.status === "waitlist").length;
  return { ok: true, result: "waitlist", creditTaken: false, position: waiting + 1 };
}

/**
 * What cancelling does (BR-05, BR-06): leaving the waitlist costs nothing; a booked place
 * cancelled at least freeCancelHours before the class gives the credit back, later it doesn't.
 * Nothing can be cancelled once the class has started.
 */
export function decideCancel({ booking, session, freeCancelHours, now }) {
  if (!ACTIVE.includes(booking.status)) return { ok: false, error: "not_active" };
  if (Date.parse(session.startAt) <= now) return { ok: false, error: "started" };
  if (booking.status === "waitlist") return { ok: true, result: "left-waitlist", creditBack: false, frees: false };
  const free = Date.parse(session.startAt) - now >= (freeCancelHours ?? 12) * HOUR;
  return { ok: true, result: free ? "cancelled" : "late", creditBack: free && Boolean(booking.creditTaken), frees: true };
}

/** The waitlist in order: first in line first (BR-04). */
/**
 * First saved, first served. Blocks stamps CreatedDate when it saves a place, so a place another
 * booking can't see yet was saved after it and always comes after it. The request's own clock
 * (bookedAt) can't decide this: a request that started first may be saved last.
 */
export const savedAt = (b) => String(b.CreatedDate || b.createdDate || b.bookedAt || "");
const firstSaved = (a, b) => savedAt(a).localeCompare(savedAt(b)) || String(a.itemId).localeCompare(String(b.itemId));

/** The waitlist in line order: whoever was saved first (a place moved off a full class keeps its save time). */
export const waitlistOrder = (bookings) => bookings.filter((b) => b.status === "waitlist").sort(firstSaved);

/** A freed seat goes to the first in line automatically, unless the class is under 2 hours away: then they are offered it (FR-BKG-03). */
export const promotionMode = (session, now) => (Date.parse(session.startAt) - now >= 2 * HOUR ? "auto" : "offer");

/** Of the booked places, those beyond capacity when two people took the last seat at once (FR-BKG-01). */
export const overCapacity = (bookings, capacity) => bookings.filter((b) => b.status === "booked" || b.status === "attended")
  .sort(firstSaved)
  .slice(capacity);

/**
 * A waitlisted place's number in line (FR-BKG-02), read after saving. Booked places beyond capacity
 * count as already in line: they are other bookings made at the same moment, about to be moved there.
 */
export function lineNumber(bookings, capacity, bookingId) {
  const moving = new Set(overCapacity(bookings, capacity).map((b) => b.itemId));
  const line = bookings.map((b) => (moving.has(b.itemId) ? { ...b, status: "waitlist" } : b));
  return waitlistOrder(line).findIndex((b) => b.itemId === bookingId) + 1;
}

const MIN = 60_000;

/** Check-in by booking opens 30 minutes before the class and closes 30 minutes after it ends (FR-CHK-03). */
export function attendWindow(session, now) {
  if (session.status === "Cancelled") return "cancelled";
  if (now < Date.parse(session.startAt) - 30 * MIN) return "too_early";
  if (now > Date.parse(session.endAt) + CHECKIN_CLOSES_MIN * MIN) return "too_late";
  return "open";
}

/** BR-07: check-in closes 15 minutes after the class ends; then an unchecked place is a no-show. */
export const CHECKIN_CLOSES_MIN = 15;

/** FR-CHK-05: staff may correct a wrong no-show until 24 hours after the class ends. */
export function canFixNoShow(session, now) {
  const end = Date.parse(session.endAt);
  return session.status !== "Cancelled" && now > end + CHECKIN_CLOSES_MIN * MIN && now <= end + 24 * HOUR;
}

/** When the studio cancels a class (BR-08): every active place is cancelled, and a used credit comes back. */
export const studioCancelEffects = (bookings) => bookings
  .filter((b) => ACTIVE.includes(b.status))
  .map((b) => ({ bookingId: b.itemId, memberId: b.memberId, memberPassId: b.memberPassId, creditBack: b.status === "booked" && Boolean(b.creditTaken) }));

/**
 * The member's own page (M2.3): running passes with visits left and money due, their upcoming
 * places, and the next 7 days of classes with seats left and whether they are in.
 */
export function portalSummary({ member, passes, types, bookings, sessions, classTypes, staff, now }) {
  const livePasses = passes.filter((p) => live(p) && Date.parse(p.endDate) >= now)
    .sort((a, b) => Date.parse(a.endDate) - Date.parse(b.endDate))
    .map((p) => ({ name: types.get(p.passTypeId)?.name ?? "", kind: types.get(p.passTypeId)?.kind ?? "time", coversClasses: Boolean(types.get(p.passTypeId)?.coversClasses),
      endDate: p.endDate, visitsLeft: p.visitsLeft ?? 0, due: p.due ?? 0, frozenUntil: p.frozenUntil && Date.parse(p.frozenUntil) > now ? p.frozenUntil : null }));
  const week = now + 7 * 24 * HOUR;
  const upcoming = sessions.filter((s) => s.status !== "Cancelled" && Date.parse(s.startAt) > now && Date.parse(s.startAt) <= week)
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
  const classes = upcoming.map((s) => {
    const here = bookings.filter((b) => b.sessionId === s.itemId);
    const taken = here.filter((b) => b.status === "booked" || b.status === "attended").length;
    const mine = here.find((b) => b.memberId === member.itemId && [...ACTIVE, "attended"].includes(b.status));
    const position = mine?.status === "waitlist" ? waitlistOrder(here).findIndex((b) => b.itemId === mine.itemId) + 1 : null;
    return { sessionId: s.itemId, startAt: s.startAt, endAt: s.endAt, name: classTypes.get(s.classTypeId)?.name ?? "Class", color: classTypes.get(s.classTypeId)?.color ?? "",
      instructor: staff.get(s.instructorId)?.fullName ?? "", seatsLeft: Math.max(0, s.capacity - taken), capacity: s.capacity,
      myBookingId: mine?.itemId ?? null, myStatus: mine?.status ?? null, position };
  });
  return {
    member: { fullName: member.fullName, memberNo: member.memberNo },
    passes: livePasses,
    due: livePasses.reduce((sum, p) => sum + (p.due > 0 ? p.due : 0), 0),
    classes
  };
}

/** A Bangladesh mobile number as "+8801XXXXXXXXX" (same rule as the app's normalizePhone), or "". */
export function bdPhone(input) {
  const digits = String(input ?? "").replace(/[\s\-().]/g, "");
  const local = digits.startsWith("+880") ? `0${digits.slice(4)}` : digits.startsWith("880") ? `0${digits.slice(3)}` : digits;
  return /^01[3-9]\d{8}$/.test(local) ? `+88${local}` : "";
}

/**
 * FR-ACC-05: a client who signed up on a studio's link logs in for the first time. Their phone is
 * unique per studio, so a member the desk already created with this phone is theirs: it is linked
 * when the sign-up email is the one the desk wrote down. Otherwise a new member is created in the
 * studio whose link they used. `members` are the live members with this phone.
 */
export function decideJoin({ members, phone, email, studioId }) {
  if (!phone) return { error: "no_phone" };
  const sameEmail = (m) => String(m.email ?? "").trim().toLowerCase() === String(email ?? "").trim().toLowerCase();
  const here = studioId ? members.filter((m) => m.studioId === studioId) : members;
  const found = here.find((m) => m.status !== "archived");
  if (found) {
    if (found.userId) return { error: "phone_has_login" };
    return sameEmail(found) ? { link: found } : { error: "phone_taken" };
  }
  return studioId ? { create: true } : { error: "no_member_link" };
}

// ---- Blocks calls ----

const answer = (statusCode, body) => ({ statusCode, body });
const items = (response, plural) => (response?.data?.[`get${plural}`]?.items ?? []).map((row) => ({ ...row, itemId: row.ItemId ?? row.itemId }));
const savedId = (response) => /"itemId":"([^"]+)"/.exec(JSON.stringify(response ?? {}))?.[1];

function client(ctx, accessToken) {
  return createBlocksClient({ apiUrl: ctx.env.API_URL, xBlocksKey: ctx.context.tenantId, accessToken: accessToken ? () => accessToken : undefined });
}

async function machineToken(ctx) {
  const response = await client(ctx).auth.oidc.clientCredentials({ clientId: ctx.env.SVC_CLIENT_ID, clientSecret: ctx.env.SVC_CLIENT_SECRET });
  const token = response?.access_token ?? response?.accessToken;
  if (!token) throw new Error("machine token refused");
  return token;
}

async function listAll(collection, filter, plural) {
  const all = [];
  for (let pageNo = 1; pageNo <= 20; pageNo++) {
    const page = items(await collection.list({ pageNo, pageSize: 200, filter }), plural);
    all.push(...page);
    if (page.length < 200) break;
  }
  return all;
}

export default async function handler(input, ctx) {
  if (input.method !== "POST") return answer(405, { error: "post_only" });
  const roles = ctx.context.roles ?? [];
  const isDesk = roles.includes("owner") || roles.includes("frontdesk");
  const isMember = !isDesk && !roles.includes("instructor") && roles.includes("member");
  if (!ctx.context.isAuthenticated) return answer(403, { error: "desk_only" });
  if (isMember && !["portal", "book", "cancel"].includes(input.path)) return answer(403, { error: "member_not_allowed" });
  if (!isMember && !(isDesk || (roles.includes("instructor") && input.path === "attend"))) return answer(403, { error: "desk_only" });

  const asCaller = client(ctx, await ctx.blocks.getAccessToken());
  const asService = client(ctx, await machineToken(ctx));
  // Members have no Data access of their own: everything they see is read here with the machine
  // key and limited to their own studio and their own rows.
  const read = (name, fields) => (isMember ? asService : asCaller).data.collection(name, { fields: ["studioId", ...fields] });
  let me;
  let self;
  if (isMember) {
    self = items(await asService.data.collection("Member", { fields: ["studioId", "fullName", "memberNo", "status", "email", "userId"] }).list({ pageNo: 1, pageSize: 5, filter: { userId: ctx.context.userId } }), "Members")
      .find((m) => m.studioId && m.studioId !== "rule-test" && m.status !== "archived");
    if (!self && input.path === "portal") {
      // FR-ACC-05: first login after signing up on a studio's link. The phone and email come from
      // the person's own IAM profile (given at sign-up); the studio from the link they used.
      const profile = await asCaller.iam.me().catch(() => undefined);
      const user = profile?.data ?? profile ?? {};
      const phone = bdPhone(user.phoneNumber);
      const email = String(user.email ?? "").trim().toLowerCase();
      let joinStudio = String(input.body?.studioId ?? "").trim();
      if (joinStudio) {
        const studio = items(await asService.data.collection("Studio", { fields: ["studioId", "isActive"] }).list({ pageNo: 1, pageSize: 1, filter: { studioId: joinStudio } }), "Studios")[0];
        if (!studio || studio.isActive === false) joinStudio = "";
      }
      const members = phone ? items(await asService.data.collection("Member", { fields: ["studioId", "fullName", "memberNo", "status", "email", "phone", "userId"] }).list({ pageNo: 1, pageSize: 50, filter: { phone } }), "Members").filter((m) => m.studioId !== "rule-test") : [];
      const join = decideJoin({ members, phone, email, studioId: joinStudio });
      if (join.error) return answer(join.error === "no_member_link" ? 403 : 409, { error: join.error });
      const memberRows = asService.data.collection("Member", { fields: ["studioId"] });
      if (join.link) {
        await memberRows.update(join.link.itemId, { userId: ctx.context.userId });
        self = { ...join.link, userId: ctx.context.userId };
      } else {
        const numbers = await listAll(asService.data.collection("Member", { fields: ["studioId", "memberNo"] }), { studioId: joinStudio }, "Members");
        const highest = numbers.reduce((max, m) => Math.max(max, Number(/^M-(\d+)$/.exec(m.memberNo ?? "")?.[1] ?? 0)), 0);
        const row = { studioId: joinStudio, memberNo: `M-${String(highest + 1).padStart(4, "0")}`, fullName: [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || email,
          phone, phoneLast4: phone.slice(-4), email, joinedOn: new Date().toISOString(), status: "active", userId: ctx.context.userId };
        const id = savedId(await memberRows.create(row));
        if (!id) return answer(500, { error: "join_failed" });
        self = { ...row, itemId: id };
      }
      await asService.data.collection("AuditLog", { fields: ["studioId"] }).create({
        studioId: self.studioId, actorStaffId: "", action: join.link ? "member.selfLinked" : "member.selfSignup", entity: "Member", entityId: self.itemId,
        before: "", after: JSON.stringify({ member: self.fullName, memberNo: self.memberNo }), at: new Date().toISOString()
      });
    }
    if (!self) return answer(403, { error: "no_member_link" });
    me = { itemId: "", role: "member", studioId: self.studioId, fullName: self.fullName };
  } else {
    me = items(await read("StaffMember", ["userId", "role", "status", "isArchived", "fullName"]).list({ pageNo: 1, pageSize: 10, filter: { userId: ctx.context.userId } }), "StaffMembers")
      .find((row) => row.studioId && row.studioId !== "rule-test" && ["owner", "frontdesk", "instructor"].includes(row.role) && row.status === "active" && !row.isArchived);
  }
  if (!me) return answer(403, { error: "no_studio" });
  const studioId = me.studioId;
  const write = (name) => asService.data.collection(name, { fields: ["studioId"] });
  const log = (action, entityId, before, after) => write("AuditLog").create({
    studioId, actorStaffId: me.itemId, action, entity: "Booking", entityId,
    before: before ? JSON.stringify(before) : "", after: after ? JSON.stringify(after) : "", at: new Date().toISOString()
  });
  const bookingFields = ["sessionId", "memberId", "memberPassId", "status", "creditTaken", "bookedAt", "waitSince", "cancelledAt", "byStaffId", "CreatedDate"];
  const passFields = ["memberId", "passTypeId", "startDate", "endDate", "visitsLeft", "status", "frozenFrom", "frozenUntil"];
  const one = async (name, fields, plural, id) => items(await read(name, fields).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(id ?? "") } }), plural)[0];
  const typesOf = async () => new Map((await listAll(read("PassType", ["name", "kind", "coversClasses"]), { studioId }, "PassTypes")).map((t) => [t.itemId, t]));
  const sessionBookings = (sessionId) => listAll(read("Booking", bookingFields), { studioId, sessionId }, "Bookings");
  const setVisits = (pass, delta) => write("MemberPass").update(pass.itemId, { visitsLeft: Math.max(0, (pass.visitsLeft ?? 0) + delta) });

  // Email to the member (BR-04: promoted or offered), through the "pulse-notice" template.
  async function tell(member, kind, refId, subject, message) {
    try {
      let status = "no_email";
      if (member?.email) {
        status = "sent";
        const r = await asService.mail.sendToAny({ to: [member.email], purpose: "pulse-notice", language: "en-US", subjectDataContext: { subject }, bodyDataContext: { subject, heading: `Hello ${member.fullName},`, message, studio: "" } }).catch(() => ({ isSuccess: false }));
        if (r?.isSuccess === false) status = "failed";
      }
      await write("NoticeLog").create({ studioId, memberId: member?.itemId ?? "", kind, channel: "email", refId, sentAt: new Date().toISOString(), status });
    } catch {
      // A notice never undoes the booking.
    }
  }

  if (input.path === "book") {
    const now = Date.now();
    const body = input.body ?? {};
    const session = await one("ClassSession", ["classTypeId", "startAt", "endAt", "capacity", "status"], "ClassSessions", body.sessionId);
    if (!session || session.studioId !== studioId) return answer(404, { error: "no_session" });
    const member = await one("Member", ["fullName", "status", "email"], "Members", isMember ? self.itemId : body.memberId);
    if (!member || member.studioId !== studioId || member.status === "archived") return answer(404, { error: "no_member" });
    const types = await typesOf();
    const passes = await listAll(read("MemberPass", passFields), { studioId, memberId: member.itemId }, "MemberPasss");
    const pass = pickPass({ passes, types, startAt: session.startAt });
    const passKind = pass ? types.get(pass.passTypeId)?.kind : undefined;
    const decision = decideBooking({ session, bookings: await sessionBookings(session.itemId), memberId: member.itemId, pass, passKind, now });
    if (!decision.ok) return answer(400, { error: decision.error });

    const at = new Date(now).toISOString();
    const bookingId = savedId(await write("Booking").create({
      studioId, sessionId: session.itemId, memberId: member.itemId, memberPassId: pass.itemId, status: decision.result,
      creditTaken: decision.creditTaken, bookedAt: at, waitSince: decision.result === "waitlist" ? at : null, cancelledAt: null, byStaffId: me.itemId
    }));
    if (!bookingId) return answer(500, { error: "booking_not_saved" });
    if (decision.creditTaken) await setVisits(pass, -1);

    // Two people took the last seat at the same moment: the later one goes to the waitlist (FR-BKG-01).
    let result = decision.result;
    let position = decision.position;
    if (result === "booked") {
      const after = await sessionBookings(session.itemId);
      if (overCapacity(after, session.capacity).some((b) => b.itemId === bookingId)) {
        await write("Booking").update(bookingId, { status: "waitlist", creditTaken: false, waitSince: at });
        if (decision.creditTaken) await setVisits({ ...pass, visitsLeft: pass.visitsLeft - 1 }, +1);
        result = "waitlist";
      }
    }
    // The number in line is counted after saving, so people joining at the same moment get different numbers.
    if (result === "waitlist") position = lineNumber(await sessionBookings(session.itemId), session.capacity, bookingId) || position;
    await log(result === "booked" ? "booking.booked" : "booking.waitlisted", bookingId, null, { member: member.fullName, sessionId: session.itemId, startAt: session.startAt, position: position ?? null, credit: decision.creditTaken && result === "booked" });
    return { result, bookingId, position: position ?? null, passName: types.get(pass.passTypeId)?.name ?? "" };
  }

  if (input.path === "cancel") {
    const now = Date.now();
    const booking = await one("Booking", bookingFields, "Bookings", input.body?.bookingId);
    if (!booking || booking.studioId !== studioId || (isMember && booking.memberId !== self.itemId)) return answer(404, { error: "no_booking" });
    const session = await one("ClassSession", ["startAt", "capacity", "status"], "ClassSessions", booking.sessionId);
    const studio = items(await read("Studio", ["freeCancelHours", "name"]).list({ pageNo: 1, pageSize: 1, filter: { studioId } }), "Studios")[0] ?? {};
    const decision = decideCancel({ booking, session, freeCancelHours: Number(studio.freeCancelHours ?? 12), now });
    if (!decision.ok) return answer(400, { error: decision.error });

    const status = decision.result === "late" ? "late-cancelled" : "cancelled";
    await write("Booking").update(booking.itemId, { status, cancelledAt: new Date(now).toISOString() });
    const member = await one("Member", ["fullName", "email"], "Members", booking.memberId);
    if (decision.creditBack) {
      const pass = await one("MemberPass", passFields, "MemberPasss", booking.memberPassId);
      if (pass) await setVisits(pass, +1);
    }
    await log(`booking.${decision.result}`, booking.itemId, { status: booking.status }, { member: member?.fullName ?? "", sessionId: booking.sessionId, startAt: session.startAt, creditBack: decision.creditBack });

    // BR-04: the freed seat goes to the first in line who still has a valid pass.
    let promoted = null;
    if (decision.frees) {
      const types = await typesOf();
      const mode = promotionMode(session, now);
      for (const next of waitlistOrder(await sessionBookings(booking.sessionId))) {
        const who = await one("Member", ["fullName", "email", "status"], "Members", next.memberId);
        const passes = await listAll(read("MemberPass", passFields), { studioId, memberId: next.memberId }, "MemberPasss");
        const pass = pickPass({ passes, types, startAt: session.startAt });
        if (!who || who.status === "archived" || !pass) continue;
        const when = new Date(session.startAt).toISOString().slice(0, 16).replace("T", " ");
        if (mode === "auto") {
          const credit = types.get(pass.passTypeId)?.kind === "visits";
          await write("Booking").update(next.itemId, { status: "booked", memberPassId: pass.itemId, creditTaken: credit, bookedAt: new Date().toISOString() });
          if (credit) await setVisits(pass, -1);
          await log("booking.promoted", next.itemId, { status: "waitlist" }, { member: who.fullName, sessionId: booking.sessionId, credit });
          await tell(who, "booking-promoted", next.itemId, `${studio.name ?? "Your studio"}: you're in the class`, `A place opened and you are now booked for the class at ${when} (UTC).`);
          promoted = { member: who.fullName, result: "booked" };
        } else {
          await log("booking.offered", next.itemId, null, { member: who.fullName, sessionId: booking.sessionId });
          await tell(who, "booking-offer", `${next.itemId}:${booking.itemId}`, `${studio.name ?? "Your studio"}: a place opened`, `A place opened in the class at ${when} (UTC). Call or visit the desk to take it.`);
          promoted = { member: who.fullName, result: "offered" };
        }
        break;
      }
    }
    return { result: decision.result, creditBack: decision.creditBack, promoted };
  }

  // Class check-in by booking (FR-CHK-03): the credit was taken at booking, so nothing more is
  // charged. A CheckIn row is written too, so the day's visits count it.
  // A corrected no-show is entered later, so its visit is dated to the class (backdated).
  async function markAttended(booking, session, late = false) {
    const now = new Date().toISOString();
    const at = late ? session.startAt : now;
    await write("Booking").update(booking.itemId, { status: "attended", cancelledAt: null });
    await write("CheckIn").create({ studioId, memberId: booking.memberId, memberPassId: booking.memberPassId, locationId: "", at, byStaffId: me.itemId, result: "ok", backdated: late, enteredAt: now });
  }

  if (input.path === "portal") {
    const now = Date.now();
    const [passes, types, bookings, sessions, classTypes, staff, studio] = await Promise.all([
      listAll(read("MemberPass", [...passFields, "due"]), { studioId, memberId: self.itemId }, "MemberPasss"),
      typesOf(),
      listAll(read("Booking", bookingFields), { studioId }, "Bookings"),
      listAll(read("ClassSession", ["classTypeId", "instructorId", "startAt", "endAt", "capacity", "status"]), { studioId }, "ClassSessions"),
      listAll(read("ClassType", ["name", "color"]), { studioId }, "ClassTypes").then((rows) => new Map(rows.map((r) => [r.itemId, r]))),
      listAll(read("StaffMember", ["fullName"]), { studioId }, "StaffMembers").then((rows) => new Map(rows.map((r) => [r.itemId, r]))),
      read("Studio", ["name", "freeCancelHours", "primaryColor", "logoFileId"]).list({ pageNo: 1, pageSize: 1, filter: { studioId } }).then((r) => items(r, "Studios")[0] ?? {})
    ]);
    return {
      studio: { name: studio.name ?? "", freeCancelHours: Number(studio.freeCancelHours ?? 12), color: studio.primaryColor ?? "" },
      ...portalSummary({ member: self, passes, types, bookings, sessions, classTypes, staff, now })
    };
  }

  if (input.path === "memberAccess") {
    // M2.3: the desk gives a member their own login. Blocks emails them an activation link; the
    // account has the "member" role only, and is linked to this member record by userId.
    const member = await one("Member", ["fullName", "status", "email", "userId"], "Members", input.body?.memberId);
    if (!member || member.studioId !== studioId || member.status === "archived") return answer(404, { error: "no_member" });
    if (member.userId) return { userId: member.userId, already: true };
    const email = String(member.email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return answer(400, { error: "no_email" });
    const parts = String(member.fullName).trim().split(/\s+/);
    let userId;
    try {
      const created = await asService.iam.users.create({ email, firstName: parts[0] ?? "", lastName: parts.slice(1).join(" "), roles: ["clouduser", "member"] });
      userId = /"(?:itemId|userId|id)":"([^"]+)"/.exec(JSON.stringify(created ?? {}))?.[1];
    } catch (e) {
      const text = JSON.stringify(e?.body ?? e?.message ?? "");
      return answer(400, { error: /exist|already|taken/i.test(text) ? "email_taken" : "account_failed", detail: text.slice(0, 160) });
    }
    if (!userId) return answer(500, { error: "account_failed" });
    await read("Member", []).update(member.itemId, { userId });
    await log("member.appAccess", member.itemId, null, { member: member.fullName, email });
    return { userId };
  }

  if (input.path === "attend") {
    const booking = await one("Booking", bookingFields, "Bookings", input.body?.bookingId);
    if (!booking || booking.studioId !== studioId) return answer(404, { error: "no_booking" });
    if (booking.status === "attended") return { result: "attended", already: true };
    if (booking.status !== "booked" && booking.status !== "no-show") return answer(400, { error: "not_booked" });
    const session = await one("ClassSession", ["startAt", "endAt", "status", "instructorId"], "ClassSessions", booking.sessionId);
    if (me.role === "instructor" && session?.instructorId !== me.itemId) return answer(403, { error: "own_class_only" });
    const window = attendWindow(session, Date.now());
    // FR-CHK-05: after check-in closes, staff can still correct a wrong no-show for 24 hours.
    const fixing = window === "too_late" && canFixNoShow(session, Date.now());
    if (window !== "open" && !fixing) return answer(400, { error: window });
    await markAttended(booking, session, fixing);
    const member = await one("Member", ["fullName"], "Members", booking.memberId);
    await log(fixing ? "booking.noShowFixed" : "booking.attended", booking.itemId, { status: booking.status }, { member: member?.fullName ?? "", sessionId: session.itemId });
    return { result: "attended", fixed: fixing };
  }

  if (input.path === "walkin") {
    // A walk-in: booked and checked in on the spot, only while a seat is free (no waitlist).
    const body = input.body ?? {};
    const session = await one("ClassSession", ["startAt", "endAt", "capacity", "status"], "ClassSessions", body.sessionId);
    if (!session || session.studioId !== studioId) return answer(404, { error: "no_session" });
    const window = attendWindow(session, Date.now());
    if (window !== "open") return answer(400, { error: window });
    const member = await one("Member", ["fullName", "status"], "Members", body.memberId);
    if (!member || member.studioId !== studioId || member.status === "archived") return answer(404, { error: "no_member" });
    const bookings = await sessionBookings(session.itemId);
    if (bookings.some((b) => b.memberId === member.itemId && ["booked", "waitlist", "attended"].includes(b.status))) return answer(400, { error: "already" });
    if (bookings.filter((b) => ["booked", "attended"].includes(b.status)).length >= session.capacity) return answer(400, { error: "full" });
    const types = await typesOf();
    const passes = await listAll(read("MemberPass", passFields), { studioId, memberId: member.itemId }, "MemberPasss");
    const pass = pickPass({ passes, types, startAt: session.startAt });
    if (!pass) return answer(400, { error: "no_pass" });
    const credit = types.get(pass.passTypeId)?.kind === "visits";
    const at = new Date().toISOString();
    const bookingId = savedId(await write("Booking").create({ studioId, sessionId: session.itemId, memberId: member.itemId, memberPassId: pass.itemId, status: "booked", creditTaken: credit, bookedAt: at, waitSince: null, cancelledAt: null, byStaffId: me.itemId }));
    if (!bookingId) return answer(500, { error: "booking_not_saved" });
    if (credit) await setVisits(pass, -1);
    await markAttended({ itemId: bookingId, memberId: member.itemId, memberPassId: pass.itemId }, session);
    await log("booking.walkin", bookingId, null, { member: member.fullName, sessionId: session.itemId, credit });
    return { result: "attended", bookingId, passName: types.get(pass.passTypeId)?.name ?? "" };
  }

  if (input.path === "cancelSession") {
    // BR-08: the studio cancels a class: every place is cancelled, credits come back, everyone is told.
    if (me.role !== "owner") return answer(403, { error: "owner_only" });
    const session = await one("ClassSession", ["startAt", "endAt", "status", "classTypeId"], "ClassSessions", input.body?.sessionId);
    if (!session || session.studioId !== studioId) return answer(404, { error: "no_session" });
    if (Date.parse(session.startAt) <= Date.now()) return answer(400, { error: "started" });
    if (session.status !== "Cancelled") await read("ClassSession", []).update(session.itemId, { status: "Cancelled" });
    const studio = items(await read("Studio", ["name"]).list({ pageNo: 1, pageSize: 1, filter: { studioId } }), "Studios")[0] ?? {};
    const when = new Date(session.startAt).toISOString().slice(0, 16).replace("T", " ");
    let creditsBack = 0;
    const effects = studioCancelEffects(await sessionBookings(session.itemId));
    for (const e of effects) {
      await write("Booking").update(e.bookingId, { status: "studio-cancelled", cancelledAt: new Date().toISOString() });
      if (e.creditBack) {
        const pass = await one("MemberPass", passFields, "MemberPasss", e.memberPassId);
        if (pass) { await setVisits(pass, +1); creditsBack++; }
      }
      const who = await one("Member", ["fullName", "email"], "Members", e.memberId);
      await tell(who, "class-cancelled", e.bookingId, `${studio.name ?? "Your studio"}: class cancelled`, `The class at ${when} (UTC) is cancelled by the studio.${e.creditBack ? " Your credit is back on your pass." : ""} Sorry for the change.`);
    }
    await log("session.cancelled", session.itemId, { status: session.status }, { places: effects.length, creditsBack });
    return { cancelled: effects.length, creditsBack };
  }

  return answer(404, { error: "unknown_path" });
}
