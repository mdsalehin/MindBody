// counter: the front desk's money and door actions, done on the server (phase 5).
//
// POST sell { memberId, passTypeId, amount, method?, promisedDate?, waiveReason? }
//        -> { memberPassId, paymentId, receiptNo, endDate, total, paid, due }
// POST pay  { memberPassId, amount, promisedDate? }   an instalment on a pass with money due (FR-GROW-01)
//        -> { paymentId, receiptNo, paid, due }
// POST void { paymentId, reason }                     owner only; never deleted, only voided (FR-SAFE-02, FR-PAY-05)
//        -> { paymentId, status: "voided" }
// POST closeday { counted, note? }                   hand over the cash taken since the last close (FR-PAY-04, BR-13)
//        -> { cashDayId, expected, counted, difference, payments }   a difference needs a note; closed payments can't be voided
// sell, pay and checkin also take `at` (ISO): a paper record entered later, marked back-dated (FR-PAY-08)
// POST upgrade { memberPassId, newPassTypeId, amount?, promisedDate? }   to a dearer time pass; only the difference for the days left (FR-PAS-04)
// POST freeze { memberPassId, days }                 freeze a running pass; end date moves; fee charged (FR-PAS-04)
// POST refund { memberPassId, amount, reason, endPass? }   owner only: money back, optionally ends the pass (FR-PAY-05)
// POST exported { what: ["members"|"passes"|"payments"|"visits"], rows }   owner only: logs an export (FR-REP-02)
// POST checkin { memberId }                         a visit at the desk: ok, grace, blocked or already (FR-CHK-01…04)
//        -> { result, reason?, at, passName, endDate, visitsLeft, daysOver, graceLeft, renewPrice, due, outsideHours }
//
// Emails (phase 5.6): a receipt to the member after sell and pay; an alert to the owners after a
// void and after a cash close that doesn't match. All through the "pulse-notice" mail template,
// each written to NoticeLog; a failed email never undoes the money action.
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

/** Checks an instalment: 1..due, and a promised date for anything still left after it. */
export function checkInstalment({ due, amount, promisedDate, now }) {
  if (!(due > 0)) return { ok: false, error: "nothing_due" };
  if (!Number.isInteger(amount) || amount <= 0 || amount > due) return { ok: false, error: "bad_amount", due };
  const left = due - amount;
  if (left > 0) {
    const promised = Date.parse(promisedDate ?? "");
    if (!Number.isFinite(promised) || promised < now - DAY) return { ok: false, error: "promise_needed", due };
  }
  return { ok: true, left };
}

/** What voiding a payment does to its pass: the money goes back to being due. */
export function passAfterVoid(pass, amount) {
  return { paid: Math.max(0, pass.paid - amount), due: pass.due + amount };
}

/** A void needs a reason of a few words. */
export const voidReasonOk = (reason) => String(reason ?? "").trim().length >= 3;

/**
 * A freeze (FR-PAS-04): the pass type must allow it, the pass must be running now and not
 * already frozen, and the days can't go past what the pass type allows in total. The end date
 * moves by the frozen days, so no paid day is lost; the pass type's freeze fee is charged.
 */
export function planFreeze({ pass, passType, days, now }) {
  if (!passType?.allowFreeze) return { ok: false, error: "freeze_not_allowed" };
  if (pass.status === "cancelled") return { ok: false, error: "not_running" };
  if (pass.frozenUntil && Date.parse(pass.frozenUntil) > now) return { ok: false, error: "already_frozen" };
  if (!(Date.parse(pass.startDate) <= now && Date.parse(pass.endDate) >= now)) return { ok: false, error: "not_running" };
  const left = (passType.maxFreezeDays ?? 0) - (pass.frozenDays ?? 0);
  if (!Number.isInteger(days) || days < 1 || days > left) return { ok: false, error: "bad_days", left: Math.max(0, left) };
  return {
    ok: true, fee: passType.freezeFee > 0 ? passType.freezeFee : 0,
    after: {
      frozenFrom: new Date(now).toISOString(), frozenUntil: new Date(now + days * DAY).toISOString(),
      endDate: new Date(Date.parse(pass.endDate) + days * DAY).toISOString(), frozenDays: (pass.frozenDays ?? 0) + days
    }
  };
}

/**
 * A refund (FR-PAY-05, owner only): money paid back, with a reason, never more than the pass
 * has been paid. "End the pass" also cancels it today and clears what was still due.
 */
