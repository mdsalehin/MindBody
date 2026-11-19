import { Hammer } from "lucide-react";
import type { MouseEvent } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";

// A page that exists in the menu now and is built in a later demo phase.
export function comingSoon(titleKey: TranslationKey, aboutKey: TranslationKey, phase: number) {
  return function ComingSoonPage() {
    const { t } = useT();
    const back = (event: MouseEvent) => {
      event.preventDefault();
      window.history.pushState({}, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate"));
    };
    return (
      <section className="soon">
        <span className="soon-icon"><Hammer size={22} aria-hidden="true" /></span>
        <h1>{t(titleKey)}</h1>
        <p>{t(aboutKey)}</p>
        <p className="muted-text">{t("soon.phase", { phase })}</p>
        <a className="icon-button start-link" href="/" onClick={back}>← {t("soon.back")}</a>
      </section>
    );
  };
}
