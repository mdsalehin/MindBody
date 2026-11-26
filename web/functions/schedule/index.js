// schedule: saves new classes and restores cancelled ones on the server, so a room or an
// instructor can never be double-booked (FR-SCH-03), a class never has more spots than its room
// holds (FR-SCH-04) and no class lands on a holiday (FR-SET-06).
//
// POST add     { rule: { classTypeId, roomId, instructorId, daysOfWeek, startTime, startDate, weeks, capacity },
//                sessions: [{ startAt, endAt }] }   -> { ruleId, sessions }
// POST restore { sessionId }                         -> { sessionId }
//
// The app works out the dates in the studio's time zone and sends them; this function checks
// them against what is saved. Writes use the calling owner's own token, so the Data rules apply.
// Blocks has no transactions, so after saving it looks again: if another save slipped into the
// same slot at the same moment, the classes saved later are cancelled and the caller is told.
import { createBlocksClient } from "@seliseblocks/client";

// ---- Pure checks (tested in index.test.js) ----

export const MAX_SESSIONS = 52 * 7;
/** FR-SCH-02: a weekly rule runs for at most 52 weeks. */
export const MAX_WEEKS = 52;
export const MIN_MINUTES = 5;
export const MAX_MINUTES = 240;

const ms = (iso) => new Date(iso).getTime();

/** Two time ranges overlap; back-to-back (one ends 08:00, the next starts 08:00) does not. */
export function overlaps(a, b) {
  return ms(a.startAt) < ms(b.endAt) && ms(b.startAt) < ms(a.endAt);
}

/** The local day ("yyyy-mm-dd") of an instant in a time zone. */
export function localDay(iso, timeZone) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

/** The reason a list of new sessions can't be saved, or undefined when it can. */
export function checkSessions(sessions) {
  if (!Array.isArray(sessions) || sessions.length === 0) return "no_sessions";
  if (sessions.length > MAX_SESSIONS) return "too_many";
  for (const s of sessions) {
    const minutes = (ms(s?.endAt) - ms(s?.startAt)) / 60_000;
    if (!Number.isFinite(minutes) || minutes < MIN_MINUTES || minutes > MAX_MINUTES) return "bad_times";
  }
  return undefined;
}

/** New sessions that would share a room or an instructor with a scheduled class. */
export function findClashes(sessions, roomId, instructorId, existing) {
  const clashes = [];
  for (const s of sessions) {
    for (const other of existing) {
      if (other.status === "Cancelled" || !overlaps(s, other)) continue;
      // The busy class's own times, so the message can say "Tania 07:00–08:00 busy" (FR-SCH-03).
      const busy = { startAt: s.startAt, otherId: other.itemId, otherStartAt: other.startAt, otherEndAt: other.endAt };
      if (other.roomId === roomId) clashes.push({ ...busy, reason: "room" });
      else if (other.instructorId === instructorId) clashes.push({ ...busy, reason: "instructor" });
    }
  }
  return clashes;
}

/** Sessions that fall on one of the studio's holidays. */
export function onHolidays(sessions, holidayDays, timeZone) {
  return sessions.filter((s) => holidayDays.has(localDay(s.startAt, timeZone)));
}

// ---- Blocks calls ----

