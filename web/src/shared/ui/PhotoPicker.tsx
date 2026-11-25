import { Camera } from "lucide-react";
import { useId, useState } from "react";
import { imageProblem, uploadImage } from "../../lib/blocks/files";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { Photo } from "./Photo";

// Picks a picture and uploads it straight away; the form saves only the returned file id.
export function PhotoPicker({ label, fileId, name, tags, onChange, access = "Private" }: { label: string; fileId: string; name: string; tags: string; onChange: (fileId: string) => void | Promise<void>; access?: "Private" | "Public" }) {
  const { t } = useT();
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | undefined>();

  async function pick(file: File | undefined) {
    if (!file) return;
    setProblem(undefined);
    const reason = imageProblem(file);
    if (reason) { setProblem(t(reason)); return; }
    setBusy(true);
    try {
      await onChange(await uploadImage(file, tags, access));
    } catch {
      setProblem(t("files.error.upload"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="photo-picker full">
      <Photo fileId={fileId} name={name} size={64} />
      <div className="photo-picker-text">
        <label className="icon-button" htmlFor={inputId}><Camera size={16} aria-hidden="true" /> {busy ? t("files.uploading") : label}</label>
        <input id={inputId} className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => void pick(e.target.files?.[0])} />
        <span className="muted-text small-text">{problem ?? t("files.hint")}</span>
      </div>
    </div>
  );
}
