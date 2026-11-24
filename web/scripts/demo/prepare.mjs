// Demo data the check-in chapter needs, put back the same on every run: one member whose pass
// ended 10 days ago (red at the door) and one whose pass ended yesterday (yellow, inside the
// grace days). Signs in as the test owner, who may write MemberPass; nothing else is touched.
import { readFileSync } from "node:fs";
import { createBlocksClient } from "../../node_modules/@seliseblocks/client/dist/index.js";

const STUDIO = "demo-flow-fitness";
const TAG = "demo-checkin";
const DAY = 86_400_000;

function readEnv(file) {
  return Object.fromEntries(readFileSync(new URL(file, import.meta.url), "utf8").split("\n")
    .filter((line) => line.includes("=") && !line.startsWith("#"))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()]));
}

async function ownerClient() {
  const env = readEnv("../../.env");
  const password = readEnv("../../.env.demo").DEMO_PASSWORD;
  const make = (token) => createBlocksClient({
    accessToken: () => token, apiUrl: env.VITE_BLOCKS_API_URL, appDomain: env.VITE_BLOCKS_APP_DOMAIN, xBlocksKey: env.VITE_BLOCKS_X_BLOCKS_KEY,
    oidc: { clientId: env.VITE_BLOCKS_OIDC_CLIENT_ID, url: env.VITE_BLOCKS_OIDC_URL, scope: "openid profile", redirectUri: `${env.VITE_BLOCKS_APP_DOMAIN}/login/callback` }
  });
  const login = await make().auth.login({ username: "test-owner.pulse@example.com", password, grant_type: "password" });
  return make(login.access_token);
}

export async function prepareCheckIn() {
  const blocks = await ownerClient();
  const col = (name, fields) => blocks.data.collection(name, { fields: ["studioId", ...fields] });
  const list = async (name, fields, plural) => (await col(name, fields).list({ pageNo: 1, pageSize: 200, filter: { studioId: STUDIO } })).data[`get${plural}`].items;

  const members = await list("Member", ["fullName", "status"], "Members");
  const monthly = (await list("PassType", ["name", "kind", "price", "durationDays"], "PassTypes")).find((p) => p.kind === "time");
  const passes = col("MemberPass", ["memberId", "soldByStaffId"]);
  const tagged = (await list("MemberPass", ["memberId", "soldByStaffId"], "MemberPasss")).filter((p) => p.soldByStaffId === TAG);
  const wanted = [["Tanvir", 10], ["Sumaiya", 1]];
  const ready = [];
  for (const [first, daysAgo] of wanted) {
    const member = members.find((m) => m.fullName.startsWith(first) && m.status !== "archived");
    if (!member || !monthly) continue;
    const end = Date.now() - daysAgo * DAY;
    const row = {
      startDate: new Date(end - monthly.durationDays * DAY).toISOString(), endDate: new Date(end).toISOString(),
      visitsLeft: 0, price: monthly.price, paid: monthly.price, due: 0, status: "active", promisedDate: null
    };
    const existing = tagged.find((p) => p.memberId === member.ItemId);
    if (existing) await passes.update(existing.ItemId, row);
    else await passes.create({ studioId: STUDIO, memberId: member.ItemId, passTypeId: monthly.ItemId, soldByStaffId: TAG, ...row });
    ready.push(member.fullName);
  }
  return ready;
}

// Farhana owes ৳1,000 again before the cash chapter takes ৳500 of it (a closed payment can't be
// voided, so the chapter can't undo its own instalment). Only her pass's paid/due are reset.
export async function prepareCash() {
  const blocks = await ownerClient();
  const passes = blocks.data.collection("MemberPass", { fields: ["studioId", "memberId", "price", "paid", "due", "status", "soldByStaffId"] });
  const members = (await blocks.data.collection("Member", { fields: ["studioId", "fullName"] }).list({ pageNo: 1, pageSize: 200, filter: { studioId: STUDIO } })).data.getMembers.items;
  const farhana = members.find((m) => m.fullName.startsWith("Farhana"));
  if (!farhana) return false;
  const pass = (await passes.list({ pageNo: 1, pageSize: 20, filter: { studioId: STUDIO, memberId: farhana.ItemId } })).data.getMemberPasss.items
    .find((p) => p.status === "active" && p.soldByStaffId !== TAG && p.price > 1000);
  if (!pass) return false;
  await passes.update(pass.ItemId, { paid: pass.price - 1000, due: 1000, promisedDate: new Date(Date.now() + 9 * DAY).toISOString() });
  return true;
}

