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

// The QR chapter: writes a member's QR card as the fake camera's video (one Y4M frame, which
// Chrome loops). The QR modules come from qrcode and are drawn as black and white pixels.
export async function writeCameraQr(text, file) {
  const { default: QRCode } = await import("../../node_modules/qrcode/lib/index.js");
  const { writeFileSync, readFileSync, existsSync } = await import("node:fs");
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const W = 640, H = 480;
  const scale = Math.floor((H - 80) / (n + 8));
  const side = scale * (n + 8);
  const left = Math.floor((W - side) / 2), top = Math.floor((H - side) / 2);
  const y = Buffer.alloc(W * H, 235); // white
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!qr.modules.get(r, c)) continue;
    for (let dy = 0; dy < scale; dy++) {
      const row = top + (r + 4) * scale + dy;
      y.fill(16, row * W + left + (c + 4) * scale, row * W + left + (c + 5) * scale); // black
    }
  }
  const chroma = Buffer.alloc((W / 2) * (H / 2), 128);
  const video = Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\nFRAME\n`), y, chroma, chroma]);
  // Rewriting the file under a running Chrome can break its fake camera; leave it if unchanged.
  if (existsSync(file) && readFileSync(file).equals(video)) return;
  writeFileSync(file, video);
}

export async function prepareQr(file) {
  const blocks = await ownerClient();
  const members = (await blocks.data.collection("Member", { fields: ["studioId", "fullName", "status"] }).list({ pageNo: 1, pageSize: 200, filter: { studioId: STUDIO } })).data.getMembers.items;
  const karim = members.find((m) => m.fullName.startsWith("Karim") && m.status !== "archived");
  if (!karim) return undefined;
  await writeCameraQr(`PULSE-M:${karim.ItemId}`, file);
  return karim.fullName;
}

// Milestone 2.1 (booking): a "Yoga Flow" class type, two 2-seat classes in Studio A (tomorrow
// 18:00 Dhaka, for a free cancel; and 5 hours from now, for a late cancel), and a fresh
// 12-visit pack for Nusrat, Mim and Lamia. Earlier demo classes are cancelled and earlier demo
// passes archived, so each run starts the same.
export async function prepareBooking() {
  const blocks = await ownerClient();
  const col = (name, fields) => blocks.data.collection(name, { fields: ["studioId", ...fields] });
  const list = async (name, fields, plural) => (await col(name, fields).list({ pageNo: 1, pageSize: 300, filter: { studioId: STUDIO } })).data[`get${plural}`].items;
  const savedId = (r) => /"itemId":"([^"]+)"/.exec(JSON.stringify(r ?? {}))?.[1];

  let yoga = (await list("ClassType", ["name", "isArchived"], "ClassTypes")).find((c) => c.name === "Yoga Flow" && !c.isArchived);
  const yogaId = yoga?.ItemId ?? savedId(await col("ClassType", []).create({ studioId: STUDIO, name: "Yoga Flow", description: "Demo class", durationMinutes: 60, defaultCapacity: 2, color: "#0e7490", isArchived: false }));
  const room = (await list("Room", ["name", "isArchived"], "Rooms")).find((r) => r.name === "Studio A" && !r.isArchived);
  const teacher = (await list("StaffMember", ["fullName", "role", "canTeach", "status", "isArchived"], "StaffMembers")).find((s) => s.fullName.startsWith("Tania") && s.status === "active" && !s.isArchived);
  if (!yogaId || !room || !teacher) throw new Error("demo studio is missing Studio A or Tania");

  const sessions = col("ClassSession", []);
  for (const old of (await list("ClassSession", ["ruleId", "status"], "ClassSessions")).filter((s) => s.ruleId === "demo-booking" && s.status !== "Cancelled")) await sessions.update(old.ItemId, { status: "Cancelled" });
  const todayDhaka = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const tomorrow = Date.parse(`${todayDhaka}T18:00:00+06:00`) + DAY;
  const soon = Math.ceil((Date.now() + 5 * 3_600_000) / 900_000) * 900_000; // 5 hours from now, on a quarter hour
  const made = [];
  for (const start of [tomorrow, soon]) {
    const id = savedId(await sessions.create({ studioId: STUDIO, ruleId: "demo-booking", classTypeId: yogaId, roomId: room.ItemId, instructorId: teacher.ItemId,
      startAt: new Date(start).toISOString(), endAt: new Date(start + 3_600_000).toISOString(), capacity: 2, status: "Scheduled" }));
    made.push({ id, startAt: new Date(start).toISOString() });
  }

  const pack = (await list("PassType", ["name", "kind", "coversClasses", "isActive", "price", "durationDays", "visits"], "PassTypes")).find((p) => p.kind === "visits" && p.coversClasses && p.isActive !== false);
  const passes = col("MemberPass", []);
  for (const old of (await list("MemberPass", ["status", "soldByStaffId"], "MemberPasss")).filter((p) => p.soldByStaffId === "demo-booking" && p.status !== "archived")) await passes.update(old.ItemId, { status: "archived" });
  const members = await list("Member", ["fullName", "status"], "Members");
  const people = [];
  for (const first of ["Nusrat", "Mim", "Lamia"]) {
    const m = members.find((x) => x.fullName.startsWith(first) && x.status !== "archived");
    if (!m || !pack) continue;
    await passes.create({ studioId: STUDIO, memberId: m.ItemId, passTypeId: pack.ItemId, soldByStaffId: "demo-booking",
      startDate: new Date(Date.now() - DAY).toISOString(), endDate: new Date(Date.now() + pack.durationDays * DAY).toISOString(),
      visitsLeft: pack.visits, price: pack.price, paid: pack.price, due: 0, status: "active", promisedDate: null, frozenFrom: null, frozenUntil: null, frozenDays: 0 });
    people.push({ id: m.ItemId, name: m.fullName });
  }
  return { sessions: made, people, passName: pack?.name ?? "" };
}

// Flow Fitness is a gym; the booking chapter shows it as a class studio (FR-SET-01: the type can
// change without losing data) and puts it back afterwards.
export async function setStudioType(type) {
  const blocks = await ownerClient();
  const col = blocks.data.collection("Studio", { fields: ["studioId", "businessType"] });
  const studio = (await col.list({ pageNo: 1, pageSize: 1, filter: { studioId: STUDIO } })).data.getStudios.items[0];
  if (studio && studio.businessType !== type) await col.update(studio.ItemId, { businessType: type });
  // Blocks can answer reads with the old value for a moment; wait until it reports the new type.
  for (let i = 0; i < 20; i++) {
    const now = (await col.list({ pageNo: 1, pageSize: 1, filter: { studioId: STUDIO } })).data.getStudios.items[0];
    if (now?.businessType === type) break;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return studio?.businessType;
}

// Milestone 2.2 (class check-in): one more Yoga Flow class starting in 20 minutes (so the check-in
// window is open) with 3 seats, and Nusrat and Mim booked into it through the booking function.
export async function prepareAttendance() {
  const prep = await prepareBooking();
  const blocks = await ownerClient();
  const env = readEnv("../../.env");
  const col = (name, fields) => blocks.data.collection(name, { fields: ["studioId", ...fields] });
  const one = async (name, fields, plural, filter) => (await col(name, fields).list({ pageNo: 1, pageSize: 1, filter: { studioId: STUDIO, ...filter } })).data[`get${plural}`].items[0];
  const savedId = (r) => /"itemId":"([^"]+)"/.exec(JSON.stringify(r ?? {}))?.[1];
  const tomorrow = await one("ClassSession", ["classTypeId", "roomId", "instructorId"], "ClassSessions", { ItemId: prep.sessions[0].id });
  const start = Math.ceil((Date.now() + 20 * 60_000) / 300_000) * 300_000;
  const nowId = savedId(await col("ClassSession", []).create({ studioId: STUDIO, ruleId: "demo-booking", classTypeId: tomorrow.classTypeId, roomId: tomorrow.roomId, instructorId: tomorrow.instructorId,
    startAt: new Date(start).toISOString(), endAt: new Date(start + 3_600_000).toISOString(), capacity: 3, status: "Scheduled" }));
  const book = (memberId) => blocks.logic.functions.call(env.VITE_BOOKING_FUNCTION_ID, { method: "POST", path: "book", body: { sessionId: nowId, memberId } });
  const [nusrat, mim, lamia] = prep.people;
  await book(nusrat.id);
  await book(mim.id);
  return { ...prep, nowSession: { id: nowId, startAt: new Date(start).toISOString() }, nusrat, mim, lamia };
}

// M2.3 (the member's own page): the test member login (test-member.pulse@example.com) belongs to
// Nusrat Jahan. Fresh booking data first; then Mim and Lamia take both seats of the 5-hour class,
// so Nusrat sees a full class and can join its waitlist.
export const MEMBER = "test-member.pulse@example.com";
export async function prepareMemberPortal() {
  const prep = await prepareBooking();
  const env = readEnv("../../.env");
  const password = readEnv("../../.env.demo").DEMO_PASSWORD;
  const make = (token) => createBlocksClient({
    accessToken: () => token, apiUrl: env.VITE_BLOCKS_API_URL, appDomain: env.VITE_BLOCKS_APP_DOMAIN, xBlocksKey: env.VITE_BLOCKS_X_BLOCKS_KEY,
    oidc: { clientId: env.VITE_BLOCKS_OIDC_CLIENT_ID, url: env.VITE_BLOCKS_OIDC_URL, scope: "openid profile", redirectUri: `${env.VITE_BLOCKS_APP_DOMAIN}/login/callback` }
  });
  const memberLogin = await make().auth.login({ username: MEMBER, password, grant_type: "password" });
  const token = memberLogin.access_token ?? memberLogin.accessToken;
  // The token's `sub` is "blocks|<id>"; the plain id (what IAM and the functions use) is `user_id`.
  const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
  const userId = claims.user_id ?? String(claims.sub ?? "").replace(/^blocks\|/, "");
  const owner = await ownerClient();
  const [nusrat, mim, lamia] = prep.people;
  await owner.data.collection("Member", { fields: ["studioId", "userId"] }).update(nusrat.id, { userId });
  const book = (memberId) => owner.logic.functions.call(env.VITE_BOOKING_FUNCTION_ID, { method: "POST", path: "book", body: { sessionId: prep.sessions[1].id, memberId } });
  await book(mim.id);
  await book(lamia.id);
  return { ...prep, userId, nusrat };
}

// M2.4 (Road to 5): Rumana joined 9 days ago and hasn't come since, so she is drifting away and
// is owed one nudge email (to a yopmail test inbox). Her pass runs for a month.
export async function prepareRoad() {
  const blocks = await ownerClient();
  const col = (name, fields) => blocks.data.collection(name, { fields: ["studioId", ...fields] });
  const members = (await col("Member", ["fullName", "status"]).list({ pageNo: 1, pageSize: 300, filter: { studioId: STUDIO } })).data.getMembers.items;
  const rumana = members.find((m) => m.fullName.startsWith("Rumana") && m.status !== "archived");
  if (!rumana) return undefined;
  // joinedOn is a date-time field: a bare "YYYY-MM-DD" is ignored by the gateway.
  const joined = new Date(Date.now() - 9 * DAY).toISOString();
  const r = await col("Member", []).update(rumana.ItemId, { joinedOn: joined, email: DEMO_INBOX("Rumana") });
  const errors = r?.data?.updateMember?.errors ?? r?.errors;
  if (errors?.length) throw new Error(`Rumana update failed: ${JSON.stringify(errors)}`);
  return { id: rumana.ItemId, name: rumana.fullName, joined };
}

// M2.2 (automatic no-show): a Yoga Flow class that ended 2 hours ago. Nusrat booked and never
// came; Mim booked and was checked in. Built from the 20-minutes-away class (booked through the
// booking function, Mim checked in while check-in is open), then moved 3 hours back.
export async function prepareNoShow() {
  const prep = await prepareAttendance();
  const blocks = await ownerClient();
  const env = readEnv("../../.env");
  const id = prep.nowSession.id;
  const bookings = await bookingsOf(id, blocks);
  const mimBooking = bookings.find((b) => b.memberId === prep.mim.id);
  if (!mimBooking) throw new Error("Mim's demo booking is missing");
  await blocks.logic.functions.call(env.VITE_BOOKING_FUNCTION_ID, { method: "POST", path: "attend", body: { bookingId: mimBooking.ItemId } });
  const start = Date.now() - 3 * 3_600_000;
  await blocks.data.collection("ClassSession", { fields: ["studioId"] }).update(id, { startAt: new Date(start).toISOString(), endAt: new Date(start + 3_600_000).toISOString() });
  return { sessionId: id, nusrat: prep.nusrat, mim: prep.mim };
}

/** Bookings of one class, as the owner reads them. */
export async function bookingsOf(sessionId, blocks) {
  const owner = blocks ?? (await ownerClient());
  return (await owner.data.collection("Booking", { fields: ["studioId", "sessionId", "memberId", "status"] })
    .list({ pageNo: 1, pageSize: 50, filter: { studioId: STUDIO, sessionId } })).data.getBookings.items;
}

// FR-COM-04: the studio's own page. Gives Flow Fitness a brand colour and a logo (uploaded as a
// Public file, as Studio setup does, so the page can show it without login), and this week's
// demo classes. Returns what the page should show.
export async function prepareStudioPage() {
  const blocks = await ownerClient();
  const col = blocks.data.collection("Studio", { fields: ["studioId", "name", "primaryColor", "logoFileId", "logoUrl"] });
  const studio = (await col.list({ pageNo: 1, pageSize: 1, filter: { studioId: STUDIO } })).data.getStudios.items[0];
  if (!studio) throw new Error("demo studio not found");
  let logoUrl = studio.logoUrl;
  if (!logoUrl) {
    const png = readFileSync(new URL("../../public/icons/icon-192.png", import.meta.url));
    const p = await blocks.data.files.presignedUploadUrl({ name: "flow-fitness-logo.png", configurationName: "Default", accessModifier: "Public", tags: `studio-logo,${STUDIO}` });
    if (!p?.isSuccess) throw new Error("logo upload refused");
    await blocks.data.files.uploadToUrl({ url: p.uploadUrl, body: new Blob([png]), contentType: "image/png", headers: p.requiredHeaders });
    logoUrl = String((await blocks.data.files.get(p.fileId, { configurationName: "Default" }))?.url ?? "").split("?")[0];
    const r = await col.update(studio.ItemId, { logoFileId: p.fileId, logoUrl });
    if (JSON.stringify(r ?? {}).includes('"errors":[{')) throw new Error(`logo not saved: ${JSON.stringify(r).slice(0, 200)}`);
  }
  if (studio.primaryColor !== "#7c3aed") await col.update(studio.ItemId, { primaryColor: "#7c3aed" });
  const booking = await prepareBooking();
  const passes = (await blocks.data.collection("PassType", { fields: ["studioId", "name", "isActive"] }).list({ pageNo: 1, pageSize: 100, filter: { studioId: STUDIO } })).data.getPassTypes.items;
  return { name: studio.name, logoUrl, pass: passes.find((p) => p.isActive !== false)?.name ?? "", sessions: booking.sessions };
}

// FR-ACC-05 chapter: the desk already created this member (phone + email, no login yet). Signing up
// on the studio link with the same phone and email links the new login to her. Fresh each run.
export async function prepareJoin(stamp) {
  const blocks = await ownerClient();
  const col = blocks.data.collection("Member", { fields: ["studioId", "memberNo"] });
  const all = (await col.list({ pageNo: 1, pageSize: 1000, filter: { studioId: STUDIO } })).data.getMembers.items;
  const highest = all.reduce((max, m) => Math.max(max, Number(/^M-(\d+)$/.exec(m.memberNo ?? "")?.[1] ?? 0)), 0);
  const phone = `+88017${stamp.slice(-8).padStart(8, "0")}`;
  const member = { studioId: STUDIO, memberNo: `M-${String(highest + 1).padStart(4, "0")}`, fullName: "Sadia Islam", phone, phoneLast4: phone.slice(-4),
    email: `pulse-join-${stamp}@yopmail.com`, joinedOn: new Date().toISOString(), status: "active", userId: "" };
  const r = await col.create(member);
  if (!/"itemId":"[^"]+"/.test(JSON.stringify(r ?? {}))) throw new Error(`desk member not created: ${JSON.stringify(r).slice(0, 200)}`);
  return { ...member, localPhone: `0${phone.slice(4)}` };
}

// M2 exit check (last-spot test, on a small scale: 10 people): a Yoga Flow class tomorrow at 07:00
// with 2 seats, Nusrat already in one, so exactly 1 seat is free. Ten demo members, each with a
// fresh visits pass, are made once and reused. `race()` sends all ten bookings at the same moment.
const RACERS = ["Arif Hasan", "Bushra Akter", "Chandan Roy", "Dilruba Khan", "Emon Ahmed", "Farzana Haque", "Galib Chowdhury", "Hasina Begum", "Imran Kabir", "Jannat Ara"];
export async function prepareLastSeat() {
  const prep = await prepareBooking();
  const blocks = await ownerClient();
  const env = readEnv("../../.env");
  const col = (name, fields) => blocks.data.collection(name, { fields: ["studioId", ...fields] });
  const list = async (name, fields, plural, filter = {}) => (await col(name, fields).list({ pageNo: 1, pageSize: 1000, filter: { studioId: STUDIO, ...filter } })).data[`get${plural}`].items;
  const savedId = (r) => /"itemId":"([^"]+)"/.exec(JSON.stringify(r ?? {}))?.[1];
  const call = (path, body) => blocks.logic.functions.call(env.VITE_BOOKING_FUNCTION_ID, { method: "POST", path, body });

  // The class: same type, room and instructor as tomorrow's demo class; older test classes are cancelled.
  const base = (await list("ClassSession", ["classTypeId", "roomId", "instructorId"], "ClassSessions", { ItemId: prep.sessions[0].id }))[0];
  for (const old of (await list("ClassSession", ["ruleId", "status"], "ClassSessions")).filter((s) => s.ruleId === "demo-lastseat" && s.status !== "Cancelled")) await col("ClassSession", []).update(old.ItemId, { status: "Cancelled" });
  const todayDhaka = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const start = Date.parse(`${todayDhaka}T07:00:00+06:00`) + DAY;
  const sessionId = savedId(await col("ClassSession", []).create({ studioId: STUDIO, ruleId: "demo-lastseat", classTypeId: base.classTypeId, roomId: base.roomId, instructorId: base.instructorId,
    startAt: new Date(start).toISOString(), endAt: new Date(start + 3_600_000).toISOString(), capacity: 2, status: "Scheduled" }));
  const nusrat = prep.people.find((p) => p.name.startsWith("Nusrat"));
  const first = await call("book", { sessionId, memberId: nusrat.id });
  if (first?.result !== "booked") throw new Error(`Nusrat was not booked: ${JSON.stringify(first)}`);

  // The ten people, each with a fresh 1-month visits pass (older test passes are archived).
  const members = await list("Member", ["fullName", "status", "memberNo"], "Members");
  const pack = (await list("PassType", ["kind", "coversClasses", "isActive", "price", "durationDays", "visits"], "PassTypes")).find((p) => p.kind === "visits" && p.coversClasses && p.isActive !== false);
  const passes = col("MemberPass", []);
  for (const old of (await list("MemberPass", ["status", "soldByStaffId"], "MemberPasss")).filter((p) => p.soldByStaffId === "demo-lastseat" && p.status !== "archived")) await passes.update(old.ItemId, { status: "archived" });
  let highest = members.reduce((max, m) => Math.max(max, Number(/^M-(\d+)$/.exec(m.memberNo ?? "")?.[1] ?? 0)), 0);
  const people = [];
  for (const [i, name] of RACERS.entries()) {
    let id = members.find((m) => m.fullName === name && m.status !== "archived")?.ItemId;
    if (!id) {
      const phone = `+8801900000${String(i + 1).padStart(3, "0")}`;
      id = savedId(await col("Member", []).create({ studioId: STUDIO, memberNo: `M-${String(++highest).padStart(4, "0")}`, fullName: name, phone, phoneLast4: phone.slice(-4), email: "",
        joinedOn: new Date().toISOString(), status: "active", userId: "", notes: "demo-lastseat" }));
    }
    const passId = savedId(await passes.create({ studioId: STUDIO, memberId: id, passTypeId: pack.ItemId, soldByStaffId: "demo-lastseat",
      startDate: new Date(Date.now() - DAY).toISOString(), endDate: new Date(Date.now() + pack.durationDays * DAY).toISOString(),
      visitsLeft: pack.visits, price: pack.price, paid: pack.price, due: 0, status: "active", promisedDate: null, frozenFrom: null, frozenUntil: null, frozenDays: 0 }));
    people.push({ id, name, passId });
  }

  async function race() {
    const answers = await Promise.all(people.map((p) => call("book", { sessionId, memberId: p.id }).then((r) => ({ ...p, result: r?.result ?? "?", position: r?.position ?? null }), (e) => ({ ...p, result: `error ${e?.status ?? ""} ${String(e?.message ?? "").slice(0, 80)}` }))));
    const rows = await list("Booking", ["sessionId", "memberId", "status", "creditTaken", "bookedAt", "CreatedDate"], "Bookings", { sessionId });
    const visits = new Map((await list("MemberPass", ["visitsLeft", "soldByStaffId", "status"], "MemberPasss")).filter((p) => p.soldByStaffId === "demo-lastseat" && p.status !== "archived").map((p) => [p.ItemId, p.visitsLeft]));
    return { answers, rows, visits, full: pack.visits };
  }
  return { sessionId, startAt: new Date(start).toISOString(), people, race };
}

// Phase 7 checks for the schedule (FR-SCH-02, -03, -05): tomorrow's 18:00 Yoga Flow with Tania
// (from prepareBooking) to clash with, and one cancelled class tomorrow at 10:00 to restore.
export async function prepareScheduleChecks() {
  const prep = await prepareBooking();
  const blocks = await ownerClient();
  const col = blocks.data.collection("ClassSession", { fields: ["studioId", "ruleId", "classTypeId", "roomId", "instructorId", "startAt", "endAt", "status"] });
  const savedId = (r) => /"itemId":"([^"]+)"/.exec(JSON.stringify(r ?? {}))?.[1];
  const base = (await col.list({ pageNo: 1, pageSize: 1, filter: { studioId: STUDIO, ItemId: prep.sessions[0].id } })).data.getClassSessions.items[0];
  const todayDhaka = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const tomorrow = new Date(Date.parse(`${todayDhaka}T12:00:00+06:00`) + DAY);
  const ten = Date.parse(`${tomorrow.toISOString().slice(0, 10)}T10:00:00+06:00`);
  const restoreId = savedId(await col.create({ studioId: STUDIO, ruleId: "demo-restore", classTypeId: base.classTypeId, roomId: base.roomId, instructorId: base.instructorId,
    startAt: new Date(ten).toISOString(), endAt: new Date(ten + 3_600_000).toISOString(), capacity: 2, status: "Cancelled" }));
  return { classTypeId: base.classTypeId, roomId: base.roomId, instructorId: base.instructorId, busyId: prep.sessions[0].id, restoreId,
    date: tomorrow.toISOString().slice(0, 10), weekday: tomorrow.toLocaleDateString("en-US", { weekday: "short", timeZone: "Asia/Dhaka" }) };
}
