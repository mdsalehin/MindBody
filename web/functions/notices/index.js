// notices: the morning reminders (phase 5.6, FR-COM-01, FR-GROW-01).
//
// Called two ways:
// - by the daily workflow at 07:00 Dhaka (input { source: "schedule" }, no user): every studio;
// - by an owner from the Today page (POST run, with their token): their own studio, so the
//   demo doesn't have to wait for the morning.
// Sends "your pass ends in 3 days" and "money due today" emails, and writes every one to
// NoticeLog, which is also how the same reminder is never sent twice. A member with no email
// is logged as "no_email" so the owner can see who wasn't reached. Mail goes through sendToAny:
// plain `send` answers "There is no recipient" for addresses that aren't Blocks users.
//
// Everything runs with the machine key (role pulse-service): there is no user on the schedule.
import { createBlocksClient } from "@seliseblocks/client";

// ---- Pure rules (tested in index.test.js) ----

const DAY = 86_400_000;
export const localDay = (iso, timeZone) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
/** "yyyy-mm-dd" plus n days. */
// The workflow runs every hour (no-shows soon after a class); emails wait until 07:00 studio time.
export const MORNING_HOUR = 7;
export const localHour = (iso, timeZone) => Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(new Date(iso)));
export const mailTime = (iso, timeZone) => localHour(iso, timeZone) >= MORNING_HOUR;
export const addDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const live = (p) => p.status !== "archived" && p.status !== "voided";

/**
 * The reminders a studio owes today. Each is { kind, refId, memberId, passId }:
 * - "expiry": a pass ending exactly 3 days from today, unless the member already has a pass
 *   running past it (renewed);
 * - "due": money still due whose promised day is today or already passed, once per promise.
 * Reminders already in NoticeLog (same kind and refId, not failed) are left out.
 */
export function remindersFor({ passes, members, notices, today, timeZone }) {
  const active = new Set(members.filter((m) => m.status !== "archived").map((m) => m.itemId));
  // A failed send doesn't count: it is tried again on the next run.
  const sent = new Set(notices.filter((n) => n.status !== "failed").map((n) => `${n.kind}|${n.refId}`));
  const out = [];
  const inThree = addDays(today, 3);
  for (const pass of passes.filter(live)) {
    if (!active.has(pass.memberId)) continue;
    if (localDay(pass.endDate, timeZone) === inThree) {
      const renewed = passes.some((p) => live(p) && p.memberId === pass.memberId && p.itemId !== pass.itemId && Date.parse(p.endDate) > Date.parse(pass.endDate));
      if (!renewed) out.push({ kind: "expiry", refId: pass.itemId, memberId: pass.memberId, passId: pass.itemId });
    }
    if (pass.due > 0 && pass.promisedDate) {
      const promised = localDay(pass.promisedDate, timeZone);
      if (promised <= today) out.push({ kind: "due", refId: `${pass.itemId}:${promised}`, memberId: pass.memberId, passId: pass.itemId });
    }
  }
  return out.filter((r) => !sent.has(`${r.kind}|${r.refId}`));
}

/**
 * Road to 5 (FR-COM-03), same rule as the app: a member who joined in the last 30 days, has fewer
 * than 5 visits, and has been away 7 days or more (from the last visit, or from joining) gets one
 * nudge. Members who never had a join date are left alone.
 */
export function roadNudges({ members, visits, notices, now }) {
  const sent = new Set(notices.filter((n) => n.kind === "road-nudge" && n.status !== "failed").map((n) => n.refId));
  const out = [];
  for (const m of members) {
    if (m.status === "archived" || sent.has(m.itemId)) continue;
    const joined = Date.parse(m.joinedOn ?? "");
    if (!Number.isFinite(joined) || now > joined + 30 * DAY) continue;
    const mine = visits.filter((v) => v.memberId === m.itemId && v.result !== "blocked").map((v) => Date.parse(v.at)).filter((t) => t >= joined - DAY);
    if (mine.length >= 5) continue;
    const last = mine.length ? Math.max(...mine) : joined;
    const away = Math.floor((now - last) / DAY);
    if (away >= 7) out.push({ kind: "road-nudge", refId: m.itemId, memberId: m.itemId, count: mine.length, away });
  }
  return out;
}

// FR-GROW-03: the owner's one-tap "we miss you" to a member away 14 days. The same person gets it
// at most once in 30 days; a failed send doesn't count.
export const WINBACK_GAP_DAYS = 30;
export function winbackAllowed(notices, memberId, now) {
  const last = notices.filter((n) => n.memberId === memberId && n.kind === "winback" && n.status !== "failed").map((n) => Date.parse(n.sentAt)).filter(Number.isFinite);
  return last.length === 0 || now - Math.max(...last) >= WINBACK_GAP_DAYS * DAY;
}

const takaText = (n) => `BDT ${Number(n ?? 0).toLocaleString("en-IN")}`;
const dayText = (iso, timeZone) => new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