export function planRefund({ pass, amount, reason, endPass, now }) {
  if (!voidReasonOk(reason)) return { ok: false, error: "reason_needed" };
  if (!Number.isInteger(amount) || amount <= 0 || amount > pass.paid) return { ok: false, error: "bad_amount", max: pass.paid };
  const after = { paid: pass.paid - amount };
  if (endPass) Object.assign(after, { status: "cancelled", endDate: new Date(now).toISOString(), due: 0, promisedDate: null });
  return { ok: true, after };
}

/**
 * An upgrade (FR-PAS-04): a running time pass moves to a dearer time pass type for the days it
 * has left, keeping its end date. Only the difference for those days is charged:
 * (new price per day − old price per day) × days left, rounded to whole taka.
 */
export function priceUpgrade({ pass, oldType, newType, now }) {
  if (!newType || newType.isActive === false || newType.isIntroOffer) return { ok: false, error: "no_pass" };
  if (oldType?.kind !== "time" || newType.kind !== "time") return { ok: false, error: "time_only" };
  if (newType.itemId === pass.passTypeId) return { ok: false, error: "same_pass" };
  if (pass.status === "cancelled" || (pass.frozenUntil && Date.parse(pass.frozenUntil) > now)) return { ok: false, error: "not_running" };
  if (!(Date.parse(pass.startDate) <= now && Date.parse(pass.endDate) > now)) return { ok: false, error: "not_running" };
  const perDay = (t) => t.price / t.durationDays;
  if (perDay(newType) <= perDay(oldType)) return { ok: false, error: "not_upgrade" };
  const daysLeft = Math.ceil((Date.parse(pass.endDate) - now) / DAY);
  return { ok: true, daysLeft, charge: Math.round((perDay(newType) - perDay(oldType)) * daysLeft) };
}

/**
 * Back-dated entry (FR-PAY-08): a payment or check-in written on paper during an outage, entered
 * later. Up to 3 days back for anyone, further (up to 60 days) only for the owner; never in the
 * future. No `at` means "now", not back-dated.
 */
export function checkBackdate({ at, now, isOwner }) {
  if (at == null || at === "") return { ok: true, at: now, backdated: false };
  const stated = Date.parse(at);
  if (!Number.isFinite(stated)) return { ok: false, error: "bad_date" };
  if (stated > now + 60_000) return { ok: false, error: "future_date" };
  if (now - stated <= 60_000) return { ok: true, at: now, backdated: false };
  if (now - stated > 3 * DAY && !isOwner) return { ok: false, error: "backdate_owner_only" };
  if (now - stated > 60 * DAY) return { ok: false, error: "too_old" };
  return { ok: true, at: stated, backdated: true };
}

/** Ways a member can pay at the counter (FR-PAY-01). Mobile wallets need the TrxID (BR-22). */
export const METHODS = ["cash", "bkash", "nagad", "rocket", "card", "bank"];
export const WALLETS = ["bkash", "nagad", "rocket"];

/**
 * The payment method and its transaction id: a wallet payment needs a TrxID (8–12 letters or
 * digits, kept in capitals); card and bank may carry a reference; cash carries none.
 */
export function checkMethod({ method, trxId }) {
  const m = String(method ?? "cash").toLowerCase();
  if (!METHODS.includes(m)) return { ok: false, error: "bad_method" };
  const id = String(trxId ?? "").trim().toUpperCase().replace(/\s+/g, "");
  if (WALLETS.includes(m)) {
    if (!id) return { ok: false, error: "trx_needed" };
    if (!/^[A-Z0-9]{8,12}$/.test(id)) return { ok: false, error: "trx_bad" };
  }
  return { ok: true, method: m, trxId: m === "cash" ? "" : id };
}

/** The local day "yyyy-mm-dd" and time "HH:MM" of an instant in the studio's time zone. */
export const localDay = (iso, timeZone) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
export const localTime = (iso, timeZone) => new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));

/** True when opening hours are set and the time "HH:MM" is outside them. */
export const outsideHours = (time, opensAt, closesAt) => Boolean(opensAt && closesAt) && (time < opensAt || time >= closesAt);

/**
 * What happens when a member comes in at the desk (FR-CHK-02, FR-CHK-04, BR-16).
 * passes: the member's passes, each with `kind` ("time" | "visits") from its pass type.
 * visitsToday: the member's check-ins today that let them in (ok or grace).
 * - Already in today: "already", with the first time. Not counted again.
 * - A pass running now (with visits left, for a visits pass): "ok".
 * - The last pass ended no more than graceDays ago: "grace", let in with a warning.
 * - A frozen pass: "blocked" with reason "frozen" until the freeze ends (FR-PAS-04).
 * - Otherwise "blocked": expired, no_visits or no_pass. Cancelled passes don't count.
 */
