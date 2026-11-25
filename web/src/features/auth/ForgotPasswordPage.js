import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ArrowLeft, MailCheck } from "lucide-react";
import { useState } from "react";
import { requestPasswordReset } from "../../lib/blocks/auth";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { Alert } from "../../shared/ui/Alert";
import { AuthLayout } from "./AuthLayout";
// Asks Blocks IAM to email a reset link. The link opens Blocks' own reset page; after
// setting a new password the person comes back here and signs in.
export function ForgotPasswordPage({ onNavigate }) {
    const { t } = useT();
    const [email, setEmail] = useState("");
    const [pending, setPending] = useState(false);
    const [sentTo, setSentTo] = useState();
    const [failed, setFailed] = useState(false);
    async function handleSubmit(event) {
        event.preventDefault();
        setFailed(false);
        setPending(true);
        const sent = await requestPasswordReset(email);
        setPending(false);
        if (sent)
            setSentTo(email.trim());
        else
            setFailed(true);
    }
    const backLink = (_jsxs("a", { className: "login-back", href: "/login", onClick: (event) => {
            event.preventDefault();
            onNavigate("/login");
        }, children: [_jsx(ArrowLeft, { size: 16, "aria-hidden": "true" }), " ", t("auth.back")] }));
    if (sentTo) {
        return (_jsx(AuthLayout, { children: _jsxs("div", { className: "login-card", role: "status", children: [_jsx("span", { className: "login-done-icon", children: _jsx(MailCheck, { size: 26, "aria-hidden": "true" }) }), _jsxs("div", { className: "login-card-head", children: [_jsx("h1", { children: t("forgot.sentTitle") }), _jsx("p", { children: t("forgot.sent", { email: sentTo }) })] }), _jsx("p", { className: "login-note", children: t("forgot.sentNext") }), backLink] }) }));
    }
    return (_jsx(AuthLayout, { children: _jsxs("form", { className: "login-card", onSubmit: handleSubmit, children: [_jsxs("div", { className: "login-card-head", children: [_jsx("h1", { children: t("forgot.title") }), _jsx("p", { children: t("forgot.subtitle") })] }), failed ? _jsx(Alert, { tone: "error", children: t("forgot.failed") }) : null, _jsxs("label", { className: "login-field", children: [_jsx("span", { children: t("login.email") }), _jsx("input", { type: "email", autoComplete: "username", required: true, value: email, onChange: (event) => setEmail(event.target.value) })] }), _jsx("button", { className: "primary-button login-submit", type: "submit", disabled: pending, children: pending ? t("forgot.sending") : t("forgot.submit") }), backLink] }) }));
}
