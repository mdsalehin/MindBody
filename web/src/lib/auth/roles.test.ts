import { describe, expect, it } from "vitest";
import { appRolesFrom, hasAnyRole, homeFor } from "./roles";
import { navItems, routeRoles } from "../../app/layout/navItems";

describe("roles", () => {
  it("reads roles from a list or an organization map, ignoring other roles", () => {
    expect(appRolesFrom(["clouduser", "owner"])).toEqual(["owner"]);
    expect(appRolesFrom({ default: ["clouduser", "frontdesk"] })).toEqual(["frontdesk"]);
    expect(appRolesFrom(undefined)).toEqual([]);
  });

  it("sends admins without a studio role to the studio list", () => {
    expect(homeFor(["platform-admin"])).toBe("/admin/studios");
    expect(homeFor(["platform-admin", "owner"])).toBe("/");
  });

  it("gives each role the menu from the design", () => {
    const menu = (role: Parameters<typeof hasAnyRole>[0][number]) => navItems.filter((item) => hasAnyRole([role], item.roles)).map((item) => item.href);
    expect(menu("frontdesk")).toEqual(["/", "/check-in", "/sell", "/members", "/cash", "/schedule", "/profile"]);
    expect(menu("instructor")).toEqual(["/", "/members", "/schedule", "/profile"]);
    expect(menu("platform-admin")).toEqual(["/admin/studios", "/profile"]);
    expect(menu("owner")).toContain("/activity");
  });

  it("keeps money pages away from instructors", () => {
    for (const path of ["/sell", "/payments", "/cash", "/activity"]) expect(routeRoles(path)).not.toContain("instructor");
  });
});
