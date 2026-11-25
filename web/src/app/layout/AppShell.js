import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Activity, PanelLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { visibleNav } from "./navItems";
import { WhatsAppHelp } from "./WhatsAppHelp";
import { Shortcuts } from "./ShortcutKeys";
import { UndoProvider } from "../../shared/undo/UndoProvider";
import { NotificationsMenu } from "./NotificationsMenu";
import { UserMenu } from "./UserMenu";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { Photo } from "../../shared/ui/Photo";
const SECTION_LABEL = { studio: "nav.section.studio", admin: "nav.section.admin" };
const COLLAPSED_KEY = "blocks-app:sidebar-collapsed";
const MOBILE_QUERY = "(max-width: 880px)";
function useIsMobile() {
    const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
    useEffect(() => {
        const mql = window.matchMedia(MOBILE_QUERY);
        const onChange = () => setIsMobile(mql.matches);
        mql.addEventListener("change", onChange);
        return () => mql.removeEventListener("change", onChange);
    }, []);
    return isMobile;
}
export function AppShell({ activePath, children, onNavigate }) {
    const isMobile = useIsMobile();
    const [collapsedPref, setCollapsedPref] = useState(() => localStorage.getItem(COLLAPSED_KEY) === "true");
    const { t } = useT();
    // On narrow screens the sidebar is always the icon-only rail below --
    // no separate hamburger/drawer/scrim needed, and no dead-end state where
    // nothing on screen can bring navigation back.
    const collapsed = collapsedPref || isMobile;
    const { roles } = useAppRoles();
    const myStudio = useMyStudio();
    const studioName = myStudio?.studioName;
    const items = visibleNav(roles, myStudio?.businessType);
    const activeItem = items.find((item) => item.href === activePath);
    useEffect(() => {
        localStorage.setItem(COLLAPSED_KEY, String(collapsedPref));
    }, [collapsedPref]);
    return (_jsx(UndoProvider, { children: _jsxs("div", { className: "shell", children: [_jsxs("aside", { className: collapsed ? "collapsed" : "", children: [_jsxs("div", { className: "sidebar-header", children: [collapsed ? null : (_jsxs("a", { className: "brand", href: "/", onClick: (event) => { event.preventDefault(); onNavigate("/"); }, children: [myStudio?.logoFileId ? _jsx(Photo, { fileId: myStudio.logoFileId, name: studioName ?? "", size: 30 }) : _jsx("span", { className: "brand-mark", children: _jsx(Activity, { size: 16 }) }), _jsxs("span", { className: "brand-text", children: [_jsx("span", { children: t("app.name") }), studioName ? _jsx("span", { className: "brand-studio", children: studioName }) : null] })] })), _jsx("button", { className: "icon-button sidebar-collapse-toggle", onClick: () => setCollapsedPref((value) => !value), "aria-label": collapsed ? t("layout.expandSidebar") : t("layout.collapseSidebar"), children: _jsx(PanelLeft, { size: 16 }) })] }), _jsx("nav", { children: items.map((item, index) => {
                                const label = SECTION_LABEL[item.section];
                                const startsSection = label && items[index - 1]?.section !== item.section;
                                return [
                                    startsSection && !collapsed ? _jsx("span", { className: "nav-section", children: t(label) }, `${item.section}-label`) : null,
                                    _jsxs("a", { href: item.href, "data-tooltip": t(item.labelKey), className: activePath === item.href ? "active" : "", onClick: (event) => {
                                            event.preventDefault();
                                            onNavigate(item.href);
                                        }, children: [_jsx(item.icon, { size: 18 }), collapsed ? null : _jsx("span", { children: t(item.labelKey) })] }, item.href)
                                ];
                            }) })] }), _jsxs("div", { className: "content", children: [_jsxs("header", { className: "topbar", children: [activeItem ? (_jsxs("div", { className: "breadcrumb", children: [_jsx(activeItem.icon, { size: 16 }), _jsx("span", { children: t(activeItem.labelKey) })] })) : null, _jsx("div", { className: "topbar-spacer" }), _jsx(WhatsAppHelp, { studio: studioName ?? "", screen: activeItem ? t(activeItem.labelKey) : activePath }), _jsx(LanguageSwitcher, {}), _jsx(NotificationsMenu, {}), _jsx(UserMenu, { onNavigate: onNavigate })] }), _jsx("main", { children: children }), _jsx(Shortcuts, { allowed: items.map((item) => item.href), onNavigate: onNavigate })] })] }) }));
}
