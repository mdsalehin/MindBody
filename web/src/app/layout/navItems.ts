import { Building2, CalendarDays, Dumbbell, Rocket, UserRound, Users } from "lucide-react";

export const navItems = [
  { href: "/", labelKey: "nav.start", icon: Rocket },
  { href: "/schedule", labelKey: "nav.schedule", icon: CalendarDays },
  { href: "/setup", labelKey: "nav.setup", icon: Building2 },
  { href: "/staff", labelKey: "nav.staff", icon: Users },
  { href: "/class-types", labelKey: "nav.classTypes", icon: Dumbbell },
  { href: "/profile", labelKey: "nav.profile", icon: UserRound }
] as const;
