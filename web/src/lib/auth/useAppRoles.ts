import { useCurrentUser } from "../../features/profile/useCurrentUser";
import { rolesFromMe } from "./roles";
import type { AppRole } from "./roles";

/** The signed-in user's Pulse Studio roles, read from Blocks IAM. */
export function useAppRoles(): { roles: AppRole[]; isLoading: boolean } {
  const query = useCurrentUser();
  return { roles: rolesFromMe(query.data), isLoading: query.isLoading };
}
