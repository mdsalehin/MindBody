// PRD v4.1 additions from the second architect review: integrations, conceptual data,
// message / report / screen catalogues, edge cases, formats, quality, release & operations, RACI.
// Every entry is [bangla, english]. Requirement IDs must exist in requirements.js (checked in prd4.js).
module.exports = {
  integrations: [
    // [system, used for, how connected, milestone, if it fails]
    [["Blocks IAM", "Blocks IAM"], ["লগইন, ফোন OTP, role, session", "Login, phone OTP, roles, sessions"], ["@seliseblocks/client SDK", "@seliseblocks/client SDK"], "M1",
      ["নতুন লগইন হবে না; যাঁরা আগে থেকে লগইন আছেন তাঁরা কাজ চালিয়ে যাবেন। পর্দায় লেখা: “লগইন এখন হচ্ছে না, ৫ মিনিট পরে চেষ্টা করুন।”", "No new logins; signed-in users keep working. Screen says “Login is unavailable, try again in 5 minutes.”"]],
    [["Blocks Data Gateway", "Blocks Data Gateway"], ["সব টেবিল; প্রতিটা স্টুডিওর ডেটা আলাদা (data policy)", "All tables; per-studio isolation (data policies)"], ["SDK (GraphQL / collection)", "SDK (GraphQL / collection)"], "M1",
      ["কিছু সেভ হবে না, স্পষ্ট বার্তা দেখাবে। M3-এ কাউন্টারের কাজ অফলাইনে জমা থাকবে (FR-OFF-01)।", "Nothing is saved and a clear message is shown. From M3 counter work queues offline (FR-OFF-01)."]],
    [["Blocks Logic function", "Blocks Logic functions"], ["টাকা, বুকিং, চেক-ইন আর নিয়ম যাচাই (server-এ)", "Money, booking, check-in and rule checks (server-side)"], ["SDK logic.functions.call", "SDK logic.functions.call"], "M1",
      ["কাজটা হবে না; একই idempotencyKey দিয়ে আবার চাপলে টাকা দুইবার কাটবে না (NFR-05)।", "Action fails; retrying with the same idempotencyKey never charges twice (NFR-05)."]],
    [["Blocks Workflow", "Blocks Workflows"], ["সময় ধরে চলা কাজ: মেয়াদের SMS, “আসেনি”, মালিকের সারাংশ, রাতের export", "Scheduled jobs: expiry SMS, no-shows, owner digest, nightly export"], ["Blocks-এর ভেতরে, schedule trigger", "Inside Blocks, schedule trigger"], "M1",
      ["পরের বার চলার সময় বাকি কাজ ধরে নেয়। রাত ৯টার পরে হলে মনে করানোর SMS সকাল ৯টায় যায় (BR-26)।", "The next run picks up missed work; reminders due after 21:00 go at 09:00 (BR-26)."]],
    [["SMS কোম্পানি (BTRC অনুমোদিত, OI-01)", "SMS provider (BTRC-approved, OI-01)"], ["OTP, রসিদ, মনে করানো, মালিককে সতর্কতা", "OTP, receipts, reminders, owner alerts"], ["Blocks Proxy (key ব্রাউজারে যায় না)", "Blocks Proxy (keys never in the browser)"], "M1",
      ["১০ মিনিটে ৩ বার আবার চেষ্টা। না গেলে SMS খাতায় “যায়নি” লেখা থাকে, মিটারে গোনা হয় না। OTP না গেলে: ইমেইল থাকলে ইমেইলে, নাহলে support।", "3 retries over 10 minutes; then marked “failed” in the SMS log and not counted. OTP fallback: email if set, otherwise support."]],
    [["অনলাইন পেমেন্ট (bKash PGW বা SSLCommerz, OI-12)", "Online payment (bKash PGW or SSLCommerz, OI-12)"], ["ক্লায়েন্ট নিজে টাকা দেন (লিংক থেকে)", "Client pays online (from a link)"], ["Proxy + webhook (paymentWebhook)", "Proxy + webhook (paymentWebhook)"], "M2",
      ["লিংকে লেখা: “এখন অনলাইনে দেওয়া যাচ্ছে না, কাউন্টারে দিন।” পাস চালু হয় শুধু gateway-র নিশ্চিত করার পরে, ব্রাউজারের redirect দেখে কখনো না। প্রতিদিন একবার gateway-র সাথে মেলানো।", "Link says “Online payment unavailable, pay at the desk.” A pass activates only on gateway confirmation, never on a browser redirect. Daily reconciliation with the gateway."]],
    [["Blocks Storage", "Blocks Storage"], ["মেম্বারের ছবি, Excel import, CSV export, রাতের backup", "Member photos, Excel imports, CSV exports, nightly backup"], ["SDK data.files", "SDK data.files"], "M1",
      ["আপলোড আবার চেষ্টা করা যায়; ছবি ছাড়াও চেক-ইন চলে।", "Uploads can be retried; check-in works without a photo."]],
    [["Fingerprint মেশিন (ZKTeco ইত্যাদি)", "Fingerprint devices (ZKTeco etc.)"], ["হাজিরা: M3-এ ফাইল import (FR-CHK-07); সরাসরি সংযোগ Backlog (FR-CHK-08)", "Attendance: file import in M3 (FR-CHK-07); live link in backlog (FR-CHK-08)"], ["ফাইল আপলোড → importAttendanceLog", "File upload → importAttendanceLog"], "M3",
      ["অচেনা মেশিন-ID-র লাইন আলাদা তালিকায় যায়, মানুষ মিলিয়ে দেন (DeviceUserMap)। আঙুলের ছাপ কখনো রাখা হয় না (BR-27)।", "Rows with unknown device IDs go to a mapping list (DeviceUserMap). Fingerprints are never stored (BR-27)."]],
    [["WhatsApp (শুধু লিংক)", "WhatsApp (link only)"], ["“WhatsApp-এ সাহায্য” বোতাম (FR-EASY-06)", "“Help on WhatsApp” button (FR-EASY-06)"], ["wa.me লিংক; কোনো API নয়", "wa.me link; no API"], "M1",
      ["WhatsApp না থাকলে support-এর ফোন নম্বর দেখায়।", "If WhatsApp is missing, the support phone number is shown."]],
    [["ইমেইল (Blocks Mail)", "Email (Blocks Mail)"], ["ঐচ্ছিক: রসিদ আর স্টাফকে আমন্ত্রণ ইমেইলে", "Optional: receipts and staff invites by email"], ["SDK mail.send", "SDK mail.send"], "M1",
      ["SMS-ই মূল পথ; ইমেইল না গেলে কাজ থামে না।", "SMS is the main channel; email failure blocks nothing."]]
  ],

  entities: [
    // [entity, holds, linked to, personal data, milestone]
    ["Studio", ["নাম, ধরন (জিম/স্টুডিও), লোগো, সময় অঞ্চল, ছাড়ের ঘণ্টা, grace দিন", "Name, type (gym/studio), logo, time zone, free-cancel hours, grace days"], ["সব কিছু (studioId)", "Everything (studioId)"], ["না", "No"], "M1"],
    ["Location · Room", ["শাখা আর রুমের ধারণক্ষমতা", "Branches and room capacity"], ["Studio, Session", "Studio, Session"], ["না", "No"], ["M1 (বানানো)", "M1 (built)"]],
    ["Staff", ["নাম, ফোন, role, পড়াতে পারেন কিনা, চালু/বন্ধ", "Name, phone, role, can-teach, active"], ["Studio, Payment, AuditLog", "Studio, Payment, AuditLog"], ["হ্যাঁ (ফোন)", "Yes (phone)"], "M1"],
    ["Client", ["মেম্বার: নাম, ফোন, লিঙ্গ (ঐচ্ছিক), ছবি (সম্মতিতে), নোট", "Member: name, phone, gender (optional), photo (with consent), notes"], ["ClientPass, Payment, CheckIn, Booking", "ClientPass, Payment, CheckIn, Booking"], ["হ্যাঁ", "Yes"], "M1"],
    ["PassType", ["দাম, কী কী পাওয়া যায় (জিম/ক্লাস), কতবার, কতদিন, ভর্তি ফি, intro offer", "Price, covers (gym/classes), uses, validity, admission fee, intro offer"], ["ClientPass", "ClientPass"], ["না", "No"], "M1"],
    ["ClientPass", ["কেনা পাস: শুরু, মেয়াদ, বাকি ক্রেডিট, freeze, বাকি টাকা, কথা দেওয়া তারিখ", "A sold pass: start, expiry, credits left, freeze, amount due, promised date"], ["Client, PassType, Payment", "Client, PassType, Payment"], ["না (মেম্বারের সাথে যুক্ত)", "No (linked to member)"], "M1"],
    ["Payment", ["টাকা, পদ্ধতি, TrxID, কে নিলেন, রসিদ নম্বর, অবস্থা (দেওয়া/বাতিল/ফেরত), idempotencyKey, পেছনের তারিখ চিহ্ন। কখনো মোছা হয় না।", "Amount, method, TrxID, received by, receipt no., status (paid/voided/refunded), idempotencyKey, back-dated flag. Never deleted."], ["Client, ClientPass, CashDay", "Client, ClientPass, CashDay"], ["টাকার রেকর্ড", "Financial record"], "M1"],
    ["CashDay", ["প্রতিটা কর্মীর দিনের হিসাব: যা থাকার কথা আর যা গোনা হলো, গরমিলের কারণ", "Per-staff day: expected vs counted, mismatch reason"], ["Payment, Staff", "Payment, Staff"], ["না", "No"], "M1"],
    ["CheckIn", ["কখন, কোথা থেকে (কাউন্টার/QR/মেশিন/অফলাইন), কে করালেন", "When, source (desk/QR/device/offline), by whom"], ["Client, ClientPass, Session", "Client, ClientPass, Session"], ["হ্যাঁ (হাজিরা)", "Yes (attendance)"], "M1"],
    ["ClassType · ScheduleRule · Session", ["ক্লাসের ধরন, সাপ্তাহিক নিয়ম, তারিখসহ ক্লাস", "Class types, weekly rules, dated sessions"], ["Room, Staff, Booking", "Room, Staff, Booking"], ["না", "No"], ["M2 (আংশিক বানানো)", "M2 (partly built)"]],
    ["Booking", ["বুক করা/ওয়েটলিস্ট/বাতিল/আসেনি, ওয়েটলিস্টে অবস্থান", "Booked/waitlisted/cancelled/no-show, waitlist position"], ["Client, Session, ClientPass", "Client, Session, ClientPass"], ["না", "No"], "M2"],
    ["SmsLedger", ["প্রতিটা SMS: টেমপ্লেট, নম্বর, কয় ভাগ, অবস্থা, খরচ", "Every SMS: template, number, segments, status, cost"], ["Client, Studio", "Client, Studio"], ["হ্যাঁ (ফোন)", "Yes (phone)"], "M1"],
    ["AuditLog", ["কে, কখন, কী করলেন, আগে কী ছিল, পরে কী হলো। ২ বছর, বদলানো যায় না (NFR-18)।", "Who, when, what, before and after. Kept 2 years, immutable (NFR-18)."], ["টাকা, পাস, role-এর সব কাজ", "All money, pass and role actions"], ["হ্যাঁ (কর্মীর নাম)", "Yes (staff name)"], "M1"],
    [["M3-এর নতুন টেবিল", "M3 additions"], ["Enquiry, Expense, ConsentRecord, SavedView, ScheduleShift, OfflineConflict, DeviceUserMap", "Enquiry, Expense, ConsentRecord, SavedView, ScheduleShift, OfflineConflict, DeviceUserMap"], ["PS-TDD-001 §6.6", "PS-TDD-001 §6.6"], ["কিছু (Enquiry, Consent)", "Some (Enquiry, Consent)"], "M3"]
  ],

  messages: [
    // [id, when, to, sample, kind t|r|p|a, milestone, requirement]
    ["MSG-01", ["লগইন বা sign-up", "Login or sign-up"], ["যে কেউ", "Anyone"], ["PulseStudio কোড: 482913। কাউকে বলবেন না।", "PulseStudio code: 482913. Do not share it."], "t", "M1", "FR-SAFE-08, FR-ACC-01"],
    ["MSG-02", ["স্টাফকে আমন্ত্রণ", "Staff invited"], ["নতুন স্টাফ", "New staff"], ["{স্টুডিও}-তে যোগ দিন: {লিংক} (৭ দিন চলবে)", "Join {studio}: {link} (valid 7 days)"], "t", "M1", "FR-ACC-02"],
    ["MSG-03", ["টাকা নেওয়া হলো", "Payment taken"], ["মেম্বার", "Member"], ["৳১,৫০০ পেয়েছি। মেয়াদ ১৫-১২ পর্যন্ত। রসিদ #১০৪২ {স্টুডিও}", "Received ৳1,500. Valid to 15-12. Receipt #1042 {studio}"], "t", "M1", "FR-PAY-03"],
    ["MSG-04", ["মেয়াদ শেষ হতে ৩ দিন", "3 days before expiry"], ["মেম্বার", "Member"], ["আপনার মেয়াদ ৩ দিনে শেষ। নবায়ন করুন: {লিংক}", "Your membership ends in 3 days. Renew: {link}"], "r", "M1", "FR-COM-01, BR-15; FR-GROW-04 (M2)"],
    ["MSG-05", ["কিস্তির দিন এল / পার হলো", "Instalment due / overdue"], ["মেম্বার", "Member"], ["৳৫০০ বাকি, আজ দেওয়ার কথা। {স্টুডিও}", "৳500 is due today. {studio}"], "r", "M1", "FR-GROW-01, BR-24"],
    ["MSG-06", ["টাকা বাতিল বা ক্যাশে গরমিল", "Payment voided or cash mismatch"], ["মালিক", "Owner"], ["সতর্কতা: করিম ৳১,৫০০ বাতিল করেছেন। কারণ: ভুল এন্ট্রি", "Alert: Karim voided ৳1,500. Reason: wrong entry"], "a", "M1", "FR-SAFE-02, BR-13, BR-21"],
    ["MSG-07", ["বুক হলো / ওয়েটলিস্ট থেকে জায়গা পেলেন", "Booked / promoted from waitlist"], ["ক্লায়েন্ট", "Client"], ["যোগা, শনি সকাল ৭টা — আপনার জায়গা নিশ্চিত।", "Yoga, Sat 7 am — your spot is confirmed."], "t", "M2", "FR-COM-01, BR-04"],
    ["MSG-08", ["স্টুডিও ক্লাস বাতিল করল", "Studio cancels a class"], ["বুক করা সবাই", "All booked"], ["দুঃখিত, আজ সন্ধ্যা ৬টার যোগা বাতিল। ক্রেডিট ফেরত দেওয়া হয়েছে।", "Sorry, today's 6 pm yoga is cancelled. Credit returned."], "t", "M2", "FR-SCH-05, BR-08; BR-18 (M3)"],
    ["MSG-09", ["নিজের পাতার লিংক", "Self-service link"], ["ক্লায়েন্ট", "Client"], ["আপনার মেয়াদ, বাকি টাকা আর হাজিরা দেখুন: {লিংক}", "See your expiry, dues and visits: {link}"], "t", "M2", "FR-GROW-02"],
    ["MSG-10", ["৫ ভিজিটের পথ: ৭ দিন আসেননি", "Road to 5: 7 days absent"], ["নতুন ক্লায়েন্ট", "New client"], ["অনেক দিন দেখিনি! কাল সকালের ক্লাসে আসবেন? {লিংক}", "We miss you! Join tomorrow's morning class? {link}"], "r", "M2", "FR-COM-03"],
    ["MSG-11", ["প্রতিদিন রাত ৯টা", "Daily at 21:00"], ["মালিক", "Owner"], ["আজ: ৳১২,৪০০ · ৮৬ জন এসেছে · ৫ জনের বাকি", "Today: ৳12,400 · 86 visits · 5 owe"], "a", "M3", "FR-COM-05"],
    ["MSG-12", ["১৪ দিন আসেননি (মালিক চাপলে)", "14 days absent (owner taps)"], ["মেম্বার", "Member"], ["{নাম}, আপনার জন্য জায়গা রাখা আছে। এ সপ্তাহে আসবেন?", "{name}, your spot is waiting. Coming this week?"], "p", "M3", "FR-GROW-03"],
    ["MSG-13", ["একসাথে অনেককে (মালিক বাছাই করেন)", "Bulk (owner selects)"], ["বাছাই করা মেম্বার", "Selected members"], ["মালিকের লেখা, টেমপ্লেট থেকে", "Owner's text, from a template"], "p", "M3", "FR-PRO-02"]
  ],
  messageRules: [
    ["প্রতিটা SMS SmsLedger-এ ওঠে আর SMS মিটারে গোনা হয় (FR-GROW-05); যে SMS যায়নি তা গোনা হয় না।", "Every SMS is logged in SmsLedger and counts toward the SMS meter (FR-GROW-05); failed messages are not counted."],
    ["“মনে করানো” আর “প্রচার” শুধু সকাল ৯টা থেকে রাত ৯টা (BR-26); OTP, রসিদ আর মালিকের সতর্কতা যেকোনো সময়।", "Reminders and promotions only 09:00–21:00 (BR-26); OTP, receipts and owner alerts any time."],
    ["প্রচারের SMS শুধু তাঁদের, যাঁরা SMS-এর সম্মতি দিয়েছেন আর তুলে নেননি (ConsentRecord)।", "Promotions go only to members who consented to SMS and have not withdrawn (ConsentRecord)."],
    ["প্রতিটা টেমপ্লেট বাংলা ও ইংরেজি; বাংলা যতটা সম্ভব ৭০ অক্ষরের এক ভাগে (NFR-22)। মেম্বারের ভাষা অনুযায়ী যায়।", "Every template exists in Bangla and English; Bangla within one 70-character segment where possible (NFR-22). Sent in the member's language."],
    ["Instructor কোনো SMS পাঠাতে পারেন না; একসাথে অনেককে পাঠানো শুধু মালিক।", "Instructors cannot send SMS; bulk sending is Owner-only."]
  ],

  reports: [
    // [id, name, who, shows, milestone, requirement]
    ["RPT-01", ["আজ (Today) পাতা", "Today home"], ["সব role", "Every role"], ["আজকের চেক-ইন, ক্যাশ, বাকি, মেয়াদ শেষ হচ্ছে যাদের; ৩টা বড় বোতাম", "Today's check-ins, cash, dues, expiring members; three big buttons"], "M1", "FR-EASY-01"],
    ["RPT-02", ["মালিকের ড্যাশবোর্ড", "Owner dashboard"], ["মালিক", "Owner"], ["পদ্ধতি অনুযায়ী আয়, হাজিরা, চালু মেম্বার, কোন কর্মী কত ক্যাশ নিলেন", "Revenue by method, attendance, active members, cash per staff"], "M1", "FR-REP-01"],
    ["RPT-03", ["বাকির তালিকা", "Due list"], ["মালিক, রিসেপশন", "Owner, desk"], ["কে কত বাকি, কবে দেওয়ার কথা, কতদিন পার", "Who owes how much, promised date, days overdue"], "M1", "FR-COM-02"],
    ["RPT-04", ["দিনের ক্যাশ মেলানো", "Cash close"], ["মালিক, রিসেপশন", "Owner, desk"], ["প্রতিটা কর্মীর থাকার কথা বনাম গোনা টাকা, গরমিলের কারণ", "Expected vs counted per staff, mismatch reason"], "M1", "FR-PAY-04"],
    ["RPT-05", ["“কে কী করল” খাতা", "Audit log"], ["শুধু মালিক", "Owner only"], ["টাকা, ফেরত, বাতিল আর মেয়াদ বদলের প্রতিটা কাজ", "Every payment, refund, void and expiry change"], "M1", "FR-SAFE-01"],
    ["RPT-06", ["SMS মিটার", "SMS meter"], ["মালিক", "Owner"], ["এ মাসে কত SMS গেল, কত বাকি; ৮০%-এ সতর্কতা", "SMS used and left this month; warning at 80%"], "M1", "FR-GROW-05"],
    ["RPT-07", ["সব ডেটা CSV-তে", "Full CSV export"], ["মালিক", "Owner"], ["মেম্বার, পাস, টাকা, হাজিরা — সব, ফ্রি", "Members, passes, payments, visits — everything, free"], "M1", "FR-REP-02"],
    ["RPT-08", ["৫ ভিজিটের পথ / ঝুঁকিতে", "Road to 5 / at risk"], ["রিসেপশন, মালিক", "Desk, owner"], ["নতুনদের কে কত ভিজিট করলেন, কে ৭ দিন আসেননি", "New clients' visit count, who has been absent 7 days"], "M2", "FR-COM-03"],
    ["RPT-09", ["দূরে সরে যাচ্ছেন", "Drifting away"], ["মালিক", "Owner"], ["১৪ দিন আসেননি এমন মেম্বার, এক চাপে SMS", "Members absent 14 days, one-tap SMS"], "M3", "FR-GROW-03"],
    ["RPT-10", ["মাসের আসল লাভ", "Monthly profit"], ["মালিক", "Owner"], ["আয় − খরচ (ভাড়া, বিদ্যুৎ, বেতন)", "Income − expenses (rent, power, salaries)"], "M3", "FR-BD-05"],
    ["RPT-11", ["খোঁজ নেওয়ার খাতা", "Enquiry book"], ["রিসেপশন, মালিক", "Desk, owner"], ["কতজন খোঁজ নিলেন, কতজন পরে ভর্তি হলেন", "Enquiries and how many joined later"], "M3", "FR-GROW-07"],
    ["RPT-12", ["প্রিন্ট করা তালিকা", "Printable lists"], ["রিসেপশন", "Desk"], ["আজকের তালিকা আর বাকির তালিকা A4-এ; QR কার্ড", "Today's list and due list on A4; QR member card"], "M3", "FR-OFF-04"]
  ],

  screens: [
    // [milestone, screen, who, requirements]
    ["M1", ["Sign-up ও OTP লগইন", "Sign-up and OTP login"], ["সবাই", "All"], "FR-ACC-01, FR-SAFE-08, FR-ACC-06"],
    ["M1", ["প্রশ্ন করে সেটআপ, “এখান থেকে শুরু” গাইড", "Question-based setup, start-here guide"], ["মালিক", "Owner"], "FR-EASY-02, FR-SET-01…05"],
    ["M1", ["আজ (Today) — প্রতিটা role-এর আলাদা", "Today home — per role"], ["সবাই", "All"], "FR-EASY-01, FR-ACC-07"],
    ["M1", ["মেম্বার তালিকা, প্রোফাইল, নতুন মেম্বার, Excel থেকে আনা", "Member list, profile, new member, Excel import"], ["রিসেপশন, মালিক", "Desk, owner"], "FR-ACC-04, FR-EASY-09, FR-BD-03"],
    ["M1", ["পাস বিক্রি / টাকা নেওয়া (নিশ্চিত করার বার্তাসহ)", "Sell pass / take payment (with confirmation)"], ["রিসেপশন", "Desk"], "FR-PAY-01, FR-EASY-08, FR-GROW-01, FR-SAFE-03, FR-PAY-08"],
    ["M1", ["চেক-ইন (ফোন/QR, লাল সতর্কতা)", "Check-in (phone/QR, red warning)"], ["রিসেপশন", "Desk"], "FR-CHK-01, FR-CHK-02, FR-CHK-04"],
    ["M1", ["বাকির তালিকা · ক্যাশ মেলানো", "Due list · cash close"], ["রিসেপশন, মালিক", "Desk, owner"], "FR-COM-02, FR-PAY-04"],
    ["M1", ["পাসের ধরন ও দাম · স্টাফ ও role", "Pass types & prices · staff & roles"], ["মালিক", "Owner"], "FR-PAS-01…04, FR-ACC-02, FR-ACC-03"],
    ["M1", ["ড্যাশবোর্ড, export, “কে কী করল”, SMS মিটার", "Dashboard, export, audit log, SMS meter"], ["মালিক", "Owner"], "FR-REP-01, FR-REP-02, FR-SAFE-01, FR-GROW-05"],
    ["M1", ["সাহায্য (WhatsApp), keyboard shortcut", "Help (WhatsApp), keyboard shortcuts"], ["সবাই", "All"], "FR-EASY-06, FR-PRO-01"],
    ["M2", ["ক্লাসের ধরন ও রুটিন · ক্লাসের তালিকা ও চেক-ইন", "Class types & schedule · class roster & check-in"], ["মালিক, instructor", "Owner, instructor"], "FR-SCH-01…05, FR-CHK-03"],
    ["M2", ["ক্লায়েন্টের পাতা: ক্লাস দেখা, বুক, ওয়েটলিস্ট", "Client page: browse, book, waitlist"], ["ক্লায়েন্ট", "Client"], "FR-COM-04, FR-BKG-01…05"],
    ["M2", ["ক্লায়েন্টের নিজের পাতা (পাসওয়ার্ড ছাড়া) ও অনলাইনে টাকা", "Client self-service (no password) & online payment"], ["ক্লায়েন্ট", "Client"], "FR-GROW-02, FR-PAY-02, FR-GROW-04"],
    ["M2", ["৫ ভিজিটের পথ · সহজ/বিস্তারিত দেখা", "Road to 5 · simple/detailed views"], ["রিসেপশন, মালিক", "Desk, owner"], "FR-COM-03, FR-EASY-11"],
    ["M3", ["অফলাইন ব্যানার ও মেলানোর তালিকা · PIN দিয়ে কর্মী বদল", "Offline banner & conflict list · PIN switch"], ["রিসেপশন", "Desk"], "FR-OFF-01, FR-SAFE-04"],
    ["M3", ["অনুশীলন মোড · বড় লেখা · ভিডিও সাহায্য", "Practice mode · large text · video help"], ["সবাই", "All"], "FR-EASY-03, FR-EASY-05, FR-EASY-07"],
    ["M3", ["খরচের খাতা ও লাভ · খোঁজের খাতা", "Expense book & profit · enquiry book"], ["মালিক", "Owner"], "FR-BD-05, FR-GROW-07"],
    ["M3", ["রমজান মোড · ছুটি · নারীদের সময়", "Ramadan mode · holidays · women-only hours"], ["মালিক", "Owner"], "FR-BD-01, FR-SET-06, FR-SCH-06"],
    ["M3", ["একসাথে অনেক কাজ · সেভ করা filter · গোপনীয়তার অনুরোধ · প্রিন্ট", "Bulk actions · saved filters · privacy requests · print"], ["মালিক", "Owner"], "FR-PRO-02, FR-PRO-03, FR-SAFE-09, FR-OFF-04"]
  ],

  edges: [
    // [id, situation, what the app does, rule]
    ["EC-01", ["টাকা সেভ করার সময় নেট চলে গেল", "Network drops while saving a payment"], ["“সেভ হয়নি, আবার চাপুন” দেখায়। আবার চাপলে একই idempotencyKey যায়, তাই টাকা দুইবার ওঠে না। M3-এ কাজটা অফলাইনে জমা থাকে।", "Shows “Not saved, tap again”. The retry reuses the idempotencyKey, so it is never recorded twice. From M3 it queues offline."], "NFR-05, FR-OFF-01"],
    ["EC-02", ["“টাকা নিলাম” বোতাম দুইবার চাপা", "“Take payment” tapped twice"], ["একটাই পেমেন্ট হয়; দ্বিতীয় চাপ আগেরটাই ফেরত দেয়।", "One payment; the second tap returns the first result."], "NFR-05"],
    ["EC-03", ["একই bKash TrxID আবার দেওয়া", "Same bKash TrxID entered again"], ["আটকায়, আগের রসিদ দেখায়।", "Blocked; shows the earlier receipt."], "BR-22"],
    ["EC-04", ["ভুল টাকা লেখা হয়েছে", "Wrong amount entered"], ["মোছা যায় না: কারণ লিখে বাতিল, তারপর ঠিকটা নতুন করে; মালিক SMS পান।", "No delete: void with a reason and re-enter; Owner gets an SMS."], "BR-21, FR-SAFE-02"],
    ["EC-05", ["৩ দিনের বেশি পুরোনো খাতার টাকা তোলা", "Paper payment older than 3 days"], ["শুধু মালিক পারেন; “পরে যোগ” চিহ্ন থাকে, বন্ধ ক্যাশ দিন বদলায় না।", "Owner only; marked “added later”; closed cash days stay unchanged."], "FR-PAY-08"],
    ["EC-06", ["মেয়াদ শেষ মেম্বার চেক-ইন করতে এলেন", "Expired member checks in"], ["লাল সতর্কতা আর বাকির অঙ্ক; grace দিন পর্যন্ত ঢুকতে পারেন, তারপর বন্ধ; সেখান থেকেই টাকা নেওয়া যায়।", "Red warning with amount due; allowed during grace days, then blocked; payment can be taken right there."], "BR-16, FR-CHK-04"],
    ["EC-07", ["শেষ সিটটা দুজন একই সময়ে বুক করলেন", "Two people book the last spot at once"], ["একজন পান, অন্যজন ওয়েটলিস্টে যান, ক্রেডিট কাটে না।", "One gets it; the other is waitlisted with no credit taken."], "NFR-05, BR-03"],
    ["EC-08", ["পাস freeze-এর সময়ে আগে থেকে বুকিং আছে", "Pass frozen with bookings in the freeze period"], ["freeze সেভ করার আগে বুকিংগুলো দেখায়; নিশ্চিত করলে বাতিল হয় আর ক্রেডিট ফেরত আসে।", "Bookings in the period are listed before saving; on confirm they are cancelled with credit returned."], "FR-PAS-04"],
    ["EC-09", ["অনলাইনে টাকা কাটা হলো কিন্তু ব্রাউজার বন্ধ হয়ে গেল", "Online payment succeeds but the browser closes"], ["gateway-র webhook পাস চালু করে আর রসিদ SMS পাঠায়; ক্লায়েন্টকে কিছু করতে হয় না।", "The gateway webhook activates the pass and sends the receipt SMS; nothing for the client to do."], "FR-PAY-02"],
    ["EC-10", ["অনলাইন পেমেন্ট ঝুলে আছে বা ব্যর্থ", "Online payment pending or failed"], ["পাস চালু হয় না; লিংক থেকে আবার চেষ্টা করা যায়; একই অর্ডারে টাকা দুইবার কাটে না।", "Pass stays inactive; the client can retry from the link; one order is never charged twice."], "FR-PAY-02, NFR-05"],
    ["EC-11", ["SMS কোম্পানি বন্ধ", "SMS provider is down"], ["৩ বার আবার চেষ্টা; না গেলে “যায়নি” তালিকা; মিটারে গোনা হয় না; মালিক ড্যাশবোর্ডে দেখেন।", "3 retries; then a failed list; not counted; Owner sees it on the dashboard."], "FR-COM-01, FR-GROW-05"],
    ["EC-12", ["Excel ফাইলে কিছু লাইন ভুল", "Some Excel rows are wrong"], ["ঠিক লাইনগুলো আসে; ভুলগুলো লাল, কারণসহ; ঠিক করে আবার আপলোড। একই ফোন দুইবার এলে একবারই নেয়।", "Valid rows import; wrong rows show red with the reason; fix and re-upload. Duplicate phones import once."], "FR-BD-03"],
    ["EC-13", ["দুজন মেম্বারের একই ফোন (পরিবার)", "Two members share one phone (family)"], ["এক স্টুডিওতে ফোন অনন্য। রিসেপশন আগের মেম্বারকে দেখেন আর জিজ্ঞেস করা হয় সেটাই খুলবেন কিনা। পরিবারের জন্য নিয়ম বাকি (OI-14)।", "Phone is unique per studio. The desk is shown the existing member and asked to open it. Family handling is open (OI-14)."], "FR-ACC-05, OI-14"],
    ["EC-14", ["শিফটের মাঝে স্টাফকে বন্ধ করা হলো", "Staff deactivated mid-shift"], ["সাথে সাথে লগআউট; তাঁর নেওয়া ক্যাশ তাঁর দিনের হিসাবেই থাকে, মালিক মেলান।", "Logged out at once; their cash stays on their cash day for the Owner to close."], "BR-19, FR-ACC-03"],
    ["EC-15", ["স্টুডিওর ভাড়া ৩০ দিন বাকি", "Studio subscription 30 days overdue"], ["শুধু দেখা যায়; export চলে; কিছু মোছা হয় না।", "Read-only; export still works; nothing deleted."], "BR-20"],
    ["EC-16", ["রাত ১১:৩০-এর ক্লাস বা মধ্যরাতে মেয়াদ শেষ", "A 23:30 class or midnight expiry"], ["তারিখ server-এ স্টুডিওর সময় অঞ্চলে হিসাব হয়; ফোনের ঘড়ি ভুল হলেও ফল ঠিক।", "Dates are computed server-side in the studio time zone; a wrong phone clock changes nothing."], "NFR-21"],
    ["EC-17", ["মালিক ফোন হারালেন", "Owner loses their phone"], ["M3: দ্বিতীয় ফোন বা বিশ্বস্ত মানুষ দিয়ে উদ্ধার। তার আগে: support পরিচয় যাচাই করে সাহায্য করে।", "M3: recovery via backup phone or trusted person. Before that, support verifies identity."], "FR-SAFE-07"],
    ["EC-18", ["তালিকা খালি (নতুন স্টুডিও)", "Empty list (new studio)"], ["খালি পাতা না: এক লাইনে কী করতে হবে আর একটা বোতাম, যেমন “প্রথম মেম্বার যোগ করুন”।", "Never a blank page: one line on what to do and one button, e.g. “Add your first member”."], "§{ux}"]
  ],
  errorCopy: [
    // [technical, what the user sees]
    ["DUPLICATE_TRX_ID", ["এই bKash নম্বরটা আগেই ব্যবহার হয়েছে (রসিদ #১০৪২, ১২-১১)।", "This bKash ID was already used (receipt #1042, 12-11)."]],
    ["MEMBERSHIP_EXPIRED", ["রহিমের মেয়াদ ১০-১১-এ শেষ। বাকি ৳৩,০০০। এখনই নেবেন?", "Rahim's membership ended 10-11. ৳3,000 due. Take it now?"]],
    ["NOT_ALLOWED (403)", ["এই কাজটা শুধু মালিক করতে পারেন।", "Only the owner can do this."]],
    ["Network error", ["নেট নেই। কিছু হারায়নি — নেট এলে আবার চাপুন।", "No internet. Nothing is lost — tap again when you're back online."]],
    ["PHONE_EXISTS", ["এই নম্বরে আগেই একজন মেম্বার আছেন: করিম (…৪৫৬)। খুলবেন?", "A member already has this number: Karim (…456). Open?"]]
  ],
  formats: [
    [["ভাষা", "Language"], ["বাংলা মূল, ইংরেজিতে বদলানো যায়; প্রতিটা লেখা দুই ভাষায় (NFR-08)।", "Bangla by default, switchable to English; every string in both (NFR-08)."]],
    [["অঙ্ক", "Digits"], ["প্রতিটা ব্যবহারকারী বাংলা (১২৩) বা ইংরেজি (123) বেছে নেন (FR-EASY-07)। Export সবসময় ইংরেজি অঙ্কে, যাতে Excel-এ চলে।", "Each user picks Bangla (১২৩) or Latin (123) (FR-EASY-07). Exports always use Latin digits so Excel works."]],
    [["টাকা", "Money"], ["৳ চিহ্ন, লাখের নিয়মে কমা: ৳১,২৫,০০০। পূর্ণ টাকায় রাখা হয়, পয়সা নেই।", "৳ sign with lakh grouping: ৳1,25,000. Stored in whole taka, no paisa."]],
    [["তারিখ", "Date"], ["পর্দায় দিন-মাস-বছর (১৮-১১-২০২৬); export আর API-তে ISO (2026-11-18)।", "Screen: day-month-year (18-11-2026); exports and API: ISO (2026-11-18)."]],
    [["সময়", "Time"], ["বাংলায় “সকাল ৭:০০ / বিকাল ৫:৩০”; ইংরেজিতে 7:00 am; export-এ ২৪ ঘণ্টা।", "Bangla “সকাল ৭:০০ / বিকাল ৫:৩০”; English 7:00 am; exports in 24-hour."]],
    [["সময় অঞ্চল", "Time zone"], ["Asia/Dhaka (UTC+6, ঘড়ি বদলায় না); সব হিসাব server-এ (NFR-21)।", "Asia/Dhaka (UTC+6, no daylight saving); computed server-side (NFR-21)."]],
    [["সপ্তাহ", "Week"], ["ক্যালেন্ডারে সপ্তাহ শুরু শনিবার। শুক্রবার সাধারণ দিন, যদি না স্টুডিও বন্ধ রাখে।", "Calendar weeks start on Saturday. Friday is a normal day unless the studio closes."]],
    [["ফোন", "Phone"], ["01XXXXXXXXX (১১ অঙ্ক, ০১৩–০১৯) লেখা যায়; রাখা হয় +8801XXXXXXXXX আকারে।", "Entered as 01XXXXXXXXX (11 digits, 013–019); stored as +8801XXXXXXXXX."]],
    [["নাম", "Names"], ["বাংলা ও ইংরেজি দুটোই; খোঁজায় রহিম = Rahim মেলে (FR-EASY-09)।", "Bangla and English; search matches রহিম = Rahim (FR-EASY-09)."]],
    [["SMS", "SMS"], ["বাংলা এক ভাগে ৭০ অক্ষর, ইংরেজি ১৬০ (NFR-22)।", "Bangla 70 characters per segment, English 160 (NFR-22)."]]
  ],

  testLevels: [
    // [level, what, how/tool, when, who]
    [["Unit", "Unit"], ["নিয়ম (BR), টাকার হিসাব, তারিখের হিসাব", "Business rules, money maths, date maths"], "vitest", ["প্রতিটা commit", "Every commit"], "Dev"],
    [["Function / API", "Function / API"], ["প্রতিটা Logic function: ঠিক উত্তর, ভুল role-এ 403, idempotency", "Each Logic function: happy path, 403 on wrong role, idempotency"], ["vitest + Blocks dev project", "vitest + Blocks dev project"], ["প্রতিটা PR", "Every PR"], "Dev"],
    [["ডেটা আলাদা থাকা", "Tenant isolation"], ["স্টুডিও A-র কেউ স্টুডিও B-র কিছু পড়তে বা লিখতে পারেন না", "No user of studio A can read or write studio B"], ["স্বয়ংক্রিয় script", "Automated script"], ["schema বা policy বদলালে", "Every schema or policy change"], "Dev / QA"],
    [["End-to-end", "End-to-end"], ["মাইলস্টোনের প্রতিটা user story শুরু থেকে শেষ", "Every user story of the milestone, start to finish"], ["Playwright (ফোনের মাপে)", "Playwright (phone viewport)"], ["প্রতিটা pilot-এর আগে", "Before each pilot"], "QA"],
    [["সহজ ব্যবহার", "Usability"], ["প্রতিটা role-এর ৫ জন সাধারণ মানুষ, নির্দিষ্ট কাজ (§{ux})", "5 non-technical people per role, set tasks (§{ux})"], ["সামনে বসে দেখা", "Moderated sessions"], ["প্রতিটা pilot-এর আগে", "Before each pilot"], "PO / Design"],
    [["গতি", "Performance"], ["NFR-01, NFR-14: ২ GB Android, ধীর 3G; ২,০০০ মেম্বারে চেক-ইন p95 < ১ সেকেন্ড", "NFR-01, NFR-14: 2 GB Android on throttled 3G; check-in p95 < 1 s with 2,000 members"], ["Lighthouse + load script", "Lighthouse + load script"], ["M1 release-এর আগে, তারপর প্রতি মাইলস্টোনে", "Before M1 release, then each milestone"], "Dev"],
    [["নিরাপত্তা", "Security"], ["OTP সীমা (NFR-19), role যাচাই, OWASP Top 10, secret scan, dependency scan", "OTP limits (NFR-19), role checks, OWASP Top 10, secret and dependency scan"], ["checklist + Blocks SAST/SCA রিপোর্ট", "Checklist + Blocks SAST/SCA reports"], ["প্রতিটা production release-এর আগে", "Before every production release"], "Tech Lead"],
    [["Pilot (UAT)", "Pilot (UAT)"], ["আসল স্টুডিওতে ২ সপ্তাহ; মাইলস্টোনের exit criteria", "Two weeks in a real studio; milestone exit criteria"], ["মালিকের সই", "Owner sign-off"], ["প্রতিটা মাইলস্টোনের শেষে", "End of each milestone"], ["PO + মালিক", "PO + owner"]]
  ],
  devices: [
    [["কম দামি Android ফোন (২ GB RAM)", "Low-end Android phone (2 GB RAM)"], ["Chrome", "Chrome"], ["রিসেপশন, ক্লায়েন্ট", "Desk, clients"], ["অবশ্যই", "Must"]],
    [["মাঝারি Android ফোন", "Mid-range Android phone"], ["Chrome", "Chrome"], ["মালিক, instructor, ক্লায়েন্ট", "Owner, instructor, clients"], ["অবশ্যই", "Must"]],
    [["iPhone", "iPhone"], ["Safari", "Safari"], ["মালিক, ক্লায়েন্ট", "Owner, clients"], ["অবশ্যই", "Must"]],
    [["কাউন্টারের Windows কম্পিউটার/ল্যাপটপ", "Desk Windows PC/laptop"], ["Chrome, Edge", "Chrome, Edge"], ["রিসেপশন, মালিক", "Desk, owner"], ["অবশ্যই", "Must"]],
    [["Mac", "Mac"], ["Safari, Chrome", "Safari, Chrome"], ["মালিক", "Owner"], ["ভালো হয়", "Should"]]
  ],
  severity: [
    // [level, meaning, fix time, release]
    ["S1", ["টাকা ভুল, অন্য স্টুডিওর ডেটা দেখা যায়, বা চেক-ইন/টাকা নেওয়া পুরো বন্ধ", "Wrong money, cross-studio data visible, or check-in/payment fully blocked"], ["৪ ঘণ্টার মধ্যে hotfix", "Hotfix within 4 hours"], ["release আটকাবে", "Blocks release"]],
    ["S2", ["বড় ফিচার কাজ করে না, কিন্তু অন্য উপায় আছে", "A main feature fails but a workaround exists"], ["২ কাজের দিন", "2 working days"], ["release আটকাবে", "Blocks release"]],
    ["S3", ["ছোট ভুল, কাজ চলে", "Minor fault, work continues"], ["পরের release", "Next release"], ["আটকাবে না", "Does not block"]],
    ["S4", ["দেখতে খারাপ, লেখার ভুল", "Cosmetic or copy issue"], ["সময় পেলে", "When time allows"], ["আটকাবে না", "Does not block"]]
  ],
  qualityGate: [
    ["S1 বা S2 খোলা নেই", "No open S1 or S2 defects"],
    ["মাইলস্টোনের প্রতিটা acceptance criterion-এর স্বয়ংক্রিয় টেস্ট পাস", "Automated tests pass for every acceptance criterion in the milestone"],
    ["ডেটা আলাদা থাকার টেস্ট পাস (একটা ফাঁকও না)", "Tenant-isolation test passes with zero leaks"],
    ["গতি আর নিরাপত্তার পরীক্ষা পাস", "Performance and security checks pass"],
    ["Pilot মালিকের সই আর মাইলস্টোনের exit criteria পূরণ", "Pilot owner signs off and milestone exit criteria are met"]
  ],

  environments: [
    // [env, purpose, data, status]
    ["Dev", ["developer-এর কাজ ও টেস্ট", "Development and tests"], ["শুধু বানানো ডেমো ডেটা", "Demo data only"], ["আছে (dfeepq.slsblx.com)", "Exists (dfeepq.slsblx.com)"]],
    ["Staging", ["release-এর আগে শেষ পরীক্ষা, pilot-এর মহড়া, demo", "Final check before release, pilot rehearsal, demos"], ["ডেমো ডেটা; আসল মেম্বারের ডেটা কখনো না", "Demo data; never real member data"], ["M1 pilot-এর আগে বানাতে হবে (OI-15)", "To create before the M1 pilot (OI-15)"]],
    ["Production", ["আসল স্টুডিও", "Live studios"], ["আসল ডেটা; শুধু অনুমতিপ্রাপ্ত মানুষ", "Real data; authorised people only"], ["M1 pilot-এর আগে বানাতে হবে (OI-15)", "To create before the M1 pilot (OI-15)"]]
  ],
  releaseRules: [
    ["সংস্করণ: M1 = 1.0, M2 = 1.1, M3 = 1.2; মাঝের ঠিক করা 1.0.1, 1.0.2…", "Versions: M1 = 1.0, M2 = 1.1, M3 = 1.2; fixes in between 1.0.1, 1.0.2…"],
    ["আগে staging, তারপর production; production-এ release দুপুর ২টা–৪টা বা রাত ১০টার পরে, ভিড়ের সময় না।", "Staging first, then production; production releases 14:00–16:00 or after 22:00, never at peak hours."],
    ["ফিরে যাওয়া: আগের build আবার deploy (blocks release deploy)। Schema বদল সবসময় পেছনে-চলে এমনভাবে (নতুন field ঐচ্ছিক)।", "Rollback: redeploy the previous build. Schema changes are always backward compatible (new fields optional)."],
    ["নতুন ফিচার আগে শুধু pilot স্টুডিওর জন্য চালু (স্টুডিও সেটিংসে flag), তারপর সবার জন্য।", "New features switch on for pilot studios first (studio-level flag), then for everyone."],
    ["প্রতিটা release-এর বাংলা “কী নতুন” নোট মালিকদের কাছে; history.md-তে লেখা।", "Each release gets a Bangla “What's new” note for owners and an entry in history.md."]
  ],
  rollout: [
    // [phase, who, length, exit]
    [["Pilot ১ (M1 শেষে)", "Pilot 1 (end of M1)"], ["১টা জিম", "1 gym"], ["২ সপ্তাহ", "2 weeks"], ["M1 exit criteria, মালিকের সই, কোনো S1/S2 নেই", "M1 exit criteria, owner sign-off, no S1/S2"]],
    [["Pilot ২", "Pilot 2"], ["৩টা জিম (ভিন্ন এলাকা ও আকার)", "3 gyms (different areas and sizes)"], ["৪ সপ্তাহ", "4 weeks"], ["৩ জনের ২ জন টাকা দিয়ে চালাতে রাজি (H-02)", "2 of 3 agree to pay (H-02)"]],
    [["Early access (M2 সহ)", "Early access (with M2)"], ["১০টা স্টুডিও, অন্তত ২টা ক্লাস স্টুডিও", "10 studios, at least 2 class studios"], ["৬–৮ সপ্তাহ", "6–8 weeks"], ["K-01…K-13 মাপা শুরু; churn ১০%-এর নিচে", "KPIs K-01…K-13 measured; churn under 10%"]],
    [["সবার জন্য চালু", "General launch"], ["খোলা দাম, নিজে sign-up, ১৪ দিন ফ্রি", "Public price, self sign-up, 14-day trial"], ["চলমান", "Ongoing"], ["Backlog থেকে পরের কাজ বাছাই", "Next work chosen from the backlog"]]
  ],
  onboarding: [
    ["দিন ০: মালিক ফোনে sign-up → সেটআপের প্রশ্ন → পাসের দাম (১৫ মিনিট)", "Day 0: owner signs up on phone → setup questions → pass prices (15 minutes)"],
    ["Excel টেমপ্লেটে মেম্বার আনা; খাতা থেকে হলে আমরা ফ্রিতে তুলে দিই (চালুর সেবা)", "Import members via the Excel template; from a paper register we do it free (assisted import)"],
    ["স্টাফকে ফোনে আমন্ত্রণ; রিসেপশনকে ১০ মিনিটের শেখানো (H-03); M3 থেকে অনুশীলন মোড", "Invite staff by phone; 10-minute desk training (H-03); practice mode from M3"],
    ["প্রথম দিন pilot-এ আমরা সাথে থাকি; প্রথম সপ্তাহে প্রতিদিন একবার WhatsApp-এ খোঁজ", "During pilots we are on site on day one and check in daily on WhatsApp in week one"]
  ],
  support: [
    // [item, rule]
    [["কোথায়", "Channels"], ["WhatsApp আর ফোন (app-এর “সাহায্য” বোতাম থেকে)", "WhatsApp and phone (from the in-app Help button)"]],
    [["কখন", "Hours"], ["প্রতিদিন সকাল ৭টা–রাত ১০টা (জিম ভোরে খোলে) — প্রস্তাব", "Daily 07:00–22:00 (gyms open early) — proposed"]],
    [["কত দ্রুত উত্তর", "Response time"], ["S1: ৩০ মিনিট · S2: ৪ ঘণ্টা · S3/S4: পরের কাজের দিন", "S1: 30 minutes · S2: 4 hours · S3/S4: next working day"]],
    [["ডেটায় ঢোকা", "Data access"], ["support শুধু মালিকের দেওয়া সময়ের জন্য স্টুডিওর ডেটা দেখতে পারে (grantSupportAccess); সব লগে থাকে", "Support sees a studio's data only for the window the owner grants (grantSupportAccess); all logged"]]
  ],
  monitoring: [
    ["Function-এর error হার আর ধীর উত্তর (p95)", "Function error rate and slow responses (p95)"],
    ["SMS না যাওয়ার হার; OTP না যাওয়া", "SMS failure rate; failed OTPs"],
    ["পেমেন্ট webhook ব্যর্থ বা gateway-র সাথে না মেলা", "Failed payment webhooks or gateway mismatches"],
    ["রাতের export হয়েছে কিনা", "Nightly export success"],
    ["app চালু আছে কিনা (প্রতি ৫ মিনিটে uptime check)", "Uptime check every 5 minutes"],
    ["কিছু ভুল হলে developer-এর ফোনে সতর্কতা", "Alerts go to the on-call developer's phone"]
  ],
  recovery: [
    [["সর্বোচ্চ কত ডেটা হারাতে পারে (RPO)", "Max data loss (RPO)"], ["≤ ২৪ ঘণ্টা আমাদের রাতের export দিয়ে নিশ্চিত (NFR-12); Blocks-এর নিজের backup আরও ভালো হতে পারে — জানতে হবে (OI-11)", "≤ 24 hours, guaranteed by our nightly export (NFR-12); Blocks platform backups may be better — confirm (OI-11)"]],
    [["কত দ্রুত আবার চালু (RTO)", "Time to restore (RTO)"], ["≤ ৮ ঘণ্টা (লক্ষ্য)", "≤ 8 hours (target)"]],
    [["মহড়া", "Drill"], ["প্রতি ৩ মাসে একবার backup থেকে staging-এ ফিরিয়ে দেখা", "Restore a backup into staging every quarter"]],
    [["বিপদ হলে", "Incidents"], ["১ ঘণ্টার মধ্যে আক্রান্ত স্টুডিওকে SMS/WhatsApp; ঠিক হলে কী হয়েছিল তার ছোট নোট; তথ্য ফাঁস হলে ৭২ ঘণ্টার নিয়ম (§{privacy})", "Tell affected studios within 1 hour by SMS/WhatsApp; a short post-incident note; 72-hour rule for data breaches (§{privacy})"]]
  ],
  gtm: [
    ["Facebook-এ জিম মালিকদের গ্রুপ আর জিমের পেজে বাংলা ভিডিও", "Bangla videos in gym-owner Facebook groups and gym pages"],
    ["ঢাকার এলাকা ধরে সরাসরি দেখা (মিরপুর, উত্তরা, ধানমন্ডি, মোহাম্মদপুর)", "Direct visits by Dhaka area (Mirpur, Uttara, Dhanmondi, Mohammadpur)"],
    ["জিমের যন্ত্রপাতি বিক্রেতা আর ট্রেনারদের সাথে partner হওয়া", "Partnerships with gym-equipment sellers and trainers"],
    ["মালিক অন্য মালিক আনলে দুজনেরই ১ মাস ফ্রি — প্রস্তাব", "Owner-refers-owner: one free month each — proposed"],
    ["Pilot জিমের আগে-পরের ফল (বাকি কমেছে, মেম্বার থেকেছে) দিয়ে গল্প", "Case stories from pilot gyms (dues down, members kept)"]
  ],

  raci: {
    roles: [["Product Owner", "Product Owner"], ["Tech Lead", "Tech Lead"], ["Developer", "Developer"], ["Design", "Design"], ["QA", "QA"], ["Pilot মালিক", "Pilot owner"]],
    rows: [
      [["requirement আর অগ্রাধিকার", "Requirements and priority"], ["A", "C", "I", "C", "I", "C"]],
      [["acceptance criteria", "Acceptance criteria"], ["A", "R", "C", "C", "R", "C"]],
      [["নকশা ও বাংলা লেখা", "Design and Bangla copy"], ["A", "I", "C", "R", "I", "C"]],
      [["architecture ও কোড", "Architecture and code"], ["I", "A", "R", "I", "C", "-"]],
      [["টেস্ট", "Testing"], ["I", "A", "R", "I", "R", "-"]],
      [["release ও rollback", "Release and rollback"], ["C", "A", "R", "I", "C", "I"]],
      [["pilot আর মাইলস্টোন শেষের সই", "Pilot and milestone sign-off"], ["A", "C", "I", "I", "C", "R"]],
      [["support ও বিপদ সামলানো", "Support and incidents"], ["A", "R", "R", "-", "C", "I"]],
      [["গোপনীয়তা, আইন, দাম", "Privacy, law and pricing"], ["A", "C", "I", "-", "-", "C"]]
    ]
  },

  openIssues: [
    ["OI-14", ["একই ফোনে পরিবারের কয়েকজন মেম্বার কীভাবে রাখব (শিশু, স্বামী-স্ত্রী)?", "How do several family members share one phone (children, couples)?"], ["pilot-এ দেখে ঠিক করা; আপাতত ফোন অনন্য", "Decide from pilot; phone stays unique for now"]],
    ["OI-15", ["Staging আর production Blocks project কে বানাবে, খরচ কে দেবে?", "Who creates and pays for the staging and production Blocks projects?"], ["SELISE-এর সাথে কথা; M1 pilot-এর আগে", "Agree with SELISE before the M1 pilot"]],
    ["OI-16", ["Support কে দেবে আর কোন সময়ে (সকাল ৭টা–রাত ১০টা প্রস্তাব)?", "Who staffs support and when (07:00–22:00 proposed)?"], ["Pilot ২-এর আগে ঠিক করা", "Decide before Pilot 2"]]
  ],

  review: [
    ["F-19", "m", ["বাইরের সার্ভিসের তালিকা নেই; কোনটা বন্ধ হলে app কী করবে লেখা নেই", "No list of external systems or what happens when one fails"], ["§{arch}.৫ সংযোগের টেবিল, প্রতিটার “বন্ধ হলে”", "§{arch}.5 integrations table with failure behaviour"], "fixed"],
    ["F-20", "m", ["মূল ডেটার সাধারণ ছবি নেই; PRD থেকে TDD-তে যাওয়া কঠিন", "No conceptual data model bridging PRD and TDD"], ["§{arch}.৬ মূল ডেটা", "§{arch}.6 key data"], "fixed"],
    ["F-21", "m", ["কোন SMS কখন, কাকে, কী লেখায় যাবে তার তালিকা নেই", "No message catalogue (trigger, recipient, wording)"], ["§{catalog}.১ ১৩টা বার্তা আর নিয়ম", "§{catalog}.1 thirteen messages and rules"], "fixed"],
    ["F-22", "l", ["রিপোর্ট আর পর্দার তালিকা নেই", "No report or screen inventory"], ["§{catalog}.২–৩", "§{catalog}.2–3"], "fixed"],
    ["F-23", "m", ["ভুল আর বিশেষ পরিস্থিতিতে কী হবে, ভুলের বার্তা কেমন হবে, তারিখ-টাকার ফরম্যাট লেখা নেই", "Edge cases, error wording and formats unspecified"], ["§{edge}: ১৮টা পরিস্থিতি, বার্তার উদাহরণ, ফরম্যাট", "§{edge}: 18 edge cases, error copy, formats"], "fixed"],
    ["F-24", "m", ["টেস্টের পরিকল্পনা, কোন ফোনে টেস্ট, ভুলের মাত্রা নেই", "No test strategy, device matrix or defect severity"], ["§{qa}", "§{qa}"], "fixed"],
    ["F-25", "h", ["release, rollout, support, backup আর বিপদের পরিকল্পনা নেই — টাকার ডেটার জন্য ঝুঁকি", "No release, rollout, support, backup or incident plan — risky for financial data"], ["§{ops}; OI-15, OI-16", "§{ops}; OI-15, OI-16"], "fixed"],
    ["F-26", "l", ["কে কী করবে (RACI) লেখা নেই", "No RACI"], ["§{wow}.৩", "§{wow}.3"], "fixed"],
    ["F-27", "l", ["TDD-তে PRD-র পুরোনো অধ্যায় আর story নম্বর", "TDD referenced stale PRD sections and story IDs"], ["PS-TDD-001 v2.1-এ ঠিক", "Fixed in PS-TDD-001 v2.1"], "fixed"],
    ["F-28", "l", ["রিভিউয়ার কীভাবে বুঝবেন কিছু বাদ পড়েনি?", "How does a reviewer see nothing is missing?"], ["পরিশিষ্ট E: পূর্ণতার checklist", "Appendix E: completeness checklist"], "fixed"]
  ]
};
