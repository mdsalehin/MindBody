import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Ban, Banknote, CheckCircle2, Lock } from "lucide-react";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { byId, useRecords, useStudioId } from "../studio/model";
import { callFunction, COUNTER_FUNCTION_ID, FunctionError } from "../../lib/blocks/functions";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { maskPhone } from "../members/memberRules";
import { toDateInput } from "../schedule/scheduling";
import { taka } from "../sell/saleRules";
import { daysOverdue, dueList, income } from "./dueRules";
import { PaperDateField } from "../../shared/ui/PaperDateField";
import { MethodPicker } from "../sell/MethodPicker";
import { cleanTrx, methodProblem } from "../sell/methodRules";
const ERRORS = {
    promise_needed: "sell.error.promise",
    bad_amount: "payments.error.amount",
    reason_needed: "payments.error.reason",
    owner_only: "payments.error.ownerOnly",
    already_voided: "payments.error.alreadyVoided",
    day_closed: "payments.error.dayClosed",
    refund_no_void: "payments.error.refundNoVoid",
    trx_needed: "method.error.needed",
    trx_bad: "method.error.bad",
    trx_used: "method.error.used",
    bad_method: "method.error.method",
    future_date: "paper.error.future",
    backdate_owner_only: "paper.error.ownerOnly",
    too_old: "paper.error.tooOld",
    bad_date: "paper.error.bad",
    network: "staff.error.network",
    pending: "ui.error.pending"
};
const errorText = (t, caught) => t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown");
// Money in, and money still owed. The owner sees every payment and can void one with a reason;
// the front desk sees the payments they took. Both see the due list and take instalments.
export function PaymentsPage() {
    const { t, language } = useT();
    const { roles } = useAppRoles();
    const isOwner = hasAnyRole(roles, ["owner"]);
    const me = useMyStudio();
    const [day, setDay] = useState(() => toDateInput(new Date()));
    const [voiding, setVoiding] = useState(null);
    const [collecting, setCollecting] = useState(null);
    const payments = useRecords("payment");
    const passes = useRecords("memberPass").data ?? [];
    const members = byId(useRecords("member").data);
    const staff = byId(useRecords("staff").data);
    const passTypes = byId(useRecords("passType").data);
    const time = (iso) => new Date(iso).toLocaleTimeString(dateLocale(language), { hour: "numeric", minute: "2-digit" });
    const date = (iso) => new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" });
    const rows = useMemo(() => (payments.data ?? [])
        .filter((p) => toDateInput(new Date(p.receivedAt)) === day && (isOwner || p.receivedByStaffId === me?.staffId))
        .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)), [payments.data, day, isOwner, me?.staffId]);
    const dues = dueList(passes);
    const now = Date.now();
    return (_jsxs("section", { children: [_jsx(PageHeader, { title: t("nav.payments"), subtitle: isOwner ? t("payments.subtitle.owner") : t("payments.subtitle.desk"), help: t("help.payments") }), _jsxs("div", { className: "panel payments-day", children: [_jsxs("div", { className: "payments-day-bar", children: [_jsx(FormField, { label: t("payments.day"), type: "date", value: day, max: toDateInput(new Date()), onChange: (e) => setDay(e.target.value || toDateInput(new Date())) }), _jsxs("p", { className: "payments-total", children: [t("payments.income"), " ", _jsx("b", { className: "tabular", children: taka(income(rows)) })] })] }), rows.length === 0 && !payments.isLoading ? _jsx("p", { className: "muted", children: t("payments.none") }) : (_jsx(DataTable, { rows: rows, columns: [
                            { key: "receipt", header: t("payments.col.receipt"), render: (p) => _jsx("span", { className: "tabular", children: p.receiptNo }) },
                            { key: "time", header: t("payments.col.time"), render: (p) => time(p.receivedAt) },
                            { key: "member", header: t("members.col.name"), render: (p) => members.get(p.memberId)?.fullName ?? "—" },
                            { key: "amount", header: t("payments.col.amount"), render: (p) => _jsx("span", { className: `tabular ${p.status === "voided" ? "voided" : ""} ${p.amount < 0 ? "refund-amount" : ""}`, children: p.amount < 0 ? `−${taka(-p.amount)}` : taka(p.amount) }) },
                            { key: "method", header: t("sell.method"), render: (p) => _jsxs("span", { children: [t(`method.${p.method || "cash"}`), p.trxId ? _jsxs("small", { className: "muted-text tabular", children: [" \u00B7 ", p.trxId] }) : null] }) },
                            { key: "by", header: t("payments.col.by"), render: (p) => staff.get(p.receivedByStaffId)?.fullName ?? "—" },
                            { key: "status", header: t("staff.col.status"), render: (p) => p.status === "voided"
                                    ? _jsxs("span", { className: "pill pill-neutral", title: p.voidReason, children: [t("payments.voided"), ": ", p.voidReason] })
                                    : p.kind === "refund" ? _jsxs("span", { className: "pill pill-bad", title: p.note ?? "", children: [t("payments.refund"), ": ", p.note] })
                                        : p.kind === "freeze-fee" ? _jsx("span", { className: "pill pill-info", children: t("payments.freezeFee") })
                                            : p.kind === "upgrade" ? _jsx("span", { className: "pill pill-good", title: p.note ?? "", children: t("payments.upgrade") })
                                                : _jsx("span", { className: "pill pill-good", children: t("payments.paid") }) },
                            { key: "late", header: "", render: (p) => p.backdated ? _jsx("span", { className: "pill pill-warn", title: p.enteredAt ? t("paper.enteredAt", { when: date(p.enteredAt) + " " + time(p.enteredAt) }) : "", children: t("paper.pill") }) : null },
                            ...(isOwner ? [{ key: "void", header: "", render: (p) => p.status === "voided" || p.kind === "refund" ? null : p.cashDayId ? (_jsxs("span", { className: "muted-text", title: t("payments.lockedHint"), children: [_jsx(Lock, { size: 14, "aria-hidden": "true" }), " ", t("payments.locked")] })) : (_jsxs("button", { className: "link-button", onClick: () => setVoiding(p), children: [_jsx(Ban, { size: 14, "aria-hidden": "true" }), " ", t("payments.void")] })) }] : [])
                        ] }))] }), _jsx("h2", { className: "payments-sub", children: t("payments.dues.title") }), dues.length === 0 ? _jsx(EmptyState, { icon: _jsx(CheckCircle2, { size: 28 }), title: t("payments.dues.none"), description: t("payments.dues.noneText") }) : (_jsx(DataTable, { rows: dues, columns: [
                    { key: "member", header: t("members.col.name"), render: (p) => {
                            const m = members.get(p.memberId);
                            return _jsxs("span", { children: [_jsx("strong", { children: m?.fullName ?? "—" }), " ", _jsx("span", { className: "muted-text", children: m ? maskPhone(m.phone) : "" })] });
                        } },
                    { key: "pass", header: t("passes.col.name"), render: (p) => passTypes.get(p.passTypeId)?.name ?? "—" },
                    { key: "due", header: t("payments.dues.amount"), render: (p) => _jsx("strong", { className: "tabular", children: taka(p.due) }) },
                    { key: "promised", header: t("payments.dues.promised"), render: (p) => {
                            const late = daysOverdue(p.promisedDate, now);
                            return p.promisedDate
                                ? _jsxs("span", { className: late ? "due-late" : "", children: [date(p.promisedDate), late ? ` · ${t("payments.dues.late", { days: late })}` : ""] })
                                : "—";
                        } },
                    { key: "take", header: "", render: (p) => _jsxs("button", { className: "primary-button", onClick: () => setCollecting(p), children: [_jsx(Banknote, { size: 14, "aria-hidden": "true" }), " ", t("payments.take")] }) }
                ] })), voiding ? _jsx(VoidDialog, { payment: voiding, memberName: members.get(voiding.memberId)?.fullName ?? "", onClose: () => setVoiding(null) }) : null, collecting ? _jsx(CollectDialog, { pass: collecting, memberName: members.get(collecting.memberId)?.fullName ?? "", phone: members.get(collecting.memberId)?.phone ?? "", onClose: () => setCollecting(null) }) : null] }));
}
function VoidDialog({ payment, memberName, onClose }) {
    const { t } = useT();
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState();
    async function submit(event) {
        event.preventDefault();
        if (reason.trim().length < 3) {
            setError(t("payments.error.reason"));
            return;
        }
        setBusy(true);
        try {
            await callFunction(COUNTER_FUNCTION_ID, "void", { paymentId: payment.itemId, reason: reason.trim() });
            await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
            onClose();
        }
        catch (caught) {
            setError(errorText(t, caught));
            setBusy(false);
        }
    }
    return (_jsx(Modal, { title: t("payments.voidTitle", { receipt: payment.receiptNo }), onClose: onClose, children: _jsxs("form", { className: "form-grid", onSubmit: submit, children: [_jsx("p", { className: "full", children: t("payments.voidText", { amount: taka(payment.amount), name: memberName }) }), _jsx(FormField, { label: t("payments.voidReason"), required: true, value: reason, onChange: (e) => setReason(e.target.value) }), error ? _jsx(Alert, { tone: "error", children: error }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("ui.cancel") }), _jsx("button", { className: "primary-button danger", disabled: busy, children: t("payments.void") })] })] }) }));
}
function CollectDialog({ pass, memberName, phone, onClose }) {
    const { t } = useT();
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const [amount, setAmount] = useState(pass.due);
    const [promisedDate, setPromisedDate] = useState("");
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState();
    const [receipt, setReceipt] = useState();
    const [paperAt, setPaperAt] = useState();
    const [method, setMethod] = useState("cash");
    const [trxId, setTrxId] = useState("");
    const { roles } = useAppRoles();
    const left = pass.due - amount;
    function review(event) {
        event.preventDefault();
        setError(undefined);
        if (!Number.isInteger(amount) || amount <= 0 || amount > pass.due) {
            setError(t("payments.error.amount"));
            return;
        }
        if (left > 0 && !promisedDate) {
            setError(t("sell.error.promise"));
            return;
        }
        const wrongTrx = methodProblem(method, trxId);
        if (wrongTrx) {
            setError(t(ERRORS[wrongTrx] ?? "staff.error.unknown"));
            return;
        }
        setConfirming(true);
    }
    async function save() {
        setBusy(true);
        try {
            const result = await callFunction(COUNTER_FUNCTION_ID, "pay", {
                memberPassId: pass.itemId, amount, promisedDate: left > 0 ? new Date(`${promisedDate}T12:00:00`).toISOString() : undefined, at: paperAt,
                method, trxId: method === "cash" ? undefined : cleanTrx(trxId)
            });
            await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
            setReceipt(result.receiptNo);
        }
        catch (caught) {
            setError(errorText(t, caught));
            setConfirming(false);
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsx(Modal, { title: t("payments.takeTitle", { name: memberName }), onClose: onClose, children: receipt ? (_jsxs("div", { className: "form-grid", role: "status", children: [_jsxs("p", { className: "full", children: [_jsx("strong", { children: t("sell.done.title", { receipt }) }), " \u00B7 ", t("payments.taken", { amount: taka(amount) })] }), _jsx("div", { className: "form-actions", children: _jsx("button", { className: "primary-button", onClick: onClose, children: t("import.close") }) })] })) : (_jsxs("form", { className: "form-grid", onSubmit: review, children: [_jsx("p", { className: "full", children: t("payments.owes", { due: taka(pass.due) }) }), _jsx(FormField, { label: t("sell.paidNow"), type: "number", value: amount, onChange: (e) => setAmount(e.target.value === "" ? 0 : Number(e.target.value)) }), left > 0 ? _jsx(FormField, { label: t("sell.promisedDate", { due: taka(left) }), type: "date", required: true, min: toDateInput(new Date()), value: promisedDate, onChange: (e) => setPromisedDate(e.target.value) }) : null, _jsx(MethodPicker, { method: method, trxId: trxId, onMethod: (m) => { setMethod(m); setConfirming(false); }, onTrx: (v) => { setTrxId(v); setConfirming(false); } }), _jsx(PaperDateField, { isOwner: hasAnyRole(roles, ["owner"]), onChange: (at) => { setPaperAt(at); setConfirming(false); } }), error ? _jsx(Alert, { tone: "error", children: error }) : null, confirming ? (_jsxs("div", { className: "sell-confirm full", role: "alertdialog", "aria-label": t("sell.confirmTitle"), children: [_jsx("p", { children: method === "cash" ? t("payments.confirm", { amount: taka(amount), name: memberName, phone: maskPhone(phone) })
                                : t("payments.confirmMethod", { amount: taka(amount), method: t(`method.${method}`), trx: cleanTrx(trxId) || "—", name: memberName, phone: maskPhone(phone) }) }), paperAt ? _jsx("p", { className: "paper-note", children: t("paper.confirm", { when: new Date(paperAt).toLocaleString() }) }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", disabled: busy, onClick: () => setConfirming(false), children: t("sell.edit") }), _jsx("button", { type: "button", className: "primary-button", disabled: busy, onClick: () => void save(), children: busy ? t("sell.saving") : t("sell.yes") })] })] })) : (_jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("ui.cancel") }), _jsx("button", { className: "primary-button", children: t("sell.review") })] }))] })) }));
}
