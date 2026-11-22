// Pure helpers for the app's own sign-in page; no Blocks client here, so tests can import them.

export type SignInTokens = { accessToken: string; refreshToken?: string };

export type SignInResult =
  | { ok: true }
  | { ok: false; failure: "badPassword" | "offline" | "rejected"; message?: string };

// `tokens` is missing when IAM kept the session in its own cookie instead (see readSignInResponse).
export type SignInReading = { ok: true; tokens?: SignInTokens } | Extract<SignInResult, { ok: false }>;

type TokenResponse = {
  access_token?: string;
  accessToken?: string;
  refresh_token?: string;
  refreshToken?: string;
  cookie_set?: boolean;
  error?: string;
  error_description?: string;
};

// Reads what IAM's POST /auth/login (or /auth/refresh) sent back.
// - From a browser, IAM keeps the session in a secure httpOnly cookie: the body says
//   cookie_set: true and carries no tokens. That is a successful sign-in.
// - Elsewhere (scripts), the body carries the tokens instead.
// - A wrong email or password comes back as { error: "invalid_username_password" }, not as a thrown error.
export function readSignInResponse(response: unknown): SignInReading {
  const body = (response ?? {}) as TokenResponse;
  const accessToken = body.access_token ?? body.accessToken;
  if (accessToken) {
    return { ok: true, tokens: { accessToken, refreshToken: body.refresh_token ?? body.refreshToken } };
  }
  if (body.cookie_set === true) return { ok: true };
  if (body.error === "invalid_username_password") return { ok: false, failure: "badPassword" };
  return { ok: false, failure: "rejected", message: body.error_description || body.error || undefined };
}

// Only a path inside this app may follow sign-in. Anything else (another site, "//evil.com",
// the sign-in pages themselves) goes to the home page.
export function safeReturnTo(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  const path = raw.split("?")[0] ?? "";
  if (path === "/login" || path === "/forgot-password") return "/";
  return raw;
}
