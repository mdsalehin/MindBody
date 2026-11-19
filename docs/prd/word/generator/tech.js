const { C } = require("./lib");

module.exports = (lang) => {
  const L = (bn, en) => (lang === "bn" ? bn : en);
  const Y = { t: "✓", fill: C.yesSoft, color: C.yes, bold: true, align: "center" };
  const N = { t: "✗", fill: C.noSoft, color: C.no, bold: true, align: "center" };
  const O = { t: L("নিজের", "Own"), fill: C.coachSoft, color: C.coach, bold: true, align: "center" };
  const R = { t: L("পড়া", "Read"), fill: C.viewSoft, color: C.view, bold: true, align: "center" };
  const roleFill = [C.brand, C.admin, C.owner, C.desk, C.coach, C.client];

  const meta = {
    title: L("PulseStudio — Technical Design ও API", "PulseStudio — Technical Design & API"),
    kicker: L("TDD · কীভাবে বানানো হবে", "TDD · How it is built"),
    subtitle: L("Architecture, database, endpoint, নিজে থেকে চলা কাজ, নিরাপত্তা। SELISE Blocks OS + React।", "Architecture, data model, endpoints, scheduled jobs and security on SELISE Blocks OS + React."),
    docId: "PS-TDD-001", version: "2.1", confidential: L("অভ্যন্তরীণ", "Internal"),
    meta: [["Document ID", "PS-TDD-001"], [L("সংস্করণ", "Version"), "2.1"], [L("তারিখ", "Date"), L("১৮ নভেম্বর ২০২৬", "18 November 2026")], [L("অবস্থা", "Status"), L("খসড়া: M1–M3-এর ডিজাইন", "Draft: design for M1–M3")], [L("কিসের ভিত্তিতে", "Implements"), "PS-PRD-001 v4.1"], ["Blocks project", "Df5dcc33cc7b4429bad1a357a1d9ae617 (dev)"]]
  };

  const fn = (name, callers, input, output, errors, rules, frs) => [
    { h3: name },
    { table: { cols: [2, 8], rows: [
      [{ t: L("কে ডাকতে পারবে", "Callers"), bold: true, fill: C.soft }, callers],
      [{ t: L("ধরন", "Trigger"), bold: true, fill: C.soft }, name === "paymentWebhook" ? L("HTTP POST · Public (gateway-এর signature যাচাই করা হয়)", "HTTP POST · Public (gateway signature verified)") : L("HTTP POST · Token (লগইন করা ইউজার) · sync", "HTTP POST · Token (signed-in user) · sync")],
      [{ t: L("ইনপুট", "Input"), bold: true, fill: C.soft }, { t: input }],
      [{ t: L("আউটপুট", "Output"), bold: true, fill: C.soft }, { t: output }],
      [{ t: L("ভুল (error code)", "Errors"), bold: true, fill: C.soft }, errors],
      [{ t: L("কী করে", "Behaviour"), bold: true, fill: C.soft }, rules],
      [{ t: L("যে requirement পূরণ করে", "Implements"), bold: true, fill: C.soft }, frs]
    ] } }
  ];

  function endpointMap() {
    const REQ = require("./data/requirements");
    const order = { M1: 1, M2: 2, M3: 3, BL: 4 };
    const map = {};
    for (const r of REQ) for (const a of r.api) {
      const name = a.split(/[ (]/)[0];
      if (/^(DG|IAM|Storage|workflow)/.test(a) || !name) continue;
      const e = (map[name] = map[name] || { ms: "BL", frs: [] });
      if (order[r.ms] < order[e.ms]) e.ms = r.ms;
      e.frs.push(r.id);
    }
    return Object.entries(map).sort((a, b) => order[a[1].ms] - order[b[1].ms] || a[0].localeCompare(b[0]))
      .map(([n, e]) => [{ t: n, bold: true }, e.ms === "BL" ? "Backlog" : e.ms, e.frs.join(", ")]);
  }

  const blocks = [
    { h1: "Document Control" },
    { table: { cols: [1.2, 2, 6.8], head: [L("সংস্করণ", "Version"), L("তারিখ", "Date"), L("পরিবর্তন", "Change")], rows: [["1.0", "16-11-2026", L("প্রথম সংস্করণ: architecture, ১৮টা টেবিল, ২১টা function, ৬টা নিজে থেকে চলা কাজ", "First version: architecture, 18 tables, 21 functions, 6 scheduled jobs")], ["2.0", "17-11-2026", L("PRD v4.0-এর সাথে মেলানো: ফোন OTP, সব টাকার পদ্ধতি, ১৩টা নতুন endpoint (§6.6), নতুন টেবিল ও ঘর, কোন endpoint কোন মাইলস্টোনে (§6.7)", "Aligned with PRD v4.0: phone OTP, all payment methods, 13 new endpoints (§6.6), new tables and fields, endpoint-to-milestone map (§6.7)")], ["2.1", "18-11-2026", L("PRD v4.1-এর সাথে মেলানো: PRD-র অধ্যায়ের নাম দিয়ে রেফারেন্স, user story ID (US-101…US-309), অবস্থা M1–M3", "Aligned with PRD v4.1: PRD references by chapter name, user story IDs (US-101…US-309), status M1–M3")]] } },
    { note: L("**এখানে লেখা endpoint আর টেবিলের বেশিরভাগই ডিজাইন, এখনো বানানো হয়নি।** কোনটা কোডে আছে, সেটা §10-এ আলাদা করে লেখা। Blocks-এর ঠিক কোন সিনট্যাক্সে access policy লিখতে হয়, সেটা M1-এ বানানোর সময় যাচাই করা হবে।", "**Most endpoints and tables here are design, not yet built.** §10 lists what exists in code today. Exact Blocks access-policy syntax will be verified while building Phase 2.") },

    // 1
    { h1: L("1. ভূমিকা", "1. Introduction") },
    { p: L("PRD (PS-PRD-001)-তে বলা আছে **কী** বানাতে হবে। এই document বলে **কীভাবে** বানাতে হবে: কোন অংশ কোথায় চলে, ডেটা কোথায় থাকে, কোন endpoint কে ডাকতে পারে, আর কোন কাজ নিজে থেকে চলে।", "PS-PRD-001 says **what** to build. This document says **how**: where each part runs, where data lives, which endpoint each role may call, and which jobs run on their own.") },
    { h2: L("1.1 শব্দের মানে", "1.1 Terms") },
    { table: { cols: [2.5, 7.5], head: [L("শব্দ", "Term"), L("মানে", "Meaning")], rows: [
      ["Endpoint", L("একটা ঠিকানা, যেটা ডাকলে server একটা নির্দিষ্ট কাজ করে। যেমন “বুক করো”।", "An address the app calls to make the server do one job, e.g. “book this class”.")],
      ["Data Gateway", L("Blocks-এর database, যা নিজে থেকেই প্রতিটা টেবিলের জন্য পড়া আর লেখার endpoint বানিয়ে দেয় (GraphQL)।", "Blocks database that auto-generates read/write endpoints per table (GraphQL).")],
      ["Logic Function", L("আমাদের লেখা server কোড (Node.js), যেখানে এমন নিয়ম থাকে যা ভাঙা যাবে না। যেমন বুকিং আর টাকা।", "Our own server code (Node.js) for rules that must not be bypassed, e.g. booking and money.")],
      ["Workflow", L("নির্দিষ্ট সময়ে নিজে থেকে চলা কাজ। যেমন প্রতিদিন সকাল ৯টায় SMS পাঠানো।", "A job that runs on a schedule, e.g. SMS at 09:00 daily.")],
      ["Proxy", L("বাইরের সার্ভিসে (SMS, bKash) কল পাঠানোর পথ, যাতে গোপন key ব্রাউজারে না যায়।", "Passthrough to outside services (SMS, bKash) that keeps secret keys off the browser.")],
      ["Token", L("লগইনের পর পাওয়া প্রমাণপত্র। প্রতিটা কলের সাথে যায়, আর এটা দেখেই server জানে কে ডাকছে।", "Proof of login sent with every call; tells the server who is calling.")],
      ["studioId", L("প্রতিটা record-এ রাখা স্টুডিওর id। এটা দিয়েই এক স্টুডিওর ডেটা আরেক স্টুডিও থেকে আলাদা থাকে।", "Studio id on every record; keeps studios' data apart.")]
    ] } },

    // 2 architecture
    { h1: L("2. Architecture", "2. Architecture") },
    { h2: L("2.1 অংশগুলো", "2.1 Components") },
    { table: { cols: [2.4, 2.6, 5], head: [L("অংশ", "Component"), L("প্রযুক্তি", "Technology"), L("দায়িত্ব", "Responsibility")], rows: [
      [L("Web app", "Web app"), "React 18 + Vite + TanStack Query", L("সব স্ক্রিন। Blocks-এর সাথে শুধু @seliseblocks/client দিয়ে কথা বলে", "All screens; talks to Blocks only via @seliseblocks/client")],
      ["IAM", "Blocks IAM", L("লগইন, sign up, invite, role, permission, organization (প্রতি স্টুডিও একটা)", "Login, sign-up, invites, roles, permissions, organization per studio")],
      ["Data", "Blocks Data Gateway", L("১৮টা টেবিল, access policy, validation", "18 tables, access policies, validation")],
      ["Functions", "Blocks Logic", L("বুকিং, টাকা, চেক-ইন, ক্যাশ মেলানো ইত্যাদি ২১টা endpoint", "21 endpoints: booking, money, check-in, cash close…")],
      ["Workflows", "Blocks Logic", L("৬টা নির্দিষ্ট সময়ের কাজ", "6 scheduled jobs")],
      ["Proxy + Secrets", "Blocks Logic Proxy, Secrets", L("SMS কোম্পানি, bKash আর কার্ড gateway", "SMS provider, bKash and card gateways")],
      ["Mail", "Blocks Mail", L("Invite, activation, রসিদ (ইমেইল থাকলে)", "Invites, activation, receipts (when email exists)")],
      ["Storage", "Blocks Storage", L("লোগো, export ফাইল, waiver", "Logos, export files, waivers")],
      ["Localization", "Blocks Localization", L("বাংলা আর ইংরেজি লেখা", "Bangla and English strings")]
    ] } },
    { h2: L("2.2 একটা কল কীভাবে চলে", "2.2 How one call flows") },
    { ol: [
      L("ইউজার একটা বোতাম চাপেন, যেমন “নগদ পেয়েছি”।", "The user presses a button, e.g. “Cash received”."),
      L("React একটা ছোট JSON প্যাকেট বানায়: {clientId, passProductId, amount}।", "React builds a small JSON payload: {clientId, passProductId, amount}."),
      L("blocksClient.logic.functions.call(\"sellPass\", payload) লগইনের token সাথে নিয়ে পাঠায়।", "blocksClient.logic.functions.call(\"sellPass\", payload) sends it with the login token."),
      L("Blocks token যাচাই করে কে ডাকছে, তার ভূমিকা কী, আর কোন স্টুডিওর লোক।", "Blocks verifies the token: who, which role, which studio."),
      L("Function নিয়ম মেলায় (permission, টাকার পরিমাণ, bKash ID), তারপর Data-তে লেখে: ClientPass, Payment, AuditLog।", "The function checks rules (permission, amount, bKash ID) and writes ClientPass, Payment, AuditLog."),
      L("দরকার হলে Proxy দিয়ে SMS-এ রসিদ পাঠায়।", "It sends an SMS receipt through the proxy."),
      L("ফলাফল {ok:true, receiptNo} ফেরত আসে, আর React স্ক্রিন আপডেট করে।", "It returns {ok:true, receiptNo}; React refreshes the screen.")
    ] },
    { h2: L("2.3 কোন কাজ কোথায় যাবে: সিদ্ধান্তের নিয়ম", "2.3 Where logic lives: decision rule") },
    { table: { cols: [5, 5], head: [L("Data Gateway-তে সরাসরি (GraphQL)", "Directly via Data Gateway (GraphQL)"), L("Logic Function দিয়ে", "Via a Logic Function")], rows: [[
      L("সব কিছু পড়া (access policy অনুযায়ী)। আর সাধারণ master data লেখা, শুধু Owner: Location, Room, ClassType, PassProduct, Studio-র সেটিং।", "All reads (subject to policy); simple master data writes by Owner only: Location, Room, ClassType, PassProduct, Studio settings."),
      L("যেখানে টাকা, সিট, permission-এর হিসাব, বা একসাথে একাধিক টেবিল জড়িত: বুকিং, চেক-ইন, পেমেন্ট, ফেরত, ক্যাশ, রুটিন, invite, ছুটি।", "Anything with money, seats, permissions or several tables at once: booking, check-in, payments, refunds, cash, schedule rules, invites, holidays.")
    ]] } },
    { h2: L("2.4 Environment", "2.4 Environments") },
    { table: { cols: [2, 4, 4], head: ["Env", L("ঠিকানা", "Address"), L("অবস্থা", "Status")], rows: [
      ["dev", "https://dfeepq.slsblx.com", L("চালু: স্থানীয়ভাবে :5173 port-এ চলে", "Live; local run on :5173")],
      ["prod", L("নিজের ডোমেইন (যেমন app.pulsestudio.com.bd)", "Own domain (e.g. app.pulsestudio.com.bd)"), L("Pilot-এর আগে Blocks portal থেকে বানাতে হবে", "To create in Blocks portal before pilot")]
    ] } },

    // 3 security
    { h1: L("3. নিরাপত্তা, ভূমিকা আর স্টুডিও আলাদা রাখা", "3. Security, Roles and Tenant Isolation") },
    { h2: L("3.1 প্রতিটা স্টুডিও আলাদা", "3.1 One studio = one organization") },
    { ul: [
      L("প্রতিটা স্টুডিওর জন্য Blocks IAM-এ একটা Organization। স্টাফ আর ক্লায়েন্ট সেই organization-এর সদস্য।", "Each studio is a Blocks IAM organization; staff and clients are its members."),
      L("প্রতিটা টেবিলে studioId থাকে। Access policy এমনভাবে লেখা, যাতে ইউজার শুধু নিজের organization-এর studioId-এর record দেখে।", "Every table has studioId; access policies restrict rows to the caller's organization."),
      L("Function সবসময় token থেকে studioId নেয়। ইনপুটে কেউ অন্য studioId পাঠালেও সেটা মানা হয় না।", "Functions take studioId from the token, never from input.")
    ] },
    { h2: L("3.2 Role আর permission", "3.2 Roles and permissions") },
    { p: L("Blocks IAM-এ ৫টা role, আর প্রতিটা role-কে কিছু permission দেওয়া। প্রতিটা function শুরুতেই দেখে নেয় ডাকা মানুষের সেই permission আছে কি না।", "Five IAM roles; each function checks the caller's permission first.") },
    { table: { cols: [3.4, 1.3, 1.3, 1.3, 1.3, 1.3], head: ["Permission", "platform-admin", "owner", "front-desk", "instructor", "client"], headFill: roleFill, rows: [
      ["studio.manage", N, Y, N, N, N], ["staff.manage", N, Y, N, N, N], ["schedule.manage", N, Y, N, N, N],
      ["session.cancel", N, Y, Y, N, N], ["client.create", N, Y, Y, N, O], ["client.read", N, Y, Y, R, O],
      ["booking.manage", N, Y, Y, N, O], ["checkin.perform", N, Y, Y, O, N], ["pass.sell", N, Y, Y, N, O],
      ["payment.record", N, Y, Y, N, N], ["payment.refund", N, Y, N, N, N], ["cash.close", N, Y, O, N, N],
      ["report.view", N, Y, N, N, N], ["dues.view", N, Y, Y, N, O], ["data.export", N, Y, N, N, N],
      ["platform.studios", Y, N, N, N, N]
    ].map((r) => [{ t: r[0], bold: true }, ...r.slice(1)]) } },
    { h2: L("3.3 প্রতিটা টেবিলে কে কী পারবে (Data access policy)", "3.3 Data access policies") },
    { p: L("সব টেবিল Custom access-এ রাখা, policy অনুযায়ী। “Function” মানে সরাসরি লেখা যাবে না, শুধু function দিয়েই লেখা যাবে।", "All tables use Custom access with policies. “Function” = no direct write; only functions write.") },
    { table: { cols: [2.4, 3.8, 3.8], head: [L("টেবিল", "Table"), L("পড়তে পারবে", "Read"), L("লিখতে পারবে", "Write")], rows: [
      ["Studio, Location, Room, ClassType, PassProduct", L("স্টুডিওর সব সদস্য। ক্লায়েন্ট শুধু চালু থাকা জিনিস", "All studio members (clients: active items)"), "Owner"],
      ["StaffMember", L("Owner, Front Desk। Instructor নিজেরটা", "Owner, Front Desk; Instructor own"), "Function"],
      ["ScheduleRule, ClassSession", L("স্টুডিওর সব সদস্য", "All studio members"), "Function"],
      ["Client", L("Owner, Front Desk। ক্লায়েন্ট নিজেরটা", "Owner, Front Desk; Client own"), L("Function। ক্লায়েন্ট নিজের নাম বদলাতে পারবে", "Function; Client edits own name")],
      ["ClientPass, Booking, Visit", L("Owner, Front Desk। Instructor শুধু নিজের ক্লাসের Booking। ক্লায়েন্ট নিজেরটা", "Owner, Front Desk; Instructor bookings of own sessions; Client own"), "Function"],
      ["Payment, CashClose", L("Owner। Front Desk নিজের নেওয়া টাকা আর আজকের দিন", "Owner; Front Desk own/today"), "Function"],
      ["AuditLog, SmsLog", "Owner", "Function"],
      ["Holiday", L("স্টুডিওর সব সদস্য", "All studio members"), "Function"]
    ] } },

    // 4 data model
    { h1: L("4. Data Model (১৮টা টেবিল)", "4. Data Model (18 tables)") },
    { p: L("টাইপগুলো Blocks-এর: String, Int, Float, Boolean, DateTime, ID। [] মানে তালিকা (array)। সব টেবিলে নিজে থেকেই ItemId, তৈরি আর বদলানোর সময় থাকে। ★ মানে টেবিলটা এখন কোডে আছে।", "Types are Blocks scalars; [] = array. ItemId and timestamps are automatic on every table. ★ = exists in code today.") },
    ...tables(),

    // 5 endpoints
    { h1: L("5. API: Data Gateway (নিজে থেকে তৈরি)", "5. API: Data Gateway (auto-generated)") },
    { p: L("প্রতিটা টেবিলের জন্য Blocks নিজে থেকেই এই GraphQL operation বানায়। নামের plural অংশ (যেমন ClassSessions) `blocks data schema list`-এর querySchema থেকে নিতে হবে, নিজে আন্দাজ করে লেখা যাবে না।", "Blocks generates these GraphQL operations per table. Take plural names from querySchema (`blocks data schema list`), never guess them.") },
    { table: { cols: [2.6, 3.8, 3.6], head: [L("কাজ", "Operation"), L("নাম (উদাহরণ: Room)", "Name (example: Room)"), L("React-এ", "In React")], rows: [
      [L("তালিকা / একটা", "List / one"), "query getRooms(input: DynamicQueryInput)", "collection(\"Room\").list() / get(id)"],
      [L("নতুন", "Create"), "mutation insertRoom(input)", "collection(\"Room\").create()"],
      [L("বদলানো", "Update"), "mutation updateRoom(filter, input)", "collection(\"Room\").update(id)"],
      [L("মোছা", "Delete"), "mutation deleteRoom(filter, input)", "collection(\"Room\").delete(id)"],
      [L("একসাথে অনেক", "Bulk"), "insertManyRoom / updateManyRoom", "data.graphql()"]
    ] } },
    { note: L("নিয়ম: টাকা বা সিটের টেবিলে (Booking, Payment, ClientPass, CashClose, Visit) সরাসরি insert, update বা delete policy দিয়ে বন্ধ। এগুলো শুধু §6-এর function দিয়েই হবে।", "Rule: direct insert/update/delete on money or seat tables (Booking, Payment, ClientPass, CashClose, Visit) is denied by policy; use §6 functions.", C.deskSoft) },

    { h1: L("6. API: Logic Functions (আমাদের endpoint)", "6. API: Logic Functions (our endpoints)") },
    { p: L("সব function JSON নেয় আর JSON ফেরত দেয়। ঠিক থাকলে আসে {ok:true, ...}। ভুল হলে আসে {ok:false, code, message}। সব error code §8-এ আছে। টাকার প্রতিটা কলে একটা idempotencyKey দিতে হয়, যাতে একই অনুরোধ দুইবার এলেও টাকা দুইবার না কাটে।", "All functions take and return JSON: {ok:true,…} or {ok:false, code, message}. Codes are in §8. Money calls take an idempotencyKey so retries never double-charge.") },
    { h2: L("6.1 স্টুডিও ও স্টাফ", "6.1 Studio and staff") },
    ...fn("bootstrapStudio", L("Owner (activation-এর ঠিক পরে)", "Owner (right after activation)"), '{ studioName, businessType: "ClassStudio"|"Gym", timeZone, currencyCode }', "{ ok, studioId, orgId }", "ALREADY_HAS_STUDIO", L("Organization আর Studio তৈরি করে, ইউজারকে owner role দেয়, আর ৩০ দিনের ট্রায়াল শুরু করে।", "Creates organization + Studio, grants owner role, starts 30-day trial."), "FR-ACC-01, FR-SET-01"),
    ...fn("inviteStaff", "owner", '{ fullName, phone, email?, roles: ["FrontDesk"|"Instructor"|"Owner"], canTeach }', "{ ok, staffId, status: \"Invited\" }", "PHONE_IN_USE, NOT_ALLOWED", L("IAM-এ ইউজার তৈরি করে, activation মেইল যায় (লিংক ৭ দিন চলে)। StaffMember তৈরি হয়, স্ট্যাটাস Invited। AuditLog-এ লেখা থাকে।", "Creates IAM user with activation mail (7-day link), StaffMember Invited, AuditLog."), "FR-ACC-02"),
    ...fn("setStaffStatus", "owner", '{ staffId, status: "Active"|"Deactivated" }', "{ ok, flaggedSessions: n }", "LAST_OWNER, NOT_ALLOWED", L("Deactivate করলে IAM-এ লগইন বন্ধ হয়, আর তার ভবিষ্যতের ক্লাসে needsSubstitute=true পড়ে। শেষ Owner-কে deactivate করা যায় না।", "Deactivate disables IAM login and flags future sessions needsSubstitute; the last owner cannot be removed."), "FR-ACC-03"),
    { h2: L("6.2 রুটিন", "6.2 Schedule") },
    ...fn("createScheduleRule", "owner", "{ classTypeId, roomId, instructorId, daysOfWeek: [1,3], startTime: \"07:00\", startDate: \"2026-11-16\", weeks, capacity }", "{ ok, ruleId, sessionsCreated }", "INVALID_RULE, CLASH_ROOM, CLASH_INSTRUCTOR, OVER_CAPACITY, INSTRUCTOR_CANNOT_TEACH", L("planClasses() এখন ব্রাউজারে চলে, এটা এখানে সরানো হবে। স্টুডিওর সময় অঞ্চল অনুযায়ী তারিখ বানায়, server-এ আবার clash চেক করে, তারপর Rule আর সব Session একসাথে লেখে।", "Runs planClasses() (moved from the browser) in the studio time zone, re-checks clashes server-side, writes rule + sessions."), "FR-SCH-02…04"),
    ...fn("cancelSession", "owner, front-desk", "{ sessionId, reason }", "{ ok, refunded: n, smsQueued: n }", "NOT_FOUND, ALREADY_CANCELLED", L("Session-এর স্ট্যাটাস Cancelled হয়। সব বুকিং বাতিল হয়ে ক্রেডিট ফেরত যায়, আর সবাইকে SMS যায়। restoreSession উল্টোটা করে, কিন্তু বুকিং ফিরিয়ে আনে না।", "Sets Cancelled, cancels bookings with credit back, queues SMS. restoreSession reverses (bookings not restored)."), "FR-SCH-05, BR-08"),
    ...fn("declareHoliday", "owner", "{ date, reason }", "{ ok, sessionsCancelled, passesExtended }", "PAST_DATE", L("সেদিনের প্রতিটা ক্লাসের জন্য cancelSession চালায়। চালু থাকা মাসিক পাসের মেয়াদ ১ দিন বাড়ায়।", "Runs cancelSession for that date and extends active monthly passes by 1 day."), "FR-SET-06, BR-18"),
    { h2: L("6.3 ক্লায়েন্ট, বুকিং আর চেক-ইন", "6.3 Clients, booking and check-in") },
    ...fn("createClient", L("owner, front-desk, client (নিজের sign up)", "owner, front-desk, client (self sign-up)"), "{ fullName, phone, email?, gender? }", "{ ok, clientId }", "PHONE_EXISTS, INVALID_PHONE", L("ফোন নম্বরকে +880 ফরম্যাটে আনে। এক স্টুডিওতে একই ফোন দুইবার রাখা যায় না।", "Normalises phone to +880 format; unique per studio."), "FR-ACC-04, FR-ACC-05"),
    ...fn("bookSession", L("client (নিজের), front-desk, owner", "client (own), front-desk, owner"), "{ sessionId, clientId? }", "{ ok, bookingId, status: \"Booked\"|\"Waitlisted\", position?, clientPassId? }", "GYM_MODE, SESSION_CANCELLED, ALREADY_BOOKED, NO_VALID_PASS, WOMEN_ONLY, SESSION_STARTED", L("যে পাস আগে শেষ হবে সেটা বাছে। সিট খালি থাকলে bookedCount একটা শর্তসাপেক্ষ update দিয়ে বাড়ায় (bookedCount = আগের মান হলে তবেই)। মান বদলে গেলে আবার চেষ্টা করে, তাই একই সিট দুইবার বিক্রি হয় না। ফুল হলে ওয়েটলিস্টে দেয়। SMS পাঠায়।", "Picks pass expiring first; increments bookedCount with a conditional update (filter bookedCount = old value) and retries, so a seat is never sold twice; else waitlists. Sends SMS."), "FR-BKG-01…02, BR-01…03"),
    ...fn("cancelBooking", L("client (নিজের), front-desk, owner", "client (own), front-desk, owner"), "{ bookingId, confirmLate? }", "{ ok, status, creditReturned, promotedBookingId? }", "LATE_CANCEL_CONFIRM_REQUIRED, NOT_FOUND", L("সময় দেখে ফ্রি নাকি late cancel ঠিক করে। তারপর ওয়েটলিস্টের প্রথম যোগ্য জনকে বুক করে দেয়।", "Applies free/late rule, then promotes the first eligible waitlisted client."), "FR-BKG-03…04, BR-04…06"),
    ...fn("checkIn", L("front-desk, owner, instructor (নিজের ক্লাস)", "front-desk, owner, instructor (own sessions)"), "{ phone? | qrToken? | clientId?, sessionId? }", "{ ok, result: \"OK\"|\"OK_IN_GRACE\", visitId, due?, visitCount }", "CLIENT_NOT_FOUND, MEMBERSHIP_EXPIRED, NOT_BOOKED, ALREADY_CHECKED_IN, WOMEN_ONLY", L("জিম মোডে চালু থাকা পাস দেখে। স্টুডিও মোডে বুকিং দেখে। Visit লেখে, visitCount বাড়ায়, ৫ ভিজিট হলে roadTo5Done চিহ্ন দেয়।", "Gym: checks active pass; studio: checks booking. Writes Visit, increments visitCount, marks roadTo5Done at 5."), "FR-CHK-01…04, BR-16, BR-17"),
    { h2: L("6.4 পাস, টাকা আর ক্যাশ", "6.4 Passes, money and cash") },
    ...fn("sellPass", "front-desk, owner", "{ clientId, passProductId, method: \"Cash\"|\"Bkash\"|\"Nagad\"|\"Rocket\"|\"Card\"|\"Bank\", amountPaid, dueDate?, trxId?, paidAt?, idempotencyKey }", "{ ok, clientPassId, paymentId, receiptNo, admissionFeeApplied }", "AMOUNT_MISMATCH, TRX_ID_REQUIRED, DUPLICATE_TRX_ID, INTRO_NOT_ELIGIBLE, DUPLICATE_REQUEST", L("দাম আর ভর্তি ফি মিলিয়ে দেখে। আগের পাস চালু থাকলে নতুনটা তার মেয়াদ শেষ থেকে শুরু হয়। ClientPass, Payment (যে কর্মী নিল তার নামে, রসিদ নম্বরসহ) আর AuditLog লেখে, SMS-এ রসিদ পাঠায়।", "Validates price + admission fee; extends from current end if active; writes ClientPass, Payment (receivedBy, receiptNo), AuditLog; SMS receipt."), "FR-PAY-01, FR-PAS-02, BR-11, BR-12, BR-14"),
    ...fn("startOnlinePayment", "client", "{ passProductId, method: \"BkashOnline\"|\"Card\", idempotencyKey }", "{ ok, paymentId, redirectUrl }", "GATEWAY_UNAVAILABLE", L("Pending অবস্থায় Payment তৈরি করে, তারপর Proxy দিয়ে gateway-তে পেমেন্ট শুরু করে।", "Creates Pending Payment and a gateway payment through the proxy."), "FR-PAY-02"),
    ...fn("paymentWebhook", "bKash / card gateway", L("gateway-এর পাঠানো তথ্য", "Gateway payload"), "200 OK", "BAD_SIGNATURE (401)", L("gateway-এর signature যাচাই করে। Payment-কে Paid করে, ClientPass চালু করে, রসিদ পাঠায়। একই webhook দুইবার এলেও কাজ একবারই হয় (idempotent)।", "Verifies signature, marks Paid, issues ClientPass, sends receipt; idempotent."), "FR-PAY-02, FR-PAY-03"),
    ...fn("refundPayment", "owner", "{ paymentId, amount, reason }", "{ ok, refundPaymentId }", "NOT_ALLOWED (403), OVER_REFUND", L("ফেরতের জন্য একটা নেগেটিভ Payment লেখে। দরকার হলে পাস বাতিল করে। AuditLog বাধ্যতামূলক।", "Writes a negative Payment linked by refundOf, optionally cancels the pass, AuditLog required."), "FR-PAY-05"),
    ...fn("freezePass", "owner, front-desk", "{ clientPassId, days, fee? }", "{ ok, newEndsAt }", "ALREADY_FROZEN, OVER_LIMIT", L("পাসকে Frozen করে, frozenUntil বসায়, আর মেয়াদ সেই কয়দিন বাড়ায়।", "Sets Frozen, frozenUntil, extends endsAt."), "FR-PAS-04"),
    ...fn("closeCashDay", L("front-desk (নিজের), owner", "front-desk (own), owner"), "{ countedCash, reason? }", "{ ok, cashCloseId, expectedCash, expectedBkash, difference }", "ALREADY_CLOSED, REASON_REQUIRED", L("আজ এই কর্মী যত নগদ আর bKash নিয়েছেন তার যোগফল বের করে। গরমিল থাকলে কারণ চায়, আর Owner-কে জানায়।", "Sums today's payments by this staff; mismatch requires reason and alerts Owner."), "FR-PAY-04, BR-13"),
    { h2: L("6.5 রিপোর্ট আর Admin", "6.5 Reports and admin") },
    ...fn("getDashboard", "owner", "{ date }", "{ revenueByMethod, checkIns, activeMembers, dueCount, atRisk: [] }", "NOT_ALLOWED", L("অনেক টেবিলের হিসাব একসাথে করে ফেরত দেয়। শুধু পড়ে, কিছু লেখে না।", "Aggregates read-only."), "FR-REP-01"),
    ...fn("getDueList", "owner, front-desk", "{ }", "[{ clientId, name, phone, expiredOn, amountDue, daysOverdue }]", "NOT_ALLOWED", L("যাদের পাস Expired আর টাকা দেয়নি, তাদের তালিকা।", "Lists Expired, unpaid passes."), "FR-COM-02"),
    ...fn("exportData", "owner", "{ }", "{ ok, fileId, url }", "NOT_ALLOWED", L("সব টেবিলের CSV বানায়, zip করে Storage-এ রাখে, আর ১ ঘণ্টা চলে এমন একটা লিংক দেয়।", "Writes CSVs to a zip in Storage; returns a 1-hour link."), "FR-REP-02"),
    ...fn("grantSupportAccess", "owner", "{ hours }", "{ ok, until }", "-", L("SupportGrant লেখে। Platform admin শুধু ততক্ষণ এই স্টুডিওর ডেটা পড়তে পারবেন।", "Writes SupportGrant; platform admin may read until then."), L("PRD: গোপনীয়তা, নিরাপত্তা ও আইন", "PRD: Privacy, Security and Compliance")),
    ...fn("platformSetStudioStatus", "platform-admin", "{ studioId, status: \"Active\"|\"ReadOnly\"|\"Suspended\" }", "{ ok }", "NOT_ALLOWED", L("ভাড়া না দিলে স্টুডিও বন্ধ বা চালু করে। ডেটা মোছে না।", "Billing enforcement; never deletes data."), "BR-20"),

    { h2: L("6.6 নতুন endpoint (v2.0)", "6.6 New endpoints (v2.0)") },
    { p: L("PRD v4.0-এর নতুন requirement-এর জন্য। সবগুলো Token-যুক্ত HTTP POST; টাকার কলে idempotencyKey বাধ্যতামূলক। inviteStaff এখন ফোন দিয়ে (SMS লিংক), আর sellPass সব পদ্ধতি, আংশিক টাকা (amountPaid < দাম হলে বাকি due) আর পেছনের তারিখ (paidAt) নেয়।", "For the new PRD v4.0 requirements. All are Token HTTP POST; money calls require an idempotencyKey. inviteStaff now works by phone (SMS link), and sellPass takes all methods, part-payment (amountPaid < price creates a due) and back-dating (paidAt).") },
    ...fn("collectDue", "front-desk, owner", "{ clientPassId, amount, method, trxId?, paidAt?, idempotencyKey }", "{ ok, paymentId, receiptNo, remainingDue }", "OVER_PAYMENT, TRX_ID_REQUIRED, DUPLICATE_TRX_ID, BACKDATE_NOT_ALLOWED", L("কিস্তির টাকা নেয়, বাকি কমায়, রসিদ SMS পাঠায়। paidAt ৩ দিনের বেশি পেছনে হলে শুধু owner। বন্ধ ক্যাশ দিনে গেলে “পরে যোগ” হিসেবে চিহ্নিত।", "Takes an instalment, reduces the due, sends a receipt SMS. paidAt more than 3 days back is owner-only; landing on a closed cash day marks it “added later”."), "FR-GROW-01, FR-PAY-08, FR-SAFE-03"),
    ...fn("voidPayment", L("front-desk (নিজের, দিন খোলা থাকলে), owner", "front-desk (own, day open), owner"), "{ paymentId, reason }", "{ ok }", "REASON_REQUIRED, DAY_CLOSED, ALREADY_VOIDED", L("Payment মোছে না; voidedAt, voidedBy, voidReason বসায়, পাসের মেয়াদ ঠিক করে, AuditLog লেখে আর owner-কে SMS পাঠায়।", "Never deletes; sets voidedAt/voidedBy/voidReason, corrects the pass, writes AuditLog and SMSes the owner."), "FR-SAFE-02, BR-21"),
    ...fn("getAuditLog", "owner", "{ from, to, staffId?, action? }", "[{ at, staffName, action, entity, before, after }]", "NOT_ALLOWED", L("শুধু পড়ে। AuditLog টেবিলে কারও update/delete অনুমতি নেই, owner-এরও না।", "Read-only. No role has update/delete on AuditLog, including owner."), "FR-SAFE-01"),
    ...fn("importMembers", "owner", "{ fileId, chunk }", "{ ok, created, updated, failed: [{ row, reason }] }", "BAD_TEMPLATE, NOT_ALLOWED", L("Storage-এ রাখা Excel পড়ে; ৩০ সেকেন্ডের সীমার জন্য ২০০ সারি করে ভাগে চলে। ফোন দিয়ে মেলায়, তাই দুইবার দিলেও দুইবার তৈরি হয় না।", "Reads the Excel from Storage in chunks of 200 rows (30 s limit). Matches by phone, so re-imports create no duplicates."), "FR-BD-03"),
    ...fn("sendSms", L("শুধু অন্য function আর workflow (app সরাসরি না)", "Other functions and workflows only (not the app)"), "{ to, templateId, vars, kind: \"otp\"|\"receipt\"|\"reminder\"|\"promo\" }", "{ ok, segments, queued }", "QUOTA_EXCEEDED, OUTSIDE_HOURS, DNC_BLOCKED", L("SMS proxy দিয়ে পাঠায়। ভাগ (বাংলা ৭০, ইংরেজি ১৬০ অক্ষর) গোনে, মাসের কোটা মানে, reminder/promo শুধু ০৯:০০–২১:০০।", "Sends via the SMS proxy, counts segments (Bangla 70 / English 160 chars), enforces quota, reminders/promos only 09:00–21:00."), "FR-PAY-03, FR-COM-01, FR-GROW-05, BR-26"),
    ...fn("getSmsUsage", "owner", "{ month }", "{ usedSegments, quota, byKind }", "NOT_ALLOWED", L("এ মাসের SMS খরচ।", "This month's SMS usage."), "FR-GROW-05"),
    ...fn("sendClientLink", L("front-desk, owner, অথবা ক্লায়েন্ট নিজে ফোন নম্বর দিয়ে (Public, rate-limited)", "front-desk, owner, or the client by phone (Public, rate-limited)"), "{ phone }", "{ ok }", "RATE_LIMITED", L("১৫ মিনিটের এককালীন token SMS-এ পাঠায়; উত্তর সবসময় ok, যাতে কেউ বুঝতে না পারে নম্বরটা মেম্বার কিনা।", "Sends a one-time 15-minute token by SMS; always answers ok so membership cannot be probed."), "FR-GROW-02"),
    ...fn("getRetentionLists", "owner, front-desk", "{ }", "{ roadTo5: [], drifting: [] }", "NOT_ALLOWED", L("৫ ভিজিটের পথে কারা, আর ১৪ দিন না আসা সক্রিয় মেম্বার।", "Members on the Road to 5, and active members absent 14 days."), "FR-COM-03, FR-GROW-03"),
    ...fn("shiftSchedule", "owner", "{ from, to, shiftMinutes, openingHours?, preview }", "{ ok, sessionsAffected, smsQueued }", "RANGE_TOO_LONG, CLASH_ROOM, CLASH_INSTRUCTOR", L("preview=true হলে শুধু গোনে। পুরোনো সময় ScheduleShift-এ রাখে, শেষ তারিখে workflow ফিরিয়ে দেয়।", "preview=true only counts. Stores originals in ScheduleShift; a workflow reverts them after the end date."), "FR-BD-01, BR-25"),
    ...fn("syncOfflineQueue", "front-desk, owner", "{ items: [{ localId, type: \"checkIn\"|\"payment\", payload, at }] }", "{ applied: [], conflicts: [] }", "-", L("প্রতিটা item আলাদা idempotent কল হিসেবে চালায় (localId = idempotencyKey)। গোলমাল হলে OfflineConflict-এ রাখে, টাকা কখনো ফেলে দেয় না।", "Replays each item as an idempotent call (localId = idempotencyKey). Conflicts go to OfflineConflict; money is never dropped."), "FR-OFF-01, BR-23"),
    ...fn("importAttendanceLog", "owner", "{ fileId, deviceMap? }", "{ visitsAdded, unmatched: [] }", "BAD_FILE", L("ZKTeco-র export থেকে (deviceUserId, সময়) পড়ে Visit লেখে। আঙুলের ছাপ পড়ে না, রাখেও না।", "Reads (deviceUserId, time) from a ZKTeco export and writes Visits. Never reads or stores fingerprints."), "FR-CHK-07, BR-27"),
    ...fn("bulkAction", "owner", "{ clientIds, action: \"sms\"|\"extend\"|\"tag\", params }", "{ ok, affected }", "TOO_MANY (500+), NOT_ALLOWED", L("একটা AuditLog লাইন, সাথে সবার তালিকা। SMS হলে sendSms-এর সব নিয়ম মানে।", "One AuditLog entry with the member list. SMS obeys all sendSms rules."), "FR-PRO-02"),
    ...fn("requestDataErasure", "owner", "{ clientId, mode: \"export\"|\"erase\" }", "{ ok, fileUrl? }", "HAS_OPEN_DUE", L("export: ওই মেম্বারের সব ডেটা zip। erase: নাম, ফোন, ছবি মুছে “মুছে ফেলা মেম্বার #id”; টাকার অঙ্ক থাকে। ConsentRecord আর AuditLog-এ লেখা।", "export: zip of that member's data. erase: removes name, phone, photo → “Erased member #id”; amounts kept. Logged in ConsentRecord and AuditLog."), "FR-SAFE-09"),
    { h2: L("নতুন টেবিল ও ঘর", "New tables and fields") },
    { table: { cols: [2.4, 7.6], head: [L("টেবিল", "Table"), L("ঘর / পরিবর্তন", "Fields / change")], rows: [
      ["Payment", "+ voidedAt, voidedBy, voidReason, paidAt, enteredLate, method (Cash|Bkash|Nagad|Rocket|Card|Bank)"],
      ["ClientPass", "+ dueAmount, dueDate"],
      ["Enquiry", "name, phone, note, followUpOn, convertedClientId"],
      ["Expense", "type, amount, spentOn, note"],
      ["SmsLedger", "month, kind, segments, deliveredCount"],
      ["ConsentRecord", "clientId, kind (photo|sms|waiver), granted, at, withdrawnAt"],
      ["SavedView", "name, entity, filterJson, createdBy"],
      ["ScheduleShift", "from, to, shiftMinutes, originalsJson, revertedAt"],
      ["OfflineConflict", "localId, type, payloadJson, reason, resolvedBy"],
      ["DeviceUserMap", "deviceUserId, clientId"]
    ] } },
    { h2: L("6.7 কোন endpoint কোন মাইলস্টোনে", "6.7 Which endpoint ships in which milestone") },
    { p: L("PRD v4.0-এর requirement থেকে হিসাব করা: একটা endpoint যে মাইলস্টোনে প্রথম লাগে, সেখানেই বানাতে হবে।", "Computed from PRD v4.0 requirements: an endpoint is built in the first milestone that needs it.") },
    { table: { cols: [2.6, 1.2, 6.2], head: ["Endpoint", L("মাইলস্টোন", "Milestone"), L("যে requirement-এর জন্য", "Needed by")], rows: endpointMap() } },

    // 7 workflows + proxy
    { h1: L("7. নিজে থেকে চলা কাজ, Proxy আর বার্তা", "7. Scheduled Jobs, Proxies and Messages") },
    { h2: L("7.1 Workflow (সব সময় Asia/Dhaka)", "7.1 Workflows (Asia/Dhaka)") },
    { table: { cols: [2.6, 1.8, 5.6], head: [L("নাম", "Name"), L("কখন", "When"), L("কী করে", "What it does")], rows: [
      ["expirePasses", L("প্রতিদিন ০৬:০০", "Daily 06:00"), L("মেয়াদ পেরোনো পাসকে Expired করে, বকেয়ার তালিকা আপডেট করে", "Marks passes past endsAt as Expired; refreshes due list")],
      ["expiryReminders", L("প্রতিদিন ০৯:০০", "Daily 09:00"), L("যাদের মেয়াদ ৩ দিনে শেষ, তাদের SMS পাঠায় (SmsLog দেখে নেয় যাতে একই SMS দুইবার না যায়)", "SMS for passes ending in 3 days (deduplicated via SmsLog)")],
      ["roadTo5Nudge", L("প্রতিদিন ০৯:১৫", "Daily 09:15"), L("৫ ভিজিট হয়নি আর ৭ দিন আসেনি, এমন সদস্যদের SMS পাঠায় আর ঝুঁকির তালিকায় তোলে", "Nudge SMS for members idle 7 days before 5 visits; at-risk list")],
      ["markNoShows", L("প্রতি ১৫ মিনিট", "Every 15 min"), L("১৫ মিনিট আগে শেষ হওয়া ক্লাসের যারা চেক-ইন করেনি, তাদের Booked থেকে NoShow করে", "Booked → NoShow for sessions ended > 15 min")],
      ["ownerDailySummary", L("প্রতিদিন ২১:৩০", "Daily 21:30"), L("Owner-কে SMS: আজকের আয়, কতজন এল, বকেয়া কতজন, ক্যাশে গরমিল আছে কি না", "SMS: revenue, check-ins, dues, cash mismatches")],
      ["nightlyExport", L("প্রতিদিন ০২:০০", "Daily 02:00"), L("ব্যাকআপ হিসেবে CSV export Storage-এ রাখে", "CSV backup to Storage")]
    ] } },
    { h2: L("7.2 Proxy (বাইরের সার্ভিস)", "7.2 Proxies") },
    { table: { cols: [2.4, 3.6, 4], head: ["Proxy", L("Route", "Routes"), L("Secret", "Secrets")], rows: [
      ["sms", "POST /send { to, text }", L("SMS কোম্পানির API key (OI-01)", "SMS provider API key (OI-01)")],
      ["bkash", "POST /create, /execute, /query", L("প্রতি স্টুডিওর merchant key (OI-02)", "Per-studio merchant keys (OI-02)")],
      ["card", "POST /session, /refund", L("Gateway key", "Gateway keys")]
    ] } },
    { h2: L("7.3 বার্তার টেমপ্লেট", "7.3 Message templates") },
    { ul: [L("SMS: bookingConfirmed, waitlistPromoted, sessionCancelled, expiryIn3Days, dueNotice, receipt, roadTo5Nudge, ownerSummary (বাংলা আর ইংরেজি)", "SMS: bookingConfirmed, waitlistPromoted, sessionCancelled, expiryIn3Days, dueNotice, receipt, roadTo5Nudge, ownerSummary (bn/en)"), L("Mail: staffInvite, activation (IAM), receipt (ইমেইল থাকলে)", "Mail: staffInvite, activation (IAM), receipt (when email exists)")] },

    // 8 sequences + errors
    { h1: L("8. মূল কাজগুলো ধাপে ধাপে, আর Error Code", "8. Key Sequences and Error Codes") },
    { h2: L("8.1 জিমে চেক-ইন আর নগদে নবায়ন", "8.1 Gym check-in with cash renewal") },
    { ol: [L("রিসেপশন ফোন নম্বর লেখেন → checkIn({phone}) ডাকা হয়", "Desk types phone → checkIn({phone})"), L("উত্তর আসে MEMBERSHIP_EXPIRED, সাথে due ৳৩,০০০ → স্ক্রিনে লাল সতর্কতা", "Returns MEMBERSHIP_EXPIRED with due 3,000 → red warning"), L("রিসেপশন “নগদ পেয়েছি” চাপেন → sellPass({method:\"Cash\", amount:3000, idempotencyKey})", "Desk records cash → sellPass({method:\"Cash\", amount:3000, idempotencyKey})"), L("Function ClientPass, Payment আর AuditLog লেখে, তারপর রসিদের SMS পাঠায়", "Function writes ClientPass, Payment, AuditLog; SMS receipt"), L("স্ক্রিন নিজে থেকেই আবার checkIn ডাকে → OK, visitCount+1", "Screen re-calls checkIn → OK, visitCount+1")] },
    { h2: L("8.2 ফুল ক্লাস, ওয়েটলিস্ট থেকে বুক", "8.2 Full class and waitlist promotion") },
    { ol: [L("Client A বুক করতে চায় → bookSession → ফুল, তাই Waitlisted, লাইনে ১ নম্বর", "Client A → bookSession → Waitlisted #1"), L("Client B বাতিল করে → cancelBooking → ক্রেডিট ফেরত যায়", "Client B → cancelBooking → credit returned"), L("একই function দেখে A-র পাস valid কি না → A-কে Booked করে, ক্রেডিট কাটে, A SMS পায়", "Same function checks A's pass → A Booked, credit taken, SMS sent"), L("A-র পাস valid না হলে লাইনের পরের জনকে দেখে", "If A has no valid pass, the next in line is tried")] },
    { h2: L("8.3 দিনের ক্যাশ মেলানো", "8.3 Cash close") },
    { ol: [L("রিসেপশন Close day খোলেন → closeCashDay({countedCash:8500})", "Desk → closeCashDay({countedCash:8500})"), L("Function আজকের নগদ যোগ করে: ৳৯,০০০। পার্থক্য −৳৫০০, কারণ দেওয়া হয়নি → REASON_REQUIRED", "Function sums cash 9,000; difference −500; no reason → REASON_REQUIRED"), L("কারণসহ আবার পাঠান → CashClose লেখা হয়, Owner খবর পান", "Resubmit with reason → CashClose saved, Owner alerted")] },
    { h2: L("8.4 Error code", "8.4 Error codes") },
    { table: { cols: [3, 1.2, 5.8], head: ["Code", "HTTP", L("ইউজার যা দেখবেন", "Message to user")], rows: [
      ["NOT_ALLOWED", "403", L("এই কাজের অনুমতি আপনার নেই", "You are not allowed to do this")],
      ["CLASH_ROOM / CLASH_INSTRUCTOR", "409", L("এই সময়ে রুম বা instructor আগেই ব্যস্ত", "Room or instructor already busy at this time")],
      ["OVER_CAPACITY", "422", L("রুমে এর বেশি মানুষ ধরে না", "Room cannot hold that many")],
      ["NO_VALID_PASS", "402", L("চালু পাস নেই, আগে পাস কিনুন", "No valid pass — buy one first")],
      ["MEMBERSHIP_EXPIRED", "402", L("মেয়াদ শেষ: ৳{due} বকেয়া", "Membership expired — BDT {due} due")],
      ["WOMEN_ONLY", "403", L("এই ক্লাসটা শুধু নারীদের জন্য", "This class is for women only")],
      ["ALREADY_BOOKED / ALREADY_CHECKED_IN", "409", L("আগেই বুক বা চেক-ইন করা আছে", "Already booked / checked in")],
      ["LATE_CANCEL_CONFIRM_REQUIRED", "409", L("এখন বাতিল করলে ক্রেডিট ফেরত আসবে না। নিশ্চিত?", "Credit will not be returned. Confirm?")],
      ["TRX_ID_REQUIRED / DUPLICATE_TRX_ID", "422", L("bKash Transaction ID দিন / এই ID আগেই ব্যবহার হয়েছে", "Enter bKash Transaction ID / ID already used")],
      ["AMOUNT_MISMATCH", "422", L("টাকার পরিমাণ পাসের দামের সাথে মেলে না", "Amount does not match the price")],
      ["REASON_REQUIRED", "422", L("ক্যাশ মেলেনি, কারণ লিখুন", "Cash differs — enter a reason")],
      ["PHONE_EXISTS", "409", L("এই ফোন নম্বরে আগে থেকেই একজন ক্লায়েন্ট আছেন", "A client with this phone already exists")],
      ["DUPLICATE_REQUEST", "200", L("আগের ফলাফলটাই ফেরত দেয় (idempotent)", "Returns the earlier result (idempotent)")]
    ] } },

    // 9 frontend
    { h1: L("9. Frontend-এর গঠন", "9. Frontend Structure") },
    { code: ["web/src/", "  app/        router (role-based home), layout, providers", "  lib/blocks/ client.ts, auth.ts, records.ts (Data helper), functions.ts (call wrapper + error codes)", "  features/", "    start/ studio/ schedule/   ★ built", "    auth/ staff-invite/ clients/ passes/ checkin/ cash/ dues/ sms/   M1", "    booking/ client-app/ payments/ retention/                M2", "    offline/ expenses/ enquiries/ privacy/ ramadan/          M3", "  shared/ui/  common components"] },
    { ul: [
      L("লগইনের পর token থেকে role পড়া হয়। সেই role অনুযায়ী menu আর home পেজ ঠিক হয়, আর route guard অনুমতি ছাড়া কাউকে পেজে ঢুকতে দেয় না।", "Role read from the token after login decides menu and home page; route guards block disallowed pages."),
      L("সার্ভার থেকে আনা ডেটা TanStack Query রাখে। কিছু লেখার পর সংশ্লিষ্ট তালিকা আবার আনা হয় (invalidate)।", "Server data via TanStack Query; writes invalidate affected lists."),
      L("সব লেখা Blocks Localization থেকে আসে, বাংলা আর ইংরেজি।", "All text from Blocks Localization (bn/en)."),
      L("ক্লায়েন্টের পেজ ফোনে আগে ভেবে বানানো। চেক-ইন পেজ ট্যাবলেটের জন্য।", "Client pages are mobile-first; check-in is tablet-first.")
    ] },

    // 10 status
    { h1: L("10. এখন কী আছে আর কী বদলাতে হবে", "10. Current State and Migration") },
    { table: { cols: [4, 2, 4], head: [L("জিনিস", "Item"), L("অবস্থা", "State"), L("পরের কাজ", "Next")], rows: [
      [L("৭টা টেবিল (Studio…ClassSession)", "7 tables (Studio…ClassSession)"), { t: L("বানানো", "Built"), fill: C.yesSoft, color: C.yes }, L("studioId আর নতুন ঘর যোগ করা, User access থেকে Custom access-এ নেওয়া", "Add studioId + new fields; switch User → Custom access")],
      [L("React-এর স্ক্রিন: Start, Setup, Staff, Class types, Schedule", "React screens: Start, Setup, Staff, Class types, Schedule"), { t: L("বানানো", "Built"), fill: C.yesSoft, color: C.yes }, L("role অনুযায়ী menu, studioId ফিল্টার", "Role-based menu; studioId filter")],
      [L("planClasses() + ৮টা টেস্ট", "planClasses() + 8 tests"), { t: L("ব্রাউজারে", "In browser"), fill: C.viewSoft, color: C.view }, L("createScheduleRule function-এ সরানো", "Move into createScheduleRule function")],
      [L("লগইন (hosted, email + password)", "Login (hosted, email + password)"), { t: L("বানানো", "Built"), fill: C.yesSoft, color: C.yes }, L("ফোন OTP, sign up, invite, role (M1)", "Phone OTP, sign-up, invites, roles (M1)")],
      [L("বাকি ১১টা টেবিল, ২১টা function, ৬টা workflow", "Other 11 tables, 21 functions, 6 workflows"), { t: L("বাকি", "To do"), fill: C.soft, color: C.muted }, L("M1–M3 (§6.7)", "M1–M3 (§6.7)")]
    ] } },
    { note: L("ডেটা সরানো: এখনকার ডেমো ডেটা একটা স্টুডিওর। studioId যোগ করার সময় একটা একবারের script সব record-এ সেই স্টুডিওর id বসিয়ে দেবে।", "Migration: existing demo data belongs to one studio; a one-off script will stamp its studioId on every record when the field is added.") },

    // 11 testing
    { h1: L("11. টেস্ট আর Release", "11. Testing and Release") },
    { table: { cols: [2.4, 4.6, 3], head: [L("স্তর", "Level"), L("কী টেস্ট হয়", "What"), L("কখন", "When")], rows: [
      ["Unit", L("নিয়মের function: planClasses, দাম আর ভর্তি ফি, ফ্রি বা late cancel, grace দিন", "Pure rules: planClasses, pricing/admission, cancel window, grace"), L("প্রতিটা commit-এ (vitest)", "Every commit (vitest)")],
      ["Function", L("প্রতিটা endpoint-এর ঠিক ফলাফল আর প্রতিটা error code", "Each endpoint's happy path and every error code"), L("Deploy-এর আগে", "Before deploy")],
      ["Permission", L("৫টা role × প্রতিটা endpoint: অনুমতি না থাকলে 403 আসে", "5 roles × each endpoint: 403 when not allowed"), L("M1-এর প্রথম endpoint থেকে, তারপর প্রতি release-এ", "From the first M1 endpoint, then every release")],
      [L("একসাথে চাপ", "Concurrency"), L("২০ জন একসাথে শেষ সিট বুক করতে চাইলে শুধু ১ জন পায়", "20 parallel bookings for the last seat → exactly 1 succeeds"), L("M2 (বুকিং)", "M2 (booking)")],
      ["E2E", L("PRD-র মাইলস্টোন অধ্যায়ের user story (US-101…US-309)", "PRD milestone chapters, user stories US-101…US-309"), L("Pilot-এর আগে", "Before pilot")]
    ] } },
    { ul: [L("Release: `blocks release` দিয়ে dev, তারপর prod। env-এর গোপন মান `blocks secrets` দিয়ে রাখা।", "Release via `blocks release` (dev → prod); env secrets via `blocks secrets`."), L("Database বদলানো `blocks data sync` দিয়ে, সবসময় আগে --dry-run চালিয়ে।", "Schema changes via `blocks data sync` with --dry-run first.")] }
  ];

  function tables() {
    const T = [
      ["Studio ★", [["name", "String"], ["businessType", "String", L("ClassStudio | Gym", "ClassStudio | Gym")], ["currencyCode, timeZone", "String", "BDT, Asia/Dhaka"], ["primaryColor, logoUrl", "String"], ["freeCancelHours", "Int", L("ডিফল্ট ১২", "default 12")], ["graceDays", "Int", L("ডিফল্ট ৩", "default 3")], ["status", "String", "Trial | Active | ReadOnly | Suspended"], ["trialEndsAt", "DateTime"], ["orgId", "String", L("IAM organization", "IAM organization")]]],
      ["Location ★", [["studioId", "ID"], ["name, address", "String"], ["isArchived", "Boolean"]]],
      ["Room ★", [["studioId, locationId", "ID"], ["name", "String"], ["capacity", "Int"], ["isArchived", "Boolean"]]],
      ["StaffMember ★", [["studioId", "ID"], ["userId", "String", L("IAM ইউজার", "IAM user")], ["fullName, email, phone", "String"], ["roles", "String[]", "Owner | FrontDesk | Instructor"], ["canTeach", "Boolean"], ["status", "String", "Invited | Active | Deactivated"]]],
      ["ClassType ★", [["studioId", "ID"], ["name, description, color", "String"], ["durationMinutes, defaultCapacity", "Int"], ["womenOnly, isArchived", "Boolean"]]],
      ["ScheduleRule ★", [["studioId, classTypeId, roomId, instructorId", "ID"], ["daysOfWeek", "Int[]", L("০ = রবি … ৬ = শনি", "0 = Sun … 6 = Sat")], ["startTime", "String", "HH:MM"], ["startDate", "DateTime"], ["weeks, capacity", "Int"]]],
      ["ClassSession ★", [["studioId, ruleId, classTypeId, roomId, instructorId", "ID"], ["startAt, endAt", "DateTime", "UTC"], ["capacity, bookedCount", "Int"], ["status", "String", "Scheduled | Cancelled"], ["womenOnly, needsSubstitute", "Boolean"]]],
      ["Client", [["studioId", "ID"], ["userId", "String", L("ঐচ্ছিক, লগইন থাকলে", "optional (if they log in)")], ["fullName, email", "String"], ["phone", "String", L("+880…, স্টুডিওতে unique", "+880…, unique per studio")], ["gender", "String", "Female | Male | Other | Unspecified"], ["visitCount", "Int"], ["firstVisitAt, waiverAcceptedAt", "DateTime"], ["roadTo5Done, isArchived", "Boolean"]]],
      ["PassProduct", [["studioId", "ID"], ["name", "String"], ["kind", "String", "Membership | ClassPack | DropIn | Intro | PT"], ["classTypeIds", "ID[]", L("খালি = সব ক্লাস", "empty = all classes")], ["gymAccess, renewsMonthly, newClientsOnly, isActive", "Boolean"], ["uses", "Int", L("খালি = আনলিমিটেড", "null = unlimited")], ["validityDays", "Int"], ["price, admissionFee", "Float", "BDT"], ["trainerId", "ID", "PT"]]],
      ["ClientPass", [["studioId, clientId, passProductId, paymentId", "ID"], ["creditsLeft", "Int"], ["startsAt, endsAt, frozenUntil", "DateTime"], ["status", "String", "Active | Frozen | Expired | Cancelled"]]],
      ["Booking", [["studioId, sessionId, clientId, clientPassId", "ID"], ["status", "String", "Booked | Waitlisted | Attended | LateCancelled | Cancelled | NoShow"], ["waitlistPosition", "Int"], ["bookedBy", "ID"], ["cancelledAt", "DateTime"]]],
      ["Visit", [["studioId, clientId, sessionId?, bookingId?, byStaffId", "ID"], ["at", "DateTime"], ["method", "String", "QR | Phone | Self"]]],
      ["Payment", [["studioId, clientId, clientPassId, receivedByStaffId, cashCloseId, refundOf", "ID"], ["amount", "Float", L("ফেরত হলে নেগেটিভ", "negative for refunds")], ["method", "String", "Cash | BkashManual | BkashOnline | Card"], ["trxId, gatewayRef, receiptNo, reason, idempotencyKey", "String"], ["status", "String", "Pending | Paid | Failed | Refunded"]]],
      ["CashClose", [["studioId, staffId", "ID"], ["date", "DateTime"], ["expectedCash, expectedBkash, countedCash, difference", "Float"], ["reason", "String"]]],
      ["Holiday", [["studioId", "ID"], ["date", "DateTime"], ["reason", "String"]]],
      ["SmsLog", [["studioId", "ID"], ["to, template, refId, status", "String"], ["sentAt", "DateTime"], ["cost", "Float"]]],
      ["AuditLog", [["studioId, actorUserId, entityId", "ID"], ["action, entity", "String"], ["before, after", "String", "JSON"], ["at", "DateTime"]]],
      ["SupportGrant", [["studioId, grantedBy", "ID"], ["until", "DateTime"]]]
    ];
    const out = [];
    T.forEach(([name, fields], i) => {
      out.push({ h2: `4.${i + 1} ${name}` });
      out.push({ table: { cols: [4.2, 1.6, 4.2], head: [L("ঘর (field)", "Field"), L("টাইপ", "Type"), L("নোট", "Notes")], headFill: C.ink, rows: fields.map((f) => [{ t: f[0], bold: true }, f[1], f[2] || ""]) } });
    });
    return out;
  }

  return { meta, blocks };
};
