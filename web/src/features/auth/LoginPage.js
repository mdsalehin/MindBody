import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Eye, EyeOff } from "lucide-react";
import { useRef, useState } from "react";
import { useAuth } from "../../app/providers/AuthProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { Alert } from "../../shared/ui/Alert";
import { AuthLayout } from "./AuthLayout";
const FAILURE_TEXT = {
    badPassword: "login.badPassword",
    offline: "login.offline",
    rejected: "login.failed"
};
// After a successful sign-in the router's RedirectIfAuthenticated moves on to the
// page the person first asked for.
export function LoginPage({ onNavigate }) {
    // After "Log out on all devices" (FR-ACC-06).
    const everywhere = new URLSearchParams(window.location.search).get("everywhere");
    const { login } = useAuth();
    const { t } = useT();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState();
    const passwordInput = useRef(null);
    async function handleSubmit(event) {
        event.preventDefault();
        setError(undefined);
        setPending(true);
        const result = await login(email, password);
        if (result.ok)
            return;
        setPending(false);
        setPassword("");
        setError(t(FAILURE_TEXT[result.failure], { reason: result.message ?? "" }));
        passwordInput.current?.focus();
    }
    return (_jsx(AuthLayout, { children: _jsxs("form", { className: "login-card", onSubmit: handleSubmit, children: [_jsxs("div", { className: "login-card-head", children: [_jsx("h1", { children: t("login.title") }), _jsx("p", { children: t("login.subtitle") })] }), error ? _jsx(Alert, { tone: "error", children: error }) : null, !error && everywhere === "1" ? _jsx(Alert, { tone: "info", children: t("login.everywhere") }) : null, !error && everywhere === "failed" ? _jsx(Alert, { tone: "warn", children: t("login.everywhereFailed") }) : null, _jsxs("label", { className: "login-field", children: [_jsx("span", { children: t("login.email") }), _jsx("input", { type: "email", autoComplete: "username", required: true, value: email, onChange: (event) => setEmail(event.target.value) })] }), _jsxs("div", { className: "login-field", children: [_jsxs("div", { className: "login-field-row", children: [_jsx("label", { htmlFor: "login-password", children: t("login.password") }), _jsx("a", { href: "/forgot-password", onClick: (event) => {
                                        event.preventDefault();
                                        onNavigate("/forgot-password");
                                    }, children: t("login.forgot") })] }), _jsxs("div", { className: "login-password", children: [_jsx("input", { id: "login-password", ref: passwordInput, type: showPassword ? "text" : "password", autoComplete: "current-password", required: true, value: password, onChange: (event) => setPassword(event.target.value) }), _jsx("button", { type: "button", "aria-label": showPassword ? t("login.hidePassword") : t("login.showPassword"), "aria-pressed": showPassword, onClick: () => setShowPassword((shown) => !shown), children: showPassword ? _jsx(EyeOff, { size: 18, "aria-hidden": "true" }) : _jsx(Eye, { size: 18, "aria-hidden": "true" }) })] })] }), _jsx("button", { className: "primary-button login-submit", type: "submit", disabled: pending, children: pending ? t("login.submitting") : t("login.submit") }), _jsx("p", { className: "login-note", children: t("login.invite") })] }) }));
}
