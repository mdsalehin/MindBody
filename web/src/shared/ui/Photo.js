import { jsx as _jsx } from "react/jsx-runtime";
import { useImageUrl } from "../../lib/blocks/files";
/** A round photo, or the person's initials when there is no photo. */
export function Photo({ fileId, name, size = 32 }) {
    const url = useImageUrl(fileId);
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
    return url
        ? _jsx("img", { className: "photo", src: url, alt: "", width: size, height: size, style: { width: size, height: size } })
        : _jsx("span", { className: "photo photo-initials", "aria-hidden": "true", style: { width: size, height: size, fontSize: size * 0.38 }, children: initials || "?" });
}
