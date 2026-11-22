import { Activity } from "lucide-react";
import type { ReactNode } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";

// The frame shared by the sign-in and forgot-password pages: a brand panel and the form,
// with an English / বাংলা switch above the form.
export function AuthLayout({ children }: { children: ReactNode }) {
  const { language, languages, setLanguage, t } = useT();

  return (
    <div className="login-screen">
      <section className="login-pitch" aria-label={t("app.name")}>
        <div className="login-brand">
          <span className="login-brand-mark"><Activity size={18} aria-hidden="true" /></span>
          {t("app.name")}
        </div>
        <div className="login-pitch-text">
          <p className="login-pitch-title">{t("login.pitch")}</p>
          <p>{t("login.pitchSub")}</p>
        </div>
        <span className="login-pitch-foot">{t("login.footer")}</span>
      </section>

      <main className="login-main">
        <div className="login-lang" role="group" aria-label={t("layout.changeLanguage")}>
          {languages.map((entry) => (
            <button
              key={entry.code}
              type="button"
              aria-pressed={entry.code === language}
              lang={entry.code}
              onClick={() => setLanguage(entry.code)}
            >
              {entry.name}
            </button>
          ))}
        </div>
        {children}
        <span className="login-secure">{t("login.secure")}</span>
      </main>
    </div>
  );
}
