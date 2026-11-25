import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { LogOut, MonitorX } from "lucide-react";
import { useAuth } from "../providers/AuthProvider";
import { useCurrentUser, userDisplayName, userInitials } from "../../features/profile/useCurrentUser";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../../shared/ui/dropdown-menu";
export function UserMenu({ onNavigate }) {
    const { logout, logoutAll } = useAuth();
    const { t } = useT();
    const me = useCurrentUser();
    const profile = me.data?.data;
    const name = userDisplayName(profile) || (me.isLoading ? t("ui.loading") : t("layout.guest"));
    const roles = profile?.roles ?? [];
    function handleLogout() {
        logout();
        onNavigate("/login");
    }
    // FR-ACC-06: e.g. after a lost phone or a shared computer.
    async function handleLogoutAll() {
        const ok = await logoutAll();
        onNavigate(ok ? "/login?everywhere=1" : "/login?everywhere=failed");
    }
    return (_jsxs(DropdownMenu, { children: [_jsx(DropdownMenuTrigger, { className: "user-menu-trigger", "aria-label": t("layout.openUserMenu"), children: _jsx("span", { className: "avatar avatar-sm", children: userInitials(profile) }) }), _jsxs(DropdownMenuContent, { align: "end", className: "min-w-[280px]", children: [_jsxs(DropdownMenuLabel, { className: "flex items-center gap-3 font-normal", children: [_jsx("span", { className: "avatar avatar-lg", children: userInitials(profile) }), _jsxs("div", { className: "grid gap-0.5 overflow-hidden", children: [_jsx("strong", { className: "truncate text-sm font-semibold", children: name }), profile?.email ? _jsx("small", { className: "truncate text-xs text-[hsl(var(--muted-foreground))]", children: profile.email }) : null, roles.length > 0 ? _jsx("small", { className: "truncate text-xs capitalize text-[hsl(var(--muted-foreground))]", children: roles.join(", ") }) : null] })] }), _jsx(DropdownMenuSeparator, {}), _jsxs(DropdownMenuItem, { destructive: true, onSelect: handleLogout, children: [_jsx(LogOut, { size: 18 }), " ", t("nav.logout")] }), _jsxs(DropdownMenuItem, { destructive: true, onSelect: () => void handleLogoutAll(), children: [_jsx(MonitorX, { size: 18 }), " ", t("nav.logoutAll")] })] })] }));
}
