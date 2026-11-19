import { useCurrentUser } from "../../features/profile/useCurrentUser";
import { appRolesFrom } from "./roles";
import type { AppRole } from "./roles";

/** The signed-in user's Pulse Studio roles, read from Blocks IAM. */
export function useAppRoles(): { roles: AppRole[]; isLoading: boolean } {
  const query = useCurrentUser();
  return { roles: appRolesFrom(query.data?.roles), isLoading: query.isLoading };
}
