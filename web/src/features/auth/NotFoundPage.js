import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Home } from "lucide-react";
import { useT } from "../../lib/i18n/LocalizationProvider";
export function NotFoundPage({ onNavigate }) {
    const { t } = useT();
    return (_jsxs("section", { className: "not-found", children: [_jsx("h2", { children: t("notFound.title") }), _jsx("p", { children: t("notFound.message") }), _jsxs("button", { className: "primary-button", onClick: (event) => {
                    event.preventDefault();
                    onNavigate("/");
                }, children: [_jsx(Home, { size: 16 }), " ", t("notFound.home")] })] }));
}
