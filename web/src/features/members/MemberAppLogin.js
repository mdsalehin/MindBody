import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { KeyRound } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../shared/ui/Alert";
import { useStudioId } from "../studio/model";
import { BOOKING_FUNCTION_ID, callFunction, FunctionError } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
const ERRORS = {
    no_email: "appLogin.error.noEmail",
    email_taken: "appLogin.error.taken",
    network: "staff.error.network",
    pending: "ui.error.pending"
};
/**
 * "Give app login" (M2.3): the member gets their own login to see their passes and book classes.
 * Blocks emails them a link to set a password; the login can only see this member's own things.
 */
export function MemberAppLogin({ member }) {
    const { t } = useT();
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState();
    async function give() {
        setBusy(true);
        setMessage(undefined);
        try {
            await callFunction(BOOKING_FUNCTION_ID, "memberAccess", { memberId: member.itemId });
            setMessage({ tone: "info", text: t("appLogin.sent", { email: member.email }) });
            await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
        }
        catch (caught) {
            setMessage({ tone: "error", text: t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown") });
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsxs("div", { className: "app-login full", children: [_jsxs("span", { className: "app-login-text", children: [_jsx(KeyRound, { size: 16, "aria-hidden": "true" }), " ", member.userId ? t("appLogin.has") : t("appLogin.none")] }), member.userId ? null : _jsx("button", { type: "button", className: "icon-button app-login-button", disabled: busy || !member.email, title: member.email ? "" : t("appLogin.error.noEmail"), onClick: () => void give(), children: busy ? t("sell.saving") : t("appLogin.give") }), message ? _jsx(Alert, { tone: message.tone, children: message.text }) : null] }));
}
