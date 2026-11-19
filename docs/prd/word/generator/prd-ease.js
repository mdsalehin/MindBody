// PRD v3.1 additions: gap analysis, usability for non-technical users, new features.
// Returns blocks inserted before the glossary.
module.exports = (L, C, PR, ST) => {
  const LV = { h: { t: L("উচ্চ", "High"), fill: C.noSoft, color: C.no, bold: true }, m: { t: L("মাঝারি", "Medium"), fill: C.viewSoft, color: C.view, bold: true }, l: { t: L("কম", "Low"), fill: C.soft, color: C.muted, bold: true } };

  const gaps = [
    ["GAP-01", L("ইন্টারনেট চলে গেলে কাউন্টারের সব কাজ বন্ধ হয়ে যায়।", "When the internet drops, the counter stops working."), "Front Desk", "h", "FR-OFF-01, FR-OFF-04"],
    ["GAP-02", L("লগইন আর invite ইমেইলে হয়, কিন্তু অনেক রিসেপশনিস্ট বা ট্রেইনার ইমেইল ব্যবহার করেন না।", "Login and invites rely on email, but many receptionists and trainers do not use email."), L("স্টাফ", "Staff"), "h", "FR-SAFE-08"],
    ["GAP-03", L("টাকা নিয়ে রেকর্ড না করা, বা রেকর্ড পরে মুছে ফেলা আটকানোর ব্যবস্থা নেই।", "Nothing stops staff from taking cash without recording it, or deleting a record later."), "Owner", "h", "FR-SAFE-01, 02, 03"],
    ["GAP-04", L("পুরোনো খাতা বা Excel থেকে শত শত মেম্বার হাতে তুলতে হবে, তাই শুরু করতেই ভয়।", "Hundreds of members must be retyped from paper or Excel, which scares owners off."), "Owner", "h", "FR-BD-03, FR-BD-04"],
    ["GAP-05", L("কিস্তিতে বা আংশিক টাকা নেওয়ার নিয়ম নেই, অথচ এটা খুব সাধারণ।", "No support for part-payments or instalments, which are very common."), "Owner, Front Desk", "h", "FR-GROW-01, BR-24"],
    ["GAP-06", L("নতুন মানুষ ভুল করার ভয়ে app ধরতে চান না। ফেরত আনার (undo) বা অনুশীলনের জায়গা নেই।", "Non-technical users fear breaking things; there is no undo or practice space."), L("সবাই", "All"), "m", "FR-EASY-03, FR-EASY-04"],
    ["GAP-07", L("এক কম্পিউটার কয়েকজন স্টাফ ব্যবহার করেন, তাই কে কোন কাজ করল বোঝা যায় না।", "Several staff share one counter computer, so actions cannot be traced to a person."), "Owner", "m", "FR-SAFE-04, FR-SAFE-01"],
    ["GAP-08", L("একজনের কার্ড বা নম্বর দিয়ে অন্যজন ঢুকে যেতে পারে।", "One member's card or number can be used by someone else."), "Owner", "m", "FR-SAFE-05"],
    ["GAP-09", L("Instructor সব ক্লায়েন্টের পুরো ফোন নম্বর দেখেন, যা বিশেষ করে নারী সদস্যদের জন্য ঝুঁকি।", "Instructors see clients' full phone numbers, a risk especially for women members."), "Client", "h", "FR-SAFE-06"],
    ["GAP-10", L("রমজানে সব ক্লাসের সময় একটা একটা করে হাতে বদলাতে হয়।", "In Ramadan every class time must be changed one by one."), "Owner", "m", "FR-BD-01, BR-25"],
    ["GAP-11", L("মালিক ফোন বা ইমেইল হারালে পুরো স্টুডিওতে ঢোকা বন্ধ হয়ে যেতে পারে।", "If the owner loses their phone or email, the whole studio can be locked out."), "Owner", "m", "FR-SAFE-07"],
    ["GAP-12", L("সাহায্য পাওয়ার জায়গা নেই। app-এর ভেতরে বাংলা ভিডিও বা WhatsApp সাহায্য নেই।", "No help inside the app: no Bangla videos, no WhatsApp support."), L("সবাই", "All"), "m", "FR-EASY-05, FR-EASY-06"],
    ["GAP-13", L("ক্লায়েন্ট নিজের মেয়াদ বা বকেয়া জানতে রিসেপশনে ফোন করেন, তাতে রিসেপশনের সময় নষ্ট হয়।", "Clients phone the desk to ask about expiry or dues, wasting desk time."), "Client, Front Desk", "m", "FR-GROW-02"],
    ["GAP-14", L("কোন মেম্বার আসা বন্ধ করছেন সেটা দেরিতে চোখে পড়ে, তখন তাঁকে আর ফেরানো যায় না।", "Members who are drifting away are noticed too late to win back."), "Owner", "m", "FR-GROW-03, FR-GROW-04"],
    ["GAP-15", L("SMS-এর খরচ নিয়ন্ত্রণ করা যায় না, মাস শেষে হঠাৎ বড় বিল আসে।", "SMS cost is uncontrolled and causes bill surprises."), "Owner", "m", "FR-GROW-05"],
    ["GAP-16", L("মালিক শুধু আয় দেখেন, খরচ (ভাড়া, বিল, বেতন) দেখেন না। তাই আসল লাভ কত সেটা জানেন না।", "Owners see income but not expenses, so they do not know real profit."), "Owner", "l", "FR-BD-05"],
    ["GAP-17", L("পুরোনো, কম দামি Android ফোন আর ধীর ইন্টারনেটে চালানোর জন্য কোনো লক্ষ্য ঠিক করা নেই।", "No performance target for cheap Android phones on slow networks."), L("সবাই", "All"), "m", "FR-OFF-02, NFR-14"],
    ["GAP-18", L("PRD-তে ফিচার এত বেশি যে নতুন মানুষ শুরুতেই সব দেখে ঘাবড়ে যেতে পারেন।", "So many features that a new user may be overwhelmed on day one."), L("সবাই", "All"), "m", L("§15 নিয়ম ৮, ৯", "§15 rules 8, 9")]
  ];

  const rules = [
    [L("১. এক পাতায় এক কাজ", "1. One screen, one job"), L("প্রতিটা পাতার একটাই মূল বোতাম থাকবে।", "Each screen has one main button."), L("“টাকা নিলাম” পাতায় শুধু টাকা নেওয়া হয়", "The “Take payment” screen only takes payment")],
    [L("২. কাজের ভাষা, প্রযুক্তির ভাষা না", "2. Task words, not tech words"), L("মানুষ কাজটাকে যে নামে ডাকে, বোতামেও সেই নাম।", "Buttons use the words people use."), L("“Record payment” না লিখে “টাকা নিলাম”", "“Took money”, not “Record payment”")],
    [L("৩. রং + আইকন + শব্দ", "3. Colour + icon + word"), L("শুধু রঙে কিছু বোঝানো হবে না।", "Never rely on colour alone."), L("লাল ● “বকেয়া ৳৫০০”", "Red ● “Due ৳500”")],
    [L("৪. বড় বোতাম", "4. Big buttons"), L("আঙুলে সহজে চাপা যায়, ছোট ফোনেও।", "Easy to tap, even on small phones."), L("বোতাম কমপক্ষে ৪৮px, লেখা কমপক্ষে ১৬px", "Buttons ≥ 48px, text ≥ 16px")],
    [L("৫. ভুল ফেরানো যায়", "5. Mistakes can be undone"), L("কোনো কাজ চিরতরে মোছে না।", "Nothing is destroyed instantly."), L("৮ সেকেন্ডের “ফিরিয়ে আনুন”, ৩০ দিনের বিন", "8-second Undo, 30-day bin")],
    [L("৬. টাইপ কম", "6. Less typing"), L("বাছাই, আগে থেকে ভরা ঘর, ছোট করে খোঁজা।", "Pick lists, pre-filled fields, short search."), L("ফোনের শেষ ৪ সংখ্যা দিয়ে মেম্বার খোঁজা", "Find member by last 4 phone digits")],
    [L("৭. ভুলের বার্তায় সমাধান থাকবে", "7. Errors say what to do"), L("কী হয়েছে আর এখন কী করতে হবে, দুটোই সহজ বাংলায়।", "What happened and what to do, in plain words."), L("“এই সময়ে রুম ২ ব্যস্ত। অন্য সময় বা রুম বাছুন।”", "“Room 2 is busy then. Pick another time or room.”")],
    [L("৮. যা দরকার শুধু সেটুকু দেখাও", "8. Show only what is needed"), L("শুরুতে শুধু সেটআপের ৫টা ধাপ। বাকি ফিচার দরকার হলে খোলে।", "Day one shows only 5 setup steps; more appears when needed."), L("ক্লাস স্টুডিও না হলে বুকিংয়ের menu-ই আসবে না", "No booking menu in gym mode")],
    [L("৯. প্রতিটা role-এ সর্বোচ্চ ৫টা menu", "9. Max 5 menus per role"), L("নিচের §15.2-এর তালিকা দেখুন।", "See the table in §15.2."), "—"],
    [L("১০. নেট বা কারেন্ট গেলেও কাজ থামবে না", "10. Work continues without net or power"), L("অফলাইনে কাজ জমা থাকবে, আর কাগজে প্রিন্ট করে রাখা যাবে।", "Offline queue and printable backup."), L("হলুদ ব্যানার: “অফলাইন: ৩টা কাজ পাঠানো বাকি”", "Yellow banner: “Offline: 3 actions waiting”")]
  ];

  const roleMenus = [
    [{ t: "Owner", fill: C.ownerSoft, color: C.owner, bold: true }, L("আজকের ব্যবসা: আয়, উপস্থিতি, বকেয়া, যাঁরা আসা বন্ধ করছেন", "Today's business: income, attendance, dues, drifting members"), L("আজ · রুটিন · মেম্বার · টাকা · সেটিংস", "Today · Schedule · Members · Money · Settings")],
    [{ t: "Front Desk", fill: C.deskSoft, color: C.desk, bold: true }, L("কাউন্টার: ৩টা বড় বোতাম (চেক-ইন · টাকা নিলাম · নতুন মেম্বার)", "Counter: 3 big buttons (Check in · Take payment · New member)"), L("কাউন্টার · মেম্বার · বকেয়া · ক্যাশ মেলানো", "Counter · Members · Dues · Cash close")],
    [{ t: "Instructor", fill: C.coachSoft, color: C.coach, bold: true }, L("আমার আজকের ক্লাস আর কে কে আসবে", "My classes today and who is coming"), L("আমার ক্লাস · হাজিরা · আমার সময়সূচি", "My classes · Attendance · My timetable")],
    [{ t: "Client", fill: C.clientSoft, color: C.client, bold: true }, L("আমার পাস: কত দিন বাকি, কত টাকা বকেয়া, পরের ক্লাস", "My pass: days left, money due, next class"), L("বুক করুন · আমার পাস · টাকা দিন · প্রোফাইল", "Book · My pass · Pay · Profile")],
    [{ t: "Platform Admin", fill: C.adminSoft, color: C.admin, bold: true }, L("সব স্টুডিওর অবস্থা আর সাহায্যের অনুরোধ", "All studios and support requests"), L("স্টুডিও · সাহায্য · বিলিং", "Studios · Support · Billing")]
  ];

  const tests = [
    [L("নতুন মেম্বার খোলা আর নগদে ১ মাসের পাস বিক্রি", "Create member and sell a 1-month pass for cash"), "Front Desk", L("≤ ৯০ সেকেন্ড", "≤ 90 s")],
    [L("মেম্বারের চেক-ইন", "Check a member in"), "Front Desk", L("≤ ১০ সেকেন্ড", "≤ 10 s")],
    [L("দিনের শেষে ক্যাশ মেলানো", "Close the cash day"), "Front Desk", L("≤ ২ মিনিট", "≤ 2 min")],
    [L("ফোনে ক্লাস বুক করা", "Book a class on a phone"), "Client", L("≤ ৩০ সেকেন্ড, ৩ ট্যাপ", "≤ 30 s, 3 taps")],
    [L("আজকের আয় আর বকেয়া দেখা", "See today's income and dues"), "Owner", L("≤ ১০ সেকেন্ড", "≤ 10 s")]
  ];

  const frGroups = [
    [L("16.1 সহজ ব্যবহার (FR-EASY)", "16.1 Ease of use (FR-EASY)"), [
      ["FR-EASY-01", L("প্রতিটা role-এর “আজ” পাতা আলাদা, সেখানে সর্বোচ্চ ৩টা বড় কাজের বোতাম (§15.2)।", "A role-specific “Today” home with at most 3 big action buttons (§15.2)."), "m", L("সবাই", "All")],
      ["FR-EASY-02", L("প্রশ্ন-উত্তরে সেটআপ। app জিজ্ঞেস করবে “কয়টা রুম? কখন খোলেন? কী কী ক্লাস?”, আর উত্তর থেকে নিজেই শাখা, রুম আর রুটিন বানাবে।", "Question-based setup: “How many rooms? Opening hours? Which classes?” builds branches, rooms and schedule."), "m", "Owner"],
      ["FR-EASY-03", L("অনুশীলন মোড: ডেমো ডেটাসহ একটা নকল স্টুডিও। এখানে ভুল করলে আসল ডেটায় কিছু হয় না। নতুন স্টাফকে শেখানোর জন্য।", "Practice mode: a sandbox studio with demo data; mistakes never touch real data. For training new staff."), "s", "Owner, Front Desk"],
      ["FR-EASY-04", L("প্রতিটা কাজের পর ৮ সেকেন্ড “ফিরিয়ে আনুন” বোতাম। সরানো জিনিস ৩০ দিন বিনে থাকে। কোথাও “মুছুন” লেখা থাকবে না, থাকবে “সরান (ফেরত আনা যায়)”।", "8-second Undo after every action; removed items stay 30 days in a bin; “Remove (can restore)” instead of “Delete”."), "m", L("সবাই", "All")],
      ["FR-EASY-05", L("প্রতি পাতায় “?” বোতাম: ৩০–৬০ সেকেন্ডের বাংলা ভিডিও আর ৩ লাইনের লেখা।", "A “?” on every screen: 30–60 s Bangla video and 3 lines of text."), "s", L("সবাই", "All")],
      ["FR-EASY-06", L("“WhatsApp-এ সাহায্য” বোতাম। চাপলে আমাদের support নম্বরে যাবে, সাথে কোন পাতা থেকে এসেছে সেটাও যাবে।", "“Help on WhatsApp” button to our support number, sending the current screen name."), "m", L("সবাই", "All")],
      ["FR-EASY-07", L("বড় লেখা মোড। সংখ্যা বাংলায় (১২৩) নাকি ইংরেজিতে (123) দেখাবে, সেটা বাছাই করা যাবে।", "Large-text mode; choose Bangla (১২৩) or Latin (123) digits."), "s", L("সবাই", "All")],
      ["FR-EASY-08", L("টাকার কাজের আগে মানুষের ভাষায় নিশ্চিত করা: “রহিম (…৪৫৬) থেকে ৳১,৫০০ নগদ। ঠিক আছে?”", "Plain-language confirmation before money actions: “৳1,500 cash from Rahim (…456). Correct?”"), "m", "Front Desk"],
      ["FR-EASY-09", L("খোঁজা যাবে ফোনের শেষ ৪ সংখ্যা বা নামের অংশ দিয়ে। নাম বাংলা বা ইংরেজি যেকোনো বানানে মিলবে (রহিম = Rahim)।", "Search by last 4 phone digits or part of a name; Bangla and English spellings match (রহিম = Rahim)."), "m", "Front Desk"],
      ["FR-EASY-10", L("বাংলায় কথা বলে খোঁজা (ভয়েস)।", "Bangla voice search."), "l", "Front Desk"]]],
    [L("16.2 টাকা ও ডেটার নিরাপত্তা (FR-SAFE)", "16.2 Money and data safety (FR-SAFE)"), [
      ["FR-SAFE-01", L("“কে কী করল” খাতা (audit log): প্রতিটা টাকা নেওয়া, ফেরত, বাতিল আর মেয়াদ বদল, কে করলেন আর কখন। কেউ এটা বদলাতে পারবেন না। শুধু Owner দেখবেন।", "Audit log of every payment, refund, void and expiry change: who and when; tamper-proof; Owner only."), "m", "Owner"],
      ["FR-SAFE-02", L("পেমেন্ট মোছা যাবে না, শুধু কারণ লিখে “বাতিল” করা যাবে। বাতিল হলে সাথে সাথে Owner-এর ফোনে SMS যাবে (BR-21)।", "Payments cannot be deleted, only voided with a reason; Owner gets an SMS at once (BR-21)."), "m", "Front Desk, Owner"],
      ["FR-SAFE-03", L("bKash-এর TrxID লেখা বাধ্যতামূলক। একই TrxID দ্বিতীয়বার দিলে আটকাবে (BR-22)।", "bKash TrxID required; a repeated TrxID is blocked (BR-22)."), "m", "Front Desk"],
      ["FR-SAFE-04", L("এক কম্পিউটার কয়েকজন ব্যবহার করলে প্রত্যেক স্টাফ নিজের ৪ সংখ্যার PIN দিয়ে ঢুকবেন। প্রতিটা কাজ সেই স্টাফের নামে রেকর্ড হবে।", "On a shared counter PC, staff switch with a 4-digit PIN; each action is recorded under that person."), "s", "Front Desk"],
      ["FR-SAFE-05", L("চেক-ইনের সময় মেম্বারের ছবি দেখাবে, যাতে অন্যের কার্ড দিয়ে কেউ ঢুকতে না পারে। ছবি তোলার আগে মেম্বারের অনুমতি লাগবে।", "Member photo shown at check-in to stop card sharing; photo needs the member's consent."), "s", "Front Desk"],
      ["FR-SAFE-06", L("Instructor ক্লায়েন্টের পুরো ফোন নম্বর দেখবেন না, শুধু শেষ ৩ সংখ্যা (…৪৫৬)।", "Instructors see only the last 3 digits of client phone numbers (…456)."), "m", "Instructor"],
      ["FR-SAFE-07", L("মালিকের অ্যাকাউন্ট উদ্ধার: একটা দ্বিতীয় ফোন নম্বর বা বিশ্বস্ত একজন মানুষ রাখা যাবে। আমাদের support পরিচয় যাচাই করে অ্যাকাউন্ট ফিরিয়ে দেবে।", "Owner recovery: a backup phone or trusted person; our support verifies identity."), "s", "Owner"],
      ["FR-SAFE-08", L("ফোনে OTP দিয়ে লগইন আর invite, ইমেইল লাগবে না। এতে FR-ACC-09-এর এই অংশটা MVP-তে চলে আসে।", "Phone OTP login and invite without email; moves this part of FR-ACC-09 into the MVP."), "m", L("সবাই", "All")]]],
    [L("16.3 নেট বা কারেন্ট না থাকলে (FR-OFF)", "16.3 No internet or power (FR-OFF)"), [
      ["FR-OFF-01", L("অফলাইন কাউন্টার: নেট না থাকলেও চেক-ইন আর নগদ রেকর্ড করা যাবে। নেট ফিরলে নিজে থেকে পাঠিয়ে দেবে। উপরে হলুদ ব্যানার দেখাবে (BR-23)।", "Offline counter: check-in and cash recording work without internet and sync later; yellow banner (BR-23)."), "s", "Front Desk"],
      ["FR-OFF-02", L("ফোন বা কম্পিউটারের home screen-এ app বসানো যাবে (PWA)। কম দামি Android-এও ভালো চলবে (NFR-14)।", "Installable to the home screen (PWA); runs well on cheap Android (NFR-14)."), "m", L("সবাই", "All")],
      ["FR-OFF-03", L("কম ডেটা মোড: ছবি আর ভিডিও বন্ধ থাকবে।", "Low-data mode: images and videos off."), "l", L("সবাই", "All")],
      ["FR-OFF-04", L("প্রিন্ট: আজকের তালিকা আর বকেয়ার তালিকা A4 কাগজে। মেম্বারের QR কার্ড।", "Print today's list and the due list on A4; QR member card."), "s", "Front Desk"]]],
    [L("16.4 সদস্য ধরে রাখা ও আয় বাড়ানো (FR-GROW)", "16.4 Retention and revenue (FR-GROW)"), [
      ["FR-GROW-01", L("কিস্তি বা আংশিক টাকা: কত বাকি আছে আর কবে দেবেন বলে কথা দিয়েছেন সেই তারিখ রাখা। সেই দিন মনে করিয়ে দেবে (BR-24)।", "Instalments / part-payment: remaining balance and promised date, with a reminder on that day (BR-24)."), "m", "Front Desk"],
      ["FR-GROW-02", L("ক্লায়েন্টের নিজের লিংক, পাসওয়ার্ড লাগবে না (SMS-এ আসা এককালীন লিংক)। এখানে মেয়াদ, বকেয়া আর ভিজিট দেখা যাবে, bKash-এ টাকাও দেওয়া যাবে।", "Client self-service link without password (one-time SMS link): expiry, dues, visits, pay by bKash."), "s", "Client"],
      ["FR-GROW-03", L("“হারিয়ে যাচ্ছেন” তালিকা: যিনি ১৪ দিন আসেননি তাঁর নাম আসবে, এক ট্যাপে তৈরি করা SMS পাঠানো যাবে।", "“Drifting away” list: members absent 14 days, one-tap SMS template."), "s", "Owner"],
      ["FR-GROW-04", L("এক ট্যাপে নবায়ন: মেয়াদ শেষের SMS-এ টাকা দেওয়ার লিংক থাকবে।", "One-tap renewal: payment link inside the expiry SMS."), "s", "Client"],
      ["FR-GROW-05", L("SMS খরচের মিটার: এ মাসে কতগুলো SMS বাকি দেখাবে। ৮০% খরচ হয়ে গেলে সতর্ক করবে।", "SMS meter: messages left this month, warning at 80%."), "m", "Owner"],
      ["FR-GROW-06", L("মেম্বার নতুন মেম্বার আনলে দুজনেই কয়েকটা ফ্রি দিন পাবেন (রেফারেল)।", "Member-gets-member referral: free days for both."), "l", "Client"]]],
    [L("16.5 বাংলাদেশের বাস্তবতা (FR-BD)", "16.5 Bangladesh realities (FR-BD)"), [
      ["FR-BD-01", L("রমজান মোড: একটা তারিখ থেকে আরেকটা তারিখ পর্যন্ত সব ক্লাস আর খোলার সময় এক ক্লিকে সরানো যাবে। শেষ তারিখের পরে নিজে আগের সময়ে ফিরবে (BR-25)।", "Ramadan mode: shift all class and opening times for a date range in one click; auto-revert after (BR-25)."), "s", "Owner"],
      ["FR-BD-02", L("ঈদ বা পূজার ছুটি, আর Owner চাইলে শুভেচ্ছা SMS।", "Eid / Puja closures and optional greeting SMS."), "l", "Owner"],
      ["FR-BD-03", L("পুরোনো Excel থেকে মেম্বার আনা: আমাদের Excel নমুনা ফাইল ভরে দিলেই হবে। ভুল থাকা সারি লাল রঙে দেখাবে, ঠিক করে আবার তোলা যাবে।", "Import members from Excel using our template; wrong rows shown in red to fix and retry."), "m", "Owner"],
      ["FR-BD-04", L("খাতার পাতার ছবি তুলে মেম্বার আনা (লেখা চিনে নেওয়া, OCR)।", "Import members from a photo of the paper register (OCR)."), "l", "Owner"],
      ["FR-BD-05", L("সহজ খরচের খাতা: ভাড়া, বিদ্যুৎ, বেতন লেখা যাবে, আর মাসের আসল লাভ দেখাবে।", "Simple expense book (rent, power, salary) and real monthly profit."), "s", "Owner"],
      ["FR-BD-06", L("PT ট্রেইনারের কমিশন হিসাব।", "PT trainer commission calculation."), "l", "Owner"]]]
  ];

  const newBR = [
    ["BR-21", L("পেমেন্ট বাতিল করা", "A payment is voided"), L("মোছা যাবে না। কারণ লিখতে হবে। “কে কী করল” খাতায় উঠবে, আর Owner-কে SMS যাবে।", "No delete; reason required; audit log entry; SMS to Owner.")],
    ["BR-22", L("একই bKash TrxID আবার দেওয়া", "Same bKash TrxID entered again"), L("আটকাবে, আর আগের রসিদটা দেখাবে।", "Block and show the earlier receipt.")],
    ["BR-23", L("অফলাইনে করা কাজ পরে পাঠানোর সময় অন্য কাজের সাথে মিলে গেল (যেমন একই শেষ সিট)", "Offline action conflicts on sync (e.g. same last spot)"), L("যেটা আগে server-এ পৌঁছেছে সেটা থাকবে। অন্যটা রিসেপশনের তালিকায় যাবে, মানুষ দেখে ঠিক করবেন। টাকা কখনো হারাবে না।", "First to reach the server wins; the other goes to a desk review list; money is never lost.")],
    ["BR-24", L("কিস্তির কথা দেওয়া তারিখ পার হয়ে গেল", "Promised instalment date passes"), L("বকেয়া তালিকায় লাল হবে, ক্লায়েন্টকে SMS যাবে (SMS মিটারের হিসাবের মধ্যে)।", "Turns red in the due list; SMS sent (within SMS quota).")],
    ["BR-25", L("রমজান মোডের শেষ তারিখ", "Ramadan mode end date"), L("সব সময় নিজে থেকে আগের মতো হয়ে যাবে। যাঁরা আগে বুক করেছেন তাঁদের বুকিং থেকে যাবে।", "Times revert automatically; existing bookings are kept.")]
  ];

  const newNFR = [
    ["NFR-14", L("কম দামি ফোন", "Low-end devices"), L("২ GB RAM-এর Android আর 3G নেটে প্রথম পাতা ৫ সেকেন্ডের মধ্যে খুলবে।", "First screen in ≤ 5 s on a 2 GB RAM Android over 3G.")],
    ["NFR-15", L("আঙুলে চাপা", "Touch"), L("বোতাম কমপক্ষে ৪৮px, লেখা কমপক্ষে ১৬px। রং ছাড়াও আইকন আর শব্দ দিয়ে বোঝানো থাকবে।", "Buttons ≥ 48px, text ≥ 16px; meaning never by colour alone.")],
    ["NFR-16", L("সহজ ভাষা", "Plain language"), L("অষ্টম শ্রেণির একজন ছাত্র বুঝতে পারবে এমন বাংলা। app-এর কোথাও প্রযুক্তির শব্দ থাকবে না।", "Bangla a Class 8 student understands; no technical jargon in the UI.")],
    ["NFR-17", L("অফলাইন", "Offline"), L("নেট না থাকলে ২৪ ঘণ্টা পর্যন্ত কাজ জমা থাকবে, কিছু হারাবে না।", "Queue up to 24 h of counter work with no loss.")],
    ["NFR-18", L("“কে কী করল” খাতা", "Audit"), L("২ বছর রাখা হবে। কেউ বদলাতে বা মুছতে পারবে না।", "Kept 2 years; nobody can change or delete it.")]
  ];

  const frRows = (rows) => rows.map(([id, text, p, role]) => [{ t: id, bold: true }, text, PR[p], role]);

  const blocks = [
    // 14 gap analysis
    { h1: L("14. দুর্বলতা বিশ্লেষণ: v3.0-তে আরও যা অসুবিধা পাওয়া গেছে", "14. Gap Analysis: Further Weaknesses Found in v3.0") },
    { p: L("v3.0 আবার পড়ে দেখা হয়েছে একজন সাধারণ মানুষের চোখে: একজন রিসেপশনিস্ট যিনি ইমেইল ব্যবহার করেন না, ৪৫ বছরের একজন জিম মালিক, আর একজন ক্লায়েন্ট যাঁর হাতে কম দামি Android ফোন। তাতে যে ১৮টা অসুবিধা পাওয়া গেছে, আর প্রতিটা কোন নতুন requirement দিয়ে ঠিক হবে, সেটা নিচে আছে।", "v3.0 was re-read through the eyes of ordinary users: a receptionist without email, a 45-year-old gym owner, and a client on a cheap Android phone. The 18 gaps found, and the requirement that closes each, are below.") },
    { table: { cols: [1.3, 4.6, 1.7, 1.2, 2.2], head: ["ID", L("অসুবিধা", "Gap"), L("কার ক্ষতি", "Who is hurt"), L("মাত্রা", "Level"), L("সমাধান", "Fixed by")],
      rows: gaps.map(([id, g, who, lv, fix]) => [{ t: id, bold: true }, g, who, LV[lv], fix]) } },
    { note: L("**সবচেয়ে জরুরি ৫টা** (মাত্রা উচ্চ): নেট চলে গেলে কাজ বন্ধ, ইমেইল ছাড়া লগইন না হওয়া, টাকা চুরি আটকানোর ব্যবস্থা না থাকা, খাতা থেকে মেম্বার আনা, আর কিস্তিতে টাকা নেওয়া। এর মধ্যে ৪টা ধাপ ২ বা ৩-এ ঠিক হবে (§16.7)। অফলাইন কাউন্টার “শীঘ্রই” রাখা হয়েছে, কারণ এটা বানাতে সময় আর ঝুঁকি বেশি।", "**Top 5** (High): offline counter, email-free login, cash-leak protection, import from paper/Excel, instalments. Four are fixed in Phase 2 or 3 (§16.7). The offline counter is “Soon” because it is costly and risky to build."), fill: C.noSoft },

    // 15 usability
    { h1: L("15. সাধারণ মানুষের জন্য সহজ ব্যবহার", "15. Usability for Non-technical Users") },
    { p: L("লক্ষ্য: যিনি কখনো software ব্যবহার করেননি, তিনিও প্রথম দিনেই কাউন্টার চালাতে পারবেন, কারও সাহায্য ছাড়া। এর জন্য প্রতিটা পাতাকে নিচের ১০টা নিয়ম মানতে হবে। এই নিয়মগুলো design review আর QA-র checklist হিসেবেও ব্যবহার হবে।", "Goal: a person who has never used business software can run the counter on day one without help. Every screen must follow the 10 rules below; they are also the design-review and QA checklist.") },
    { h2: L("15.1 ডিজাইনের ১০টা নিয়ম", "15.1 Ten design rules") },
    { table: { cols: [2.6, 3.8, 3.6], head: [L("নিয়ম", "Rule"), L("মানে", "Meaning"), L("উদাহরণ", "Example")], rows: rules.map(([a, b, c]) => [{ t: a, bold: true }, b, c]) } },
    { h2: L("15.2 প্রতিটা role কী দেখবে", "15.2 What each role sees") },
    { p: L("লগইনের পর প্রত্যেকে নিজের role-এর “আজ” পাতায় যাবেন। menu সর্বোচ্চ ৫টা। যে কাজের অনুমতি নেই, তার menu দেখাই যাবে না।", "After login each person lands on their role's “Today” page. At most 5 menus; menus without permission are hidden.") },
    { table: { cols: [1.8, 4.6, 3.6], head: ["Role", L("“আজ” পাতায় কী থাকবে", "“Today” page shows"), L("Menu", "Menus")], rows: roleMenus } },
    { h2: L("15.3 প্রথম দিনের পথ", "15.3 The first-day path") },
    { ol: [
      L("Owner ফোন নম্বর দিয়ে sign up করবেন, OTP আসবে (FR-SAFE-08)।", "Owner signs up with phone number and OTP (FR-SAFE-08)."),
      L("app ৬টা প্রশ্ন করবে, আর উত্তর থেকে নিজেই স্টুডিও, রুম আর রুটিন বানাবে (FR-EASY-02)।", "Six questions build the studio, rooms and schedule (FR-EASY-02)."),
      L("পুরোনো মেম্বার Excel থেকে আনবেন (FR-BD-03)। অথবা পরে আনবেন বলে এই ধাপ বাদ দিতে পারবেন।", "Import old members from Excel (FR-BD-03), or skip for later."),
      L("রিসেপশনিস্টকে ফোন নম্বরে invite করবেন। তিনি অনুশীলন মোডে ১০ মিনিট শিখবেন (FR-EASY-03)।", "Invite the receptionist by phone; they practise 10 minutes in practice mode (FR-EASY-03)."),
      L("প্রথম আসল মেম্বারের চেক-ইন। পর্দায় সবুজ টিক আর “চেক-ইন হয়েছে” লেখা দেখাবে।", "First real check-in: a green tick and “Checked in”.")] },
    { h2: L("15.4 সহজ ব্যবহারের পরীক্ষা (Usability acceptance)", "15.4 Usability acceptance test") },
    { p: L("প্রতিটা release-এর আগে ৫ জন সাধারণ মানুষকে দিয়ে পরীক্ষা করা হবে: ২ জন রিসেপশনিস্ট, ২ জন ৪০ বছরের বেশি বয়সী মালিক, আর ১ জন ক্লায়েন্ট। কেউ তাঁদের সাহায্য করবেন না। ৫ জনের মধ্যে কমপক্ষে ৪ জন যদি প্রতিটা কাজ নির্ধারিত সময়ের মধ্যে শেষ করতে পারেন, তবেই release হবে।", "Before each release, 5 ordinary people (2 receptionists, 2 owners over 40, 1 client) try these tasks without help. Release only if at least 4 of 5 finish each task within the time.") },
    { table: { cols: [5, 2, 3], head: [L("কাজ", "Task"), "Role", L("সময়ের সীমা", "Time limit")], rows: tests } },
    { h2: L("15.5 নতুন Non-functional Requirements", "15.5 New non-functional requirements") },
    { table: { cols: [1.3, 2.2, 6.5], head: ["ID", L("বিষয়", "Area"), L("প্রয়োজন", "Requirement")], rows: newNFR.map(([a, b, c]) => [{ t: a, bold: true }, b, c]) } },

    // 16 new features
    { h1: L("16. নতুন ফিচার: যে সমস্যাগুলো সমাধান হবে", "16. New Features and the Problems They Solve") },
    { p: L("নিচে ৩৪টা নতুন requirement আছে। প্রতিটার অগ্রাধিকার দেওয়া আছে: MVP মানে প্রথম বিক্রির সংস্করণের আগেই লাগবে, “শীঘ্রই” মানে MVP-র ঠিক পরে, “পরে” মানে ১০টা স্টুডিও চালু হওয়ার পরে। কোনটাই এখনো বানানো হয়নি।", "34 new requirements follow. Priority: MVP = needed before the first sellable version; Soon = right after MVP; Later = after 10 studios. None are built yet.") },
    ...frGroups.flatMap(([title, rows]) => [
      { h2: title },
      { table: { cols: [1.7, 5.6, 1.2, 1.5], head: ["ID", L("প্রয়োজন", "Requirement"), L("অগ্রাধিকার", "Priority"), "Role"], rows: frRows(rows) } }
    ]),
    { h2: L("16.6 নতুন Business Rules", "16.6 New business rules") },
    { table: { cols: [1.2, 3.4, 5.4], head: ["ID", L("যখন", "When"), L("তখন", "Then")], rows: newBR.map(([a, b, c]) => [{ t: a, bold: true }, b, c]) } },
    { h2: L("16.7 কোন ধাপে কোনটা বানানো হবে", "16.7 Which phase builds what") },
    { table: { cols: [1.4, 5.4, 3.2], head: [L("ধাপ", "Phase"), L("নতুন যা যোগ হলো", "Added"), L("কেন এই ধাপে", "Why here")], rows: [
      ["2", "FR-SAFE-08, FR-EASY-01, FR-SAFE-06", L("লগইন আর role বানানোর সময়েই এগুলো করা সবচেয়ে সহজ", "Natural to build with login and roles")],
      ["3", "FR-SAFE-01…03, FR-EASY-04, 08, 09, FR-GROW-01, 05, FR-BD-03, FR-OFF-02", L("কাউন্টারে টাকার নিরাপত্তা আর শুরু করার বাধা দূর করা। এগুলো ছাড়া প্রথম জিম চালু হবে না।", "Counter money safety and onboarding; the first gym cannot go live without them")],
      ["4", "FR-EASY-02, FR-EASY-06", L("ক্লায়েন্ট আর নতুন মালিক যেন নিজে নিজে শুরু করতে পারেন", "Self-serve start for clients and new owners")],
      ["5", L("সব “শীঘ্রই”: অফলাইন কাউন্টার, PIN, ছবি, অনুশীলন মোড, রমজান মোড, ক্লায়েন্টের লিংক, “হারিয়ে যাচ্ছেন” তালিকা, প্রিন্ট, খরচের খাতা", "All “Soon”: offline counter, PIN, photo, practice mode, Ramadan mode, client link, drifting list, print, expense book"), L("pilot স্টুডিওগুলোর মতামত দেখে ক্রম ঠিক হবে", "Order set by pilot feedback")],
      ["6", L("সব “পরে”: ভয়েস দিয়ে খোঁজা, OCR, রেফারেল, কমিশন, কম ডেটা মোড, ঈদের SMS", "All “Later”: voice, OCR, referral, commission, low-data mode, Eid SMS"), L("১০টা স্টুডিও চালু হওয়ার পরে", "After 10 studios")]
    ] } },
    { note: L("**সীমা রক্ষা:** MVP-তে নতুন যোগ হয়েছে ১৫টা requirement, এর বেশিরভাগই ছোট কাজ। ধাপ ৩-এর সময় আনুমানিক ১ সপ্তাহ বাড়তে পারে। এর বাইরে নতুন কিছু MVP-তে ঢোকাতে হলে Owner-এর অনুমোদন লাগবে।", "**Scope guard:** 15 requirements were added to the MVP, most of them small. Phase 3 may grow by about 1 week. Anything further needs Owner approval before entering the MVP."), fill: C.viewSoft },
    { h2: L("16.8 নতুন বাকি সিদ্ধান্ত", "16.8 New open issues") },
    { table: { cols: [1.3, 5, 3.7], head: ["ID", L("প্রশ্ন", "Question"), L("অবস্থা", "Status")], rows: [
      ["OI-06", L("অফলাইনে শুধু চেক-ইন চলবে, নাকি নগদ টাকা রেকর্ডও?", "Offline: check-in only, or cash too?"), L("প্রস্তাব: দুটোই, কিন্তু অফলাইনে টাকা ফেরত দেওয়া যাবে না", "Proposed: both, but no refunds offline")],
      ["OI-07", L("মেম্বারের ছবি কতদিন রাখা হবে, অনুমতির লেখা কী হবে?", "Member photo retention and consent text?"), L("আইনি পরামর্শ বাকি", "Needs legal review")],
      ["OI-08", L("WhatsApp support কে চালাবেন, কোন সময়ে?", "Who staffs WhatsApp support, which hours?"), L("প্রস্তাব: সকাল ১০টা থেকে রাত ৮টা", "Proposed: 10:00–20:00")],
      ["OI-09", L("ফোন OTP-র খরচ কে দেবে, স্টুডিও নাকি আমরা?", "Who pays for OTP SMS: studio or us?"), L("প্রস্তাব: আমরা, প্ল্যানের দামের মধ্যে", "Proposed: us, included in plan")]
    ] } }
  ];

  return { blocks, count: frGroups.reduce((n, [, r]) => n + r.length, 0) };
};
