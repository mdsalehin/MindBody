// counter: the front desk's money actions, done on the server (phase 5).
//
// POST sell { memberId, passTypeId, amount, method?, promisedDate?, waiveReason? }
//        -> { memberPassId, paymentId, receiptNo, endDate, total, paid, due }
//
// Reads use the caller's own token (owner or front desk). Every write uses the machine key
// (role pulse-service), the only role the Data rules let write MemberPass, Payment and AuditLog,
// so these rules can't be skipped by writing to Blocks directly. Every action is logged.
import { createBlocksClient } from "@seliseblocks/client";

// ---- Pure rules (tested in index.test.js) ----

const DAY = 86_400_000;

/** "R-000124" after the highest receipt number so far (FR-PAY-06: sequential per studio). */
export function nextReceiptNo(existing) {
  const highest = existing.reduce((max, no) => Math.max(max, Number(/^R-(\d+)$/.exec(no ?? "")?.[1] ?? 0)), 0);
  return `R-${String(highest + 1).padStart(6, "0")}`;
}

/** Passes that still count: not archived or voided. */
export const livePasses = (passes) => passes.filter((p) => p.status !== "archived" && p.status !== "voided");

/**
 * What a sale costs and how it is paid (FR-PAS-02, FR-PAS-03, FR-GROW-01).
 * - The admission fee is added on the member's first pass only, unless waived with a reason.
 * - An intro offer is only for someone who never had a pass.
 * - Paying less than the total needs a promised date for the rest.
 * Returns { ok, error } or { ok, total, admission, due }.
 */
export function priceSale({ passType, memberPasses, amount, waiveReason, promisedDate, now }) {
  const first = livePasses(memberPasses).length === 0;
  if (passType.isIntroOffer && !first) return { ok: false, error: "intro_not_allowed" };
  const admission = first && passType.admissionFee > 0 && !waiveReason ? passType.admissionFee : 0;
  const waived = first && passType.admissionFee > 0 && Boolean(waiveReason);
  const total = passType.price + admission;
  if (!Number.isInteger(amount) || amount <= 0 || amount > total) return { ok: false, error: "bad_amount", total };
  const due = total - amount;
  if (due > 0) {
    const promised = Date.parse(promisedDate ?? "");
    if (!Number.isFinite(promised) || promised < now - DAY) return { ok: false, error: "promise_needed", total };
  }
  return { ok: true, total, admission, waived, due };
}

/**
 * When the new pass runs. A renewal starts the day after the current pass ends, so no paid day
 * is lost; otherwise it starts now. Ends after durationDays.
 */
export function passDates({ durationDays, memberPasses, now }) {
  const runningEnd = livePasses(memberPasses)
    .filter((p) => p.status === "active" && Date.parse(p.endDate) > now)
    .reduce((latest, p) => Math.max(latest, Date.parse(p.endDate)), 0);
  const start = runningEnd ? runningEnd + 1000 : now;
  return { startDate: new Date(start).toISOString(), endDate: new Date(start + durationDays * DAY).toISOString() };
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
  for (let pageNo = 1; pageNo <= 50; pageNo++) {
    const page = items(await collection.list({ pageNo, pageSize: 200, filter }), plural);
    all.push(...page);
    if (page.length < 200) break;
  }
  return all;
}

