import { describe, expect, it } from "vitest";
import { cashClose, checkBackdate, checkInstalment, checkMethod, counterText, decideCheckIn, planFreeze, planRefund, priceUpgrade, localDay, localTime, nextReceiptNo, outsideHours, passAfterVoid, passDates, priceSale, voidReasonOk } from "./index.js";

const NOW = Date.parse("2026-11-24T06:00:00Z");
const monthly = { price: 1500, admissionFee: 1000, isIntroOffer: false, durationDays: 30 };

describe("receipt numbers (FR-PAY-06)", () => {
  it("continues after the highest number", () => {
    expect(nextReceiptNo(["R-000009", "R-000123", null, "X"])).toBe("R-000124");
    expect(nextReceiptNo([])).toBe("R-000001");
  });
});

describe("pricing a sale", () => {
  it("adds the admission fee on the first pass only (FR-PAS-02)", () => {
    expect(priceSale({ passType: monthly, memberPasses: [], amount: 2500, now: NOW })).toMatchObject({ ok: true, total: 2500, admission: 1000, due: 0 });
    expect(priceSale({ passType: monthly, memberPasses: [{ status: "expired" }], amount: 1500, now: NOW })).toMatchObject({ ok: true, total: 1500, admission: 0 });
  });

  it("lets the front desk waive the fee with a reason, and says so", () => {
    expect(priceSale({ passType: monthly, memberPasses: [], amount: 1500, waiveReason: "Ramadan offer", now: NOW })).toMatchObject({ ok: true, total: 1500, waived: true });
  });

  it("sells an intro offer only to someone who never had a pass (FR-PAS-03)", () => {
    const intro = { ...monthly, isIntroOffer: true, admissionFee: 0, price: 500 };
    expect(priceSale({ passType: intro, memberPasses: [], amount: 500, now: NOW }).ok).toBe(true);
    expect(priceSale({ passType: intro, memberPasses: [{ status: "active" }], amount: 500, now: NOW })).toMatchObject({ ok: false, error: "intro_not_allowed" });
    expect(priceSale({ passType: intro, memberPasses: [{ status: "voided" }], amount: 500, now: NOW }).ok).toBe(true);
  });

  it("takes part of the money with a promised date for the rest (FR-GROW-01)", () => {
    const pass3000 = { ...monthly, price: 3000, admissionFee: 0 };
    expect(priceSale({ passType: pass3000, memberPasses: [], amount: 1500, promisedDate: "2026-12-01", now: NOW })).toMatchObject({ ok: true, due: 1500 });
    expect(priceSale({ passType: pass3000, memberPasses: [], amount: 1500, now: NOW })).toMatchObject({ ok: false, error: "promise_needed" });
    expect(priceSale({ passType: pass3000, memberPasses: [], amount: 3500, now: NOW })).toMatchObject({ ok: false, error: "bad_amount" });
    expect(priceSale({ passType: pass3000, memberPasses: [], amount: 0, now: NOW }).error).toBe("bad_amount");
  });
});

describe("pass dates", () => {
  it("starts now when nothing is running, and runs for the pass length", () => {
    const d = passDates({ durationDays: 30, memberPasses: [], now: NOW });
    expect(d.startDate).toBe("2026-11-24T06:00:00.000Z");
    expect(d.endDate).toBe("2026-12-24T06:00:00.000Z");
  });

  it("starts a renewal after the running pass, so no paid day is lost", () => {
    const d = passDates({ durationDays: 30, memberPasses: [{ status: "active", endDate: "2026-11-30T00:00:00.000Z" }], now: NOW });
    expect(d.startDate).toBe("2026-11-30T00:00:01.000Z");
  });
});

describe("instalments (FR-GROW-01)", () => {
  it("takes 1..due and wants a new promised date while money is left", () => {
    expect(checkInstalment({ due: 1500, amount: 1500, now: NOW })).toEqual({ ok: true, left: 0 });
    expect(checkInstalment({ due: 1500, amount: 500, now: NOW })).toMatchObject({ ok: false, error: "promise_needed" });
    expect(checkInstalment({ due: 1500, amount: 500, promisedDate: "2026-12-10", now: NOW })).toEqual({ ok: true, left: 1000 });
    expect(checkInstalment({ due: 1500, amount: 2000, now: NOW }).error).toBe("bad_amount");
    expect(checkInstalment({ due: 0, amount: 100, now: NOW }).error).toBe("nothing_due");
  });
});

