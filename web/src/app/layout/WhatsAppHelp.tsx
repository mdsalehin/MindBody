import { MessageCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { SUPPORT_HOURS, supportLink, supportOpen } from "./supportRules";

// Our support's WhatsApp number; set VITE_SUPPORT_WHATSAPP in web/.env (a sample number until then).
const NUMBER = (import.meta.env.VITE_SUPPORT_WHATSAPP as string | undefined) || "+8801700000000";

/** The top-bar "Help" button (FR-EASY-06): support hours, then WhatsApp with the studio and screen filled in. */
export function WhatsAppHelp({ studio, screen }: { studio: string; screen: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const answering = supportOpen(new Date());

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const esc = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div className="wa-help" ref={box}>
      <button type="button" className="icon-button wa-help-button" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <MessageCircle size={16} aria-hidden="true" /> <span>{t("support.button")}</span>
      </button>
      {open ? (
        <div className="wa-help-panel" role="dialog" aria-label={t("support.title")}>
          <strong>{t("support.title")}</strong>
          <p className="muted-text small-text">{t("support.text", { screen })}</p>
          <p className={answering ? "wa-open" : "wa-closed"}>
            {answering ? t("support.open", { closes: SUPPORT_HOURS.closes }) : t("support.closed", { opens: SUPPORT_HOURS.opens, closes: SUPPORT_HOURS.closes })}
          </p>
          <a className="primary-button wa-help-go" href={supportLink(NUMBER, studio, screen)} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
            <MessageCircle size={16} aria-hidden="true" /> {t("support.go")}
          </a>
        </div>
      ) : null}
    </div>
  );
}
