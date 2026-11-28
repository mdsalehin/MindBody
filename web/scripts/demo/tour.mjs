// The business walkthrough (npm run demo -- --tour --shots <folder>): a brand-new studio from the
// Admin's first email to the owner's reports, with one screenshot per meaningful step. Every login
// is a real account: the owner, front desk, instructor and member are new yopmail inboxes each run
// (public test inboxes, made-up people), and each sets the same demo password on Blocks' own page.
// --edge plays the edge cases on the existing demo studio with the existing test logins.
import { prepareBooking, prepareNoShow, prepareScheduleChecks, setStudioType } from "./prepare.mjs";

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