describe("voids (FR-SAFE-02, FR-PAY-05)", () => {
  it("puts the voided money back as due and needs a reason", () => {
    expect(passAfterVoid({ paid: 2500, due: 0 }, 2500)).toEqual({ paid: 0, due: 2500 });
    expect(passAfterVoid({ paid: 1500, due: 1000 }, 1500)).toEqual({ paid: 0, due: 2500 });
    expect(voidReasonOk("Wrong member")).toBe(true);
    expect(voidReasonOk("  ")).toBe(false);
  });
});

describe("check-in at the desk (FR-CHK-02, FR-CHK-04)", () => {
  const day = (n) => new Date(NOW + n * 86_400_000).toISOString();
  const monthlyPass = { itemId: "p1", kind: "time", startDate: day(-10), endDate: day(20), visitsLeft: 0, status: "active" };

  it("lets a member with a running pass in, once a day", () => {
    expect(decideCheckIn({ passes: [monthlyPass], visitsToday: [], graceDays: 3, now: NOW })).toMatchObject({ result: "ok", pass: { itemId: "p1" } });
    expect(decideCheckIn({ passes: [monthlyPass], visitsToday: [{ at: day(-0.1) }, { at: day(-0.2) }], graceDays: 3, now: NOW })).toEqual({ result: "already", at: day(-0.2) });
  });

  it("lets them in with a warning inside the grace days, then blocks (BR-16)", () => {
    const ended = { ...monthlyPass, startDate: day(-32), endDate: day(-2) };
    expect(decideCheckIn({ passes: [ended], visitsToday: [], graceDays: 3, now: NOW })).toMatchObject({ result: "grace", daysOver: 2, graceLeft: 1 });
    expect(decideCheckIn({ passes: [ended], visitsToday: [], graceDays: 1, now: NOW })).toMatchObject({ result: "blocked", reason: "expired", daysOver: 2 });
  });

  it("blocks a visits pass with no visits left, and someone with no pass", () => {
    expect(decideCheckIn({ passes: [{ ...monthlyPass, kind: "visits", visitsLeft: 0 }], visitsToday: [], graceDays: 3, now: NOW })).toMatchObject({ result: "blocked", reason: "no_visits" });
    expect(decideCheckIn({ passes: [{ ...monthlyPass, status: "voided" }], visitsToday: [], graceDays: 3, now: NOW })).toEqual({ result: "blocked", reason: "no_pass" });
  });

  it("knows the studio's opening hours", () => {
    expect(localTime("2026-11-24T00:30:00Z", "Asia/Dhaka")).toBe("06:30");
    expect(localDay("2026-11-24T20:00:00Z", "Asia/Dhaka")).toBe("2026-11-25");
    expect(outsideHours("05:59", "06:00", "22:00")).toBe(true);
    expect(outsideHours("06:00", "06:00", "22:00")).toBe(false);
    expect(outsideHours("23:00", "", "")).toBe(false);
  });
});

describe("closing the day's cash (FR-PAY-04, BR-13)", () => {
  const payments = [
    { itemId: "a", receivedByStaffId: "me", amount: 1500, status: "paid", cashDayId: "" },
    { itemId: "b", receivedByStaffId: "me", amount: 500, status: "voided", cashDayId: "" },
    { itemId: "c", receivedByStaffId: "me", amount: 700, status: "paid", cashDayId: "old" },
    { itemId: "d", receivedByStaffId: "other", amount: 900, status: "paid", cashDayId: "" },
    { itemId: "e", receivedByStaffId: "me", amount: 1000, status: "paid", cashDayId: "" }
  ];

  it("expects my paid, not yet closed payments only", () => {
    const close = cashClose({ payments, staffId: "me", counted: 2500 });
    expect(close).toMatchObject({ ok: true, expected: 2500, difference: 0 });
    expect(close.open.map((p) => p.itemId)).toEqual(["a", "e"]);
  });

  it("needs a reason when the count doesn't match", () => {
    expect(cashClose({ payments, staffId: "me", counted: 2000 })).toMatchObject({ ok: false, error: "reason_needed", difference: -500 });
    expect(cashClose({ payments, staffId: "me", counted: 2000, note: "Gave change twice" })).toMatchObject({ ok: true, difference: -500 });
    expect(cashClose({ payments, staffId: "me", counted: -1 })).toMatchObject({ ok: false, error: "bad_amount" });
  });
});