export function decideCheckIn({ passes, visitsToday, graceDays, now }) {
  if (visitsToday.length) return { result: "already", at: visitsToday.map((v) => v.at).sort()[0] };
  const live = livePasses(passes).filter((p) => p.status !== "cancelled");
  const frozen = live.find((p) => p.frozenFrom && p.frozenUntil && Date.parse(p.frozenFrom) <= now && Date.parse(p.frozenUntil) > now);
  if (frozen) return { result: "blocked", reason: "frozen", pass: frozen, frozenUntil: frozen.frozenUntil };
  const usable = (p) => p.kind !== "visits" || p.visitsLeft > 0;
  const current = live.filter((p) => Date.parse(p.startDate) <= now && Date.parse(p.endDate) >= now);
  const running = current.find(usable);
  if (running) return { result: "ok", pass: running };
  if (current.length) return { result: "blocked", reason: "no_visits", pass: current[0] };
  const ended = live.filter((p) => Date.parse(p.endDate) < now).sort((a, b) => Date.parse(b.endDate) - Date.parse(a.endDate))[0];
  if (!ended) return { result: "blocked", reason: "no_pass" };
  const daysOver = Math.ceil((now - Date.parse(ended.endDate)) / DAY);
  if (daysOver <= (graceDays ?? 0) && usable(ended)) return { result: "grace", pass: ended, daysOver, graceLeft: graceDays - daysOver };
  return { result: "blocked", reason: "expired", pass: ended, daysOver };
}

/**
 * Closing a staff member's cash (FR-PAY-04, BR-13): the expected cash is every paid (not voided)
 * payment they took that no close has covered yet. A difference needs a reason.
 */
export function cashClose({ payments, staffId, counted, note }) {
  // Only cash is in the drawer: bKash, card and bank money is not counted here (FR-PAY-01).
  const open = payments.filter((p) => p.receivedByStaffId === staffId && p.status !== "voided" && !p.cashDayId && (p.method || "cash") === "cash");
  const expected = open.reduce((sum, p) => sum + p.amount, 0);
  if (!Number.isInteger(counted) || counted < 0) return { ok: false, error: "bad_amount", expected };
  const difference = counted - expected;
  if (difference !== 0 && String(note ?? "").trim().length < 3) return { ok: false, error: "reason_needed", expected, difference };
  return { ok: true, open, expected, difference };
}

const METHOD_NAMES = { cash: "cash", bkash: "bKash", nagad: "Nagad", rocket: "Rocket", card: "card", bank: "bank transfer" };
const takaText = (n) => `BDT ${Number(n ?? 0).toLocaleString("en-IN")}`;
const dayText = (iso, timeZone) => new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

