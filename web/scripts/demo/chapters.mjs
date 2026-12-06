// The demo, one chapter per feature, in the order a visitor should see them.
// When a feature is built, add its chapter here, so `npm run demo` always shows everything.
//
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Each chapter gets `t` (see run.mjs): caption, go, press, type, pick, glow, menu, signIn,
// signOut, waitFor, pause, ev, byText, field.

import { MEMBER, prepareAttendance, prepareBooking, prepareMemberPortal, prepareCash, prepareCheckIn, prepareFreezeRefund, prepareMessages, prepareNoShow, bookingsOf, prepareQr, prepareRoad, prepareScheduleChecks, prepareJoin, prepareLastSeat, prepareStudioPage, setStudioType } from "./prepare.mjs";

const OWNER = "test-owner.pulse@example.com";
const DESK = "test-frontdesk.pulse@example.com";
const INSTRUCTOR = "test-instructor.pulse@example.com";
const ADMIN = "test-admin.pulse@example.com";
// Owner of "New Studio Demo" (studioId demo-new-studio), which the setup chapter resets to blank after each run.
const NEW_OWNER = "test-newowner.pulse@example.com";

export const chapters = [
  {
    name: "login",
    title: "লগইন",
    async run(t) {
      await t.go("/login", `!!document.querySelector("input[type=email]")`);
      await t.caption("এটা Pulse Studio-র নিজের লগইন পাতা", "বাঁদিকে সবুজ অংশ, ডানদিকে email আর password। ডিজাইন বোর্ড অনুযায়ী বানানো।"); await t.pause(5000);
      await t.caption("এক চাপে বাংলা", "উপরের 'বাংলা' বোতাম চাপলে পুরো পাতা বাংলায় বদলে যায়।"); await t.pause(1500);
      await t.press(t.byText(".login-lang button", "বাংলা")); await t.sleep(800); await t.redraw(); await t.pause(4500);
      await t.caption("আবার English", "App ইংরেজিতে শুরু হয়, বাংলা দ্বিতীয় ভাষা।");
      await t.press(t.byText(".login-lang button", "English")); await t.sleep(800); await t.redraw(); await t.pause(3000);

      // A made-up address, so the demo never adds a failed attempt to a real account
      // (Blocks locks an account for 5 minutes after 5 wrong passwords).
      await t.caption("ভুল password দিলে কী হয়?", "ইচ্ছা করে একটা ভুল email আর password লিখছি।");
      await t.type(`document.querySelector('input[type=email]')`, "someone@example.com");
      await t.type(`document.querySelector('#login-password')`, "wrong-password");
      await t.press(`document.querySelector('button[type=submit]')`);
      await t.waitFor(`!!document.querySelector('.alert')`); await t.redraw();
      await t.caption("পরিষ্কার লেখা আসে: email আর password মিলছে না", "কোনটা ভুল সেটা বলে না, যাতে বাইরের কেউ অনুমান করতে না পারে।", true); await t.pause(5000);
    }
  },
  {
    name: "forgot",
    title: "Password ভুলে গেলে",
    async run(t) {
      await t.go("/login", `!!document.querySelector("input[type=email]")`);
      await t.caption("Password ভুলে গেলে", "'Forgot password?' চাপলে email দেওয়ার পাতা আসে।"); await t.pause(1500);
      await t.press(`document.querySelector('.login-field-row a')`); await t.waitFor(`location.pathname === "/forgot-password"`); await t.sleep(800); await t.redraw(); await t.pause(3500);
      await t.type(`document.querySelector('input[type=email]')`, OWNER);
      await t.press(`document.querySelector('button[type=submit]')`);
      await t.waitFor(`document.body.innerText.includes('Check your email')`); await t.redraw();
      await t.caption("Blocks নতুন password-এর লিংক email-এ পাঠায়", "লিংকটা ১০ মিনিট কাজ করে। email না থাকলেও একই কথা বলে, যাতে কেউ খুঁজে বের করতে না পারে কার account আছে।", true); await t.pause(6000);
    }
  },
  {
    name: "owner",
    title: "Owner আর 'শুধু নিজের জিম'",
    async run(t) {
      await t.caption("এবার Owner হিসেবে লগইন: Nadia Akter, Flow Fitness জিমের মালিক", "ঠিক password দিচ্ছি।");
      await t.signIn(OWNER);
      await t.caption("Today পাতা: Owner-এর বাড়ি", "উপরে নিজের নাম, বাঁদিকের menu-তে জিমের নাম 'Flow Fitness'। Owner সব menu দেখেন।");
      await t.glow(`document.querySelector('.brand-studio')`); await t.pause(6500);
      await t.caption("Studio setup: জিমের তথ্য, শাখা আর রুম", "শুধু Flow Fitness-এর তথ্য দেখায়, অন্য জিমের কিছু না।");
      await t.menu("Studio setup", "/setup"); await t.pause(4000);
      await t.ev(`window.scrollTo({ top: 500, behavior: "smooth" }), 1`); await t.pause(3500);
      await t.ev(`window.scrollTo({ top: 0, behavior: "smooth" }), 1`); await t.pause(1200);
    }
  },
  {
    name: "staff",
    title: "স্টাফ invite আর বন্ধ/চালু",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("Staff পাতা: জিমের সব কর্মী", "কে কোন role-এ আছেন, চালু না বন্ধ, কে ক্লাস নিতে পারেন।");
      await t.menu("Staff", "/staff"); await t.waitFor(`!!document.querySelector('table')`); await t.pause(5500);

      const stamp = new Date().toISOString().slice(5, 16).replace(/[-T:]/g, "");
      const email = `pulse-coach-${stamp}@yopmail.com`;
      const row = `[...document.querySelectorAll('tr')].find(r => r.innerText.includes(${JSON.stringify(email)}))`;
      await t.caption("নতুন Instructor invite করা", "Owner 'Invite staff' চাপেন, তারপর নাম, email আর role দেন।");
      await t.press(t.byText("button", "Invite staff")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(800); await t.redraw(); await t.pause(2000);
      await t.type(`${t.field("Full name")}.querySelector('input')`, "Mou Instructor Demo");
      await t.type(`${t.field("Email")}.querySelector('input')`, email);
      await t.glow(`${t.field("Role")}.querySelector('select')`); await t.pause(800); await t.pick("Role", "instructor"); await t.pause(1500);
      await t.caption("Role-এর তালিকায় শুধু Front desk আর Instructor", "এখান থেকে Owner বানানো যায় না। নতুন Owner আসবেন শুধু Admin-এর হাত দিয়ে (ফেজ ৩)।", true); await t.pause(4500);
      await t.press(t.byText("button", "Send invite"));
      await t.waitFor(`document.body.innerText.includes('Invite sent to') || !!document.querySelector('.alert-error')`, 40000); await t.sleep(1500); await t.redraw();
      if (!(await t.ev(`document.body.innerText.includes('Invite sent to')`))) throw new Error("invite was not sent");
      await t.caption("Invite চলে গেছে, তালিকায় নতুন লাইন", `${email}-এ email গেছে। উনি লিংক থেকে নিজের password ঠিক করে ঢুকবেন।`);
      await t.glow(row); await t.pause(6000);

      await t.caption("কেউ চাকরি ছাড়লে: বন্ধ করা", "লাইনের পাওয়ার বোতাম চাপলে আগে নিশ্চিত হতে চায়।");
      await t.press(`${row}.querySelector('button[title]')`); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(800); await t.redraw(); await t.pause(4000);
      await t.press(`[...document.querySelectorAll('.form-actions button.primary-button')].pop()`);
      await t.waitFor(`${row}?.innerText.includes('Switched off')`, 30000); await t.sleep(800); await t.redraw();
      await t.caption("এখন 'Switched off': উনি আর লগইন করতে পারবেন না", "আগের কাজের হিসাব থেকে যায়।", true); await t.glow(row); await t.pause(4500);
      await t.caption("আবার চালু করা", "চালু করলে উনি password ঠিক করার একটা email-ও পান।");
      await t.press(`${row}.querySelector('button[title]')`); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(600); await t.redraw(); await t.pause(2500);
      await t.press(`[...document.querySelectorAll('.form-actions button.primary-button')].pop()`);
      await t.waitFor(`${row}?.innerText.includes('Active')`, 30000); await t.sleep(800); await t.redraw(); await t.glow(row); await t.pause(4000);
    }
  },
  {
    name: "members",
    title: "মেম্বার: খোঁজা, যোগ করা, Excel থেকে আনা",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      const stamp = new Date().toISOString().slice(5, 16).replace(/[-T:]/g, "");
      const newPhone = `0171${stamp.slice(-7)}`;
      await t.caption("Members পাতা: জিমের সব মেম্বার", "নম্বর, নাম, ছবি, ফোন, শাখা আর কবে ভর্তি।");
      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('table')`); await t.pause(5000);

      await t.caption("ফোনের শেষ ৪ সংখ্যা দিয়ে খোঁজা", "কাউন্টারে সবচেয়ে দ্রুত উপায়। বাংলা সংখ্যাও চলে।");
      await t.type(`document.querySelector('.members-bar input')`, "৪৫৬৭"); await t.pause(4500);
      await t.ev(`(() => { const el = document.querySelector('.members-bar input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ''); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`); await t.pause(1000);

      await t.caption("নতুন মেম্বার: নাম আর ফোন দিলেই হয়", "লগইন লাগে না। চাইলে ছবিও দেওয়া যায়।");
      await t.press(t.byText("button", "Add member")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(600); await t.redraw(); await t.pause(1500);
      await t.type(`${t.field("Full name")}.querySelector('input')`, `Demo Member ${stamp}`);
      await t.type(`${t.field("Phone")}.querySelector('input')`, newPhone);
      await t.press(t.byText(".form-actions button", "Save")); await t.waitFor(`!document.querySelector('[role=dialog], .modal')`); await t.sleep(1200); await t.redraw();
      await t.glow(`[...document.querySelectorAll('tr')].find(r => r.innerText.includes(${JSON.stringify(`Demo Member ${stamp}`)}))`); await t.pause(4000);

      await t.caption("একই ফোনে আবার যোগ করতে চাইলে?", "app থামিয়ে দেয় আর আগের মেম্বারকে খুলতে বলে। কেউ দুবার যোগ হন না।");
      await t.press(t.byText("button", "Add member")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(600); await t.redraw();
      await t.type(`${t.field("Full name")}.querySelector('input')`, "Someone Else");
      await t.type(`${t.field("Phone")}.querySelector('input')`, newPhone);
      await t.press(t.byText(".form-actions button", "Save")); await t.waitFor(`!!document.querySelector('.alert-warn')`); await t.redraw();
      await t.glow(`document.querySelector('.alert-warn')`); await t.pause(5500);
      await t.press(t.byText(".form-actions button", "Cancel")); await t.pause(1000);

      // A small file: one new member, one bad phone, and one phone that is already a member.
      const file = path.join(os.tmpdir(), `pulse-demo-members-${stamp}.csv`);
      fs.writeFileSync(file, `Full name,Phone,Email,Gender,Branch,Joined,Pass,Pass ends\r\nImported ${stamp},0181${stamp.slice(-7)},,female,,,,\r\nWrong Number,12345,,,,,,\r\nAlready Here,${newPhone},,,,,,\r\n`);
      await t.caption("Excel থেকে একসাথে অনেক মেম্বার", "Template নামিয়ে ভরে ফাইলটা দিলেই হয়।");
      await t.press(t.byText("button", "Import from Excel")); await t.waitFor(`!!document.querySelector('.import')`); await t.sleep(800); await t.redraw(); await t.pause(3500);
      await t.setFile(".import input[type=file]", file); await t.waitFor(`!!document.querySelector('.import-summary')`); await t.redraw();
      await t.caption("ভুল সারি লাল, কারণসহ", "১ জন তৈরি, ১ জন আগে থেকেই মেম্বার (বাদ), ১টা সারির ফোন নম্বর ভুল।", true);
      await t.glow(`document.querySelector('.import-bad')`); await t.pause(7000);
      await t.press(t.byText(".import button", "Import 1 members")); await t.waitFor(`!!document.querySelector('.import-result')`, 30000); await t.redraw(); await t.pause(4500);
      await t.press(t.byText(".import-result button", "Close")); await t.pause(1000);
      fs.rmSync(file, { force: true });

      // Back to how it was: archive the members this chapter added.
      await t.ev(`(async () => {
        const { stores } = await import("/src/features/studio/model.ts");
        for (const m of await stores.member.listAll("demo-flow-fitness")) if (/^(Demo Member|Imported) ${stamp}$/.test(m.fullName)) await stores.member.update(m.itemId, { status: "archived" });
        return 1;
      })()`);
    }
  },
  {
    name: "names",
    title: "বাংলায় লিখলেও ইংরেজি নাম খুঁজে পায়",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("নাম বাংলায় লিখুন বা ইংরেজিতে, দুটোই চলে", "\"রহিম\" লিখলে \"Rahim\" আসে; বানান একটু আলাদা হলেও চলে।");
      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
      await t.type(`document.querySelector('input[type=search]')`, "রহিম"); await t.sleep(1200); await t.redraw();
      if (!(await t.waitFor(`[...document.querySelectorAll('tr')].some(r => r.textContent.includes('Rahim'))`, 15000))) throw new Error("রহিম did not find Rahim");
      await t.glow(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Rahim'))`); await t.pause(5000);
      await t.caption("দরজাতেও একই: \"হোসেন\" লিখলে Karim Hossain", "", true);
      await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.checkin-search input')`);
      await t.type(`document.querySelector('.checkin-search input')`, "হোসেন"); await t.sleep(1200); await t.redraw();
      if (!(await t.waitFor(`[...document.querySelectorAll('.sell-matches button')].some(b => b.textContent.includes('Hossain'))`, 15000))) throw new Error("হোসেন did not find Hossain");
      await t.glow(`[...document.querySelectorAll('.sell-matches button')].find(b => b.textContent.includes('Hossain'))`); await t.pause(5000);
    }
  },
  {
    name: "passes",
    title: "পাস: মেম্বাররা যা কেনেন",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("Passes পাতা: জিম যত ধরনের পাস বিক্রি করে", "দাম, জিম না ক্লাস, কতবার, কত দিন, ভর্তি ফি, ইন্ট্রো অফার, freeze।");
      await t.menu("Passes", "/passes"); await t.waitFor(`!!document.querySelector('table')`); await t.pause(6000);
      await t.caption("একটা ফর্মেই সব ধরনের পাস", "এক দিনের, এক মাসের, তিন মাসের বা ১০ ক্লাসের প্যাক।");
      await t.press(t.byText("button", "New pass")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(600); await t.redraw(); await t.pause(2000);
      await t.type(`${t.field("Pass name")}.querySelector('input')`, "3 months");
      await t.type(`${t.field("Price (৳)")}.querySelector('input')`, "4000");
      await t.type(`${t.field("Valid for (days)")}.querySelector('input')`, "90");
      await t.glow(`document.querySelector('.modal .check-field, [role=dialog] .check-field')`); await t.pause(5000);
      await t.caption("পাস মোছা যায় না, শুধু 'বিক্রি বন্ধ'", "দাম বদলালে আগে বিক্রি হওয়া পাসের দাম বদলায় না। (এই ফর্ম save না করে বন্ধ করছি।)");
      await t.pause(5000);
      await t.press(t.byText(".form-actions button", "Cancel")); await t.pause(1500);
    }
  },
  {
    name: "import",
    title: "নমুনা Excel থেকে ১০ জন মেম্বার আনা",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      const file = new URL("../../../docs/demo/samples/sample-members-10.xlsx", import.meta.url).pathname;
      const phones = ["01711000101", "01711000102", "01811000103", "01911000104", "01611000105", "01511000106", "01711000107", "01311000108"].map((p) => `+88${p}`);
      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('table')`);
      await t.caption("নমুনা Excel ফাইল: ১০ জন", "৮ জন ঠিক (২ জনের পাস আর শেষের তারিখসহ), ১ জনের ফোন নম্বর ভুল, ১ জন (Rahim) আগে থেকেই মেম্বার।");
      await t.press(t.byText("button", "Import from Excel")); await t.waitFor(`!!document.querySelector('.import')`); await t.sleep(800); await t.redraw(); await t.pause(3000);
      await t.setFile(".import input[type=file]", file); await t.waitFor(`!!document.querySelector('.import-summary')`); await t.redraw();
      await t.caption("app ফাইলটা যাচাই করল", "৮ জন তৈরি, ১ জন আগে থেকেই মেম্বার (বাদ), ১টা সারি লাল কারণসহ।", true);
      await t.glow(`document.querySelector('.import-summary')`); await t.pause(4000);
      await t.glow(`document.querySelector('.import-bad')`); await t.pause(4000);
      const started = Date.now();
      await t.press(t.byText(".import button", "Import 8 members"));
      // Saving 8 members took 62 s on a slow Blocks day; wait up to 3 minutes, then say so.
      if (!(await t.waitFor(`!!document.querySelector('.import-result')`, 180000))) throw new Error("the import did not finish in 3 minutes");
      const seconds = Math.round((Date.now() - started) / 100) / 10;
      await t.redraw();
      await t.caption(`৮ জন save হলো, ${seconds} সেকেন্ডে`, "পাসসহ ২ জনের পাস আর মেয়াদও save হয়েছে।"); console.log(`    import took ${seconds} s`);
      await t.glow(`document.querySelector('.import-result')`); await t.pause(5000);
      await t.press(t.byText(".import-result button", "Close")); await t.pause(800);
      await t.caption("তালিকায় নতুন ৮ জন", ""); await t.pause(4000);

      // Back to how it was, so the file can be imported again next time.
      const counted = await t.ev(`(async () => {
        const { stores } = await import("/src/features/studio/model.ts");
        const phones = ${JSON.stringify(phones)};
        const added = (await stores.member.listAll("demo-flow-fitness")).filter((m) => phones.includes(m.phone) && m.status !== "archived");
        const ids = new Set(added.map((m) => m.itemId));
        let passes = 0;
        for (const p of await stores.memberPass.listAll("demo-flow-fitness")) if (ids.has(p.memberId) && p.status !== "archived") { await stores.memberPass.update(p.itemId, { status: "archived" }); passes++; }
        for (const m of added) await stores.member.update(m.itemId, { status: "archived" });
        return JSON.stringify({ members: added.length, passes });
      })()`);
      console.log(`    saved then archived: ${counted}`);
    }
  },
  {
    name: "classes",
    title: "রুটিন আর ছুটির দিন",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      const day = new Date(Date.UTC(2027, 0, 5)).toISOString().slice(0, 10);
      await t.caption("Studio setup-এ ছুটির দিন", "যেদিন জিম বন্ধ। জিম হলে চাইলে মেম্বারদের পাসে দিনটা যোগ হয়।");
      await t.menu("Studio setup", "/setup"); await t.waitFor(`!!document.querySelector('input[type=date]')`);
      await t.ev(`document.querySelector('input[type=date]').scrollIntoView({ block: "center" }), 1`); await t.pause(2500);
      await t.ev(`(() => { const el = document.querySelector('input[type=date]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(day)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
      await t.type(`${t.field("Reason")}.querySelector('input')`, "Demo holiday");
      await t.ev(`(() => { const box = [...document.querySelectorAll('.check-field input')].find(i => i.closest('label').textContent.includes("passes")); if (box && box.checked) box.click(); return 1; })()`);
      await t.press(`[...document.querySelectorAll('.inline-form')].pop().querySelector('button.primary-button')`);
      await t.waitFor(`document.body.innerText.includes('Demo holiday')`); await t.redraw(); await t.pause(3500);

      await t.caption("রুটিনে সেই দিন 'Closed' লেখা", "নতুন ক্লাস ওই দিন বাদ দেয়, server-ও ওই দিনে ক্লাস নেয় না।");
      await t.go("/schedule", `!!document.querySelector('.week-grid')`);
      for (let i = 0; i < 12 && !(await t.ev(`document.body.innerText.includes('Demo holiday')`)); i++) { await t.press(`document.querySelector('[aria-label="Next week"]')`); await t.sleep(700); }
      await t.redraw(); await t.glow(`document.querySelector('.holiday-tag')`); await t.pause(5000);

      const cancelledCard = `[...document.querySelectorAll('.session-card.cancelled')][0]`;
      if (await t.ev(`!!${cancelledCard}`)) {
        await t.caption("বাতিল ক্লাস ফেরানো যায়, শুধু শুরুর আগে", "server আবার মিলিয়ে দেখে জায়গাটা খালি কিনা।");
        await t.press(cancelledCard); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.redraw(); await t.pause(2500);
        await t.press(t.byText(".modal-actions button", "Restore")); await t.waitFor(`!document.querySelector('[role=dialog], .modal')`, 30000); await t.sleep(1500); await t.redraw();
        const restored = await t.waitFor(`!![...document.querySelectorAll('.session-card')].find(c => !c.classList.contains('cancelled'))`, 15000);
        console.log(`    restored: ${restored}`);
        await t.pause(3000);
        // Cancel it again so the check sessions stay cancelled.
        await t.press(`[...document.querySelectorAll('.session-card')].find(c => !c.classList.contains('cancelled'))`); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`);
        await t.press(t.byText(".modal-actions button", "Cancel this class")); await t.waitFor(`!document.querySelector('[role=dialog], .modal')`, 30000); await t.pause(1500);
      }
      await t.signOut(); await t.pause(1000);

      await t.caption("Instructor (Tania) একই রুটিন দেখলে", "শুধু নিজের ক্লাস, 'Add class' বোতাম নেই, বাতিল বা ফেরানোর বোতাম নেই।");
      await t.signIn(INSTRUCTOR);
      await t.go("/schedule", `!!document.querySelector('.week-grid')`);
      for (let i = 0; i < 12 && !(await t.ev(`document.body.innerText.includes('Demo holiday')`)); i++) { await t.press(`document.querySelector('[aria-label="Next week"]')`); await t.sleep(700); }
      const addVisible = await t.ev(`!![...document.querySelectorAll('button')].find(b => b.textContent.includes('Add class'))`);
      console.log(`    instructor sees Add class: ${addVisible}`);
      if (await t.ev(`!!document.querySelector('.session-card')`)) {
        await t.press(`document.querySelector('.session-card')`); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.redraw();
        console.log(`    instructor has change buttons: ${await t.ev(`!!document.querySelector('.modal-actions .primary-button')`)}`);
        await t.pause(3500);
        await t.press(t.byText(".modal-actions button", "Close"));
      }
      await t.pause(2000);
      await t.signOut();

      // Remove the demo holiday again.
      await t.signIn(OWNER);
      await t.ev(`(async () => {
        const { stores } = await import("/src/features/studio/model.ts");
        for (const h of await stores.holiday.listAll("demo-flow-fitness")) if (h.reason === "Demo holiday" && !h.isArchived) await stores.holiday.update(h.itemId, { isArchived: true });
        return 1;
      })()`);
    }
  },
  {
    name: "sell",
    title: "নগদে পাস বিক্রি",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("Sell pass: কাউন্টারে নগদে পাস বিক্রি", "প্রথমে মেম্বার খুঁজি: নাম বা ফোনের শেষ ৪ সংখ্যা।");
      await t.menu("Sell pass", "/sell"); await t.waitFor(`!!document.querySelector('.sell-step input')`); await t.pause(2500);
      await t.type(`document.querySelector('.sell-step input')`, "Farhana"); await t.waitFor(`!!document.querySelector('.sell-matches button')`); await t.pause(2000);
      await t.press(`document.querySelector('.sell-matches button')`); await t.waitFor(`!!document.querySelector('.sell-pass')`); await t.pause(1500);
      await t.caption("পাস বাছাই", "প্রথম পাস হলে ভর্তি ফি নিজে থেকে যোগ হয়; চাইলে কারণ লিখে মাফ করা যায়।");
      await t.press(t.byText(".sell-pass", "Monthly Gym")); await t.waitFor(`!!document.querySelector('.sell-total')`); await t.pause(4000);
      const total = await t.ev(`Number(document.querySelector('.sell-total b').textContent.replace(/[^0-9]/g, ''))`);
      if (total > 1000) {
        await t.caption("আজ আংশিক টাকা, বাকিটা পরে", `মোট ৳${total}; আজ ৳${total - 1000}, বাকি ৳1,000 এক সপ্তাহ পরে। পাস সাথে সাথে চালু।`);
        await t.type(`${t.field("Paid now (৳)")}.querySelector('input')`, String(total - 1000));
        const promised = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
        await t.waitFor(`!!document.querySelector('.sell input[type=date]')`);
        await t.ev(`(() => { const el = document.querySelector('.sell input[type=date]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(promised)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
        await t.pause(3000);
      }
      await t.press(t.byText("button", "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.redraw();
      await t.caption("Save-এর আগে এক লাইনে জিজ্ঞাসা: ঠিক আছে?", "নাম, ফোনের শেষ ৩ সংখ্যা, টাকা, পাস। ভুল হলে 'Edit'।");
      await t.glow(`document.querySelector('.sell-confirm')`); await t.pause(6000);
      await t.press(t.byText(".sell-confirm button", "Yes, save")); await t.waitFor(`!!document.querySelector('.sell-done')`, 40000); await t.redraw();
      await t.caption("রসিদ নম্বর আর নতুন মেয়াদ সাথে সাথে", "প্রতিটা বিক্রি পরের রসিদ নম্বর পায়, কাজের খাতায় লেখা থাকে। কেউ পরে বদলাতে পারে না।");
      await t.glow(`document.querySelector('.sell-done')`); await t.pause(7000);
    }
  },
  {
    name: "checkin",
    title: "দরজায় চেক-ইন: সবুজ, হলুদ, লাল",
    async run(t) {
      const ready = await prepareCheckIn().catch(() => []);
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      const find = async (text) => {
        if (await t.ev(`!!document.querySelector('.checkin-result')`)) { await t.press(t.byText(".checkin-result button", "Next member")); await t.sleep(600); }
        await t.type(`document.querySelector('.checkin-search input')`, text); await t.sleep(900); await t.redraw(); await t.pause(1500);
        await t.press(`document.querySelector('.sell-matches button')`);
        await t.waitFor(`!!document.querySelector('.checkin-result[class*="is-"]')`, 40000); await t.redraw();
        return t.ev(`[...document.querySelector('.checkin-result').classList].find(c => c.startsWith('is-'))`);
      };
      await t.caption("Check-in: ফোনের শেষ ৪ সংখ্যা দিয়ে এক চাপে", "মেম্বারের বড় ছবি দেখে মিলিয়ে নিন, যাতে কেউ অন্যের কার্ডে না ঢোকে।");
      await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.checkin-find')`); await t.pause(3000);

      let shown = await find("3420");
      await t.caption(shown === "is-ok" ? "সবুজ ✓ চেক-ইন হয়েছে" : "আজ আগেই এসেছেন", "Karim-এর মাসিক পাস চালু। কবে পর্যন্ত চলবে সেটাও দেখায়।", true); await t.pause(5000);
      shown = await find("3420");
      await t.caption("একই দিনে আবার এলে?", "\"আজ …-এ এসেছেন\" দেখায়, ভিজিট দুইবার গোনে না।", true); await t.pause(5000);

      if (ready.includes("Sumaiya Akter")) {
        shown = await find("Sumaiya");
        const said = {
          "is-grace": ["হলুদ: মেয়াদ গতকাল শেষ, কিন্তু ছাড়ের দিন চলছে", "ঢুকতে দেওয়া হলো, সাথে সতর্কতা: নবায়ন করতে বলুন।"],
          "is-already": ["Sumaiya আজ আগেই এসেছিলেন (ছাড়ের দিনে)", "তাই আবার গোনা হলো না। নতুন দিনে আবার চালালে হলুদ দেখাবে।"],
          "is-blocked": ["লাল: মেয়াদ শেষ", "এই স্টুডিওর ছাড়ের দিন পেরিয়ে গেছে, তাই ঢোকা হলো না।"]
        }[shown] ?? ["চেক-ইনের ফল", ""];
        await t.caption(said[0], said[1], true); await t.pause(5500);
      }
      if (ready.includes("Tanvir Ahmed")) {
        await find("Tanvir");
        await t.caption("লাল: মেয়াদ শেষ ১০ দিন আগে", "ঢোকা হলো না, কিন্তু এই চেষ্টাও তালিকায় থাকে। পাশে \"এখনই নবায়ন\" বোতাম।", true);
        await t.glow(t.byText(".checkin-result button", "Renew now")); await t.pause(5000);
        await t.press(t.byText(".checkin-result button", "Renew now")); await t.waitFor(`!!document.querySelector('.sell-member')`, 20000); await t.redraw();
        await t.caption("এক চাপে বিক্রির পাতায়, মেম্বার আগে থেকেই বাছা", "এখান থেকে পাস বেছে টাকা নিলেই নবায়ন হয়ে যায়।", true); await t.pause(5500);
        await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.checkin-find')`);
      }
      await t.ev(`document.querySelector('.checkin-list, .payments-sub')?.scrollIntoView({ block: "center", behavior: "smooth" }), 1`);
      await t.caption("আজকের তালিকা", "কে কখন এলেন: সবুজ ঢুকেছেন, হলুদ ছাড়ে, লাল ফেরত।", true); await t.pause(6000);
    }
  },
  {
    name: "freeze",
    title: "পাস freeze, upgrade আর টাকা ফেরত",
    async run(t) {
      // Demo data first; one retry, and the reason printed if Blocks still refuses.
      // A Blocks call that never answers must not hang the demo: 60 s per try.
      const limited = () => Promise.race([prepareFreezeRefund(), new Promise((_, no) => setTimeout(() => no(new Error("Blocks did not answer in 60 s")), 60000))]);
      const ready = await limited().catch(() => limited()).catch((e) => { console.log(`    demo data not ready: ${e?.message ?? e}`); return []; });
      if (ready.length === 0) { await t.caption("Demo-র ডেটা তৈরি হয়নি", "Blocks থেকে সাড়া আসেনি; একটু পরে আবার চালান।", true); await t.pause(4000); return; }
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      const openPasses = async (name) => {
        await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
        await t.type(`document.querySelector('input[type=search]')`, name); await t.sleep(900); await t.redraw();
        await t.press(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes(${JSON.stringify(name)}))?.querySelector('.row-actions button')`);
        await t.waitFor(`!!document.querySelector('.member-pass-list')`, 20000); await t.sleep(800); await t.redraw();
      };

      if (ready.includes("Mehedi Hasan")) {
        await t.caption("মেম্বার কিছুদিন আসতে পারবেন না? পাস freeze", "Members → মেম্বারের \"Passes\" → Freeze। যত দিন বন্ধ, মেয়াদ তত দিন বাড়ে।");
        await openPasses("Mehedi");
        await t.press(t.byText(".member-pass button", "Freeze"));
        if (!(await t.waitFor(`!!document.querySelector('.member-pass-form')`, 15000))) throw new Error(`the freeze form did not open; the dialog shows: ${await t.ev(`(document.querySelector('.modal')?.innerText ?? "no dialog").replace(/\\s+/g, " ").slice(0, 300)`)}`);
        await t.redraw(); await t.pause(2500);
        await t.press(t.byText(".member-pass-form button", "Check and save"));
        if (!(await t.waitFor(`!!document.querySelector('.sell-confirm')`, 15000))) throw new Error(`no confirm line; the form says: ${await t.ev(`(document.querySelector('.member-pass-form')?.innerText ?? "no form").replace(/\\s+/g, " ").slice(0, 300)`)}`);
        await t.redraw();
        await t.caption("Save-এর আগে এক লাইনে: কবে শেষ হতো, এখন কবে হবে", "পাসের ধরনে যত দিন আর যত ফি ঠিক করা, তার বাইরে যাওয়া যায় না।", true); await t.pause(5500);
        await t.press(t.byText(".sell-confirm button", "Yes, freeze")); if (!(await t.waitFor(`!!document.querySelector('.member-passes > .alert, .member-pass-form .alert-error')`, 150000))) throw new Error("no answer from the server in 2½ minutes");
        await t.sleep(1000); await t.redraw();
        { const err = await t.ev(`document.querySelector('.member-pass-form .alert-error')?.textContent ?? ""`); if (err) throw new Error(`the app said: ${err}`); }
        await t.glow(`document.querySelector('.member-pass.is-frozen')`);
        await t.caption("পাস এখন \"বন্ধ রাখা\", মেয়াদ বাড়ল", "ফি নগদে, আলাদা রসিদসহ।", true); await t.pause(5500);
        await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);

        await t.caption("বন্ধ থাকার সময় চেক-ইন?", "দরজায় খুঁজলে বলে দেয় কবে পর্যন্ত বন্ধ।");
        await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.checkin-find')`);
        await t.type(`document.querySelector('.checkin-search input')`, "Mehedi"); await t.sleep(900); await t.redraw();
        await t.press(`document.querySelector('.sell-matches button')`); await t.waitFor(`!!document.querySelector('.checkin-result[class*="is-"]')`, 40000); await t.redraw();
        await t.caption("চেক-ইন হলো না: পাস বন্ধ রাখা", "freeze শেষ হলে নিজে থেকেই আবার চলবে।", true); await t.pause(5500);
      }

      if (ready.includes("Sadia Islam")) {
        await t.caption("বড় পাসে যেতে চান? Upgrade", "বাকি দিনগুলোর জন্য শুধু দামের পার্থক্যটুকু নেওয়া হয়; মেয়াদ একই থাকে।");
        await openPasses("Sadia");
        await t.press(t.byText(".member-pass button", "Upgrade")); await t.waitFor(`!!document.querySelector('.upgrade-price')`); await t.redraw();
        await t.glow(`document.querySelector('.upgrade-price')`);
        await t.caption("কত দিন বাকি, কত পার্থক্য", "Monthly ৳1,500 থেকে Premium ৳2,400: দিনে ৳30 বেশি × বাকি দিন।", true); await t.pause(5500);
        await t.press(t.byText(".member-pass-form button", "Check and save"));
        if (!(await t.waitFor(`!!document.querySelector('.sell-confirm')`, 15000))) throw new Error(`no confirm line; the form says: ${await t.ev(`(document.querySelector('.member-pass-form')?.innerText ?? "no form").replace(/\n+/g, " | ").slice(0, 300)`)}`);
        await t.redraw(); await t.pause(3500);
        await t.press(t.byText(".sell-confirm button", "Yes, upgrade")); if (!(await t.waitFor(`!!document.querySelector('.member-passes > .alert, .member-pass-form .alert-error')`, 150000))) throw new Error("no answer from the server in 2½ minutes");
        await t.sleep(1000); await t.redraw();
        { const err = await t.ev(`document.querySelector('.member-pass-form .alert-error')?.textContent ?? ""`); if (err) throw new Error(`the app said: ${err}`); }
        await t.caption("Sadia এখন Premium-এ, রসিদসহ", "কাজের খাতায় লেখা: কোন পাস থেকে কোনটায়, কত দিনের পার্থক্য।", true); await t.pause(5500);
        await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);
      }

      if (ready.includes("Imran Kabir")) {
        await t.caption("টাকা ফেরত: শুধু Owner, কারণ লিখে", "Imran অন্য শহরে চলে যাচ্ছেন। ৳500 ফেরত, আর পাসটা আজই বন্ধ।");
        await openPasses("Imran");
        await t.press(t.byText(".member-pass button", "Refund")); await t.waitFor(`!!document.querySelector('.member-pass-form')`); await t.redraw();
        await t.type(`document.querySelector('.member-pass-form input[type=number]')`, "500");
        await t.type(`document.querySelectorAll('.member-pass-form input:not([type=number]):not([type=checkbox])')[0]`, "Moving to Chattogram");
        await t.ev(`document.querySelector('.member-pass-form input[type=checkbox]')?.click(), 1`); await t.sleep(600); await t.redraw(); await t.pause(2000);
        await t.press(t.byText(".member-pass-form button", "Check and save"));
        if (!(await t.waitFor(`!!document.querySelector('.sell-confirm')`, 15000))) throw new Error(`no confirm line; the form says: ${await t.ev(`(document.querySelector('.member-pass-form')?.innerText ?? "no form").replace(/\n+/g, " | ").slice(0, 300)`)}`);
        await t.redraw();
        await t.caption("এক লাইনে মিলিয়ে নেওয়া", "কত টাকা, কাকে, কেন, আর পাস আজই শেষ।", true); await t.pause(5000);
        await t.press(t.byText(".sell-confirm button", "Yes, refund")); if (!(await t.waitFor(`!!document.querySelector('.member-passes > .alert, .member-pass-form .alert-error')`, 150000))) throw new Error("no answer from the server in 2½ minutes");
        await t.sleep(1000); await t.redraw();
        { const err = await t.ev(`document.querySelector('.member-pass-form .alert-error')?.textContent ?? ""`); if (err) throw new Error(`the app said: ${err}`); }
        await t.glow(`document.querySelector('.member-pass.is-cancelled')`);
        await t.caption("ফেরত হলো, পাস \"বাতিল\"", "ফেরতের আলাদা স্লিপ; কাজের খাতায় লেখা।", true); await t.pause(5000);
        await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);

        await t.caption("Payments-এ ফেরত লাল, বিয়োগ চিহ্নসহ", "দিনের আয় আর ক্যাশ জমার হিসাবে নিজে থেকেই বাদ যায়।");
        await t.menu("Payments", "/payments"); await t.waitFor(`!!document.querySelector('.payments-day')`); await t.sleep(1000); await t.redraw();
        await t.glow(`document.querySelector('.refund-amount')?.closest('tr')`); await t.pause(6000);
      }
    }
  },
  {
    name: "methods",
    title: "bKash, Nagad, কার্ডে টাকা আর TrxID",
    async run(t) {
      await prepareCash().catch(() => false);
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      const trx = ("BK" + Date.now().toString(36)).toUpperCase().slice(0, 10);
      const openCollect = async () => {
        await t.menu("Payments", "/payments"); await t.waitFor(`!!document.querySelector('.payments-day')`);
        if (!(await t.waitFor(`!!${t.byText("button", "Take payment")}`, 90000))) throw new Error("the due list did not load");
        await t.press(t.byText("button", "Take payment")); await t.waitFor(`!!document.querySelector('.method-picker')`); await t.redraw();
        await t.type(`${t.field("Paid now (৳)")}.querySelector('input')`, "300");
        const promised = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
        await t.ev(`(() => { const el = document.querySelector('.modal input[type=date], [role=dialog] input[type=date]'); if (!el) return 0; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(promised)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
        await t.press(t.byText(".method-options button", "bKash")); await t.sleep(500); await t.redraw();
        await t.type(`document.querySelector('.method-trx input')`, trx); await t.pause(1500);
        await t.press(t.byText(".modal button, [role=dialog] button", "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.redraw();
      };

      await t.caption("শুধু নগদ না: bKash, Nagad, Rocket, কার্ড, ব্যাংক", "মেম্বার নিজের ফোন থেকে পাঠান; কাউন্টারে শুধু কোন উপায়ে আর TrxID লিখে রাখি।");
      await openCollect();
      await t.glow(`document.querySelector('.sell-confirm')`);
      await t.caption("এক লাইনে: কত টাকা, bKash, কোন TrxID", "", true); await t.pause(4500);
      await t.press(t.byText(".sell-confirm button", "Yes, save"));
      if (!(await t.waitFor(`document.body.innerText.includes('Receipt R-') || !!document.querySelector('.alert-error')`, 150000))) throw new Error("no answer from the server (bKash payment)");
      const err1 = await t.ev(`document.querySelector('.alert-error')?.textContent ?? ""`); if (err1) throw new Error(`the app said: ${err1}`);
      await t.redraw(); await t.pause(3000);
      await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(1000); await t.redraw();
      await t.glow(`[...document.querySelectorAll('.payments-day tr')].find(r => r.textContent.includes(${JSON.stringify(trx)}))`);
      await t.caption("তালিকায় bKash আর TrxID সহ", "", true); await t.pause(4500);

      await t.caption("একই TrxID আবার দিলে?", "কেউ একই bKash মেসেজ দেখিয়ে দুইবার টাকা দেখাতে পারবেন না।");
      await openCollect();
      await t.press(t.byText(".sell-confirm button", "Yes, save"));
      if (!(await t.waitFor(`!!document.querySelector('.alert-error')`, 150000))) throw new Error("a repeated TrxID was not refused");
      await t.redraw(); await t.glow(`document.querySelector('.alert-error')`);
      console.log(`    repeated TrxID: ${await t.ev(`document.querySelector('.alert-error')?.textContent ?? ""`)}`);
      await t.caption("আটকে দিল: এই TrxID আগেই ব্যবহার হয়েছে", "", true); await t.pause(5000);
      await t.press(t.byText(".modal button, [role=dialog] button", "Cancel")); await t.sleep(800);

      await t.menu("Cash", "/cash"); await t.waitFor(`!!document.querySelector('.cash-close')`); await t.sleep(1500); await t.redraw();
      await t.glow(`document.querySelector('.cash-expected')`);
      await t.caption("ক্যাশ জমায় শুধু নগদ গোনা হয়", "bKash-এর টাকা ড্রয়ারে থাকে না, তাই এখানে আসে না; রিপোর্টে আলাদা দেখায়।", true); await t.pause(5500);
    }
  },
  {
    name: "qr",
    title: "QR কার্ড দিয়ে চেক-ইন",
    async run(t) {
      const who = await prepareQr(t.cameraFile).catch((e) => { console.log(`    QR card not ready: ${e?.message ?? e}`); return undefined; });
      if (!who) throw new Error("could not make Karim's QR card for the camera");
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("প্রতিটা মেম্বারের নিজের QR কার্ড", "Members-এ নামের পাশে QR বোতাম: প্রিন্ট করে দিন, বা মেম্বার ফোনে রাখুন।");
      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
      await t.type(`document.querySelector('input[type=search]')`, "Karim"); await t.sleep(900); await t.redraw();
      await t.press(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Karim'))?.querySelector('.qr-button')`);
      if (!(await t.waitFor(`!!document.querySelector('.qr-card img')`, 20000))) throw new Error("the QR card did not show");
      await t.redraw(); await t.glow(`document.querySelector('.qr-card')`); await t.pause(5500);
      await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);

      await t.caption("দরজায়: \"QR কার্ড স্ক্যান\", তারপর কার্ড ক্যামেরার সামনে", "নাম লিখতেও হয় না; এক মুহূর্তে চেক-ইন।");
      await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.qr-scan-button')`);
      await t.press(`document.querySelector('.qr-scan-button')`);
      if (!(await t.waitFor(`!!document.querySelector('.checkin-result[class*="is-"]') || !!document.querySelector('.alert-error')`, 150000))) throw new Error("the camera did not read the QR card");
      const err = await t.ev(`document.querySelector('.alert-error')?.textContent ?? ""`); if (err) throw new Error(`the app said: ${err}`);
      await t.redraw();
      const name = await t.ev(`document.querySelector('.checkin-who h2')?.textContent ?? ""`);
      console.log(`    scanned: ${name}`);
      if (!String(name).includes("Karim")) throw new Error(`scanned the wrong member: ${name}`);
      await t.caption(`কার্ড পড়ল: ${name}`, "সবুজ হলে ঢুকলেন; আজ আগে এসে থাকলে আবার গোনা হয় না।", true); await t.pause(6000);
    }
  },
  {
    name: "booking",
    title: "ক্লাস বুকিং: সিট, অপেক্ষার তালিকা, বাতিল",
    async run(t) {
      const prep = await prepareBooking();
      const [tomorrow] = prep.sessions;
      await setStudioType("studio");
      try {
        if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
        await t.go("/", `!!document.querySelector('.today')`); await t.sleep(1500);
        await t.caption("ক্লাস স্টুডিওতে মেম্বার ক্লাস বুক করেন", "Schedule → ক্লাসে চাপুন → \"বুকিং\"। এই ক্লাসে মাত্র ২টা সিট রাখা আছে।");
        await t.menu("Schedule", "/schedule");
        const card = `document.querySelector('[data-session-id="${tomorrow.id}"]')`;
        if (!(await t.waitFor(`!!${card}`, 30000))) throw new Error("tomorrow's Yoga Flow class is not on the schedule");
        await t.press(card); await t.waitFor(`!!document.querySelector('.bookings')`); await t.redraw(); await t.pause(2500);
        const book = async (name) => {
          await t.type(`document.querySelector('.booking-add input[type=search]')`, name); await t.sleep(900); await t.redraw();
          await t.press(`[...document.querySelectorAll('.booking-add .sell-matches button')].find(b => b.textContent.includes(${JSON.stringify(name)}))`);
          if (!(await t.waitFor(`!!document.querySelector('.bookings .alert')`, 150000))) throw new Error(`no answer booking ${name}`);
          const text = await t.ev(`document.querySelector('.bookings .alert')?.textContent ?? ""`);
          console.log(`    ${name}: ${text}`);
          await t.redraw(); return text;
        };
        await book("Nusrat"); await t.pause(2500);
        await book("Mim");
        await t.caption("২টা সিট ভরে গেল", "এবার Lamia: সিট নেই, তাই অপেক্ষার তালিকায় #১। ক্রেডিট কাটে না।", true); await t.pause(2500);
        const third = await book("Lamia");
        if (!third.includes("waitlist")) throw new Error("Lamia should be on the waitlist");
        await t.glow(`document.querySelector('.booking-list.waiting')`); await t.pause(5000);

        await t.caption("Nusrat আসতে পারবেন না: বাতিল", "বাতিলের আগে বলে দেয় ক্রেডিট ফেরত আসবে কিনা (১২ ঘণ্টার বেশি বাকি, তাই আসবে)।");
        await t.press(`[...document.querySelectorAll('.booking-row')].find(r => r.textContent.includes('Nusrat'))?.querySelector('button')`);
        await t.waitFor(`!!document.querySelector('.bookings .sell-confirm')`); await t.redraw();
        await t.glow(`document.querySelector('.bookings .sell-confirm')`); await t.pause(5000);
        await t.press(t.byText(".bookings .sell-confirm button", "Yes, cancel"));
        if (!(await t.waitFor(`(document.querySelector('.bookings .alert')?.textContent ?? "").includes("cancelled")`, 150000))) throw new Error("no answer cancelling");
        const after = await t.ev(`document.querySelector('.bookings .alert')?.textContent ?? ""`);
        console.log(`    cancel: ${after}`);
        if (!after.includes("Lamia")) throw new Error("Lamia was not promoted from the waitlist");
        await t.redraw(); await t.glow(`document.querySelector('.booking-list')`);
        await t.caption("Nusrat-এর ক্রেডিট ফেরত, আর Lamia নিজে থেকেই সিট পেলেন", "অপেক্ষার তালিকার প্রথম জন বুক হন, email পান। সব কাজের খাতায়।", true); await t.pause(6500);
        await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);
      } finally {
        await setStudioType("gym").catch(() => undefined);
      }
    }
  },
  {
    name: "classcheckin",
    title: "ক্লাসে চেক-ইন, walk-in, আর স্টুডিওর ক্লাস বাতিল",
    async run(t) {
      const prep = await prepareAttendance();
      await setStudioType("studio");
      try {
        if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
        // The studio was just switched to class mode; reload until the menu shows Schedule.
        // The studio type was just switched to "class studio"; reload until the app shows Schedule.
        for (let i = 0; i < 8; i++) {
          await t.go("/", `!!document.querySelector('.today')`); await t.sleep(1500);
          if (await t.ev(`!![...document.querySelectorAll('aside a')].find(a => a.getAttribute('href') === '/schedule')`)) break;
          await t.sleep(3000); await t.ev(`(location.reload(), 1)`); await t.sleep(2000);
        }
        const openClass = async (id) => {
          await t.menu("Schedule", "/schedule");
          if (!(await t.waitFor(`location.pathname === "/schedule"`, 30000))) throw new Error("Schedule did not open (is the studio in class mode?)");
          const card = `document.querySelector('[data-session-id="${id}"]')`;
          // The week's classes load after the page; on a slow Blocks day that takes a while.
          if (!(await t.waitFor(`!!${card}`, 90000))) throw new Error(`the demo class is not on the schedule (${await t.ev(`document.querySelectorAll('[data-session-id]').length`)} classes shown)`);
          await t.press(card); await t.waitFor(`!!document.querySelector('.bookings')`); await t.redraw();
        };
        const answer = async (label) => {
          if (!(await t.waitFor(`!!document.querySelector('.bookings .alert')`, 150000))) throw new Error(`no answer (${label})`);
          const text = await t.ev(`document.querySelector('.bookings .alert')?.textContent ?? ""`);
          console.log(`    ${label}: ${text}`); await t.redraw(); return text;
        };

        await t.caption("ক্লাস ২০ মিনিট পরে: চেক-ইন খুলে গেছে", "বুক করা মানুষের পাশে \"চেক-ইন\" বোতাম। ক্রেডিট বুকিংয়েই কাটা, আর কাটে না।");
        await openClass(prep.nowSession.id); await t.pause(3000);
        await t.press(`[...document.querySelectorAll('.booking-row')].find(r => r.textContent.includes('Nusrat'))?.querySelector('.attend-button')`);
        const a = await answer("check in Nusrat");
        if (!a.includes("checked in")) throw new Error(`check-in failed: ${a}`);
        await t.glow(`[...document.querySelectorAll('.booking-row')].find(r => r.textContent.includes('Nusrat'))`); await t.pause(4000);

        await t.caption("বুকিং ছাড়া Lamia এলেন: walk-in", "সিট খালি থাকলে এক চাপে বুক + চেক-ইন।", true);
        await t.type(`document.querySelector('.booking-add input[type=search]')`, "Lamia"); await t.sleep(900); await t.redraw();
        await t.press(`[...document.querySelectorAll('.booking-add .sell-matches button')].find(b => b.textContent.includes('Lamia'))`);
        const w = await answer("walk-in Lamia");
        if (!w.includes("checked in")) throw new Error(`walk-in failed: ${w}`);
        await t.glow(`document.querySelector('.booking-list')`); await t.pause(5000);
        await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);

        await t.caption("স্টুডিও নিজে ক্লাস বাতিল করলে?", "কালকের ক্লাসে Mim বুক করা। Owner ক্লাস বাতিল করলে সবার ক্রেডিট ফেরত, সবাই email পান।");
        await openClass(prep.sessions[0].id);
        await t.type(`document.querySelector('.booking-add input[type=search]')`, "Mim"); await t.sleep(900);
        await t.press(`[...document.querySelectorAll('.booking-add .sell-matches button')].find(b => b.textContent.includes('Mim'))`);
        await answer("book Mim tomorrow"); await t.pause(2500);
        await t.press(`document.querySelector('.modal-actions .danger')`);
        const box = `[...document.querySelectorAll('.modal .alert, [role=dialog] .alert')].find(a => a.textContent.includes("credits returned"))`;
        if (!(await t.waitFor(`!!${box}`, 150000))) throw new Error("the class cancel did not report returned credits");
        await t.redraw();
        console.log(`    class cancel: ${await t.ev(`${box}?.textContent ?? ""`)}`);
        await t.glow(box);
        await t.caption("ক্লাস বাতিল, Mim-এর ক্রেডিট ফেরত, email গেছে", "", true); await t.pause(6000);
        await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);
      } finally {
        await setStudioType("gym").catch(() => undefined);
      }
    }
  },
  {
    name: "payments",
    title: "টাকার তালিকা, বকেয়া, কিস্তি আর বাতিল",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("Payments: আজ কত টাকা নেওয়া হলো", "রসিদ, সময়, মেম্বার, কে নিলেন। বাতিল হলে কাটা দাগ, আয়ে গোনা হয় না।");
      await t.menu("Payments", "/payments"); await t.waitFor(`!!document.querySelector('.payments-day')`); await t.pause(5000);
      await t.ev(`document.querySelector('.payments-sub')?.scrollIntoView({ block: "start", behavior: "smooth" }), 1`);
      await t.caption("বকেয়ার তালিকা", "কার কাছে কত বাকি, কবে দেওয়ার কথা। তারিখ পেরোলে লাল। পুরনোটা আগে।"); await t.pause(5000);
      const take = t.byText("button", "Take payment");
      if (!(await t.ev(`!!${take}`))) { await t.caption("এখন কারো কাছে বাকি নেই", "", true); await t.pause(3000); return; }
      await t.caption("এক চাপে কিস্তি নেওয়া", "আজ ৳500; বাকিটার জন্য নতুন তারিখ। প্রতিটা কিস্তির আলাদা রসিদ।");
      await t.press(take); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.redraw(); await t.pause(2000);
      await t.type(`${t.field("Paid now (৳)")}.querySelector('input')`, "500");
      if (await t.waitFor(`!!document.querySelector('.modal input[type=date], [role=dialog] input[type=date]')`, 3000)) {
        const promised = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
        await t.ev(`(() => { const el = document.querySelector('.modal input[type=date], [role=dialog] input[type=date]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(promised)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
      }
      await t.pause(1500);
      await t.press(t.byText(".modal button, [role=dialog] button", "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.redraw(); await t.pause(3500);
      await t.press(t.byText(".sell-confirm button", "Yes, save")); await t.waitFor(`document.body.innerText.includes('Receipt R-')`, 40000); await t.redraw(); await t.pause(3500);
      await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.pause(2000);

      await t.ev(`window.scrollTo({ top: 0, behavior: "smooth" }), 1`);
      await t.caption("ভুল হলে? মোছা যায় না, শুধু Owner কারণ লিখে বাতিল করেন", "এইমাত্র নেওয়া কিস্তিটা বাতিল করছি। টাকা আবার বকেয়া হয়, কাজের খাতায় লেখা থাকে।"); await t.pause(3000);
      const voidBtn = t.byText("button", "Void");
      await t.press(voidBtn); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.redraw(); await t.pause(3500);
      await t.type(`${t.field("Reason")}.querySelector('input')`, "Demo: entered by mistake");
      await t.press(`[...document.querySelectorAll('.form-actions button.primary-button')].pop()`); await t.waitFor(`!document.querySelector('[role=dialog], .modal')`, 40000); await t.sleep(1500); await t.redraw();
      await t.caption("বাতিল টাকা তালিকায় থেকে গেল, কাটা দাগসহ", "আজকের মোট থেকে বাদ পড়েছে।", true);
      await t.glow(`document.querySelector('.voided')?.closest('tr')`); await t.pause(6000);
    }
  },
  {
    name: "cash",
    title: "দিনের শেষে ক্যাশ জমা আর তালা",
    async run(t) {
      await prepareCash().catch(() => false);
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("দিনের মধ্যে টাকা নেওয়া হলো", "Farhana-র কাছ থেকে ৳500 কিস্তি নিচ্ছি, যাতে জমা দেওয়ার মতো কিছু থাকে।");
      await t.menu("Payments", "/payments"); await t.waitFor(`!!document.querySelector('.payments-day')`); await t.pause(1500);
      await t.press(t.byText("button", "Take payment")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.redraw();
      await t.type(`${t.field("Paid now (৳)")}.querySelector('input')`, "500");
      if (await t.waitFor(`!!document.querySelector('.modal input[type=date], [role=dialog] input[type=date]')`, 3000)) {
        const promised = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
        await t.ev(`(() => { const el = document.querySelector('.modal input[type=date], [role=dialog] input[type=date]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(promised)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
      }
      await t.press(t.byText(".modal button, [role=dialog] button", "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.redraw(); await t.pause(1500);
      await t.press(t.byText(".sell-confirm button", "Yes, save")); await t.waitFor(`document.body.innerText.includes('Receipt R-')`, 40000); await t.redraw(); await t.pause(2500);
      await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.pause(1000);

      await t.caption("Cash: দিনের শেষে হাতের টাকা গুনে জমা", "App দেখায় কত থাকার কথা: শেষ জমার পর যত নগদ নেওয়া হয়েছে, বাতিলগুলো বাদে।");
      await t.menu("Cash", "/cash"); await t.waitFor(`!!document.querySelector('.cash-close')`); await t.sleep(1500); await t.redraw();
      await t.glow(`document.querySelector('.cash-expected')`); await t.pause(5000);
      const expected = Number(String(await t.ev(`document.querySelector('.cash-expected b')?.textContent ?? "0"`)).replace(/\D/g, ""));
      await t.type(`document.querySelector('.cash-close input[type=number]')`, String(Math.max(0, expected - 100))); await t.sleep(800); await t.redraw();
      await t.caption("গুনে ৳100 কম পাওয়া গেল", "সাথে সাথে লাল লেখা: কত কম। কারণ না লিখলে জমা হয় না (BR-13)।", true);
      await t.glow(`document.querySelector('.cash-diff')`); await t.pause(5000);
      await t.type(`document.querySelector('.cash-close input:not([type=number])')`, "Gave 100 taka extra change by mistake"); await t.pause(1500);
      await t.press(`document.querySelector('.cash-close .form-actions .primary-button')`); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.redraw();
      await t.caption("জমার আগে এক লাইনে মিলিয়ে নেওয়া", "এরপর এই টাকাগুলো আর বদলানো বা বাতিল করা যাবে না।", true); await t.pause(5000);
      await t.press(t.byText(".sell-confirm button", "Yes, close")); await t.waitFor(`document.body.innerText.includes('Cash closed')`, 40000); await t.redraw();
      await t.caption("জমা হলো, পার্থক্যসহ", "Owner নিচের তালিকায় প্রতিটা জমা, পার্থক্য আর কারণ দেখেন।", true); await t.pause(4500);
      await t.ev(`document.querySelector('.payments-sub')?.scrollIntoView({ block: "start", behavior: "smooth" }), 1`); await t.pause(4500);

      await t.caption("জমা দেওয়া টাকা এখন তালাবদ্ধ", "Payments-এ \"Void\" বোতামের জায়গায় \"Locked\": এগুলো আর বাতিল করা যায় না।");
      await t.menu("Payments", "/payments"); await t.waitFor(`!!document.querySelector('.payments-day')`); await t.sleep(1000); await t.redraw();
      await t.glow(t.byText(".payments-day span", "Locked")); await t.pause(6000);
    }
  },
  {
    name: "reports",
    title: "রিপোর্ট: আয়, চেক-ইন, ক্যাশ আর সব ডেটা নামানো",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("Reports: Owner-এর হিসাবের পাতা", "আজকের আয় (বাতিল বাদে), কতজন এলেন, চালু মেম্বার, এখন কত বকেয়া।");
      await t.menu("Reports", "/reports"); await t.waitFor(`!!document.querySelector('.reports-tiles')`); await t.sleep(1500); await t.redraw();
      await t.glow(`document.querySelector('.reports-tiles')`); await t.pause(6000);
      await t.press(t.byText(".segmented button", "Week")); await t.sleep(1200); await t.redraw();
      await t.caption("পুরো সপ্তাহ: শনি থেকে শুক্র", "নিচে দিন অনুযায়ী আয় আর চেক-ইন।", true);
      await t.ev(`document.querySelectorAll('.payments-sub')[2]?.scrollIntoView({ block: "start", behavior: "smooth" }), 1`); await t.pause(5500);
      await t.press(t.byText(".segmented button", "Month")); await t.sleep(1200); await t.redraw();
      await t.ev(`document.querySelectorAll('.payments-sub')[1]?.scrollIntoView({ block: "center", behavior: "smooth" }), 1`);
      await t.caption("কার কাছে কত ক্যাশ", "কে কত নিয়েছেন আর ক্যাশ জমায় কত দিয়েছেন; না মিললে লাল।", true);
      await t.glow(`document.querySelectorAll('.reports-grid > div')[1]`); await t.pause(6000);

      await t.ev(`document.querySelector('.reports-export')?.scrollIntoView({ block: "center", behavior: "smooth" }), 1`);
      await t.caption("সব ডেটা নামানো: এক চাপে", "মেম্বার, পাস, টাকা আর ভিজিট: ৪টা CSV ফাইল, Excel-এ খোলে।"); await t.pause(2500);
      await t.press(t.byText(".reports-export button", "Export all"));
      await t.waitFor(`!!document.querySelector('.reports-export .alert')`, 40000); await t.sleep(1500); await t.redraw();
      const files = fs.readdirSync(t.downloads).filter((f) => f.endsWith(".csv"));
      console.log(`    downloaded: ${files.length} files (${files.join(", ")})`);
      await t.glow(`document.querySelector('.reports-export .alert')`);
      await t.caption(`${files.length}টা ফাইল নামানো হলো`, "আর প্রতিবার নামানো কাজের খাতায় লেখা থাকে।", true); await t.pause(5000);
      await t.menu("Activity", "/activity"); await t.waitFor(`!!document.querySelector('.activity-filters')`); await t.sleep(1500); await t.redraw();
      await t.glow(`[...document.querySelectorAll('.activity-what')].find(e => e.textContent.includes('Exported data'))`);
      await t.caption("কাজের খাতায়: কে কখন ডেটা নামালেন", "", true); await t.pause(5500);
    }
  },
  {
    name: "paper",
    title: "নেট ছিল না? কাগজের হিসাব পরে তোলা",
    async run(t) {
      await prepareCash().catch(() => false);
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      const y = new Date(Date.now() - 86_400_000); y.setHours(18, 30, 0, 0);
      const pad = (n) => String(n).padStart(2, "0");
      const yLocal = `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}T18:30`;
      const yDay = yLocal.slice(0, 10);
      const setPaper = async (scope) => {
        await t.ev(`${scope}.querySelector('.paper-date input[type=checkbox]')?.click(), 1`); await t.sleep(500);
        await t.ev(`(() => { const el = ${scope}.querySelector('.paper-date input[type=datetime-local]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(yLocal)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
        await t.sleep(600); await t.redraw();
      };
      const saved = async (doneExpr, label) => {
        if (!(await t.waitFor(`(${doneExpr}) || !!document.querySelector('.alert-error')`, 150000))) throw new Error(`no answer from the server (${label})`);
        const err = await t.ev(`document.querySelector('.alert-error')?.textContent ?? ""`);
        if (err) throw new Error(`the app said (${label}): ${err}`);
        await t.sleep(800); await t.redraw();
      };

      await t.caption("গতকাল নেট ছিল না, খাতায় লিখে রেখেছিলেন", "এখন তুলছি: \"আগে কাগজে লেখা\" টিক, আর আসল সময়টা বসান। সর্বোচ্চ ৩ দিন আগে (Owner আরো আগে)।");
      await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.checkin-find')`);
      await setPaper("document");
      await t.glow(`document.querySelector('.paper-row')`); await t.pause(4500);
      await t.type(`document.querySelector('.checkin-search input')`, "Sumaiya"); await t.sleep(900);
      await t.press(`document.querySelector('.sell-matches button')`);
      await saved(`!!document.querySelector('.checkin-result[class*="is-"]')`, "paper check-in");
      await t.caption("গতকাল সন্ধ্যার চেক-ইন হিসেবে সেভ হলো", "পাস গতকালের তারিখ ধরে যাচাই হয়েছে; আজকের তালিকায় আসে না।", true); await t.pause(5000);
      await t.ev(`document.querySelector('.paper-date input[type=checkbox]')?.click(), 1`);

      await t.caption("কাগজে লেখা টাকাও পরে তোলা যায়", "Farhana গতকাল ৳200 দিয়েছিলেন।");
      await t.menu("Payments", "/payments"); await t.waitFor(`!!document.querySelector('.payments-day')`);
      // The due list loads after the page; wait for Farhana's "Take payment" button.
      if (!(await t.waitFor(`!!${t.byText("button", "Take payment")}`, 90000))) throw new Error("the due list did not load");
      await t.sleep(800);
      await t.press(t.byText("button", "Take payment")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.redraw();
      await t.type(`${t.field("Paid now (৳)")}.querySelector('input')`, "200");
      const promised = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
      await t.ev(`(() => { const el = document.querySelector('.modal input[type=date], [role=dialog] input[type=date]'); if (!el) return 0; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(promised)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
      await setPaper("document.querySelector('.modal, [role=dialog]')");
      await t.press(t.byText(".modal button, [role=dialog] button", "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.redraw();
      await t.glow(`document.querySelector('.sell-confirm .paper-note')`); await t.pause(4000);
      await t.press(t.byText(".sell-confirm button", "Yes, save"));
      await saved(`document.body.innerText.includes('Receipt R-')`, "paper payment");
      await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);
      await t.ev(`(() => { const el = document.querySelector('.payments-day-bar input[type=date]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(yDay)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
      await t.sleep(1200); await t.redraw();
      await t.glow(t.byText(".payments-day .pill", "Entered later"));
      await t.caption("গতকালের তালিকায়, \"পরে তোলা\" চিহ্নসহ", "কখন আসলে তোলা হলো, সেটাও লেখা থাকে; কাজের খাতাতেও দুটো সময়ই থাকে।", true); await t.pause(6000);

      await t.menu("Cash", "/cash"); await t.waitFor(`!!document.querySelector('.cash-close')`); await t.sleep(1500); await t.redraw();
      await t.glow(`document.querySelector('.cash-close .paper-note')`);
      await t.caption("ক্যাশ জমায় আলাদা লাইনে দেখায়", "\"এর মধ্যে ৳200 কাগজ থেকে পরে তোলা\", যাতে গোনার সময় বোঝা যায়।", true); await t.pause(6000);
    }
  },
  {
    name: "activity",
    title: "কাজের খাতা: কে কখন কী করলেন",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("Activity: কাজের খাতা, শুধু Owner দেখেন", "প্রতিটা বিক্রি, টাকা, বাতিল, ক্যাশ জমা আর স্টাফের বদল server নিজে লেখে।");
      await t.menu("Activity", "/activity"); await t.waitFor(`!!document.querySelector('.activity-filters')`); await t.sleep(1500); await t.redraw(); await t.pause(4000);
      await t.glow(`document.querySelector('.activity-lock')`);
      await t.caption("এই খাতা কেউ বদলাতে বা মুছতে পারেন না", "Owner-ও না। Blocks-এর data rule-এ লেখার অনুমতি শুধু server-এর।", true); await t.pause(5000);
      await t.pick("What", "money"); await t.sleep(800); await t.redraw();
      await t.caption("শুধু টাকার কাজ", "রসিদ নম্বর, বাতিলের কারণ, ক্যাশ জমার পার্থক্য: সব এক জায়গায়।", true);
      await t.glow(`[...document.querySelectorAll('.activity-what')].find(e => /Voided|Closed cash/.test(e.textContent))`); await t.pause(5500);
      await t.pick("What", "staff"); await t.sleep(800); await t.press(t.byText(".activity-filters button", "Show every day")); await t.sleep(1200); await t.redraw();
      await t.caption("স্টাফের বদল, সব দিনের", "কাকে invite করা হলো, কাকে বন্ধ বা চালু করা হলো।", true); await t.pause(5500);
      await t.pick("What", "all");
    }
  },
  {
    name: "messages",
    title: "রসিদ, মনে করানো আর Owner-কে খবর (email)",
    async run(t) {
      const ready = await prepareMessages().catch(() => ({}));
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.go("/", `!!document.querySelector('.messages')`); await t.sleep(1000);
      await t.glow(`document.querySelector('.messages')`);
      await t.caption("Today পাতায় \"আজকের বার্তা\"", "টাকা নিলে রসিদ যায়; প্রতিদিন সকাল ৭টায় মনে করানো যায়; বাতিল বা ক্যাশ না মিললে Owner email পান।"); await t.pause(5500);
      await t.caption("সকাল ৭টা পর্যন্ত অপেক্ষা না করে এখনই চালাই", ready.nusrat ? "Nusrat-এর পাস ৩ দিন পরে শেষ, Farhana-র বকেয়ার তারিখ গতকাল ছিল।" : "যাদের আজ মনে করানোর কথা, তাদের email যাবে।");
      await t.press(t.byText(".messages button", "Send reminders now")); await t.waitFor(`!!document.querySelector('.messages-result')`, 40000); await t.sleep(1500); await t.redraw();
      await t.glow(`document.querySelector('.messages-result')`);
      await t.caption("কতজনকে গেল, কার email নেই", "প্রতিটা বার্তা NoticeLog-এ লেখা থাকে, তাই একই বার্তা দুইবার যায় না।", true); await t.pause(6000);
      await t.ev(`document.querySelector('.messages ul')?.scrollIntoView({ block: "center", behavior: "smooth" }), 1`); await t.pause(4000);

      await t.caption("মেম্বারের inbox-এ আসল email", "পরীক্ষার জন্য yopmail.com-এর খোলা inbox: pulse-nusrat@yopmail.com");
      await t.ev(`(location.href = "https://yopmail.com/?pulse-nusrat", 1)`); await t.sleep(6000); await t.redraw(); await t.pause(7000);
      await t.go("/", `!!document.querySelector('.messages')`); await t.pause(1500);
    }
  },
  {
    name: "extras",
    title: "WhatsApp-এ সাহায্য, ফোনে app, keyboard shortcut",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.go("/payments", `!!document.querySelector('.payments-day')`);
      await t.caption("ওপরে \"Help\": WhatsApp-এ আমাদের জিজ্ঞেস করুন", "স্টুডিও আর কোন পাতায় আছেন, সেটা আগে থেকেই লেখা থাকে। সাহায্যের সময়ও দেখায়।");
      await t.press(`document.querySelector('.wa-help-button')`); await t.waitFor(`!!document.querySelector('.wa-help-panel')`); await t.redraw();
      const link = await t.ev(`decodeURIComponent(document.querySelector('.wa-help-go')?.href ?? "")`);
      console.log(`    WhatsApp link: ${String(link).replace(/\n/g, " | ")}`);
      if (!String(link).includes("Screen: Payments")) throw new Error("the WhatsApp message doesn't name the screen");
      await t.glow(`document.querySelector('.wa-help-panel')`); await t.pause(6000);
      await t.key("Escape"); await t.sleep(600);

      await t.caption("ফোনের হোম স্ক্রিনে app বসানো যায়", "Android Chrome-এ \"Add to home screen\" চাপলে আইকন বসে, খুললে পুরো পর্দায় খোলে।");
      const manifest = await t.ev(`fetch("/manifest.webmanifest").then(r => r.json()).then(m => m.name + " · " + m.display + " · " + m.icons.length + " icons").catch(e => "missing: " + e)`);
      console.log(`    manifest: ${manifest}`);
      if (!String(manifest).includes("standalone")) throw new Error("the app manifest is missing");
      await t.pause(4500);

      await t.caption("অভিজ্ঞদের জন্য keyboard shortcut", "\"?\" চাপলে তালিকা: / খোঁজা, C চেক-ইন, P টাকা, N নতুন মেম্বার।");
      await t.ev(`document.activeElement?.blur?.(), 1`);
      await t.key("?"); await t.waitFor(`!!document.querySelector('.shortcut-list')`); await t.redraw();
      await t.glow(`document.querySelector('.shortcut-list')`); await t.pause(6000);
      await t.key("Escape"); await t.sleep(600);
      await t.caption("C চাপলাম: সোজা Check-in", "মাউস ছাড়াই: নাম লিখে Enter, তারপর Enter চাপলে পরের মেম্বার।", true);
      await t.ev(`document.activeElement?.blur?.(), 1`);
      await t.key("c"); await t.waitFor(`location.pathname === "/check-in"`); await t.sleep(1200); await t.redraw();
      await t.type(`document.querySelector('.checkin-search input')`, "Karim"); await t.sleep(900);
      await t.key("Enter");
      if (!(await t.waitFor(`!!document.querySelector('.checkin-result[class*="is-"]') || !!document.querySelector('.alert-error')`, 150000))) throw new Error("no answer from the server (check-in)");
      await t.redraw(); await t.pause(4000);
      await t.key("Enter"); await t.waitFor(`!!document.querySelector('.checkin-search input')`); await t.redraw();
      await t.caption("আবার খোঁজার ঘরে, পরের মেম্বারের জন্য তৈরি", "", true); await t.pause(4000);
    }
  },
  {
    name: "undo",
    title: "ভুল করে সরালে? ৮ সেকেন্ডের Undo আর ৩০ দিনের ঝুড়ি",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      const removeMember = async (name) => {
        await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
        await t.type(`document.querySelector('input[type=search]')`, name); await t.sleep(900); await t.redraw();
        await t.press(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes(${JSON.stringify(name)}))?.querySelector('.row-actions button:last-child')`);
        await t.waitFor(`!!document.querySelector('.remove-button')`); await t.redraw(); await t.pause(1500);
        await t.press(`document.querySelector('.remove-button')`);
        if (!(await t.waitFor(`!!document.querySelector('.undo-bar')`, 60000))) throw new Error("the Undo bar did not appear");
        await t.redraw();
      };
      const listed = (name) => t.ev(`[...document.querySelectorAll('tr')].some(r => r.textContent.includes(${JSON.stringify(name)}))`);

      await t.caption("ভুল করে মেম্বার সরিয়ে ফেললেন?", "\"সরান (ফেরানো যায়)\": কিছুই মুছে যায় না।");
      await removeMember("Shakil");
      await t.glow(`document.querySelector('.undo-bar')`);
      await t.caption("নিচে ৮ সেকেন্ড: \"ফিরিয়ে আনুন\"", "এক চাপে আগের মতো।", true); await t.pause(2500);
      await t.press(`document.querySelector('.undo-bar .undo-button')`);
      if (!(await t.waitFor(`!document.querySelector('.undo-bar')`, 60000))) throw new Error("Undo did not finish");
      await t.sleep(1500); await t.redraw();
      if (!(await listed("Shakil"))) throw new Error("Shakil is not back in the list after Undo");
      await t.caption("Shakil তালিকায় ফিরে এলেন", "", true); await t.pause(4000);

      await t.caption("৮ সেকেন্ড পেরিয়ে গেলেও ভয় নেই", "Rakib-কে সরাই, Undo চাপি না।");
      await removeMember("Rakib");
      await t.pause(9000); await t.redraw();
      await t.caption("সরানো জিনিস ৩০ দিন ঝুড়িতে থাকে", "Owner-এর menu-তে \"Bin\": কী, কবে সরানো, আর কত দিন ফেরানো যাবে।");
      await t.menu("Bin", "/bin"); await t.waitFor(`[...document.querySelectorAll('tr')].some(r => r.textContent.includes('Rakib'))`, 30000); await t.sleep(800); await t.redraw();
      await t.glow(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Rakib'))`); await t.pause(5000);
      await t.press(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Rakib'))?.querySelector('button')`);
      if (!(await t.waitFor(`![...document.querySelectorAll('tr')].some(r => r.textContent.includes('Rakib'))`, 60000))) throw new Error("Rakib was not restored");
      await t.sleep(800); await t.redraw();
      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
      await t.type(`document.querySelector('input[type=search]')`, "Rakib"); await t.sleep(900); await t.redraw();
      if (!(await listed("Rakib"))) throw new Error("Rakib is not back in Members");
      await t.caption("Rakib ফিরে এলেন", "টাকা কখনো ঝুড়িতে আসে না: টাকা সরানো যায় না, শুধু Owner কারণ লিখে বাতিল করেন।", true); await t.pause(6000);
    }
  },
  {
    name: "logoutall",
    title: "ফোন হারালে: সব ডিভাইস থেকে লগআউট",
    async run(t) {
      await t.caption("ফোন হারালেন, বা অন্য কম্পিউটারে লগইন রয়ে গেছে?", "নিজের menu থেকে \"সব ডিভাইস থেকে লগআউট\"। (Instructor-এর লগইন দিয়ে দেখাচ্ছি।)");
      if (await t.ev(`!!document.querySelector('.brand-studio')`)) await t.signOut();
      await t.signIn(INSTRUCTOR);
      await t.press(`document.querySelector('.user-menu-trigger')`); await t.sleep(900); await t.redraw();
      await t.glow(t.byText("[role=menuitem]", "Log out on all devices")); await t.pause(3500);
      await t.press(t.byText("[role=menuitem]", "Log out on all devices"));
      if (!(await t.waitFor(`location.pathname === "/login" && document.body.innerText.includes("logged out on all devices")`, 60000))) throw new Error("no 'logged out on all devices' message");
      await t.sleep(800); await t.redraw();
      await t.glow(`document.querySelector('.alert')`);
      await t.caption("সব ফোন আর কম্পিউটার থেকে বের হয়ে গেল", "অন্য ডিভাইস কয়েক মিনিটের মধ্যে লগইন পাতায় ফিরে যায়।", true); await t.pause(6000);
    }
  },
  {
    name: "todaynums",
    title: "Today পাতায় আজকের হিসাব এক নজরে",
    async run(t) {
      if (await t.ev(`!!document.querySelector('.brand-studio')`)) await t.signOut();
      await t.signIn(OWNER);
      await t.go("/", `!!document.querySelector('.today-numbers')`); await t.sleep(1500); await t.redraw();
      const tiles = await t.ev(`[...document.querySelectorAll('.today-tile')].map(x => x.querySelector('.today-tile-head').textContent.trim() + ": " + x.querySelector('b').textContent).join(" | ")`);
      console.log(`    owner tiles: ${tiles}`);
      await t.glow(`document.querySelector('.today-numbers')`);
      await t.caption("Owner সকালে খুললেই দেখেন", "আজকের আয়, কতজন এলেন, কত বকেয়া (দেরি হলে হলুদ), আর ৩ দিনে কার পাস শেষ।", true); await t.pause(6500);
      await t.press(t.byText(".today-tile", "Money due")); await t.waitFor(`location.pathname === "/payments"`); await t.sleep(1200); await t.redraw();
      await t.caption("চাপলেই সেই পাতায়: এখানে বকেয়ার তালিকা", "", true); await t.pause(4000);
      await t.signOut();
      await t.signIn(DESK);
      await t.go("/", `!!document.querySelector('.today-numbers')`); await t.sleep(1500); await t.redraw();
      console.log(`    desk tiles: ${await t.ev(`[...document.querySelectorAll('.today-tile')].map(x => x.querySelector('.today-tile-head').textContent.trim()).join(" | ")`)}`);
      await t.glow(`document.querySelector('.today-numbers')`);
      await t.caption("Front desk দেখেন নিজের হিসাব", "আজ নিজে কত টাকা নিলেন, চেক-ইন, বকেয়া। মোট আয় শুধু Owner দেখেন।", true); await t.pause(6000);
      await t.signOut();
    }
  },
  {
    name: "applogin",
    title: "মেম্বারকে app লগইন দেওয়া",
    async run(t) {
      if (await t.ev(`!!document.querySelector('.portal')`)) await t.signOut();
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("মেম্বারকে নিজের লগইন দেওয়া", "Members → মেম্বার খুলুন → \"app লগইন দিন\"। মেম্বার password ঠিক করার email পান।");
      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
      await t.type(`document.querySelector('input[type=search]')`, "Karim"); await t.sleep(900); await t.redraw();
      await t.press(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Karim'))?.querySelector('.row-actions button:last-child')`);
      if (!(await t.waitFor(`!!document.querySelector('.app-login')`, 20000))) throw new Error("the member form has no app login row");
      await t.redraw(); await t.glow(`document.querySelector('.app-login')`); await t.pause(3000);
      if (await t.ev(`!!document.querySelector('.app-login-button')`)) {
        await t.press(`document.querySelector('.app-login-button')`);
        if (!(await t.waitFor(`!!document.querySelector('.app-login .alert')`, 150000))) throw new Error("no answer giving the app login");
        const text = await t.ev(`document.querySelector('.app-login .alert')?.textContent ?? ""`);
        console.log(`    give app login: ${text}`);
        if (!text.includes("Sent")) throw new Error(`the app said: ${text}`);
        await t.redraw(); await t.glow(`document.querySelector('.app-login .alert')`);
        await t.caption("পাঠানো হলো", "Karim তাঁর email-এর লিংক থেকে password ঠিক করে লগইন করবেন।", true); await t.pause(5500);
      } else {
        console.log(`    Karim already has an app login: ${await t.ev(`document.querySelector('.app-login-text')?.textContent ?? ""`)}`);
        await t.caption("Karim-এর আগেই app লগইন আছে", "", true); await t.pause(4000);
      }
      await t.press(t.byText(".modal button, [role=dialog] button", "Cancel")); await t.sleep(600);
    }
  },
  {
    name: "member",
    title: "মেম্বারের নিজের পাতা: পাস দেখা আর ৩ চাপে বুক",
    async run(t) {
      const prep = await prepareMemberPortal();
      const [tomorrow, soon] = prep.sessions;
      await t.caption("এবার মেম্বার নিজে: Nusrat Jahan", "Front desk \"app লগইন দিন\" চাপলে মেম্বার email পান। নিজের password দিয়ে লগইন।");
      if (await t.ev(`!!document.querySelector('.brand-studio, .portal')`)) await t.signOut().catch(() => undefined);
      await t.signIn(MEMBER);
      if (!(await t.waitFor(`location.pathname === "/me" && !!document.querySelector('.portal-section')`, 90000))) throw new Error("the member page did not open");
      await t.sleep(1500); await t.redraw();
      await t.caption("শুধু নিজের জিনিস", "নিজের পাস, কতবার আসতে পারবেন, বকেয়া। স্টাফের কোনো menu নেই, অন্য কারো তথ্যও না।", true);
      await t.glow(`document.querySelector('.portal-cards')`); await t.pause(5500);

      const card = (id) => `document.querySelector('.portal-class[data-session-id="${id}"]')`;
      if (!(await t.waitFor(`!!${card(tomorrow.id)}`, 30000))) throw new Error("tomorrow's class is not on the member page");
      await t.caption("৩ চাপে বুক: ক্লাস → বুক করুন → হ্যাঁ", "কোন পাস থেকে যাবে সেটাও বলে দেয়।");
      await t.press(`${card(tomorrow.id)}.querySelector('.primary-button')`); await t.waitFor(`!!document.querySelector('.portal-confirm')`); await t.redraw(); await t.pause(3500);
      await t.press(t.byText(".portal-confirm button", "Yes, book"));
      if (!(await t.waitFor(`(${card(tomorrow.id)}?.textContent ?? "").includes("You're in")`, 150000))) throw new Error("booking did not show 'You're in'");
      await t.redraw(); await t.glow(card(tomorrow.id));
      await t.caption("বুক হলো: \"আপনার সিট আছে\"", "", true); await t.pause(4500);

      await t.caption("ভরা ক্লাসে: অপেক্ষার তালিকা", "সিট খালি হলে নিজে থেকে বুক হয়ে email আসে।");
      await t.press(`${card(soon.id)}.querySelector('.primary-button')`); await t.waitFor(`!!document.querySelector('.portal-confirm')`); await t.redraw(); await t.pause(3000);
      await t.press(t.byText(".portal-confirm button", "Yes, book"));
      if (!(await t.waitFor(`(${card(soon.id)}?.textContent ?? "").includes("in line")`, 150000))) throw new Error("waitlist did not show the position");
      await t.redraw(); await t.glow(card(soon.id)); await t.pause(4500);

      await t.caption("যেতে না পারলে বাতিল", "আগে বলে দেয় ভিজিট ফেরত আসবে কিনা (১২ ঘণ্টার বেশি বাকি, তাই আসবে)।");
      await t.press(`${card(tomorrow.id)}.querySelector('.link-button')`); await t.waitFor(`!!document.querySelector('.portal-confirm')`); await t.redraw(); await t.pause(4000);
      await t.press(`document.querySelector('.portal-confirm .danger')`);
      if (!(await t.waitFor(`document.body.innerText.includes("visit is back")`, 150000))) throw new Error("cancel did not say the visit is back");
      await t.redraw(); await t.glow(`document.querySelector('.portal-main .alert')`);
      await t.caption("বাতিল, ভিজিট পাসে ফেরত", "", true); await t.pause(5000);
      await t.signOut().catch(() => undefined);
    }
  },
  {
    name: "studiopage",
    title: "স্টুডিওর নিজের পাতা: লগইন ছাড়াই রং, লোগো, রুটিন আর দাম",
    async run(t) {
      // FR-COM-04.
      const prep = await prepareStudioPage();
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("Owner: Studio setup-এ স্টুডিওর নিজের লিংক", "এই লিংক Facebook বা WhatsApp-এ দেওয়া যায়। রং আর লোগো এখানেই বদলান।");
      await t.go("/setup", `!!document.querySelector('.studio-link')`); await t.redraw();
      await t.glow(`document.querySelector('.studio-link')`); await t.pause(5000);
      await t.signOut().catch(() => undefined);

      await t.caption("যে কেউ লিংক খুললেন, লগইন ছাড়াই", "স্টুডিওর নিজের রং আর লোগো। অন্য কোনো স্টুডিওর নাম নেই।");
      await t.go("/studio/demo-flow-fitness", `!!document.querySelector('.studio-page-head h1')?.textContent`);
      if (!(await t.waitFor(`document.querySelector('.studio-page-head h1')?.textContent === ${JSON.stringify(prep.name)}`, 60000))) throw new Error(`studio page did not show the name: ${await t.ev("document.body.innerText.slice(0, 200)")}`);
      if (!(await t.waitFor(`document.querySelector('img.studio-page-logo')?.naturalWidth > 0`, 30000))) throw new Error("the logo did not load without login");
      const color = await t.ev(`getComputedStyle(document.querySelector('.studio-page-head')).backgroundColor`);
      if (color !== "rgb(124, 58, 237)") throw new Error(`studio colour not used: ${color}`);
      await t.redraw(); await t.glow(`document.querySelector('.studio-page-head')`); await t.pause(5000);

      await t.caption("এই সপ্তাহের ক্লাস", "আগামী ৭ দিনের রুটিন, দিন ধরে।");
      if (!(await t.waitFor(`document.querySelectorAll('.studio-page-schedule li').length >= 2`, 30000))) throw new Error("the schedule is empty");
      await t.glow(`document.querySelector('.studio-page-schedule')`); await t.pause(5000);

      await t.caption("পাস আর দাম", "সবচেয়ে কম দাম আগে।");
      if (!(await t.waitFor(`document.querySelector('.studio-page-prices')?.innerText.includes(${JSON.stringify(prep.pass)})`, 30000))) throw new Error("prices are missing");
      await t.glow(`document.querySelector('.studio-page-prices')`); await t.pause(5000);
      if (await t.ev(`!!document.querySelector('.brand-studio, .portal, input[type=password]')`)) throw new Error("the page asked for a login");
    }
  },
  {
    name: "join",
    title: "মেম্বার নিজে sign up করেন: স্টুডিওর লিংক থেকে",
    async run(t) {
      // FR-ACC-05: a fresh yopmail address each run (public test inbox, made-up person).
      const stamp = new Date().toISOString().slice(2, 16).replace(/[-T:]/g, "");
      const sadia = await prepareJoin(stamp);
      const inbox = sadia.email.split("@")[0];
      if (await t.ev(`!!document.querySelector('.brand-studio, .portal')`)) await t.signOut().catch(() => undefined);

      await t.caption("স্টুডিওর লিংক খুললেন Sadia", `ডেস্ক আগেই তাঁকে মেম্বার করেছিল (${sadia.memberNo}), কিন্তু লগইন ছিল না।`);
      await t.go("/studio/demo-flow-fitness", `!!document.querySelector('.studio-page-join-form')`);
      await t.ev(`(document.querySelector('.studio-page-join').scrollIntoView({ block: "center" }), 1)`); await t.sleep(800); await t.redraw(); await t.pause(3000);
      await t.caption("নিজে sign up: নাম, মোবাইল, ইমেইল", "");
      await t.type(`document.querySelectorAll('.studio-page-join-form input')[0]`, sadia.fullName);
      await t.type(`document.querySelectorAll('.studio-page-join-form input')[1]`, sadia.localPhone);
      await t.type(`document.querySelectorAll('.studio-page-join-form input')[2]`, sadia.email);
      await t.press(`document.querySelector('.studio-page-join-form button[type=submit]')`);
      if (!(await t.waitFor(`!!document.querySelector('.studio-page-join .alert-info, .studio-page-join .alert')`, 40000))) throw new Error("sign-up did not answer");
      if (await t.ev(`!!document.querySelector('.studio-page-join .alert-error')`)) throw new Error(await t.ev(`document.querySelector('.studio-page-join .alert-error').innerText`));
      await t.redraw(); await t.glow(`document.querySelector('.studio-page-join')`); await t.pause(5000);

      await t.caption("Sadia-র inbox (yopmail): লিংক খুলে password দেওয়া", "");
      const mailLink = `(() => { const d = document.querySelector('#ifmail')?.contentDocument; return [...(d?.querySelectorAll('a') ?? [])].map(a => a.href).find(h => /activ|verif|password|code=/i.test(h)) ?? ''; })()`;
      let link = "";
      for (let i = 0; i < 8 && !link; i++) {
        await t.ev(`(location.href = "https://yopmail.com/?${inbox}", 1)`); await t.sleep(7000); await t.redraw();
        link = await t.ev(mailLink);
      }
      if (!link) throw new Error(`no activation link in ${inbox}: ${await t.ev(`document.querySelector('#ifmail')?.contentDocument?.body?.innerText?.slice(0, 300) ?? document.body.innerText.slice(0, 200)`)}`);
      await t.pause(3000);
      await t.ev(`(location.href = ${JSON.stringify(link)}, 1)`);
      if (!(await t.waitFor(`document.querySelectorAll('input[type=password]').length > 0`, 40000))) throw new Error(`activation page has no password box: ${await t.ev(`location.href + ' / ' + document.body.innerText.slice(0, 200)`)}`);
      await t.sleep(1500); await t.redraw();
      const boxes = await t.ev(`document.querySelectorAll('input[type=password]').length`);
      for (let i = 0; i < boxes; i++) await t.type(`document.querySelectorAll('input[type=password]')[${i}]`, t.PASSWORD, true);
      await t.press(`document.querySelector('button[type=submit]') ?? [...document.querySelectorAll('button')].find(b => /activ|set|save|confirm|submit/i.test(b.textContent))`);
      if (!(await t.waitFor(`location.origin === ${JSON.stringify(t.BASE)} || /success|activated|log ?in/i.test(document.body.innerText)`, 60000))) throw new Error(`activation did not finish: ${await t.ev(`location.href + ' / ' + document.body.innerText.slice(0, 200)`)}`);
      await t.sleep(2000); await t.redraw(); await t.pause(3000);

      await t.caption("নিজের password দিয়ে লগইন", "আর কোনো ফর্ম নেই: সরাসরি নিজের পাতা।");
      // Blocks sometimes refuses the very first sign-in for a few seconds after activation.
      await t.signIn(sadia.email).catch(async () => { await t.sleep(20000); await t.signIn(sadia.email); });
      if (!(await t.waitFor(`(document.querySelector('.portal-head')?.innerText ?? "").includes(${JSON.stringify(sadia.memberNo)})`, 150000)))
        throw new Error(`not linked to ${sadia.memberNo}: ${await t.ev("location.pathname + ' / ' + document.body.innerText.slice(0, 300)")}`);
      await t.redraw(); await t.glow(`document.querySelector('.portal-head')`);
      await t.caption(`"Hello, Sadia Islam · ${sadia.memberNo}"`, "ডেস্কের খোলা মেম্বারের সাথেই জোড়া লাগল (একই ফোন আর ইমেইল)। শুধু এই স্টুডিওর ক্লাস আর পাস দেখেন।", true); await t.pause(7000);
      await t.signOut().catch(() => undefined);
    }
  },
  {
    name: "lastseat",
    title: "শেষ সিটে ১০ জন একসাথে: একজনই পান",
    async run(t) {
      // M2 exit criterion (last-spot load test), on a small scale with 10 people.
      const prep = await prepareLastSeat();
      await setStudioType("studio");
      try {
        if (await t.ev(`!!document.querySelector('.portal')`)) await t.signOut();
        if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
        await t.go("/", `!!document.querySelector('.today')`); await t.ev(`(location.reload(), 1)`); await t.waitFor(`!!document.querySelector('.today')`, 30000); await t.sleep(1500);
        await t.menu("Schedule", "/schedule");
        const card = `document.querySelector('[data-session-id="${prep.sessionId}"]')`;
        const open = async () => {
          if (!(await t.waitFor(`!!${card}`, 90000))) throw new Error("the test class is not on the schedule");
          await t.press(card); await t.waitFor(`!!document.querySelector('.bookings')`, 30000); await t.sleep(1500); await t.redraw();
        };
        await open();
        await t.caption("কাল সকাল ৭টার Yoga Flow: ২টা সিট, Nusrat একটা নিয়েছেন", "বাকি মাত্র ১টা সিট।", true);
        await t.glow(`document.querySelector('.bookings')`); await t.pause(5000);
        await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);

        await t.caption("১০ জন একই মুহূর্তে শেষ সিটে বুক করছেন", prep.people.map((p) => p.name.split(" ")[0]).join(", "));
        const { answers, rows, visits, full } = await prep.race();
        for (const a of answers) console.log(`      ${a.name.padEnd(16)} ${a.result}${a.position ? ` #${a.position}` : ""}`);
        const booked = answers.filter((a) => a.result === "booked");
        const waiting = answers.filter((a) => a.result === "waitlist");
        const errors = answers.filter((a) => !["booked", "waitlist"].includes(a.result));
        if (errors.length) throw new Error(`some bookings failed: ${errors.map((e) => `${e.name}: ${e.result}`).join("; ")}`);
        if (booked.length !== 1) throw new Error(`${booked.length} people got the last seat (should be exactly 1): ${booked.map((b) => b.name).join(", ")}`);
        if (waiting.length !== 9) throw new Error(`${waiting.length} on the waitlist (should be 9)`);
        const seatRows = rows.filter((r) => r.status === "booked" || r.status === "attended");
        const lineRows = rows.filter((r) => r.status === "waitlist");
        if (seatRows.length !== 2) throw new Error(`the class has ${seatRows.length} booked places for 2 seats`);
        if (lineRows.length !== 9) throw new Error(`the class has ${lineRows.length} on the waitlist (should be 9)`);
        const positions = waiting.map((w) => w.position).sort((a, b) => a - b).join(",");
        if (positions !== "1,2,3,4,5,6,7,8,9") throw new Error(`waitlist places are not 1 to 9: ${positions}`);
        // Each person was told their real place: the line in the data is first saved, first served.
        const line = lineRows.sort((a, b) => String(a.CreatedDate).localeCompare(String(b.CreatedDate))).map((r) => r.memberId);
        const wrong = waiting.filter((w) => line.indexOf(w.id) + 1 !== w.position);
        if (wrong.length) throw new Error(`told the wrong place in line: ${wrong.map((w) => `${w.name} told #${w.position}, really #${line.indexOf(w.id) + 1}`).join("; ")}`);
        const winner = booked[0];
        if (visits.get(winner.passId) !== full - 1) throw new Error(`${winner.name}'s pass shows ${visits.get(winner.passId)} visits (should be ${full - 1})`);
        const charged = waiting.filter((w) => visits.get(w.passId) !== full);
        if (charged.length) throw new Error(`a visit was taken from people on the waitlist: ${charged.map((c) => c.name).join(", ")}`);
        console.log(`      checked: 1 booked (${winner.name}), 9 on the waitlist #1–#9 (each told their real place), 2 places for 2 seats, only ${winner.name.split(" ")[0]}'s pass lost a visit`);

        await open();
        await t.caption(`শুধু ${winner.name} সিট পেলেন, বাকি ৯ জন অপেক্ষার তালিকায় #১–#৯`, "সিট ২টা, বুক ২ জন: সিটের বেশি একটাও না। পাস থেকে ভিজিট কাটা গেছে শুধু যিনি সিট পেলেন তাঁর।", true);
        await t.glow(`document.querySelector('.booking-list')`); await t.pause(5000);
        if (await t.ev(`!!document.querySelector('.booking-list.waiting')`)) { await t.glow(`document.querySelector('.booking-list.waiting')`); await t.pause(5000); }
        await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);
      } finally {
        await setStudioType("gym");
      }
    }
  },
  {
    name: "schedulecheck",
    title: "রুটিনের নিয়ম: কে কখন ব্যস্ত, ৫২ সপ্তাহ, ফিরিয়ে আনা",
    async run(t) {
      // Phase 7 (M2 acceptance): FR-SCH-03 names the busy time, FR-SCH-02 at most 52 weeks, FR-SCH-05 restore says old bookings don't come back.
      const prep = await prepareScheduleChecks();
      await setStudioType("studio");
      try {
        if (await t.ev(`!!document.querySelector('.portal')`)) await t.signOut();
        if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
        await t.go("/", `!!document.querySelector('.today')`); await t.ev(`(location.reload(), 1)`); await t.waitFor(`!!document.querySelector('.today')`, 30000); await t.sleep(1500);
        await t.menu("Schedule", "/schedule");
        if (!(await t.waitFor(`!!document.querySelector('[data-session-id="${prep.busyId}"]')`, 90000))) throw new Error("tomorrow's class is not on the schedule");

        await t.caption("Tania কাল সন্ধ্যা ৬টায় ক্লাস নেন। একই সময়ে আরেকটা ক্লাস দিলে?", "");
        await t.press(t.byText("button", "Add class")); await t.waitFor(`!!document.querySelector('.day-picker')`); await t.sleep(800); await t.redraw();
        await t.pick("Class type", prep.classTypeId); await t.pick("Instructor", prep.instructorId); await t.pick("Room", prep.roomId);
        const dayLabel = `[...document.querySelectorAll('.day-picker label')].find(l => l.textContent.trim() === ${JSON.stringify(prep.weekday)})`;
        await t.glow(dayLabel); await t.ev(`(${dayLabel}.querySelector('input').click(), 1)`); await t.sleep(500);
        for (const [label, value] of [["Start time", "18:30"], ["First date", prep.date], ["Repeat for (weeks, max 52)", "1"]]) {
          await t.ev(`(() => { const el = ${t.field(label)}.querySelector('input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
        }
        if (!(await t.waitFor(`/busy|in use/.test(document.querySelector('.clash-list')?.textContent ?? "")`, 15000))) throw new Error(`no clash shown: ${await t.ev(`document.querySelector('.modal')?.innerText.slice(0, 300)`)}`);
        const said = await t.ev(`document.querySelector('.clash-list').textContent`);
        console.log(`    clash: ${said}`);
        if (!/\d/.test(said) || !/–/.test(said)) throw new Error(`the clash does not name the busy time: ${said}`);
        await t.redraw(); await t.glow(`document.querySelector('.clash-list')`);
        await t.caption("আটকে দিল, আর বলে দিল কখন ব্যস্ত", said.trim(), true); await t.pause(6000);

        await t.caption("৫২ সপ্তাহের বেশি দেওয়া যায় না", "৫৩ লিখলে লাল লেখা, সেভ হয় না। server-ও একই নিয়ম মানে।");
        await t.ev(`(() => { const el = ${t.field("Repeat for (weeks, max 52)")}.querySelector('input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, "53"); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
        if (!(await t.waitFor(`document.querySelector('.modal')?.innerText.includes("Weeks must be between 1 and 52")`, 10000))) throw new Error("53 weeks was not refused");
        await t.redraw(); await t.glow(`[...document.querySelectorAll('.modal .alert-error')].pop()`); await t.pause(5000);
        await t.press(t.byText(".modal button", "Cancel")).catch(() => undefined);
        if (await t.ev(`!!document.querySelector('.modal')`)) await t.ev(`(document.querySelector('.modal [aria-label="Close"], .modal .icon-button')?.click(), 1)`);
        await t.sleep(800);

        await t.caption("বাতিল ক্লাস ফিরিয়ে আনা", "কাল সকাল ১০টার ক্লাস বাতিল ছিল।");
        const card = `document.querySelector('[data-session-id="${prep.restoreId}"]')`;
        if (!(await t.waitFor(`!!${card}`, 60000))) throw new Error("the cancelled class is not on the schedule");
        await t.press(card); await t.waitFor(`!!document.querySelector('.restore-note')`, 15000); await t.redraw();
        const note = await t.ev(`document.querySelector('.restore-note')?.textContent ?? ""`);
        if (!note.includes("bookings don't come back")) throw new Error(`no note about old bookings: ${note}`);
        await t.glow(`document.querySelector('.restore-note')`);
        await t.caption("ফেরানোর আগেই জানিয়ে দেয়: আগের বুকিং ফেরে না", note, true); await t.pause(5500);
        await t.glow(t.byText(".modal-actions button", "Restore")); await t.ev(`(${t.byText(".modal-actions button", "Restore")}.click(), 1)`); await t.waitFor(`!document.querySelector('.modal')`, 60000); await t.sleep(1500);
        if (!(await t.waitFor(`!!${card} && !${card}.classList.contains('cancelled')`, 30000))) throw new Error("the class was not restored");
        await t.redraw(); await t.glow(card); await t.caption("ক্লাস ফিরে এল", ""); await t.pause(3500);
        // Cancel it again, so the demo data stays as it was.
        await t.press(card); await t.waitFor(`!!document.querySelector('.modal')`);
        await t.ev(`(${t.byText(".modal-actions button", "Cancel this class")}.click(), 1)`); await t.waitFor(`!document.querySelector('.modal')`, 60000); await t.sleep(1000);
      } finally {
        await setStudioType("gym").catch(() => undefined);
      }
    }
  },
  {
    name: "road",
    title: "৫ ভিজিটের পথ: নতুন মেম্বার যেন হারিয়ে না যান",
    async run(t) {
      const rumana = await prepareRoad();
      if (!rumana) throw new Error("the demo member Rumana is missing");
      if (await t.ev(`!!document.querySelector('.portal')`)) await t.signOut();
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.go("/", `!!document.querySelector('.today')`);
      if (!(await t.waitFor(`(document.querySelector('.at-risk')?.textContent ?? "").includes("Rumana")`, 90000))) throw new Error("Rumana is not in the drifting-away list");
      await t.sleep(800); await t.redraw(); await t.glow(`document.querySelector('.at-risk')`);
      await t.caption("নতুন মেম্বার সরে যাচ্ছেন: আজই ফোন করুন", "প্রথম ৩০ দিনে ৫ বার এলে মেম্বার সাধারণত থেকে যান। Rumana ৯ দিন আগে যোগ দিয়েছেন, একবারও আসেননি।", true); await t.pause(6500);

      await t.menu("Members", "/members"); await t.waitFor(`!!document.querySelector('input[type=search]')`);
      await t.type(`document.querySelector('input[type=search]')`, "Rumana"); await t.sleep(900); await t.redraw();
      await t.glow(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes('Rumana'))?.querySelector('.road-pill')`);
      await t.caption("মেম্বার তালিকায় \"৫-এর পথে: ০/৫\"", "লাল মানে ৭ দিনের বেশি আসেননি।", true); await t.pause(5000);

      await t.go("/", `!!document.querySelector('.messages')`); await t.sleep(1000);
      await t.caption("সকালে নিজে থেকেই একটা email যায়", "এখানে \"এখনই মনে করান\" চেপে দেখাচ্ছি। একজন মেম্বার এই email একবারই পান।");
      await t.press(t.byText(".messages button", "Send reminders now"));
      if (!(await t.waitFor(`!!document.querySelector('.messages-result')`, 150000))) throw new Error("no answer from Send reminders now");
      await t.redraw();
      console.log(`    reminders: ${await t.ev(`document.querySelector('.messages-result')?.textContent ?? ""`)}`);
      await t.glow(`document.querySelector('.messages')`); await t.pause(6000);
    }
  },
  {
    name: "views",
    title: "সহজ আর বিস্তারিত দেখা: এক চাপে বদল",
    async run(t) {
      const rumana = await prepareRoad();
      if (!rumana) throw new Error("the demo member Rumana is missing");
      if (await t.ev(`!!document.querySelector('.portal')`)) await t.signOut();
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      const mode = () => t.ev(`document.querySelector('.view-switch')?.classList.contains('detailed') ? "detailed" : "simple"`);
      const headers = () => t.ev(`[...document.querySelectorAll('thead th')].length`);
      await t.menu("Members", "/members"); await t.waitFor(`document.querySelectorAll('tbody tr').length > 0`, 60000);
      if ((await mode()) === "detailed") { await t.press(`document.querySelector('.view-switch')`); await t.sleep(800); }
      await t.redraw(); await t.glow(`document.querySelector('.view-switch')`);
      await t.caption("নতুনরা শুরু করেন \"সহজ\" দেখায়", "শুধু রোজ যা লাগে: নাম, ফোন, ৫-এর পথ আর বোতাম।"); await t.pause(4500);
      const simpleCols = await headers();
      if (simpleCols > 5 || (await t.ev(`!!document.querySelector('.members-filter, .members-download')`))) throw new Error(`Simple shows too much (${simpleCols} columns)`);
      await t.glow(`document.querySelector('thead')`); await t.pause(3500);
      await t.press(t.byText("button", "Add member")); await t.waitFor(`!!document.querySelector('[role=dialog]')`);
      const simpleBoxes = await t.ev(`document.querySelectorAll('[role=dialog] .form-field, [role=dialog] .photo-picker').length`);
      if (simpleBoxes > 5) throw new Error(`the Simple member form shows ${simpleBoxes} boxes`);
      await t.glow(`document.querySelector('[role=dialog]')`);
      await t.caption(`নতুন মেম্বারের ফর্মে ${String(simpleBoxes).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d])}টা ঘর`, "ছবি, নাম, ফোন, email আর শাখা। লিঙ্গ আর নোট আছে \"বিস্তারিত\"-এ।"); await t.pause(4500);
      await t.key("Escape"); await t.sleep(600);
      if (await t.ev(`!!document.querySelector('[role=dialog]')`)) await t.press(t.byText("[role=dialog] button", "Cancel"));

      await t.press(`document.querySelector('.view-switch')`); await t.sleep(1000); await t.redraw();
      if ((await mode()) !== "detailed") throw new Error("the switch did not turn on Detailed");
      const detailedCols = await headers();
      console.log(`    columns: simple ${simpleCols}, detailed ${detailedCols}`);
      if (detailedCols <= simpleCols) throw new Error("Detailed shows no extra columns");
      await t.glow(`document.querySelector('.members-bar')`);
      await t.caption("\"বিস্তারিত\": সব কলাম, ফিল্টার আর তালিকা নামানো", "মেম্বার নম্বর, শাখা, যোগ দেওয়ার দিন; শাখা আর ৫-এর পথ দিয়ে ছাঁকা।"); await t.pause(5500);

      await t.ev(`(() => { const el = [...document.querySelectorAll('.members-filter')].find(s => s.querySelector('option[value=atRisk]')); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, 'atRisk'); el.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
      await t.sleep(900); await t.redraw();
      const shown = await t.ev(`[...document.querySelectorAll('tbody tr')].map(r => r.textContent).join("|")`);
      if (!shown.includes("Rumana")) throw new Error("the drifting-away filter does not show Rumana");
      await t.glow(`[...document.querySelectorAll('tbody tr')].find(r => r.textContent.includes('Rumana'))`);
      await t.caption("শুধু \"নতুন, সরে যাচ্ছেন\"", "আজ কাকে ফোন করবেন, এক তালিকায়।"); await t.pause(5000);

      const before = new Set(fs.readdirSync(t.downloads));
      await t.press(`document.querySelector('.members-download')`);
      await t.sleep(3000);
      const got = fs.readdirSync(t.downloads).filter((f) => !before.has(f) && f.startsWith("pulse-studio-members-") && f.endsWith(".csv"));
      if (!got.length) throw new Error("the member list did not download");
      const csv = fs.readFileSync(path.join(t.downloads, got[0]), "utf8");
      console.log(`    downloaded ${got[0]}: ${csv.trim().split(/\r?\n/).length - 1} member(s)`);
      if (!csv.includes("Rumana")) throw new Error("the downloaded list misses Rumana");
      await t.caption("তালিকাটা Excel ফাইলে নামানো হলো", "যা স্ক্রিনে দেখছেন ঠিক সেটাই।"); await t.pause(4000);

      await t.ev(`location.reload(), 1`); await t.sleep(1500);
      await t.waitFor(`document.querySelectorAll('tbody tr').length > 0`, 60000); await t.sleep(800); await t.redraw();
      if ((await mode()) !== "detailed") throw new Error("Detailed was not remembered after reload");
      await t.caption("পাতা আবার খুললেও \"বিস্তারিত\" থাকে", "যেটা বেছে নেন, সেটাই মনে রাখে।"); await t.pause(3500);

      await t.press(`document.querySelector('.view-switch')`); await t.sleep(900); await t.redraw();
      if ((await mode()) !== "simple" || (await headers()) !== simpleCols) throw new Error("back to Simple failed");
      await t.caption("আবার \"সহজ\"-এ ফেরা: এক চাপে", "নতুন স্টাফের জন্য এটাই ভালো।"); await t.pause(4500);

      // FR-EASY-11: in Simple no page's table has more than 5 columns.
      await t.caption("\"সহজ\" দেখায় কোনো পাতায় ৫টার বেশি ঘর নেই", "Payments, Staff, Cash, Passes: বাড়তি কলাম শুধু \"বিস্তারিত\"-এ।");
      for (const path of ["/payments", "/staff", "/cash", "/passes"]) {
        await t.go(path, `!!document.querySelector('main')`);
        if (!(await t.waitFor(`document.querySelectorAll('table thead th').length > 0`, 45000))) { console.log(`    ${path}: no table (no rows yet)`); continue; }
        await t.sleep(600); await t.redraw();
        const most = await t.ev(`Math.max(...[...document.querySelectorAll('table')].map((tb) => tb.querySelectorAll('thead th').length))`);
        console.log(`    ${path}: at most ${most} columns in Simple`);
        if (most > 5) throw new Error(`${path} shows ${most} columns in Simple`);
        await t.glow(`document.querySelector('table')`); await t.pause(1800);
      }
    }
  },
  {
    name: "noshow",
    title: "ক্লাসে না এলে: নিজে থেকেই \"আসেননি\"",
    async run(t) {
      const prep = await prepareNoShow();
      await setStudioType("studio");
      try {
        if (await t.ev(`!!document.querySelector('.portal')`)) await t.signOut();
        if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
        // The studio type was just switched to "class studio"; reload until the app shows Schedule.
        for (let i = 0; i < 8; i++) {
          await t.go("/", `!!document.querySelector('.today')`); await t.sleep(1500);
          if (await t.ev(`!![...document.querySelectorAll('aside a')].find(a => a.getAttribute('href') === '/schedule')`)) break;
          await t.sleep(3000); await t.ev(`(location.reload(), 1)`); await t.sleep(2000);
        }
        const openClass = async () => {
          await t.menu("Schedule", "/schedule");
          if (!(await t.waitFor(`location.pathname === "/schedule"`, 30000))) throw new Error("Schedule did not open");
          const card = `document.querySelector('[data-session-id="${prep.sessionId}"]')`;
          if (!(await t.waitFor(`!!${card}`, 90000))) throw new Error("the ended demo class is not on the schedule");
          await t.press(card); await t.waitFor(`!!document.querySelector('.bookings')`); await t.sleep(800); await t.redraw();
        };
        const rowOf = (name) => `[...document.querySelectorAll('.booking-row')].find(r => r.textContent.includes('${name}'))`;

        // Blocks can hand back the class's old time for a few seconds after the prep moved it.
        // The class's bookings can take a few seconds to load; Blocks can also hand back the class's old time for a moment.
        let seen = "";
        for (let i = 0; i < 4; i++) {
          await openClass();
          if (await t.waitFor(`!!${rowOf("Nusrat")}?.querySelector('.no-show')`, 30000)) break;
          seen = await t.ev(`(document.querySelector('.modal')?.innerText ?? "no dialog").replace(/\\s+/g, " ").slice(0, 300)`);
          await t.sleep(5000); await t.go("/", `!!document.querySelector('.today')`);
        }
        if (!(await t.ev(`!!${rowOf("Nusrat")}?.querySelector('.no-show')`))) throw new Error(`Nusrat is not shown as Didn't come; the class dialog showed: ${seen}`);
        await t.glow(rowOf("Nusrat"));
        await t.caption("২ ঘণ্টা আগে শেষ হওয়া ক্লাস", "Mim এসেছিলেন (\"এখানে\")। Nusrat বুক করেও আসেননি: লাল \"আসেননি\"।"); await t.pause(6000);

        await t.go("/", `!!document.querySelector('.messages')`); await t.sleep(1000);
        await t.caption("নিজে থেকেই লেখা হয়: মালিক বা ডেস্ক \"আজ\" খুললেই, ঘণ্টায় একবার", "এখানে \"এখনই মনে করান\" চেপে সেই কাজটাই এখন চালাচ্ছি।");
        await t.press(t.byText(".messages button", "Send reminders now"));
        if (!(await t.waitFor(`!!document.querySelector('.messages-result')`, 150000))) throw new Error("no answer from Send reminders now");
        await t.redraw();
        const said = await t.ev(`document.querySelector('.messages-result')?.textContent ?? ""`);
        console.log(`    morning run: ${said}`);
        const saved = await bookingsOf(prep.sessionId);
        const status = (m) => saved.find((b) => b.memberId === m.id)?.status;
        console.log(`    saved: Nusrat ${status(prep.nusrat)}, Mim ${status(prep.mim)}`);
        if (status(prep.nusrat) !== "no-show" || status(prep.mim) !== "attended") throw new Error("the no-show was not saved");
        await t.glow(`document.querySelector('.messages-result')`); await t.pause(5000);

        await openClass();
        await t.glow(rowOf("Nusrat"));
        await t.caption("খাতায় পাকা হয়ে গেল: Nusrat \"আসেননি\"", "ক্রেডিট ফেরত যায় না, দেরিতে বাতিলের মতোই।"); await t.pause(5500);

        // FR-CHK-05: a wrong no-show can be corrected for 24 hours after the class.
        const fix = `${rowOf("Nusrat")}?.querySelector('.fix-no-show')`;
        if (!(await t.waitFor(`!!${fix}`, 20000))) throw new Error("no 'Was here' button on Nusrat's no-show");
        await t.caption("ভুল হলে ঠিক করা যায়: \"এসেছিলেন\"", "আসলে এসেছিলেন কিন্তু চেক-ইন হয়নি? ক্লাসের পর ২৪ ঘণ্টা পর্যন্ত স্টাফ ঠিক করতে পারেন।");
        await t.glow(fix); await t.pause(3000);
        await t.press(fix);
        if (!(await t.waitFor(`(document.querySelector('.bookings .alert')?.textContent ?? "").includes("Corrected")`, 150000))) throw new Error(`no answer correcting: ${await t.ev(`document.querySelector('.bookings .alert')?.textContent ?? ""`)}`);
        await t.redraw();
        const fixed = (await bookingsOf(prep.sessionId)).find((b) => b.memberId === prep.nusrat.id)?.status;
        console.log(`    after the fix: Nusrat ${fixed}`);
        if (fixed !== "attended") throw new Error(`Nusrat is ${fixed} after the fix`);
        await t.glow(`document.querySelector('.bookings .alert')`);
        await t.caption("Nusrat এখন \"এসেছেন\"", "ভিজিট ক্লাসের দিনেই গোনা হলো, কে ঠিক করলেন তা Activity-তে থাকে।", true); await t.pause(5500);
      } finally {
        await setStudioType("gym").catch(() => undefined);
      }
    }
  },
  {
    name: "help",
    title: "প্রতিটা পাতায় \"?\" সাহায্য",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.go("/", `!!document.querySelector('.today')`);
      await t.caption("প্রতিটা পাতার নামের পাশে একটা \"?\"", "এটা চাপলে ছোট করে লেখা আসে: পাতাটা কী কাজের, কে ব্যবহার করেন।"); await t.pause(2500);
      await t.press(`document.querySelector('.help-button')`); await t.waitFor(`!!document.querySelector('.help-panel')`); await t.redraw();
      await t.glow(`document.querySelector('.help-panel')`); await t.pause(6000);
      await t.press(`document.querySelector('.help-button')`); await t.pause(1500);
      await t.caption("Staff পাতাতেও", "নতুন কেউ app খুললেও বুঝতে পারবেন কোন পাতায় কী হয়।");
      await t.menu("Staff", "/staff"); await t.waitFor(`!!document.querySelector('table')`); await t.pause(1500);
      await t.press(`document.querySelector('.help-button')`); await t.waitFor(`!!document.querySelector('.help-panel')`); await t.redraw();
      await t.glow(`document.querySelector('.help-panel')`); await t.pause(6500);
      await t.caption("বাংলাতেও আছে", "ভাষা বাংলা করলে সাহায্যের লেখাও বাংলা।");
      await t.ev(`localStorage.setItem("blocks-app:language", "bn-BD"), 1`); await t.go("/staff", `!!document.querySelector('table')`); await t.sleep(1200);
      await t.press(`document.querySelector('.help-button')`); await t.waitFor(`!!document.querySelector('.help-panel')`); await t.redraw();
      await t.glow(`document.querySelector('.help-panel')`); await t.pause(6500);
      await t.ev(`localStorage.setItem("blocks-app:language", "en-US"), 1`); await t.go("/", `!!document.querySelector('.today')`); await t.sleep(800); await t.redraw();
    }
  },
  {
    name: "language",
    title: "app-এর ভেতরে বাংলা",
    async run(t) {
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("app-এর ভেতরেও বাংলা", "ভাষা বদলালে menu, শিরোনাম, বোতাম সব বাংলা হয়ে যায়।");
      await t.ev(`localStorage.setItem("blocks-app:language", "bn-BD"), 1`); await t.go("/", `!!document.querySelector('.today')`); await t.sleep(1500); await t.redraw(); await t.pause(6000);
      await t.ev(`localStorage.setItem("blocks-app:language", "en-US"), 1`); await t.go("/", `!!document.querySelector('.today')`); await t.sleep(1200); await t.redraw();
      await t.caption("Owner লগআউট করছেন", "উপরের ডানদিকের ছবিতে চাপ → Log out।"); await t.pause(1500);
      await t.signOut(); await t.pause(2000);
    }
  },
  {
    name: "admin",
    title: "Admin: নতুন স্টুডিও খোলা",
    async run(t) {
      await t.caption("এবার Admin, মানে আমরা: Pulse Studio কোম্পানি", "Admin কোনো জিমের মানুষ না, তিনি সব জিম দেখেন।");
      await t.signIn(ADMIN);
      await t.waitFor(`location.pathname === "/admin/studios"`); await t.waitFor(`!!document.querySelector('table')`); await t.redraw();
      await t.caption("Studios পাতা: সব জিম আর তাদের Owner", "Admin-এর menu-তে শুধু Studios আর Profile।"); await t.pause(6500);

      const stamp = new Date().toISOString().slice(5, 16).replace(/[-T:]/g, "");
      const studioName = `Iron Temple ${stamp}`;
      const email = `pulse-owner-${stamp}@yopmail.com`;
      await t.caption("নতুন জিম খোলা", "'New studio' চেপে জিমের নাম, ধরন আর Owner-এর নাম ও email দিচ্ছি।");
      await t.press(t.byText("button", "New studio")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.sleep(800); await t.redraw(); await t.pause(2000);
      await t.type(`${t.field("Studio name")}.querySelector('input')`, studioName);
      await t.glow(`${t.field("Type")}.querySelector('select')`); await t.pick("Type", "gym"); await t.pause(1200);
      await t.type(`${t.field("Owner's full name")}.querySelector('input')`, "Karim Uddin");
      await t.type(`${t.field("Owner's email")}.querySelector('input')`, email);
      await t.press(t.byText("button", "Open studio"));
      await t.waitFor(`document.body.innerText.includes('is open') || !!document.querySelector('.alert-error')`, 40000); await t.sleep(1500); await t.redraw();
      if (!(await t.ev(`document.body.innerText.includes('is open')`))) throw new Error(await t.ev(`document.querySelector('.alert-error')?.innerText ?? 'studio was not opened'`));
      const row = `[...document.querySelectorAll('tr')].find(r => r.innerText.includes(${JSON.stringify(studioName)}))`;
      await t.waitFor(`!!${row}`, 15000);
      await t.caption("নতুন জিম তালিকায়, Owner Karim Uddin", `${email}-এ email গেছে। Karim ভাই password ঠিক করে নিজের জিম সাজাবেন। মেয়াদের পর ছাড় শুরুতে ৩ দিন।`);
      await t.glow(row); await t.pause(7000);
      await t.signOut(); await t.pause(1500);
    }
  },
  {
    name: "setup",
    title: "নতুন Owner-এর প্রথম সেটআপ",
    async run(t) {
      await t.caption("নতুন জিমের Owner প্রথমবার লগইন করছেন: Nabila Hossain", "তাঁর জিম 'New Studio Demo' এখনো খালি: শাখা নেই, রুম নেই।");
      await t.signIn(NEW_OWNER);
      await t.waitFor(`!!document.querySelector('.today-wizard')`);
      await t.caption("Today পাতার একদম ওপরে বড় কার্ড: 'Set up your studio'", "জিম না সাজানো পর্যন্ত এটা থাকে।", true);
      await t.glow(`document.querySelector('.today-wizard')`); await t.pause(5500);
      await t.press(`document.querySelector('.today-wizard a')`); await t.waitFor(`location.pathname === "/setup/wizard"`); await t.sleep(1500); await t.redraw();

      await t.caption("ধাপ ১: জায়গাটা কোন ধরনের?", "জিম হলে মেম্বাররা যখন খুশি আসেন। ক্লাস স্টুডিও হলে নির্দিষ্ট সময়ের ক্লাসে।"); await t.pause(3500);
      await t.press(`[...document.querySelectorAll('.wizard-choice')].find(e => e.textContent.includes('Class studio'))`); await t.pause(2000);
      await t.press(t.byText("button", "Next")); await t.waitFor(`document.body.innerText.includes('Name and contact')`); await t.sleep(600); await t.redraw();

      await t.caption("ধাপ ২: নাম, যোগাযোগ আর খোলার সময়", "নাম আগে থেকেই আছে, Admin দিয়েছিলেন। ফোন, ঠিকানা আর কখন খোলে-বন্ধ হয় দিচ্ছি।");
      await t.type(`${t.field("Phone")}.querySelector('input')`, "+8801711000222");
      await t.type(`${t.field("Address")}.querySelector('input')`, "Road 11, Banani, Dhaka");
      for (const [label, value] of [["Opens at", "06:00"], ["Closes at", "22:00"]]) {
        await t.glow(`${t.field(label)}.querySelector('input')`);
        await t.ev(`(() => { const el = ${t.field(label)}.querySelector('input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
        await t.pause(1200);
      }
      await t.press(t.byText("button", "Next")); await t.waitFor(`document.body.innerText.includes('Add branch')`); await t.sleep(600); await t.redraw();

      await t.caption("ধাপ ৩: শাখা", "একটা শাখা না থাকলে 'Next' চাপা যায় না। চাইলে 'Later' চেপে পরে করা যায়। প্রথম শাখা যোগ করছি।");
      await t.type(`${t.field("Branch name")}.querySelector('input')`, "Banani");
      await t.press(t.byText("button", "Add branch")); await t.waitFor(`!!document.querySelector('.wizard-list li')`); await t.pause(2500);
      await t.press(t.byText("button", "Next")); await t.waitFor(`document.body.innerText.includes('Add room')`); await t.sleep(600); await t.redraw();

      await t.caption("ধাপ ৪: রুম", "রুমের নাম আর কতজন ধরে।");
      await t.type(`${t.field("Room name")}.querySelector('input')`, "Studio A");
      await t.type(`${t.field("Max people")}.querySelector('input')`, "18");
      await t.press(t.byText("button", "Add room")); await t.waitFor(`!!document.querySelector('.wizard-list li')`); await t.pause(2500);
      await t.press(t.byText("button", "Next")); await t.waitFor(`document.body.innerText.includes('Your first pass')`); await t.sleep(600); await t.redraw();

      await t.caption("ধাপ ৫: প্রথম পাস", "মেম্বাররা যা কেনেন। ধরন অনুযায়ী একটা নমুনা ভরা থাকে, এখানে ক্লাস স্টুডিও তাই '৮ ক্লাসের প্যাক ৳২,৪০০'। চাইলে বদলানো যায়।");
      await t.glow(`document.querySelector('.wizard-form .form-grid')`); await t.pause(6000);
      await t.press(t.byText("button", "Save pass")); await t.waitFor(`!!document.querySelector('.wizard-stepper')`); await t.sleep(600); await t.redraw();

      await t.caption("ধাপ ৬: ছাড়ের দিন", "পাস শেষ হলেও এই কদিন মেম্বার ঢুকতে পারবেন। শুরুতে ৩ দিন, Owner বদলাতে পারেন।"); await t.pause(3500);
      await t.press(`document.querySelector('.wizard-stepper button:last-of-type')`); await t.pause(2500);
      await t.caption("৩ থেকে ৪ দিন করলাম", "", true); await t.pause(2000);
      await t.press(t.byText("button", "Finish")); await t.waitFor(`!!document.querySelector('.wizard-done')`); await t.sleep(800); await t.redraw();
      await t.caption("জিম তৈরি!", "এরপর Owner স্টাফ invite করবেন। সব উত্তর পরে Studio setup থেকে বদলানো যায়।"); await t.pause(5000);
      await t.caption("বাঁদিকের menu দেখুন: Schedule আর Class types এসেছে", "ধরন 'ক্লাস স্টুডিও' বাছায়। জিম হলে এগুলো লুকানো থাকে, চেক-ইন থাকে।", true);
      await t.glow(t.byText("aside a, aside button", "Schedule")); await t.pause(6000);

      // Back to blank for the next run: archive what this chapter added and undo the answers.
      await t.ev(`(async () => {
        const { stores } = await import("/src/features/studio/model.ts");
        const STUDIO = "demo-new-studio";
        for (const row of await stores.room.listAll(STUDIO)) if (!row.isArchived) await stores.room.update(row.itemId, { isArchived: true });
        for (const row of await stores.location.listAll(STUDIO)) if (!row.isArchived) await stores.location.update(row.itemId, { isArchived: true });
        for (const row of await stores.passType.listAll(STUDIO)) if (row.isActive !== false) await stores.passType.update(row.itemId, { isActive: false });
        const studio = (await stores.studio.listAll(STUDIO))[0];
        if (studio) await stores.studio.update(studio.itemId, { businessType: "gym", phone: "", address: "", graceDays: 3, opensAt: "", closesAt: "" });
        return 1;
      })()`);
      await t.signOut(); await t.pause(1500);
    }
  },
  {
    name: "frontdesk",
    title: "Front desk-এর দেখা",
    async run(t) {
      await t.caption("এবার Front desk: Sakib Hasan", "একই লগইন পাতা, অন্য email।");
      await t.signIn(DESK);
      await t.caption("Front desk-এর menu ছোট", "Check-in, Sell pass, Members, Payments, Cash। Staff, Reports, Activity, Studio setup নেই। Flow Fitness জিম, তাই রুটিনের menu-ও নেই।"); await t.pause(6500);
      await t.caption("Front desk জোর করে Staff পাতার ঠিকানা খুললে?", "সোজা নিজের Today পাতায় ফেরত পাঠায়। Blocks-এর নিয়মও তথ্য আটকে রাখে।");
      await t.go("/staff"); await t.waitFor(`location.pathname === "/"`); await t.sleep(1500); await t.redraw(); await t.pause(5500);
      await t.signOut(); await t.pause(1500);
    }
  },
  {
    name: "deskwork",
    title: "Front desk-এর আসল কাজ: চেক-ইন, কিস্তি, ক্যাশ জমা",
    async run(t) {
      await prepareCash().catch(() => false);
      await t.caption("Front desk নিজেই টাকার কাজ করেন", "Sakib Hasan লগইন করছেন। Server নিজে যাচাই করে, তাই Front desk-ও নিরাপদে টাকা নিতে পারেন।");
      if (await t.ev(`!!document.querySelector('.brand-studio')`)) await t.signOut();
      await t.signIn(DESK);
      const saved = async (doneExpr, label) => {
        if (!(await t.waitFor(`(${doneExpr}) || !!document.querySelector('.alert-error')`, 150000))) throw new Error(`no answer from the server (${label})`);
        const err = await t.ev(`document.querySelector('.alert-error')?.textContent ?? ""`);
        if (err) throw new Error(`the app said (${label}): ${err}`);
        await t.sleep(800); await t.redraw();
      };

      await t.menu("Check-in", "/check-in"); await t.waitFor(`!!document.querySelector('.checkin-find')`);
      await t.type(`document.querySelector('.checkin-search input')`, "Farhana"); await t.sleep(900); await t.redraw();
      await t.press(`document.querySelector('.sell-matches button')`);
      await saved(`!!document.querySelector('.checkin-result[class*="is-"]')`, "check-in");
      await t.caption("Front desk চেক-ইন করলেন", "সবুজ হলে ঢুকলেন; আজ আগে এসে থাকলে আবার গোনা হয় না। বকেয়া থাকলে লাল লেখায় দেখায়।", true); await t.pause(5500);

      await t.caption("কিস্তি নেওয়া", "Farhana-র বকেয়া থেকে ৳300 নগদ, বাকিটার নতুন তারিখ।");
      await t.menu("Payments", "/payments"); await t.waitFor(`!!document.querySelector('.payments-day')`); await t.sleep(1000);
      await t.press(t.byText("button", "Take payment")); await t.waitFor(`!!document.querySelector('[role=dialog], .modal')`); await t.redraw();
      await t.type(`${t.field("Paid now (৳)")}.querySelector('input')`, "300");
      if (await t.waitFor(`!!document.querySelector('.modal input[type=date], [role=dialog] input[type=date]')`, 3000)) {
        const promised = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
        await t.ev(`(() => { const el = document.querySelector('.modal input[type=date], [role=dialog] input[type=date]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(promised)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
      }
      await t.press(t.byText(".modal button, [role=dialog] button", "Check and save")); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.redraw(); await t.pause(2000);
      await t.press(t.byText(".sell-confirm button", "Yes, save"));
      await saved(`document.body.innerText.includes('Receipt R-')`, "instalment");
      await t.caption("রসিদ হলো; Front desk দেখেন শুধু নিজের নেওয়া টাকা", "বাতিলের বোতাম নেই: বাতিল শুধু Owner পারেন।", true); await t.pause(5000);
      await t.press(t.byText(".modal button, [role=dialog] button", "Close")); await t.sleep(800);

      await t.caption("দিনের শেষে নিজের ক্যাশ জমা", "App যা বলছে, হাতে ঠিক ততই আছে: মিলে গেল।");
      await t.menu("Cash", "/cash"); await t.waitFor(`!!document.querySelector('.cash-close')`); await t.sleep(1500); await t.redraw();
      const expected = Number(String(await t.ev(`document.querySelector('.cash-expected b')?.textContent ?? "0"`)).replace(/\D/g, ""));
      await t.type(`document.querySelector('.cash-close input[type=number]')`, String(expected)); await t.sleep(800); await t.redraw(); await t.pause(2500);
      await t.press(`document.querySelector('.cash-close .form-actions .primary-button')`); await t.waitFor(`!!document.querySelector('.sell-confirm')`); await t.redraw(); await t.pause(2000);
      await t.press(t.byText(".sell-confirm button", "Yes, close"));
      await saved(`document.body.innerText.includes('Cash closed')`, "cash close");
      await t.caption("ক্যাশ জমা হলো, মিলে গেছে", "Owner রিপোর্টে দেখবেন: Sakib কত নিলেন, কত জমা দিলেন।", true); await t.pause(5500);
      await t.signOut(); await t.pause(1000);
    }
  },
  {
    name: "instructor",
    title: "Instructor-এর দেখা",
    async run(t) {
      await t.caption("শেষে Instructor: Tania Rahman", "");
      await t.signIn(INSTRUCTOR);
      await t.caption("Instructor দেখেন শুধু Today আর Members", "টাকা-পয়সার কোনো পাতা নেই। ক্লাস স্টুডিও হলে Schedule-ও দেখতেন।"); await t.pause(6500);
      await t.menu("Members", "/members"); await t.waitFor(`document.querySelectorAll('tbody tr').length > 0`, 60000); await t.sleep(1000); await t.redraw();
      // FR-SAFE-06: Blocks itself never sends an instructor a member's full phone number.
      const full = await t.ev(`document.body.innerText.split("880").length - 1`);
      const shown = await t.ev(`[...document.querySelectorAll('tbody tr')].slice(0, 3).map(r => r.innerText.replace(/\s+/g, " ").slice(0, 60)).join(" | ")`);
      console.log(`    full numbers on the page: ${full}; rows: ${shown}`);
      if (typeof full !== "number" || full > 0) throw new Error(`an instructor can see full phone numbers (${full})`);
      await t.glow(`document.querySelector('tbody')`);
      await t.caption("ফোন নম্বর শুধু শেষ ৩টা সংখ্যা: …৫৬৭", "পুরো নম্বর server থেকেই আসে না, শুধু পর্দায় লুকানো না।", true); await t.pause(6000);
      await t.signOut();
    }
  },
  {
    name: "expenses",
    title: "খরচের খাতা আর আসল লাভ (M3)",
    async run(t) {
      if (await t.ev(`!!document.querySelector('.portal')`)) await t.signOut();
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.caption("মালিকের খরচের খাতা", "৩টা ঘর: কী, কত, কবে (FR-BD-05)।");
      await t.menu("Expenses", "/expenses"); await t.waitFor(`!!document.querySelector('.expense-form')`); await t.pause(2500);
      for (const [kind, amount] of [["rent", "20000"], ["bill", "3500"]]) {
        await t.ev(`(() => { const el = document.querySelector('.expense-form select'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, ${JSON.stringify(kind)}); el.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
        await t.type(`${t.field("Amount (৳)")}.querySelector('input')`, amount);
        await t.press(`document.querySelector('.expense-form .primary-button')`);
        if (!(await t.waitFor(`document.body.innerText.includes(${JSON.stringify(Number(amount).toLocaleString("en-IN"))})`, 60000))) throw new Error(`the ${kind} expense did not appear`);
        await t.sleep(800); await t.redraw();
      }
      await t.glow(`document.querySelector('.profit-tiles')`);
      await t.caption("মাসের আয় − খরচ = লাভ", "লোকসান হলে লাল, লাভ হলে সবুজ।", true); await t.pause(5000);
      await t.menu("Reports", "/reports"); await t.waitFor(`!!document.querySelector('.reports-tiles')`); await t.sleep(1200);
      await t.press(t.byText(".segmented button", "Month")); await t.sleep(1200); await t.redraw();
      await t.glow(`[...document.querySelectorAll('.reports-tile')].find(e => e.textContent.includes('Profit'))`);
      await t.caption("রিপোর্টেও একই লাভ", "যেকোনো দিন, সপ্তাহ বা মাসের জন্য।", true); await t.pause(4500);
      // Back to how it was: archive the two demo expenses.
      await t.ev(`(async () => { const { stores } = await import("/src/features/studio/model.ts"); const today = new Date().toISOString().slice(0, 10);
        for (const x of await stores.expense.listAll("demo-flow-fitness")) if (!x.isArchived && x.spentOn === today && [20000, 3500].includes(x.amount)) await stores.expense.update(x.itemId, { isArchived: true, archivedAt: new Date().toISOString() }); return 1; })()`);
    }
  },
  {
    name: "enquiries",
    title: "জিজ্ঞাসার খাতা: দাম জানতে আসা মানুষ (M3)",
    async run(t) {
      if (await t.ev(`!!document.querySelector('.brand-studio, .portal')`)) await t.signOut();
      await t.signIn(DESK);
      const stamp = new Date().toISOString().slice(5, 16).replace(/[-T:]/g, "");
      const name = `Rina Enquiry ${stamp.slice(-4)}`;
      await t.caption("কেউ দাম জানতে এলেন", "শুধু নাম আর ফোন; চাইলে কবে ফোন করবেন (FR-GROW-07)।");
      await t.menu("Enquiries", "/enquiries"); await t.waitFor(`!!document.querySelector('.enquiries form')`); await t.pause(2000);
      await t.type(`${t.field("Full name")}.querySelector('input')`, name);
      await t.type(`${t.field("Phone")}.querySelector('input')`, `0191${stamp.slice(-7)}`);
      const today = await t.ev(`(() => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })()`);
      await t.ev(`(() => { const el = document.querySelector('.enquiries input[type=date]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(today)}); el.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
      await t.press(`document.querySelector('.enquiries form .primary-button')`);
      if (!(await t.waitFor(`[...document.querySelectorAll('tr')].some(r => r.textContent.includes(${JSON.stringify(name)}))`, 60000))) throw new Error("the enquiry did not appear");
      await t.sleep(800); await t.redraw();
      await t.glow(`[...document.querySelectorAll('tr')].find(r => r.textContent.includes(${JSON.stringify(name)}))`);
      await t.caption("তালিকায়: আজ ফোন করার দিন, এখনো ভর্তি হননি", "পরে এই ফোনে মেম্বার খুললে নিজে থেকে \"Joined\"।", true); await t.pause(4500);
      await t.go("/", `!!document.querySelector('.today')`);
      if (!(await t.waitFor(`(document.querySelector('.follow-ups')?.textContent ?? "").includes(${JSON.stringify(name)})`, 60000))) throw new Error("Today does not show the call-back");
      await t.sleep(600); await t.redraw(); await t.glow(`document.querySelector('.follow-ups')`);
      await t.caption("Today পাতায়: আজ ফোন করুন", "", true); await t.pause(4500);
      await t.ev(`(async () => { const { stores } = await import("/src/features/studio/model.ts");
        for (const x of await stores.enquiry.listAll("demo-flow-fitness")) if (!x.isArchived && x.fullName === ${JSON.stringify(name)}) await stores.enquiry.update(x.itemId, { isArchived: true, archivedAt: new Date().toISOString() }); return 1; })()`);
      await t.signOut();
    }
  },
  {
    name: "drifting",
    title: "সরে যাচ্ছেন: ১৪ দিন না আসা মেম্বার (M3)",
    async run(t) {
      if (await t.ev(`!!document.querySelector('.portal')`)) await t.signOut();
      if (!(await t.ev(`!!document.querySelector('.brand-studio')`))) await t.signIn(OWNER);
      await t.go("/", `!!document.querySelector('.today')`);
      if (!(await t.waitFor(`!!document.querySelector('.drifting')`, 90000))) { await t.caption("এখন কেউ ১৪ দিন অনুপস্থিত নন", "তালিকা খালি থাকলে অংশটা দেখায় না।", true); await t.pause(3000); return; }
      await t.sleep(800); await t.redraw(); await t.glow(`document.querySelector('.drifting')`);
      await t.caption("পাস চালু, কিন্তু ১৪ দিন আসেননি", "সবচেয়ে বেশি দিন অনুপস্থিত আগে (FR-GROW-03)।", true); await t.pause(5000);
      const btn = `document.querySelector('.drifting .drift-send')`;
      if (await t.ev(`!!${btn}`)) {
        await t.press(btn);
        if (!(await t.waitFor(`![...document.querySelectorAll('.drifting .drift-send')].some(b => b.disabled)`, 150000))) throw new Error("no answer sending the message");
        await t.sleep(800); await t.redraw();
        console.log(`    winback: ${await t.ev(`document.querySelector('.drifting li .small-text')?.textContent ?? ""`)}`);
        await t.caption("এক চাপে বার্তা গেল", "একই মানুষকে ৩০ দিনের মধ্যে আবার পাঠানো যায় না।", true); await t.pause(5000);
      }
    }
  }
];
