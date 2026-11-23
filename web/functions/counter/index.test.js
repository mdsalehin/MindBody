import { describe, expect, it } from "vitest";
import { checkInstalment, nextReceiptNo, passAfterVoid, passDates, priceSale, voidReasonOk } from "./index.js";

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
