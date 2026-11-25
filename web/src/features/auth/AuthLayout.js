import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Activity } from "lucide-react";
import { useT } from "../../lib/i18n/LocalizationProvider";
// The frame shared by the sign-in and forgot-password pages: a brand panel and the form,
// with an English / বাংলা switch above the form.
export function AuthLayout({ children }) {
    const { language, languages, setLanguage, t } = useT();
    return (_jsxs("div", { className: "login-screen", children: [_jsxs("section", { className: "login-pitch", "aria-label": t("app.name"), children: [_jsxs("div", { className: "login-brand", children: [_jsx("span", { className: "login-brand-mark", children: _jsx(Activity, { size: 18, "aria-hidden": "true" }) }), t("app.name")] }), _jsxs("div", { className: "login-pitch-text", children: [_jsx("p", { className: "login-pitch-title", children: t("login.pitch") }), _jsx("p", { children: t("login.pitchSub") })] }), _jsx("span", { className: "login-pitch-foot", children: t("login.footer") })] }), _jsxs("main", { className: "login-main", children: [_jsx("div", { className: "login-lang", role: "group", "aria-label": t("layout.changeLanguage"), children: languages.map((entry) => (_jsx("button", { type: "button", "aria-pressed": entry.code === language, lang: entry.code, onClick: () => setLanguage(entry.code), children: entry.name }, entry.code))) }), children, _jsx("span", { className: "login-secure", children: t("login.secure") })] })] }));
}
