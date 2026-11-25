import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
import { createContext, useContext } from "react";
import { useAuth } from "../../app/providers/AuthProvider";
import { recordStore } from "../blocks/records";
import { hasAnyRole } from "../auth/roles";
import { useAppRoles } from "../auth/useAppRoles";
import { useT } from "../i18n/LocalizationProvider";
import { LoadingScreen } from "../../shared/ui/LoadingScreen";
import { pickMyStudio } from "./myStudio";
const staffLinks = recordStore("StaffMember", "StaffMembers", ["userId", "fullName", "status", "isArchived"]);
const studioNames = recordStore("Studio", "Studios", ["name", "businessType", "logoFileId"]);
const StudioContext = createContext(undefined);
const STUDIO_ROLES = ["owner", "frontdesk", "instructor"];
async function findMyStudio(userId) {
    const mine = pickMyStudio(await staffLinks.listWhere({ userId }));
    if (!mine)
        return undefined;
    const studio = (await studioNames.listAll(mine.studioId))[0];
    return { ...mine, studioName: studio?.name ?? "", businessType: studio?.businessType ?? "", logoFileId: studio?.logoFileId ?? "" };
}
/** The signed-in person's studio, or undefined (a platform admin, or still loading). */
export function useMyStudio() {
    return useContext(StudioContext);
}
// Finds the studio of the signed-in person (StaffMember.userId = their IAM user id) and
// hands it to every page below. A studio role with no staff row sees a "not linked" screen.
// A platform admin is never stopped: with a staff row they see that studio, without one
// the studio pages are simply empty.
export function StudioProvider({ children }) {
    const { claims } = useAuth();
    const { roles, isLoading: rolesLoading } = useAppRoles();
    const userId = typeof claims?.sub === "string" ? claims.sub : undefined;
    const hasStudioRole = hasAnyRole(roles, [...STUDIO_ROLES]);
    const needsStudio = hasStudioRole && !roles.includes("platform-admin");
    const query = useQuery({
        queryKey: ["my-studio", userId],
        queryFn: () => findMyStudio(userId),
        enabled: Boolean(userId) && hasStudioRole,
        staleTime: 5 * 60_000
    });
    if (rolesLoading || (hasStudioRole && query.isLoading))
        return _jsx(LoadingScreen, {});
    if (needsStudio && !query.data)
        return _jsx(NoStudio, { failed: query.isError });
    return _jsx(StudioContext.Provider, { value: query.data, children: children });
}
function NoStudio({ failed }) {
    const { t } = useT();
    const { logout } = useAuth();
    return (_jsx("div", { className: "auth-screen", children: _jsxs("div", { className: "auth-card", children: [_jsx(Building2, { size: 28, "aria-hidden": "true" }), _jsx("h2", { children: failed ? t("nostudio.failedTitle") : t("nostudio.title") }), _jsx("p", { children: failed ? t("nostudio.failedText") : t("nostudio.text") }), failed ? _jsx("button", { className: "primary-button auth-submit", onClick: () => window.location.reload(), children: t("nostudio.retry") }) : null, _jsx("button", { className: failed ? "link-button auth-submit" : "primary-button auth-submit", onClick: () => void logout(), children: t("nav.logout") })] }) }));
}
