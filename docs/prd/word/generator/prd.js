const { C } = require("./lib");

module.exports = (lang) => {
  const L = (bn, en) => (lang === "bn" ? bn : en);
  const PR = { m: { t: "MVP", fill: C.brandSoft, color: C.brand, bold: true }, s: { t: L("শীঘ্রই", "Soon"), fill: C.deskSoft, color: C.desk, bold: true }, l: { t: L("পরে", "Later"), fill: C.soft, color: C.muted, bold: true } };
  const ST = { b: { t: L("✓ বানানো", "✓ Built"), fill: C.yesSoft, color: C.yes, bold: true }, p: { t: L("আংশিক", "Partial"), fill: C.viewSoft, color: C.view, bold: true }, n: { t: L("বাকি", "To do"), fill: C.soft, color: C.muted } };
  const PM = { y: { t: "✓", fill: C.yesSoft, color: C.yes, bold: true, align: "center" }, v: { t: L("দেখবে", "View"), fill: C.viewSoft, color: C.view, bold: true, align: "center" }, o: { t: L("নিজের", "Own"), fill: C.coachSoft, color: C.coach, bold: true, align: "center" }, n: { t: "✗", fill: C.noSoft, color: C.no, bold: true, align: "center" } };
  const roleHead = [L("কাজ", "Action"), "Platform Admin", "Owner", "Front Desk", "Instructor", "Client"];
  const roleFill = [C.brand, C.admin, C.owner, C.desk, C.coach, C.client];

  const ease = require("./prd-ease")(L, C, PR, ST);

  const meta = {
    title: L("PulseStudio — প্রোডাক্ট রিকোয়ারমেন্টস ডকুমেন্ট (PRD)", "PulseStudio — Product Requirements Document (PRD)"),
    kicker: L("PRD · আনুষ্ঠানিক সংস্করণ", "PRD · Formal edition"),
    subtitle: L("বাংলাদেশের ফিটনেস স্টুডিও ও জিমের জন্য বুকিং, মেম্বারশিপ, নগদ ও bKash হিসাব, চেক-ইন আর স্টাফ ব্যবস্থাপনার web app",
      "A web app for fitness studios and gyms in Bangladesh: booking, memberships, cash and bKash accounting, check-in and staff management"),
    docId: "PS-PRD-001", version: "3.1", confidential: L("অভ্যন্তরীণ", "Internal"),
    meta: [[L("Document ID", "Document ID"), "PS-PRD-001"], [L("সংস্করণ", "Version"), "3.1"], [L("তারিখ", "Date"), L("১৭ নভেম্বর ২০২৬", "17 November 2026")], [L("অবস্থা", "Status"), L("খসড়া: অনুমোদনের অপেক্ষায়", "Draft: awaiting approval")], [L("মালিক (Product Owner)", "Product Owner"), "Md Salahin"], [L("সাথের document", "Companion document"), L("PS-TDD-001 Technical Design ও API", "PS-TDD-001 Technical Design & API")]]
  };

  const blocks = [
    // 0 doc control
    { h1: L("Document Control", "Document Control") },
    { h2: L("সংস্করণের ইতিহাস", "Revision history") },
    { table: { cols: [1.2, 2, 6.8], head: [L("সংস্করণ", "Version"), L("তারিখ", "Date"), L("পরিবর্তন", "Change")], rows: [
      ["1.0", "16-11-2026", L("প্রথম খসড়া (ইংরেজি)", "First draft (English)")],
      ["2.0", "16-11-2026", L("বাংলা visual PRD: ৫টা role, permission, লগইন, flowchart", "Bangla visual PRD: 5 roles, permissions, login, flowcharts")],
      ["2.1", "16-11-2026", L("বাংলাদেশ-প্রথম: জিম মোড, নগদ/bKash, বকেয়া, SMS, Women only, MVP ব্যাখ্যা", "Bangladesh-first: gym mode, cash/bKash, dues, SMS, women-only, MVP explained")],
      ["3.0", "16-11-2026", L("আনুষ্ঠানিক format: নম্বর দেওয়া requirement, user story, acceptance criteria, NFR, page নম্বর", "Formal format: numbered requirements, user stories, acceptance criteria, NFRs, page numbers")],
      ["3.1", "17-11-2026", L("দুর্বলতা বিশ্লেষণ (১৮টা), সাধারণ মানুষের জন্য সহজ ব্যবহারের নিয়ম, ৩৪টা নতুন requirement, BR-21…25, NFR-14…18, OI-06…09", "Gap analysis (18), usability rules for non-technical users, 34 new requirements, BR-21…25, NFR-14…18, OI-06…09")],
    ] } },
    { h2: L("অনুমোদন", "Approvals") },
    { table: { cols: [3, 3, 2, 2], head: [L("ভূমিকা", "Role"), L("নাম", "Name"), L("স্বাক্ষর", "Signature"), L("তারিখ", "Date")], rows: [
      [L("Product Owner", "Product Owner"), "Md Salahin", "", ""], [L("Tech Lead", "Tech Lead"), "", "", ""], [L("Design", "Design"), "", "", ""], [L("QA", "QA"), "", "", ""]
    ] } },

    // 1 intro
    { h1: L("1. ভূমিকা", "1. Introduction") },
    { h2: L("1.1 উদ্দেশ্য", "1.1 Purpose") },
    { p: L("এই document-এ বলা আছে PulseStudio **কী** করবে, **কার** জন্য, আর **কে কী** করতে পারবে। কীভাবে বানানো হবে (database, endpoint, API) সেটা আছে সাথের document PS-TDD-001-এ।", "This document states **what** PulseStudio must do, **for whom**, and **who can do what**. How it is built (database, endpoints, API) is in the companion document PS-TDD-001.") },
    { h2: L("1.2 পরিধি (Scope)", "1.2 Scope") },
    { ul: [L("**ভেতরে:** স্টুডিও সেটআপ, লগইন ও ভূমিকা, রুটিন, বুকিং, পাস ও মেম্বারশিপ, নগদ/bKash/অনলাইন পেমেন্ট, চেক-ইন, SMS, রিপোর্ট", "**In scope:** studio setup, login and roles, schedule, booking, passes and memberships, cash/bKash/online payment, check-in, SMS, reports"),
      L("**বাইরে (এই সংস্করণে):** mobile app, অনলাইন ভিডিও ক্লাস, দোকানের জিনিস বিক্রি, বেতন হিসাব, গেটের মেশিন", "**Out of scope (this version):** native mobile app, online video classes, retail sales, payroll, gate hardware")] },
    { h2: L("1.3 কারা পড়বেন", "1.3 Audience") },
    { p: L("মালিক, product, design, developer, tester।", "Owner, product, design, developers, testers.") },
    { h2: L("1.4 অন্যান্য document", "1.4 References") },
    { link: { label: L("রঙিন PRD (বোঝার জন্য)", "Visual PRD"), url: "https://claude.ai/artifact/GKkVLCxgDt6tQugYUk9Bf1" } },
    { link: { label: L("UI ডিজাইন", "UI design"), url: "https://claude.ai/artifact/YGiWLwodRUocB7xq5ift3j" } },
    { link: { label: L("Flow map ও ডেমো ডেটা", "Flow map & demo data"), url: "https://claude.ai/artifact/UE6McvBsffxt1RXbrhfghz" } },
    { p: L("Technical Design ও API: PS-TDD-001 (এই প্যাকেজের অংশ)।", "Technical Design & API: PS-TDD-001 (part of this package).") },

    // 2 overview
    { h1: L("2. প্রোডাক্টের সারসংক্ষেপ", "2. Product Overview") },
    { h2: L("2.1 সমস্যা", "2.1 Problem") },
    { ul: [L("বিদেশি app (Mindbody, Glofox, Vagaro) দামি, অনেক কিছু আলাদা টাকায় কিনতে হয়, শিখতে কঠিন, আর শুধু ইংরেজিতে।", "Foreign tools (Mindbody, Glofox, Vagaro) are expensive, sell add-ons, are hard to learn and English-only."),
      L("বাংলাদেশের জিম আর স্টুডিও এখনো খাতায় চলে। নগদ আর bKash-এর হিসাব, কার মেয়াদ শেষ, কে বকেয়া, সব হাতে লিখে রাখতে হয়।", "Bangladeshi gyms and studios run on paper: cash and bKash, expiries and dues are tracked by hand."),
      L("নতুন সদস্যদের বেশিরভাগ প্রথম কয়েক সপ্তাহেই আসা বন্ধ করে দেয়।", "Most new members drop out in their first weeks.")] },
    { h2: L("2.2 সমাধান", "2.2 Solution") },
    { p: L("এক দামে সব ফিচার নিয়ে একটা সহজ, বাংলা-ইংরেজি web app। ক্লাস স্টুডিও আর জিম দুটোর জন্যই চলবে। নগদ, bKash আর বকেয়ার হিসাব রাখবে। নতুন সদস্যকে প্রথম ৫টা ভিজিট পর্যন্ত আসতে সাহায্য করবে।", "A simple Bangla-English web app at one price with all features, for both class studios and gyms. It tracks cash, bKash and dues, and helps every new member reach their first 5 visits.") },
    { h2: L("2.3 টার্গেট বাজার", "2.3 Target market") },
    { p: L("বাংলাদেশের ১–৩ শাখার স্বাধীন জিম ও ক্লাস স্টুডিও। প্রতিটায় ২–২০ জন স্টাফ আর ৫০–১০০০ জন সদস্য।", "Independent gyms and class studios in Bangladesh with 1–3 locations, 2–20 staff and 50–1,000 members.") },
    { h2: L("2.4 প্রতিযোগী", "2.4 Competitors") },
    { table: { cols: [2, 2.2, 2.8, 3.5], head: [L("প্রোডাক্ট", "Product"), L("শুরুর দাম (USD/মাস)", "Entry price (USD/mo)"), L("শক্তি", "Strength"), L("দুর্বলতা", "Weakness")], rows: [
      ["Mindbody", "79–99", L("সবচেয়ে পরিচিত", "Best known"), L("add-on, নতুন ক্লায়েন্টে ফি, ১২ মাসের চুক্তি", "Add-ons, new-client fee, 12-month contract")],
      ["Glofox", "99+", L("সুন্দর UI, branded app", "Clean UI, branded app"), L("পেমেন্টে গোলমাল, দাম বাড়ে", "Payment issues, price rises")],
      ["Vagaro", L("~30 + প্রতি স্টাফ 10", "~30 + 10/staff"), L("সস্তায় শুরু", "Cheap start"), L("branded app $100 বাড়তি", "Branded app +$100")],
      ["Momence / Arketa", L("প্রকাশ নেই", "Not published"), L("আধুনিক", "Modern"), L("কার্ড ফি বেশি, জটিল", "High card fee, complex")]
    ] } },
    { p: L("দাম তৃতীয় পক্ষের ২০২৬ সালের তথ্য থেকে নেওয়া, আনুমানিক। বিস্তারিত সূত্র রঙিন PRD-তে আছে।", "Prices are approximate 2026 third-party figures; sources are listed in the visual PRD."), italics: true, color: C.muted, size: 18 },
    { h2: L("2.5 আমাদের আলাদা জিনিস", "2.5 Differentiators") },
    { table: { cols: [3, 7], head: [L("আলাদা জিনিস", "Differentiator"), L("মানে", "Meaning")], rows: [
      [L("জিম মোড + ক্লাস মোড", "Gym mode + class mode"), L("এক app-এ দুই ধরনের ব্যবসা চলে", "One app runs both kinds of business")],
      [L("নগদ, bKash, বকেয়া", "Cash, bKash, dues"), L("কাউন্টারের টাকা, দিনের ক্যাশ মেলানো, বকেয়ার তালিকা", "Counter payments, daily cash close, due list")],
      [L("ক্লায়েন্ট স্টুডিওরই থাকে", "Clients stay yours"), L("কোনো মার্কেটপ্লেস নেই, এক ক্লিকে ফ্রিতে ডেটা নেওয়া যায়", "No marketplace, free one-click export")],
      [L("৫ ভিজিটের পথ", "Road to 5"), L("প্রথম ৫টা ভিজিট পর্যন্ত সদস্যকে ধরে রাখা", "Retention focus on the first 5 visits")],
      [L("Women only", "Women-only"), L("শুধু নারীদের জন্য ক্লাস বা সময়", "Classes or hours for women only")],
      [L("বাংলা + SMS", "Bangla + SMS"), L("বাংলা ভাষা, আর ইমেইলের বদলে SMS", "Bangla UI, SMS instead of email")],
      [L("এক দাম", "One price"), L("সব ফিচার এক প্ল্যানে, কোনো চুক্তি নেই", "All features in one plan, no contract")]
    ] } },
    { h2: L("2.6 ব্যবসার মডেল", "2.6 Business model") },
    { ul: [L("ক্লায়েন্ট স্টুডিওকে পাসের টাকা দেয়: নগদ, bKash বা কার্ডে। টাকা সরাসরি স্টুডিওর কাছে যায়।", "Clients pay the studio for passes (cash, bKash or card); money goes directly to the studio."),
      L("স্টুডিও PulseStudio-কে প্রতি শাখার জন্য মাসিক ভাড়া দেয়, প্রস্তাবিত ~৳৪,৫০০–৬,০০০। ৩০ দিন ফ্রি ট্রায়াল।", "The studio pays PulseStudio a monthly fee per location (proposed ~BDT 4,500–6,000). 30-day free trial."),
      L("প্ল্যানে নির্দিষ্ট সংখ্যক SMS থাকে, বেশি লাগলে প্যাক কিনতে হয়।", "SMS quota included; extra SMS packs are paid.")] },

    // 3 goals
    { h1: L("3. লক্ষ্য, যা লক্ষ্য না, আর সফলতার মাপ", "3. Goals, Non-goals and Success Metrics") },
    { h2: L("3.1 লক্ষ্য", "3.1 Goals") },
    { ol: [L("একটা স্টুডিও ২ ঘণ্টার মধ্যে সেটআপ শেষ করবে।", "A studio completes setup within 2 hours."), L("খাতা ছাড়াই প্রতিদিনের কাজ চলবে: চেক-ইন, টাকা, বকেয়া।", "Daily operations without paper: check-in, money, dues."), L("নতুন সদস্যের ৫০%-এর বেশি ৬০ দিনের মধ্যে ৫টা ভিজিট করবে।", "More than 50% of new members reach 5 visits within 60 days.")] },
    { h2: L("3.2 যা লক্ষ্য না", "3.2 Non-goals") },
    { ul: [L("নতুন ক্লায়েন্ট খুঁজে দেওয়ার মার্কেটপ্লেস", "A marketplace that finds new clients"), L("বড় চেইন জিম (১০টার বেশি শাখা)", "Large chains (10+ locations)"), L("স্টাফের বেতন আর হিসাবরক্ষণ", "Payroll and full accounting")] },
    { h2: L("3.3 সফলতার মাপ (KPI)", "3.3 Success metrics (KPIs)") },
    { table: { cols: [5, 3, 2], head: [L("মাপ", "Metric"), L("লক্ষ্য", "Target"), L("কখন", "When")], rows: [
      [L("সেটআপের সময় (sign up থেকে প্রথম চেক-ইন)", "Setup time (sign-up to first check-in)"), L("< ২ ঘণ্টা", "< 2 hours"), "Pilot"],
      [L("বুক করতে ট্যাপ", "Taps to book"), "≤ 3", "MVP"],
      [L("চেক-ইনের সময় (নম্বর লেখা থেকে ✓)", "Check-in time (search to ✓)"), L("< ১০ সেকেন্ড", "< 10 seconds"), "MVP"],
      [L("ক্যাশ মেলানো হয় এমন দিন", "Days with cash closed"), "≥ 90%", L("৬ মাস", "6 months")],
      [L("৬০ দিনে ৫ ভিজিটে পৌঁছানো নতুন সদস্য", "New members at 5 visits in 60 days"), "≥ 50%", L("৬ মাস", "6 months")],
      [L("স্টুডিও ছেড়ে যাওয়ার মাসিক হার", "Monthly studio churn"), "< 3%", L("১২ মাস", "12 months")],
      [L("MVP সফল", "MVP success"), L("৩টা স্টুডিও ৪ সপ্তাহ খাতা ছাড়া চলবে, ১টা টাকা দেবে", "3 studios run 4 weeks paper-free; 1 agrees to pay"), "Pilot"]
    ] } },

    // 4 business types
    { h1: L("4. দুই ধরনের ব্যবসা (মোড)", "4. Business Types (Modes)") },
    { p: L("সেটআপের প্রথম প্রশ্ন: “আপনার ব্যবসা কোনটা?” উত্তর অনুযায়ী কিছু ফিচার দেখানো হয় বা লুকানো থাকে। পরে মোড বদলানো যায়, ডেটা হারায় না।", "The first setup question is “What is your business?”. The answer shows or hides features. The mode can be changed later without data loss.") },
    { table: { cols: [4, 3, 3], head: [L("ফিচার", "Feature"), L("ক্লাস স্টুডিও", "Class studio"), L("জিম", "Gym")], rows: [
      [L("সাপ্তাহিক রুটিন ও বুকিং", "Weekly schedule & booking"), PM.y, { t: L("ঐচ্ছিক", "Optional"), fill: C.viewSoft, color: C.view, align: "center" }],
      [L("ওয়েটলিস্ট", "Waitlist"), PM.y, PM.n],
      [L("মেম্বারশিপ, ভর্তি ফি", "Membership, admission fee"), PM.y, PM.y],
      [L("চেক-ইন", "Check-in"), { t: L("বুক করা ক্লাসে", "Against a booking"), align: "center" }, { t: L("যেকোনো সময়, গেটে", "Any time, at the door"), align: "center" }],
      [L("নগদ/bKash, ক্যাশ মেলানো, বকেয়া", "Cash/bKash, cash close, dues"), PM.y, PM.y],
      [L("৫ ভিজিটের পথ", "Road to 5"), { t: L("৫টা ক্লাস", "5 classes"), align: "center" }, { t: L("প্রথম ৩০ দিনে ৫ দিন", "5 visits in first 30 days"), align: "center" }]
    ] } },

    // 5 roles
    { h1: L("5. ব্যবহারকারী ও ভূমিকা", "5. Users and Roles") },
    { p: L("মোট ৫টা ভূমিকা: ১টা প্ল্যাটফর্মের (মানে আমাদের), আর ৪টা স্টুডিওর। একজন মানুষের একাধিক ভূমিকা থাকতে পারে, তখন সব ভূমিকার permission একসাথে পায়। প্রতিটা স্টুডিওর ডেটা আলাদা, এক স্টুডিও আরেক স্টুডিওর ডেটা দেখতে পারে না।", "Five roles: one platform role (us) and four studio roles. A person may hold several roles and gets the union of their permissions. Each studio's data is isolated from every other studio.") },
    { table: { cols: [2.2, 3.4, 2.4, 2], head: [L("ভূমিকা", "Role"), L("কে", "Who"), L("লগইনের পর যায়", "Home after login"), L("ডিভাইস", "Device")], rows: [
      [{ t: "Platform Admin", bold: true, color: C.admin }, L("PulseStudio টিম। স্টুডিওর ব্যবসা চালায় না", "PulseStudio team; does not run studios"), "Admin console", L("ল্যাপটপ", "Laptop")],
      [{ t: "Owner", bold: true, color: C.owner }, L("স্টুডিওর মালিক, স্টুডিওর ভেতরে সব ক্ষমতা", "Studio owner; full control inside the studio"), "Dashboard", L("ল্যাপটপ/ফোন", "Laptop/phone")],
      [{ t: "Front Desk", bold: true, color: C.desk }, L("কাউন্টারের কর্মী: চেক-ইন, টাকা নেওয়া", "Counter staff: check-in, payments"), L("আজকের চেক-ইন", "Today's check-in"), L("ট্যাবলেট", "Tablet")],
      [{ t: "Instructor", bold: true, color: C.coach }, L("ক্লাস নেন বা ট্রেইনার", "Teacher or trainer"), L("আমার ক্লাস", "My classes"), L("ফোন", "Phone")],
      [{ t: "Client", bold: true, color: C.client }, L("সদস্য বা ক্লায়েন্ট, স্টাফ না", "Member; not staff"), L("সময়সূচি / আমার পাস", "Schedule / my pass"), L("ফোন", "Phone")]
    ] } },
    { note: L("**Admin কি সব পায়?** না। Platform Admin শুধু স্টুডিওর অ্যাকাউন্ট আর ভাড়া দেখে। স্টুডিওর ভেতরের ডেটা দেখতে পারে শুধু তখন, যখন Owner সাপোর্টের জন্য অনুমতি দেন। স্টুডিওর ভেতরে সবচেয়ে বেশি ক্ষমতা Owner-এর।", "**Does Admin get everything?** No. The Platform Admin manages studio accounts and billing only, and can see studio data only while the Owner grants support access. Inside a studio the Owner has full control.") },

    // 6 permissions
    { h1: L("6. Permission Matrix", "6. Permission Matrix") },
    { p: L("✓ = পারবে · দেখবে = শুধু দেখতে পারবে · নিজের = শুধু নিজের রেকর্ড · ✗ = পারবে না। প্রতিটা নিয়ম server-এ বসানো থাকবে (PS-TDD-001 §3), শুধু menu লুকানো না।", "✓ = allowed · View = read only · Own = own records only · ✗ = denied. Every rule is enforced on the server (PS-TDD-001 §3), not only by hiding menus.") },
    { table: { cols: [4.2, 1.2, 1.2, 1.2, 1.2, 1.2], head: roleHead, headFill: roleFill, rows: [
      ...[
        [L("ব্যবসার ধরন, স্টুডিও প্রোফাইল, শাখা, রুম", "Business type, studio profile, branches, rooms"), "v", "y", "n", "n", "n"],
        [L("স্টাফ invite, ভূমিকা দেওয়া, deactivate", "Invite staff, assign roles, deactivate"), "n", "y", "n", "n", "n"],
        [L("ক্লাসের ধরন ও রুটিন বানানো", "Create class types and schedule"), "n", "y", "v", "v", "v"],
        [L("একটা ক্লাস বাতিল, বদলি instructor", "Cancel a session, substitute"), "n", "y", "y", "n", "n"],
        [L("ছুটির দিন, Women only সেট করা", "Set holidays, women-only"), "n", "y", "n", "n", "n"],
        [L("ক্লায়েন্ট খোলা (নাম + ফোন)", "Create client (name + phone)"), "n", "y", "y", "n", "o"],
        [L("ক্লায়েন্টের তালিকা ও যোগাযোগের তথ্য", "Client list and contact details"), "n", "y", "y", "n", "o"],
        [L("নিজের ক্লাসে কে আসছে (শুধু নাম)", "Who is in my class (names only)"), "n", "y", "y", "o", "n"],
        [L("বুক বা বাতিল করা", "Book or cancel"), "n", "y", "y", "n", "o"],
        [L("চেক-ইন", "Check-in"), "n", "y", "y", "o", "o"],
        [L("পাস ও দাম বানানো", "Create passes and prices"), "n", "y", "n", "n", "n"],
        [L("পাস বিক্রি বা কেনা", "Sell or buy a pass"), "n", "y", "y", "n", "o"],
        [L("নগদ বা bKash রেকর্ড", "Record cash or bKash"), "n", "y", "y", "n", "n"],
        [L("দিনের ক্যাশ মেলানো", "Close the cash day"), "n", "y", "o", "n", "n"],
        [L("সব স্টাফের ক্যাশ রিপোর্ট", "Cash report for all staff"), "n", "y", "n", "n", "n"],
        [L("টাকা ফেরত", "Refund"), "n", "y", "n", "n", "n"],
        [L("আয়ের রিপোর্ট", "Revenue reports"), "n", "y", "n", "n", "n"],
        [L("বকেয়া তালিকা ও রিমাইন্ডার", "Due list and reminders"), "n", "y", "y", "n", "o"],
        [L("৫ ভিজিটের ঝুঁকির তালিকা", "Road-to-5 at-risk list"), "n", "y", "y", "n", "o"],
        [L("ডেটা export", "Data export"), "n", "y", "n", "n", "n"],
        [L("স্টুডিওর ভাড়া ও বিল", "Studio subscription and billing"), "y", "v", "n", "n", "n"],
        [L("স্টুডিও চালু বা বন্ধ করা", "Suspend or reactivate studio"), "y", "n", "n", "n", "n"],
        [L("নিজের প্রোফাইল ও পাসওয়ার্ড", "Own profile and password"), "o", "o", "o", "o", "o"]
      ].map((r) => [r[0], ...r.slice(1).map((x) => PM[x])])
    ] } },

    // 7 FRs
    { h1: L("7. Functional Requirements", "7. Functional Requirements") },
    { p: L("প্রতিটা requirement-এর একটা স্থায়ী ID আছে। কোড, টেস্ট আর আলোচনায় এই ID দিয়েই উল্লেখ করা হবে। অগ্রাধিকার: MVP, শীঘ্রই (MVP-র ঠিক পরে), পরে। “অবস্থা” কলামে আছে ১৬-১১-২০২৬ পর্যন্ত কোডে কতটা হয়েছে।", "Each requirement has a stable ID used in code, tests and discussion. Priority: MVP, Soon (right after MVP), Later. “Status” shows implementation as of 16-11-2026.") },
    ...fr(),

    // 8 user stories
    { h1: L("8. User Stories ও Acceptance Criteria", "8. User Stories and Acceptance Criteria") },
    { p: L("প্রতিটা story-র শেষে কয়েকটা শর্ত আছে (দেওয়া আছে / যখন / তখন)। সবগুলো শর্ত পূরণ হলে তবেই কাজটা “শেষ” ধরা হবে।", "Each story ends with Given / When / Then criteria. The story is done only when all of them pass.") },
    ...stories(),

    // 9 business rules
    { h1: L("9. Business Rules", "9. Business Rules") },
    { table: { cols: [1.4, 4, 4.6], head: ["ID", L("যদি…", "If…"), L("তাহলে…", "Then…")], rows: [
      ["BR-01", L("সিট খালি আর valid পাস আছে", "Seat free and valid pass"), L("বুক হয়। যে পাস আগে শেষ হবে তা থেকে ১ ক্রেডিট কাটে", "Booked; 1 credit taken from the pass expiring first")],
      ["BR-02", L("পাস নেই বা মেয়াদ শেষ", "No valid pass"), L("বুক হবে না, পাস কেনার পেজে নিয়ে যায়", "Booking refused; redirect to buy a pass")],
      ["BR-03", L("ক্লাস ফুল", "Class full"), L("ওয়েটলিস্টে যায়, ক্রেডিট কাটে না", "Waitlist; no credit taken")],
      ["BR-04", L("কেউ বাতিল করল, ওয়েটলিস্টে লোক আছে", "Cancellation with waitlist"), L("১ নম্বরজন নিজে বুক হয়, ক্রেডিট কাটে, SMS পায়", "First in line is booked, charged, notified by SMS")],
      ["BR-05", L("ক্লাসের ≥ freeCancelHours আগে বাতিল (ডিফল্ট ১২)", "Cancel ≥ freeCancelHours before (default 12)"), L("ক্রেডিট ফেরত আসে", "Credit returned")],
      ["BR-06", L("এর পরে বাতিল", "Cancel later than that"), L("Late cancel, ক্রেডিট ফেরত আসে না", "Late cancel; credit kept")],
      ["BR-07", L("ক্লাস শেষ, চেক-ইন হয়নি", "Session ended without check-in"), L("“আসেনি” চিহ্ন পড়ে, ক্রেডিট ফেরত আসে না", "Marked no-show; credit kept")],
      ["BR-08", L("স্টুডিও একটা ক্লাস বাতিল করল", "Studio cancels a session"), L("সবার ক্রেডিট ফেরত আসে, সবাই SMS পায়", "All credits returned; SMS to all")],
      ["BR-09", L("একই সময়ে একই রুম বা instructor", "Same room or instructor overlaps"), L("সেভ হবে না। পরপর ক্লাস ঠিক আছে", "Not saved; back-to-back allowed")],
      ["BR-10", L("সিট রুমের ধারণক্ষমতার চেয়ে বেশি", "Spots exceed room capacity"), L("সেভ হবে না", "Not saved")],
      ["BR-11", L("নগদ রেকর্ড", "Cash recorded"), L("টাকার পরিমাণ লাগবেই। টাকা ওই কর্মী আর আজকের ক্যাশে যোগ হয়", "Amount required; linked to staff and today's cash")],
      ["BR-12", L("ম্যানুয়াল bKash", "Manual bKash"), L("Transaction ID লাগবেই, আর এক স্টুডিওতে একই ID দুইবার দেওয়া যাবে না", "Transaction ID required and unique per studio")],
      ["BR-13", L("ক্যাশ মিলল না", "Cash mismatch"), L("কারণ লিখতে হবে, Owner সাথে সাথে খবর পান", "Reason required; Owner alerted")],
      ["BR-14", L("প্রথম মেম্বারশিপ কেনা", "First membership purchase"), L("ভর্তি ফি একবার যোগ হয়", "Admission fee added once")],
      ["BR-15", L("মেয়াদ শেষ হতে ৩ দিন বাকি", "3 days before expiry"), L("SMS রিমাইন্ডার যায়", "SMS reminder")],
      ["BR-16", L("মেয়াদ শেষ, টাকা দেয়নি", "Expired and unpaid"), L("বকেয়া তালিকায় যায়। grace দিন (ডিফল্ট ৩) পর্যন্ত চেক-ইন চলে, তারপর বন্ধ", "On due list; check-in allowed for grace days (default 3), then blocked")],
      ["BR-17", L("Women only ক্লাস বা সময়", "Women-only class or hours"), L("প্রোফাইলে “নারী” লেখা ক্লায়েন্টরাই বুক বা চেক-ইন করতে পারবেন", "Only clients with gender = female may book or check in")],
      ["BR-18", L("ছুটির দিন", "Holiday"), L("সেদিনের সব ক্লাস বাতিল, ক্রেডিট ফেরত, SMS যায়, মাসিক মেম্বারশিপ ১ দিন বাড়ে", "Sessions cancelled, credits returned, SMS sent, monthly memberships extended by 1 day")],
      ["BR-19", L("স্টাফ deactivate হলো", "Staff deactivated"), L("সাথে সাথে লগইন বন্ধ, তার ভবিষ্যতের ক্লাসে “বদলি দরকার” চিহ্ন", "Login blocked at once; future sessions flagged for substitute")],
      ["BR-20", L("স্টুডিওর ভাড়া ৩০ দিন বাকি", "Subscription 30 days overdue"), L("শুধু দেখার মোড, ডেটা মোছা হয় না", "Read-only mode; no data deleted")]
    ] } },

    // 10 NFR
    { h1: L("10. Non-functional Requirements", "10. Non-functional Requirements") },
    { table: { cols: [1.5, 2.2, 6.3], head: ["ID", L("বিষয়", "Area"), L("প্রয়োজন", "Requirement")], rows: [
      ["NFR-01", L("গতি", "Performance"), L("৪G ফোনে প্রথম পেজ লোড ৩ সেকেন্ডের কম। চেক-ইনের উত্তর ১ সেকেন্ডের কম (৯৫% ক্ষেত্রে)।", "First page < 3 s on 4G phone; check-in response < 1 s (p95).")],
      ["NFR-02", L("চালু থাকা", "Availability"), L("মাসে ৯৯.৫% সময় চালু (Blocks-এর SLA অনুযায়ী)।", "99.5% monthly uptime (subject to Blocks SLA).")],
      ["NFR-03", L("নিরাপত্তা", "Security"), L("সব জায়গায় HTTPS। লগইন Blocks IAM দিয়ে। প্রতিটা permission server-এ যাচাই হবে। গোপন key কখনো ব্রাউজারে যাবে না।", "HTTPS everywhere; login via Blocks IAM; every permission checked server-side; secrets never in the browser.")],
      ["NFR-04", L("ডেটা আলাদা রাখা", "Tenant isolation"), L("প্রতিটা record-এ studioId থাকবে। এক স্টুডিওর কেউ অন্য স্টুডিওর ডেটা কোনোভাবেই পড়তে পারবে না।", "Every record carries studioId; no cross-studio read is possible.")],
      ["NFR-05", L("ভুল না হওয়া", "Correctness"), L("দুজন একসাথে বুক করলেও একই সিট দুইবার বিক্রি হবে না। একই পেমেন্ট দুইবার রেকর্ড হবে না (idempotency)।", "No double booking under concurrency; no duplicate payment (idempotency).")],
      ["NFR-06", L("হিসাবের রেকর্ড", "Audit"), L("টাকা, ফেরত, ক্যাশ মেলানো আর ভূমিকা বদলের প্রতিটা কাজ লগে থাকবে: কে, কখন, কী করল।", "Every money, refund, cash-close and role change is logged with who and when.")],
      ["NFR-07", L("গোপনীয়তা", "Privacy"), L("শুধু দরকারি তথ্য রাখা হবে। Instructor ক্লায়েন্টের ফোন দেখবেন না। ক্লায়েন্ট চাইলে নিজের ডেটা মুছে ফেলার অনুরোধ করতে পারবেন।", "Collect minimum data; instructors never see client phone; clients can request deletion.")],
      ["NFR-08", L("ভাষা ও স্থানীয়তা", "Localization"), L("বাংলা ও ইংরেজি, টাকা ৳, সময় অঞ্চল Asia/Dhaka, বাংলা অঙ্ক দেখানোর অপশন।", "Bangla & English, BDT, Asia/Dhaka, optional Bangla digits.")],
      ["NFR-09", L("ডিভাইস", "Devices"), L("৩৬০px চওড়া ফোন থেকে ল্যাপটপ পর্যন্ত। Chrome আর Safari-র সর্বশেষ ২টা সংস্করণ।", "From 360 px phones to laptops; latest two versions of Chrome and Safari.")],
      ["NFR-10", L("সহজে ব্যবহার", "Accessibility"), L("WCAG 2.1 AA। বোতাম কমপক্ষে ৪৪px। লেখার contrast কমপক্ষে ৪.৫:১।", "WCAG 2.1 AA; touch targets ≥ 44 px; contrast ≥ 4.5:1.")],
      ["NFR-11", L("দুর্বল ইন্টারনেট", "Poor network"), L("চেক-ইন পেজ হালকা হবে। নেট চলে গেলে স্পষ্ট বার্তা দেখাবে, আর কিছু হারাবে না।", "Lightweight check-in page; clear message and no lost actions on network loss.")],
      ["NFR-12", L("ব্যাকআপ", "Backup"), L("Blocks নিজে ডেটা রাখে। তার উপর প্রতিদিন রাতে CSV export স্টোরেজে রাখা হবে।", "Blocks-managed storage plus nightly CSV export to storage.")],
      ["NFR-13", L("পর্যবেক্ষণ", "Observability"), L("error log, function-এর log, আর কোন ফিচার কতটা ব্যবহার হচ্ছে তার পরিসংখ্যান।", "Error logging, function run logs, feature usage analytics.")]
    ] } },

    // 11 release plan
    { h1: L("11. রিলিজ পরিকল্পনা", "11. Release Plan") },
    { table: { cols: [1.6, 3.4, 3.4, 1.6], head: [L("ধাপ", "Phase"), L("কী থাকবে", "Scope"), L("কখন শেষ ধরব", "Exit criteria"), L("সময়", "Time")], rows: [
      ["0", L("বাজার যাচাই: ৩–৫ জন মালিকের সাথে কথা", "Market validation: interview 3–5 owners"), L("দাম আর পেমেন্টের ধরন নিশ্চিত", "Price and payment mix confirmed"), L("১–২ সপ্তাহ", "1–2 wks")],
      ["1", L("Owner সেটআপ (FR-SET, FR-SCH)", "Owner setup (FR-SET, FR-SCH)"), L("ডেমো ডেটার সব ধাপ পাস", "Demo data steps pass"), { t: L("✓ বেশিরভাগ হয়েছে", "✓ Mostly done"), fill: C.yesSoft, color: C.yes }],
      ["2", L("লগইন ও ভূমিকা (FR-ACC-01…07), ডেটা আলাদা রাখা, ফোন OTP, role-এর “আজ” পাতা (§16.7)", "Login & roles (FR-ACC-01…07), isolation, phone OTP, role Today page (§16.7)"), L("৫টা role-এর permission টেস্ট পাস", "Permission tests pass for all 5 roles"), L("২–৩ সপ্তাহ", "2–3 wks")],
      ["3", L("Front Desk: ক্লায়েন্ট, পাস, নগদ/bKash, চেক-ইন, বকেয়া, SMS, জিম মোড, টাকার নিরাপত্তা, কিস্তি, Excel থেকে আনা (§16.7)", "Front Desk: clients, passes, cash/bKash, check-in, dues, SMS, gym mode, money safety, instalments, Excel import (§16.7)"), L("প্রথম বিক্রির সংস্করণ। ১টা জিমে ১ সপ্তাহ খাতা ছাড়া", "First sellable; 1 gym runs a week paper-free"), L("৩–৪ সপ্তাহ", "3–4 wks")],
      ["4", L("Client: sign up, বুকিং, ওয়েটলিস্ট, অনলাইন পেমেন্ট, branded পেজ", "Client: sign-up, booking, waitlist, online payment, branded page"), L("MVP শেষ: ৩টা স্টুডিও ৪ সপ্তাহ চালাবে", "MVP done: 3 studios for 4 weeks"), L("৪–৫ সপ্তাহ", "4–5 wks")],
      ["5", L("Instructor + শীঘ্রই-র সব", "Instructor + all “Soon” items"), L("Pilot স্টুডিওর মতামত অনুযায়ী", "Pilot feedback addressed"), L("৩–৪ সপ্তাহ", "3–4 wks")],
      ["6", L("Admin console, mobile app, WhatsApp", "Admin console, mobile app, WhatsApp"), L("১০টা স্টুডিও হলে", "At 10 studios"), L("পরে", "Later")]
    ] } },
    { p: L("সময়ের হিসাব একজন developer ধরে করা আনুমানিক। ধাপ ০-এর পরে আবার দেখা হবে।", "Estimates assume one developer and will be revisited after Phase 0."), italics: true, color: C.muted, size: 18 },

    // 12 assumptions & risks
    { h1: L("12. ধারণা, সীমাবদ্ধতা, নির্ভরতা ও ঝুঁকি", "12. Assumptions, Constraints, Dependencies and Risks") },
    { h2: L("12.1 ধারণা", "12.1 Assumptions") },
    { ul: [L("স্টুডিওর রিসেপশনে ইন্টারনেটসহ একটা ফোন বা ট্যাবলেট আছে।", "The studio counter has an internet-connected phone or tablet."), L("বেশিরভাগ ক্লায়েন্টের নিজের মোবাইল নম্বর আছে।", "Most clients have their own mobile number."), L("অনলাইন bKash পেমেন্টের জন্য স্টুডিও নিজের merchant account খুলবে।", "Studios open their own bKash merchant account for online payments.")] },
    { h2: L("12.2 সীমাবদ্ধতা", "12.2 Constraints") },
    { ul: [L("Backend শুধু SELISE Blocks OS-এ, frontend React।", "Backend on SELISE Blocks OS only; React frontend."), L("প্রতিটা Blocks function সর্বোচ্চ ৩০ সেকেন্ড আর ১২৮ MB পর্যন্ত চলতে পারে।", "Blocks functions are limited to 30 s and 128 MB."), L("প্রথমে একজন developer।", "One developer initially.")] },
    { h2: L("12.3 নির্ভরতা", "12.3 Dependencies") },
    { ul: [L("SELISE Blocks (IAM, Data, Logic, Mail, Storage, Proxy)", "SELISE Blocks (IAM, Data, Logic, Mail, Storage, Proxy)"), L("একটা SMS কোম্পানি (এখনো বাছা হয়নি)", "An SMS provider (to be chosen)"), L("bKash আর কার্ড payment gateway", "bKash and card payment gateway")] },
    { h2: L("12.4 ঝুঁকি", "12.4 Risks") },
    { table: { cols: [4, 1.5, 4.5], head: [L("ঝুঁকি", "Risk"), L("মাত্রা", "Level"), L("কী করব", "Mitigation")], rows: [
      [L("বাজার ছোট, অথবা মালিকরা টাকা দিতে রাজি নন", "Small market or low willingness to pay"), L("উচ্চ", "High"), L("ধাপ ০-এ যাচাই, দাম পরীক্ষা", "Phase 0 validation, price tests")],
      [L("bKash সংযোগ জটিল", "bKash integration complexity"), L("মাঝারি", "Medium"), L("প্রথমে ম্যানুয়াল রেকর্ড, gateway পরে", "Manual recording first, gateway later")],
      [L("SMS খরচ বেশি", "SMS cost"), L("মাঝারি", "Medium"), L("প্ল্যানে নির্দিষ্ট সংখ্যা, বাড়তি প্যাক", "Quota in plan, paid packs")],
      [L("Blocks প্ল্যাটফর্মের সীমা", "Blocks platform limits"), L("মাঝারি", "Medium"), L("ডেটা export সবসময় চালু, Blocks-এর ঝামেলা রিপোর্ট করা", "Always-on export; report platform issues")],
      [L("একসাথে বুকিংয়ে গোলমাল", "Concurrency bugs in booking"), L("মাঝারি", "Medium"), L("বুকিং একটা server function-এ, টেস্টসহ", "Single server function with tests")],
      [L("ফিচার বেশি হয়ে MVP দেরি হওয়া", "Feature creep delays the MVP"), L("উচ্চ", "High"), L("নতুন ফিচারের বেশিরভাগ “শীঘ্রই”; MVP-তে কিছু যোগ করতে Owner-এর অনুমোদন লাগবে (§16.7)", "Most new items are “Soon”; MVP additions need Owner approval (§16.7)")],
      [L("অফলাইনে করা কাজ পরে পাঠানোর সময় গোলমাল", "Offline sync conflicts"), L("মাঝারি", "Medium"), L("শুরুতে শুধু চেক-ইন আর নগদ; গোলমাল হলে মানুষ দেখে ঠিক করবেন (BR-23)", "Start with check-in and cash only; humans resolve conflicts (BR-23)")],
      [L("মেম্বারের ছবি আর ফোন নম্বরের গোপনীয়তা", "Privacy of photos and phone numbers"), L("মাঝারি", "Medium"), L("অনুমতি নেওয়া, নম্বর লুকানো (FR-SAFE-05, 06), OI-07", "Consent, number masking (FR-SAFE-05, 06), OI-07")]
    ] } },

    // 13 open issues
    { h1: L("13. বাকি সিদ্ধান্ত", "13. Open Issues") },
    { table: { cols: [1.3, 5, 3.7], head: ["ID", L("প্রশ্ন", "Question"), L("অবস্থা", "Status")], rows: [
      ["OI-01", L("কোন SMS কোম্পানি?", "Which SMS provider?"), L("বাকি: দাম আর ডেলিভারির হার তুলনা", "Open: compare price and delivery")],
      ["OI-02", L("অনলাইন bKash: প্রতি স্টুডিও merchant নাকি আমাদের একটা?", "Online bKash: per-studio merchant or one aggregator?"), L("বাকি", "Open")],
      ["OI-03", L("চূড়ান্ত দাম", "Final price"), L("ধাপ ০-এর পরে", "After Phase 0")],
      ["OI-04", L("প্রোডাক্টের নাম PulseStudio?", "Product name PulseStudio?"), L("আপাতত হ্যাঁ", "Tentatively yes")],
      ["OI-05", L("Grace দিনের ডিফল্ট", "Default grace days"), L("৩ দিন, Owner বদলাতে পারবেন", "3 days, editable by Owner")]
    ] } },

    ...ease.blocks,

    // 17 glossary
    { h1: L("17. শব্দকোষ", "17. Glossary") },
    { table: { cols: [2.5, 7.5], head: [L("শব্দ", "Term"), L("মানে", "Meaning")], rows: [
      ["PRD", L("কী বানাব, তার document", "Document describing what to build")],
      ["TDD", L("কীভাবে বানাব, তার document (Technical Design)", "Document describing how to build it (Technical Design)")],
      ["MVP", L("সবচেয়ে ছোট সংস্করণ, যেটা দিয়ে আসল কাজ চলে আর মানুষ টাকা দিতে রাজি", "Smallest version that does real work and people will pay for")],
      [L("পাস (Pass)", "Pass"), L("ক্লায়েন্ট যা কেনে: মেম্বারশিপ, ক্লাস প্যাক, ড্রপ-ইন", "What a client buys: membership, class pack, drop-in")],
      [L("ক্রেডিট", "Credit"), L("পাসের একটা ব্যবহার, যেমন একটা ক্লাস", "One use of a pass")],
      ["Session", L("একটা নির্দিষ্ট দিনের একটা ক্লাস", "One dated class")],
      [L("ওয়েটলিস্ট", "Waitlist"), L("ফুল ক্লাসের অপেক্ষার লাইন", "Queue for a full class")],
      [L("Grace দিন", "Grace days"), L("মেয়াদ শেষের পরও যত দিন চেক-ইন চলে", "Days check-in still works after expiry")],
      [L("ক্যাশ মেলানো", "Cash close"), L("দিনের শেষে app-এর হিসাব আর হাতের টাকা মেলানো", "Matching recorded cash with counted cash at day end")],
      ["Tenant / Studio", L("একটা স্টুডিওর আলাদা করে রাখা ডেটার জগৎ", "One studio's isolated data space")],
      ["FR / BR / NFR / US", L("Functional req. / Business rule / Non-functional req. / User story", "Functional req. / Business rule / Non-functional req. / User story")]
    ] } }
  ];

  function fr() {
    const groups = [
      [L("7.1 স্টুডিও সেটআপ (FR-SET)", "7.1 Studio setup (FR-SET)"), [
        ["FR-SET-01", L("Owner সেটআপের শুরুতে ব্যবসার ধরন বাছবেন (ক্লাস স্টুডিও / জিম)। পরে বদলানো যাবে, ডেটা হারাবে না।", "Owner selects business type (class studio / gym) at setup; changeable later without data loss."), "m", "Owner", "n"],
        ["FR-SET-02", L("স্টুডিও প্রোফাইল: নাম, লোগো, রং, টাকা, সময় অঞ্চল, ফ্রি বাতিলের ঘণ্টা, grace দিন।", "Studio profile: name, logo, colour, currency, time zone, free-cancel hours, grace days."), "m", "Owner", "p"],
        ["FR-SET-03", L("শাখা (নাম, ঠিকানা)।", "Branches (name, address)."), "m", "Owner", "b"],
        ["FR-SET-04", L("রুম, প্রতি রুমে সর্বোচ্চ কতজন।", "Rooms with maximum capacity."), "m", "Owner", "b"],
        ["FR-SET-05", L("Start here গাইড: আসল ডেটা দেখে সেটআপের অগ্রগতি দেখায়।", "Start-here guide shows setup progress from live data."), "m", "Owner", "b"],
        ["FR-SET-06", L("ছুটির দিন ঘোষণা (BR-18)।", "Holiday closures (BR-18)."), "s", "Owner", "n"],
        ["FR-SET-07", L("একজন Owner-এর একাধিক স্টুডিও।", "One owner, several studios."), "l", "Owner", "n"]]],
      [L("7.2 অ্যাকাউন্ট ও লগইন (FR-ACC)", "7.2 Accounts and login (FR-ACC)"), [
        ["FR-ACC-01", L("Owner নিজে sign up করবেন, ইমেইল activation হবে, স্টুডিও তৈরি হবে, তিনি Owner হবেন।", "Owner self sign-up with email activation; creates the studio and Owner role."), "m", "Owner", "n"],
        ["FR-ACC-02", L("স্টাফকে ইমেইলে invite (ভূমিকা, Can teach)। লিংক ৭ দিন চলবে, আবার পাঠানো যাবে।", "Invite staff by email with role and can-teach; link valid 7 days; resend."), "m", "Owner", "n"],
        ["FR-ACC-03", L("স্টাফ deactivate করলে সাথে সাথে লগইন বন্ধ (BR-19)।", "Deactivate staff; login blocked immediately (BR-19)."), "m", "Owner", "n"],
        ["FR-ACC-04", L("রিসেপশন শুধু নাম আর ফোন দিয়ে ক্লায়েন্ট খুলবে। ক্লায়েন্টের লগইন লাগবে না।", "Front desk creates client with name + phone; no login needed."), "m", "Front Desk", "n"],
        ["FR-ACC-05", L("ক্লায়েন্ট স্টুডিওর লিংকে নিজে sign up করবে: ফোন (স্টুডিওতে unique), ইমেইল ঐচ্ছিক।", "Client self sign-up on studio link: phone (unique per studio), optional email."), "m", "Client", "n"],
        ["FR-ACC-06", L("পাসওয়ার্ড ভুলে গেলে রিসেট, সব ডিভাইস থেকে লগআউট।", "Forgot password; log out of all devices."), "m", L("সবাই", "All"), "p"],
        ["FR-ACC-07", L("লগইনের পর ভূমিকার home পেজে যাবে, শুধু অনুমোদিত menu দেখাবে।", "After login, land on role home page; show allowed menus only."), "m", L("সবাই", "All"), "n"],
        ["FR-ACC-08", L("Waiver সই (Owner চাইলে চালু)।", "Optional waiver acceptance (Owner toggle)."), "s", "Client", "n"],
        ["FR-ACC-09", L("Owner-এর MFA, ফোন OTP দিয়ে লগইন।", "Owner MFA; phone OTP login."), "l", L("সবাই", "All"), "n"]]],
      [L("7.3 ক্লাস ও রুটিন (FR-SCH)", "7.3 Classes and schedule (FR-SCH)"), [
        ["FR-SCH-01", L("ক্লাসের ধরন: নাম, মিনিট, ডিফল্ট সিট, রং।", "Class types: name, minutes, default spots, colour."), "m", "Owner", "b"],
        ["FR-SCH-02", L("সাপ্তাহিক নিয়ম থেকে প্রতিটা তারিখের ক্লাস নিজে তৈরি হয়।", "Weekly rule generates dated sessions."), "m", "Owner", "b"],
        ["FR-SCH-03", L("একই রুম বা instructor-এ সময় মিললে আটকানো (BR-09)। এখন ব্রাউজারে হয়, server-এ সরাতে হবে।", "Block room/instructor clashes (BR-09). Browser-side today; must move server-side."), "m", "Owner", "p"],
        ["FR-SCH-04", L("সিট ≤ রুমের ধারণক্ষমতা (BR-10)।", "Spots ≤ room capacity (BR-10)."), "m", "Owner", "b"],
        ["FR-SCH-05", L("একটা দিনের ক্লাস বাতিল বা ফিরিয়ে আনা। বুকিং থাকলে ফেরত আর SMS (BR-08)।", "Cancel/restore one session; refunds and SMS (BR-08)."), "m", "Owner, Front Desk", "p"],
        ["FR-SCH-06", L("Women only ক্লাস বা সময় (BR-17)।", "Women-only classes or hours (BR-17)."), "s", "Owner", "n"],
        ["FR-SCH-07", L("বদলি instructor-এর আবেদন আর অনুমোদন।", "Substitute request and approval."), "l", "Instructor, Owner", "n"]]],
      [L("7.4 বুকিং (FR-BKG) — শুধু ক্লাস স্টুডিও মোডে", "7.4 Booking (FR-BKG) — class studio mode"), [
        ["FR-BKG-01", L("৩ ট্যাপে বুক। যে পাস আগে শেষ হবে সেটা নিজে বাছাই হবে (BR-01)।", "Book in ≤ 3 taps; pass expiring first auto-selected (BR-01)."), "m", "Client", "n"],
        ["FR-BKG-02", L("ক্লাস ফুল হলে ওয়েটলিস্টে যায়, লাইনে নম্বর দেখায় (BR-03)।", "Waitlist with position when full (BR-03)."), "m", "Client", "n"],
        ["FR-BKG-03", L("কেউ বাতিল করলে লাইনের প্রথমজন নিজে বুক হয় (BR-04)।", "Auto-promote first waitlisted (BR-04)."), "m", L("সিস্টেম", "System"), "n"],
        ["FR-BKG-04", L("ফ্রি আর late cancel-এর নিয়ম (BR-05, BR-06)।", "Free and late cancellation (BR-05, BR-06)."), "m", "Client", "n"],
        ["FR-BKG-05", L("রিসেপশন ক্লায়েন্টের হয়ে বুক বা বাতিল করবে।", "Front desk books/cancels on behalf of a client."), "m", "Front Desk", "n"],
        ["FR-BKG-06", L("শেয়ার লিংক, Facebook বোতাম, রেফারেল।", "Share link, Facebook button, referral."), "s", "Client", "n"],
        ["FR-BKG-07", L("প্রতি সপ্তাহে নিজে বুক, বন্ধুর জন্য বুক।", "Recurring booking, book for a friend."), "l", "Client", "n"]]],
      [L("7.5 পাস ও মেম্বারশিপ (FR-PAS)", "7.5 Passes and memberships (FR-PAS)"), [
        ["FR-PAS-01", L("পাস: কোন ক্লাস বা জিম · কতবার · কতদিন।", "Pass: covers (classes/gym) · uses · validity."), "m", "Owner", "n"],
        ["FR-PAS-02", L("ভর্তি ফি, প্রথম মেম্বারশিপে একবার (BR-14)।", "Admission fee once on first membership (BR-14)."), "m", "Owner", "n"],
        ["FR-PAS-03", L("ইন্ট্রো অফার: শুধু নতুনদের, একবার।", "Intro offer: new clients only, once."), "m", "Owner", "n"],
        ["FR-PAS-04", L("Freeze (দিন আর ফি), বাতিল, আপগ্রেড।", "Freeze (days, fee), cancel, upgrade."), "m", "Owner, Front Desk", "n"],
        ["FR-PAS-05", L("PT প্যাকেজ, ট্রেইনারের নামে।", "PT packages tied to a trainer."), "s", "Owner", "n"],
        ["FR-PAS-06", L("পরিবারের পাস, গিফট কার্ড, প্রোমো কোড।", "Family passes, gift cards, promo codes."), "l", "Owner", "n"]]],
      [L("7.6 টাকা ও ক্যাশ (FR-PAY)", "7.6 Payments and cash (FR-PAY)"), [
        ["FR-PAY-01", L("কাউন্টারে নগদ বা ম্যানুয়াল bKash রেকর্ড (BR-11, BR-12)।", "Record counter cash or manual bKash (BR-11, BR-12)."), "m", "Front Desk", "n"],
        ["FR-PAY-02", L("gateway দিয়ে অনলাইন পেমেন্ট (bKash বা কার্ড)।", "Online payment via gateway (bKash/card)."), "m", "Client", "n"],
        ["FR-PAY-03", L("রসিদ SMS বা ইমেইলে।", "Receipt by SMS/email."), "m", L("সিস্টেম", "System"), "n"],
        ["FR-PAY-04", L("দিনের শেষে ক্যাশ মেলানো (BR-13)।", "End-of-day cash close (BR-13)."), "m", "Front Desk", "n"],
        ["FR-PAY-05", L("টাকা ফেরত শুধু Owner দেবেন, কারণসহ।", "Refund by Owner only, with reason."), "m", "Owner", "n"],
        ["FR-PAY-06", L("রসিদ নম্বর, PDF, VAT-এর ঘর।", "Receipt numbers, PDF, VAT fields."), "s", "Owner", "n"],
        ["FR-PAY-07", L("কার্ড থেকে মাসে মাসে নিজে কাটা।", "Card auto-renew."), "l", "Client", "n"]]],
      [L("7.7 চেক-ইন (FR-CHK)", "7.7 Check-in (FR-CHK)"), [
        ["FR-CHK-01", L("ফোন নম্বর দিয়ে খোঁজা, বা QR স্ক্যান।", "Find by phone or scan QR."), "m", "Front Desk", "n"],
        ["FR-CHK-02", L("জিম মোড: খোলা থাকার সময়ে যেকোনো সময় চেক-ইন।", "Gym mode: any-time check-in during opening hours."), "m", "Front Desk", "n"],
        ["FR-CHK-03", L("স্টুডিও মোড: বুকিং অনুযায়ী চেক-ইন।", "Studio mode: check-in against a booking."), "m", "Front Desk, Instructor", "n"],
        ["FR-CHK-04", L("মেয়াদ শেষ বা বকেয়া থাকলে লাল সতর্কতা, grace দিনের নিয়ম (BR-16)।", "Red warning when expired/due; grace rule (BR-16)."), "m", "Front Desk", "n"],
        ["FR-CHK-05", L("ক্লাস শেষে নিজে থেকে “আসেনি” (BR-07)।", "Automatic no-show after session (BR-07)."), "m", L("সিস্টেম", "System"), "n"],
        ["FR-CHK-06", L("নিজে চেক-ইনের kiosk, গেটের মেশিন।", "Self check-in kiosk, gate hardware."), "l", "Client", "n"]]],
      [L("7.8 যোগাযোগ ও ধরে রাখা (FR-COM)", "7.8 Communication and retention (FR-COM)"), [
        ["FR-COM-01", L("SMS: বুকিং, মেয়াদ শেষের ৩ দিন আগে, বকেয়া (BR-15)।", "SMS: booking, expiry in 3 days, dues (BR-15)."), "m", L("সিস্টেম", "System"), "n"],
        ["FR-COM-02", L("বকেয়ার তালিকা।", "Due list."), "m", "Owner, Front Desk", "n"],
        ["FR-COM-03", L("৫ ভিজিটের পথ: অগ্রগতি, ৭ দিনের মনে করানো, ঝুঁকির তালিকা।", "Road to 5: progress, 7-day nudge, at-risk list."), "m", "Client, Front Desk", "n"],
        ["FR-COM-04", L("স্টুডিওর নিজের রং আর লিংকে ক্লায়েন্টের web পেজ।", "Branded client web page with own link."), "m", "Client", "n"],
        ["FR-COM-05", L("মালিকের ফোনে রাতে দিনের সারাংশ SMS।", "Owner daily summary SMS."), "s", "Owner", "n"],
        ["FR-COM-06", L("WhatsApp, mobile app, শরীরের মাপ।", "WhatsApp, mobile app, body measurements."), "l", "Client", "n"]]],
      [L("7.9 রিপোর্ট ও Admin (FR-REP)", "7.9 Reports and admin (FR-REP)"), [
        ["FR-REP-01", L("আয় (পদ্ধতি অনুযায়ী), উপস্থিতি, সক্রিয় সদস্য, স্টাফ অনুযায়ী ক্যাশ।", "Revenue by method, attendance, active members, cash per staff."), "m", "Owner", "n"],
        ["FR-REP-02", L("সব ডেটা CSV export।", "Full CSV export."), "m", "Owner", "n"],
        ["FR-REP-03", L("Platform admin console।", "Platform admin console."), "l", "Platform Admin", "n"],
        ["FR-REP-04", L("১:১ অ্যাপয়েন্টমেন্ট।", "1:1 appointments."), "l", "Client, Instructor", "n"]]]
    ];
    const out = [];
    for (const [title, rows] of groups) {
      out.push({ h2: title });
      out.push({ table: { cols: [1.8, 5.2, 1.2, 1.9, 1.3], head: ["ID", L("Requirement", "Requirement"), L("অগ্রাধিকার", "Priority"), L("কে", "Role"), L("অবস্থা", "Status")],
        rows: rows.map((r) => [{ t: r[0], bold: true }, r[1], PR[r[2]], r[3], ST[r[4]]]) } });
    }
    return out;
  }

  function stories() {
    const S = [
      ["US-01", "FR-ACC-01", L("Owner হিসেবে আমি নিজে অ্যাকাউন্ট খুলতে চাই, যাতে কারও সাহায্য ছাড়াই আমার স্টুডিও চালু করতে পারি।", "As an Owner I want to sign up myself so I can start my studio without help."),
        [L("দেওয়া আছে: এই ইমেইলে কোনো অ্যাকাউন্ট নেই। যখন: নাম, ইমেইল, পাসওয়ার্ড দিয়ে Sign up চাপি। তখন: activation ইমেইল আসে।", "Given no account for the email, when I submit name, email, password, then an activation email is sent."),
         L("যখন: লিংকে চাপি। তখন: নতুন স্টুডিও তৈরি হয়, আমি Owner হই, আর সেটআপ উইজার্ড খোলে।", "When I open the link, then a new studio is created, I am Owner and the setup wizard opens."),
         L("এই ইমেইলে আগে থেকেই অ্যাকাউন্ট থাকলে বলে দেয় “এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে”, নতুন স্টুডিও তৈরি হয় না।", "An existing email shows “account already exists” and creates nothing.")]],
      ["US-02", "FR-ACC-02, FR-ACC-07", L("Owner হিসেবে আমি রিসেপশনিস্টকে invite করতে চাই, যাতে তিনি শুধু নিজের কাজের স্ক্রিন দেখেন।", "As an Owner I want to invite a receptionist so they only see their own screens."),
        [L("যখন: ইমেইল আর ভূমিকা Front Desk দিয়ে Invite চাপি। তখন: তিনি ইমেইল পান।", "When I invite an email as Front Desk, then they receive an email."),
         L("তিনি লগইন করলে home হয় “আজকের চেক-ইন”। Reports, Refund আর Staff menu দেখা যায় না।", "When they log in, home is Today's check-in and Reports/Refund/Staff are not visible."),
         L("সরাসরি /reports লিংক টাইপ করলে ডেটা আসে না, “অনুমতি নেই” দেখায়।", "Typing /reports directly returns no data and shows “not allowed”.")]],
      ["US-03", "FR-CHK-01, FR-CHK-02", L("Front Desk হিসেবে আমি ফোন নম্বর দিয়ে ১০ সেকেন্ডের মধ্যে চেক-ইন করাতে চাই।", "As Front Desk I want to check a member in by phone within 10 seconds."),
        [L("দেওয়া আছে: জিম মোড, রহিমের মেম্বারশিপ চালু। যখন: তার ফোন নম্বর লিখি। তখন: তার নাম আর সবুজ “Active” দেখায়।", "Given gym mode and Rahim's active membership, when I type his phone, then his name with green Active shows."),
         L("যখন: চেক-ইন চাপি। তখন: ভিজিট রেকর্ড হয়, আর ৫ ভিজিটের পথ এক ধাপ এগোয়।", "When I press Check-in, then a visit is recorded and Road-to-5 advances."),
         L("একই দিনে দ্বিতীয়বার চেক-ইন করলে “আজ আগেই এসেছেন” দেখায়, আবার গোনে না।", "A second check-in the same day shows “already checked in” and is not counted.")]],
      ["US-04", "FR-PAY-01, FR-CHK-04", L("Front Desk হিসেবে আমি মেয়াদ শেষ হওয়া সদস্যের কাছ থেকে নগদ নিয়ে সাথে সাথে নবায়ন করতে চাই।", "As Front Desk I want to renew an expired member for cash on the spot."),
        [L("দেওয়া আছে: করিমের মেয়াদ গতকাল শেষ। যখন: তাকে খুঁজি। তখন: লাল “মেয়াদ শেষ: ৳৩,০০০ বকেয়া” দেখায়।", "Given Karim expired yesterday, when I search him, then red “Expired – BDT 3,000 due” shows."),
         L("যখন: “নগদ পেয়েছি” চাপি আর ৳৩,০০০ লিখি। তখন: পাস ১ মাস বাড়ে, Payment রেকর্ড আমার নামে হয়, আর SMS-এ রসিদ যায়।", "When I record cash 3,000, then the pass extends 1 month, a Payment is stored under my name, and an SMS receipt is sent."),
         L("bKash বাছলে Transaction ID না দিলে Save হয় না। একই ID আবার দিলে আটকায়।", "If bKash is chosen, Save is blocked without a Transaction ID, and a duplicate ID is refused.")]],
      ["US-05", "FR-PAY-04", L("Front Desk হিসেবে আমি দিনের শেষে ক্যাশ মেলাতে চাই, যাতে মালিক নিশ্চিন্ত থাকেন।", "As Front Desk I want to close the cash day so the owner can trust the numbers."),
        [L("যখন: Close day চাপি। তখন: app-এর হিসাবে আজকের নগদ আর bKash দেখায়।", "When I open Close day, then expected cash and bKash totals show."),
         L("গোনা টাকা মিলে গেলে দিন বন্ধ হয়।", "If the counted cash matches, the day closes."),
         L("না মিললে কারণ লিখতেই হয়, আর Owner সাথে সাথে SMS বা notification পান।", "If not, a reason is required and the Owner is alerted.")]],
      ["US-06", "FR-BKG-02, FR-BKG-03", L("Client হিসেবে আমি ফুল ক্লাসের ওয়েটলিস্টে থাকতে চাই, আর জায়গা খালি হলে নিজে থেকেই বুক হয়ে যেতে চাই।", "As a Client I want to join a waitlist and be booked automatically when a spot opens."),
        [L("দেওয়া আছে: ক্লাস ফুল। যখন: ওয়েটলিস্ট চাপি। তখন: “লাইনে ১ নম্বর” দেখায়, ক্রেডিট কাটে না।", "Given a full class, when I join, then I see “#1 in line” and no credit is taken."),
         L("যখন: অন্য কেউ বাতিল করে। তখন: আমি বুক হই, ১টা ক্রেডিট কাটে, আর SMS পাই।", "When someone cancels, then I am booked, 1 credit is taken and I get an SMS."),
         L("আমার valid পাস না থাকলে আমাকে বাদ দিয়ে লাইনের পরের জন বুক হয়।", "If my pass is no longer valid, the next person is promoted instead.")]],
      ["US-07", "FR-BKG-04", L("Client হিসেবে আমি বুকিং বাতিল করতে চাই, আর আগেই জানতে চাই ক্রেডিট ফেরত পাব কি না।", "As a Client I want to cancel and know beforehand if I get my credit back."),
        [L("ক্লাসের ১২ ঘণ্টার বেশি আগে বাতিল করলে বার্তা আসে “ক্রেডিট ফেরত পাবেন”, আর ক্রেডিট ফেরত আসে।", "Cancelling ≥ 12 h before shows “credit returned” and returns it."),
         L("১২ ঘণ্টার কম আগে বাতিল করতে গেলে আগে সতর্ক করে “ক্রেডিট ফেরত আসবে না”, নিশ্চিত করলে late cancel হয়।", "Cancelling < 12 h warns “credit will not be returned” and records a late cancel on confirm.")]],
      ["US-08", "FR-SCH-03", L("Owner হিসেবে আমি চাই একই instructor-কে একই সময়ে দুই ক্লাসে দিলে app আটকে দিক।", "As an Owner I want the app to stop me double-booking an instructor."),
        [L("দেওয়া আছে: তানিয়া সোম ৭:০০–৮:০০ রুম ১-এ। যখন: সোম ৭:৩০-এ রুম ২-এ তাকে দিই। তখন: লাল সতর্কতা আসে, Save বোতাম বন্ধ থাকে।", "Given Tania teaches Mon 07:00–08:00, when I add her Mon 07:30 elsewhere, then a red clash shows and Save is disabled."),
         L("৮:০০-তে শুরু হওয়া ক্লাস ঠিক আছে।", "A class starting at 08:00 is allowed."),
         L("দুজন একসাথে Save করলেও server দ্বিতীয়টাকে আটকায়।", "Two simultaneous saves: the server rejects the second.")]],
      ["US-09", "FR-COM-01, FR-COM-02", L("Owner হিসেবে আমি চাই মেয়াদ শেষের আগে সদস্যরা নিজে থেকে SMS পাক।", "As an Owner I want members reminded by SMS before expiry."),
        [L("যার মেয়াদ ৩ দিন পরে শেষ, সে সকাল ৯টায় একটা SMS পায়।", "A member expiring in 3 days gets one SMS at 09:00."),
         L("মেয়াদ শেষ হলে তার নাম বকেয়ার তালিকায় যায়।", "After expiry, the member appears on the due list."),
         L("একই রিমাইন্ডার একজনকে দুইবার যায় না।", "The same reminder is never sent twice.")]],
      ["US-10", "FR-PAY-05", L("Owner হিসেবে আমি চাই টাকা ফেরত শুধু আমিই দিতে পারি।", "As an Owner I want only myself to issue refunds."),
        [L("Front Desk-এর স্ক্রিনে Refund বোতাম থাকে না।", "Front Desk sees no Refund button."),
         L("Front Desk-এর অ্যাকাউন্ট দিয়ে refund endpoint ডাকলে 403 আসে, আর লগে লেখা থাকে।", "Calling the refund endpoint as Front Desk returns 403 and is logged."),
         L("Owner কারণসহ refund দিলে Payment-এ ফেরতের রেকর্ড হয়, আর audit লগে থাকে।", "Owner refund with reason creates a refund record and audit entry.")]]
    ];
    const out = [];
    for (const [id, refs, story, crit] of S) {
      out.push({ h3: `${id} · ${refs}` });
      out.push({ p: story });
      out.push({ ul: crit.map((c) => "☐ " + c) });
    }
    return out;
  }

  return { meta, blocks };
};
