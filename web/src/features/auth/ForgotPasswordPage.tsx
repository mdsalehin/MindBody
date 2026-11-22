import { ArrowLeft, MailCheck } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { requestPasswordReset } from "../../lib/blocks/auth";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { Alert } from "../../shared/ui/Alert";
import { AuthLayout } from "./AuthLayout";

// Asks Blocks IAM to email a reset link. The link opens Blocks' own reset page; after
// setting a new password the person comes back here and signs in.
export function ForgotPasswordPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { t } = useT();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | undefined>();
  const [failed, setFailed] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFailed(false);
    setPending(true);
    const sent = await requestPasswordReset(email);
    setPending(false);
    if (sent) setSentTo(email.trim());
    else setFailed(true);
  }

  const backLink = (
    <a
      className="login-back"
      href="/login"
      onClick={(event) => {
        event.preventDefault();
        onNavigate("/login");
      }}
    >
      <ArrowLeft size={16} aria-hidden="true" /> {t("auth.back")}
    </a>
  );

  if (sentTo) {
    return (
      <AuthLayout>
        <div className="login-card" role="status">
          <span className="login-done-icon"><MailCheck size={26} aria-hidden="true" /></span>
          <div className="login-card-head">
            <h1>{t("forgot.sentTitle")}</h1>
            <p>{t("forgot.sent", { email: sentTo })}</p>
          </div>
          <p className="login-note">{t("forgot.sentNext")}</p>
          {backLink}
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <form className="login-card" onSubmit={handleSubmit}>
        <div className="login-card-head">
          <h1>{t("forgot.title")}</h1>
          <p>{t("forgot.subtitle")}</p>
        </div>

        {failed ? <Alert tone="error">{t("forgot.failed")}</Alert> : null}

        <label className="login-field">
          <span>{t("login.email")}</span>
          <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>

        <button className="primary-button login-submit" type="submit" disabled={pending}>
          {pending ? t("forgot.sending") : t("forgot.submit")}
        </button>

        {backLink}
      </form>
    </AuthLayout>
  );
}
