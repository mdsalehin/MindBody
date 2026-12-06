import { lazy, Suspense, useEffect, useState } from "react";
import { AppShell } from "../layout/AppShell";
import { RedirectIfAuthenticated, RequireAuth } from "./guards";
import { ErrorPage } from "../../features/auth/ErrorPage";
import { ForgotPasswordPage } from "../../features/auth/ForgotPasswordPage";
import { LoginPage } from "../../features/auth/LoginPage";
import { NotFoundPage } from "../../features/auth/NotFoundPage";
import { studioFromPath } from "../../features/public/studioPageRules";
import { TodayPage } from "../../features/today/TodayPage";
import { MembersPage } from "../../features/members/MembersPage";
import { SellPage } from "../../features/sell/SellPage";
import { CheckInPage } from "../../features/checkin/CheckInPage";
import { PaymentsPage } from "../../features/payments/PaymentsPage";
import { comingSoon } from "../../features/soon/ComingSoonPage";
import { RoleGate } from "./RoleGate";
import { safeReturnTo } from "../../lib/auth/signIn";
import { StudioProvider } from "../../lib/studio/StudioProvider";

// Pages away from the counter load only when opened, so the first screen loads fast on a cheap
// phone over 3G (FR-OFF-02, NFR-14). Today, Check-in, Sell, Members and Payments load at once.
const ProfilePage = lazy(() => import("../../features/profile/ProfilePage").then((m) => ({ default: m.ProfilePage })));
const SchedulePage = lazy(() => import("../../features/schedule/SchedulePage").then((m) => ({ default: m.SchedulePage })));
const StartPage = lazy(() => import("../../features/start/StartPage").then((m) => ({ default: m.StartPage })));
const StudioSetupPage = lazy(() => import("../../features/studio/StudioSetupPage").then((m) => ({ default: m.StudioSetupPage })));
const StaffPage = lazy(() => import("../../features/studio/StaffPage").then((m) => ({ default: m.StaffPage })));
const ClassTypesPage = lazy(() => import("../../features/studio/ClassTypesPage").then((m) => ({ default: m.ClassTypesPage })));
const AdminStudiosPage = lazy(() => import("../../features/admin/AdminStudiosPage").then((m) => ({ default: m.AdminStudiosPage })));
const SetupWizardPage = lazy(() => import("../../features/setup/SetupWizardPage").then((m) => ({ default: m.SetupWizardPage })));
const PassesPage = lazy(() => import("../../features/passes/PassesPage").then((m) => ({ default: m.PassesPage })));
const CashPage = lazy(() => import("../../features/cash/CashPage").then((m) => ({ default: m.CashPage })));
const ActivityPage = lazy(() => import("../../features/activity/ActivityPage").then((m) => ({ default: m.ActivityPage })));
const MemberPortal = lazy(() => import("../../features/portal/MemberPortal").then((m) => ({ default: m.MemberPortal })));
const StudioPage = lazy(() => import("../../features/public/StudioPage").then((m) => ({ default: m.StudioPage })));
const BinPage = lazy(() => import("../../features/bin/BinPage").then((m) => ({ default: m.BinPage })));
const ExpensesPage = lazy(() => import("../../features/expenses/ExpensesPage").then((m) => ({ default: m.ExpensesPage })));
const EnquiriesPage = lazy(() => import("../../features/enquiries/EnquiriesPage").then((m) => ({ default: m.EnquiriesPage })));
const ReportsPage = lazy(() => import("../../features/reports/ReportsPage").then((m) => ({ default: m.ReportsPage })));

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
  "/expenses": ExpensesPage,
  "/enquiries": EnquiriesPage,
  "/bin": BinPage,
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

  // FR-COM-04: a studio's own page, open to anyone without login.
  const publicStudio = studioFromPath(path);
  if (publicStudio) {
    return (
      <Suspense fallback={<p className="muted-text page-loading">…</p>}>
        <StudioPage studioId={publicStudio} />
      </Suspense>
    );
  }

  // M2.3: a member's own page, outside the staff shell and the studio lookup (members have no staff row).
  if (path === "/me") {
    return (
      <RequireAuth currentPath={path} onNavigate={navigate}>
        <Suspense fallback={<p className="muted-text page-loading">…</p>}>
          <MemberPortal onNavigate={navigate} />
        </Suspense>
      </RequireAuth>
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
            <Suspense fallback={<p className="muted-text page-loading">…</p>}>
              <Page />
            </Suspense>
          </AppShell>
        </StudioProvider>
      </RoleGate>
    </RequireAuth>
  );
}
