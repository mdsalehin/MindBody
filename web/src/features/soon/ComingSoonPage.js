import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Hammer } from "lucide-react";
import { useT } from "../../lib/i18n/LocalizationProvider";
// A page that exists in the menu now and is built in a later demo phase.
export function comingSoon(titleKey, aboutKey, phase) {
    return function ComingSoonPage() {
        const { t } = useT();
        const back = (event) => {
            event.preventDefault();
            window.history.pushState({}, "", "/");
            window.dispatchEvent(new PopStateEvent("popstate"));
        };
        return (_jsxs("section", { className: "soon", children: [_jsx("span", { className: "soon-icon", children: _jsx(Hammer, { size: 22, "aria-hidden": "true" }) }), _jsx("h1", { children: t(titleKey) }), _jsx("p", { children: t(aboutKey) }), _jsx("p", { className: "muted-text", children: t("soon.phase", { phase }) }), _jsxs("a", { className: "icon-button start-link", href: "/", onClick: back, children: ["\u2190 ", t("soon.back")] })] }));
    };
}