// The messages chapter: test inboxes on yopmail.com (public, made-up members only), a fresh pass
// for Nusrat that ends in 3 days (the old one archived, so the expiry reminder is new each run),
// and Farhana's promised date moved to yesterday so a "money due" reminder is owed.
export const DEMO_INBOX = (first) => `pulse-${first.toLowerCase()}@yopmail.com`;
export async function prepareMessages() {
  const blocks = await ownerClient();
  const col = (name, fields) => blocks.data.collection(name, { fields: ["studioId", ...fields] });
  const list = async (name, fields, plural) => (await col(name, fields).list({ pageNo: 1, pageSize: 200, filter: { studioId: STUDIO } })).data[`get${plural}`].items;
  const members = await list("Member", ["fullName", "email", "status"], "Members");
  const find = (first) => members.find((m) => m.fullName.startsWith(first) && m.status !== "archived");
  for (const first of ["Karim", "Farhana", "Nusrat"]) {
    const m = find(first);
    if (m && m.email !== DEMO_INBOX(first)) await col("Member", []).update(m.ItemId, { email: DEMO_INBOX(first) });
  }
  const passes = col("MemberPass", []);
  const all = await list("MemberPass", ["memberId", "price", "status", "soldByStaffId"], "MemberPasss");
  const nusrat = find("Nusrat");
  const monthly = (await list("PassType", ["kind", "price", "durationDays"], "PassTypes")).find((p) => p.kind === "time");
  if (nusrat && monthly) {
    for (const old of all.filter((p) => p.soldByStaffId === "demo-notice" && p.status !== "archived")) await passes.update(old.ItemId, { status: "archived" });
    // 23:59 Dhaka time on the Dhaka calendar day three days from today (not the UTC day).
    const todayDhaka = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const end = new Date(Date.parse(`${todayDhaka}T23:59:00+06:00`) + 3 * DAY);
    await passes.create({ studioId: STUDIO, memberId: nusrat.ItemId, passTypeId: monthly.ItemId, soldByStaffId: "demo-notice",
      startDate: new Date(end.getTime() - monthly.durationDays * DAY).toISOString(), endDate: end.toISOString(),
      visitsLeft: 0, price: monthly.price, paid: monthly.price, due: 0, status: "active", promisedDate: null });
  }
  const farhana = find("Farhana");
  const owing = farhana && all.find((p) => p.memberId === farhana.ItemId && p.status === "active" && p.soldByStaffId !== TAG && p.price > 1000);
  if (owing) await passes.update(owing.ItemId, { due: 1000, paid: owing.price - 1000, promisedDate: new Date(Date.now() - DAY).toISOString() });
  return { nusrat: Boolean(nusrat), farhana: Boolean(owing) };
}

// The freeze, upgrade and refund chapter: a fresh running monthly pass for Mehedi (to freeze),
// Imran (to refund and cancel) and Sadia (to upgrade), so every run starts the same. Their earlier demo passes are
// archived, and the monthly pass type is made freezable (up to 15 days, ৳200) if it isn't.
export async function prepareFreezeRefund() {
  const blocks = await ownerClient();
  const col = (name, fields) => blocks.data.collection(name, { fields: ["studioId", ...fields] });
  const list = async (name, fields, plural) => (await col(name, fields).list({ pageNo: 1, pageSize: 200, filter: { studioId: STUDIO } })).data[`get${plural}`].items;
  const members = await list("Member", ["fullName", "status"], "Members");
  const types = await list("PassType", ["kind", "price", "durationDays", "allowFreeze", "maxFreezeDays", "freezeFee", "isActive", "isIntroOffer"], "PassTypes");
  const monthly = types.find((p) => p.kind === "time" && p.isActive !== false);
  if (!monthly) return [];
  if (!monthly.allowFreeze || (monthly.maxFreezeDays ?? 0) < 7) await col("PassType", []).update(monthly.ItemId, { allowFreeze: true, maxFreezeDays: 15, freezeFee: 200 });
  // A dearer monthly pass to upgrade to (made once).
  if (!types.some((p) => p.kind === "time" && p.isActive !== false && p.price / p.durationDays > monthly.price / monthly.durationDays && !p.isIntroOffer)) {
    await col("PassType", []).create({ studioId: STUDIO, name: "Monthly Premium", kind: "time", durationDays: 30, visits: 0, price: 2400, admissionFee: 0,
      isIntroOffer: false, coversClasses: false, allowFreeze: true, maxFreezeDays: 15, freezeFee: 200, isActive: true });
  }
  const passes = col("MemberPass", []);
  for (const old of (await list("MemberPass", ["status", "soldByStaffId"], "MemberPasss")).filter((p) => p.soldByStaffId === "demo-freeze" && p.status !== "archived")) {
    await passes.update(old.ItemId, { status: "archived" });
  }
  const ready = [];
  for (const first of ["Mehedi", "Imran", "Sadia"]) {
    const m = members.find((x) => x.fullName.startsWith(first) && x.status !== "archived");
    if (!m) continue;
    const start = Date.now() - 5 * DAY;
    await passes.create({ studioId: STUDIO, memberId: m.ItemId, passTypeId: monthly.ItemId, soldByStaffId: "demo-freeze",
      startDate: new Date(start).toISOString(), endDate: new Date(start + monthly.durationDays * DAY).toISOString(),
      visitsLeft: 0, price: monthly.price, paid: monthly.price, due: 0, status: "active", promisedDate: null, frozenFrom: null, frozenUntil: null, frozenDays: 0 });
    ready.push(m.fullName);
  }
  return ready;
}
