// Bangladesh market research (Nov 2026) and pricing for PRD v4. Pairs are [bn, en].
// Facts come from public sources listed in `sources`; vendor claims are marked as claims.
module.exports = {
  facts: [
    [["ঢাকায় জিম", "Gyms in Dhaka"], ["প্রায় ৫০০+ (করোনার পরে ~১০০ বন্ধ)", "About 500+ (~100 closed after the pandemic)"], "TBS, 2023"],
    [["সারা দেশে “জিম ও স্টুডিও” অবস্থান", "“Gym & studio” locations nationwide"], ["৩,৮৪০ (ধরন মেশানো, সর্বোচ্চ হিসাব)", "3,840 (mixed categories, upper bound)"], "XMap, 2026"],
    [["মাসিক ফি", "Monthly fees"], ["বাজেট ৳১,০০০–১,৫০০ · মাঝারি ও নারী জিম ৳২,০০০–৩,৭০০ · প্রিমিয়াম ৳২৫,০০০ পর্যন্ত", "Budget ৳1,000–1,500 · mid & women’s ৳2,000–3,700 · premium up to ৳25,000"], "TBS 2023, FE 2024, Expatistan 2026"],
    [["ভর্তি ফি", "Admission fee"], ["সাধারণত ৳৫০০–১,০০০; প্রায়ই মাফ বা অর্ধেক অফার; ৩/৬/১২ মাসের প্যাকেজ সাধারণ", "Usually ৳500–1,000, often waived or halved; 3/6/12-month packages common"], "TBS 2023, gym sites"],
    [["নতুন মেম্বার ছেড়ে যাওয়া", "New-member drop-out"], ["প্রথম ১–২ মাসে ৪০–৫০% (একজন ট্রেইনারের বক্তব্য, জরিপ না)", "40–50% within 1–2 months (one trainer’s statement, not a survey)"], "TBS, 2023"],
    [["জিম ব্যবসার অবস্থা", "Gym economics"], ["বেশি জিম, লাভ কম; মাসিক খরচ ৳১–৫ লাখ", "Oversupply, thin profits; running cost ৳1–5 lakh/month"], "TBS, 2023"],
    [["নারী জিম", "Women’s gyms"], ["জনপ্রিয়তা বাড়ছে; আলাদা অংশ বা সময় ছাড়া অনেক নারী জিমে যান না", "Growing; many women avoid gyms without a separate section or hours"], "FE 2024, TBS 2023"],
    [["মোবাইলে টাকা", "Mobile money"], ["লেনদেনের ভাগ: bKash ~৭০–৭৫%, Nagad ~১৮–২০%, Rocket ~৮–১০% (শিল্পের অনুমান)", "Transaction share: bKash ~70–75%, Nagad ~18–20%, Rocket ~8–10% (industry estimate)"], "Industry estimates, 2026"],
    [["কীভাবে হিসাব রাখে", "How gyms track today"], ["খাতা, WhatsApp-এ টাকার ছবি; ~২৫০ মেম্বারের পরে ভেঙে পড়ে (বিক্রেতার blog)", "Paper registers, WhatsApp payment screenshots; breaks down near 250 members (vendor blog)"], "Geekssort, 2026"],
    [["Fingerprint মেশিন", "Fingerprint devices"], ["ZKTeco ব্যাপক; দাম ৳৬,৫০০–১৭,৮০০", "ZKTeco widespread; ৳6,500–17,800"], "StarTech, Digimark, 2026"],
    [["স্মার্টফোন ও Android", "Smartphones & Android"], ["৭৫% পরিবারে স্মার্টফোন; মোবাইল ওয়েবে Android ~৯১%; গড় গতি ~৪৩ Mbps", "75% of households own a smartphone; Android ~91% of mobile web; ~43 Mbps average"], "BBS 2026, StatCounter 2026, World Bank 2026"]
  ],
  local: [
    ["GYM Master (Mysoftheaven)", ["দাম প্রকাশ নেই", "No public price"], ["সদস্য, নবায়ন, SMS (দাবি)", "Members, renewals, SMS (claimed)"], ["অনেক পণ্যের একটা; গভীরতা অজানা", "One product among many; depth unknown"]],
    ["Fitssort (Geekssort)", ["দাম প্রকাশ নেই", "No public price"], ["bKash/Nagad/Rocket, fingerprint/QR, একাধিক শাখা (দাবি)", "bKash/Nagad/Rocket, fingerprint/QR, multi-branch (claimed)"], ["শুধু নিজের blog-এ তথ্য", "Only vendor’s own blog as source"]],
    ["Gym Assistant", ["দাম প্রকাশ নেই (ডেমোর পরে)", "No public price (after demo)"], ["বাংলা/ইংরেজি, wallet, মেয়াদ শেষে দরজা বন্ধ, app (দাবি)", "Bangla/English, wallets, auto-lock on expiry, apps (claimed)"], ["hardware বসানো বিক্রেতার হাতে; বিক্রি-নির্ভর", "Vendor-installed hardware; sales-led"]],
    ["W3 GYM (W3 Soft Net)", ["শুধু quote", "Quote only"], ["web, শাখা, আয়-খরচ (দাবি)", "Web, branches, income/expense (claimed)"], ["mobile wallet-এর উল্লেখ নেই", "No mobile wallets mentioned"]],
    ["DokanE POS – Gym", ["subscription, অঙ্ক নেই", "Subscription, no figures"], ["POS থেকে আসা জিম ফিচার", "Gym features on a retail POS"], ["জিমের জন্য বানানো না", "Not built for gyms"]],
    ["NGICON ERP", ["একবারে ৳৯৩,৫০০–৳৩,১১,১২৫ + মাসিক module ফি", "One-time ৳93,500–৳311,125 + monthly module fees"], ["POS, loyalty, SMS", "POS, loyalty, SMS"], ["দামি, user অনুযায়ী লাইসেন্স, সাধারণ ERP", "Expensive, per-user licence, generic ERP"]],
    [L2("সাধারণ desktop জিম software (BDStall/Bikroy)", "Generic desktop gym software (BDStall/Bikroy)"), ["একবারে ~৳১৫,০০০–৫০,০০০ (নিশ্চিত না)", "One-time ~৳15,000–50,000 (unconfirmed)"], ["চেক-ইন + হিসাবের খাতা", "Check-in + accounting ledger"], ["শুধু Windows, ফোনে না", "Windows only, not on phones"]]
  ],
  intl: [
    ["Mindbody", ["$৭৯+/মাস (USD)", "$79+/mo (USD)"], ["বাংলাদেশে পেমেন্ট সমর্থনের প্রমাণ নেই", "No evidence of Bangladesh payment support"]],
    ["Glofox", ["$৯৯+/মাস", "$99+/mo"], ["Stripe-নির্ভর; Stripe বাংলাদেশি ব্যবসা নেয় না", "Relies on Stripe; Stripe does not onboard Bangladeshi merchants"]],
    ["Vagaro", ["~$৩০ + স্টাফ প্রতি", "~$30 + per staff"], ["শুধু US, কানাডা, UK, অস্ট্রেলিয়া", "US, Canada, UK, Australia only"]],
    ["Zen Planner / Wellyx", ["$৭৯–২৯৯", "$79–299"], ["USD কার্ডে বাংলাদেশ ব্যাংকের সীমা; স্থানীয় wallet নেই", "Bangladesh Bank card limits; no local wallets"]]
  ],
  gaps: [
    ["কেউ BDT-তে খোলা মাসিক দাম দেখায় না — সবাই “ডেমো নিন / quote”", "Nobody shows a public monthly BDT price — all “book a demo / quote”"],
    ["নিজে sign up করে আজই চালু — কোনো স্থানীয় পণ্যে নেই; সবাই বিক্রয়কর্মী-নির্ভর", "Self-serve sign-up and same-day go-live — no local product offers it; all sales-led"],
    ["বিদেশি app বাংলাদেশে টাকা নিতে পারে না; স্থানীয় অনেকের wallet নেই", "Foreign tools cannot take Bangladeshi payments; many local tools lack wallets"],
    ["টাকা চুরি ঠেকানো (মোছা নিষেধ, বাতিলে SMS, TrxID) কেউ বিজ্ঞাপন দেয় না", "No one advertises cash-leak protection (no delete, void SMS, TrxID)"],
    ["নতুন মেম্বার ধরে রাখার স্বয়ংক্রিয় ব্যবস্থা নেই, অথচ ৪০–৫০% চলে যান", "No retention automation although 40–50% of new members leave"],
    ["নারী জিমের গোপনীয়তা (ছবি, নম্বর) আলাদা করে কেউ ভাবেনি", "Nobody designs for women-gym privacy (photos, numbers)"],
    ["২০২৬-এর তথ্য আইনের সম্মতি (biometric, ছবি) কেউ দেখায় না; সময়সীমা ~মে ২০২৭", "No one shows 2026 data-law consent (biometric, photos); deadline ~May 2027"],
    ["কম দামি Android-এ চলা হালকা web app, নেট গেলেও চলে — বিরল", "A light web app for cheap Android that survives outages — rare"]
  ],
  unique: [
    [["আজই চালু, বিক্রয়কর্মী ছাড়া", "Live today, no salesperson"], ["ফোন + OTP, ৬টা প্রশ্ন, Excel থেকে আনা; খোলা BDT দাম", "Phone + OTP, 6 questions, Excel import; public BDT price"], "FR-SAFE-08, FR-EASY-02, FR-BD-03"],
    [["টাকার হিসাব চুরি-রোধী", "Theft-proof cash"], ["পেমেন্ট মোছা যায় না, বাতিলে মালিককে SMS, TrxID দুইবার না, ক্যাশ মেলানো", "Payments never deleted, void SMS to owner, no duplicate TrxID, cash close"], "FR-SAFE-01…03, FR-PAY-04"],
    [["যে কেউ চালাতে পারে", "Anyone can use it"], ["বাংলা আগে, ৩ বোতাম, ফিরিয়ে আনা; প্রতি release-এ ৫ জন সাধারণ মানুষের পরীক্ষা", "Bangla first, 3 buttons, undo; every release tested with 5 ordinary people"], "§16, K-12"],
    [["বাংলাদেশের টাকায় আর নিয়মে", "Built for Bangladeshi money and rules"], ["নগদ, bKash, Nagad, Rocket, কিস্তি, ভর্তি ফি, রমজান, শুধু নারী", "Cash, bKash, Nagad, Rocket, instalments, admission fee, Ramadan, women-only"], "FR-PAY-01, FR-GROW-01, FR-BD-01, FR-SCH-06"],
    [["মেম্বার ধরে রাখে", "Keeps members"], ["৫ ভিজিটের পথ, হারিয়ে যাচ্ছেন তালিকা, এক ট্যাপে নবায়ন", "Road to 5, drifting list, one-tap renewal"], "FR-COM-03, FR-GROW-03, FR-GROW-04"],
    [["ভরসা আর গোপনীয়তা", "Trust & privacy"], ["তথ্য আইন মেনে সম্মতি, নম্বর লুকানো, আঙুলের ছাপ রাখি না, ফ্রিতে পুরো ডেটা export", "Data-law consent, masked numbers, no fingerprint templates, free full export"], "FR-SAFE-05, 06, 09, FR-REP-02"],
    [["সাধারণ থেকে অভিজ্ঞ — সবার জন্য", "From beginner to expert"], ["সহজ দেখায় ৫টা ঘর; বিস্তারিত দেখায় shortcut, ফিল্টার, একসাথে অনেকের কাজ", "Simple view with 5 fields; detailed view with shortcuts, filters, bulk actions"], "FR-EASY-11, FR-PRO-01…03"]
  ],
  // comparison: rows [feature, ps, localTypical, bestLocal, intl]; y yes, n no, p partial, u unknown
  compare: [
    [["খোলা BDT মাসিক দাম", "Public monthly BDT price"], "y", "n", "n", "n"],
    [["নিজে sign up, আজই চালু", "Self sign-up, live today"], "y", "n", "n", "p"],
    [["পুরো বাংলা", "Full Bangla"], "y", "u", "p", "n"],
    [["bKash / Nagad / Rocket", "bKash / Nagad / Rocket"], "y", "p", "y", "n"],
    [["কিস্তি আর বকেয়া", "Instalments & dues"], "y", "u", "u", "p"],
    [["পেমেন্ট মোছা নিষেধ + বাতিলে SMS", "No-delete payments + void SMS"], "y", "u", "u", "n"],
    [["Excel থেকে মেম্বার আনা", "Excel member import"], "y", "u", "u", "y"],
    [["নেট ছাড়া কাউন্টার (M3)", "Offline counter (M3)"], "y", "p", "u", "n"],
    [["নতুন মেম্বার ধরে রাখার ব্যবস্থা", "Retention automation"], "y", "n", "p", "y"],
    [["নারী জিমের গোপনীয়তা", "Women-gym privacy"], "y", "n", "n", "n"],
    [["তথ্য আইনের সম্মতি", "Data-law consent"], "y", "n", "n", "p"],
    [["ফ্রিতে পুরো ডেটা export", "Free full data export"], "y", "u", "u", "p"],
    [["বাংলাদেশে টাকা নিতে পারে", "Can take payments in Bangladesh"], "y", "y", "y", "n"]
  ],
  plans: [
    [["শুরু", "Starter"], ["৳১,৯৯০", "৳1,990"], ["১ শাখা, ১৫০ সক্রিয় মেম্বার পর্যন্ত, ২ স্টাফ, মাসে ৩০০ SMS", "1 branch, up to 150 active members, 2 staff, 300 SMS/month"]],
    [["সাধারণ", "Standard"], ["৳৩,৯৯০", "৳3,990"], ["১ শাখা, ৫০০ মেম্বার, সীমাহীন স্টাফ, মাসে ৬০০ SMS, ক্লাস বুকিং", "1 branch, 500 members, unlimited staff, 600 SMS/month, class booking"]],
    [["প্রো", "Pro"], ["৳৬,৯৯০", "৳6,990"], ["২ শাখা, সীমাহীন মেম্বার, মাসে ১,৫০০ SMS, বিস্তারিত রিপোর্ট", "2 branches, unlimited members, 1,500 SMS/month, detailed reports"]]
  ],
  planNotes: [
    ["সব প্ল্যানে সব মূল ফিচার; আলাদা add-on বিক্রি নেই। বছরে দিলে ২ মাস ফ্রি। ১৪ দিন ফ্রি ট্রায়াল।", "All core features in every plan; no add-ons. Annual = 2 months free. 14-day free trial."],
    ["বাড়তি SMS প্যাক: ৫০০ SMS ৳৩৫০। আমরা ফ্রিতে খাতা/Excel থেকে মেম্বার তুলে দিই (চালুর সেবা)।", "Extra SMS pack: 500 for ৳350. Free assisted import from paper/Excel."],
    ["৫০০ মেম্বার ও ৳২,৫০০ গড় ফির একটা জিমের মাসিক আয় ~৳১২.৫ লাখ; সাধারণ প্ল্যান তার ~০.৩%।", "A 500-member gym at ৳2,500 average earns ~৳12.5 lakh/month; Standard is ~0.3% of that."]
  ],
  // per-studio monthly cost on Standard; a = assumption
  cost: [
    [["SMS (৬০০টা, অর্ধেক বাংলা ২ ভাগে, ~৳০.৩৫/ভাগ)", "SMS (600, half Bangla at 2 segments, ~৳0.35/segment)"], 315, "sms.bd 2026"],
    [["OTP SMS (~১০০টা × ৳০.৬০ masking)", "OTP SMS (~100 × ৳0.60 masking)"], 60, "sms.bd 2026"],
    [["Blocks hosting, স্টোরেজ, function চালানো", "Blocks hosting, storage, function runs"], 500, "a"],
    [["Support (মাসে ~১ ঘণ্টা)", "Support (~1 hour/month)"], 300, "a"],
    [["আমাদের subscription-এর gateway ফি (২.৫%)", "Gateway fee on our subscription (2.5%)"], 100, "SSLCommerz 2026"],
    [["VAT (৫% ধরে; ১৫% হতে পারে — OI-10)", "VAT (5% assumed; may be 15% — OI-10)"], 200, "a"]
  ],
  privacy: [
    [["নাম, ফোন", "Name, phone"], ["ব্যক্তিগত", "Personal"], ["স্টাফ (Instructor শুধু শেষ ৩ সংখ্যা)", "Staff (Instructor sees last 3 digits)"], ["সক্রিয় থাকা পর্যন্ত + ২ বছর; অনুরোধে মোছা", "While active + 2 years; erasable on request"]],
    [["ছবি", "Photo"], ["ব্যক্তিগত, সম্মতি লাগে", "Personal, consent required"], ["শুধু স্টাফ; নারী শাখায় শুধু নারী স্টাফ (ঐচ্ছিক)", "Staff only; female staff only in women’s branches (optional)"], ["সম্মতি তুলে নিলে সাথে সাথে মোছা", "Deleted immediately when consent is withdrawn"]],
    [["স্বাস্থ্য বা আঘাতের নোট", "Health / injury notes"], ["সংবেদনশীল", "Sensitive"], ["এখন রাখা হয় না (Backlog); রাখলে আলাদা সম্মতি", "Not stored now (backlog); separate consent if added"], "—"],
    [["আঙুলের ছাপ", "Fingerprint"], ["সংবেদনশীল (biometric)", "Sensitive (biometric)"], ["কখনো রাখা হয় না; শুধু মেশিনের ID আর সময়", "Never stored; only device ID and time"], "—"],
    [["টাকার রেকর্ড", "Payment records"], ["আর্থিক", "Financial"], ["Owner, Front Desk (নিজের দিন)", "Owner, Front Desk (own day)"], ["আইন অনুযায়ী রাখা; মেম্বার মোছার পরেও অঙ্ক থাকে, নাম না", "Kept as required by law; amounts remain after member erasure, name does not"]],
    [["Audit log", "Audit log"], ["অভ্যন্তরীণ", "Internal"], ["শুধু Owner", "Owner only"], ["২ বছর, বদলানো যায় না", "2 years, immutable"]]
  ],
  sources: [
    "TBS 2023 — tbsnews.net/features/panorama/too-many-gyms-dhaka-hardly-any-profit-682598",
    "FE 2024 — thefinancialexpress.com.bd/lifestyle/others/top-5-affordable-womens-gyms-in-dhaka",
    "XMap 2026 — xmap.ai (sports & fitness locations in Bangladesh)",
    "sms.bd pricing 2026 — sms.bd/Pricing",
    "SSLCommerz pricing 2026 — sslcommerz.com/pricing",
    "Stripe/Glofox — support.glofox.com (Stripe countries); worldfirst.com Stripe South Asia guide",
    "NGICON — ngicon.com/bd/gym_parlour_erp_bd.php; Gym Assistant — gymassistant.xyz; Fitssort — geekssort.com",
    "Data law — thedailystar.net (PDP Ordinance 2025 key takeaways); dhakatribune.com (bills passed Apr 2026)",
    "VAT — bdadvocacy.com/guides/vat-rates-by-sector-bangladesh",
    "Devices — gs.statcounter.com (Bangladesh mobile OS); BBS 2026 via dhakatribune.com",
    "BTRC SMS rules — telerivet.com/blog/bangladesh-sms-compliance-btrc-masking"
  ]
};
function L2(bn, en) { return [bn, en]; }
