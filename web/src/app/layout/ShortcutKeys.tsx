import { useEffect, useState } from "react";
import { Modal } from "../../shared/ui/Modal";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { SHORTCUTS, shortcutFor } from "./shortcuts";

/**
 * Listens for the shortcuts while signed in. `allowed` is the list of pages this person may open,
 * so a shortcut never leads to a page their role can't see.
 */
export function Shortcuts({ allowed, onNavigate }: { allowed: string[]; onNavigate: (path: string) => void }) {
  const { t } = useT();
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const action = shortcutFor(event);
      if (!action) return;
      const go = (path: string) => { if (allowed.includes(path.split("?")[0] ?? path)) { event.preventDefault(); onNavigate(path); } };
      if (action === "search") {
        const box = document.querySelector<HTMLInputElement>("main input[type=search]");
        if (box) { event.preventDefault(); box.focus(); box.select(); }
      } else if (action === "checkin") go("/check-in");
      else if (action === "payments") go("/payments");
      else if (action === "newMember") go("/members?new=1");
      else if (action === "help") { event.preventDefault(); setHelpOpen(true); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [allowed, onNavigate]);

  if (!helpOpen) return null;
  return (
    <Modal title={t("shortcuts.title")} onClose={() => setHelpOpen(false)}>
      <ul className="shortcut-list">
        {SHORTCUTS.map((s) => (
          <li key={s.key}><kbd>{s.key === "/" || s.key === "?" ? s.key : s.key.toUpperCase()}</kbd> <span>{t(s.labelKey as TranslationKey)}</span></li>
        ))}
      </ul>
      <p className="muted-text small-text">{t("shortcuts.note")}</p>
    </Modal>
  );
}
