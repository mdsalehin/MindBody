import { useState } from "react";
import type { FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { signUp } from "../../lib/blocks/auth";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { Alert } from "../../shared/ui/Alert";
import { FormField } from "../../shared/ui/FormField";
import { normalizePhone } from "../members/memberRules";
import { rememberJoinStudio } from "./joinStudio";

/** FR-ACC-05: sign up on the studio's own page — name, mobile number and email. */
export function JoinForm({ studioId }: { studioId: string }) {
  const { t } = useT();
  const [form, setForm] = useState({ fullName: "", phone: "", email: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const signIn = () => { rememberJoinStudio(studioId); window.location.assign("/login"); };

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const phone = normalizePhone(form.phone);
    if (!phone) return setError(t("studioPage.joinBadPhone"));
    setState("sending");
    rememberJoinStudio(studioId);
    const ok = await signUp({ fullName: form.fullName, phone, email: form.email });
    if (!ok) { setState("idle"); return setError(t("studioPage.joinFailed")); }
    setState("sent");
  }

  return (
    <section className="studio-page-section studio-page-join">
      <h2><UserPlus size={18} aria-hidden="true" /> {t("studioPage.join")}</h2>
      {state === "sent" ? (
        <>
          <Alert tone="info">{t("studioPage.joinSent", { email: form.email.trim() })}</Alert>
          <button type="button" className="primary-button studio-page-signin" onClick={signIn}>{t("studioPage.signIn")}</button>
        </>
      ) : (
        <form className="studio-page-join-form" onSubmit={submit}>
          <p className="muted-text">{t("studioPage.joinLead")}</p>
          {error ? <Alert tone="error">{error}</Alert> : null}
          <FormField label={t("studioPage.joinName")} required autoComplete="name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <FormField label={t("studioPage.joinPhone")} required type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <FormField label={t("studioPage.joinEmail")} required type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <div className="studio-page-join-actions">
            <button type="submit" className="primary-button" disabled={state === "sending"}>{state === "sending" ? t("studioPage.joinSending") : t("studioPage.join")}</button>
            <button type="button" className="link-button studio-page-signin" onClick={signIn}>{t("studioPage.signIn")}</button>
          </div>
        </form>
      )}
    </section>
  );
}
