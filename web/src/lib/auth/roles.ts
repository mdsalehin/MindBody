// The four Pulse Studio roles, as Blocks IAM role slugs. Blocks Data rules
// (blocks/data/rules.json) enforce the same roles on every table; the app uses
// them only to decide which menu items and pages to show.
// "member" (M2.3) is a gym or class member with their own login: they only see /me.
export const APP_ROLES = ["platform-admin", "owner", "frontdesk", "instructor", "member"] as const;
export type AppRole = (typeof APP_ROLES)[number];

/** IAM may return roles as a list, or as a map of organization → list. */
export function appRolesFrom(raw: unknown): AppRole[] {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? Object.values(raw).flat() : [];
  return APP_ROLES.filter((role) => list.includes(role));
}

export function hasAnyRole(roles: readonly AppRole[], allowed: readonly AppRole[]): boolean {
  return allowed.some((role) => roles.includes(role));
}

/** Where a role lands after sign-in, and when a page is not for them. */
export function homeFor(roles: readonly AppRole[]): string {
  if (hasAnyRole(roles, ["owner", "frontdesk", "instructor"])) return "/";
  if (hasAnyRole(roles, ["platform-admin"])) return "/admin/studios";
  return hasAnyRole(roles, ["member"]) ? "/me" : "/admin/studios";
}

/** `iam.me()` answers `{ data: { roles, … }, errors }`; the user is inside `data`. */
export function rolesFromMe(response: unknown): AppRole[] {
  const user = (response as { data?: { roles?: unknown } } | undefined)?.data;
  return appRolesFrom(user?.roles);
}
