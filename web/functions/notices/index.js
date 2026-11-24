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

const takaText = (n) => `BDT ${Number(n ?? 0).toLocaleString("en-IN")}`;
const dayText = (iso, timeZone) => new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

/** The words of each email: subject, heading and message, filled into the "pulse-notice" template. */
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

async function runStudio(svc, studio) {
  const col = (name, fields) => svc.data.collection(name, { fields: ["studioId", ...fields] });
  const studioId = studio.studioId;
  const timeZone = studio.timeZone || "Asia/Dhaka";
  const today = localDay(new Date().toISOString(), timeZone);
  const [members, passes, types, notices] = await Promise.all([
    listAll(col("Member", ["fullName", "email", "status"]), { studioId }, "Members"),
    listAll(col("MemberPass", ["memberId", "passTypeId", "endDate", "due", "promisedDate", "status"]), { studioId }, "MemberPasss"),
    listAll(col("PassType", ["name"]), { studioId }, "PassTypes"),
    listAll(col("NoticeLog", ["kind", "refId", "status"]), { studioId }, "NoticeLogs")
  ]);
  const member = new Map(members.map((m) => [m.itemId, m]));
  const pass = new Map(passes.map((p) => [p.itemId, p]));
  const typeName = new Map(types.map((t) => [t.itemId, t.name]));
  const log = col("NoticeLog", []);
  const result = { studioId, sent: 0, noEmail: 0, failed: 0 };

  for (const r of remindersFor({ passes, members, notices, today, timeZone })) {
    const m = member.get(r.memberId);
    const p = pass.get(r.passId);
    const text = noticeText(r.kind, {
      studio: studio.name, member: m?.fullName ?? "", pass: typeName.get(p?.passTypeId) ?? "pass",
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

export default async function handler(input, ctx) {
  const svc = client(ctx, await machineToken(ctx));
  const studios = (await listAll(svc.data.collection("Studio", { fields: ["studioId", "name", "timeZone"] }), {}, "Studios"))
    .filter((s) => s.studioId && s.studioId !== "rule-test");

  // The owner's "Send reminders now": only their own studio.
  if (ctx.context.isAuthenticated) {
    if (input.method !== "POST" || input.path !== "run") return answer(404, { error: "unknown_path" });
    if (!(ctx.context.roles ?? []).includes("owner")) return answer(403, { error: "owner_only" });
    const asCaller = client(ctx, await ctx.blocks.getAccessToken());
    const me = items(await asCaller.data.collection("StaffMember", { fields: ["studioId", "userId", "role", "status", "isArchived"] }).list({ pageNo: 1, pageSize: 10, filter: { userId: ctx.context.userId } }), "StaffMembers")
      .find((row) => row.studioId && row.studioId !== "rule-test" && row.role === "owner" && row.status === "active" && !row.isArchived);
    const studio = studios.find((s) => s.studioId === me?.studioId);
    if (!studio) return answer(403, { error: "no_studio" });
    return runStudio(svc, studio);
  }

  // The 07:00 workflow: no user, every studio. HTTP calls without a token never get here
  // (the function's trigger is token-only), so only the workflow step can.
  if (input?.source !== "schedule" && input?.body?.source !== "schedule") return answer(403, { error: "schedule_only" });
  const results = [];
  for (const studio of studios) results.push(await runStudio(svc, studio).catch((e) => ({ studioId: studio.studioId, error: String(e?.message ?? e) })));
  return { studios: results };
}