describe("counter emails (FR-PAY-03, FR-SAFE-02, BR-13)", () => {
  it("writes a receipt, with what is still due", () => {
    const text = counterText("receipt", { studio: "Flow", member: "Farhana", pass: "Monthly", receiptNo: "R-000007", amount: 500, due: 500, promised: "3 December 2026", endDate: "23 December 2026" });
    expect(text.subject).toBe("Flow: receipt R-000007");
    expect(text.message).toBe("We received BDT 500 cash for your Monthly. Receipt R-000007. Still due: BDT 500, by 3 December 2026. Your pass runs until 23 December 2026.");
    expect(counterText("receipt", { studio: "Flow", member: "K", pass: "Monthly", receiptNo: "R-1", amount: 1500, due: 0 }).message).toContain("Fully paid");
  });

  it("tells the owner about a void and a cash difference", () => {
    expect(counterText("void-alert", { studio: "Flow", staff: "Rafi", receiptNo: "R-000004", amount: 500, member: "Farhana", reason: "typo" }).message).toBe("Rafi voided receipt R-000004 (BDT 500) for Farhana. Reason: typo");
    expect(counterText("cash-alert", { studio: "Flow", staff: "Rafi", difference: -100, expected: 5000, counted: 4900, note: "change" }).message).toContain("short by BDT 100");
  });
});

describe("freeze (FR-PAS-04)", () => {
  const day = (n) => new Date(NOW + n * 86_400_000).toISOString();
  const pass = { itemId: "p1", startDate: day(-10), endDate: day(20), status: "active", frozenDays: 0 };
  const type = { allowFreeze: true, maxFreezeDays: 15, freezeFee: 200 };

  it("moves the end date by the frozen days and charges the fee", () => {
    const plan = planFreeze({ pass, passType: type, days: 10, now: NOW });
    expect(plan).toMatchObject({ ok: true, fee: 200, after: { endDate: day(30), frozenUntil: day(10), frozenDays: 10 } });
  });

  it("keeps to the pass type's rules", () => {
    expect(planFreeze({ pass, passType: { ...type, allowFreeze: false }, days: 5, now: NOW })).toMatchObject({ error: "freeze_not_allowed" });
    expect(planFreeze({ pass: { ...pass, frozenDays: 10 }, passType: type, days: 6, now: NOW })).toMatchObject({ error: "bad_days", left: 5 });
    expect(planFreeze({ pass: { ...pass, frozenUntil: day(2) }, passType: type, days: 2, now: NOW })).toMatchObject({ error: "already_frozen" });
    expect(planFreeze({ pass: { ...pass, endDate: day(-1) }, passType: type, days: 2, now: NOW })).toMatchObject({ error: "not_running" });
  });

  it("blocks check-in during the freeze, and lets them in after it", () => {
    const frozen = { ...pass, kind: "time", frozenFrom: day(-1), frozenUntil: day(3) };
    expect(decideCheckIn({ passes: [frozen], visitsToday: [], graceDays: 3, now: NOW })).toMatchObject({ result: "blocked", reason: "frozen", frozenUntil: day(3) });
    expect(decideCheckIn({ passes: [{ ...frozen, frozenUntil: day(-0.5) }], visitsToday: [], graceDays: 3, now: NOW })).toMatchObject({ result: "ok" });
  });
});

describe("refund (FR-PAY-05)", () => {
  const pass = { paid: 1500, due: 500, status: "active", endDate: "2026-12-24T00:00:00Z" };

  it("needs a reason and never pays back more than was paid", () => {
    expect(planRefund({ pass, amount: 500, reason: "", now: NOW })).toMatchObject({ ok: false, error: "reason_needed" });
    expect(planRefund({ pass, amount: 2000, reason: "moving away", now: NOW })).toMatchObject({ ok: false, error: "bad_amount", max: 1500 });
    expect(planRefund({ pass, amount: 500, reason: "moving away", now: NOW })).toEqual({ ok: true, after: { paid: 1000 } });
  });

  it("can end the pass today, clearing what was due; a cancelled pass doesn't let them in", () => {
    const plan = planRefund({ pass, amount: 1500, reason: "moving away", endPass: true, now: NOW });
    expect(plan.after).toEqual({ paid: 0, status: "cancelled", endDate: new Date(NOW).toISOString(), due: 0, promisedDate: null });
    expect(decideCheckIn({ passes: [{ ...pass, ...plan.after, kind: "time", startDate: "2026-11-01T00:00:00Z" }], visitsToday: [], graceDays: 3, now: NOW + 1000 })).toEqual({ result: "blocked", reason: "no_pass" });
  });
});