export default async function handler(input, ctx) {
  if (input.method !== "POST") return answer(405, { error: "post_only" });
  const roles = ctx.context.roles ?? [];
  if (!ctx.context.isAuthenticated || !(roles.includes("owner") || roles.includes("frontdesk"))) return answer(403, { error: "desk_only" });

  const asCaller = client(ctx, await ctx.blocks.getAccessToken());
  const read = (name, fields) => asCaller.data.collection(name, { fields: ["studioId", ...fields] });
  const me = items(await read("StaffMember", ["userId", "role", "status", "isArchived"]).list({ pageNo: 1, pageSize: 10, filter: { userId: ctx.context.userId } }), "StaffMembers")
    .find((row) => row.studioId && row.studioId !== "rule-test" && ["owner", "frontdesk"].includes(row.role) && row.status === "active" && !row.isArchived);
  if (!me) return answer(403, { error: "no_studio" });
  const studioId = me.studioId;

  const asService = client(ctx, await machineToken(ctx));
  const write = (name) => asService.data.collection(name, { fields: ["studioId"] });
  const log = (action, entity, entityId, before, after) => write("AuditLog").create({
    studioId, actorStaffId: me.itemId, action, entity, entityId,
    before: before ? JSON.stringify(before) : "", after: after ? JSON.stringify(after) : "", at: new Date().toISOString()
  });
  const passFields = ["memberId", "passTypeId", "startDate", "endDate", "visitsLeft", "price", "paid", "due", "status"];

  if (input.path === "sell") {
    const body = input.body ?? {};
    const now = Date.now();
    const member = items(await read("Member", ["fullName", "phone", "status"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(body.memberId ?? "") } }), "Members")[0];
    if (!member || member.studioId !== studioId || member.status === "archived") return answer(404, { error: "no_member" });
    const passType = items(await read("PassType", ["name", "kind", "durationDays", "visits", "price", "admissionFee", "isIntroOffer", "isActive"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(body.passTypeId ?? "") } }), "PassTypes")[0];
    if (!passType || passType.studioId !== studioId || passType.isActive === false) return answer(404, { error: "no_pass" });
    if ((body.method ?? "cash") !== "cash") return answer(400, { error: "cash_only" });

    const memberPasses = await listAll(read("MemberPass", passFields), { studioId, memberId: member.itemId }, "MemberPasss");
    const waiveReason = String(body.waiveReason ?? "").trim();
    const price = priceSale({ passType, memberPasses, amount: Number(body.amount), waiveReason, promisedDate: body.promisedDate, now });
    if (!price.ok) return answer(400, { error: price.error, total: price.total });
    const dates = passDates({ durationDays: passType.durationDays, memberPasses, now });

    const memberPassId = savedId(await write("MemberPass").create({
      studioId, memberId: member.itemId, passTypeId: passType.itemId, ...dates,
      visitsLeft: passType.kind === "visits" ? passType.visits : 0,
      price: price.total, paid: Number(body.amount), due: price.due,
      promisedDate: price.due > 0 ? new Date(body.promisedDate).toISOString() : null,
      status: "active", soldByStaffId: me.itemId
    }));
    if (!memberPassId) return answer(500, { error: "pass_not_saved" });

    // Receipt numbers: the next after the highest. If a sale at the same moment took the same
    // number, the later one moves to the next free number (checked after saving).
    const payments = write("Payment");
    const receiptRead = read("Payment", ["receiptNo"]);
    let receiptNo = nextReceiptNo((await listAll(receiptRead, { studioId }, "Payments")).map((p) => p.receiptNo));
    const paymentId = savedId(await payments.create({
      studioId, memberId: member.itemId, memberPassId, amount: Number(body.amount), method: "cash", receiptNo,
      receivedByStaffId: me.itemId, receivedAt: new Date(now).toISOString(), cashDayId: "", status: "paid", voidReason: "", voidedByStaffId: ""
    }));
    if (!paymentId) return answer(500, { error: "payment_not_saved", memberPassId });
    for (let attempt = 0; attempt < 3; attempt++) {
      const same = (await listAll(receiptRead, { studioId, receiptNo }, "Payments")).map((p) => p.itemId).sort();
      if (same.length <= 1 || same[0] === paymentId) break;
      receiptNo = nextReceiptNo((await listAll(receiptRead, { studioId }, "Payments")).map((p) => p.receiptNo));
      await payments.update(paymentId, { receiptNo });
    }

    await log("pass.sold", "MemberPass", memberPassId, null, { member: member.fullName, pass: passType.name, total: price.total, paid: Number(body.amount), due: price.due, endDate: dates.endDate });
    await log("payment.taken", "Payment", paymentId, null, { receiptNo, amount: Number(body.amount), method: "cash" });
    if (price.waived) await log("fee.waived", "MemberPass", memberPassId, null, { fee: passType.admissionFee, reason: waiveReason });
    return { memberPassId, paymentId, receiptNo, endDate: dates.endDate, total: price.total, paid: Number(body.amount), due: price.due };
  }

  return answer(404, { error: "unknown_path" });
}