/** The words of each email: subject, heading and message, filled into the "pulse-notice" template. */
// M2.2: a place booked in a class whose check-in has closed (15 minutes after the end, BR-07) and that was
// never checked in becomes "no-show". The class credit stays used, like a late cancel.
// Classes the studio cancelled are left alone (their bookings were already cancelled).
export const CHECKIN_AFTER_END_MIN = 15;
export function noShows({ sessions, bookings, now }) {
  const closed = new Set(sessions
    .filter((s) => s.status !== "Cancelled" && Date.parse(s.endAt) + CHECKIN_AFTER_END_MIN * 60_000 < now)
    .map((s) => s.itemId));
  return bookings.filter((b) => b.status === "booked" && closed.has(b.sessionId)).map((b) => b.itemId);
}

export function noticeText(kind, d) {
  if (kind === "expiry") return {
    subject: `${d.studio}: your pass ends on ${d.endDate}`,
    heading: `Hello ${d.member},`,
    message: `Your ${d.pass} at ${d.studio} ends on ${d.endDate}. Renew at the desk to keep coming without a break.`
  };
  if (kind === "due") return {
    subject: `${d.studio}: ${d.due} is due`,
    heading: `Hello ${d.member},`,
    message: `A reminder that ${d.due} for your ${d.pass} was due on ${d.promised}. You can pay at the desk.`
  };
  if (kind === "road-nudge") return {
    subject: `${d.studio}: we miss you`,
    heading: `Hello ${d.member},`,
    message: `It has been ${d.away} days since your last visit. You've come ${d.count} of your first 5 times; members who make it to 5 in their first month love it here. See you this week?`
  };
  if (kind === "winback") return {
    subject: `${d.studio}: we miss you`,
    heading: `Hello ${d.member},`,
    message: `We haven't seen you at ${d.studio} for ${d.away} days. Your pass is still running, so come back any day this week; we'd love to see you.`
  };
  return { subject: d.subject ?? "Pulse Studio", heading: d.heading ?? "", message: d.message ?? "" };
}

// ---- Blocks calls ----

const answer = (statusCode, body) => ({ statusCode, body });
const items = (response, plural) => (response?.data?.[`get${plural}`]?.items ?? []).map((row) => ({ ...row, itemId: row.ItemId ?? row.itemId }));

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

async function runStudio(svc, studio, { manual = false } = {}) {
  const col = (name, fields) => svc.data.collection(name, { fields: ["studioId", ...fields] });
  const studioId = studio.studioId;
  const timeZone = studio.timeZone || "Asia/Dhaka";
  const today = localDay(new Date().toISOString(), timeZone);
  const [members, passes, types, notices, visits, sessions, bookings] = await Promise.all([
    listAll(col("Member", ["fullName", "email", "status", "joinedOn"]), { studioId }, "Members"),
    listAll(col("MemberPass", ["memberId", "passTypeId", "endDate", "due", "promisedDate", "status"]), { studioId }, "MemberPasss"),
    listAll(col("PassType", ["name"]), { studioId }, "PassTypes"),
    listAll(col("NoticeLog", ["kind", "refId", "status"]), { studioId }, "NoticeLogs"),
    listAll(col("CheckIn", ["memberId", "at", "result"]), { studioId }, "CheckIns"),
    listAll(col("ClassSession", ["endAt", "status"]), { studioId }, "ClassSessions"),
    listAll(col("Booking", ["sessionId", "status"]), { studioId }, "Bookings")
  ]);
  const member = new Map(members.map((m) => [m.itemId, m]));
  const pass = new Map(passes.map((p) => [p.itemId, p]));
  const typeName = new Map(types.map((t) => [t.itemId, t.name]));
  const log = col("NoticeLog", []);
  const result = { studioId, sent: 0, noEmail: 0, failed: 0, noShows: 0 };

  const booking = col("Booking", []);
  for (const id of noShows({ sessions, bookings, now: Date.now() })) {
    await booking.update(id, { status: "no-show" });
    result.noShows++;
  }

  // The owner's button sends now; the hourly run sends from 07:00 (the log stops repeats).
  const mailing = manual || mailTime(new Date().toISOString(), timeZone);
  result.mailing = mailing;
  const due = !mailing ? [] : [...remindersFor({ passes, members, notices, today, timeZone }), ...roadNudges({ members, visits, notices, now: Date.now() })];
  for (const r of due) {
    const m = member.get(r.memberId);
    const p = pass.get(r.passId);
    const text = noticeText(r.kind, {
      studio: studio.name, member: m?.fullName ?? "", pass: typeName.get(p?.passTypeId) ?? "pass", count: r.count ?? 0, away: r.away ?? 0,
      endDate: p ? dayText(p.endDate, timeZone) : "", due: takaText(p?.due), promised: p?.promisedDate ? dayText(p.promisedDate, timeZone) : ""
    });
    let status = "sent";
    if (!m?.email) status = "no_email";
    else {
      try {
        const sentMail = await svc.mail.sendToAny({ to: [m.email], purpose: "pulse-notice", language: "en-US", subjectDataContext: { subject: text.subject }, bodyDataContext: { ...text, studio: studio.name } });
          if (sentMail?.isSuccess === false) throw new Error("mail refused");
      } catch (e) {
        status = "failed";
        result.error = String(e?.status ?? "") + " " + JSON.stringify(e?.body ?? e?.message ?? e).slice(0, 200);
      }
    }
    await log.create({ studioId, memberId: r.memberId, kind: r.kind, channel: "email", refId: r.refId, sentAt: new Date().toISOString(), status });
    if (status === "sent") result.sent++; else if (status === "no_email") result.noEmail++; else result.failed++;
  }
  return result;
}