describe("upgrade (FR-PAS-04)", () => {
  const day = (n) => new Date(NOW + n * 86_400_000).toISOString();
  const monthly = { itemId: "t1", kind: "time", price: 1500, durationDays: 30 };
  const premium = { itemId: "t2", kind: "time", price: 2400, durationDays: 30 };
  const pass = { passTypeId: "t1", startDate: day(-10), endDate: day(20), status: "active" };

  it("charges only the difference for the days left", () => {
    // (80 − 50) per day × 20 days = ৳600
    expect(priceUpgrade({ pass, oldType: monthly, newType: premium, now: NOW })).toEqual({ ok: true, daysLeft: 20, charge: 600 });
  });

  it("only moves up, between running time passes", () => {
    expect(priceUpgrade({ pass: { ...pass, passTypeId: "t2" }, oldType: premium, newType: monthly, now: NOW })).toMatchObject({ error: "not_upgrade" });
    expect(priceUpgrade({ pass, oldType: monthly, newType: { ...premium, kind: "visits" }, now: NOW })).toMatchObject({ error: "time_only" });
    expect(priceUpgrade({ pass, oldType: monthly, newType: { ...premium, isIntroOffer: true }, now: NOW })).toMatchObject({ error: "no_pass" });
    expect(priceUpgrade({ pass: { ...pass, frozenUntil: day(3) }, oldType: monthly, newType: premium, now: NOW })).toMatchObject({ error: "not_running" });
    expect(priceUpgrade({ pass: { ...pass, endDate: day(-1) }, oldType: monthly, newType: premium, now: NOW })).toMatchObject({ error: "not_running" });
  });
});

describe("back-dated entry (FR-PAY-08)", () => {
  const ago = (days) => new Date(NOW - days * 86_400_000).toISOString();

  it("takes paper records up to 3 days back, marked back-dated", () => {
    expect(checkBackdate({ at: undefined, now: NOW, isOwner: false })).toEqual({ ok: true, at: NOW, backdated: false });
    expect(checkBackdate({ at: ago(2), now: NOW, isOwner: false })).toEqual({ ok: true, at: NOW - 2 * 86_400_000, backdated: true });
  });

  it("lets only the owner go further back, never into the future", () => {
    expect(checkBackdate({ at: ago(5), now: NOW, isOwner: false })).toEqual({ ok: false, error: "backdate_owner_only" });
    expect(checkBackdate({ at: ago(5), now: NOW, isOwner: true })).toMatchObject({ ok: true, backdated: true });
    expect(checkBackdate({ at: ago(61), now: NOW, isOwner: true })).toEqual({ ok: false, error: "too_old" });
    expect(checkBackdate({ at: ago(-1), now: NOW, isOwner: true })).toEqual({ ok: false, error: "future_date" });
    expect(checkBackdate({ at: "yesterday", now: NOW, isOwner: true })).toEqual({ ok: false, error: "bad_date" });
  });
});

describe("payment methods and TrxID (FR-PAY-01, FR-SAFE-03)", () => {
  it("needs a TrxID for wallets, kept in capitals", () => {
    expect(checkMethod({ method: "cash" })).toEqual({ ok: true, method: "cash", trxId: "" });
    expect(checkMethod({ method: "bKash", trxId: " 9ab3cd71ef " })).toEqual({ ok: true, method: "bkash", trxId: "9AB3CD71EF" });
    expect(checkMethod({ method: "nagad" })).toEqual({ ok: false, error: "trx_needed" });
    expect(checkMethod({ method: "rocket", trxId: "12-34" })).toEqual({ ok: false, error: "trx_bad" });
    expect(checkMethod({ method: "card", trxId: "" })).toEqual({ ok: true, method: "card", trxId: "" });
    expect(checkMethod({ method: "cheque" })).toEqual({ ok: false, error: "bad_method" });
  });

  it("counts only cash in the cash close", () => {
    const rows = [
      { receivedByStaffId: "me", amount: 1500, status: "paid", cashDayId: "", method: "cash" },
      { receivedByStaffId: "me", amount: 2000, status: "paid", cashDayId: "", method: "bkash" }
    ];
    expect(cashClose({ payments: rows, staffId: "me", counted: 1500 })).toMatchObject({ ok: true, expected: 1500, difference: 0 });
  });

  it("names the method on the receipt", () => {
    expect(counterText("receipt", { studio: "Flow", member: "K", pass: "Monthly", receiptNo: "R-9", amount: 1500, due: 0, method: "bkash", trxId: "9AB3CD71EF" }).message).toContain("by bKash (TrxID 9AB3CD71EF)");
  });
});
