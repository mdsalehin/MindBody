import { Activity, Banknote, MessageCircleQuestion, Wallet, BarChart3, Building2, CalendarDays, ClipboardList, CreditCard, Dumbbell, Home, Landmark, ScanLine, Ticket, UserRound, Users, UsersRound, Trash2 } from "lucide-react";
import type { AppRole } from "../../lib/auth/roles";
import type { TranslationKey } from "../../lib/i18n/dictionary";

// `classesOnly`: pages about scheduled classes, hidden from the menu when the studio is a gym
// (FR-SET-01). The pages and their data stay, so switching the type back loses nothing.
type NavItem = { href: string; labelKey: TranslationKey; icon: typeof Home; roles: readonly AppRole[]; section: "main" | "studio" | "admin" | "account"; classesOnly?: boolean };

const OWNER: readonly AppRole[] = ["owner"];
const DESK: readonly AppRole[] = ["owner", "frontdesk"];
const STAFF: readonly AppRole[] = ["owner", "frontdesk", "instructor"];
const EVERYONE: readonly AppRole[] = ["platform-admin", "owner", "frontdesk", "instructor"];

// The menu per role, from docs/demo/phase1-design.md §5. Order is menu order.
export const navItems: readonly NavItem[] = [
  { href: "/", labelKey: "nav.today", icon: Home, roles: STAFF, section: "main" },
  { href: "/check-in", labelKey: "nav.checkIn", icon: ScanLine, roles: DESK, section: "main" },
  { href: "/sell", labelKey: "nav.sell", icon: Ticket, roles: DESK, section: "main" },
  { href: "/members", labelKey: "nav.members", icon: UsersRound, roles: STAFF, section: "main" },
  { href: "/payments", labelKey: "nav.payments", icon: CreditCard, roles: DESK, section: "main" },
  { href: "/cash", labelKey: "nav.cash", icon: Banknote, roles: DESK, section: "main" },
  { href: "/enquiries", labelKey: "nav.enquiries", icon: MessageCircleQuestion, roles: DESK, section: "main" },
  { href: "/schedule", labelKey: "nav.schedule", icon: CalendarDays, roles: STAFF, section: "studio", classesOnly: true },
  { href: "/passes", labelKey: "nav.passes", icon: ClipboardList, roles: DESK, section: "studio" },
  { href: "/class-types", labelKey: "nav.classTypes", icon: Dumbbell, roles: OWNER, section: "studio", classesOnly: true },
  { href: "/staff", labelKey: "nav.staff", icon: Users, roles: OWNER, section: "studio" },
  { href: "/setup", labelKey: "nav.setup", icon: Building2, roles: OWNER, section: "studio" },
  { href: "/reports", labelKey: "nav.reports", icon: BarChart3, roles: OWNER, section: "studio" },
  { href: "/expenses", labelKey: "nav.expenses", icon: Wallet, roles: OWNER, section: "studio" },
  { href: "/bin", labelKey: "nav.bin", icon: Trash2, roles: OWNER, section: "studio" },
  { href: "/activity", labelKey: "nav.activity", icon: Activity, roles: OWNER, section: "studio" },
  { href: "/admin/studios", labelKey: "nav.studios", icon: Landmark, roles: ["platform-admin"], section: "admin" },
  { href: "/profile", labelKey: "nav.profile", icon: UserRound, roles: EVERYONE, section: "account" }
];

/** The menu one person sees: their roles, minus class pages when their studio is a gym. */
export function visibleNav(roles: readonly AppRole[], businessType: string | undefined): NavItem[] {
  return navItems.filter((item) => item.roles.some((role) => roles.includes(role)) && !(item.classesOnly && businessType === "gym"));
}

// Pages that are not in the menu but still need a role.
const extraRoutes: Record<string, readonly AppRole[]> = { "/setup/start": OWNER, "/setup/wizard": OWNER, "/error": EVERYONE };

export function routeRoles(path: string): readonly AppRole[] | undefined {
  return navItems.find((item) => item.href === path)?.roles ?? extraRoutes[path];
}
