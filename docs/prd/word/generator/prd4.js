// PulseStudio PRD v4.0 (PS-PRD-001). Assembles the document from data/*.js and
// reuses stable sections of the v3.1 source (prd.js). Validates traceability
// before building: a missing acceptance criterion or unmapped requirement fails the build.
const { C } = require("./lib");
const REQ = require("./data/requirements");
const PLAN = require("./data/plan");
const MKT = require("./data/market");
const OPS = require("./data/ops");

function validate() {
  const err = [];
  const ids = new Set(REQ.map((r) => r.id));
  const epics = new Set(PLAN.epics.map((e) => e.id));
  if (ids.size !== REQ.length) err.push("duplicate requirement id");
  for (const r of REQ) {
    if (!epics.has(r.ep)) err.push(`${r.id}: unknown epic ${r.ep}`);
    if (!["M1", "M2", "M3", "BL"].includes(r.ms)) err.push(`${r.id}: bad milestone`);
    if (r.ms !== "BL" && !(r.ac && r.ac.length)) err.push(`${r.id}: no acceptance criteria`);
  }
  const seen = {};
  for (const s of PLAN.stories) for (const f of s.frs) {
    const r = REQ.find((x) => x.id === f);
    if (!r) { err.push(`${s.id}: unknown ${f}`); continue; }
    if (r.ms !== s.ms) err.push(`${s.id}: ${f} is ${r.ms}, story is ${s.ms}`);
    if (seen[f]) err.push(`${f} in ${seen[f]} and ${s.id}`);
    seen[f] = s.id;
  }
  for (const r of REQ) if (r.ms !== "BL" && !seen[r.id]) err.push(`${r.id} (${r.ms}) not in any user story`);
  for (const e of PLAN.epics) for (const d of e.deps) if (!epics.has(d)) err.push(`${e.id}: unknown dep ${d}`);
  const tids = new Set(PLAN.tasks.map((t) => t[0]));
  for (const t of PLAN.tasks) for (const d of t[5]) if (!tids.has(d)) err.push(`${t[0]}: unknown dep ${d}`);
  // every FR-… named in the v4.1 catalogues must exist
  const opsText = JSON.stringify([OPS.integrations, OPS.messages, OPS.reports, OPS.screens, OPS.edges, OPS.formats]);
  for (const id of new Set(opsText.match(/FR-[A-Z]+-\d+/g))) if (!ids.has(id)) err.push(`ops.js: unknown ${id}`);
  if (err.length) throw new Error("PRD validation failed:\n" + err.join("\n"));
  return seen;
}

