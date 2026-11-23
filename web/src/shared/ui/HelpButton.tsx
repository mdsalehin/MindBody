import { CircleHelp, X } from "lucide-react";
import { useId, useState } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";

// The "?" next to a page title. It opens a short note on what the page is for and who uses it.
export function HelpButton({ text }: { text: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <>
      <button
        type="button"
        className="help-button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? t("help.close") : t("help.open")}
        title={open ? t("help.close") : t("help.open")}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X size={16} aria-hidden="true" /> : <CircleHelp size={18} aria-hidden="true" />}
      </button>
      {open ? (
        <div id={panelId} className="help-panel" role="note">
          <strong>{t("help.title")}</strong>
          <p>{text}</p>
        </div>
      ) : null}
    </>
  );
}
