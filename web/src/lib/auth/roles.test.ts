import { describe, expect, it } from "vitest";
import { appRolesFrom, hasAnyRole, homeFor, rolesFromMe } from "./roles";
import { navItems, routeRoles } from "../../app/layout/navItems";

describe("roles", () => {
  it("reads roles from a list or an organization map, ignoring other roles", () => {
    expect(appRolesFrom(["clouduser", "owner"])).toEqual(["owner"]);
    expect(appRolesFrom({ default: ["clouduser", "frontdesk"] })).toEqual(["frontdesk"]);
    expect(appRolesFrom(undefined)).toEqual([]);
  });

  it("reads roles from the iam.me() answer, where the user sits inside data", () => {
    const me = { data: { email: "test-owner.pulse@example.com", roles: ["clouduser", "owner"] }, errors: null };
    expect(rolesFromMe(me)).toEqual(["owner"]);
    expect(rolesFromMe({ roles: ["owner"] })).toEqual([]);
    expect(rolesFromMe(undefined)).toEqual([]);
  });

  it("sends admins without a studio role to the studio list", () => {
    expect(homeFor(["platform-admin"])).toBe("/admin/studios");
    expect(homeFor(["platform-admin", "owner"])).toBe("/");
    expect(homeFor(["member"])).toBe("/me");
  });

  it("gives each role the menu from the design", () => {
    const menu = (role: Parameters<typeof hasAnyRole>[0][number]) => navItems.filter((item) => hasAnyRole([role], item.roles)).map((item) => item.href);
    expect(menu("frontdesk")).toEqual(["/", "/check-in", "/sell", "/members", "/payments", "/cash", "/enquiries", "/schedule", "/passes", "/profile"]);
    // M3: the enquiry book is the desk's and the owner's; the expense book only the owner's.
    expect(menu("owner")).toEqual(expect.arrayContaining(["/enquiries", "/expenses"]));
    expect(menu("instructor")).toEqual(["/", "/members", "/schedule", "/profile"]);
    expect(menu("platform-admin")).toEqual(["/admin/studios", "/profile"]);
    expect(menu("owner")).toContain("/activity");
  });

  it("keeps money pages away from instructors", () => {
    for (const path of ["/sell", "/payments", "/cash", "/activity"]) expect(routeRoles(path)).not.toContain("instructor");
  });
});

describe("menu by business type (FR-SET-01)", () => {
  it("hides class pages for a gym and keeps check-in", async () => {
    const { visibleNav } = await import("../../app/layout/navItems");
    const gym = visibleNav(["owner"], "gym").map((item) => item.href);
    expect(gym).toContain("/check-in");
    expect(gym).not.toContain("/schedule");
    expect(gym).not.toContain("/class-types");
    const studio = visibleNav(["owner"], "studio").map((item) => item.href);
    expect(studio).toContain("/schedule");
    expect(studio).toContain("/class-types");
  });
});
