import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from "react";
import { X } from "lucide-react";
import { useT } from "../../lib/i18n/LocalizationProvider";
// A generic overlay used by every create/edit/delete dialog in the app --
// backdrop click and Escape both close it, matching what a native <dialog>
// gives you for free.
export function Modal({ children, onClose, title }) {
    const { t } = useT();
    useEffect(() => {
        function onKeyDown(event) {
            if (event.key === "Escape")
                onClose();
        }
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [onClose]);
    return (_jsx("div", { className: "modal-backdrop", role: "presentation", onClick: onClose, children: _jsxs("div", { "aria-modal": "true", className: "modal", role: "dialog", onClick: (event) => event.stopPropagation(), children: [_jsxs("div", { className: "modal-header", children: [_jsx("h3", { children: title }), _jsx("button", { className: "icon-button", onClick: onClose, "aria-label": t("ui.close"), children: _jsx(X, { size: 18 }) })] }), children] }) }));
}