/** The words of the emails the counter sends (FR-PAY-03 receipt; FR-SAFE-02 and BR-13 owner alerts). */
export function counterText(kind, d) {
  if (kind === "receipt") return {
    subject: `${d.studio}: receipt ${d.receiptNo}`,
    heading: `Hello ${d.member},`,
    message: [`We received ${takaText(d.amount)} ${d.method && d.method !== "cash" ? `by ${METHOD_NAMES[d.method] ?? d.method}${d.trxId ? ` (TrxID ${d.trxId})` : ""}` : "cash"} for your ${d.pass}. Receipt ${d.receiptNo}.`,
      d.due > 0 ? `Still due: ${takaText(d.due)}${d.promised ? `, by ${d.promised}` : ""}.` : "Fully paid, thank you.",
      d.endDate ? `Your pass runs until ${d.endDate}.` : ""].filter(Boolean).join(" ")
  };
  if (kind === "void-alert") return {
    subject: `${d.studio}: receipt ${d.receiptNo} was voided`,
    heading: "Payment voided",
    message: `${d.staff} voided receipt ${d.receiptNo} (${takaText(d.amount)}) for ${d.member}. Reason: ${d.reason}`
  };
  return {
    subject: `${d.studio}: cash did not match`,
    heading: "Cash close with a difference",
    message: `${d.staff} closed their cash ${d.difference < 0 ? "short" : "over"} by ${takaText(Math.abs(d.difference))}: expected ${takaText(d.expected)}, counted ${takaText(d.counted)}. Reason: ${d.note}`
  };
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
  const me = items(await read("StaffMember", ["userId", "role", "status", "isArchived", "fullName"]).list({ pageNo: 1, pageSize: 10, filter: { userId: ctx.context.userId } }), "StaffMembers")
    .find((row) => row.studioId && row.studioId !== "rule-test" && ["owner", "frontdesk"].includes(row.role) && row.status === "active" && !row.isArchived);
  if (!me) return answer(403, { error: "no_studio" });
  const studioId = me.studioId;

  const asService = client(ctx, await machineToken(ctx));
  const write = (name) => asService.data.collection(name, { fields: ["studioId"] });
  const log = (action, entity, entityId, before, after) => write("AuditLog").create({
    studioId, actorStaffId: me.itemId, action, entity, entityId,
    before: before ? JSON.stringify(before) : "", after: after ? JSON.stringify(after) : "", at: new Date().toISOString()
  });
  // Emails (phase 5.6). A failed email never undoes the money action; every one goes to NoticeLog.
  let studioInfo;
  const studioRow = async () => (studioInfo ??= items(await read("Studio", ["name", "timeZone"]).list({ pageNo: 1, pageSize: 1, filter: { studioId } }), "Studios")[0] ?? {});
  async function notify({ to, kind, memberId, refId, text }) {
    try {
      const studio = await studioRow();
      let status = "sent";
      if (!to.length) status = "no_email";
      else {
        try {
          const sentMail = await asService.mail.sendToAny({ to, purpose: "pulse-notice", language: "en-US", subjectDataContext: { subject: text.subject }, bodyDataContext: { ...text, studio: studio.name ?? "" } });
          if (sentMail?.isSuccess === false) throw new Error("mail refused");
        } catch {
          status = "failed";
        }
      }
      await write("NoticeLog").create({ studioId, memberId: memberId ?? "", kind, channel: "email", refId, sentAt: new Date().toISOString(), status });
    } catch {
      // Never let a notice break the counter.
    }
  }
  async function ownerEmails() {
    return (await listAll(read("StaffMember", ["role", "status", "isArchived", "email"]), { studioId, role: "owner" }, "StaffMembers"))
      .filter((s) => s.status === "active" && !s.isArchived && s.email).map((s) => s.email);
  }
  async function sendReceipt({ member, passName, receiptNo, amount, due, promisedDate, endDate, paymentId, method, trxId }) {
    const studio = await studioRow();
    const tz = studio.timeZone || "Asia/Dhaka";
    const text = counterText("receipt", { studio: studio.name ?? "", member: member.fullName, pass: passName, receiptNo, amount, due, method, trxId,
      promised: promisedDate ? dayText(promisedDate, tz) : "", endDate: endDate ? dayText(endDate, tz) : "" });
    await notify({ to: member.email ? [member.email] : [], kind: "receipt", memberId: member.itemId, refId: paymentId, text });
  }

  const passFields = ["memberId", "passTypeId", "startDate", "endDate", "visitsLeft", "price", "paid", "due", "status", "promisedDate", "frozenFrom", "frozenUntil", "frozenDays"];
  const payments = write("Payment");
  const receiptRead = read("Payment", ["receiptNo"]);

  // Receipt numbers: the next after the highest. If a payment at the same moment took the same
  // number, the later one moves to the next free number (checked after saving).
  async function takePayment(row) {
    const method = row.method ?? "cash";
    if (row.trxId) {
      // BR-22: the same TrxID can't be used twice (voided payments don't count).
      const used = (await listAll(read("Payment", ["trxId", "status"]), { studioId, trxId: row.trxId }, "Payments")).filter((p) => p.status !== "voided");
      if (used.length) return { error: "trx_used" };
    }
    let receiptNo = nextReceiptNo((await listAll(receiptRead, { studioId }, "Payments")).map((p) => p.receiptNo));
    const paymentId = savedId(await payments.create({ ...row, studioId, receiptNo, method, trxId: row.trxId ?? "", receivedByStaffId: me.itemId, receivedAt: row.receivedAt ?? new Date().toISOString(), cashDayId: "", status: "paid", voidReason: "", voidedByStaffId: "", kind: row.kind ?? "payment", note: row.note ?? "", backdated: Boolean(row.backdated), enteredAt: new Date().toISOString() }));
    if (!paymentId) return {};
    for (let attempt = 0; attempt < 3; attempt++) {
      const same = (await listAll(receiptRead, { studioId, receiptNo }, "Payments")).map((p) => p.itemId).sort();
      if (same.length <= 1 || same[0] === paymentId) break;
      receiptNo = nextReceiptNo((await listAll(receiptRead, { studioId }, "Payments")).map((p) => p.receiptNo));
      await payments.update(paymentId, { receiptNo });
    }
    return { paymentId, receiptNo };
  }

  // FR-PAY-08: sell, pay and checkin take an optional `at` for a paper record entered later.
  const when = (body) => checkBackdate({ at: body?.at, now: Date.now(), isOwner: me.role === "owner" });
  const stamp = (w) => (w.backdated ? { receivedAt: new Date(w.at).toISOString(), backdated: true } : {});

  if (input.path === "sell") {
    const body = input.body ?? {};
    const w = when(body);
    if (!w.ok) return answer(400, { error: w.error });
    const now = w.at;
    const member = items(await read("Member", ["fullName", "phone", "status", "email"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(body.memberId ?? "") } }), "Members")[0];
    if (!member || member.studioId !== studioId || member.status === "archived") return answer(404, { error: "no_member" });
    const passType = items(await read("PassType", ["name", "kind", "durationDays", "visits", "price", "admissionFee", "isIntroOffer", "isActive"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(body.passTypeId ?? "") } }), "PassTypes")[0];
    if (!passType || passType.studioId !== studioId || passType.isActive === false) return answer(404, { error: "no_pass" });
    const pay = checkMethod({ method: body.method, trxId: body.trxId });
    if (!pay.ok) return answer(400, { error: pay.error });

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

    const taken = await takePayment({ memberId: member.itemId, memberPassId, amount: Number(body.amount), method: pay.method, trxId: pay.trxId, ...stamp(w) });
    if (taken.error) {
      // The pass was saved a moment ago; without its payment it must not count.
      await write("MemberPass").update(memberPassId, { status: "voided" });
      return answer(400, { error: taken.error });
    }
    const { paymentId, receiptNo } = taken;
    if (!paymentId) return answer(500, { error: "payment_not_saved", memberPassId });

    await log("pass.sold", "MemberPass", memberPassId, null, { member: member.fullName, pass: passType.name, total: price.total, paid: Number(body.amount), due: price.due, endDate: dates.endDate });
    await log("payment.taken", "Payment", paymentId, null, { receiptNo, amount: Number(body.amount), method: pay.method, ...(pay.trxId ? { trxId: pay.trxId } : {}), ...(w.backdated ? { statedAt: new Date(w.at).toISOString() } : {}) });
    if (price.waived) await log("fee.waived", "MemberPass", memberPassId, null, { fee: passType.admissionFee, reason: waiveReason });
    await sendReceipt({ member, passName: passType.name, receiptNo, amount: Number(body.amount), due: price.due, promisedDate: price.due > 0 ? body.promisedDate : null, endDate: dates.endDate, paymentId, method: pay.method, trxId: pay.trxId });
    return { memberPassId, paymentId, receiptNo, endDate: dates.endDate, total: price.total, paid: Number(body.amount), due: price.due };
  }

  if (input.path === "pay") {
    const body = input.body ?? {};
    const pass = items(await read("MemberPass", passFields).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(body.memberPassId ?? "") } }), "MemberPasss")[0];
    if (!pass || pass.studioId !== studioId || pass.status === "archived" || pass.status === "voided") return answer(404, { error: "no_pass" });
    const w = when(body);
    if (!w.ok) return answer(400, { error: w.error });
    const pay = checkMethod({ method: body.method, trxId: body.trxId });
    if (!pay.ok) return answer(400, { error: pay.error });
    const check = checkInstalment({ due: pass.due, amount: Number(body.amount), promisedDate: body.promisedDate, now: Date.now() });
    if (!check.ok) return answer(400, { error: check.error, due: check.due });

    const taken = await takePayment({ memberId: pass.memberId, memberPassId: pass.itemId, amount: Number(body.amount), method: pay.method, trxId: pay.trxId, ...stamp(w) });
    if (taken.error) return answer(400, { error: taken.error });
    const { paymentId, receiptNo } = taken;
    if (!paymentId) return answer(500, { error: "payment_not_saved" });
    const after = { paid: pass.paid + Number(body.amount), due: check.left, promisedDate: check.left > 0 ? new Date(body.promisedDate).toISOString() : null };
    await write("MemberPass").update(pass.itemId, after);
    await log("payment.taken", "Payment", paymentId, null, { receiptNo, amount: Number(body.amount), method: pay.method, ...(pay.trxId ? { trxId: pay.trxId } : {}), memberPassId: pass.itemId, ...(w.backdated ? { statedAt: new Date(w.at).toISOString() } : {}) });
    await log("due.changed", "MemberPass", pass.itemId, { paid: pass.paid, due: pass.due, promisedDate: pass.promisedDate ?? null }, after);
    const member = items(await read("Member", ["fullName", "email"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: pass.memberId } }), "Members")[0];
    const passType = items(await read("PassType", ["name"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: pass.passTypeId } }), "PassTypes")[0];
    if (member) await sendReceipt({ member, passName: passType?.name ?? "pass", receiptNo, amount: Number(body.amount), due: after.due, promisedDate: after.promisedDate, endDate: pass.endDate, paymentId, method: pay.method, trxId: pay.trxId });
    return { paymentId, receiptNo, paid: after.paid, due: after.due };
  }

  if (input.path === "void") {
    // FR-PAY-05: the front desk gets 403 here, not just a hidden button.
    if (me.role !== "owner") return answer(403, { error: "owner_only" });
    const body = input.body ?? {};
    if (!voidReasonOk(body.reason)) return answer(400, { error: "reason_needed" });
    const payment = items(await read("Payment", ["memberPassId", "memberId", "amount", "receiptNo", "status", "cashDayId", "kind"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(body.paymentId ?? "") } }), "Payments")[0];
    if (!payment || payment.studioId !== studioId) return answer(404, { error: "no_payment" });
    if (payment.status === "voided") return answer(400, { error: "already_voided" });
    // FR-PAY-04: once the day's cash is closed, its payments are locked.
    if (payment.cashDayId) return answer(400, { error: "day_closed" });
    if (payment.kind === "refund" || payment.amount < 0) return answer(400, { error: "refund_no_void" });

    const reason = String(body.reason).trim();
    await payments.update(payment.itemId, { status: "voided", voidReason: reason, voidedByStaffId: me.itemId, voidedAt: new Date().toISOString() });
    const pass = payment.memberPassId && ["payment", "upgrade"].includes(payment.kind || "payment") ? items(await read("MemberPass", passFields).list({ pageNo: 1, pageSize: 1, filter: { ItemId: payment.memberPassId } }), "MemberPasss")[0] : undefined;
    if (pass) {
      const after = passAfterVoid(pass, payment.amount);
      await write("MemberPass").update(pass.itemId, after);
      await log("due.changed", "MemberPass", pass.itemId, { paid: pass.paid, due: pass.due }, after);
    }
    await log("payment.voided", "Payment", payment.itemId, { status: payment.status, amount: payment.amount, receiptNo: payment.receiptNo }, { status: "voided", reason });
    const voidedFor = items(await read("Member", ["fullName"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: payment.memberId ?? "" } }), "Members")[0];
    await notify({ to: await ownerEmails(), kind: "void-alert", memberId: payment.memberId, refId: payment.itemId,
      text: counterText("void-alert", { studio: (await studioRow()).name ?? "", staff: me.fullName ?? "Staff", receiptNo: payment.receiptNo, amount: payment.amount, member: voidedFor?.fullName ?? "", reason }) });
    return { paymentId: payment.itemId, status: "voided" };
  }

  if (input.path === "upgrade") {
    const body = input.body ?? {};
    const now = Date.now();
    const pass = items(await read("MemberPass", passFields).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(body.memberPassId ?? "") } }), "MemberPasss")[0];
    if (!pass || pass.studioId !== studioId || pass.status === "archived" || pass.status === "voided") return answer(404, { error: "no_pass" });
    const typeFields = ["name", "kind", "price", "durationDays", "isActive", "isIntroOffer"];
    const getType = async (id) => items(await read("PassType", typeFields).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(id ?? "") } }), "PassTypes")[0];
    const oldType = await getType(pass.passTypeId);
    const newType = await getType(body.newPassTypeId);
    if (newType && newType.studioId !== studioId) return answer(404, { error: "no_pass" });
    const price = priceUpgrade({ pass, oldType, newType, now });
    if (!price.ok) return answer(400, { error: price.error });
    // Paid now: 0 .. the difference; anything left needs a promised date (FR-GROW-01).
    const amount = Number(body.amount ?? price.charge);
    if (!Number.isInteger(amount) || amount < 0 || amount > price.charge) return answer(400, { error: "bad_amount", charge: price.charge });
    const left = price.charge - amount;
    if (left > 0) {
      const promised = Date.parse(body.promisedDate ?? "");
      if (!Number.isFinite(promised) || promised < now - DAY) return answer(400, { error: "promise_needed", charge: price.charge });
    }
    let receipt = {};
    if (amount > 0) {
      receipt = await takePayment({ memberId: pass.memberId, memberPassId: pass.itemId, amount, kind: "upgrade", note: `Upgrade to ${newType.name}` });
      if (!receipt.paymentId) return answer(500, { error: "payment_not_saved" });
      await log("payment.taken", "Payment", receipt.paymentId, null, { receiptNo: receipt.receiptNo, amount, method: "cash", kind: "upgrade" });
    }
    const after = {
      passTypeId: newType.itemId, price: pass.price + price.charge, paid: pass.paid + amount, due: pass.due + left,
      promisedDate: left > 0 ? new Date(body.promisedDate).toISOString() : (pass.due > 0 ? pass.promisedDate ?? null : null)
    };
    await write("MemberPass").update(pass.itemId, after);
    await log("pass.upgraded", "MemberPass", pass.itemId, { pass: oldType?.name ?? "", price: pass.price }, { pass: newType.name, daysLeft: price.daysLeft, charge: price.charge, paid: amount, due: left });
    return { ...after, charge: price.charge, daysLeft: price.daysLeft, receiptNo: receipt.receiptNo ?? "", passName: newType.name };
  }

  if (input.path === "freeze") {
    const body = input.body ?? {};
    const pass = items(await read("MemberPass", passFields).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(body.memberPassId ?? "") } }), "MemberPasss")[0];
    if (!pass || pass.studioId !== studioId || pass.status === "archived" || pass.status === "voided") return answer(404, { error: "no_pass" });
    const passType = items(await read("PassType", ["name", "allowFreeze", "maxFreezeDays", "freezeFee"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: pass.passTypeId } }), "PassTypes")[0];
    const plan = planFreeze({ pass, passType, days: Number(body.days), now: Date.now() });
    if (!plan.ok) return answer(400, { error: plan.error, left: plan.left });
    let receiptNo = "";
    if (plan.fee > 0) {
      const taken = await takePayment({ memberId: pass.memberId, memberPassId: pass.itemId, amount: plan.fee, kind: "freeze-fee", note: `Freeze ${Number(body.days)} days` });
      if (!taken.paymentId) return answer(500, { error: "payment_not_saved" });
      receiptNo = taken.receiptNo;
      await log("payment.taken", "Payment", taken.paymentId, null, { receiptNo, amount: plan.fee, method: "cash", kind: "freeze-fee" });
    }
    await write("MemberPass").update(pass.itemId, plan.after);
    await log("pass.frozen", "MemberPass", pass.itemId, { endDate: pass.endDate, frozenDays: pass.frozenDays ?? 0 }, { days: Number(body.days), until: plan.after.frozenUntil, endDate: plan.after.endDate, fee: plan.fee, pass: passType?.name ?? "" });
    return { ...plan.after, fee: plan.fee, receiptNo };
  }

  if (input.path === "refund") {
    // FR-PAY-05: owner only; the front desk gets 403 here, not just a hidden button.
    if (me.role !== "owner") return answer(403, { error: "owner_only" });
    const body = input.body ?? {};
    const pass = items(await read("MemberPass", passFields).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(body.memberPassId ?? "") } }), "MemberPasss")[0];
    if (!pass || pass.studioId !== studioId || pass.status === "archived" || pass.status === "voided") return answer(404, { error: "no_pass" });
    const amount = Number(body.amount);
    const reason = String(body.reason ?? "").trim();
    const plan = planRefund({ pass, amount, reason, endPass: Boolean(body.endPass), now: Date.now() });
    if (!plan.ok) return answer(400, { error: plan.error, max: plan.max });
    const { paymentId, receiptNo } = await takePayment({ memberId: pass.memberId, memberPassId: pass.itemId, amount: -amount, kind: "refund", note: reason });
    if (!paymentId) return answer(500, { error: "payment_not_saved" });
    await write("MemberPass").update(pass.itemId, plan.after);
    await log("payment.refunded", "Payment", paymentId, { paid: pass.paid }, { receiptNo, amount, reason, endPass: Boolean(body.endPass) });
    if (body.endPass) await log("pass.cancelled", "MemberPass", pass.itemId, { status: pass.status, endDate: pass.endDate, due: pass.due }, { status: "cancelled", endDate: plan.after.endDate, reason });
    return { paymentId, receiptNo, paid: plan.after.paid, status: plan.after.status ?? pass.status };
  }

  if (input.path === "exported") {
    // FR-REP-02: the owner's data export is logged (the file itself is built in the browser).
    if (me.role !== "owner") return answer(403, { error: "owner_only" });
    const what = ["members", "passes", "payments", "visits"].filter((w) => (input.body?.what ?? []).includes(w));
    if (what.length === 0) return answer(400, { error: "nothing_exported" });
    const rows = Number(input.body?.rows ?? 0);
    await log("data.exported", "Export", "", null, { what, rows: Number.isFinite(rows) ? rows : 0 });
    return { logged: true };
  }

  if (input.path === "closeday") {
    const body = input.body ?? {};
    const all = await listAll(read("Payment", ["amount", "receivedByStaffId", "status", "cashDayId", "method"]), { studioId, receivedByStaffId: me.itemId }, "Payments");
    const close = cashClose({ payments: all, staffId: me.itemId, counted: Number(body.counted), note: body.note });
    if (!close.ok) return answer(400, { error: close.error, expected: close.expected, difference: close.difference });
    if (close.open.length === 0 && Number(body.counted) === 0) return answer(400, { error: "nothing_to_close" });
    const nowIso = new Date().toISOString();
    const note = String(body.note ?? "").trim();
    const cashDayId = savedId(await write("CashDay").create({
      studioId, locationId: "", staffId: me.itemId, date: nowIso, expected: close.expected, counted: Number(body.counted),
      difference: close.difference, note, closedAt: nowIso
    }));
    if (!cashDayId) return answer(500, { error: "close_not_saved" });
    for (const p of close.open) await payments.update(p.itemId, { cashDayId });
    await log("cash.closed", "CashDay", cashDayId, null, { expected: close.expected, counted: Number(body.counted), difference: close.difference, note, payments: close.open.length });
    if (close.difference !== 0) {
      await notify({ to: await ownerEmails(), kind: "cash-alert", memberId: "", refId: cashDayId,
        text: counterText("cash-alert", { studio: (await studioRow()).name ?? "", staff: me.fullName ?? "Staff", difference: close.difference, expected: close.expected, counted: Number(body.counted), note }) });
    }
    return { cashDayId, expected: close.expected, counted: Number(body.counted), difference: close.difference, payments: close.open.length };
  }

  if (input.path === "checkin") {
    const w = when(input.body ?? {});
    if (!w.ok) return answer(400, { error: w.error });
    const now = w.at;
    const nowIso = new Date(now).toISOString();
    const member = items(await read("Member", ["fullName", "status", "homeLocationId"]).list({ pageNo: 1, pageSize: 1, filter: { ItemId: String(input.body?.memberId ?? "") } }), "Members")[0];
    if (!member || member.studioId !== studioId || member.status === "archived") return answer(404, { error: "no_member" });
    const studio = items(await read("Studio", ["timeZone", "graceDays", "opensAt", "closesAt"]).list({ pageNo: 1, pageSize: 1, filter: { studioId } }), "Studios")[0] ?? {};
    const timeZone = studio.timeZone || "Asia/Dhaka";
    const today = localDay(nowIso, timeZone);

    // FR-SET-06: closed on a holiday.
    const holiday = (await listAll(read("Holiday", ["date", "reason", "isArchived"]), { studioId, date: today }, "Holidays")).find((h) => !h.isArchived);
    if (holiday) return answer(400, { error: "holiday", reason: holiday.reason });

    const types = new Map((await listAll(read("PassType", ["name", "kind", "price"]), { studioId }, "PassTypes")).map((t) => [t.itemId, t]));
    const passes = (await listAll(read("MemberPass", passFields), { studioId, memberId: member.itemId }, "MemberPasss"))
      .map((p) => ({ ...p, kind: types.get(p.passTypeId)?.kind ?? "time" }));
    const visitsToday = (await listAll(read("CheckIn", ["memberId", "at", "result"]), { studioId, memberId: member.itemId }, "CheckIns"))
      .filter((c) => c.result !== "blocked" && localDay(c.at, timeZone) === today);
    const decision = decideCheckIn({ passes, visitsToday, graceDays: Number(studio.graceDays ?? 0), now });
    const due = livePasses(passes).reduce((sum, p) => sum + (p.due > 0 ? p.due : 0), 0);
    const promisedDate = livePasses(passes).filter((p) => p.due > 0 && p.promisedDate).map((p) => p.promisedDate).sort()[0] ?? null;
    if (decision.result === "already") return { result: "already", at: decision.at, due, promisedDate };

    // Blocked visits are kept too, so the owner can see who was turned away.
    const pass = decision.pass;
    const checkInId = savedId(await write("CheckIn").create({
      studioId, memberId: member.itemId, memberPassId: pass?.itemId ?? "", locationId: member.homeLocationId ?? "",
      at: nowIso, byStaffId: me.itemId, result: decision.result, backdated: w.backdated, enteredAt: new Date().toISOString()
    }));
    if (!checkInId) return answer(500, { error: "checkin_not_saved" });
    let visitsLeft = pass?.visitsLeft ?? 0;
    if (decision.result !== "blocked" && pass?.kind === "visits") {
      visitsLeft = Math.max(0, pass.visitsLeft - 1);
      await write("MemberPass").update(pass.itemId, { visitsLeft });
    }
    const type = pass ? types.get(pass.passTypeId) : undefined;
    return {
      result: decision.result, reason: decision.reason, checkInId, at: nowIso,
      passName: type?.name ?? "", kind: pass?.kind ?? "", endDate: pass?.endDate ?? null, visitsLeft,
      daysOver: decision.daysOver ?? 0, graceLeft: decision.graceLeft ?? 0, renewPrice: type?.price ?? 0,
      due, promisedDate, outsideHours: outsideHours(localTime(nowIso, timeZone), studio.opensAt, studio.closesAt),
      opensAt: studio.opensAt ?? "", closesAt: studio.closesAt ?? "", frozenUntil: decision.frozenUntil ?? null
    };
  }

  return answer(404, { error: "unknown_path" });
}
