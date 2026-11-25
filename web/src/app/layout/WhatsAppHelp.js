import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { MessageCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { SUPPORT_HOURS, supportLink, supportOpen } from "./supportRules";
// Our support's WhatsApp number; set VITE_SUPPORT_WHATSAPP in web/.env (a sample number until then).
const NUMBER = import.meta.env.VITE_SUPPORT_WHATSAPP || "+8801700000000";
/** The top-bar "Help" button (FR-EASY-06): support hours, then WhatsApp with the studio and screen filled in. */
export function WhatsAppHelp({ studio, screen }) {
    const { t } = useT();
    const [open, setOpen] = useState(false);
    const box = useRef(null);
    const answering = supportOpen(new Date());
    useEffect(() => {
        if (!open)
            return;
        const close = (event) => { if (!box.current?.contains(event.target))
            setOpen(false); };
        const esc = (event) => { if (event.key === "Escape")
            setOpen(false); };
        document.addEventListener("mousedown", close);
        document.addEventListener("keydown", esc);
        return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
    }, [open]);
    return (_jsxs("div", { className: "wa-help", ref: box, children: [_jsxs("button", { type: "button", className: "icon-button wa-help-button", "aria-expanded": open, onClick: () => setOpen((v) => !v), children: [_jsx(MessageCircle, { size: 16, "aria-hidden": "true" }), " ", _jsx("span", { children: t("support.button") })] }), open ? (_jsxs("div", { className: "wa-help-panel", role: "dialog", "aria-label": t("support.title"), children: [_jsx("strong", { children: t("support.title") }), _jsx("p", { className: "muted-text small-text", children: t("support.text", { screen }) }), _jsx("p", { className: answering ? "wa-open" : "wa-closed", children: answering ? t("support.open", { closes: SUPPORT_HOURS.closes }) : t("support.closed", { opens: SUPPORT_HOURS.opens, closes: SUPPORT_HOURS.closes }) }), _jsxs("a", { className: "primary-button wa-help-go", href: supportLink(NUMBER, studio, screen), target: "_blank", rel: "noopener noreferrer", onClick: () => setOpen(false), children: [_jsx(MessageCircle, { size: 16, "aria-hidden": "true" }), " ", t("support.go")] })] })) : null] }));
}
