import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AlertTriangle } from "lucide-react";
import { useT } from "../../lib/i18n/LocalizationProvider";
export function ErrorState({ message, onRetry }) {
    const { t } = useT();
    return (_jsxs("div", { className: "error-state", children: [_jsx(AlertTriangle, { size: 20 }), _jsx("span", { children: message }), onRetry ? _jsx("button", { className: "link-button", onClick: onRetry, children: t("ui.retry") }) : null] }));
}
