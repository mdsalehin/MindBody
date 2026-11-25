import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Mail, Send } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { byId, useRecords, useStudioId } from "../studio/model";
import { callFunction, FunctionError, NOTICES_FUNCTION_ID } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { toDateInput } from "../schedule/scheduling";
const KINDS = new Set(["receipt", "expiry", "due", "void-alert", "cash-alert"]);
const STATUS_PILL = { sent: "pill-good", no_email: "pill-warn", failed: "pill-bad" };
// The owner's view of the emails the app sends (phase 5.6): today's receipts, reminders and
// alerts, and a button to run the morning reminders now instead of waiting for 07:00.
export function MessagesPanel() {
    const { t, language } = useT();
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const members = byId(useRecords("member").data);
    const today = toDateInput(new Date());
    const notices = (useRecords("noticeLog").data ?? []).filter((n) => toDateInput(new Date(n.sentAt)) === today).sort((a, b) => b.sentAt.localeCompare(a.sentAt));
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState();
    const time = (iso) => new Date(iso).toLocaleTimeString(dateLocale(language), { hour: "numeric", minute: "2-digit" });
    async function runNow() {
        setBusy(true);
        setResult(undefined);
        try {
            const r = await callFunction(NOTICES_FUNCTION_ID, "run", {});
            setResult(r.sent + r.noEmail + r.failed === 0 ? t("messages.nothingDue") : t("messages.ran", { sent: r.sent, noEmail: r.noEmail, failed: r.failed }));
            await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
        }
        catch (caught) {
            setResult(caught instanceof FunctionError && caught.code === "network" ? t("staff.error.network") : caught instanceof FunctionError && caught.code === "pending" ? t("ui.error.pending") : t("staff.error.unknown"));
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsxs("div", { className: "panel messages", children: [_jsxs("div", { className: "messages-head", children: [_jsxs("h2", { children: [_jsx(Mail, { size: 18, "aria-hidden": "true" }), " ", t("messages.title")] }), _jsxs("button", { className: "icon-button", disabled: busy, onClick: () => void runNow(), children: [_jsx(Send, { size: 14, "aria-hidden": "true" }), " ", busy ? t("messages.running") : t("messages.runNow")] })] }), _jsx("p", { className: "muted-text small-text", children: t("messages.about") }), result ? _jsx("p", { className: "messages-result", role: "status", children: result }) : null, notices.length === 0 ? _jsx("p", { className: "muted-text", children: t("messages.none") }) : (_jsx("ul", { className: "checkin-list", children: notices.map((n) => (_jsxs("li", { children: [_jsx("span", { className: "tabular", children: time(n.sentAt) }), _jsxs("span", { children: [t(`messages.kind.${KINDS.has(n.kind) ? n.kind : "other"}`), n.memberId ? ` · ${members.get(n.memberId)?.fullName ?? ""}` : ` · ${t("messages.toOwner")}`] }), _jsx("span", { className: `pill ${STATUS_PILL[n.status] ?? "pill-neutral"}`, children: t(`messages.status.${STATUS_PILL[n.status] ? n.status : "other"}`) })] }, n.itemId))) }))] }));
}
