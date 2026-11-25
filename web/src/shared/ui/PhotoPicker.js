import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Camera } from "lucide-react";
import { useId, useState } from "react";
import { imageProblem, uploadImage } from "../../lib/blocks/files";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { Photo } from "./Photo";
// Picks a picture and uploads it straight away; the form saves only the returned file id.
export function PhotoPicker({ label, fileId, name, tags, onChange }) {
    const { t } = useT();
    const inputId = useId();
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState();
    async function pick(file) {
        if (!file)
            return;
        setProblem(undefined);
        const reason = imageProblem(file);
        if (reason) {
            setProblem(t(reason));
            return;
        }
        setBusy(true);
        try {
            onChange(await uploadImage(file, tags));
        }
        catch {
            setProblem(t("files.error.upload"));
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsxs("div", { className: "photo-picker full", children: [_jsx(Photo, { fileId: fileId, name: name, size: 64 }), _jsxs("div", { className: "photo-picker-text", children: [_jsxs("label", { className: "icon-button", htmlFor: inputId, children: [_jsx(Camera, { size: 16, "aria-hidden": "true" }), " ", busy ? t("files.uploading") : label] }), _jsx("input", { id: inputId, className: "visually-hidden", type: "file", accept: "image/jpeg,image/png,image/webp", disabled: busy, onChange: (e) => void pick(e.target.files?.[0]) }), _jsx("span", { className: "muted-text small-text", children: problem ?? t("files.hint") })] })] }));
}
