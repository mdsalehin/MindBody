import { blocksClient } from "./client";
import { isJwtExpired } from "./jwt";
import { readSignInResponse } from "../auth/signIn";
import type { SignInResult } from "../auth/signIn";

// Sign-in happens on this app's own page (features/auth/LoginPage) through IAM's
// POST /auth/login. From a browser, IAM answers by setting the session as a Secure,
// httpOnly cookie (body: cookie_set: true, no tokens). This app never sees that cookie
// and must not try to; the SDK sends it on every Blocks call (credentials: "include"),
// and IAM decides how long it lasts.
//
// The bearer-token code below only runs if IAM ever returns tokens in the body instead.
// Then the short-lived access token is kept in sessionStorage (so a reload stays signed
// in) and the long-lived refresh token only in memory: anything in storage is readable
// by script on the page.
const TOKEN_KEY = "blocks-app:access-token";
const REFRESH_TOKEN_KEY = "blocks-app:refresh-token";

let cachedAccessToken: string | undefined;
let cachedRefreshToken: string | undefined;
let refreshInFlight: Promise<string | undefined> | undefined;

// AuthProvider subscribes to this to learn the session died out-of-band (a
// refresh came back rejected) so it can flip status to unauthenticated and
// let RequireAuth redirect to /login -- this module has no router access.
const sessionExpiredListeners = new Set<() => void>();

export function onSessionExpired(listener: () => void): () => void {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
}

function notifySessionExpired(): void {
  for (const listener of sessionExpiredListeners) listener();
}

function getAccessToken(): string | undefined {
  if (cachedAccessToken && !isJwtExpired(cachedAccessToken)) return cachedAccessToken;

  const stored = sessionStorage.getItem(TOKEN_KEY);
  if (stored && !isJwtExpired(stored)) {
    cachedAccessToken = stored;
    return stored;
  }

  return undefined;
}

function persistTokens(accessToken: string, refreshToken?: string): void {
  cachedAccessToken = accessToken;
  sessionStorage.setItem(TOKEN_KEY, accessToken);
  if (refreshToken) cachedRefreshToken = refreshToken;
}

function clearLocalTokens(): void {
  cachedAccessToken = undefined;
  cachedRefreshToken = undefined;
  sessionStorage.removeItem(TOKEN_KEY);
  // Never written by this app, but an earlier build or a host may have left one.
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}

// Signs in with email and password. The password goes to IAM and nowhere else.
export async function signIn(email: string, password: string): Promise<SignInResult> {
  let response: unknown;
  try {
    response = await blocksClient.auth.login({ username: email.trim(), password, grant_type: "password" });
  } catch {
    return { ok: false, failure: "offline" };
  }

  const reading = readSignInResponse(response);
  if (!reading.ok) return reading;

  clearLocalTokens();
  if (reading.tokens) persistTokens(reading.tokens.accessToken, reading.tokens.refreshToken);
  return { ok: true };
}

// "Forgot password?": IAM emails a reset link to the address if it has an account.
// IAM answers the same way for unknown addresses, so this never reveals who has one.
// The link opens Blocks' own reset page (accountActionBaseUrl in the project's IAM settings).
export async function requestPasswordReset(email: string): Promise<boolean> {
  try {
    const response = (await blocksClient.auth.recover({ email: email.trim() })) as { isSuccess?: boolean } | undefined;
    return response?.isSuccess !== false;
  } catch {
    return false;
  }
}

/**
 * FR-ACC-05: a client signs up on a studio's link. IAM creates the account (role "member", set in
 * the project's sign-up settings) and emails an activation link where they choose a password.
 * The phone is kept on the account; on first login the booking function links or creates the member.
 */
export async function signUp(input: { fullName: string; phone: string; email: string }): Promise<boolean> {
  const parts = input.fullName.trim().split(/\s+/);
  try {
    const response = (await blocksClient.auth.signup({ email: input.email.trim(), firstName: parts[0] ?? "", lastName: parts.slice(1).join(" "), phoneNumber: input.phone })) as { isSuccess?: boolean } | undefined;
    return response?.isSuccess !== false;
  } catch {
    return false;
  }
}

// Passed to createBlocksClient as the `accessToken` resolver: returns the cached
// token when it's still fresh, otherwise refreshes it. Resolves to undefined in
// the cookie flow (nothing cached, nothing to refresh); the SDK still sends the
// session cookie, so protected calls keep working without an Authorization header.
export async function getValidAccessToken(): Promise<string | undefined> {
  const current = getAccessToken();
  if (current) return current;
  return forceRefreshAccessToken();
}

// Passed to createBlocksClient as `onUnauthorized`: a 401 means the server
// already disagreed with our local judgment of freshness, so this skips the
// freshness check and refreshes straight away, through one shared in-flight call.
export async function forceRefreshAccessToken(): Promise<string | undefined> {
  const refreshToken = cachedRefreshToken;
  if (!refreshToken) return undefined;

  if (!refreshInFlight) {
    refreshInFlight = refreshAccessToken(refreshToken).finally(() => {
      refreshInFlight = undefined;
    });
  }

  return refreshInFlight;
}

// Tokens from POST /auth/login are refreshed through POST /auth/refresh; IAM's OIDC
// token endpoint rejects them.
async function refreshAccessToken(refreshToken: string): Promise<string | undefined> {
  let response: unknown;
  try {
    response = await blocksClient.auth.refresh({ refreshToken });
  } catch {
    // A network failure says nothing about whether the refresh token is still
    // valid -- keep it so the next attempt can use it.
    return undefined;
  }

  const reading = readSignInResponse(response);
  if (!reading.ok || !reading.tokens) {
    // IAM answered and refused (expired, or signed out elsewhere): the session is over.
    clearLocalTokens();
    notifySessionExpired();
    return undefined;
  }

  persistTokens(reading.tokens.accessToken, reading.tokens.refreshToken ?? refreshToken);
  return reading.tokens.accessToken;
}

// "Am I signed in?" is answered by IAM: GET /iam/v4/auth/me (auth.userInfo()) checks the
// session cookie (or the bearer token, if one is cached). iam.me() is the heavier full
// profile with roles, used elsewhere.
export async function fetchSessionClaims(): Promise<Record<string, unknown> | undefined> {
  try {
    return await blocksClient.auth.userInfo();
  } catch {
    return undefined;
  }
}

/**
 * Logs out on every device (FR-ACC-06): IAM invalidates all this person's refresh tokens, so other
 * devices are signed out once their short-lived access token runs out. Checked in dev: another
 * session's refresh gets "invalid_refresh_token" afterwards. Returns false if IAM refused; this
 * device is signed out either way.
 */
export async function logoutEverywhere(): Promise<boolean> {
  const ok = await blocksClient.auth.logoutAll({ refreshToken: cachedRefreshToken }).then(() => true, () => false);
  clearLocalTokens();
  return ok;
}

export async function logout(): Promise<void> {
  // Ask IAM to end the session (clears the httpOnly cookie server-side) first;
  // best-effort so a network failure never keeps the person on a protected page.
  await blocksClient.auth.logout({ refreshToken: cachedRefreshToken }).catch(() => undefined);
  clearLocalTokens();
}
