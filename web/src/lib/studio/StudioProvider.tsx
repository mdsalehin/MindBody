import { useQuery } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { useAuth } from "../../app/providers/AuthProvider";
import { recordStore } from "../blocks/records";
import { hasAnyRole } from "../auth/roles";
import { useAppRoles } from "../auth/useAppRoles";
import { useT } from "../i18n/LocalizationProvider";
import { LoadingScreen } from "../../shared/ui/LoadingScreen";
import { pickMyStudio } from "./myStudio";
import type { MyStudio } from "./myStudio";

type StaffLinkRow = { userId: string; fullName: string; status: string; isArchived: boolean; studioId: string };
type StudioNameRow = { name: string; businessType: string; logoFileId: string; studioId: string };

const staffLinks = recordStore<StaffLinkRow>("StaffMember", "StaffMembers", ["userId", "fullName", "status", "isArchived"]);
const studioNames = recordStore<StudioNameRow>("Studio", "Studios", ["name", "businessType", "logoFileId"]);

export type StudioContextValue = (MyStudio & { studioName: string; businessType: string; logoFileId: string }) | undefined;

const StudioContext = createContext<StudioContextValue>(undefined);

const STUDIO_ROLES = ["owner", "frontdesk", "instructor"] as const;

async function findMyStudio(userId: string): Promise<StudioContextValue> {
  const mine = pickMyStudio(await staffLinks.listWhere({ userId }));
  if (!mine) return undefined;
  const studio = (await studioNames.listAll(mine.studioId))[0];
  return { ...mine, studioName: studio?.name ?? "", businessType: studio?.businessType ?? "", logoFileId: studio?.logoFileId ?? "" };
}

/** The signed-in person's studio, or undefined (a platform admin, or still loading). */
export function useMyStudio(): StudioContextValue {
  return useContext(StudioContext);
}

// Finds the studio of the signed-in person (StaffMember.userId = their IAM user id) and
// hands it to every page below. A studio role with no staff row sees a "not linked" screen.
// A platform admin is never stopped: with a staff row they see that studio, without one
// the studio pages are simply empty.
export function StudioProvider({ children }: { children: ReactNode }) {
  const { claims } = useAuth();
  const { roles, isLoading: rolesLoading } = useAppRoles();
  const userId = typeof claims?.sub === "string" ? claims.sub : undefined;
  const hasStudioRole = hasAnyRole(roles, [...STUDIO_ROLES]);
  const needsStudio = hasStudioRole && !roles.includes("platform-admin");

  const query = useQuery({
    queryKey: ["my-studio", userId],
    queryFn: () => findMyStudio(userId as string),
    enabled: Boolean(userId) && hasStudioRole,
    staleTime: 5 * 60_000
  });

  if (rolesLoading || (hasStudioRole && query.isLoading)) return <LoadingScreen />;
  if (needsStudio && !query.data) return <NoStudio failed={query.isError} />;
  return <StudioContext.Provider value={query.data}>{children}</StudioContext.Provider>;
}

function NoStudio({ failed }: { failed: boolean }) {
  const { t } = useT();
  const { logout } = useAuth();
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <Building2 size={28} aria-hidden="true" />
        <h2>{failed ? t("nostudio.failedTitle") : t("nostudio.title")}</h2>
        <p>{failed ? t("nostudio.failedText") : t("nostudio.text")}</p>
        {failed ? <button className="primary-button auth-submit" onClick={() => window.location.reload()}>{t("nostudio.retry")}</button> : null}
        <button className={failed ? "link-button auth-submit" : "primary-button auth-submit"} onClick={() => void logout()}>{t("nav.logout")}</button>
      </div>
    </div>
  );
}
