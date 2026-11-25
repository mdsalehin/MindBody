import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AlertTriangle, Home } from "lucide-react";
import { useT } from "../../lib/i18n/LocalizationProvider";
export function ErrorPage({ onNavigate }) {
    const { t } = useT();
    return (_jsxs("section", { className: "empty-page", children: [_jsx(AlertTriangle, { size: 42 }), _jsx("h2", { children: t("ui.error") }), _jsx("p", { children: t("ui.errorText") }), _jsxs("button", { className: "primary-button", onClick: () => onNavigate?.("/"), children: [_jsx(Home, { size: 16 }), " ", t("notFound.home")] })] }));
}
