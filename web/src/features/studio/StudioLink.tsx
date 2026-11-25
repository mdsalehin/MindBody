import { Check, Copy, ExternalLink, Globe } from "lucide-react";
import { useState } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";

/** FR-COM-04: the studio's own page, to share; it opens without login. */
export function StudioLink({ studioId }: { studioId: string }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/studio/${encodeURIComponent(studioId)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="studio-link">
      <Globe size={16} aria-hidden="true" />
      <span>{t("studioPage.linkLabel")}</span>
      <code>{link}</code>
      <a className="icon-button studio-link-open" href={link} target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden="true" /> {t("studioPage.open")}</a>
      <button type="button" className="icon-button studio-link-copy" onClick={() => void copy()}>
        {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />} {copied ? t("studioPage.copied") : t("studioPage.copy")}
      </button>
    </div>
  );
}
