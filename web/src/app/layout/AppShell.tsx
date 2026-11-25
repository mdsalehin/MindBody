import { Activity, PanelLeft } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { visibleNav } from "./navItems";
import { WhatsAppHelp } from "./WhatsAppHelp";
import { Shortcuts } from "./ShortcutKeys";
import { UndoProvider } from "../../shared/undo/UndoProvider";
import { NotificationsMenu } from "./NotificationsMenu";
import { UserMenu } from "./UserMenu";
import { ViewModeSwitch } from "./ViewModeSwitch";
import { ViewModeProvider } from "../../lib/view/ViewModeProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { Photo } from "../../shared/ui/Photo";
import type { TranslationKey } from "../../lib/i18n/dictionary";

const SECTION_LABEL: Partial<Record<string, TranslationKey>> = { studio: "nav.section.studio", admin: "nav.section.admin" };

const COLLAPSED_KEY = "blocks-app:sidebar-collapsed";
const MOBILE_QUERY = "(max-width: 880px)";

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setIsMobile(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}

export function AppShell({ activePath, children, onNavigate }: { activePath: string; children: ReactNode; onNavigate: (path: string) => void }) {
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

  return (
    <UndoProvider>
    <ViewModeProvider>
    <div className="shell">
      <aside className={collapsed ? "collapsed" : ""}>
        <div className="sidebar-header">
          {collapsed ? null : (
            <a className="brand" href="/" onClick={(event) => { event.preventDefault(); onNavigate("/"); }}>
              {myStudio?.logoFileId ? <Photo fileId={myStudio.logoFileId} name={studioName ?? ""} size={30} /> : <span className="brand-mark"><Activity size={16} /></span>}
              <span className="brand-text">
                <span>{t("app.name")}</span>
                {studioName ? <span className="brand-studio">{studioName}</span> : null}
              </span>
            </a>
          )}
          {/* Hidden on mobile by CSS (nothing to toggle -- the rail is always
             collapsed there); on desktop it's the only control that can
             re-expand the sidebar, so it must never be the thing collapsing hides. */}
          <button className="icon-button sidebar-collapse-toggle" onClick={() => setCollapsedPref((value) => !value)} aria-label={collapsed ? t("layout.expandSidebar") : t("layout.collapseSidebar")}>
            <PanelLeft size={16} />
          </button>
        </div>
        <nav>
          {items.map((item, index) => {
            const label = SECTION_LABEL[item.section];
            const startsSection = label && items[index - 1]?.section !== item.section;
            return [
              startsSection && !collapsed ? <span key={`${item.section}-label`} className="nav-section">{t(label)}</span> : null,
            <a
              key={item.href}
              href={item.href}
              data-tooltip={t(item.labelKey)}
              className={activePath === item.href ? "active" : ""}
              onClick={(event) => {
                event.preventDefault();
                onNavigate(item.href);
              }}
            >
              <item.icon size={18} />
              {collapsed ? null : <span>{t(item.labelKey)}</span>}
            </a>
            ];
          })}
        </nav>
      </aside>
      <div className="content">
        <header className="topbar">
          {activeItem ? (
            <div className="breadcrumb">
              <activeItem.icon size={16} />
              <span>{t(activeItem.labelKey)}</span>
            </div>
          ) : null}
          <div className="topbar-spacer" />
          <ViewModeSwitch />
          <WhatsAppHelp studio={studioName ?? ""} screen={activeItem ? t(activeItem.labelKey) : activePath} />
          <LanguageSwitcher />
          <NotificationsMenu />
          <UserMenu onNavigate={onNavigate} />
        </header>
        <main>{children}</main>
        <Shortcuts allowed={items.map((item) => item.href)} onNavigate={onNavigate} />
      </div>
    </div>
    </ViewModeProvider>
    </UndoProvider>
  );
}
