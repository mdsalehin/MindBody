import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { CheckCircle2, Lock } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { FormField } from "../../shared/ui/FormField";
import { Alert } from "../../shared/ui/Alert";
import { byId, useRecords, useStudioId } from "../studio/model";
import { callFunction, COUNTER_FUNCTION_ID, FunctionError } from "../../lib/blocks/functions";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { taka } from "../sell/saleRules";
import { openCash, signedTaka } from "./cashRules";
const ERRORS = {
    reason_needed: "cash.error.reason",
    bad_amount: "cash.error.amount",
    nothing_to_close: "cash.error.nothing",
    network: "staff.error.network",
    pending: "ui.error.pending"
};
// End of day (FR-PAY-04, BR-13): each person counts the cash in hand and hands it over. The app
// shows what it expects (their payments since their last close); a difference needs a reason.
// After the close those payments are locked: they can't be voided any more.
export function CashPage() {
    const { t, language } = useT();
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const me = useMyStudio();
    const { roles } = useAppRoles();
    const isOwner = hasAnyRole(roles, ["owner"]);
    const payments = useRecords("payment").data ?? [];
    const staff = byId(useRecords("staff").data);
    const days = (useRecords("cashDay").data ?? [])
        .filter((d) => isOwner || d.staffId === me?.staffId)
        .sort((a, b) => b.closedAt.localeCompare(a.closedAt));
    const open = openCash(payments, me?.staffId ?? "");
    const [counted, setCounted] = useState("");
    const [note, setNote] = useState("");
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState();
    const [closed, setClosed] = useState();
    const amount = counted === "" ? NaN : Number(counted);
    const difference = Number.isFinite(amount) ? amount - open.expected : 0;
    const when = (iso) => new Date(iso).toLocaleString(dateLocale(language), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    function review(event) {
        event.preventDefault();
        setError(undefined);
        if (!Number.isInteger(amount) || amount < 0) {
            setError(t("cash.error.amount"));
            return;
        }
        if (difference !== 0 && note.trim().length < 3) {
            setError(t("cash.error.reason"));
            return;
        }
        setConfirming(true);
    }
    async function save() {
        setBusy(true);
        try {
            setClosed(await callFunction(COUNTER_FUNCTION_ID, "closeday", { counted: amount, note: note.trim() || undefined }));
            await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
            setCounted("");
            setNote("");
        }
        catch (caught) {
            setError(t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown"));
        }
        finally {
            setBusy(false);
            setConfirming(false);
        }
    }
    return (_jsxs("section", { className: "cash", children: [_jsx(PageHeader, { title: t("nav.cash"), subtitle: t("cash.subtitle"), help: t("help.cash") }), closed ? (_jsxs("div", { className: "panel sell-done", role: "status", children: [_jsx(CheckCircle2, { size: 40, "aria-hidden": "true" }), _jsx("h2", { children: t("cash.done.title") }), _jsx("p", { children: t("cash.done.text", { counted: taka(closed.counted), count: closed.payments }) }), closed.difference !== 0 ? _jsx("p", { className: "cash-diff bad", children: t("cash.done.diff", { diff: signedTaka(closed.difference) }) }) : null, _jsx("button", { className: "primary-button", onClick: () => setClosed(undefined), children: t("import.close") })] })) : (_jsxs("form", { className: "panel cash-close", onSubmit: review, children: [_jsx("h3", { children: t("cash.mine") }), _jsxs("p", { className: "cash-expected", children: [t("cash.expected"), " ", _jsx("b", { className: "tabular", children: taka(open.expected) })] }), _jsx("p", { className: "muted-text", children: open.count ? t("cash.openCount", { count: open.count }) : t("cash.openNone") }), open.addedLater ? _jsx("p", { className: "paper-note", children: t("paper.cashLine", { amount: taka(open.addedLater) }) }) : null, _jsxs("div", { className: "form-grid", children: [_jsx(FormField, { label: t("cash.counted"), type: "number", min: 0, value: counted, onChange: (e) => { setCounted(e.target.value); setConfirming(false); } }), counted !== "" && Number.isFinite(amount) ? (_jsx("p", { className: `cash-diff ${difference === 0 ? "good" : "bad"}`, "aria-live": "polite", children: difference === 0 ? t("cash.match") : t(difference < 0 ? "cash.short" : "cash.over", { diff: taka(Math.abs(difference)) }) })) : null, difference !== 0 && counted !== "" ? _jsx(FormField, { label: t("cash.reason"), required: true, value: note, onChange: (e) => setNote(e.target.value) }) : null] }), error ? _jsx(Alert, { tone: "error", children: error }) : null, confirming ? (_jsxs("div", { className: "sell-confirm", role: "alertdialog", "aria-label": t("sell.confirmTitle"), children: [_jsx("p", { children: t("cash.confirm", { counted: taka(amount), expected: taka(open.expected) }) }), _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", disabled: busy, onClick: () => setConfirming(false), children: t("sell.edit") }), _jsx("button", { type: "button", className: "primary-button", disabled: busy, onClick: () => void save(), children: busy ? t("sell.saving") : t("cash.yes") })] })] })) : (_jsx("div", { className: "form-actions", children: _jsxs("button", { className: "primary-button", disabled: counted === "", children: [_jsx(Lock, { size: 16, "aria-hidden": "true" }), " ", t("cash.close")] }) }))] })), _jsx("h2", { className: "payments-sub", children: isOwner ? t("cash.history.all") : t("cash.history.mine") }), days.length === 0 ? _jsx("p", { className: "muted-text", children: t("cash.history.none") }) : (_jsx(DataTable, { rows: days, columns: [
                    { key: "when", header: t("cash.col.when"), render: (d) => when(d.closedAt) },
                    { key: "who", header: t("payments.col.by"), render: (d) => staff.get(d.staffId)?.fullName ?? "—" },
                    { key: "expected", header: t("cash.col.expected"), render: (d) => _jsx("span", { className: "tabular", children: taka(d.expected) }) },
                    { key: "counted", header: t("cash.col.counted"), render: (d) => _jsx("span", { className: "tabular", children: taka(d.counted) }) },
                    { key: "diff", header: t("cash.col.diff"), render: (d) => d.difference === 0
                            ? _jsx("span", { className: "pill pill-good", children: t("cash.match") })
                            : _jsx("span", { className: "pill pill-bad tabular", children: signedTaka(d.difference) }) },
                    { key: "note", header: t("cash.col.note"), render: (d) => d.note || "—" }
                ] }))] }));
}
