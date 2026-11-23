// The demo, one chapter per feature, in the order a visitor should see them.
// When a feature is built, add its chapter here, so `npm run demo` always shows everything.
//
// Each chapter gets `t` (see run.mjs): caption, go, press, type, pick, glow, menu, signIn,
// signOut, waitFor, pause, ev, byText, field.

const OWNER = "test-owner.pulse@example.com";
const DESK = "test-frontdesk.pulse@example.com";
const INSTRUCTOR = "test-instructor.pulse@example.com";
const ADMIN = "test-admin.pulse@example.com";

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
    name: "frontdesk",
    title: "Front desk-এর দেখা",
    async run(t) {
      await t.caption("এবার Front desk: Sakib Hasan", "একই লগইন পাতা, অন্য email।");
      await t.signIn(DESK);
      await t.caption("Front desk-এর menu ছোট", "Check-in, Sell pass, Members, Cash, Schedule। Staff, Payments, Studio setup নেই।"); await t.pause(6500);
      await t.caption("Front desk জোর করে Staff পাতার ঠিকানা খুললে?", "সোজা নিজের Today পাতায় ফেরত পাঠায়। Blocks-এর নিয়মও তথ্য আটকে রাখে।");
      await t.go("/staff"); await t.waitFor(`location.pathname === "/"`); await t.sleep(1500); await t.redraw(); await t.pause(5500);
      await t.signOut(); await t.pause(1500);
    }
  },
  {
    name: "instructor",
    title: "Instructor-এর দেখা",
    async run(t) {
      await t.caption("শেষে Instructor: Tania Rahman", "");
      await t.signIn(INSTRUCTOR);
      await t.caption("Instructor দেখেন শুধু Today, Schedule আর Members", "টাকা-পয়সার কোনো পাতা নেই।"); await t.pause(6500);
      await t.signOut();
    }
  }
];
