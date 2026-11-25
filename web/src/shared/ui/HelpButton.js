import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { CircleHelp, X } from "lucide-react";
import { useId, useState } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";
// The "?" next to a page title. It opens a short note on what the page is for and who uses it.
export function HelpButton({ text }) {
    const { t } = useT();
    const [open, setOpen] = useState(false);
    const panelId = useId();
    return (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", className: "help-button", "aria-expanded": open, "aria-controls": panelId, "aria-label": open ? t("help.close") : t("help.open"), title: open ? t("help.close") : t("help.open"), onClick: () => setOpen((value) => !value), children: open ? _jsx(X, { size: 16, "aria-hidden": "true" }) : _jsx(CircleHelp, { size: 18, "aria-hidden": "true" }) }), open ? (_jsxs("div", { id: panelId, className: "help-panel", role: "note", children: [_jsx("strong", { children: t("help.title") }), _jsx("p", { children: text })] })) : null] }));
}