const answer = (statusCode, body) => ({ statusCode, body });
const items = (response, plural) => (response?.data?.[`get${plural}`]?.items ?? []).map((row) => ({ ...row, itemId: row.ItemId ?? row.itemId }));
const savedId = (response) => /"itemId":"([^"]+)"/.exec(JSON.stringify(response ?? {}))?.[1];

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
  if (!ctx.context.isAuthenticated || !ctx.context.roles?.includes("owner")) return answer(403, { error: "owner_only" });

  const blocks = createBlocksClient({ apiUrl: ctx.env.API_URL, xBlocksKey: ctx.context.tenantId, accessToken: async () => ctx.blocks.getAccessToken() });
  const col = (name, fields) => blocks.data.collection(name, { fields: ["studioId", ...fields] });
  const staff = col("StaffMember", ["userId", "role", "status", "isArchived"]);
  const mine = items(await staff.list({ pageNo: 1, pageSize: 10, filter: { userId: ctx.context.userId } }), "StaffMembers")
    .find((row) => row.studioId && row.studioId !== "rule-test" && row.role === "owner" && row.status === "active" && !row.isArchived);
  if (!mine) return answer(403, { error: "no_studio" });
  const studioId = mine.studioId;

  const studio = items(await col("Studio", ["timeZone"]).list({ pageNo: 1, pageSize: 1, filter: { studioId } }), "Studios")[0];
  const timeZone = studio?.timeZone || "Asia/Dhaka";
  const sessionsCol = col("ClassSession", ["ruleId", "classTypeId", "roomId", "instructorId", "startAt", "endAt", "capacity", "status"]);
  const scheduled = async () => (await listAll(sessionsCol, { studioId }, "ClassSessions")).filter((s) => s.status !== "Cancelled");
  const holidayDays = new Set((await listAll(col("Holiday", ["date", "isArchived"]), { studioId }, "Holidays")).filter((h) => !h.isArchived).map((h) => h.date));

  if (input.path === "add") {
    const rule = input.body?.rule ?? {};
    const sessions = (input.body?.sessions ?? []).map((s) => ({ startAt: new Date(s.startAt).toISOString(), endAt: new Date(s.endAt).toISOString() }));
    const problem = checkSessions(sessions);
    if (problem) return answer(400, { error: problem });
    const weeks = Number(rule.weeks);
    if (!Number.isInteger(weeks) || weeks < 1 || weeks > MAX_WEEKS) return answer(400, { error: "too_many_weeks", max: MAX_WEEKS });

    const room = items(await col("Room", ["capacity", "isArchived"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(rule.roomId ?? "") } }), "Rooms")[0];
    if (!room || room.studioId !== studioId || room.isArchived) return answer(400, { error: "bad_room" });
    const capacity = Number(rule.capacity);
    if (!Number.isInteger(capacity) || capacity < 1) return answer(400, { error: "bad_capacity" });
    if (capacity > room.capacity) return answer(400, { error: "over_capacity", capacity: room.capacity });
    if (onHolidays(sessions, holidayDays, timeZone).length) return answer(400, { error: "holiday" });

    const before = findClashes(sessions, rule.roomId, rule.instructorId, await scheduled());
    if (before.length) return answer(409, { error: "clash", clashes: before });

    const ruleId = savedId(await col("ScheduleRule", []).create({
      studioId, classTypeId: rule.classTypeId, roomId: rule.roomId, instructorId: rule.instructorId, daysOfWeek: rule.daysOfWeek,
      startTime: rule.startTime, startDate: new Date(rule.startDate).toISOString(), weeks: Number(rule.weeks), capacity
    }));
    if (!ruleId) return answer(500, { error: "rule_not_saved" });
    const ours = [];
    for (const s of sessions) {
      const id = savedId(await sessionsCol.create({ studioId, ruleId, classTypeId: rule.classTypeId, roomId: rule.roomId, instructorId: rule.instructorId, startAt: s.startAt, endAt: s.endAt, capacity, status: "Scheduled" }));
      if (id) ours.push({ ...s, itemId: id });
    }

    // Look again: a save that ran at the same moment may now share the slot.
    const others = (await scheduled()).filter((s) => !ours.some((o) => o.itemId === s.itemId));
    const after = findClashes(ours, rule.roomId, rule.instructorId, others);
    if (after.length) {
      for (const o of ours) await sessionsCol.update(o.itemId, { status: "Cancelled" });
      ctx.log.warn("clash after save, cancelled ours", { ruleId, count: ours.length });
      return answer(409, { error: "clash", clashes: after });
    }
    return { ruleId, sessions: ours.length };
  }

  if (input.path === "restore") {
    const sessionId = String(input.body?.sessionId ?? "");
    const session = items(await sessionsCol.list({ pageNo: 1, pageSize: 1, filter: { ItemId: sessionId } }), "ClassSessions")[0];
    if (!session || session.studioId !== studioId) return answer(404, { error: "not_found" });
    if (session.status !== "Cancelled") return answer(400, { error: "not_cancelled" });
    if (ms(session.startAt) <= Date.now()) return answer(400, { error: "already_started" });
    if (holidayDays.has(localDay(session.startAt, timeZone))) return answer(400, { error: "holiday" });
    const clashes = findClashes([session], session.roomId, session.instructorId, (await scheduled()).filter((s) => s.itemId !== sessionId));
    if (clashes.length) return answer(409, { error: "clash", clashes });
    await sessionsCol.update(sessionId, { status: "Scheduled" });
    return { sessionId };
  }

  return answer(404, { error: "unknown_path" });
}
