import { describe as group, expect, it } from "vitest";
import { describe, filterLog } from "./activityRules";
import type { LogRow } from "./activityRules";

const row = (action: string, before: unknown, after: unknown, at = "2026-11-24T05:00:00Z", actorStaffId = "s1"): LogRow =>
  ({ actorStaffId, action, entity: "Payment", entityId: "x", before: before ? JSON.stringify(before) : "", after: after ? JSON.stringify(after) : "", at });

group("activity sentences (FR-SAFE-01)", () => {
  it("reads before and after", () => {
    expect(describe(row("payment.voided", { amount: 500, receiptNo: "R-000004" }, { reason: "typo" }))).toEqual({ key: "activity.payment.voided", vars: { amount: 500, receipt: "R-000004", reason: "typo" } });
    expect(describe(row("cash.closed", null, { expected: 4500, counted: 4400, difference: -100, note: "change" })).key).toBe("activity.cash.closedDiff");
    expect(describe({ ...row("due.changed", null, null), before: "{bad", after: "" })).toEqual({ key: "activity.due.changed", vars: { from: 0, to: 0 } });
    expect(describe(row("something.new", null, null))).toEqual({ key: "activity.other", vars: { action: "something.new" } });
  });

  it("filters by day, person and kind, newest first", () => {
    const rows = [row("payment.taken", null, {}, "2026-11-24T05:00:00Z"), row("staff.invited", null, {}, "2026-11-24T06:00:00Z", "s2"), row("pass.sold", null, {}, "2026-11-23T05:00:00Z")];
    const day = (iso: string) => iso.slice(0, 10);
    expect(filterLog(rows, { day: "2026-11-24", staffId: "", kind: "all" }, day).map((r) => r.action)).toEqual(["staff.invited", "payment.taken"]);
    expect(filterLog(rows, { day: "", staffId: "s1", kind: "money" }, day).map((r) => r.action)).toEqual(["payment.taken", "pass.sold"]);
    expect(filterLog(rows, { day: "", staffId: "", kind: "staff" }, day)).toHaveLength(1);
  });
});
