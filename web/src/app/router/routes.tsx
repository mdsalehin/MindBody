import { useEffect, useState } from "react";
import { AppShell } from "../layout/AppShell";
import { RedirectIfAuthenticated, RequireAuth } from "./guards";
import { ErrorPage } from "../../features/auth/ErrorPage";
import { ForgotPasswordPage } from "../../features/auth/ForgotPasswordPage";
import { LoginPage } from "../../features/auth/LoginPage";
import { NotFoundPage } from "../../features/auth/NotFoundPage";
import { ProfilePage } from "../../features/profile/ProfilePage";
import { SchedulePage } from "../../features/schedule/SchedulePage";
import { StartPage } from "../../features/start/StartPage";
import { StudioSetupPage } from "../../features/studio/StudioSetupPage";
import { StaffPage } from "../../features/studio/StaffPage";
import { ClassTypesPage } from "../../features/studio/ClassTypesPage";
import { TodayPage } from "../../features/today/TodayPage";
import { AdminStudiosPage } from "../../features/admin/AdminStudiosPage";
import { SetupWizardPage } from "../../features/setup/SetupWizardPage";
import { MembersPage } from "../../features/members/MembersPage";
import { PassesPage } from "../../features/passes/PassesPage";
import { SellPage } from "../../features/sell/SellPage";
import { CheckInPage } from "../../features/checkin/CheckInPage";
import { CashPage } from "../../features/cash/CashPage";
import { ActivityPage } from "../../features/activity/ActivityPage";
import { ReportsPage } from "../../features/reports/ReportsPage";
import { PaymentsPage } from "../../features/payments/PaymentsPage";
import { comingSoon } from "../../features/soon/ComingSoonPage";
import { RoleGate } from "./RoleGate";
import { safeReturnTo } from "../../lib/auth/signIn";
import { StudioProvider } from "../../lib/studio/StudioProvider";

// Every page; which roles may open each one is in app/layout/navItems.ts.
const protectedRoutes = {
  "/": TodayPage,
  "/check-in": CheckInPage,
  "/sell": SellPage,
  "/members": MembersPage,
  "/payments": PaymentsPage,
  "/cash": CashPage,
  "/passes": PassesPage,
  "/activity": ActivityPage,
  "/reports": ReportsPage,
  "/admin/studios": AdminStudiosPage,
  "/setup/start": StartPage,
  "/setup/wizard": SetupWizardPage,
  "/schedule": SchedulePage,
  "/setup": StudioSetupPage,
  "/staff": StaffPage,
  "/class-types": ClassTypesPage,
  "/profile": ProfilePage,
  "/error": ErrorPage
};

export function AppRouter() {
  const [path, setPath] = useState(() => window.location.pathname);
  const [search, setSearch] = useState(() => window.location.search);

  useEffect(() => {
    const onPopState = () => {
      setPath(window.location.pathname);
      setSearch(window.location.search);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function navigate(nextPath: string) {
    const [nextPathname = "/", queryString = ""] = nextPath.split("?");
    window.history.pushState({}, "", nextPath);
    setPath(nextPathname);
    setSearch(queryString ? `?${queryString}` : "");
  }

  if (path === "/login") {
    const returnTo = safeReturnTo(new URLSearchParams(search).get("returnTo"));
    return (
      <RedirectIfAuthenticated onNavigate={navigate} to={returnTo}>
        <LoginPage onNavigate={navigate} />
      </RedirectIfAuthenticated>
    );
  }

  if (path === "/forgot-password") {
    return (
      <RedirectIfAuthenticated onNavigate={navigate}>
        <ForgotPasswordPage onNavigate={navigate} />
      </RedirectIfAuthenticated>
    );
  }

  const Page = protectedRoutes[path as keyof typeof protectedRoutes];
  if (!Page) {
    return <NotFoundPage onNavigate={navigate} />;
  }

  return (
    <RequireAuth currentPath={path} onNavigate={navigate}>
      <RoleGate path={path} onNavigate={navigate}>
        <StudioProvider>
          <AppShell activePath={path} onNavigate={navigate}>
            <Page />
          </AppShell>
        </StudioProvider>
      </RoleGate>
    </RequireAuth>
  );
}
