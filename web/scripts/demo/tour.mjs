// The business walkthrough (npm run demo -- --tour --shots <folder>): a brand-new studio from the
// Admin's first email to the owner's reports, with one screenshot per meaningful step. Every login
// is a real account: the owner, front desk, instructor and member are new yopmail inboxes each run
// (public test inboxes, made-up people), and each sets the same demo password on Blocks' own page.
// --edge plays the edge cases on the existing demo studio with the existing test logins.
import fs from "node:fs";
// --more plays every other feature on the demo studio (Flow Fitness), which has months of members,
// passes and money, so freeze, dues, cash close and reports have something real to show.
import { MEMBER, prepareAttendance, prepareBooking, prepareCash, prepareCheckIn, prepareFreezeRefund, prepareMemberPortal, prepareMessages, prepareNoShow, prepareQr, prepareRoad, prepareScheduleChecks, setStudioType } from "./prepare.mjs";

const ADMIN = "test-admin.pulse@example.com";
const OWNER = "test-owner.pulse@example.com";
const DESK = "test-frontdesk.pulse@example.com";
const INSTRUCTOR = "test-instructor.pulse@example.com";

const stamp = new Date().toISOString().slice(5, 16).replace(/[-T:]/g, "");
const P = {
  studio: `Sunrise Yoga ${stamp.slice(-4)}`,
  owner: { name: "Farhana Rahman", email: `sunrise-owner-${stamp}@yopmail.com` },
  desk: { name: "Rakib Hasan", email: `sunrise-desk-${stamp}@yopmail.com` },
  coach: { name: "Mitu Akter", email: `sunrise-coach-${stamp}@yopmail.com` },
  member: { name: "Nabila Akter", email: `sunrise-nabila-${stamp}@yopmail.com`, phone: `017${stamp.slice(-8)}` }
};
const state = { studioId: "" };
// TOUR_REUSE=<manifest.json>: continue a stopped tour with the same people and studio (no new accounts).
if (process.env.TOUR_REUSE) {
  const { readFileSync } = await import("node:fs");
  const facts = JSON.parse(readFileSync(process.env.TOUR_REUSE, "utf8")).facts ?? {};
  if (facts.people) Object.assign(P, facts.people);
  state.studioId = facts.studioId ?? "";
}

// ---- small helpers ----
const setValue = (t, label, value) => t.ev(`(() => { const el = ${t.field(label)}.querySelector('input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
const fill = (t, label, value) => t.type(`${t.field(label)}.querySelector('input')`, value);
const submitBtn = `document.querySelector('button[type=submit]')`;

async function login(t, email, id) {
  await t.go("/login", `!!document.querySelector("input[type=email]")`); await t.sleep(600);
  await t.type(`document.querySelector('input[type=email]')`, email);
  await t.type(`document.querySelector('#login-password')`, t.PASSWORD, true);
  await t.shot(id, submitBtn);
  for (let attempt = 1; attempt <= 3; attempt++) {
    await t.press(submitBtn);
    if (await t.waitFor(`location.pathname !== "/login"`, 75000)) { await t.sleep(2500); return; }
    const said = await t.ev(`document.querySelector('.alert')?.innerText ?? ''`);
    if (attempt === 3) throw new Error(`sign-in failed for ${email}${said ? `: ${said}` : ""}`);
    await t.sleep(15000); // Blocks sometimes refuses the first sign-in right after activation
  }
}

async function logout(t, id) {
  if (await t.ev(`!!document.querySelector('.portal')`)) {
    const btn = t.byText(".portal-head-actions button", "Log out");
    await t.shot(id, btn); await t.press(btn);
  } else {
    await t.press(`document.querySelector('.user-menu-trigger')`); await t.sleep(900);
    const item = t.byText("[role=menuitem]", "Log out");
    if (await t.ev(`!!(${item})`)) { await t.shot(id, item); await t.press(item); }
    else await t.ev(`import("/src/lib/blocks/auth.ts").then((m) => m.logout()).then(() => { location.href = "/login"; return 1; })`);
  }
  await t.waitFor(`location.pathname === "/login"`, 30000); await t.sleep(1200);
}

/** Opens the yopmail inbox, then Blocks' activation link, and sets the demo password there. */
async function activate(t, email, prefix) {
  const inbox = email.split("@")[0];
  const mailLink = `(() => { const d = document.querySelector('#ifmail')?.contentDocument; return [...(d?.querySelectorAll('a') ?? [])].map(a => a.href).find(h => /activ|verif|password|code=/i.test(h)) ?? ''; })()`;
  let link = "";
  for (let i = 0; i < 10 && !link; i++) {
    await t.ev(`(location.href = "https://yopmail.com/?${inbox}", 1)`); await t.sleep(7000);
    link = await t.ev(mailLink);
  }
  if (!link) throw new Error(`no activation email in ${inbox}`);
  await t.shot(`${prefix}-inbox`);
  let boxes = 0;
  for (let i = 0; i < 3 && !boxes; i++) {
    await t.ev(`(location.href = ${JSON.stringify(link)}, 1)`);
    if (await t.waitFor(`document.querySelectorAll('input[type=password]').length > 0`, 45000)) boxes = await t.ev(`document.querySelectorAll('input[type=password]').length`);
  }
  if (!boxes) throw new Error(`Blocks' activation page showed no password box: ${await t.ev(`location.href.slice(0, 80) + ' / ' + document.body.innerText.slice(0, 120)`)}`);
  await t.sleep(1200);
  for (let i = 0; i < boxes; i++) await t.type(`document.querySelectorAll('input[type=password]')[${i}]`, t.PASSWORD, true);
  const go = `document.querySelector('button[type=submit]') ?? [...document.querySelectorAll('button')].find(b => /activ|set|save|confirm|submit/i.test(b.textContent))`;
  await t.shot(`${prefix}-password`, go);
  await t.press(go);
  // Wait until Blocks has really finished (it moves away from the activation page or says so);
  // leaving earlier cancels the activation.
  if (!(await t.waitFor(`!location.href.includes("/activate") || /activated|success/i.test(document.body.innerText)`, 90000))) throw new Error("activation did not finish");
  await t.sleep(3000);
}

