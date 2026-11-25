import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Modal } from "../../shared/ui/Modal";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { SHORTCUTS, shortcutFor } from "./shortcuts";
/**
 * Listens for the shortcuts while signed in. `allowed` is the list of pages this person may open,
 * so a shortcut never leads to a page their role can't see.
 */
export function Shortcuts({ allowed, onNavigate }) {
    const { t } = useT();
    const [helpOpen, setHelpOpen] = useState(false);
    useEffect(() => {
        function onKey(event) {
            const action = shortcutFor(event);
            if (!action)
                return;
            const go = (path) => { if (allowed.includes(path.split("?")[0] ?? path)) {
                event.preventDefault();
                onNavigate(path);
            } };
            if (action === "search") {
                const box = document.querySelector("main input[type=search]");
                if (box) {
                    event.preventDefault();
                    box.focus();
                    box.select();
                }
            }
            else if (action === "checkin")
                go("/check-in");
            else if (action === "payments")
                go("/payments");
            else if (action === "newMember")
                go("/members?new=1");
            else if (action === "help") {
                event.preventDefault();
                setHelpOpen(true);
            }
        }
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [allowed, onNavigate]);
    if (!helpOpen)
        return null;
    return (_jsxs(Modal, { title: t("shortcuts.title"), onClose: () => setHelpOpen(false), children: [_jsx("ul", { className: "shortcut-list", children: SHORTCUTS.map((s) => (_jsxs("li", { children: [_jsx("kbd", { children: s.key === "/" || s.key === "?" ? s.key : s.key.toUpperCase() }), " ", _jsx("span", { children: t(s.labelKey) })] }, s.key))) }), _jsx("p", { className: "muted-text small-text", children: t("shortcuts.note") })] }));
}