async function winback(ctx, svc, studios, body) {
  if (!(ctx.context.roles ?? []).includes("owner")) return answer(403, { error: "owner_only" });
  const asCaller = client(ctx, await ctx.blocks.getAccessToken());
  const me = items(await asCaller.data.collection("StaffMember", { fields: ["studioId", "userId", "role", "status", "isArchived"] }).list({ pageNo: 1, pageSize: 10, filter: { userId: ctx.context.userId } }), "StaffMembers")
    .find((row) => row.studioId && row.studioId !== "rule-test" && row.role === "owner" && row.status === "active" && !row.isArchived);
  const studio = studios.find((s) => s.studioId === me?.studioId);
  if (!studio) return answer(403, { error: "no_studio" });
  const studioId = studio.studioId;
  const col = (name, fields) => svc.data.collection(name, { fields: ["studioId", ...fields] });
  const member = items(await col("Member", ["fullName", "email", "status"]).list({ pageNo: 1, pageSize: 1, filter: { studioId, ItemId: body.memberId } }), "Members")[0];
  if (!member || member.studioId !== studioId) return answer(404, { error: "no_member" });
  const notices = await listAll(col("NoticeLog", ["memberId", "kind", "sentAt", "status"]), { studioId, memberId: member.itemId }, "NoticeLogs");
  const now = Date.now();
  if (!winbackAllowed(notices, member.itemId, now)) return answer(400, { error: "too_soon" });
  const text = noticeText("winback", { studio: studio.name, member: member.fullName, away: Number(body.daysAway) || 14 });
  let status = "sent";
  if (!member.email) status = "no_email";
  else {
    try {
      const sentMail = await svc.mail.sendToAny({ to: [member.email], purpose: "pulse-notice", language: "en-US", subjectDataContext: { subject: text.subject }, bodyDataContext: { ...text, studio: studio.name } });
      if (sentMail?.isSuccess === false) throw new Error("mail refused");
    } catch { status = "failed"; }
  }
  const sentAt = new Date(now).toISOString();
  await col("NoticeLog", []).create({ studioId, memberId: member.itemId, kind: "winback", channel: "email", refId: `${member.itemId}:${sentAt.slice(0, 10)}`, sentAt, status });
  return { status, sentAt };
}

export default async function handler(input, ctx) {
  const svc = client(ctx, await machineToken(ctx));
  const studios = (await listAll(svc.data.collection("Studio", { fields: ["studioId", "name", "timeZone"] }), {}, "Studios"))
    .filter((s) => s.studioId && s.studioId !== "rule-test");

  // The owner's "Send reminders now" (manual: emails go now), and the quiet hourly run the app
  // makes when the owner or front desk opens Today ({ auto: true }: emails only from 07:00).
  // Only their own studio. This stands in for the scheduled workflow, which Blocks doesn't fire.
  if (ctx.context.isAuthenticated) {
    if (input.method !== "POST" || (input.path !== "run" && input.path !== "winback")) return answer(404, { error: "unknown_path" });
    if (input.path === "winback") return winback(ctx, svc, studios, input.body ?? {});
    const auto = input.body?.auto === true;
    const roles = ctx.context.roles ?? [];
    if (!roles.includes("owner") && !(auto && roles.includes("frontdesk"))) return answer(403, { error: "owner_only" });
    const asCaller = client(ctx, await ctx.blocks.getAccessToken());
    const me = items(await asCaller.data.collection("StaffMember", { fields: ["studioId", "userId", "role", "status", "isArchived"] }).list({ pageNo: 1, pageSize: 10, filter: { userId: ctx.context.userId } }), "StaffMembers")
      .find((row) => row.studioId && row.studioId !== "rule-test" && (row.role === "owner" || (auto && row.role === "frontdesk")) && row.status === "active" && !row.isArchived);
    const studio = studios.find((s) => s.studioId === me?.studioId);
    if (!studio) return answer(403, { error: "no_studio" });
    return runStudio(svc, studio, { manual: !auto });
  }

  // The hourly workflow: no user, every studio. HTTP calls without a token never get here
  // (the function's trigger is token-only), so only the workflow step can.
  if (input?.source !== "schedule" && input?.body?.source !== "schedule") return answer(403, { error: "schedule_only" });
  const results = [];
  for (const studio of studios) results.push(await runStudio(svc, studio).catch((e) => ({ studioId: studio.studioId, error: String(e?.message ?? e) })));
  return { studios: results };
}
