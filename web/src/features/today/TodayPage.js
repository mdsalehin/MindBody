import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { userDisplayName, useCurrentUser } from "../profile/useCurrentUser";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { HelpButton } from "../../shared/ui/HelpButton";
import { useRecords } from "../studio/model";
import { isSetupDone } from "../setup/setupProgress";
import { hasAnyRole } from "../../lib/auth/roles";
import { MessagesPanel } from "./MessagesPanel";
import { TodayNumbers } from "./TodayNumbers";
import { AtRiskPanel } from "./AtRiskPanel";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
function go(path) {
    return (event) => {
        event.preventDefault();
        window.history.pushState({}, "", path);
        window.dispatchEvent(new PopStateEvent("popstate"));
    };
}
// Up to three big actions per role (FR-EASY-01). The first is the main one.
function actionsFor(roles) {
    if (hasAnyRole(roles, ["owner"]))
        return [{ href: "/check-in", key: "checkIn" }, { href: "/sell", key: "sell" }, { href: "/members", key: "addMember" }];
    if (hasAnyRole(roles, ["frontdesk"]))
        return [{ href: "/check-in", key: "checkIn" }, { href: "/sell", key: "sell" }, { href: "/members", key: "members" }];
    if (hasAnyRole(roles, ["instructor"]))
        return [{ href: "/schedule", key: "schedule" }, { href: "/members", key: "members" }];
    return [{ href: "/admin/studios", key: "studios" }];
}
const ROLE_LABEL = { "platform-admin": "role.platformAdmin", owner: "role.owner", frontdesk: "role.frontdesk", instructor: "role.instructor", member: "role.member" };
export function TodayPage() {
    const { t, language } = useT();
    const { roles } = useAppRoles();
    const profile = useCurrentUser().data?.data;
    // The studio's own name for the person (their staff row) comes first; a platform admin has none.
    const studio = useMyStudio();
    const date = new Date().toLocaleDateString(dateLocale(language), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const roleNames = roles.map((role) => t(ROLE_LABEL[role])).join(", ");
    const isOwner = hasAnyRole(roles, ["owner"]);
    const studioRows = useRecords("studio");
    const branchRows = useRecords("location");
    const roomRows = useRecords("room");
    const needsSetup = isOwner && !studioRows.isLoading && !branchRows.isLoading && !roomRows.isLoading
        && !isSetupDone(studioRows.data?.[0], branchRows.data ?? [], roomRows.data ?? []);
    return (_jsxs("section", { className: "today", children: [_jsxs("header", { className: "today-head", children: [_jsxs("div", { className: "page-title-row", children: [_jsx("h1", { children: t("today.greeting", { name: studio?.fullName || userDisplayName(profile) }) }), _jsx(HelpButton, { text: t("help.today") })] }), _jsx("p", { className: "muted-text", children: studio ? t("today.roleLine", { studio: studio.studioName, date, role: roleNames }) : `${date} · ${roleNames}` })] }), needsSetup ? (_jsxs("div", { className: "panel today-wizard", children: [_jsx("h2", { children: t("today.wizardCard.title") }), _jsx("p", { children: t("today.wizardCard.text") }), _jsxs("a", { className: "primary-button", href: "/setup/wizard", onClick: go("/setup/wizard"), children: [t("today.wizardCard.open"), " \u2192"] })] })) : null, _jsx("div", { className: "today-actions", children: actionsFor(roles).map((action, index) => (_jsxs("a", { href: action.href, onClick: go(action.href), className: index === 0 ? "action-tile action-tile-main" : "action-tile", children: [_jsx("b", { children: t(`today.action.${action.key}.title`) }), _jsx("span", { children: t(`today.action.${action.key}.hint`) })] }, action.key))) }), isOwner && !needsSetup ? (_jsxs("div", { className: "panel today-setup", children: [_jsx("h2", { children: t("today.setupCard.title") }), _jsx("p", { className: "muted-text", children: t("today.setupCard.text") }), _jsxs("a", { className: "icon-button start-link", href: "/setup/start", onClick: go("/setup/start"), children: [t("today.setupCard.open"), " \u2192"] })] })) : null, isOwner ? _jsx(MessagesPanel, {}) : null, hasAnyRole(roles, ["owner", "frontdesk"]) && studio ? _jsx(TodayNumbers, { isOwner: isOwner }) : null, hasAnyRole(roles, ["owner", "frontdesk"]) && studio ? _jsx(AtRiskPanel, { showPhone: true }) : null] }));
}
