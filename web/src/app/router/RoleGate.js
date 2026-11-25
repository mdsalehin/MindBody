import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from "react";
import { ShieldQuestion } from "lucide-react";
import { routeRoles } from "../layout/navItems";
import { hasAnyRole, homeFor } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { useAuth } from "../providers/AuthProvider";
import { LoadingScreen } from "../../shared/ui/LoadingScreen";
// Shows a page only to the roles allowed to open it. A page outside your role
// sends you to your own home instead of showing a "not allowed" message; the
// Blocks Data rules block the data either way.
export function RoleGate({ path, onNavigate, children }) {
    const { roles, isLoading } = useAppRoles();
    const allowed = routeRoles(path);
    const blocked = !isLoading && roles.length > 0 && allowed !== undefined && !hasAnyRole(roles, allowed);
    useEffect(() => {
        if (blocked)
            onNavigate(homeFor(roles));
    }, [blocked, roles, onNavigate]);
    if (isLoading || blocked)
        return _jsx(LoadingScreen, {});
    if (roles.length === 0)
        return _jsx(NoRole, {});
    return _jsx(_Fragment, { children: children });
}
function NoRole() {
    const { t } = useT();
    const { logout } = useAuth();
    return (_jsx("div", { className: "auth-screen", children: _jsxs("div", { className: "auth-card", children: [_jsx(ShieldQuestion, { size: 28, "aria-hidden": "true" }), _jsx("h2", { children: t("norole.title") }), _jsx("p", { children: t("norole.text") }), _jsx("button", { className: "primary-button auth-submit", onClick: () => void logout(), children: t("nav.logout") })] }) }));
}