module.exports = (lang) => {
  const storyOf = validate();
  const L = (bn, en) => (lang === "bn" ? bn : en);
  const T = (v) => (Array.isArray(v) ? L(v[0], v[1]) : typeof v === "string" && v.includes("|") ? L(...v.split("|")) : v);
  const old = require("./prd")(lang).blocks;

  // ---------- helpers over the v3.1 blocks ----------
  const strip = (s) => String(s).replace(/^\d+(\.\d+)*\.?\s+/, "");
  const sec = (n) => { const i = old.findIndex((b) => b.h1 && new RegExp(`^${n}\\. `).test(b.h1)); let j = i + 1; while (j < old.length && !old[j].h1) j++; return old.slice(i + 1, j); };
  const unnum = (bs) => bs.map((b) => (b.h2 ? { ...b, h2: strip(b.h2) } : b.h3 ? { ...b, h3: strip(b.h3) } : b));
  const firstId = (t) => { const c = t.rows[0] && t.rows[0][0]; return typeof c === "object" && c ? c.t : c; };
  const tablesBy = (re) => old.filter((b) => b.table && b.table.rows.length && re.test(String(firstId(b.table))));
  const merged = (re, extra = []) => { const ts = tablesBy(re); return { table: { ...ts[0].table, rows: [...ts.flatMap((t) => t.table.rows), ...extra] } }; };

  // ---------- pills ----------
  const MS = { M1: { t: "M1", fill: C.brandSoft, color: C.brand, bold: true }, M2: { t: "M2", fill: C.coachSoft, color: C.coach, bold: true }, M3: { t: "M3", fill: C.deskSoft, color: C.desk, bold: true }, BL: { t: "Backlog", fill: C.soft, color: C.muted, bold: true } };
  const MODE = { a: L("দুটোই", "Both"), g: L("জিম", "Gym"), s: L("ক্লাস স্টুডিও", "Class studio") };
  const ST = { b: L("✓ বানানো", "✓ Built"), p: L("আংশিক", "Partial"), n: L("বাকি", "To do") };
  const SEV = { h: { t: L("উচ্চ", "High"), fill: C.noSoft, color: C.no, bold: true }, m: { t: L("মাঝারি", "Medium"), fill: C.viewSoft, color: C.view, bold: true }, l: { t: L("কম", "Low"), fill: C.soft, color: C.muted, bold: true } };
  const YN = { y: { t: "✓", fill: C.yesSoft, color: C.yes, bold: true, align: "center" }, n: { t: "✗", fill: C.noSoft, color: C.no, bold: true, align: "center" }, p: { t: L("আংশিক", "Partly"), fill: C.viewSoft, color: C.view, bold: true, align: "center" }, u: { t: "?", fill: C.soft, color: C.muted, bold: true, align: "center" } };
  const msPill = (m) => (typeof m === "string" && MS[m] ? MS[m] : { t: T(m), fill: C.soft, color: C.muted, bold: true });
  const KIND = { t: { t: L("লেনদেন", "Transactional"), fill: C.brandSoft, color: C.brand, bold: true }, r: { t: L("মনে করানো", "Reminder"), fill: C.yesSoft, color: C.yes, bold: true }, p: { t: L("প্রচার", "Promotional"), fill: C.viewSoft, color: C.view, bold: true }, a: { t: L("সতর্কতা", "Alert"), fill: C.noSoft, color: C.no, bold: true } };
  const bn = (n) => (lang === "bn" ? String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]) : String(n));
  const byMs = (m) => REQ.filter((r) => r.ms === m);
  const epName = (id) => T(PLAN.epics.find((e) => e.id === id).name);
  const msName = (m) => T(PLAN.milestones.find((x) => x.id === m).name);
  const daysOf = (m) => PLAN.tasks.filter((t) => t[1] === m).reduce((a, t) => a + t[4], 0);

  // ---------- architecture: build order ----------
  const level = {};
  const lv = (id) => { if (level[id]) return level[id]; const e = PLAN.epics.find((x) => x.id === id); level[id] = 1 + Math.max(0, ...e.deps.map(lv)); return level[id]; };
  PLAN.epics.forEach((e) => lv(e.id));
  const maxLv = Math.max(...Object.values(level));
  const usedBy = (id) => PLAN.epics.filter((e) => e.deps.includes(id)).map((e) => e.id).join(", ") || "—";
  const cnt = (ep, m) => REQ.filter((r) => r.ep === ep && r.ms === m).length || "";

  // ---------- milestone detail ----------
  const reqCell = (r) => ({ t: [`**${T([r.bn, r.en])}**`, ...r.ac.map((a) => "☐ " + T(a))] });
  const metaCell = (r) => ({ t: [T(r.role), MODE[r.mode], ST[r.status], r.api.length ? "API: " + r.api.join(", ") : "API: —"] });
  const milestoneBlocks = (m) => {
    const M = PLAN.milestones.find((x) => x.id === m);
    const stories = PLAN.stories.filter((s) => s.ms === m);
    const tasks = PLAN.tasks.filter((t) => t[1] === m);
    return [
      { h1: `${m} · ${T(M.name)}`, key: m.toLowerCase() },
      { note: `**${L("লক্ষ্য", "Goal")}:** ${T(M.goal)}`, fill: C.brandSoft },
      { table: { cols: [3, 7], rows: [
        [{ t: L("সময়", "Duration"), bold: true, fill: C.soft }, T(M.weeks)],
        [{ t: L("Requirement", "Requirements"), bold: true, fill: C.soft }, bn(byMs(m).length)],
        [{ t: "User stories", bold: true, fill: C.soft }, bn(stories.length)],
        [{ t: L("Epic", "Epics"), bold: true, fill: C.soft }, [...new Set(byMs(m).map((r) => r.ep))].sort().map((e) => `${e} ${epName(e)}`).join(" · ")],
        [{ t: L("কাজের দিন (task)", "Work days (tasks)"), bold: true, fill: C.soft }, bn(daysOf(m)) + L(" দিন", " days")]
      ] } },
      { h2: L("কখন শেষ ধরব (Exit criteria)", "Exit criteria") },
      { ul: M.exit.map((e) => "☐ " + T(e)) },
      { h2: L("User stories, requirement আর acceptance criteria", "User stories, requirements and acceptance criteria") },
      { p: L("প্রতিটা requirement-এর নিচে ☐ চিহ্নের লাইনগুলো acceptance criteria। সবগুলো পাস করলে তবেই requirement “শেষ”।", "The ☐ lines under each requirement are its acceptance criteria. A requirement is done only when all pass."), italics: true, color: C.muted, size: 18 },
      ...stories.flatMap((s) => [
        { h3: `${s.id} · ${T(s.who)}` },
        { p: T([s.bn, s.en]) },
        { table: { cols: [1.5, 6.4, 2.1], head: ["ID", L("Requirement ও acceptance criteria", "Requirement & acceptance criteria"), L("কে · মোড · অবস্থা · API", "Who · mode · status · API")],
          rows: s.frs.map((f) => REQ.find((r) => r.id === f)).map((r) => [{ t: r.id, bold: true }, reqCell(r), metaCell(r)]) } }
      ]),
      { h2: L("কাজের তালিকা (Tasks)", "Work breakdown (tasks)") },
      { table: { cols: [1.1, 4.6, 1.2, 0.9, 1.3, 1.6], head: ["ID", L("কাজ", "Task"), L("ধরন", "Type"), L("দিন", "Days"), L("আগে লাগবে", "Depends on"), "Stories"],
        rows: tasks.map((t) => [{ t: t[0], bold: true }, T(t[3]), t[2], { t: t[4] ? bn(t[4]) : L("ক্যালেন্ডার", "calendar"), align: "center" }, t[5].join(", ") || "—", t[6]]) } },
      { p: L(`মোট ~${bn(daysOf(m))} কাজের দিন (১ জন developer)। BE = backend (Blocks function, ডেটা), FE = frontend (React), QA = টেস্ট, Ops = environment ও বাইরের সার্ভিস।`, `Total ~${daysOf(m)} work days (one developer). BE = backend (Blocks functions, data), FE = frontend (React), QA = testing, Ops = environments and external services.`), italics: true, color: C.muted, size: 18 }
    ];
  };

  const REVIEW = [...PLAN.review, ...OPS.review];
  const costTotal = MKT.cost.reduce((a, c) => a + c[1], 0);
  const std = 3990;
  const margin = Math.round(((std - costTotal) / std) * 100);
  const taka = (n) => "৳" + bn(n.toLocaleString("en-IN"));

  const meta = {
    title: L("PulseStudio — প্রোডাক্ট রিকোয়ারমেন্টস ডকুমেন্ট (PRD)", "PulseStudio — Product Requirements Document (PRD)"),
    kicker: L("PRD · সংস্করণ ৪.১ · চূড়ান্ত রিভিউ খসড়া", "PRD · Version 4.1 · Final review draft"),
    subtitle: L("বাংলাদেশের জিম ও ক্লাস স্টুডিওর জন্য বাংলা web app: মেম্বার, পাস, নগদ-bKash-Nagad, চেক-ইন, বুকিং আর মেম্বার ধরে রাখা। ৩টা মাইলস্টোনে।",
      "A Bangla-first web app for gyms and class studios in Bangladesh: members, passes, cash/bKash/Nagad, check-in, booking and retention. Delivered in 3 milestones."),
    docId: "PS-PRD-001", version: "4.1", confidential: L("অভ্যন্তরীণ", "Internal"),
    meta: [["Document ID", "PS-PRD-001"], [L("সংস্করণ", "Version"), "4.1"], [L("তারিখ", "Date"), L("১৮ নভেম্বর ২০২৬", "18 November 2026")], [L("অবস্থা", "Status"), L("চূড়ান্ত খসড়া, অনুমোদনের জন্য (architect রিভিউ ২ বার শেষ)", "Final draft for approval (two architect reviews done)")], [L("Product Owner", "Product Owner"), "Md Salahin"], [L("সাথের document", "Companion"), "PS-TDD-001 v2.1 Technical Design & API"]]
  };

  const revOld = old[2].table;
  const blocks = [
    { h1: "Document Control", num: false },
    { h2: L("সংস্করণের ইতিহাস", "Revision history"), num: false },
    { table: { ...revOld, rows: [...revOld.rows, ["4.0", "17-11-2026", L("Tech lead রিভিউ (১৮টা finding), বাংলাদেশ বাজার গবেষণা, ৩টা মাইলস্টোন, ১৬টা epic ও নির্ভরতা, ২৮টা user story, সব requirement-এ acceptance criteria, KPI মাপার নিয়ম, persona (সাধারণ থেকে অভিজ্ঞ), user হয়ে চালানো, গোপনীয়তা ও আইন, দাম ও খরচ, traceability", "Tech-lead review (18 findings), Bangladesh market research, 3 milestones, 16 epics with dependencies, 28 user stories, acceptance criteria on every requirement, measurable KPIs, personas (beginner to expert), user walkthroughs, privacy & law, pricing & unit economics, traceability")], ["4.1", "18-11-2026", L("Senior architect-এর দ্বিতীয় রিভিউ (F-19…F-28): বাইরের সার্ভিস ও বন্ধ হলে কী হবে, মূল ডেটা, ১৩টা বার্তা, ১২টা রিপোর্ট, পর্দার তালিকা, ১৮টা বিশেষ পরিস্থিতি, ফরম্যাট, টেস্টের পরিকল্পনা, release-rollout-support-backup, RACI, OI-14…16, পূর্ণতার checklist (পরিশিষ্ট E); অধ্যায়ের নম্বর নিজে থেকে বসে", "Second senior-architect review (F-19…F-28): integrations and failure behaviour, key data, 13 messages, 12 reports, screen inventory, 18 edge cases, formats, test strategy, release-rollout-support-backup, RACI, OI-14…16, completeness checklist (Appendix E); section references now resolve automatically")]] } },
    { h2: L("অনুমোদন", "Approvals"), num: false },
    { table: { cols: [3, 3, 2, 2], head: [L("ভূমিকা", "Role"), L("নাম", "Name"), L("স্বাক্ষর / অবস্থা", "Signature / status"), L("তারিখ", "Date")], rows: [
      ["Product Owner", "Md Salahin", "", ""], ["Tech Lead / Senior Architect", "", L("২ বার রিভিউ শেষ (§{review})", "Two reviews done (§{review})"), "18-11-2026"], ["Design", "", "", ""], ["QA", "", "", ""], [L("Pilot জিমের মালিক", "Pilot gym owner"), "", L("বাকি (F-18)", "Pending (F-18)"), ""]] } },

    // 1 executive summary
    { h1: L("সারসংক্ষেপ", "Executive Summary"), key: "summary" },
    { p: L("PulseStudio বাংলাদেশের ছোট ও মাঝারি জিম আর ক্লাস স্টুডিওর জন্য একটা বাংলা web app। মালিক নিজের ফোন দিয়ে আজই চালু করতে পারেন। রিসেপশন ৩টা বড় বোতামে কাউন্টার চালায়। টাকার কোনো রেকর্ড মোছা যায় না। আর app নিজেই মেম্বারদের মেয়াদ, বকেয়া আর আসার কথা মনে করিয়ে দেয়।", "PulseStudio is a Bangla-first web app for small and mid-sized gyms and class studios in Bangladesh. Owners go live today from their phone, the desk runs on three big buttons, money records can never be deleted, and the app reminds members about expiry, dues and visits.") },
    { table: { cols: [2.4, 7.6], rows: [
      [{ t: L("সমস্যা", "Problem"), bold: true, fill: C.soft }, L("ঢাকায় ৫০০+ জিম চলে খাতা আর WhatsApp-এ; নতুন মেম্বারের ৪০–৫০% প্রথম ১–২ মাসে চলে যান; বিদেশি app বাংলাদেশে টাকা নিতে পারে না; স্থানীয় software দাম লুকায় বা একবারে ৳১৫ হাজার–৩ লাখ।", "500+ Dhaka gyms run on paper and WhatsApp; 40–50% of new members leave in 1–2 months; foreign apps cannot take Bangladeshi payments; local tools hide prices or cost ৳15k–311k up front.")],
      [{ t: L("সমাধান", "Solution"), bold: true, fill: C.soft }, L("খোলা মাসিক দামে (৳১,৯৯০ থেকে) নিজে চালু করা যায় এমন বাংলা app: নগদ/bKash/Nagad/কিস্তি, চুরি-রোধী হিসাব, চেক-ইন, বুকিং, SMS, মেম্বার ধরে রাখা।", "A self-serve Bangla app at a public monthly price (from ৳1,990): cash/bKash/Nagad/instalments, theft-proof records, check-in, booking, SMS, retention.")],
      [{ t: L("কেন আমরা", "Why us"), bold: true, fill: C.soft }, L("৭টা অনন্য দিক (§{vision}): আজই চালু, চুরি-রোধী টাকা, যে কেউ চালাতে পারে, বাংলাদেশের নিয়মে, মেম্বার ধরে রাখে, তথ্য আইন মানে, সাধারণ থেকে অভিজ্ঞ সবার জন্য।", "Seven differentiators (§{vision}): live today, theft-proof money, usable by anyone, built for Bangladesh, keeps members, data-law ready, beginner to expert.")],
      [{ t: L("পরিধি", "Scope"), bold: true, fill: C.soft }, L(`${bn(REQ.length)}টা requirement · ${bn(PLAN.epics.length)}টা epic · ${bn(PLAN.stories.length)}টা user story · ${bn(PLAN.tasks.length)}টা task · ${bn(PLAN.kpis.length)}টা KPI`, `${REQ.length} requirements · ${PLAN.epics.length} epics · ${PLAN.stories.length} user stories · ${PLAN.tasks.length} tasks · ${PLAN.kpis.length} KPIs`)],
      [{ t: L("এখন কোথায়", "Where we are"), bold: true, fill: C.soft }, L("স্টুডিও সেটআপ, স্টাফ, ক্লাসের ধরন আর রুটিন বানানো হয়েছে (React + Blocks)। বাকি সব এই PRD অনুযায়ী।", "Studio setup, staff, class types and schedule are built (React + Blocks). Everything else follows this PRD.")]
    ] } },
    { h2: L("৩টা মাইলস্টোন", "Three milestones") },
    { table: { cols: [1, 2.2, 4.4, 2.4], head: ["", L("নাম", "Name"), L("লক্ষ্য", "Goal"), L("পরিধি ও সময়", "Scope & time")], rows: PLAN.milestones.map((M) => [MS[M.id], { t: T(M.name), bold: true }, T(M.goal), L(`${bn(byMs(M.id).length)} requirement · ${bn(PLAN.stories.filter((s) => s.ms === M.id).length)} story · ${T(M.weeks)}`, `${byMs(M.id).length} reqs · ${PLAN.stories.filter((s) => s.ms === M.id).length} stories · ${T(M.weeks)}`)]) } },
    { note: L(`**MVP = M1 + M2।** M1 শেষেই প্রথম বিক্রি শুরু (জিম)। Backlog-এ ${bn(byMs("BL").length)}টা জিনিস আছে, ১০টা স্টুডিও চালুর পরে দেখা হবে।`, `**MVP = M1 + M2.** Selling starts after M1 (gyms). ${byMs("BL").length} items wait in the backlog until 10 studios are live.`) },
    { h2: L("আপনার কাছ থেকে যা লাগবে", "Decisions needed from you") },
    { ol: [L("৫ জন জিম মালিকের সাথে কথা (§{disc}) — দাম আর সবচেয়ে বড় কষ্ট যাচাই", "Talk to 5 gym owners (§{disc}) — validate price and top pains"), L("SMS কোম্পানি আর masking নাম বাছাই (OI-01, OI-13)", "Choose SMS provider and sender name (OI-01, OI-13)"), L("VAT ৫% না ১৫% — কর পরামর্শক (OI-10)", "VAT 5% or 15% — tax adviser (OI-10)"), L("ডেটা কোথায় রাখা হবে, তথ্য আইন (OI-11)", "Where data is hosted under the data law (OI-11)"), L("এই PRD অনুমোদন", "Approve this PRD")] },

    // 2 intro
    { h1: L("ভূমিকা", "Introduction"), key: "intro" },
    { h2: L("উদ্দেশ্য", "Purpose") },
    { p: L("এই document-এ আছে PulseStudio **কী** করবে, **কার** জন্য, **কোন ক্রমে** বানানো হবে, আর **কখন কাজটা শেষ ধরা হবে**। কীভাবে বানানো হবে (database, endpoint) সেটা PS-TDD-001-এ।", "This document states **what** PulseStudio does, **for whom**, **in what order** it is built and **when each part counts as done**. How it is built (database, endpoints) is in PS-TDD-001.") },
    { h2: L("পরিধি", "Scope") },
    ...sec(1).filter((b) => b.ul).slice(0, 1),
    { h2: L("কীভাবে পড়বেন: ID-র মানে", "How to read: ID scheme") },
    { table: { cols: [1.6, 3.2, 5.2], head: ["ID", L("মানে", "Meaning"), L("উদাহরণ", "Example")], rows: [
      ["FR-xxx-nn", L("Functional requirement — কী করতে হবে", "Functional requirement — what the product must do"), "FR-PAY-01"],
      ["US-nnn", L("User story — কার জন্য, কেন; প্রথম সংখ্যা মাইলস্টোন", "User story — for whom and why; first digit = milestone"), "US-106"],
      ["EP-nn", L("Epic — কাজের বড় ভাগ", "Epic — a large feature area"), "EP-06"],
      ["M1 / M2 / M3", L("মাইলস্টোন", "Milestone"), "M1"],
      ["T-nnn", L("Task — developer-এর কাজ", "Task — engineering work item"), "T-110"],
      ["BR / NFR", L("Business rule / Non-functional requirement", "Business rule / non-functional requirement"), "BR-21, NFR-14"],
      ["K-nn", L("KPI — সফলতার মাপ", "KPI — success metric"), "K-05"],
      ["MSG / RPT / EC", L("বার্তা (SMS) / রিপোর্ট / বিশেষ পরিস্থিতি", "Message / report / edge case"), "MSG-04, RPT-03, EC-01"],
      ["S1–S4", L("ভুলের মাত্রা (S1 সবচেয়ে গুরুতর)", "Defect severity (S1 most severe)"), "S1"],
      ["OI / F / H / GAP", L("বাকি সিদ্ধান্ত / রিভিউ finding / যাচাইয়ের অনুমান / পুরোনো অসুবিধা", "Open issue / review finding / hypothesis / v3.1 gap"), "OI-10, F-03, H-02"]
    ] } },
    { p: L("ID কখনো বদলায় না, আবার ব্যবহারও হয় না। কোনো requirement বাদ গেলে “বাতিল” লেখা থাকে।", "IDs never change and are never reused; withdrawn items are marked withdrawn."), italics: true, color: C.muted, size: 18 },
    { h2: L("অন্যান্য document", "References") },
    ...sec(1).filter((b) => b.link),
    { p: L("Technical Design ও API: PS-TDD-001 v2.0 (এই প্যাকেজের অংশ)।", "Technical Design & API: PS-TDD-001 v2.0 (part of this package).") },

    // 3 market
    { h1: L("বাজার ও সমস্যা: বাংলাদেশ", "Market and Problem: Bangladesh"), key: "market" },
    { p: L("নভেম্বর ২০২৬-এ প্রকাশ্য সূত্র থেকে গবেষণা। প্রতিযোগীর ফিচার তাদের নিজেদের দাবি; স্বাধীন রিভিউ পাওয়া যায়নি। অনিশ্চিত সংখ্যা চিহ্নিত করা আছে। সূত্রের তালিকা পরিশিষ্ট C-তে।", "Research from public sources, November 2026. Competitor features are their own claims; no independent reviews exist. Uncertain figures are marked. Sources in Appendix C."), italics: true, color: C.muted, size: 18 },
    { h2: L("মূল তথ্য", "Key facts") },
    { table: { cols: [2.6, 5, 2.4], head: [L("বিষয়", "Topic"), L("তথ্য", "Finding"), L("সূত্র", "Source")], rows: MKT.facts.map(([a, b, c]) => [{ t: T(a), bold: true }, T(b), c]) } },
    { h2: L("স্থানীয় প্রতিযোগী", "Local competitors") },
    { table: { cols: [2.4, 2.4, 2.8, 2.4], head: [L("পণ্য", "Product"), L("দাম", "Price"), L("যা দাবি করে", "Claims"), L("দুর্বলতা", "Weakness")], rows: MKT.local.map(([a, b, c, d]) => [{ t: T(a), bold: true }, T(b), T(c), T(d)]) } },
    { h2: L("বিদেশি প্রতিযোগী", "International competitors") },
    { table: { cols: [2.4, 2.4, 5.2], head: [L("পণ্য", "Product"), L("দাম", "Price"), L("বাংলাদেশে সমস্যা", "Problem in Bangladesh")], rows: MKT.intl.map(([a, b, c]) => [{ t: a, bold: true }, T(b), T(c)]) } },
    { h2: L("বাজারের ফাঁক", "Market gaps") },
    { ol: MKT.gaps.map(T) },
    { h2: L("টার্গেট গ্রাহক", "Target customer") },
    ...sec(2).filter((b, i, a) => a[i - 1] && a[i - 1].h2 && /2\.3/.test(a[i - 1].h2)),

    // 4 vision
    { h1: L("ভিশন: কেন PulseStudio আলাদা", "Vision: Why PulseStudio Is Different"), key: "vision" },
    { h2: L("এক বাক্যে অবস্থান", "Positioning statement") },
    { note: L("বাংলাদেশের যে জিম আর স্টুডিও মালিকরা খাতা আর WhatsApp-এ হিসাব রাখেন, তাঁদের জন্য **PulseStudio** একটা বাংলা web app। এটা আজই চালু হয়, টাকার হিসাব চুরি-রোধী রাখে আর মেম্বার ধরে রাখে। বিদেশি app-এর মতো USD কার্ড লাগে না, আর স্থানীয় software-এর মতো বিক্রয়কর্মী বা লুকানো দাম নেই।", "For gym and studio owners in Bangladesh who run on paper and WhatsApp, **PulseStudio** is a Bangla web app that goes live today, keeps money records theft-proof and keeps members coming — without the USD cards of foreign apps or the salespeople and hidden prices of local software."), fill: C.brandSoft },
    { h2: L("৭টা অনন্য দিক", "Seven differentiators") },
    { table: { cols: [2.6, 4.8, 2.6], head: [L("দিক", "Differentiator"), L("মানে", "What it means"), L("কোথায়", "Where")], rows: MKT.unique.map(([a, b, c]) => [{ t: T(a), bold: true }, T(b), c]) } },
    { h2: L("তুলনা", "Comparison") },
    { table: { cols: [3.6, 1.6, 1.6, 1.6, 1.6], head: [L("ফিচার", "Feature"), "PulseStudio", L("সাধারণ স্থানীয়", "Typical local"), L("সেরা স্থানীয়*", "Best local*"), "Mindbody / Glofox"],
      rows: MKT.compare.map(([f, ...v]) => [T(f), ...v.map((x) => YN[x])]) } },
    { p: L("* Gym Assistant / Fitssort, তাদের ওয়েবসাইটের দাবি অনুযায়ী। ? = প্রকাশ্য তথ্য নেই। PulseStudio-র ✓ মানে এই PRD-তে আছে; বেশিরভাগ এখনো বানানো বাকি।", "* Gym Assistant / Fitssort, per their websites. ? = no public information. PulseStudio ✓ means it is in this PRD; most is not built yet."), italics: true, color: C.muted, size: 18 },

    // 5 goals & KPIs
    { h1: L("লক্ষ্য, যা লক্ষ্য না, আর সফলতার মাপ", "Goals, Non-goals and Success Metrics"), key: "goals" },
    ...unnum(sec(3).slice(0, 4)),
    { h2: L("KPI ও কীভাবে মাপা হবে", "KPIs and how they are measured") },
    { table: { cols: [0.9, 1.9, 3, 2, 1.1, 0.9, 1.2], head: ["ID", "KPI", L("সূত্র", "Formula"), L("ডেটার উৎস (event)", "Source (event)"), L("লক্ষ্য", "Target"), "", L("কখন", "Cadence")],
      rows: PLAN.kpis.map(([id, n, f, src, tgt, ms, cad]) => [{ t: id, bold: true }, T(n), T(f), { t: T(src) }, { t: T(tgt), bold: true }, ms, T(cad)]) } },
    { h2: L("Analytics event", "Analytics events") },
    { p: L("প্রতিটা KPI নিচের event থেকে হিসাব হয়। event-এ শুধু ID আর সংখ্যা যায় — নাম, ফোন বা ছবি কখনো না।", "Every KPI is computed from these events. Events carry only IDs and numbers — never names, phones or photos.") },
    { table: { cols: [2.6, 3.4, 4], head: ["Event", L("কখন", "When"), L("সাথে যা যায়", "Properties")], rows: PLAN.events.map(([e, w, p]) => [{ t: e, bold: true }, T(w), p]) } },

    // 6 users
    { h1: L("ব্যবহারকারী: সাধারণ থেকে অভিজ্ঞ", "Users: From Beginner to Expert"), key: "users" },
    { h2: "Persona" },
    { p: L("●○○○○ মানে প্রযুক্তিতে কতটা অভ্যস্ত (১ = শুধু ফোনে কথা আর bKash, ৫ = IT পেশাজীবী)। app-কে ১ নম্বরের জন্য সহজ, আর ৫ নম্বরের জন্য দ্রুত হতে হবে।", "●○○○○ shows digital comfort (1 = calls and bKash only, 5 = IT professional). The app must be easy for 1 and fast for 5.") },
    { table: { cols: [2.4, 1.2, 3.2, 3.2], head: ["Persona", L("দক্ষতা", "Level"), L("কে, কী অবস্থা", "Who and context"), L("কী দরকার → requirement", "Needs → requirements")],
      rows: PLAN.personas.map((p) => [{ t: T(p.name), bold: true, fill: C[p.color + "Soft"] || C.brandSoft, color: C[p.color] || C.brand }, "●".repeat(p.level) + "○".repeat(5 - p.level), T(p.about), { t: [T(p.needs), p.fr] }]) } },
    { h2: L("দুই ধরনের ব্যবসা", "Two business types") },
    ...sec(4),
    { h2: L("ভূমিকা (Role)", "Roles") },
    ...sec(5),

    // 7 architecture
    { h1: L("প্রোডাক্টের গঠন: কোনটা কোনটার সাথে জোড়া", "Product Architecture: What Connects to What"), key: "arch" },
    { p: L("পুরো প্রোডাক্ট ১৬টা epic-এ ভাগ করা। একটা epic অন্য epic-এর উপর নির্ভর করলে আগেরটা আগে বানাতে হয়। প্রতিটা requirement ঠিক একটা epic-এ।", "The product is split into 16 epics. If an epic depends on another, the other must be built first. Every requirement belongs to exactly one epic.") },
    { h2: "Epic" },
    { table: { cols: [1, 2.4, 3.4, 1.4, 1.4, 0.6, 0.6, 0.6, 0.6], head: ["ID", "Epic", L("কী আছে", "Contains"), L("নির্ভর করে", "Depends on"), L("যারা নির্ভর করে", "Used by"), "M1", "M2", "M3", "BL"],
      rows: PLAN.epics.map((e) => [{ t: e.id, bold: true }, { t: T(e.name), bold: true }, T(e.what), e.deps.join(", ") || "—", usedBy(e.id), ...["M1", "M2", "M3", "BL"].map((m) => ({ t: String(cnt(e.id, m)), align: "center" }))]) } },
    { h2: L("বানানোর ক্রম", "Build order") },
    { p: L("একই স্তরের epic একসাথে বানানো যায়; উপরের স্তর শেষ না হলে নিচেরটা শুরু হয় না।", "Epics on the same level can be built in parallel; a level starts only after the level above."), italics: true, color: C.muted, size: 18 },
    { table: { cols: [1.4, 8.6], head: [L("স্তর", "Level"), "Epic"], rows: Array.from({ length: maxLv }, (_, i) => [{ t: L(`স্তর ${bn(i + 1)}`, `Level ${i + 1}`), bold: true }, PLAN.epics.filter((e) => level[e.id] === i + 1).map((e) => `${e.id} ${T(e.name)}`).join(" · ")]) } },
    { h2: L("মূল চক্র: ফিচারগুলো কীভাবে একসাথে কাজ করে", "Core loops: how features work together") },
    { ol: [
      L("**জিমের টাকার চক্র:** মেম্বার (EP-04) → পাস (EP-05) → টাকা নেওয়া (EP-06) → চেক-ইন (EP-07) → মেয়াদের SMS (EP-10) → নবায়ন (EP-11 → আবার EP-06)।", "**Gym money loop:** member (EP-04) → pass (EP-05) → payment (EP-06) → check-in (EP-07) → expiry SMS (EP-10) → renewal (EP-11 → EP-06)."),
      L("**ক্লাসের চক্র:** রুটিন (EP-08) → বুকিং/ওয়েটলিস্ট (EP-09) → ক্লাসে চেক-ইন বা “আসেনি” (EP-07) → ক্রেডিট কাটা (EP-05) → ৫ ভিজিটের পথ (EP-11)।", "**Class loop:** schedule (EP-08) → booking/waitlist (EP-09) → check-in or no-show (EP-07) → credit used (EP-05) → Road to 5 (EP-11)."),
      L("**ভরসার চক্র:** প্রতিটা টাকার কাজ → audit log (EP-06) → দিনের ক্যাশ মেলানো → গরমিল বা বাতিলে মালিককে SMS (EP-10) → রিপোর্ট (EP-13)।", "**Trust loop:** every money action → audit log (EP-06) → cash close → SMS to owner on mismatch or void (EP-10) → reports (EP-13)."),
      L("**ক্লায়েন্টের চক্র:** SMS লিংক (EP-12) → মেয়াদ/বকেয়া দেখা → অনলাইনে টাকা (EP-06) → পাস চালু → বুক (EP-09)।", "**Client loop:** SMS link (EP-12) → see expiry/dues → pay online (EP-06) → pass active → book (EP-09).")] },
    { h2: L("একটা বোতাম চাপলে কী হয়", "What happens when a button is pressed") },
    { p: L("পর্দা (React) → @seliseblocks/client SDK → লগইন যাচাই (Blocks IAM) → Logic function (নিয়ম যাচাই, টাকা, clash) → Data Gateway (টেবিল, প্রতিটা স্টুডিও আলাদা) → দরকার হলে Workflow (পরে চলা কাজ) আর Proxy (SMS, bKash)। বিস্তারিত PS-TDD-001 §2-এ।", "Screen (React) → @seliseblocks/client SDK → login check (Blocks IAM) → Logic function (rules, money, clashes) → Data Gateway (tables, isolated per studio) → Workflows (deferred jobs) and Proxies (SMS, bKash) when needed. Details in PS-TDD-001 §2.") },

    { h2: L("বাইরের সার্ভিস ও সংযোগ (কোনটা বন্ধ হলে কী হবে)", "External integrations (and what happens when one fails)") },
    { p: L("app যেসব সার্ভিসের উপর নির্ভর করে, আর সেগুলোর কোনোটা বন্ধ থাকলে ব্যবহারকারী কী দেখবেন। নিয়ম: বাইরের কিছু বন্ধ হলেও টাকা হারাবে না, দুইবার কাটবে না।", "Services the app depends on, and what users see when one is down. Rule: an outage never loses money or charges twice."), italics: true, color: C.muted, size: 18 },
    { table: { cols: [1.9, 2.1, 1.8, 0.9, 3.3], head: [L("সার্ভিস", "System"), L("কী কাজে", "Used for"), L("কীভাবে যুক্ত", "Connected via"), "", L("বন্ধ হলে", "If it fails")],
      rows: OPS.integrations.map(([a, b, c, m, f]) => [{ t: T(a), bold: true }, T(b), T(c), msPill(m), T(f)]) } },
    { h2: L("মূল ডেটা (সাধারণ ছবি)", "Key data (conceptual model)") },
    { p: L("app কোন কোন জিনিস মনে রাখে আর কোনটা কোনটার সাথে যুক্ত। প্রতিটা record-এ studioId থাকে (NFR-04)। field-এর পুরো তালিকা PS-TDD-001-এ।", "What the app stores and how it links. Every record carries studioId (NFR-04). Full field lists are in PS-TDD-001."), italics: true, color: C.muted, size: 18 },
    { table: { cols: [1.9, 3.7, 2.1, 1.2, 1.1], head: [L("জিনিস", "Entity"), L("কী রাখে", "Holds"), L("যার সাথে যুক্ত", "Linked to"), L("ব্যক্তিগত তথ্য", "Personal data"), ""],
      rows: OPS.entities.map(([a, b, c, d, m]) => [{ t: T(a), bold: true }, T(b), T(c), T(d), msPill(m)]) } },

    // 8 permission
    { h1: "Permission Matrix", key: "perm" },
    ...sec(6),

    // 9 milestones overview
    { h1: L("মাইলস্টোন: সারসংক্ষেপ", "Milestones: Overview"), key: "msov" },
    { table: { cols: [1, 2.2, 1.2, 1.2, 1.2, 3.2], head: ["", L("নাম", "Name"), "Req.", "Stories", L("দিন", "Days"), L("সময়", "Duration")], rows: PLAN.milestones.map((M) => [MS[M.id], { t: T(M.name), bold: true }, bn(byMs(M.id).length), bn(PLAN.stories.filter((s) => s.ms === M.id).length), bn(daysOf(M.id)), T(M.weeks)]) } },
    { h2: L("কেন এই ক্রম", "Why this order") },
    { ul: [
      L("**M1 আগে জিম, কারণ** বাংলাদেশে জিম বেশি আর তাদের সবচেয়ে বড় কষ্ট টাকা ও বকেয়া। এখানে বুকিং লাগে না, তাই কম কাজে বিক্রি শুরু হয়।", "**M1 targets gyms first** because they are the majority and their biggest pain is money and dues; no booking is needed, so selling starts with less work."),
      L("**M2 ক্লাস স্টুডিও আর ক্লায়েন্টের নিজের কাজ,** কারণ এগুলো M1-এর মেম্বার, পাস আর টাকার উপর দাঁড়ায় (§{arch})। রুটিন আগে থেকেই আংশিক বানানো।", "**M2 adds class studios and client self-service,** which stand on M1's members, passes and payments (§{arch}). Scheduling is already partly built."),
      L("**M3 ভরসা আর বৃদ্ধি:** অফলাইন, PIN, রমজান, লাভের হিসাব — pilot থেকে শেখার পরে করলে ভুল কম হয়।", "**M3 adds trust and growth:** offline, PIN, Ramadan, profit — safer to build after learning from pilots."),
      L("প্রতিটা মাইলস্টোন শেষে একটা আসল স্টুডিওতে pilot; pilot পাস না করলে পরেরটা শুরু হয় না।", "Each milestone ends with a real pilot; the next milestone does not start until it passes.")] },
    { note: L("**সীমা রক্ষা:** মাইলস্টোনের মাঝে নতুন কিছু ঢোকাতে হলে সমান আকারের কিছু বের করতে হবে, আর Product Owner-এর অনুমোদন লাগবে।", "**Scope guard:** adding anything mid-milestone requires removing something of equal size and Product Owner approval."), fill: C.viewSoft },

    // 10–12 milestone detail
    ...milestoneBlocks("M1"),
    ...milestoneBlocks("M2"),
    ...milestoneBlocks("M3"),

    // 13 backlog
    { h1: "Backlog", key: "backlog" },
    { p: L("এগুলো এখন কোনো মাইলস্টোনে নেই। ১০টা স্টুডিও চালু হওয়ার পরে প্রমাণ দেখে বাছাই হবে। নেওয়ার আগে Definition of Ready (§{wow}) মানতে হবে, যেমন একসাথে কয়েকটা ফিচার থাকলে ভাগ করা।", "Not in any milestone. Chosen after 10 studios are live, based on evidence. Each must meet the Definition of Ready (§{wow}) first, e.g. bundled items must be split.") },
    { table: { cols: [1.6, 5.6, 1.4, 1.4], head: ["ID", L("Requirement", "Requirement"), "Epic", "Role"], rows: byMs("BL").map((r) => [{ t: r.id, bold: true }, T([r.bn, r.en]), r.ep, T(r.role)]) } },

    // 14 BR
    { h1: "Business Rules", key: "br" },
    merged(/^BR-/, [
      [{ t: "BR-26", bold: true }, L("প্রচার বা মনে করানোর SMS", "Promotional or reminder SMS"), L("শুধু সকাল ৯টা থেকে রাত ৯টা; জাতীয় Do-Not-Call তালিকার নম্বরে না (BTRC)। OTP আর রসিদ যেকোনো সময়।", "Only 09:00–21:00 and never to national Do-Not-Call numbers (BTRC). OTP and receipts any time.")],
      [{ t: "BR-27", bold: true }, L("Fingerprint মেশিন থেকে হাজিরা", "Attendance from fingerprint devices"), L("শুধু মেশিনের ID আর সময় রাখা হয়; আঙুলের ছাপ কখনো না (তথ্য আইনে biometric সংবেদনশীল)।", "Only device ID and time are stored, never fingerprints (biometrics are sensitive under the data law).")]
    ]),

    // 15 NFR
    { h1: "Non-functional Requirements", key: "nfr" },
    merged(/^NFR-/, [
      [{ t: "NFR-19", bold: true }, L("OTP নিরাপত্তা", "OTP security"), L("ভুল OTP ৫ বার → ১৫ মিনিট আটকানো; এক নম্বরে ঘণ্টায় সর্বোচ্চ ৫টা OTP।", "5 wrong OTPs → 15-minute lock; max 5 OTPs per number per hour.")],
      [{ t: "NFR-20", bold: true }, L("শেয়ার করা কম্পিউটার", "Shared devices"), L("কাউন্টারে ১২ ঘণ্টা পরে আবার লগইন; M3-এ ৫ মিনিট পরে PIN পাতা।", "Counter sessions re-authenticate after 12 hours; PIN screen after 5 idle minutes in M3.")],
      [{ t: "NFR-21", bold: true }, L("সময়", "Time"), L("সব তারিখ আর সময় server-এ স্টুডিওর সময় অঞ্চলে (ডিফল্ট Asia/Dhaka) হিসাব হয়, ব্রাউজারের না।", "All dates and times are computed server-side in the studio time zone (default Asia/Dhaka), never the browser’s.")],
      [{ t: "NFR-22", bold: true }, L("SMS-এর ভাষা", "SMS language"), L("প্রতিটা SMS টেমপ্লেট বাংলা ও ইংরেজি; বাংলা ৭০ অক্ষরের এক ভাগে রাখার চেষ্টা।", "Every SMS template in Bangla and English; Bangla kept within one 70-character segment where possible.")]
    ]),

    // 16 UX
    { h1: L("সহজ ব্যবহার: সাধারণ মানুষ থেকে অভিজ্ঞ", "Usability: From Ordinary Users to Experts"), key: "ux" },
    ...unnum(sec(15).slice(0, 3)),
    { h2: L("সহজ আর বিস্তারিত দেখা", "Simple and detailed views") },
    { table: { cols: [2.4, 3.8, 3.8], head: [L("বিষয়", "Aspect"), L("সহজ (নতুনদের জন্য, ডিফল্ট)", "Simple (default for newcomers)"), L("বিস্তারিত (অভিজ্ঞদের জন্য)", "Detailed (for power users)")], rows: [
      [L("ঘর", "Fields"), L("প্রতি পাতায় সর্বোচ্চ ৫টা", "At most 5 per screen"), L("সব ঘর, কলাম বাছাই", "All fields, choose columns")],
      [L("খোঁজা", "Search"), L("শেষ ৪ সংখ্যা বা নাম", "Last 4 digits or name"), L("ফিল্টার, সেভ করা ফিল্টার", "Filters, saved filters")],
      [L("কাজ", "Actions"), L("একজন করে, বড় বোতাম", "One at a time, big buttons"), L("একসাথে অনেকের কাজ, keyboard shortcut", "Bulk actions, keyboard shortcuts")],
      [L("রিপোর্ট", "Reports"), L("আজকের ৩টা সংখ্যা", "Today's 3 numbers"), L("তারিখের সীমা, স্টাফ অনুযায়ী, export", "Date ranges, by staff, export")],
      [L("বদলানো", "Switch"), L("এক ক্লিকে; প্রত্যেকের পছন্দ মনে থাকে (FR-EASY-11)", "One click; remembered per person (FR-EASY-11)"), "—"]
    ] } },
    ...unnum(sec(15).slice(3, 11)),

    // 17 walkthroughs
    { h1: L("User হয়ে চালিয়ে দেখা", "Walkthroughs as a User"), key: "walk" },
    { p: L("আমি নিজে প্রতিটা persona হয়ে app-এর কাজগুলো ধাপে ধাপে চালিয়ে দেখেছি (কাগজে, PRD অনুযায়ী)। যেখানে আটকেছি সেটা “ফাঁক” — আর সেটা ঠিক করতে নতুন requirement যোগ হয়েছে।", "Each persona's work was walked through step by step against this PRD. Where it got stuck is a “gap”, fixed by a new requirement.") },
    ...PLAN.walkthroughs.flatMap((w) => [
      { h2: T(w.title) },
      { table: { cols: [0.6, 6.4, 3], head: ["#", L("কী হলো", "What happened"), L("ফল", "Result")], rows: w.steps.map((s, i) => { const res = T(s[2]); const ok = /^OK/.test(res); return [bn(i + 1), L(s[0], s[1]), { t: res, fill: ok ? C.yesSoft : C.viewSoft, color: ok ? C.yes : C.view, bold: true }]; }) } }
    ]),

    // 18 catalogues: messages, reports, screens
    { h1: L("বার্তা, রিপোর্ট ও পর্দার তালিকা", "Messages, Reports and Screens"), key: "catalog" },
    { p: L("app থেকে কী কী বের হয় (SMS), মালিক কী কী দেখেন (রিপোর্ট), আর মোট কয়টা পর্দা — সব এক জায়গায়, মাইলস্টোন আর requirement-সহ। নকশা (UI design) এই তালিকা ধরে হবে।", "Everything the app sends (SMS), shows (reports) and contains (screens), with milestone and requirement. UI design follows these lists.") },
    { h2: L("বার্তা (SMS) — কখন, কাকে, কী লেখা", "Message catalogue — when, to whom, what it says") },
    { table: { cols: [1.1, 1.8, 1.1, 3.0, 1.75, 0.7, 1.55], head: ["ID", L("কখন", "When"), L("কাকে", "To"), L("নমুনা লেখা", "Sample text"), L("ধরন", "Kind"), "", "Req."],
      rows: OPS.messages.map(([id, w, to, smp, k, m, fr]) => [{ t: id, bold: true }, T(w), T(to), { t: "“" + T(smp) + "”", italics: true }, KIND[k], msPill(m), fr]) } },
    { ul: OPS.messageRules.map(T) },
    { h2: L("রিপোর্ট ও তালিকা", "Reports and lists") },
    { table: { cols: [1.1, 2.2, 1.7, 3.6, 0.8, 1.6], head: ["ID", L("রিপোর্ট", "Report"), L("কে দেখেন", "Who"), L("কী দেখায়", "Shows"), "", "Req."],
      rows: OPS.reports.map(([id, n, w, s, m, fr]) => [{ t: id, bold: true }, { t: T(n), bold: true }, T(w), T(s), msPill(m), fr]) } },
    { p: L("প্রতিটা রিপোর্ট শুধু নিজের স্টুডিওর ডেটা দেখায়; টাকার রিপোর্ট Instructor দেখেন না (Permission Matrix)।", "Every report shows only the user's own studio; instructors never see money reports (Permission Matrix)."), italics: true, color: C.muted, size: 18 },
    { h2: L("পর্দার তালিকা", "Screen inventory") },
    { table: { cols: [0.9, 4.6, 1.8, 2.7], head: ["", L("পর্দা", "Screen"), L("কে ব্যবহার করেন", "Used by"), "Req."],
      rows: OPS.screens.map(([m, n, w, fr]) => [msPill(m), T(n), T(w), fr]) } },
    { p: L(`মোট ${bn(OPS.screens.length)}টা পর্দার দল। প্রতিটা পর্দা ৩৬০px ফোন থেকে ল্যাপটপে চলবে (NFR-09) আর সহজ ব্যবহারের নিয়ম মানবে (§{ux})।`, `${OPS.screens.length} screen groups in total. Every screen works from a 360 px phone to a laptop (NFR-09) and follows the usability rules (§{ux}).`), italics: true, color: C.muted, size: 18 },

    // 19 edge cases, errors, formats
    { h1: L("বিশেষ পরিস্থিতি, ভুলের বার্তা ও ফরম্যাট", "Edge Cases, Error Messages and Formats"), key: "edge" },
    { p: L("আসল জিমে যা ঘটে কিন্তু সাধারণত লেখা থাকে না: নেট চলে যাওয়া, দুইবার চাপা, ভুল টাকা, একই ফোন। প্রতিটার জন্য app কী করবে তা এখানে ঠিক করা; টেস্টও এগুলো ধরে হবে (§{qa})।", "What happens in real gyms but is rarely written down: lost network, double taps, wrong amounts, shared phones. Each case's behaviour is fixed here and tested (§{qa}).") },
    { h2: L("বিশেষ পরিস্থিতি", "Edge cases") },
    { table: { cols: [1, 3, 4.4, 1.6], head: ["ID", L("যখন", "Situation"), L("app যা করবে", "What the app does"), L("নিয়ম", "Rule")],
      rows: OPS.edges.map(([id, s, d, r]) => [{ t: id, bold: true }, T(s), T(d), r]) } },
    { h2: L("ভুলের বার্তা কেমন হবে", "How error messages read") },
    { p: L("নিয়ম: কী হয়েছে + এখন কী করবেন, সাধারণ বাংলায়। কোড, “Error”, “Failed” কখনো দেখাবে না। টাকা বা নাম থাকলে সেটা বলবে।", "Rule: what happened + what to do now, in plain language. Never show codes, “Error” or “Failed”. Mention the amount or name when there is one.") },
    { table: { cols: [3, 7], head: [L("ভেতরের কারণ (developer দেখেন)", "Internal cause (developers see)"), L("ব্যবহারকারী যা দেখেন", "What the user sees")], rows: OPS.errorCopy.map(([c, m]) => [{ t: c, bold: true }, "“" + T(m) + "”"]) } },
    { h2: L("ফরম্যাট ও ভাষা", "Formats and localisation") },
    { table: { cols: [2, 8], head: [L("বিষয়", "Item"), L("নিয়ম", "Rule")], rows: OPS.formats.map(([a, b]) => [{ t: T(a), bold: true, fill: C.soft }, T(b)]) } },

    // 20 privacy
    { h1: L("গোপনীয়তা, নিরাপত্তা ও আইন", "Privacy, Security and Compliance"), key: "privacy" },
    { h2: L("আইনের অবস্থা", "Legal status") },
    { ul: [
      L("ব্যক্তিগত তথ্য সুরক্ষা আইন: অধ্যাদেশ নভেম্বর ২০২৫, সংসদে পাস ৯ এপ্রিল ২০২৬। কবে থেকে বাধ্যতামূলক তা নিশ্চিত না; এক আইন সংস্থার মতে ~মে ২০২৭।", "Personal Data Protection: ordinance Nov 2025, passed by Parliament 9 Apr 2026. Commencement unconfirmed; one law firm estimates ~May 2027."),
      L("biometric আর স্বাস্থ্যের তথ্য সংবেদনশীল: আলাদা, নির্দিষ্ট, তুলে নেওয়া যায় এমন সম্মতি লাগে। শিশুর তথ্যে অভিভাবকের সম্মতি।", "Biometric and health data are sensitive: specific, withdrawable consent required; guardian consent for children."),
      L("কিছু তথ্য বাংলাদেশের ভেতরে রাখতে হতে পারে; তথ্য ফাঁস হলে কর্তৃপক্ষকে জানাতে হবে। শাস্তি বড় (জেল/জরিমানা)।", "Some data may need to stay in Bangladesh; breaches must be reported. Penalties are severe."),
      L("আমরা আইনজীবী নই — চালুর আগে আইনি পরামর্শ বাধ্যতামূলক (OI-07, OI-11)।", "We are not lawyers — legal review is required before launch (OI-07, OI-11).")] },
    { h2: L("কোন তথ্য, কে দেখবে, কতদিন", "Data, access and retention") },
    { table: { cols: [2, 2, 3, 3], head: [L("তথ্য", "Data"), L("ধরন", "Class"), L("কে দেখবে", "Who sees it"), L("কতদিন", "Retention")], rows: MKT.privacy.map((r) => r.map((x, i) => (i === 0 ? { t: T(x), bold: true } : T(x)))) } },
    { h2: L("নিয়ম", "Rules") },
    { ul: [
      L("সম্মতি নির্দিষ্ট আর আলাদা: “ছবি রাখা” আর “SMS পাঠানো” আলাদা টিক; শর্তাবলীর এক লাইনে না।", "Consent is specific: separate ticks for photo and SMS, never one line in the terms."),
      L("সম্মতি তুলে নেওয়া এক ক্লিকে; মোছার অনুরোধ ৩০ দিনে (FR-SAFE-09)।", "Withdraw in one click; erasure within 30 days (FR-SAFE-09)."),
      L("টাকা আর audit-এর প্রতিটা কাজ server-এ; প্রতিটা স্টুডিওর ডেটা আলাদা (data access policy)।", "All money and audit actions run on the server; each studio's data is isolated (data access policies)."),
      L("তথ্য ফাঁস হলে ৭২ ঘণ্টার মধ্যে স্টুডিও আর কর্তৃপক্ষকে জানানো (প্রস্তাব)।", "Notify studios and the regulator within 72 hours of a breach (proposed)."),
      L("SMS: প্রচার শুধু ৯টা–৯টা, Do-Not-Call তালিকা মানা (BR-26)।", "SMS: promotions 09:00–21:00 only, respect Do-Not-Call (BR-26).")] },

    // 21 quality & testing
    { h1: L("মান ও টেস্টের পরিকল্পনা", "Quality and Test Strategy"), key: "qa" },
    { p: L("টাকা আর মানুষের তথ্য নিয়ে কাজ, তাই “চলে মনে হয়” যথেষ্ট না। প্রতিটা acceptance criterion-এর স্বয়ংক্রিয় টেস্ট থাকবে, আর প্রতিটা মাইলস্টোন আসল জিমে pilot দিয়ে শেষ হবে।", "The app handles money and personal data, so “seems to work” is not enough. Every acceptance criterion gets an automated test, and every milestone ends with a pilot in a real gym.") },
    { h2: L("টেস্টের স্তর", "Test levels") },
    { table: { cols: [1.5, 3.5, 1.9, 1.8, 1.3], head: [L("স্তর", "Level"), L("কী দেখা হয়", "What"), L("কীভাবে", "How"), L("কখন", "When"), L("কে", "Who")],
      rows: OPS.testLevels.map(([a, b, c, d, e]) => [{ t: T(a), bold: true }, T(b), T(c), T(d), T(e)]) } },
    { h2: L("কোন ডিভাইসে টেস্ট", "Device and browser matrix") },
    { table: { cols: [3.6, 2, 2.8, 1.6], head: [L("ডিভাইস", "Device"), L("ব্রাউজার", "Browser"), L("কারা ব্যবহার করেন", "Who uses it"), L("প্রয়োজন", "Priority")], rows: OPS.devices.map(([a, b, c, d]) => [T(a), T(b), T(c), { t: T(d), bold: true }]) } },
    { p: L("টেস্টে কখনো আসল মেম্বারের ডেটা ব্যবহার হবে না; ডেমো ডেটা (বানানো নাম আর নম্বর) দিয়ে।", "Tests never use real member data; only demo data with made-up names and numbers."), italics: true, color: C.muted, size: 18 },
    { h2: L("ভুলের মাত্রা", "Defect severity") },
    { table: { cols: [0.8, 4.8, 2.4, 2], head: [L("মাত্রা", "Level"), L("মানে", "Meaning"), L("কতক্ষণে ঠিক", "Fix within"), "Release"], rows: OPS.severity.map(([a, b, c, d]) => [{ t: a, bold: true, fill: a === "S1" ? C.noSoft : a === "S2" ? C.viewSoft : C.soft }, T(b), T(c), T(d)]) } },
    { h2: L("Release-এর আগে যা পাস করতেই হবে", "Release quality gate") },
    { ul: OPS.qualityGate.map((x) => "☐ " + T(x)) },

    // 22 release, rollout, operations
    { h1: L("Release, চালু করা ও চালিয়ে রাখা", "Release, Rollout and Operations"), key: "ops" },
    { p: L("বানানো শেষ মানে কাজ শেষ না। এই অধ্যায়ে: কোথায় চলে, কীভাবে নতুন সংস্করণ যায়, কোন ক্রমে স্টুডিও যোগ হয়, চালুর দিনে কী হয়, সমস্যা হলে কে দেখেন, আর ডেটা হারালে কীভাবে ফেরত আসে।", "Built is not done. This chapter covers where it runs, how versions ship, the order studios join, go-live day, who helps when something breaks, and how data comes back after a loss.") },
    { h2: L("Environment", "Environments") },
    { table: { cols: [1.8, 3.1, 2.7, 2.4], head: ["Environment", L("কী কাজে", "Purpose"), L("ডেটা", "Data"), L("অবস্থা", "Status")], rows: OPS.environments.map(([a, b, c, d]) => [{ t: a, bold: true }, T(b), T(c), T(d)]) } },
    { h2: L("Release-এর নিয়ম", "Release rules") },
    { ul: OPS.releaseRules.map(T) },
    { h2: L("কোন ক্রমে স্টুডিও যোগ হবে (rollout)", "Rollout plan") },
    { table: { cols: [2.4, 2.8, 1.4, 3.4], head: [L("ধাপ", "Phase"), L("কারা", "Who"), L("সময়", "Length"), L("পরের ধাপে যাব যদি", "Move on when")], rows: OPS.rollout.map(([a, b, c, d]) => [{ t: T(a), bold: true }, T(b), T(c), T(d)]) } },
    { h2: L("চালুর দিন ও ডেটা আনা", "Onboarding and data migration") },
    { ol: OPS.onboarding.map(T) },
    { h2: L("Support", "Support") },
    { table: { cols: [2.2, 7.8], rows: OPS.support.map(([a, b]) => [{ t: T(a), bold: true, fill: C.soft }, T(b)]) } },
    { h2: L("নজরদারি (monitoring)", "Monitoring and alerts") },
    { ul: OPS.monitoring.map(T) },
    { h2: L("Backup, ফেরত আনা ও বিপদ সামলানো", "Backup, recovery and incidents") },
    { table: { cols: [2.6, 7.4], rows: OPS.recovery.map(([a, b]) => [{ t: T(a), bold: true, fill: C.soft }, T(b)]) } },
    { h2: L("বাজারে যাওয়া (go-to-market)", "Go-to-market") },
    { ul: OPS.gtm.map(T) },
    { p: L("“প্রস্তাব” লেখা জিনিস pilot আর মালিকদের সাক্ষাৎকারের (§{disc}) পরে চূড়ান্ত হবে।", "Items marked “proposed” are finalised after pilots and owner interviews (§{disc})."), italics: true, color: C.muted, size: 18 },

    // 23 business model
    { h1: L("ব্যবসার মডেল, দাম ও খরচ", "Business Model, Pricing and Unit Economics"), key: "biz" },
    ...unnum(sec(2).filter((b, i, a) => b.ul && a[i - 1] && a[i - 1].h2 && /2\.6/.test(a[i - 1].h2))),
    { h2: L("প্রস্তাবিত দাম (খোলা, BDT)", "Proposed pricing (public, BDT)") },
    { table: { cols: [1.8, 1.6, 6.6], head: [L("প্ল্যান", "Plan"), L("মাসিক", "Monthly"), L("কী আছে", "Includes")], rows: MKT.plans.map(([a, b, c]) => [{ t: T(a), bold: true }, { t: T(b), bold: true }, T(c)]) } },
    { ul: MKT.planNotes.map(T) },
    { h2: L("প্রতি স্টুডিওর মাসিক খরচ (সাধারণ প্ল্যান)", "Monthly cost per studio (Standard)") },
    { table: { cols: [6, 1.8, 2.2], head: [L("খরচ", "Cost"), L("৳/মাস", "৳/month"), L("সূত্র", "Basis")], rows: [
      ...MKT.cost.map(([a, n, s]) => [T(a), { t: taka(n), align: "right" }, s === "a" ? { t: L("অনুমান", "Assumption"), color: C.view, bold: true } : s]),
      [{ t: L("মোট খরচ", "Total cost"), bold: true }, { t: taka(costTotal), bold: true, align: "right" }, ""],
      [{ t: L("আয় (সাধারণ প্ল্যান)", "Revenue (Standard)"), bold: true }, { t: taka(std), bold: true, align: "right" }, ""],
      [{ t: L("মোট লাভের হার", "Gross margin"), bold: true, fill: C.yesSoft }, { t: bn(margin) + "%", bold: true, align: "right", fill: C.yesSoft }, { t: L("অনুমান যাচাই বাকি", "Assumptions to verify"), fill: C.yesSoft }]
    ] } },
    { p: L("“অনুমান” লেখা সংখ্যাগুলো যাচাই করতে হবে: Blocks-এর আসল খরচ, support-এর সময়, VAT (৫% নাকি ১৫%)। SMS-এর দাম sms.bd-র ২০২৬ সালের তালিকা থেকে; বাংলা SMS দুই ভাগে গোনা ধরা হয়েছে।", "Figures marked “assumption” must be verified: real Blocks cost, support time, VAT (5% or 15%). SMS prices are from sms.bd 2026; Bangla SMS is counted as two segments."), italics: true, color: C.muted, size: 18 },

    // 20 ways of working
    { h1: L("কাজের নিয়ম: কী করব, কী করব না", "Ways of Working: Do and Don't"), key: "wow" },
    { table: { cols: [5, 5], head: [L("✓ করব", "✓ Do"), L("✗ করব না", "✗ Don't")], headFill: [C.yes, C.no], rows: PLAN.dos.map(([d, n]) => [{ t: T(d), fill: C.yesSoft }, { t: T(n), fill: C.noSoft }]) } },
    { h2: L("Definition of Ready (কাজ শুরুর আগে)", "Definition of Ready (before work starts)") },
    { ul: PLAN.dor.map((x) => "☐ " + T(x)) },
    { h2: L("Definition of Done (কাজ শেষ ধরার আগে)", "Definition of Done (before work counts as done)") },
    { ul: PLAN.dod.map((x) => "☐ " + T(x)) },
    { h2: L("কে কী করবেন (RACI)", "Who does what (RACI)") },
    { p: L("R = কাজটা করেন · A = শেষ সিদ্ধান্ত ও দায় (একজনই) · C = মতামত দেন · I = জানানো হয়", "R = does the work · A = accountable, final say (exactly one) · C = consulted · I = informed"), italics: true, color: C.muted, size: 18 },
    { table: { cols: [3.4, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1], head: [L("কাজ", "Activity"), ...OPS.raci.roles.map(T)],
      rows: OPS.raci.rows.map(([a, v]) => [T(a), ...v.map((x) => ({ t: x, align: "center", bold: x === "A", fill: x === "A" ? C.brandSoft : x === "R" ? C.yesSoft : undefined }))]) } },

    // 21 discovery
    { h1: L("যাচাইয়ের পরিকল্পনা (ধাপ ০)", "Discovery Plan (Phase 0)"), key: "disc" },
    { p: L("এই PRD-র সবচেয়ে বড় দুর্বলতা: আসল মালিকদের মতামত এখনো নেওয়া হয়নি (F-01)। M1 শুরুর আগে ১–২ সপ্তাহে ৫ জন জিম বা স্টুডিও মালিকের সাথে কথা বলে নিচের অনুমানগুলো যাচাই করতে হবে।", "This PRD's biggest weakness: no real owner input yet (F-01). Before M1, spend 1–2 weeks interviewing 5 gym or studio owners to test these hypotheses.") },
    { h2: L("অনুমান", "Hypotheses") },
    { table: { cols: [1, 5, 4], head: ["ID", L("অনুমান", "Hypothesis"), L("সত্য ধরব যদি", "Accept if")], rows: PLAN.hypotheses.map(([a, b, c]) => [{ t: a, bold: true }, T(b), T(c)]) } },
    { h2: L("সাক্ষাৎকারের প্রশ্ন", "Interview questions") },
    { ol: PLAN.interview.map(T) },
    { p: L("নিয়ম: প্রশ্ন করুন, app দেখাবেন না, প্রস্তাব দেবেন না — আগে শুনুন। শেষে শুধু জিজ্ঞেস করুন pilot-এ রাজি কিনা।", "Rule: ask, don't demo, don't pitch — listen first. Only at the end ask whether they would pilot."), italics: true, color: C.muted, size: 18 },
    { h2: L("প্রমাণের খাতা (পূরণ করতে হবে)", "Evidence log (to fill in)") },
    { table: { cols: [1.6, 2, 4.4, 2], head: [L("তারিখ", "Date"), L("কে (জিম, শাখা)", "Who (gym, size)"), L("যা বললেন", "What they said"), L("কোন অনুমান", "Hypothesis")], rows: Array.from({ length: 5 }, () => ["", "", "", ""]) } },

    // 22 risks
    { h1: L("ধারণা, সীমাবদ্ধতা, নির্ভরতা ও ঝুঁকি", "Assumptions, Constraints, Dependencies and Risks"), key: "risk" },
    ...unnum(sec(12)).map((b) => (b.table && /^(Risk|ঝুঁকি)$/.test(b.table.head[0]) ? { table: { ...b.table, rows: [...b.table.rows,
      [L("স্থানীয় প্রতিযোগী দাম কমায় বা নকল করে", "Local competitors cut prices or copy"), L("মাঝারি", "Medium"), L("খোলা দাম, আজই চালু, চুরি-রোধী হিসাব আর সহজ ব্যবহারে এগিয়ে থাকা; মেম্বার ধরে রাখার ফল দেখানো", "Lead on public price, same-day go-live, theft-proof money and usability; show retention results")],
      [L("তথ্য আইনের নিয়ম বা সময়সীমা বদলায়", "Data-law rules or deadlines change"), L("মাঝারি", "Medium"), L("সম্মতি আর মোছা শুরু থেকেই; আইনি পরামর্শ; ডেটা কোথায় থাকে জানা (OI-11)", "Consent and erasure from day one; legal advice; know data location (OI-11)")],
      [L("বাংলা SMS-এর খরচ দ্বিগুণ", "Bangla SMS costs double"), L("মাঝারি", "Medium"), L("ছোট টেমপ্লেট, SMS মিটার, পরে WhatsApp/push", "Short templates, SMS meter, later WhatsApp/push")]] } } : b)),

    // 23 open issues
    { h1: L("বাকি সিদ্ধান্ত", "Open Issues"), key: "oi" },
    merged(/^OI-/, [
      ["OI-10", L("আমাদের subscription-এ VAT ৫% (ITES) নাকি ১৫%? স্টার্টআপ ছাড় (SRO 147/2026) পাব?", "VAT on our subscription: 5% (ITES) or 15%? Startup exemption (SRO 147/2026)?"), L("কর পরামর্শক লাগবে", "Needs a tax adviser")],
      ["OI-11", L("Blocks-এ ডেটা কোন দেশে থাকে? তথ্য আইনে বাংলাদেশে রাখতে হলে কী করব?", "Where does Blocks host data? What if the law requires in-country storage?"), L("SELISE-এর কাছে জানতে হবে", "Ask SELISE")],
      ["OI-12", L("bKash merchant ফি আর subscription (নিজে কাটা) API কীভাবে পাব?", "bKash merchant fee and subscription API access?"), L("bKash-এর সাথে কথা; বিকল্প SSLCommerz ২.৫%", "Talk to bKash; fallback SSLCommerz 2.5%")],
      ["OI-13", L("SMS-এ স্টুডিওর নাম (masking) দেখাতে কী নিবন্ধন লাগে?", "What registration is needed for studio-name sender IDs?"), L("SMS কোম্পানির সাথে যাচাই", "Check with SMS provider")],
      ...OPS.openIssues.map(([id, q, a]) => [id, T(q), T(a)])
    ]),

    // 24 review log
    { h1: L("Tech Lead ও Architect রিভিউ লগ", "Tech-Lead and Architect Review Log"), key: "review" },
    { p: L("দুই রাউন্ডে রিভিউ: রাউন্ড ১ (F-01…F-18, ১৭-১১-২০২৬) v3.1-এর উপর tech lead হিসেবে; রাউন্ড ২ (F-19…F-28, ১৮-১১-২০২৬) v4.0-এর উপর senior architect হিসেবে, একটা পেশাদার PRD-র সব অংশের সাথে মিলিয়ে (পরিশিষ্ট E)। প্রতিটা finding-এর মাত্রা, কী করা হয়েছে আর অবস্থা নিচে।", "Two review rounds: round 1 (F-01…F-18, 17-11-2026) on v3.1 as tech lead; round 2 (F-19…F-28, 18-11-2026) on v4.0 as senior architect, checked against every part of a professional PRD (Appendix E). Severity, resolution and status below.") },
    { table: { cols: [0.9, 1.2, 3.6, 3.4, 0.9], head: ["ID", L("মাত্রা", "Severity"), L("যা পাওয়া গেছে", "Finding"), L("যা করা হয়েছে", "Resolution"), L("অবস্থা", "Status")],
      rows: REVIEW.map(([id, s, f, r, st]) => [{ t: id, bold: true }, SEV[s], T(f), T(r), st === "fixed" ? { t: L("ঠিক", "Fixed"), fill: C.yesSoft, color: C.yes, bold: true } : { t: L("খোলা", "Open"), fill: C.viewSoft, color: C.view, bold: true }]) } },
    { note: L(`**রিভিউয়ের ফল:** ${bn(REVIEW.filter((r) => r[4] === "fixed").length)}টা ঠিক করা হয়েছে, ${bn(REVIEW.filter((r) => r[4] !== "fixed").length)}টা খোলা। খোলা দুটো (F-01 আসল মালিকদের মতামত, F-18 বাইরের রিভিউ) document লিখে ঠিক হয় না — এগুলো মানুষের সাথে কথা বলে করতে হবে।`, `**Outcome:** ${REVIEW.filter((r) => r[4] === "fixed").length} fixed, ${REVIEW.filter((r) => r[4] !== "fixed").length} open. The open two (F-01 owner evidence, F-18 external review) cannot be fixed by writing — they need conversations with real people.`), fill: C.brandSoft },

    // appendices
    { h1: L("পরিশিষ্ট A · Traceability", "Appendix A · Traceability"), app: "A" },
    { p: L("প্রতিটা requirement কোন epic, মাইলস্টোন, user story আর endpoint-এ যায়। “DG” মানে Data Gateway (নিজে থেকে তৈরি CRUD); “IAM” মানে Blocks-এর লগইন সার্ভিস।", "Each requirement mapped to epic, milestone, user story and endpoint. “DG” = Data Gateway (auto CRUD); “IAM” = Blocks identity service."), italics: true, color: C.muted, size: 18 },
    { table: { cols: [1.6, 1, 1.1, 1.2, 3.4, 1.7], head: ["ID", "Epic", "", "Story", "Endpoint / API", L("অবস্থা", "Status")], rows: [...REQ].sort((a, b) => a.id.localeCompare(b.id)).map((r) => [{ t: r.id, bold: true }, r.ep, MS[r.ms], storyOf[r.id] || "—", r.api.join(", ") || "—", ST[r.status]]) } },
    { h1: L("পরিশিষ্ট B · v3.1-এর অসুবিধার তালিকা", "Appendix B · v3.1 Gap Analysis"), app: "B" },
    { p: L("v3.1-এ পাওয়া ১৮টা অসুবিধা। সমাধানের requirement-গুলো এখন §{m1}–§{backlog}-এ মাইলস্টোন অনুযায়ী।", "The 18 gaps found in v3.1. Their fixing requirements now sit by milestone in §{m1}–§{backlog}."), italics: true, color: C.muted, size: 18 },
    ...tablesBy(/^GAP-/),
    { h1: L("পরিশিষ্ট C · সূত্র", "Appendix C · Sources"), app: "C" },
    { ul: MKT.sources },
    { h1: L("পরিশিষ্ট D · শব্দকোষ", "Appendix D · Glossary"), app: "D" },
    ...sec(17).filter((b) => b.table),
    { h1: L("পরিশিষ্ট E · পূর্ণতার checklist (রিভিউয়ারের জন্য)", "Appendix E · Completeness Checklist (for reviewers)"), app: "E" },
    { p: L("একটা পেশাদার PRD-তে সাধারণত যা যা থাকে (IEEE 29148 আর প্রচলিত PRD টেমপ্লেট ধরে), আর এই document-এ সেটা কোথায়। “আংশিক” মানে লেখা আছে কিন্তু আসল মানুষের প্রমাণ বা সই বাকি।", "What a professional PRD normally contains (after IEEE 29148 and common PRD templates) and where it is in this document. “Partial” means written, but real-world evidence or sign-off is pending."), italics: true, color: C.muted, size: 18 },
    { table: { cols: [4.4, 2.6, 3], head: [L("যা থাকা দরকার", "Expected element"), L("কোথায়", "Where"), L("অবস্থা", "Status")], rows: [
      [L("Document control: সংস্করণ, ইতিহাস, অনুমোদন", "Document control: version, history, approvals"), "Document Control", "p:" + L("সই বাকি", "Sign-off pending")],
      [L("সারসংক্ষেপ ও যে সিদ্ধান্ত লাগবে", "Executive summary and decisions needed"), "§{summary}", "y"],
      [L("উদ্দেশ্য, পরিধি, ID-র নিয়ম, অন্য document", "Purpose, scope, ID scheme, references"), "§{intro}", "y"],
      [L("সমস্যা, বাজার, প্রতিযোগী", "Problem, market, competitors"), "§{market}", "y"],
      [L("গ্রাহকের প্রমাণ (সাক্ষাৎকার)", "Customer evidence (interviews)"), "§{disc}", "p:" + L("পরিকল্পনা আছে, সাক্ষাৎকার বাকি (F-01)", "Planned, interviews pending (F-01)")],
      [L("ভিশন, অবস্থান, কেন আলাদা", "Vision, positioning, differentiation"), "§{vision}", "y"],
      [L("লক্ষ্য, যা লক্ষ্য না, KPI ও মাপার উপায়, analytics", "Goals, non-goals, KPIs with measurement, analytics"), "§{goals}", "y"],
      [L("ব্যবহারকারী, persona, role", "Users, personas, roles"), "§{users}", "y"],
      [L("ফিচারের গঠন ও নির্ভরতা (epic)", "Feature structure and dependencies (epics)"), "§{arch}", "y"],
      [L("বাইরের সার্ভিস ও বন্ধ হলে কী হবে", "External interfaces and failure behaviour"), "§{arch}.5", "y"],
      [L("মূল ডেটার ছবি", "Conceptual data model"), "§{arch}.6", "y"],
      [L("কে কী করতে পারেন (permission)", "Permissions"), "§{perm}", "y"],
      [L("Release plan, মাইলস্টোন, exit criteria", "Release plan, milestones, exit criteria"), "§{msov}", "y"],
      [L("Functional requirement + acceptance criteria + user story + task", "Functional requirements + acceptance criteria + user stories + tasks"), "§{m1}–§{m3}", "y"],
      [L("যা এখন করা হবে না (backlog)", "Out of scope (backlog)"), "§{backlog}", "y"],
      [L("Business rule", "Business rules"), "§{br}", "y"],
      [L("Non-functional: গতি, নিরাপত্তা, চালু থাকা, accessibility, ভাষা", "Non-functional: performance, security, availability, accessibility, localisation"), "§{nfr}", "y"],
      [L("সহজ ব্যবহার ও usability test", "UX principles and usability testing"), "§{ux}", "y"],
      [L("User journey (চালিয়ে দেখা)", "User journeys (walkthroughs)"), "§{walk}", "y"],
      [L("বার্তা, রিপোর্ট, পর্দার তালিকা", "Notifications, reports, screen inventory"), "§{catalog}", "y"],
      [L("বিশেষ পরিস্থিতি, ভুলের বার্তা, ফরম্যাট", "Edge cases, error messages, formats"), "§{edge}", "y"],
      [L("গোপনীয়তা, নিরাপত্তা, আইন", "Privacy, security, legal compliance"), "§{privacy}", "p:" + L("আইনি পরামর্শ বাকি (OI-11)", "Legal advice pending (OI-11)")],
      [L("টেস্টের পরিকল্পনা ও release gate", "Test strategy and release gate"), "§{qa}", "y"],
      [L("Release, rollout, support, monitoring, backup, বিপদ", "Release, rollout, support, monitoring, backup, incidents"), "§{ops}", "y"],
      [L("ব্যবসার মডেল, দাম, খরচ", "Business model, pricing, unit economics"), "§{biz}", "p:" + L("অনুমান যাচাই বাকি", "Assumptions to verify")],
      [L("কাজের নিয়ম, DoR/DoD, RACI", "Ways of working, DoR/DoD, RACI"), "§{wow}", "y"],
      [L("ধারণা, সীমাবদ্ধতা, নির্ভরতা, ঝুঁকি", "Assumptions, constraints, dependencies, risks"), "§{risk}", "y"],
      [L("বাকি সিদ্ধান্ত", "Open issues"), "§{oi}", "y"],
      [L("রিভিউয়ের রেকর্ড", "Review record"), "§{review}", "p:" + L("বাইরের রিভিউ বাকি (F-18)", "External review pending (F-18)")],
      [L("Traceability (requirement → story → endpoint)", "Traceability (requirement → story → endpoint)"), L("পরিশিষ্ট A", "Appendix A"), "y"],
      [L("সূত্র ও শব্দকোষ", "Sources and glossary"), L("পরিশিষ্ট C, D", "Appendices C, D"), "y"],
      [L("কীভাবে বানানো হবে (database, API)", "How it is built (database, API)"), "PS-TDD-001 v2.1", "y"]
    ].map(([a, b, st]) => [a, { t: b, bold: true }, st === "y" ? { t: L("✓ আছে", "✓ Complete"), fill: C.yesSoft, color: C.yes, bold: true } : { t: L("আংশিক: ", "Partial: ") + st.slice(2), fill: C.viewSoft, color: C.view, bold: true }]) } }
  ];

  // ---------- numbering + reference fix-ups ----------
  // §{key} → chapter number (Bangla digits in the Bangla document). Legacy v3.1 numbers map to keys first.
  const num = {};
  { let k = 0; for (const b of blocks) if (b.h1 && b.num !== false && !b.app) { k++; if (b.key) num[b.key] = k; } }
  const legacy = (v) => v.replace(/§15\.2/g, "§{ux}.3").replace(/§১৫\.২/g, "§{ux}.৩").replace(/§16\.7/g, "§{msov}").replace(/§15(?![\d.])/g, "§{ux}");
  const resolve = (v) => legacy(v).replace(/§\{(\w+)\}((?:\.[\d০-৯]+)?)/g, (_, k, sub) => { if (!num[k]) throw new Error("unknown section key " + k); return "§" + bn(num[k]) + bn(sub.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d))); });
  const fix = (v) => (typeof v === "string" ? resolve(v) : Array.isArray(v) ? v.map(fix) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)])) : v);
  let n = 0, m = 0, app = null;
  const out = blocks.map(fix).map((b) => {
    if (b.h1) {
      if (b.num === false) return b;
      if (b.app) { app = b.app; m = 0; return b; }
      n++; m = 0; app = null;
      return { ...b, h1: `${n}. ${b.h1}` };
    }
    if (b.h2 && b.num !== false) { m++; return { ...b, h2: `${app || n}.${m} ${b.h2}` }; }
    return b;
  });
  return { meta, blocks: out };
};
