import { describe, expect, it } from "vitest";
import { checkInvite, checkStatusChange, splitName } from "./index.js";

describe("checkInvite", () => {
  it("cleans a valid invite", () => {
    expect(checkInvite({ fullName: "  Rafi   Islam ", email: " Rafi@Example.COM ", role: "frontdesk" })).toEqual({
      ok: true,
      value: { fullName: "Rafi Islam", email: "rafi@example.com", role: "frontdesk", phone: "", canTeach: false }
    });
  });

  it("makes every instructor a teacher", () => {
    expect(checkInvite({ fullName: "Mou", email: "mou@example.com", role: "instructor", canTeach: false }).value?.canTeach).toBe(true);
  });

  it("refuses bad names, emails and roles", () => {
    expect(checkInvite({ fullName: "A", email: "a@b.co", role: "frontdesk" })).toEqual({ ok: false, error: "bad_name" });
    expect(checkInvite({ fullName: "Abc", email: "not-an-email", role: "frontdesk" })).toEqual({ ok: false, error: "bad_email" });
    expect(checkInvite({ fullName: "Abc", email: "a@b.co", role: "owner" })).toEqual({ ok: false, error: "bad_role" });
    expect(checkInvite({ fullName: "Abc", email: "a@b.co", role: "platform-admin" })).toEqual({ ok: false, error: "bad_role" });
    expect(checkInvite(undefined)).toEqual({ ok: false, error: "bad_name" });
  });
});

describe("splitName", () => {
  it("splits first name from the rest", () => {
    expect(splitName("Tania Rahman Khan")).toEqual({ firstName: "Tania", lastName: "Rahman Khan" });
    expect(splitName("Mou")).toEqual({ firstName: "Mou", lastName: "" });
  });
});

describe("checkStatusChange", () => {
  const owner = { itemId: "o1", userId: "u-o", studioId: "s1", role: "owner" };
  const desk = { itemId: "d1", userId: "u-d", studioId: "s1", role: "frontdesk" };

  it("lets an owner switch their front desk or instructor", () => {
    expect(checkStatusChange(owner, desk)).toBeUndefined();
  });

  it("refuses other studios, themselves, owners and rows without a login", () => {
    expect(checkStatusChange(owner, undefined)).toBe("not_found");
    expect(checkStatusChange(owner, { ...desk, studioId: "s2" })).toBe("not_found");
    expect(checkStatusChange(owner, owner)).toBe("not_yourself");
    expect(checkStatusChange(owner, { ...desk, role: "owner", itemId: "o2", userId: "u-o2" })).toBe("not_owner_rows");
    expect(checkStatusChange(owner, { ...desk, userId: "" })).toBe("no_login");
  });
});