/** Today's date, a time 35 minutes from now and the weekday, in the studio's time zone (Dhaka). */
function soonInDhaka() {
  const at = new Date(Math.ceil((Date.now() + 35 * 60_000) / 300_000) * 300_000);
  const part = (o) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", ...o }).format(at);
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
  return { date, time: part({ hour: "2-digit", minute: "2-digit", hour12: false }), weekday: new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", weekday: "short" }).format(at) };
}

// ---- the happy path ----
export const tour = [
  {
    name: "tour-admin",
    title: "ক. Admin নতুন স্টুডিও খোলেন",
    async run(t) {
      t.fact("people", P); t.fact("admin", ADMIN);
      if (await t.ev(`!!document.querySelector('.brand-studio, .portal')`)) await logout(t);
      await t.caption("Admin লগইন করেন", ADMIN);
      await login(t, ADMIN, "a1-login");
      await t.waitFor(`location.pathname === "/admin/studios" && !!document.querySelector('table')`, 60000); await t.sleep(1200);
      const add = t.byText("button", "New studio");
      await t.shot("a2-studios", add);
      await t.caption("নতুন স্টুডিও: নাম, ধরন, মালিকের নাম আর ইমেইল", P.studio);
      await t.press(add); await t.waitFor(`!!document.querySelector('.modal')`); await t.sleep(700);
      await fill(t, "Studio name", P.studio);
      await t.pick("Type", "studio");
      await fill(t, "Owner's full name", P.owner.name);
      await fill(t, "Owner's email", P.owner.email);
      const open = t.byText("button", "Open studio");
      await t.shot("a3-new-studio", open);
      await t.press(open);
      if (!(await t.waitFor(`document.body.innerText.includes('is open') || !!document.querySelector('.alert-error')`, 60000)) || !(await t.ev(`document.body.innerText.includes('is open')`)))
        throw new Error(await t.ev(`document.querySelector('.alert-error')?.innerText ?? 'the studio was not opened'`));
      await t.sleep(1500);
      await t.shot("a4-studio-open");
      await t.caption("Admin লগআউট করেন", "এরপর কাজ মালিকের");
      await logout(t, "a5-logout");
    }
  },
  {
    name: "tour-owner-start",
    title: "খ. মালিক ইমেইল থেকে password দেন, প্রথম লগইন",
    async run(t) {
      await t.caption("মালিকের inbox: Blocks-এর ইমেইল", P.owner.email);
      await activate(t, P.owner.email, "b1-owner");
      await t.caption("মালিক নিজের password দিয়ে লগইন করেন", P.owner.email);
      await login(t, P.owner.email, "b3-owner-login");
      if (!(await t.waitFor(`!!document.querySelector('.today-wizard')`, 90000))) throw new Error("the new owner did not see 'Set up your studio'");
      await t.sleep(1000);
      await t.shot("b4-today-wizard", `document.querySelector('.today-wizard a')`);
    }
  },
  {
    name: "tour-setup",
    title: "গ. মালিক স্টুডিও সাজান (সেটআপের ধাপ)",
    async run(t) {
      await t.caption("সেটআপ: জায়গার ধরন", "ক্লাস স্টুডিও");
      await t.press(`document.querySelector('.today-wizard a')`); await t.waitFor(`location.pathname === "/setup/wizard"`); await t.sleep(1500);
      await t.press(`[...document.querySelectorAll('.wizard-choice')].find(e => e.textContent.includes('Class studio'))`); await t.sleep(800);
      await t.shot("c1-type", t.byText("button", "Next"));
      await t.press(t.byText("button", "Next")); await t.waitFor(`document.body.innerText.includes('Name and contact')`); await t.sleep(600);
      await t.caption("নাম, যোগাযোগ আর খোলার সময়", "");
      await fill(t, "Phone", "+8801711000333");
      await fill(t, "Address", "House 12, Road 5, Dhanmondi, Dhaka");
      await setValue(t, "Opens at", "06:00"); await setValue(t, "Closes at", "22:00"); await t.sleep(400);
      await t.shot("c2-contact", t.byText("button", "Next"));
      await t.press(t.byText("button", "Next")); await t.waitFor(`document.body.innerText.includes('Add branch')`); await t.sleep(600);
      await t.caption("শাখা", "Dhanmondi");
      await fill(t, "Branch name", "Dhanmondi");
      await t.press(t.byText("button", "Add branch")); await t.waitFor(`!!document.querySelector('.wizard-list li')`); await t.sleep(800);
      await t.shot("c3-branch", t.byText("button", "Next"));
      await t.press(t.byText("button", "Next")); await t.waitFor(`document.body.innerText.includes('Add room')`); await t.sleep(600);
      await t.caption("রুম", "Studio A, ১৮ জন");
      await fill(t, "Room name", "Studio A"); await fill(t, "Max people", "18");
      await t.press(t.byText("button", "Add room")); await t.waitFor(`!!document.querySelector('.wizard-list li')`); await t.sleep(800);
      await t.shot("c4-room", t.byText("button", "Next"));
      await t.press(t.byText("button", "Next")); await t.waitFor(`document.body.innerText.includes('Your first pass')`); await t.sleep(800);
      await t.caption("প্রথম পাস", "নমুনা ভরা থাকে, চাইলে বদলান");
      await t.shot("c5-pass", t.byText("button", "Save pass"));
      await t.press(t.byText("button", "Save pass")); await t.waitFor(`!!document.querySelector('.wizard-stepper')`); await t.sleep(800);
      await t.caption("ছাড়ের দিন", "পাস শেষ হলেও কদিন ঢোকা যাবে");
      await t.shot("c6-grace", t.byText("button", "Finish"));
      await t.press(t.byText("button", "Finish")); await t.waitFor(`!!document.querySelector('.wizard-done')`, 40000); await t.sleep(1000);
      await t.shot("c7-done");
    }
  },
  {
    name: "tour-staff",
    title: "ঘ. মালিক স্টাফ invite করেন: Front desk আর Instructor",
    async run(t) {
      await t.go("/staff", `!!document.querySelector('main')`); await t.sleep(1500);
      for (const [person, role, id] of [[P.desk, "frontdesk", "d1-invite-desk"], [P.coach, "instructor", "d3-invite-coach"]]) {
        await t.caption(`Invite: ${person.name}`, `${role} · ${person.email}`);
        await t.press(t.byText("button", "Invite staff")); await t.waitFor(`!!document.querySelector('.modal')`); await t.sleep(700);
        await fill(t, "Full name", person.name); await fill(t, "Email", person.email); await t.pick("Role", role); await t.sleep(500);
        const send = t.byText("button", "Send invite");
        await t.shot(id, send);
        await t.press(send);
        if (!(await t.waitFor(`document.body.innerText.includes('Invite sent to') || !!document.querySelector('.alert-error')`, 60000)) || !(await t.ev(`document.body.innerText.includes('Invite sent to')`)))
          throw new Error(await t.ev(`document.querySelector('.alert-error')?.innerText ?? 'the invite was not sent'`));
        await t.sleep(1200);
        if (role === "frontdesk") await t.shot("d2-invite-sent");
        if (await t.ev(`!!document.querySelector('.modal')`)) { await t.ev(`(document.querySelector('.modal [aria-label="Close"]')?.click(), 1)`); await t.sleep(600); }
      }
      await t.waitFor(`document.body.innerText.includes(${JSON.stringify(P.coach.name)})`, 20000); await t.sleep(800);
      await t.shot("d4-staff-list");
    }
  },
  {
    name: "tour-classes",
    title: "ঙ. মালিক ক্লাস বানান, রুটিন দেন, স্টুডিওর লিংক নেন",
    async run(t) {
      await t.caption("ক্লাসের ধরন: Yoga Flow", "৬০ মিনিট, ১৫ সিট");
      await t.go("/class-types", `!!document.querySelector('main')`); await t.sleep(1200);
      await t.press(t.byText("button", "Add class type")); await t.waitFor(`!!document.querySelector('.modal')`); await t.sleep(700);
      await fill(t, "Name", "Yoga Flow"); await setValue(t, "Length (minutes)", "60"); await setValue(t, "Default spots", "15");
      const save = `document.querySelector('.modal .primary-button')`;
      await t.shot("e1-class-type", save);
      await t.press(save); await t.waitFor(`!document.querySelector('.modal')`, 30000); await t.sleep(1200);

      const when = soonInDhaka();
      t.fact("classAt", when);
      await t.caption("রুটিন: আজ থেকে ৪ সপ্তাহ", `${when.weekday} ${when.time}, Mitu Akter, Studio A`);
      await t.go("/schedule", `!!document.querySelector('.week-grid')`); await t.sleep(1200);
      await t.press(t.byText("button", "Add class")); await t.waitFor(`!!document.querySelector('.day-picker')`); await t.sleep(800);
      const typeId = await t.ev(`[...${t.field("Class type")}.querySelectorAll('option')].find(o => o.textContent.includes('Yoga Flow'))?.value`);
      const coachId = await t.ev(`[...${t.field("Instructor")}.querySelectorAll('option')].find(o => o.textContent.includes(${JSON.stringify(P.coach.name)}))?.value`);
      const roomId = await t.ev(`[...${t.field("Room")}.querySelectorAll('option')].find(o => o.textContent.includes('Studio A'))?.value`);
      if (!typeId || !coachId || !roomId) throw new Error("the class form is missing the class type, the instructor or the room");
      await t.pick("Class type", typeId); await t.pick("Instructor", coachId); await t.pick("Room", roomId);
      await t.ev(`([...document.querySelectorAll('.day-picker label')].find(l => l.textContent.trim() === ${JSON.stringify(when.weekday)})?.querySelector('input').click(), 1)`);
      await setValue(t, "Start time", when.time); await setValue(t, "First date", when.date); await setValue(t, "Repeat for (weeks, max 52)", "4"); await t.sleep(800);
      const saveClasses = t.byText(".modal button", "Save");
      await t.shot("e2-schedule-form", saveClasses);
      await t.press(saveClasses); await t.waitFor(`!document.querySelector('.modal')`, 60000); await t.sleep(1500);
      await t.waitFor(`!!document.querySelector('.session-card:not(.cancelled)')`, 30000);
      await t.shot("e3-schedule");

      await t.caption("স্টুডিওর নিজের লিংক", "এটা মেম্বারদের দেওয়া হয়");
      await t.go("/setup", `!!document.querySelector('.studio-link')`); await t.sleep(1000);
      state.studioId = await t.ev(`(/\\/studio\\/([A-Za-z0-9_-]+)/.exec(document.querySelector('.studio-link')?.textContent ?? '') ?? [])[1] ?? ''`);
      t.fact("studioId", state.studioId);
      await t.shot("e4-studio-link", `document.querySelector('.studio-link')`);
      await logout(t, "e5-logout");
    }
  },
  {
    name: "tour-desk",
    title: "চ. Front desk: প্রথম লগইন, মেম্বার, পাস বিক্রি, চেক-ইন",
    async run(t) {
      await t.caption("Front desk-এর inbox: invite", P.desk.email);
      await activate(t, P.desk.email, "f1-desk");
      await login(t, P.desk.email, "f3-desk-login");
      await t.waitFor(`!!document.querySelector('.today')`, 60000); await t.sleep(1500);
      await t.shot("f4-desk-today");

      await t.caption("নতুন মেম্বার: নাম, ফোন, ইমেইল", P.member.name);
      await t.go("/members", `!!document.querySelector('main')`); await t.sleep(1200);
      await t.press(t.byText("button", "Add member")); await t.waitFor(`!!document.querySelector('.modal')`); await t.sleep(700);
      await fill(t, "Full name", P.member.name); await fill(t, "Phone", P.member.phone);
      if (await t.ev(`!!${t.field("Email")}`)) await fill(t, "Email", P.member.email);
      const saveMember = t.byText(".form-actions button", "Save");
      await t.shot("f5-add-member", saveMember);
      await t.press(saveMember); await t.waitFor(`!document.querySelector('.modal')`, 30000); await t.sleep(1500);
      await t.shot("f6-members");

      await t.caption("পাস বিক্রি, নগদে", P.member.name);
      await t.go("/sell", `!!document.querySelector('.sell-step input')`); await t.sleep(1000);
      await t.type(`document.querySelector('.sell-step input')`, "Nabila"); await t.waitFor(`!!document.querySelector('.sell-matches button')`, 20000);
      await t.press(`document.querySelector('.sell-matches button')`); await t.waitFor(`!!document.querySelector('.sell-pass')`, 20000); await t.sleep(800);
      await t.press(`document.querySelector('.sell-pass')`); await t.waitFor(`!!document.querySelector('.sell-total')`, 20000); await t.sleep(800);
      const check = t.byText("button", "Check and save");
      await t.shot("f7-sell", check);
      await t.press(check); await t.waitFor(`!!document.querySelector('.sell-confirm')`, 20000); await t.sleep(600);
      const yes = t.byText(".sell-confirm button", "Yes, save");
      await t.shot("f8-sell-confirm", yes);
      await t.press(yes);
      if (!(await t.waitFor(`!!document.querySelector('.sell-done')`, 60000))) throw new Error("the sale did not finish");
      await t.sleep(1000);
      await t.shot("f9-sold");

      await t.caption("দরজায় চেক-ইন", P.member.name);
      await t.go("/check-in", `!!document.querySelector('.checkin-search input')`); await t.sleep(1000);
      await t.type(`document.querySelector('.checkin-search input')`, "Nabila"); await t.waitFor(`!!document.querySelector('.sell-matches button')`, 20000);
      await t.press(`document.querySelector('.sell-matches button')`);
      await t.waitFor(`!!document.querySelector('.checkin-result[class*="is-"]')`, 60000); await t.sleep(1000);
      await t.shot("f10-checkin");
      await logout(t, "f11-logout");
    }
  },
  {
    name: "tour-member",
    title: "ছ. মেম্বার নিজে: স্টুডিওর লিংকে sign up, তারপর ৩ ট্যাপে বুক",
    async run(t) {
      await t.caption("স্টুডিওর পাতা, লগইন ছাড়া", `/studio/${state.studioId}`);
      await t.go(`/studio/${state.studioId}`, `!!document.querySelector('.studio-page-head h1')?.textContent`); await t.sleep(2500);
      await t.shot("g1-studio-page", `document.querySelector('.studio-page-join')`);
      await t.ev(`(document.querySelector('.studio-page-join').scrollIntoView({ block: "center" }), 1)`); await t.sleep(600);
      const inputs = `document.querySelectorAll('.studio-page-join-form input')`;
      await t.type(`${inputs}[0]`, P.member.name); await t.type(`${inputs}[1]`, `0${P.member.phone.slice(-10)}`); await t.type(`${inputs}[2]`, P.member.email);
      const join = `document.querySelector('.studio-page-join-form button[type=submit]')`;
      await t.shot("g2-signup", join);
      await t.press(join);
      if (!(await t.waitFor(`!!document.querySelector('.studio-page-join .alert')`, 40000))) throw new Error("sign-up did not answer");
      if (await t.ev(`!!document.querySelector('.studio-page-join .alert-error')`)) throw new Error(await t.ev(`document.querySelector('.studio-page-join .alert-error').innerText`));
      await t.sleep(800);
      await t.shot("g3-signup-sent");
      await activate(t, P.member.email, "g4-member");
      await login(t, P.member.email, "g6-member-login");
      if (!(await t.waitFor(`location.pathname === "/me" && !!document.querySelector('.portal-section')`, 150000))) throw new Error(`the member page did not open: ${await t.ev("document.body.innerText.slice(0, 200)")}`);
      await t.waitFor(`!!document.querySelector('.portal-class .primary-button')`, 60000); await t.sleep(1000);
      const book = `document.querySelector('.portal-class .primary-button')`;
      await t.shot("g7-portal", book);
      await t.press(book); await t.waitFor(`!!document.querySelector('.portal-confirm')`, 20000); await t.sleep(600);
      const yes = t.byText(".portal-confirm button", "Yes, book");
      await t.shot("g8-confirm", yes);
      await t.press(yes);
      if (!(await t.waitFor(`document.body.innerText.includes("You're in")`, 150000))) throw new Error("booking did not show 'You're in'");
      await t.sleep(1000);
      await t.shot("g9-booked");
      await logout(t, "g10-logout");
    }
  },
  {
    name: "tour-coach",
    title: "জ. Instructor: প্রথম লগইন, ক্লাসের তালিকায় হাজিরা",
    async run(t) {
      await activate(t, P.coach.email, "h1-coach");
      await login(t, P.coach.email, "h3-coach-login");
      await t.go("/schedule", `!!document.querySelector('.week-grid')`); await t.sleep(1500);
      const card = `[...document.querySelectorAll('.session-card')].find(c => !c.classList.contains('cancelled'))`;
      if (!(await t.waitFor(`!!${card}`, 60000))) throw new Error("the instructor sees no class");
      await t.shot("h4-coach-schedule", card);
      await t.press(card); await t.waitFor(`!!document.querySelector('.bookings')`, 30000);
      const attend = `document.querySelector('.attend-button')`;
      if (!(await t.waitFor(`!!${attend}`, 60000))) throw new Error(`no Check in button (the class may be too far away): ${await t.ev(`document.querySelector('.modal')?.innerText.replace(/\\s+/g, ' ').slice(0, 200)`)}`);
      await t.sleep(800);
      await t.shot("h5-class-list", attend);
      await t.press(attend);
      await t.waitFor(`!!document.querySelector('.bookings .pill-good')`, 120000); await t.sleep(1000);
      await t.shot("h6-checked-in");
      await t.ev(`(document.querySelector('.modal [aria-label="Close"]')?.click(), 1)`); await t.sleep(600);
      await logout(t, "h7-logout");
    }
  },
  {
    name: "tour-owner-end",
    title: "ঝ. মালিক দিনের শেষে: আজ, টাকা, রিপোর্ট, কে কী করলেন",
    async run(t) {
      await login(t, P.owner.email, "i1-owner-login");
      await t.waitFor(`!!document.querySelector('.today')`, 60000); await t.sleep(2500);
      await t.shot("i2-owner-today");
      for (const [path, id] of [["/payments", "i3-payments"], ["/reports", "i4-reports"], ["/activity", "i5-activity"]]) {
        await t.go(path, `!!document.querySelector('main')`); await t.sleep(3500);
        await t.shot(id);
      }
      await logout(t);
    }
  }
];

// ---- edge cases (existing demo studio and test logins; no new accounts) ----
export const edge = [
  {
    name: "edge-login",
    title: "ভুল password আর password ভুলে যাওয়া",
    async run(t) {
      if (await t.ev(`!!document.querySelector('.brand-studio, .portal')`)) await logout(t);
      await t.go("/login", `!!document.querySelector("input[type=email]")`);
      await t.type(`document.querySelector('input[type=email]')`, OWNER);
      await t.type(`document.querySelector('#login-password')`, "wrong-password", true);
      await t.press(submitBtn); await t.waitFor(`!!document.querySelector('.alert')`, 30000); await t.sleep(600);
      await t.shot("x1-wrong-password");
      await t.press(`document.querySelector('.login-field-row a')`); await t.waitFor(`location.pathname === "/forgot-password"`); await t.sleep(800);
      await t.type(`document.querySelector('input[type=email]')`, OWNER);
      await t.press(submitBtn); await t.waitFor(`document.body.innerText.includes('Check your email')`, 30000); await t.sleep(600);
      await t.shot("x2-forgot");
    }
  },
  {
    name: "edge-desk",
    title: "একই ফোন দুবার, আর আগে থেকে থাকা ইমেইলে invite",
    async run(t) {
      await login(t, OWNER, "x0-owner-login");
      await t.go("/members", `!!document.querySelector('table')`); await t.sleep(1200);
      const phone = await t.ev(`(async () => { const { stores } = await import("/src/features/studio/model.ts"); const m = (await stores.member.listAll("demo-flow-fitness")).find((x) => x.status !== "archived" && x.phone); return m ? "0" + m.phone.slice(-10) : ""; })()`);
      await t.press(t.byText("button", "Add member")); await t.waitFor(`!!document.querySelector('.modal')`); await t.sleep(600);
      await fill(t, "Full name", "Someone Else"); await fill(t, "Phone", phone);
      await t.press(t.byText(".form-actions button", "Save")); await t.waitFor(`!!document.querySelector('.alert-warn')`, 20000); await t.sleep(600);
      await t.shot("x3-same-phone");
      await t.press(t.byText(".form-actions button", "Cancel")); await t.sleep(600);
      await t.go("/staff", `!!document.querySelector('table')`); await t.sleep(1000);
      await t.press(t.byText("button", "Invite staff")); await t.waitFor(`!!document.querySelector('.modal')`); await t.sleep(600);
      await fill(t, "Full name", "Already Here"); await fill(t, "Email", DESK); await t.pick("Role", "frontdesk");
      await t.press(t.byText("button", "Send invite")); await t.waitFor(`!!document.querySelector('.modal .alert-error, .alert-error')`, 60000); await t.sleep(600);
      await t.shot("x4-invite-taken");
      await t.ev(`(document.querySelector('.modal [aria-label="Close"]')?.click(), 1)`); await t.sleep(500);
    }
  },
  {
    name: "edge-booking",
    title: "ক্লাস ফুল হলে লাইন, আর দেরিতে বাতিল",
    async run(t) {
      const prep = await prepareBooking();
      await setStudioType("studio");
      try {
        await t.go("/", `!!document.querySelector('.today')`); await t.ev(`(location.reload(), 1)`); await t.waitFor(`!!document.querySelector('.today')`, 30000); await t.sleep(1500);
        await t.go("/schedule", `!!document.querySelector('.week-grid')`); await t.sleep(1200);
        const card = `document.querySelector('[data-session-id="${prep.sessions[1].id}"]')`;
        if (!(await t.waitFor(`!!${card}`, 90000))) throw new Error("the 5-hour class is not on the schedule");
        await t.press(card); await t.waitFor(`!!document.querySelector('.bookings')`, 30000); await t.sleep(1500);
        for (const name of ["Nusrat", "Mim", "Lamia"]) {
          await t.type(`document.querySelector('.booking-add input[type=search]')`, name); await t.sleep(900);
          await t.press(`[...document.querySelectorAll('.booking-add .sell-matches button')].find(b => b.textContent.includes(${JSON.stringify(name)}))`);
          await t.waitFor(`!!document.querySelector('.bookings .alert')`, 150000); await t.sleep(1500);
        }
        await t.shot("x5-waitlist");
        await t.press(`[...document.querySelectorAll('.booking-row')].find(r => r.textContent.includes('Nusrat'))?.querySelector('button')`);
        await t.waitFor(`!!document.querySelector('.bookings .sell-confirm')`, 20000); await t.sleep(600);
        await t.shot("x6-late-cancel");
        await t.press(t.byText(".bookings .sell-confirm button", "Yes, cancel")); await t.waitFor(`(document.querySelector('.bookings .alert')?.textContent ?? "").includes("cancelled")`, 150000); await t.sleep(1200);
        await t.shot("x7-promoted");
        await t.ev(`(document.querySelector('.modal [aria-label="Close"]')?.click(), 1)`); await t.sleep(600);
      } finally { await setStudioType("gym").catch(() => undefined); }
    }
  },
  {
    name: "edge-schedule",
    title: "রুটিন মিলে গেলে, ৫২ সপ্তাহের বেশি, আর না এলে",
    async run(t) {
      const prep = await prepareScheduleChecks();
      await setStudioType("studio");
      try {
        await t.go("/", `!!document.querySelector('.today')`); await t.ev(`(location.reload(), 1)`); await t.waitFor(`!!document.querySelector('.today')`, 30000); await t.sleep(1500);
        await t.go("/schedule", `!!document.querySelector('.week-grid')`); await t.sleep(1200);
        await t.waitFor(`!!document.querySelector('[data-session-id="${prep.busyId}"]')`, 90000);
        await t.press(t.byText("button", "Add class")); await t.waitFor(`!!document.querySelector('.day-picker')`); await t.sleep(800);
        await t.pick("Class type", prep.classTypeId); await t.pick("Instructor", prep.instructorId); await t.pick("Room", prep.roomId);
        await t.ev(`([...document.querySelectorAll('.day-picker label')].find(l => l.textContent.trim() === ${JSON.stringify(prep.weekday)})?.querySelector('input').click(), 1)`);
        await setValue(t, "Start time", "18:30"); await setValue(t, "First date", prep.date); await setValue(t, "Repeat for (weeks, max 52)", "1");
        await t.waitFor(`!!document.querySelector('.clash-list')`, 15000); await t.sleep(600);
        await t.shot("x8-clash", `document.querySelector('.clash-list')`);
        await setValue(t, "Repeat for (weeks, max 52)", "53"); await t.sleep(800);
        await t.shot("x9-53-weeks");
        await t.ev(`(document.querySelector('.modal [aria-label="Close"]')?.click(), 1)`); await t.sleep(600);
        const restore = `document.querySelector('[data-session-id="${prep.restoreId}"]')`;
        if (await t.waitFor(`!!${restore}`, 60000)) {
          await t.press(restore); await t.waitFor(`!!document.querySelector('.restore-note')`, 15000); await t.sleep(600);
          await t.shot("x10-restore-note", `document.querySelector('.restore-note')`);
          await t.ev(`(document.querySelector('.modal [aria-label="Close"]')?.click(), 1)`); await t.sleep(600);
        }
        const ns = await prepareNoShow();
        await t.go("/schedule", `!!document.querySelector('.week-grid')`); await t.sleep(1200);
        const card = `document.querySelector('[data-session-id="${ns.sessionId}"]')`;
        if (await t.waitFor(`!!${card}`, 90000)) {
          await t.press(card);
          if (await t.waitFor(`!!document.querySelector('.fix-no-show')`, 60000)) { await t.sleep(800); await t.shot("x11-no-show", `document.querySelector('.fix-no-show')`); }
          await t.ev(`(document.querySelector('.modal [aria-label="Close"]')?.click(), 1)`); await t.sleep(600);
        }
      } finally { await setStudioType("gym").catch(() => undefined); }
      await logout(t);
    }
  },
  {
    name: "edge-roles",
    title: "Instructor টাকার পাতা খুলতে পারেন না",
    async run(t) {
      await login(t, INSTRUCTOR, "x12-coach-login");
      await t.go("/payments", `!!document.querySelector('main')`); await t.sleep(2500);
      await t.shot("x13-no-access");
      await logout(t);
    }
  }
];

// ---- every other feature, on the demo studio (Flow Fitness) ----
const ASSET = (file) => new URL(`./assets/${file}`, import.meta.url).pathname;
const SAMPLE = new URL("../../../docs/demo/samples/sample-members-10.xlsx", import.meta.url).pathname;
const SAMPLE_PHONES = ["01711000101", "01711000102", "01811000103", "01911000104", "01611000105", "01511000106", "01711000107", "01311000108"].map((p) => `+88${p}`);
const PHOTO_MEMBER = `Ayesha Siddiqua ${stamp.slice(-4)}`;
const DIALOG = ".modal button, [role=dialog] button";
const closeDialog = (t) => t.ev(`(document.querySelector('.modal [aria-label="Close"]')?.click(), 1)`).then(() => t.sleep(600));
const setDate = (t, selector, value) => t.ev(`(() => { const el = ${selector}; if (!el) return 0; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
/** Waits for the server's answer; stops with the app's own words if it says no. */
async function answered(t, doneExpr, label, ms = 150000) {
  if (!(await t.waitFor(`(${doneExpr}) || !!document.querySelector('.alert-error')`, ms))) throw new Error(`no answer from the server (${label})`);
  const err = await t.ev(`document.querySelector('.alert-error')?.textContent ?? ""`);
  if (err) throw new Error(`the app said (${label}): ${err}`);
  await t.sleep(900);
}
/** After saving a payment the app shows the receipt number, or closes the form straight away. */
const PAID = `document.body.innerText.includes('Receipt R-') || !document.querySelector('.modal, [role=dialog]')`;
async function closeIfOpen(t) { if (await t.ev(`!!document.querySelector('.modal, [role=dialog]')`)) { await t.press(t.byText(DIALOG, "Close")); await t.sleep(1000); } }
async function openPasses(t, name) {
  await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
  await t.type(`document.querySelector('input[type=search]')`, name); await t.sleep(1200);
  await t.press(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes(${JSON.stringify(name)}))?.querySelector('.row-actions button')`);
  if (!(await t.waitFor(`!!document.querySelector('.member-pass-list')`, 30000))) throw new Error(`${name}'s passes did not open`);
  await t.sleep(900);
}
async function checkInByName(t, name) {
  if (await t.ev(`!!document.querySelector('.checkin-result')`)) { await t.press(t.byText(".checkin-result button", "Next member")); await t.sleep(600); }
  await t.type(`document.querySelector('.checkin-search input')`, name); await t.waitFor(`!!document.querySelector('.sell-matches button')`, 20000); await t.sleep(600);
  await t.press(`document.querySelector('.sell-matches button')`);
  await answered(t, `!!document.querySelector('.checkin-result[class*="is-"]')`, `check-in ${name}`);
}
async function takePayment(t, amount, extra) {
  await t.menu("Payments", "/payments"); await t.waitFor(`!!document.querySelector('.payments-day')`);
  if (!(await t.waitFor(`!!${t.byText("button", "Take payment")}`, 90000))) throw new Error("the due list did not load");
  await t.sleep(800);
  return { open: async () => {
    await t.press(t.byText("button", "Take payment")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(700);
    await t.type(`${t.field("Paid now (৳)")}.querySelector('input')`, String(amount));
    await setDate(t, `document.querySelector('.modal input[type=date], [role=dialog] input[type=date]')`, inDays(10));
    if (extra) await extra();
    await t.sleep(600);
  } };
}
async function classMode(t) {
  for (let i = 0; i < 8; i++) {
    await t.go("/", `!!document.querySelector('.today')`); await t.sleep(1500);
    if (await t.ev(`!![...document.querySelectorAll('aside a')].find(a => a.getAttribute('href') === '/schedule')`)) return;
    await t.sleep(3000); await t.ev(`(location.reload(), 1)`); await t.sleep(2000);
  }
  throw new Error("the studio did not switch to class mode");
}

export const more = [
  {
    name: "more-owner",
    title: "ঞ. মালিক: লোগো আপলোড, ছুটির দিন, পাসের দাম, স্টাফ বন্ধ/চালু",
    async run(t) {
      t.fact("demoMember", MEMBER);
      if (await t.ev(`!!document.querySelector('.brand-studio, .portal')`)) await logout(t);
      await t.caption("Demo জিমের মালিক লগইন", OWNER);
      await login(t, OWNER, "m1-login");
      await t.waitFor(`!!document.querySelector('.today')`, 60000); await t.sleep(1200);

      await t.caption("Studio setup: লোগো আপলোড", "ছবি বাছাই করলেই Blocks-এ উঠে যায়");
      await t.go("/setup", `!!document.querySelector('.photo-picker')`); await t.sleep(1500);
      await t.shot("m1-setup", `document.querySelector('.photo-picker label')`);
      const old = await t.ev(`document.querySelector('.photo-picker img')?.src ?? ''`);
      await t.setFile(".photo-picker input[type=file]", ASSET("logo.png"));
      if (!(await t.waitFor(`(() => { const i = document.querySelector('.photo-picker img'); return !!i && i.src !== ${JSON.stringify(old)} && i.naturalWidth > 0; })()`, 90000))) throw new Error(`the logo did not upload: ${await t.ev(`document.querySelector('.photo-picker')?.innerText ?? ''`)}`);
      await t.sleep(800);
      const saveSetup = `document.querySelector('.photo-picker').closest('form').querySelector('.primary-button')`;
      await t.shot("m1-logo-uploaded", saveSetup);
      await t.press(saveSetup); await t.waitFor(`!!document.querySelector('.pill-good')`, 40000); await t.sleep(800);
      await t.shot("m1-logo-saved", `document.querySelector('.pill-good')`);

      await t.caption("ছুটির দিন যোগ করা", "২১ ফেব্রুয়ারি");
      await t.ev(`(async () => { const { stores } = await import("/src/features/studio/model.ts"); for (const h of await stores.holiday.listAll("demo-flow-fitness")) if (h.reason === "21 February" && !h.isArchived) await stores.holiday.update(h.itemId, { isArchived: true }); return 1; })()`);
      await t.go("/setup", `!!document.querySelector('input[type=date]')`); await t.sleep(1500);
      await setDate(t, `document.querySelector('input[type=date]')`, "2027-02-21");
      await fill(t, "Reason", "21 February");
      const addHoliday = `[...document.querySelectorAll('.inline-form')].pop().querySelector('button.primary-button')`;
      await t.shot("m1-holiday", addHoliday);
      await t.press(addHoliday); await t.waitFor(`document.body.innerText.includes('21 February')`, 40000); await t.sleep(1000);
      await t.shot("m1-holiday-added", `[...document.querySelectorAll('li, tr')].find(e => e.textContent.includes('21 February'))`);

      await t.caption("পাসের দাম আর নিয়ম", "নতুন পাসের ফর্ম");
      await t.menu("Passes", "/passes"); await t.waitFor(`!!document.querySelector('table')`); await t.sleep(1200);
      await t.shot("m1-passes", t.byText("button", "New pass"));
      await t.press(t.byText("button", "New pass")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(700);
      await fill(t, "Pass name", "3 months"); await fill(t, "Price (৳)", "4000"); await fill(t, "Valid for (days)", "90"); await t.sleep(500);
      await t.shot("m1-pass-form", `document.querySelector('.modal .check-field, [role=dialog] .check-field')`);
      await t.press(t.byText(".form-actions button", "Cancel")); await t.sleep(800);

      await logout(t, "m1-logout");
    }
  },
  {
    name: "more-owner-staff",
    title: "ঞ (শেষ). মালিক: স্টাফ বন্ধ আর আবার চালু",
    async run(t) {
      if (await t.ev(`!!document.querySelector('.brand-studio, .portal')`)) await logout(t);
      await login(t, OWNER);
      await t.caption("স্টাফ বন্ধ আর আবার চালু", "চাকরি ছাড়লে");
      const email = `pulse-coach-${stamp}@yopmail.com`;
      const who = `Mou Akter ${stamp.slice(-4)}`;
      // Simple view hides the email column, so the row is found by the (unique) name.
      const row = `[...document.querySelectorAll('tr')].find(r => r.innerText.includes(${JSON.stringify(who)}))`;
      await t.menu("Staff", "/staff"); await t.waitFor(`!!document.querySelector('table')`); await t.sleep(1000);
      await t.press(t.byText("button", "Invite staff")); await t.waitFor(`!!document.querySelector('.modal')`); await t.sleep(700);
      await fill(t, "Full name", who); await fill(t, "Email", email); await t.pick("Role", "instructor");
      await t.press(t.byText("button", "Send invite"));
      await answered(t, `document.body.innerText.includes('Invite sent to')`, "invite Mou", 60000);
      if (await t.ev(`!!document.querySelector('.modal')`)) await closeDialog(t);
      if (!(await t.waitFor(`!!${row}`, 30000))) throw new Error("the invited instructor is not in the staff list");
      await t.sleep(800);
      await t.shot("m1-staff-row", `${row}.querySelector('button[title]')`);
      await t.press(`${row}.querySelector('button[title]')`); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(800);
      const confirm = `[...document.querySelectorAll('.form-actions button.primary-button')].pop()`;
      await t.shot("m1-staff-confirm", confirm);
      await t.press(confirm);
      if (!(await t.waitFor(`${row}?.innerText.includes('Switched off')`, 60000))) throw new Error("the instructor was not switched off");
      await t.sleep(800);
      await t.shot("m1-staff-off", row);
      await t.press(`${row}.querySelector('button[title]')`); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(600);
      await t.press(confirm);
      if (!(await t.waitFor(`${row}?.innerText.includes('Active')`, 60000))) throw new Error("the instructor was not switched on again");
      await t.sleep(800);
      await t.shot("m1-staff-on", row);
      await logout(t);
    }
  },
  {
    name: "more-brand",
    title: "ঞ (আরো). মালিক: স্টুডিওর রং, লগইন ছাড়া স্টুডিওর পাতা, মেম্বার তালিকা Excel-এ নামানো",
    async run(t) {
      if (await t.ev(`!!document.querySelector('.brand-studio, .portal')`)) await logout(t);
      await login(t, OWNER);
      await t.caption("স্টুডিওর রং", "Studio setup");
      await t.go("/setup", `!!document.querySelector('input[type=color]')`); await t.sleep(1500);
      await t.shot("m1-colour", `document.querySelector('input[type=color]')`);
      await t.caption("মেম্বার তালিকা Excel-এ নামানো", "বিস্তারিত দেখায়");
      await t.menu("Members", "/members"); await t.waitFor(`document.querySelectorAll('tbody tr').length > 0`, 60000);
      if (!(await t.ev(`document.querySelector('.view-switch')?.classList.contains('detailed')`))) { await t.press(`document.querySelector('.view-switch')`); await t.sleep(1200); }
      await t.shot("m7-download", `document.querySelector('.members-download')`);
      const before = new Set(fs.readdirSync(t.downloads));
      await t.press(`document.querySelector('.members-download')`); await t.sleep(3000);
      const got = fs.readdirSync(t.downloads).filter((f) => !before.has(f) && f.endsWith(".csv"));
      if (!got.length) throw new Error("the member list did not download");
      console.log(`    downloaded ${got[0]}`);
      await t.press(`document.querySelector('.view-switch')`); await t.sleep(800);
      await logout(t);
      await t.caption("লগইন ছাড়া স্টুডিওর পাতা", "নতুন লোগো আর রং");
      await t.go("/studio/demo-flow-fitness", `!!document.querySelector('.studio-page-head h1')?.textContent`);
      await t.waitFor(`document.querySelector('img.studio-page-logo')?.naturalWidth > 0`, 30000); await t.sleep(1500);
      await t.shot("m1-studio-page", `document.querySelector('.studio-page-head')`);
      await t.ev(`document.querySelector('.studio-page-schedule')?.scrollIntoView({ block: "start" }), 1`); await t.sleep(800);
      await t.shot("m1-studio-schedule", `document.querySelector('.studio-page-prices') ?? document.querySelector('.studio-page-schedule')`);
      await t.go("/login", `!!document.querySelector("input[type=email]")`);
    }
  },
  {
    name: "more-desk-members",
    title: "ট. Front desk: ছবিসহ মেম্বার, Excel থেকে আনা, বাংলায় খোঁজা, QR কার্ড, app লগইন",
    async run(t) {
      const karim = await prepareQr(t.cameraFile).catch(() => undefined);
      if (!karim) throw new Error("could not make Karim's QR card for the camera");
      await t.caption("Demo জিমের Front desk লগইন", DESK);
      await login(t, DESK, "m2-login");
      await t.waitFor(`!!document.querySelector('.today-numbers')`, 60000); await t.sleep(2000);
      await t.shot("m2-today", `document.querySelector('.today-numbers')`);

      await t.caption("নতুন মেম্বার, ছবিসহ", PHOTO_MEMBER);
      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('table')`); await t.sleep(1000);
      await t.press(t.byText("button", "Add member")); await t.waitFor(`!!document.querySelector('[role=dialog] .photo-picker, .modal .photo-picker')`); await t.sleep(700);
      await fill(t, "Full name", PHOTO_MEMBER); await fill(t, "Phone", `0172${stamp.slice(-7)}`);
      await t.shot("m2-photo-pick", `document.querySelector('.modal .photo-picker label, [role=dialog] .photo-picker label')`);
      await t.setFile(".modal .photo-picker input[type=file]", ASSET("photo.png"));
      if (!(await t.waitFor(`document.querySelector('.modal .photo-picker img')?.naturalWidth > 0`, 90000))) throw new Error(`the photo did not upload: ${await t.ev(`document.querySelector('.modal .photo-picker')?.innerText ?? ''`)}`);
      await t.sleep(800);
      const saveMember = t.byText(".form-actions button", "Save");
      await t.shot("m2-photo-uploaded", saveMember);
      await t.press(saveMember); await t.waitFor(`!document.querySelector('.modal')`, 40000); await t.sleep(1500);
      await t.type(`document.querySelector('input[type=search]')`, "Ayesha"); await t.sleep(1500);
      await t.shot("m2-photo-row", `[...document.querySelectorAll('tr')].find(r => r.textContent.includes(${JSON.stringify(PHOTO_MEMBER)}))`);

      await t.caption("বাংলায় লিখে খোঁজা", "রহিম → Rahim");
      await t.type(`document.querySelector('input[type=search]')`, "রহিম");
      await t.waitFor(`[...document.querySelectorAll('tr')].some(r => r.textContent.includes('Rahim'))`, 20000); await t.sleep(800);
      await t.shot("m2-search-bangla", `[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Rahim'))`);
      await t.type(`document.querySelector('input[type=search]')`, ""); await t.sleep(600);

      await t.caption("Excel থেকে ১০ জন মেম্বার", "নমুনা ফাইল");
      await t.press(t.byText("button", "Import from Excel")); await t.waitFor(`!!document.querySelector('.import')`); await t.sleep(1000);
      await t.shot("m2-import-open", `document.querySelector('.import a, .import label, .import input[type=file]')`);
      await t.setFile(".import input[type=file]", SAMPLE); await t.waitFor(`!!document.querySelector('.import-summary')`, 60000); await t.sleep(1200);
      const importBtn = t.byText(".import button", "Import 8 members");
      await t.shot("m2-import-check", importBtn);
      await t.shot("x18-import-bad", `document.querySelector('.import-bad')`);
      await t.press(importBtn);
      if (!(await t.waitFor(`!!document.querySelector('.import-result')`, 180000))) throw new Error("the import did not finish in 3 minutes");
      await t.sleep(1000);
      await t.shot("m2-import-done");
      await t.press(t.byText(".import-result button", "Close")); await t.sleep(800);

      await t.caption("মেম্বারের QR কার্ড", karim);
      await t.type(`document.querySelector('input[type=search]')`, "Karim"); await t.sleep(1200);
      await t.press(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Karim'))?.querySelector('.qr-button')`);
      if (!(await t.waitFor(`!!document.querySelector('.qr-card img')`, 30000))) throw new Error("the QR card did not show");
      await t.sleep(800);
      await t.shot("m2-qr-card", `document.querySelector('.qr-card')`);
      await t.press(t.byText(DIALOG, "Close")); await t.sleep(800);
      await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.qr-scan-button')`); await t.sleep(800);
      await t.shot("m2-qr-scan-button", `document.querySelector('.qr-scan-button')`);
      await t.press(`document.querySelector('.qr-scan-button')`);
      await answered(t, `!!document.querySelector('.checkin-result[class*="is-"]')`, "QR scan");
      await t.shot("m2-qr-scanned");

      await t.caption("মেম্বারকে app লগইন দেওয়া", "Karim");
      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
      await t.type(`document.querySelector('input[type=search]')`, "Karim"); await t.sleep(1200);
      await t.press(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Karim'))?.querySelector('.row-actions button:last-child')`);
      if (!(await t.waitFor(`!!document.querySelector('.app-login')`, 20000))) throw new Error("the member form has no app login row");
      await t.sleep(800);
      if (await t.ev(`!!document.querySelector('.app-login-button')`)) {
        await t.shot("m2-applogin", `document.querySelector('.app-login-button')`);
        await t.press(`document.querySelector('.app-login-button')`);
        await answered(t, `!!document.querySelector('.app-login .alert')`, "give app login");
        await t.shot("m2-applogin-sent", `document.querySelector('.app-login .alert')`);
      } else await t.shot("m2-applogin", `document.querySelector('.app-login')`);
      await t.press(t.byText(DIALOG, "Cancel")); await t.sleep(600);
    }
  },
  {
    name: "more-desk-money",
    title: "ঠ. Front desk: দরজার রং, freeze, upgrade, bKash কিস্তি, কাগজের হিসাব, ক্যাশ জমা",
    async run(t) {
      const limited = () => Promise.race([prepareFreezeRefund(), new Promise((_, no) => setTimeout(() => no(new Error("Blocks did not answer in 60 s")), 60000))]);
      const ready = await limited().catch(() => limited());
      await prepareCheckIn(); await prepareCash();
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await login(t, DESK);

      await t.caption("দরজায়: হলুদ আর লাল", "ছাড়ের দিন, মেয়াদ শেষ");
      await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.checkin-find')`); await t.sleep(800);
      await checkInByName(t, "Sumaiya");
      await t.shot("m3-yellow");
      await checkInByName(t, "Tanvir");
      await t.shot("x16-red-expired", t.byText(".checkin-result button", "Renew now"));

      if (ready.includes("Mehedi Hasan")) {
        await t.caption("পাস freeze", "Mehedi কিছুদিন আসবেন না");
        await openPasses(t, "Mehedi");
        await t.shot("m3-passes", t.byText(".member-pass button", "Freeze"));
        await t.press(t.byText(".member-pass button", "Freeze")); await t.waitFor(`!!document.querySelector('.member-pass-form')`, 15000); await t.sleep(800);
        await t.shot("m3-freeze-form", t.byText(".member-pass-form button", "Check and save"));
        await t.press(t.byText(".member-pass-form button", "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`, 15000); await t.sleep(600);
        await t.shot("m3-freeze-confirm", t.byText(".sell-confirm button", "Yes, freeze"));
        await t.press(t.byText(".sell-confirm button", "Yes, freeze"));
        await answered(t, `!!document.querySelector('.member-passes > .alert')`, "freeze");
        await t.shot("m3-frozen", `document.querySelector('.member-pass.is-frozen')`);
        await t.press(t.byText(DIALOG, "Close")); await t.sleep(800);
        await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.checkin-find')`);
        await checkInByName(t, "Mehedi");
        await t.shot("x17-frozen-checkin");
      }
      if (ready.includes("Sadia Islam")) {
        await t.caption("বড় পাসে upgrade", "Sadia");
        await openPasses(t, "Sadia");
        await t.press(t.byText(".member-pass button", "Upgrade")); await t.waitFor(`!!document.querySelector('.upgrade-price')`); await t.sleep(800);
        await t.shot("m3-upgrade", `document.querySelector('.upgrade-price')`);
        await t.press(t.byText(".member-pass-form button", "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`, 15000); await t.sleep(600);
        await t.press(t.byText(".sell-confirm button", "Yes, upgrade"));
        await answered(t, `!!document.querySelector('.member-passes > .alert')`, "upgrade");
        await t.shot("m3-upgraded", `document.querySelector('.member-passes > .alert')`);
        await t.press(t.byText(DIALOG, "Close")); await t.sleep(800);
      }

      await t.caption("বকেয়া, আর bKash-এ কিস্তি", "TrxID লিখে রাখা");
      const trx = ("BK" + Date.now().toString(36)).toUpperCase().slice(0, 10);
      const pay = await takePayment(t, 300, async () => {
        await t.press(t.byText(".method-options button", "bKash")); await t.sleep(500);
        await t.type(`document.querySelector('.method-trx input')`, trx);
      });
      await t.ev(`document.querySelector('.payments-sub')?.scrollIntoView({ block: "start" }), 1`); await t.sleep(600);
      await t.shot("m3-dues", t.byText("button", "Take payment"));
      await pay.open();
      await t.shot("m3-bkash-form", t.byText(DIALOG, "Check and save"));
      await t.press(t.byText(DIALOG, "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.sleep(600);
      await t.shot("m3-bkash-confirm", t.byText(".sell-confirm button", "Yes, save"));
      await t.press(t.byText(".sell-confirm button", "Yes, save"));
      await answered(t, PAID, "bKash payment");
      if (await t.ev(`document.body.innerText.includes('Receipt R-')`)) await t.shot("m3-bkash-receipt");
      await closeIfOpen(t); await t.sleep(800);
      await t.shot("m3-bkash-row", `[...document.querySelectorAll('.payments-day tr')].find(r => r.textContent.includes(${JSON.stringify(trx)}))`);
      await pay.open();
      await t.press(t.byText(DIALOG, "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.sleep(500);
      await t.press(t.byText(".sell-confirm button", "Yes, save"));
      if (!(await t.waitFor(`!!document.querySelector('.alert-error')`, 150000))) throw new Error("a repeated TrxID was not refused");
      await t.sleep(600);
      await t.shot("x14-same-trx", `document.querySelector('.alert-error')`);
      await t.press(t.byText(DIALOG, "Cancel")); await t.sleep(800);

      await t.caption("নেট ছিল না: কাগজের হিসাব পরে তোলা", "গতকাল সন্ধ্যা");
      await prepareCash();
      const y = new Date(Date.now() - 86_400_000); const pad = (n) => String(n).padStart(2, "0");
      const yLocal = `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}T18:30`;
      const paper = async (scope) => { await t.ev(`${scope}.querySelector('.paper-date input[type=checkbox]')?.click(), 1`); await t.sleep(500); await setDate(t, `${scope}.querySelector('.paper-date input[type=datetime-local]')`, yLocal); await t.sleep(600); };
      await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.checkin-find')`);
      if (await t.ev(`!!document.querySelector('.checkin-result')`)) { await t.press(t.byText(".checkin-result button", "Next member")); await t.sleep(600); }
      await paper("document");
      await t.shot("m3-paper-checkin", `document.querySelector('.paper-row')`);
      await checkInByName(t, "Sumaiya");
      await t.shot("m3-paper-checked");
      await t.ev(`document.querySelector('.paper-date input[type=checkbox]')?.click(), 1`);
      const late = await takePayment(t, 200, () => paper("document.querySelector('.modal, [role=dialog]')"));
      await late.open();
      await t.press(t.byText(DIALOG, "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.sleep(600);
      await t.shot("m3-paper-payment", `document.querySelector('.sell-confirm .paper-note')`);
      await t.press(t.byText(".sell-confirm button", "Yes, save"));
      await answered(t, PAID, "paper payment");
      await closeIfOpen(t);
      await setDate(t, `document.querySelector('.payments-day-bar input[type=date]')`, yLocal.slice(0, 10)); await t.sleep(1500);
      await t.shot("m3-paper-later", t.byText(".payments-day .pill", "Entered later"));

      await t.caption("দিনের শেষে ক্যাশ জমা", "গুনে লেখা");
      await t.menu("Cash", "/cash"); await t.waitFor(`!!document.querySelector('.cash-close')`); await t.sleep(1500);
      await t.shot("m3-cash", `document.querySelector('.cash-close input[type=number]')`);
      const expected = Number(String(await t.ev(`document.querySelector('.cash-expected b')?.textContent ?? "0"`)).replace(/\D/g, ""));
      await t.type(`document.querySelector('.cash-close input[type=number]')`, String(Math.max(0, expected - 100))); await t.sleep(800);
      await t.type(`document.querySelector('.cash-close input:not([type=number])')`, "Gave 100 taka extra change by mistake"); await t.sleep(600);
      await t.shot("m3-cash-short", `document.querySelector('.cash-close .form-actions .primary-button')`);
      await t.press(`document.querySelector('.cash-close .form-actions .primary-button')`); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.sleep(600);
      await t.shot("m3-cash-confirm", t.byText(".sell-confirm button", "Yes, close"));
      await t.press(t.byText(".sell-confirm button", "Yes, close"));
      await answered(t, `document.body.innerText.includes('Cash closed')`, "cash close", 60000);
      await t.shot("m3-cash-closed");
      await t.menu("Payments", "/payments"); await t.waitFor(`!!document.querySelector('.payments-day')`); await t.sleep(1500);
      await t.shot("m3-locked", t.byText(".payments-day span", "Locked"));
      await logout(t, "m3-logout");
    }
  },
  {
    name: "more-member",
    title: "ড. মেম্বার নিজের পাতা: নিজের পাস, লাইনে দাঁড়ানো, বাতিল, ইমেইলে রসিদ",
    async run(t) {
      const prep = await prepareMemberPortal();
      const [tomorrow, soon] = prep.sessions;
      if (await t.ev(`!!document.querySelector('.brand-studio, .portal')`)) await logout(t);
      await t.caption("মেম্বার Nusrat লগইন", MEMBER);
      await login(t, MEMBER, "m4-login");
      if (!(await t.waitFor(`location.pathname === "/me" && !!document.querySelector('.portal-section')`, 120000))) throw new Error("the member page did not open");
      await t.sleep(1500);
      await t.shot("m4-portal", `document.querySelector('.portal-cards')`);
      const card = (id) => `document.querySelector('.portal-class[data-session-id="${id}"]')`;
      if (!(await t.waitFor(`!!${card(tomorrow.id)}`, 60000))) throw new Error("tomorrow's class is not on the member page");
      await t.press(`${card(tomorrow.id)}.querySelector('.primary-button')`); await t.waitFor(`!!document.querySelector('.portal-confirm')`); await t.sleep(600);
      await t.press(t.byText(".portal-confirm button", "Yes, book"));
      await answered(t, `(${card(tomorrow.id)}?.textContent ?? "").includes("You're in")`, "book tomorrow");
      await t.caption("ভরা ক্লাসে লাইন", "");
      await t.shot("m4-full-class", `${card(soon.id)}.querySelector('.primary-button')`);
      await t.press(`${card(soon.id)}.querySelector('.primary-button')`); await t.waitFor(`!!document.querySelector('.portal-confirm')`); await t.sleep(600);
      await t.press(t.byText(".portal-confirm button", "Yes, book"));
      await answered(t, `(${card(soon.id)}?.textContent ?? "").includes("in line")`, "waitlist");
      await t.shot("m4-in-line", card(soon.id));
      await t.caption("যেতে না পারলে বাতিল", "");
      await t.press(`${card(tomorrow.id)}.querySelector('.link-button')`); await t.waitFor(`!!document.querySelector('.portal-confirm')`); await t.sleep(800);
      await t.shot("m4-cancel", `document.querySelector('.portal-confirm .danger')`);
      await t.press(`document.querySelector('.portal-confirm .danger')`);
      await answered(t, `document.body.innerText.includes("visit is back")`, "cancel");
      await t.shot("m4-cancelled", `document.querySelector('.portal-main .alert')`);
      await logout(t, "m4-logout");
      await t.caption("মেম্বারের ইমেইলে রসিদ আর বার্তা", "pulse-nusrat@yopmail.com");
      await t.ev(`(location.href = "https://yopmail.com/?pulse-nusrat", 1)`); await t.sleep(8000);
      await t.shot("m4-inbox");
      await t.go("/login", `!!document.querySelector("input[type=email]")`);
    }
  },
  {
    name: "more-owner-money",
    title: "ঢ. মালিক: টাকা ফেরত, ভুল টাকা বাতিল, হারিয়ে যাওয়া মেম্বার, বার্তা, রিপোর্ট নামানো",
    async run(t) {
      await prepareRoad(); await prepareMessages().catch(() => undefined);
      await t.caption("মালিক আবার লগইন", OWNER);
      await login(t, OWNER, "m5-login");
      await t.waitFor(`!!document.querySelector('.today-numbers')`, 60000); await t.sleep(2000);
      await t.shot("m5-today", `document.querySelector('.today-numbers')`);
      if (await t.waitFor(`(document.querySelector('.at-risk')?.textContent ?? "").includes("Rumana")`, 90000)) {
        await t.sleep(600); await t.shot("m5-at-risk", `document.querySelector('.at-risk')`);
      }
      await t.caption("মেম্বারদের বার্তা: এখনই পাঠানো", "রসিদ, মেয়াদ শেষ, বকেয়া");
      await t.go("/", `!!document.querySelector('.messages')`); await t.sleep(1200);
      await t.shot("m5-messages", t.byText(".messages button", "Send reminders now"));
      await t.press(t.byText(".messages button", "Send reminders now"));
      if (await t.waitFor(`!!document.querySelector('.messages-result')`, 150000)) { await t.sleep(800); await t.shot("m5-messages-sent", `document.querySelector('.messages-result')`); }
      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
      await t.type(`document.querySelector('input[type=search]')`, "Rumana"); await t.sleep(1500);
      await t.shot("m5-road", `[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Rumana'))?.querySelector('.road-pill')`);

      await t.caption("টাকা ফেরত: শুধু মালিক", "Imran অন্য শহরে যাচ্ছেন");
      await openPasses(t, "Imran");
      if (await t.ev(`!!${t.byText(".member-pass button", "Refund")}`)) {
        await t.press(t.byText(".member-pass button", "Refund")); await t.waitFor(`!!document.querySelector('.member-pass-form')`); await t.sleep(600);
        await t.type(`document.querySelector('.member-pass-form input[type=number]')`, "500");
        await t.type(`document.querySelectorAll('.member-pass-form input:not([type=number]):not([type=checkbox])')[0]`, "Moving to Chattogram");
        await t.ev(`document.querySelector('.member-pass-form input[type=checkbox]')?.click(), 1`); await t.sleep(600);
        await t.shot("m5-refund-form", t.byText(".member-pass-form button", "Check and save"));
        await t.press(t.byText(".member-pass-form button", "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`, 15000); await t.sleep(600);
        await t.press(t.byText(".sell-confirm button", "Yes, refund"));
        await answered(t, `!!document.querySelector('.member-passes > .alert')`, "refund");
        await t.shot("m5-refunded", `document.querySelector('.member-pass.is-cancelled')`);
      }
      await t.press(t.byText(DIALOG, "Close")); await t.sleep(800);
      await t.menu("Payments", "/payments"); await t.waitFor(`!!document.querySelector('.payments-day')`); await t.sleep(1500);
      await t.shot("m5-refund-row", `document.querySelector('.refund-amount')?.closest('tr')`);

      await t.caption("ভুল টাকা: মোছা যায় না, কারণ লিখে বাতিল", "");
      await prepareCash();
      const pay = await takePayment(t, 500);
      await pay.open();
      await t.press(t.byText(DIALOG, "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.sleep(500);
      await t.press(t.byText(".sell-confirm button", "Yes, save"));
      await answered(t, PAID, "instalment");
      await closeIfOpen(t); await t.sleep(800);
      await t.ev(`window.scrollTo({ top: 0 }), 1`);
      await t.press(t.byText("button", "Void")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(600);
      await fill(t, "Reason", "Entered by mistake");
      const voidGo = `[...document.querySelectorAll('.form-actions button.primary-button')].pop()`;
      await t.shot("m5-void", voidGo);
      await t.press(voidGo); await t.waitFor(`!document.querySelector('[role=dialog], .modal')`, 60000); await t.sleep(1500);
      await t.shot("m5-voided", `document.querySelector('.voided')?.closest('tr')`);

      await t.caption("রিপোর্ট আর সব ডেটা নামানো", "");
      await t.menu("Reports", "/reports"); await t.waitFor(`!!document.querySelector('.reports-tiles')`); await t.sleep(1500);
      await t.press(t.byText(".segmented button", "Month")); await t.sleep(1500);
      await t.shot("m5-reports-month", `document.querySelectorAll('.reports-grid > div')[1]`);
      await t.ev(`document.querySelector('.reports-export')?.scrollIntoView({ block: "center" }), 1`); await t.sleep(600);
      await t.shot("m5-export", t.byText(".reports-export button", "Export all"));
      await t.press(t.byText(".reports-export button", "Export all"));
      await t.waitFor(`!!document.querySelector('.reports-export .alert')`, 60000); await t.sleep(1200);
      await t.shot("m5-exported", `document.querySelector('.reports-export .alert')`);
      await t.menu("Activity", "/activity"); await t.waitFor(`!!document.querySelector('.activity-filters')`); await t.sleep(2000);
      await t.shot("m5-activity", `[...document.querySelectorAll('.activity-what')].find(e => e.textContent.includes('Exported data'))`);
    }
  },
  {
    name: "more-class-day",
    title: "ণ. ক্লাসের দিন: চেক-ইন, বুকিং ছাড়া walk-in, স্টুডিওর ক্লাস বাতিল",
    async run(t) {
      const prep = await prepareAttendance();
      await setStudioType("studio");
      try {
        if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await login(t, OWNER);
        await classMode(t);
        const open = async (id) => {
          await t.menu("Schedule", "/schedule");
          const c = `document.querySelector('[data-session-id="${id}"]')`;
          // The week starts on Monday: on a Sunday, tomorrow's class is on next week's page.
          if (!(await t.waitFor(`!!${c}`, 30000))) { await t.press(`document.querySelector('[aria-label="Next week"]')`); await t.sleep(1500); }
          if (!(await t.waitFor(`!!${c}`, 90000))) throw new Error("the demo class is not on the schedule");
          await t.press(c); await t.waitFor(`!!document.querySelector('.bookings')`, 30000); await t.sleep(1500);
        };
        await t.caption("ক্লাস ২০ মিনিট পরে: চেক-ইন খোলা", "Nusrat বুক করা");
        await open(prep.nowSession.id);
        const nusrat = `[...document.querySelectorAll('.booking-row')].find(r => r.textContent.includes('Nusrat'))`;
        await t.shot("m6-class-list", `${nusrat}?.querySelector('.attend-button')`);
        await t.press(`${nusrat}?.querySelector('.attend-button')`);
        await answered(t, `(document.querySelector('.bookings .alert')?.textContent ?? "").includes("checked in")`, "check in Nusrat");
        await t.shot("m6-checked-in", nusrat);
        await t.caption("বুকিং ছাড়া Lamia এলেন: walk-in", "");
        await t.type(`document.querySelector('.booking-add input[type=search]')`, "Lamia"); await t.sleep(1200);
        const lamia = `[...document.querySelectorAll('.booking-add .sell-matches button')].find(b => b.textContent.includes('Lamia'))`;
        await t.shot("m6-walkin", lamia);
        await t.press(lamia);
        await answered(t, `(document.querySelector('.bookings .alert')?.textContent ?? "").includes("checked in")`, "walk-in Lamia");
        await t.shot("m6-walked-in", `document.querySelector('.booking-list')`);
        await t.press(t.byText(DIALOG, "Close")); await t.sleep(800);

        await t.caption("স্টুডিও নিজে ক্লাস বাতিল করলে", "সবার ক্রেডিট ফেরত, email");
        await open(prep.sessions[0].id);
        await t.type(`document.querySelector('.booking-add input[type=search]')`, "Mim"); await t.sleep(1200);
        await t.press(`[...document.querySelectorAll('.booking-add .sell-matches button')].find(b => b.textContent.includes('Mim'))`);
        await answered(t, `!!document.querySelector('.bookings .alert')`, "book Mim");
        await t.shot("m6-cancel-class", `document.querySelector('.modal-actions .danger')`);
        await t.press(`document.querySelector('.modal-actions .danger')`);
        const box = `[...document.querySelectorAll('.modal .alert, [role=dialog] .alert')].find(a => a.textContent.includes("credits returned"))`;
        if (!(await t.waitFor(`!!${box}`, 150000))) throw new Error("the class cancel did not report returned credits");
        await t.sleep(800);
        await t.shot("x19-class-cancelled", box);
        await t.press(t.byText(DIALOG, "Close")); await t.sleep(800);
      } finally { await setStudioType("gym").catch(() => undefined); }
    }
  },
  {
    name: "more-everyone",
    title: "ত. সবার জন্য: Undo আর ঝুড়ি, সহজ/বিস্তারিত, সাহায্য, বাংলা, WhatsApp, shortcut, প্রোফাইল, সব ডিভাইস থেকে লগআউট",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await login(t, OWNER);
      await t.go("/", `!!document.querySelector('.today')`); await t.sleep(1500);
      const remove = async (name) => {
        await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
        await t.type(`document.querySelector('input[type=search]')`, name); await t.sleep(1200);
        await t.press(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes(${JSON.stringify(name)}))?.querySelector('.row-actions button:last-child')`);
        await t.waitFor(`!!document.querySelector('.remove-button')`); await t.sleep(800);
      };
      await t.caption("ভুল করে সরালে: ৮ সেকেন্ডের Undo", "Shakil");
      await remove("Shakil");
      await t.shot("m7-remove", `document.querySelector('.remove-button')`);
      await t.press(`document.querySelector('.remove-button')`);
      if (!(await t.waitFor(`!!document.querySelector('.undo-bar')`, 60000))) throw new Error("the Undo bar did not appear");
      await t.shot("m7-undo", `document.querySelector('.undo-bar .undo-button')`);
      await t.press(`document.querySelector('.undo-bar .undo-button')`); await t.waitFor(`!document.querySelector('.undo-bar')`, 60000); await t.sleep(1500);
      await t.caption("৩০ দিনের ঝুড়ি (Bin)", "Rakib");
      await remove("Rakib");
      await t.press(`document.querySelector('.remove-button')`); await t.waitFor(`!!document.querySelector('.undo-bar')`, 60000); await t.sleep(9500);
      await t.menu("Bin", "/bin"); await t.waitFor(`[...document.querySelectorAll('tr')].some(r => r.textContent.includes('Rakib'))`, 30000); await t.sleep(800);
      const binRow = `[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Rakib'))`;
      await t.shot("m7-bin", `${binRow}?.querySelector('button')`);
      await t.press(`${binRow}?.querySelector('button')`); await t.waitFor(`!${binRow}`, 60000); await t.sleep(800);

      await t.caption("সহজ আর বিস্তারিত দেখা", "");
      await t.menu("Members", "/members"); await t.waitFor(`document.querySelectorAll('tbody tr').length > 0`, 60000);
      const mode = () => t.ev(`document.querySelector('.view-switch')?.classList.contains('detailed') ? "detailed" : "simple"`);
      if ((await mode()) === "detailed") { await t.press(`document.querySelector('.view-switch')`); await t.sleep(900); }
      await t.shot("m7-simple", `document.querySelector('.view-switch')`);
      await t.press(`document.querySelector('.view-switch')`); await t.sleep(1200);
      await t.shot("m7-detailed", `document.querySelector('.members-bar')`);
      await t.press(`document.querySelector('.view-switch')`); await t.sleep(800);

      await t.caption("প্রতিটা পাতায় ? সাহায্য", "");
      await t.go("/", `!!document.querySelector('.today')`); await t.sleep(1200);
      await t.press(`document.querySelector('.help-button')`); await t.waitFor(`!!document.querySelector('.help-panel')`); await t.sleep(600);
      await t.shot("m7-help", `document.querySelector('.help-panel')`);
      await t.press(`document.querySelector('.help-button')`); await t.sleep(600);
      await t.caption("app-এর ভেতরে বাংলা", "");
      await t.ev(`localStorage.setItem("blocks-app:language", "bn-BD"), 1`); await t.go("/", `!!document.querySelector('.today')`); await t.sleep(2500);
      await t.shot("m7-bangla");
      await t.ev(`localStorage.setItem("blocks-app:language", "en-US"), 1`); await t.go("/payments", `!!document.querySelector('.payments-day')`); await t.sleep(1500);
      await t.caption("WhatsApp-এ সাহায্য", "");
      await t.press(`document.querySelector('.wa-help-button')`); await t.waitFor(`!!document.querySelector('.wa-help-panel')`); await t.sleep(600);
      await t.shot("m7-whatsapp", `document.querySelector('.wa-help-go')`);
      await t.key("Escape"); await t.sleep(600);
      await t.caption("Keyboard shortcut", "? চাপলে তালিকা");
      await t.ev(`document.activeElement?.blur?.(), 1`); await t.key("?"); await t.waitFor(`!!document.querySelector('.shortcut-list')`); await t.sleep(600);
      await t.shot("m7-shortcuts", `document.querySelector('.shortcut-list')`);
      await t.key("Escape"); await t.sleep(600);
      await t.caption("নিজের প্রোফাইল", "");
      await t.go("/profile", `!!document.querySelector('.profile-card h3')`); await t.sleep(1500);
      await t.shot("m7-profile", `document.querySelector('.profile-card')`);

      // Back to how the demo studio was: the members this part added are archived.
      await t.ev(`(async () => {
        const { stores } = await import("/src/features/studio/model.ts");
        const phones = ${JSON.stringify(SAMPLE_PHONES)};
        const added = (await stores.member.listAll("demo-flow-fitness")).filter((m) => m.status !== "archived" && (phones.includes(m.phone) || m.fullName === ${JSON.stringify(PHOTO_MEMBER)}));
        const ids = new Set(added.map((m) => m.itemId));
        for (const p of await stores.memberPass.listAll("demo-flow-fitness")) if (ids.has(p.memberId) && p.status !== "archived") await stores.memberPass.update(p.itemId, { status: "archived" });
        for (const m of added) await stores.member.update(m.itemId, { status: "archived" });
        return 1;
      })()`);
      await logout(t, "m7-logout");

      await t.caption("ফোন হারালে: সব ডিভাইস থেকে লগআউট", INSTRUCTOR);
      await login(t, INSTRUCTOR, "m7-coach-login");
      await t.press(`document.querySelector('.user-menu-trigger')`); await t.sleep(900);
      const all = t.byText("[role=menuitem]", "Log out on all devices");
      await t.shot("m7-logout-all", all);
      await t.press(all);
      if (!(await t.waitFor(`location.pathname === "/login" && document.body.innerText.includes("logged out on all devices")`, 60000))) throw new Error("no 'logged out on all devices' message");
      await t.sleep(800);
      await t.shot("m7-logged-out-all", `document.querySelector('.alert')`);
    }
  },
  {
    name: "more-checkin-flow",
    title: "ত. চেক-ইন, শুরু থেকে শেষ: পাস ছাড়া লাল, পাস কিনে সবুজ, আবার এলে, হলুদ, লাল, তালিকা",
    async run(t) {
      await prepareCheckIn();
      const NEW = { name: `Rafi Ahmed ${stamp.slice(-4)}`, phone: `018${stamp.slice(-8)}` };
      const search = `document.querySelector('.checkin-search input')`;
      const match = `document.querySelector('.sell-matches button')`;
      const typeAt = async (name) => {
        if (await t.ev(`!!document.querySelector('.checkin-result')`)) { await t.press(t.byText(".checkin-result button", "Next member")); await t.sleep(700); }
        await t.type(search, name); await t.waitFor(`!!${match}`, 20000); await t.sleep(700);
      };
      const tap = async (label) => { await t.press(match); await answered(t, `!!document.querySelector('.checkin-result[class*="is-"]')`, label); await t.sleep(600); };
      const toCheckIn = async () => { await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.checkin-find')`); await t.sleep(900); };

      if (await t.ev(`!!document.querySelector('.brand-studio')`)) await logout(t);
      await t.caption("রিসেপশন লগইন", DESK);
      await login(t, DESK, "ck-d00-login");
      await toCheckIn();
      await t.shot("ck-d01-checkin-empty", search);

      await t.caption("নতুন মেম্বার এলেন, পাস নেই", NEW.name);
      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('main')`); await t.sleep(1000);
      await t.press(t.byText("button", "Add member")); await t.waitFor(`!!document.querySelector('.modal')`); await t.sleep(700);
      await fill(t, "Full name", NEW.name); await fill(t, "Phone", NEW.phone);
      const saveMember = t.byText(".form-actions button", "Save");
      await t.shot("ck-d02-add-member", saveMember);
      await t.press(saveMember); await t.waitFor(`!document.querySelector('.modal')`, 30000); await t.sleep(1500);
      await t.shot("ck-d03-member-saved", `[...document.querySelectorAll('tr')].find(r => r.textContent.includes(${JSON.stringify(NEW.name)}))`);

      await t.caption("পাস ছাড়া দরজায়", "app নিজে দেখে: পাস নেই");
      await toCheckIn();
      await typeAt(NEW.name);
      await t.shot("ck-d04-typed", match);
      await tap("no pass");
      await t.shot("ck-d05-red-nopass");

      await t.caption("পাস বিক্রি", NEW.name);
      await t.menu("Sell", "/sell"); await t.waitFor(`!!document.querySelector('.sell-step input')`); await t.sleep(900);
      await t.type(`document.querySelector('.sell-step input')`, NEW.name); await t.waitFor(`!!document.querySelector('.sell-matches button')`, 20000);
      await t.press(`document.querySelector('.sell-matches button')`); await t.waitFor(`!!document.querySelector('.sell-pass')`, 20000); await t.sleep(800);
      await t.press(`document.querySelector('.sell-pass')`); await t.waitFor(`!!document.querySelector('.sell-total')`, 20000); await t.sleep(800);
      const check = t.byText("button", "Check and save");
      await t.shot("ck-d06-sell", check);
      await t.press(check); await t.waitFor(`!!document.querySelector('.sell-confirm')`, 20000); await t.sleep(600);
      const yes = t.byText(".sell-confirm button", "Yes, save");
      await t.shot("ck-d07-sell-confirm", yes);
      await t.press(yes);
      if (!(await t.waitFor(`!!document.querySelector('.sell-done')`, 60000))) throw new Error("the sale did not finish");
      await t.sleep(1000);
      await t.shot("ck-d08-sold");

      await t.caption("পাস কেনার পর আবার দরজায়", "এবার সবুজ");
      await toCheckIn();
      await typeAt(NEW.name);
      await t.shot("ck-d09-typed", match);
      await tap("green");
      await t.shot("ck-d10-green");

      await t.caption("একই দিনে আবার চাপ দিলে", "দুবার গোনা হয় না");
      await typeAt(NEW.name);
      await t.shot("ck-d11-typed-again", match);
      await tap("already");
      await t.shot("ck-d12-already");

      await t.caption("পাস কাল শেষ হয়েছে, ছাড়ের দিন চলছে", "Sumaiya");
      await typeAt("Sumaiya");
      await t.shot("ck-d13-typed-yellow", match);
      await tap("yellow");
      await t.shot("ck-d14-yellow");

      await t.caption("পাস ১০ দিন আগে শেষ", "Tanvir");
      await typeAt("Tanvir");
      await t.shot("ck-d15-typed-red", match);
      await tap("red");
      await t.shot("ck-d16-red-expired", t.byText(".checkin-result button", "Renew now"));

      await t.caption("আজকের তালিকা", "In আর Turned away");
      await t.press(t.byText(".checkin-result button", "Next member")); await t.sleep(900);
      await t.ev(`(document.querySelector('.checkin-list')?.scrollIntoView({ block: "center" }), 1)`); await t.sleep(900);
      await t.shot("ck-d17-list");
      await logout(t);

      await t.caption("Instructor: দরজার চেক-ইন তাঁর কাজ না", INSTRUCTOR);
      await login(t, INSTRUCTOR, "ck-i00-login");
      await t.sleep(1500);
      await t.shot("ck-i01-menu", `document.querySelector('nav, aside')`);
      await t.go("/check-in", `!!document.querySelector('main')`); await t.sleep(2500);
      await t.shot("ck-i02-no-checkin");
      await logout(t);

      await t.caption("মালিক দেখেন কে এলেন", OWNER);
      await login(t, OWNER, "ck-o00-login");
      await t.waitFor(`!!document.querySelector('.today-numbers')`, 60000); await t.sleep(2500);
      await t.shot("ck-o01-today", `document.querySelector('.today-numbers')`);
      await toCheckIn();
      await t.ev(`(document.querySelector('.checkin-list')?.scrollIntoView({ block: "center" }), 1)`); await t.sleep(900);
      await t.shot("ck-o02-list");
    }
  }
];
