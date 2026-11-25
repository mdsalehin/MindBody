import { Eye, EyeOff } from "lucide-react";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "../../app/providers/AuthProvider";
import type { SignInResult } from "../../lib/auth/signIn";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { Alert } from "../../shared/ui/Alert";
import { AuthLayout } from "./AuthLayout";

const FAILURE_TEXT: Record<Exclude<SignInResult, { ok: true }>["failure"], TranslationKey> = {
  badPassword: "login.badPassword",
  offline: "login.offline",
  rejected: "login.failed"
};

// After a successful sign-in the router's RedirectIfAuthenticated moves on to the
// page the person first asked for.
export function LoginPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  // After "Log out on all devices" (FR-ACC-06).
  const everywhere = new URLSearchParams(window.location.search).get("everywhere");
  const { login } = useAuth();
  const { t } = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const passwordInput = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    setPending(true);
    const result = await login(email, password);
    if (result.ok) return;

    setPending(false);
    setPassword("");
    setError(t(FAILURE_TEXT[result.failure], { reason: result.message ?? "" }));
    passwordInput.current?.focus();
  }

  return (
    <AuthLayout>
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-card-head">
          <h1>{t("login.title")}</h1>
          <p>{t("login.subtitle")}</p>
        </div>

        {error ? <Alert tone="error">{error}</Alert> : null}
        {!error && everywhere === "1" ? <Alert tone="info">{t("login.everywhere")}</Alert> : null}
        {!error && everywhere === "failed" ? <Alert tone="warn">{t("login.everywhereFailed")}</Alert> : null}

        <label className="login-field">
          <span>{t("login.email")}</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <div className="login-field">
          <div className="login-field-row">
            <label htmlFor="login-password">{t("login.password")}</label>
            <a
              href="/forgot-password"
              onClick={(event) => {
                event.preventDefault();
                onNavigate("/forgot-password");
              }}
            >
              {t("login.forgot")}
            </a>
          </div>
          <div className="login-password">
            <input
              id="login-password"
              ref={passwordInput}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button
              type="button"
              aria-label={showPassword ? t("login.hidePassword") : t("login.showPassword")}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((shown) => !shown)}
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>


        <button className="primary-button login-submit" type="submit" disabled={pending}>
          {pending ? t("login.submitting") : t("login.submit")}
        </button>

        <p className="login-note">{t("login.invite")}</p>
      </form>
    </AuthLayout>
  );
}
