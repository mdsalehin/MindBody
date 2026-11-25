import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { fetchSessionClaims, logout as endSession, logoutEverywhere, onSessionExpired, signIn } from "../../lib/blocks/auth";
import type { SignInResult } from "../../lib/auth/signIn";

type AuthStatus = "authenticated" | "loading" | "unauthenticated";

type AuthContextValue = {
  claims: Record<string, unknown> | undefined;
  login: (email: string, password: string) => Promise<SignInResult>;
  logout: () => Promise<void>;
  /** Logs out on every device; resolves false if IAM refused (this device is logged out anyway). */
  logoutAll: () => Promise<boolean>;
  refresh: () => Promise<void>;
  status: AuthStatus;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
// A long backup interval, not the primary signal -- polling auth/me every
// few seconds would hit IAM constantly even while the tab sits idle in the
// background. Regaining focus (below) is what actually needs to be prompt,
// e.g. after signing out in another tab or the session expiring meanwhile.
const STATUS_POLL_MS = 5 * 60_000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [claims, setClaims] = useState<Record<string, unknown> | undefined>();
  const queryClient = useQueryClient();
  // Drops everything cached for the last person (profile, roles, records) so the
  // next person on this computer never sees it. Translations stay.
  const forgetCachedData = useCallback(() => {
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== "i18n" });
  }, [queryClient]);

  // "Signed in" means IAM's GET /iam/v4/auth/me (blocksClient.auth.userInfo())
  // accepts the current token, not merely that a token is stored.
  const refresh = useCallback(async () => {
    const sessionClaims = await fetchSessionClaims();
    setClaims(sessionClaims);
    setStatus(sessionClaims ? "authenticated" : "unauthenticated");
  }, []);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(refresh, STATUS_POLL_MS);

    function onVisible() {
      if (document.visibilityState === "visible") void refresh();
    }
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  // Fires when IAM refused to refresh the session (expired, or signed out
  // elsewhere) -- blocks/auth.ts already cleared the stored tokens, this
  // just gets the UI to notice and redirect.
  useEffect(() => onSessionExpired(() => void refresh()), [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await signIn(email, password);
    if (result.ok) {
      forgetCachedData();
      await refresh();
    }
    return result;
  }, [forgetCachedData, refresh]);

  const logout = useCallback(async () => {
    await endSession();
    forgetCachedData();
    await refresh();
  }, [forgetCachedData, refresh]);

  const logoutAll = useCallback(async () => {
    const ok = await logoutEverywhere();
    forgetCachedData();
    await refresh();
    return ok;
  }, [forgetCachedData, refresh]);

  const value = useMemo<AuthContextValue>(() => ({
    claims,
    login,
    logout,
    logoutAll,
    refresh,
    status
  }), [claims, login, logout, logoutAll, refresh, status]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
