// Seeds a sample studio, "Flow Fitness", into a Blocks environment (dev or stg) for testing and demos.
// It signs in as an owner account and writes through the normal Data rules.
// It writes nothing if the sample studio already exists.
//
// Run from web/:
//   SEED_EMAIL=… SEED_PASSWORD=… [SEED_OWNER_ID=… SEED_DESK_ID=… SEED_INSTRUCTOR_ID=…] node scripts/seed-demo.mjs
// The *_ID values are Blocks IAM user ids that link the sample staff to real logins.
import { readFileSync } from "node:fs";
import { createBlocksClient } from "../node_modules/@seliseblocks/client/dist/index.js";

const STUDIO = "demo-flow-fitness";
const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => /^VITE_/.test(line))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()])
);
const { SEED_EMAIL, SEED_PASSWORD } = process.env;
if (!SEED_EMAIL || !SEED_PASSWORD) throw new Error("Set SEED_EMAIL and SEED_PASSWORD (an account with the owner role).");

const client = (accessToken) =>
  createBlocksClient({
    accessToken: () => accessToken,
    apiUrl: env.VITE_BLOCKS_API_URL,
    appDomain: env.VITE_BLOCKS_APP_DOMAIN,
    xBlocksKey: env.VITE_BLOCKS_X_BLOCKS_KEY,
    oidc: { clientId: env.VITE_BLOCKS_OIDC_CLIENT_ID, url: env.VITE_BLOCKS_OIDC_URL, scope: "openid profile", redirectUri: `${env.VITE_BLOCKS_APP_DOMAIN}/login/callback` }
  });

const login = await client(undefined).auth.login({ username: SEED_EMAIL, password: SEED_PASSWORD, grant_type: "password" });
if (!login.access_token) throw new Error(`Sign-in failed: ${login.error_description ?? "no token"}`);
const data = client(login.access_token).data;

async function create(schema, record) {
  const response = await data.collection(schema, { fields: ["studioId"] }).create({ studioId: STUDIO, ...record });
  const id = /"itemId":"([^"]+)"/.exec(JSON.stringify(response))?.[1];
  if (!id) throw new Error(`${schema} was not saved: ${JSON.stringify(response).slice(0, 200)}`);
  return id;
}

const existing = await data.collection("Studio", { fields: ["studioId", "name"] }).list({ pageNo: 1, pageSize: 100 });
if (JSON.stringify(existing).includes(`"studioId":"${STUDIO}"`)) {
  console.log(`Sample studio "${STUDIO}" already exists. Nothing written.`);
  process.exit(0);
}

const iso = (y, m, d) => new Date(Date.UTC(y, m - 1, d, 3, 0, 0)).toISOString(); // 09:00 Asia/Dhaka

await create("Studio", { name: "Flow Fitness", businessType: "gym", currencyCode: "BDT", timeZone: "Asia/Dhaka", phone: "+8801700000001", address: "House 12, Road 7, Dhanmondi, Dhaka", graceDays: 3, isActive: true });
const dhanmondi = await create("Location", { name: "Dhanmondi", address: "House 12, Road 7, Dhanmondi", isArchived: false });
const uttara = await create("Location", { name: "Uttara", address: "Sector 7, Uttara", isArchived: false });
await create("Room", { locationId: dhanmondi, name: "Main floor", capacity: 40, isArchived: false });
await create("Room", { locationId: dhanmondi, name: "Studio A", capacity: 15, isArchived: false });
await create("Room", { locationId: uttara, name: "Gym floor", capacity: 30, isArchived: false });

const staff = [
  ["Nadia Akter", "owner", true, process.env.SEED_OWNER_ID, "test-owner.pulse@example.com"],
  ["Sakib Hasan", "frontdesk", false, process.env.SEED_DESK_ID, "test-frontdesk.pulse@example.com"],
  ["Tania Rahman", "instructor", true, process.env.SEED_INSTRUCTOR_ID, "test-instructor.pulse@example.com"]
];
for (const [fullName, role, canTeach, userId, email] of staff) {
  await create("StaffMember", { fullName, role, canTeach, email, userId: userId ?? "", phone: "", status: "active", isArchived: false });
}

await create("PassType", { name: "Monthly Gym", kind: "time", durationDays: 30, visits: 0, price: 1500, admissionFee: 1000, isIntroOffer: false, coversClasses: false, allowFreeze: true, maxFreezeDays: 15, isActive: true });
await create("PassType", { name: "12-visit pack", kind: "visits", durationDays: 60, visits: 12, price: 2400, admissionFee: 1000, isIntroOffer: false, coversClasses: true, allowFreeze: false, maxFreezeDays: 0, isActive: true });
await create("PassType", { name: "Intro week", kind: "time", durationDays: 7, visits: 0, price: 500, admissionFee: 0, isIntroOffer: true, coversClasses: true, allowFreeze: false, maxFreezeDays: 0, isActive: true });

const members = [
  ["Rahim Uddin", "01712344567", "rahim@example.com", "male"], ["Farhana Begum", "01819904567", "farhana@example.com", "female"],
  ["Tanvir Ahmed", "01556014567", "", "male"], ["Karim Hossain", "01911003420", "karim@example.com", "male"],
  ["Sumaiya Akter", "01733120781", "sumaiya@example.com", "female"], ["Nusrat Jahan", "01822456612", "nusrat@example.com", "female"],
  ["Imran Kabir", "01611239087", "", "male"], ["Mehedi Hasan", "01755662310", "mehedi@example.com", "male"],
  ["Sadia Islam", "01977331145", "sadia@example.com", "female"], ["Arif Chowdhury", "01844129903", "", "male"],
  ["Rumana Sultana", "01722908876", "rumana@example.com", "female"], ["Shakil Ahmed", "01533786654", "", "male"],
  ["Jannatul Ferdous", "01688431209", "jannat@example.com", "female"], ["Fahim Rahman", "01799014432", "fahim@example.com", "male"],
  ["Mim Akter", "01866240098", "", "female"], ["Rakib Hossain", "01944781123", "rakib@example.com", "male"],
  ["Tasnim Haque", "01711563390", "tasnim@example.com", "female"], ["Sabbir Alam", "01577204456", "", "male"],
  ["Lamia Khan", "01899332871", "lamia@example.com", "female"], ["Nayeem Islam", "01633019264", "nayeem@example.com", "male"]
];
let n = 0;
for (const [fullName, phone, email, gender] of members) {
  n += 1;
  await create("Member", {
    memberNo: `M-${String(n).padStart(4, "0")}`,
    fullName,
    phone: `+880${phone.slice(1)}`,
    phoneLast4: phone.slice(-4),
    email,
    gender,
    photoFileId: "",
    homeLocationId: n % 4 === 0 ? uttara : dhanmondi,
    joinedOn: iso(2026, 1 + (n % 10), 1 + (n % 27)),
    notes: "",
    status: "active"
  });
}

console.log(`Seeded "${STUDIO}": 1 studio, 2 branches, 3 rooms, ${staff.length} staff, 3 pass types, ${members.length} members.`);
