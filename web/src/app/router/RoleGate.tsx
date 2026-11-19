import { useEffect } from "react";
import type { ReactNode } from "react";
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
export function RoleGate({ path, onNavigate, children }: { path: string; onNavigate: (path: string) => void; children: ReactNode }) {
  const { roles, isLoading } = useAppRoles();
  const allowed = routeRoles(path);
  const blocked = !isLoading && roles.length > 0 && allowed !== undefined && !hasAnyRole(roles, allowed);

  useEffect(() => {
    if (blocked) onNavigate(homeFor(roles));
  }, [blocked, roles, onNavigate]);

  if (isLoading || blocked) return <LoadingScreen />;
  if (roles.length === 0) return <NoRole />;
  return <>{children}</>;
}

function NoRole() {
  const { t } = useT();
  const { logout } = useAuth();
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <ShieldQuestion size={28} aria-hidden="true" />
        <h2>{t("norole.title")}</h2>
        <p>{t("norole.text")}</p>
        <button className="primary-button auth-submit" onClick={() => void logout()}>{t("nav.logout")}</button>
      </div>
    </div>
  );
}
