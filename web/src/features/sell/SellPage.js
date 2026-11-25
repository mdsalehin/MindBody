import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { ArrowLeft, CheckCircle2, Search, Ticket } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Alert } from "../../shared/ui/Alert";
import { FormField } from "../../shared/ui/FormField";
import { Photo } from "../../shared/ui/Photo";
import { useRecords, useStudioId } from "../studio/model";
import { callFunction, COUNTER_FUNCTION_ID, FunctionError } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { maskPhone, matchesSearch } from "../members/memberRules";
import { toDateInput } from "../schedule/scheduling";
import { isFirstPass, saleTotal, sellable, taka } from "./saleRules";
import { MethodPicker } from "./MethodPicker";
import { cleanTrx, methodProblem } from "./methodRules";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { PaperDateField } from "../../shared/ui/PaperDateField";
const ERRORS = {
    promise_needed: "sell.error.promise",
    bad_amount: "sell.error.amount",
    intro_not_allowed: "sell.error.intro",
    no_member: "sell.error.member",
    trx_needed: "method.error.needed",
    trx_bad: "method.error.bad",
    trx_used: "method.error.used",
    bad_method: "method.error.method",
    future_date: "paper.error.future",
    backdate_owner_only: "paper.error.ownerOnly",
    too_old: "paper.error.tooOld",
    bad_date: "paper.error.bad",
    no_pass: "sell.error.pass",
    network: "staff.error.network",
    pending: "ui.error.pending"
};
// Sell a pass for cash (FR-PAY-01, FR-GROW-01, FR-EASY-08). Find the member, pick a pass,
// enter what is paid now, confirm in one plain sentence, then show the receipt number.
// The counter function saves it and checks every rule again.
export function SellPage() {
    const { t, language } = useT();
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const members = (useRecords("member").data ?? []).filter((m) => m.status !== "archived");
    const passTypes = useRecords("passType").data ?? [];
    const memberPasses = useRecords("memberPass").data ?? [];
    const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get("q") ?? "");
    const [member, setMember] = useState();
    const [pass, setPass] = useState();
    const [amount, setAmount] = useState(0);
    const [promisedDate, setPromisedDate] = useState("");
    const [waive, setWaive] = useState(false);
    const [waiveReason, setWaiveReason] = useState("");
    const [confirming, setConfirming] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState();
    const [receipt, setReceipt] = useState();
    const [paperAt, setPaperAt] = useState();
    const [method, setMethod] = useState("cash");
    const [trxId, setTrxId] = useState("");
    const isOwner = hasAnyRole(useAppRoles().roles, ["owner"]);
    // From the check-in page's Renew button: /sell?member=<id> opens with that member chosen.
    const [wanted, setWanted] = useState(() => new URLSearchParams(window.location.search).get("member") ?? "");
    useEffect(() => {
        if (!wanted)
            return;
        const found = members.find((m) => m.itemId === wanted);
        if (found) {
            setMember(found);
            setWanted("");
        }
    }, [wanted, members]);
    const matches = useMemo(() => (query.trim().length >= 2 ? members.filter((m) => matchesSearch(m, query)).slice(0, 8) : []), [members, query]);
    const held = member ? memberPasses.filter((p) => p.memberId === member.itemId) : [];
    const options = sellable(passTypes, held);
    const first = isFirstPass(held);
    const price = pass ? saleTotal(pass, held, waive) : undefined;
    const due = price ? price.total - amount : 0;
    const day = (iso) => new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "long", year: "numeric" });
    function pickPass(next) {
        setPass(next);
        setAmount(saleTotal(next, held, waive).total);
        setError(undefined);
    }
    function toggleWaive(on) {
        setWaive(on);
        if (pass)
            setAmount(saleTotal(pass, held, on).total);
    }
    function review(event) {
        event.preventDefault();
        setError(undefined);
        if (!pass || !price)
            return;
        if (!Number.isInteger(amount) || amount <= 0 || amount > price.total) {
            setError(t("sell.error.amount"));
            return;
        }
        if (due > 0 && !promisedDate) {
            setError(t("sell.error.promise"));
            return;
        }
        if (waive && waiveReason.trim().length < 3) {
            setError(t("sell.error.waiveReason"));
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
        if (!member || !pass)
            return;
        setSaving(true);
        setError(undefined);
        try {
            const result = await callFunction(COUNTER_FUNCTION_ID, "sell", {
                memberId: member.itemId, passTypeId: pass.itemId, amount, method, trxId: method === "cash" ? undefined : cleanTrx(trxId),
                promisedDate: due > 0 ? new Date(`${promisedDate}T12:00:00`).toISOString() : undefined,
                waiveReason: waive ? waiveReason.trim() : undefined,
                at: paperAt
            });
            await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
            setReceipt(result);
            setConfirming(false);
        }
        catch (caught) {
            const code = caught instanceof FunctionError ? caught.code : "unknown";
            setError(t(ERRORS[code] ?? "staff.error.unknown"));
            setConfirming(false);
        }
        finally {
            setSaving(false);
        }
    }
    function startOver() {
        setMember(undefined);
        setPass(undefined);
        setAmount(0);
        setPromisedDate("");
        setWaive(false);
        setWaiveReason("");
        setReceipt(undefined);
        setError(undefined);
        setQuery("");
        setPaperAt(undefined);
        setMethod("cash");
        setTrxId("");
    }
    if (receipt && member) {
        return (_jsx("section", { className: "sell", children: _jsxs("div", { className: "panel sell-done", role: "status", children: [_jsx(CheckCircle2, { size: 40, "aria-hidden": "true" }), _jsx("h2", { children: t("sell.done.title", { receipt: receipt.receiptNo }) }), _jsx("p", { children: t("sell.done.text", { amount: taka(receipt.paid), name: member.fullName, date: day(receipt.endDate) }) }), receipt.due > 0 ? _jsx("p", { className: "sell-due", children: t("sell.done.due", { due: taka(receipt.due), date: day(new Date(`${promisedDate}T12:00:00`).toISOString()) }) }) : null, _jsx("button", { className: "primary-button", onClick: startOver, children: t("sell.another") })] }) }));
    }
    return (_jsxs("section", { className: "sell", children: [_jsx(PageHeader, { title: t("nav.sell"), subtitle: t("sell.subtitle"), help: t("help.sell") }), !member ? (_jsxs("div", { className: "panel sell-step", children: [_jsx("h3", { children: t("sell.step.member") }), _jsxs("label", { className: "search-box", children: [_jsx(Search, { size: 16, "aria-hidden": "true" }), _jsx("input", { type: "search", autoFocus: true, value: query, placeholder: t("members.searchPlaceholder"), "aria-label": t("members.search"), onChange: (e) => setQuery(e.target.value) })] }), matches.length ? (_jsx("ul", { className: "sell-matches", children: matches.map((m) => (_jsx("li", { children: _jsxs("button", { onClick: () => { setMember(m); setPass(undefined); }, children: [_jsx(Photo, { fileId: m.photoFileId, name: m.fullName, size: 36 }), _jsxs("span", { children: [_jsx("strong", { children: m.fullName }), _jsxs("small", { children: [m.memberNo, " \u00B7 ", maskPhone(m.phone)] })] })] }) }, m.itemId))) })) : query.trim().length >= 2 ? _jsx("p", { className: "muted-text", children: t("members.noMatch.text") }) : null] })) : (_jsxs("form", { className: "panel sell-step", onSubmit: review, children: [_jsxs("div", { className: "sell-member", children: [_jsx(Photo, { fileId: member.photoFileId, name: member.fullName, size: 48 }), _jsxs("span", { children: [_jsx("strong", { children: member.fullName }), _jsxs("small", { children: [member.memberNo, " \u00B7 ", maskPhone(member.phone), first ? ` · ${t("sell.firstPass")}` : ""] })] }), _jsxs("button", { type: "button", className: "link-button", onClick: () => { setMember(undefined); setPass(undefined); }, children: [_jsx(ArrowLeft, { size: 14, "aria-hidden": "true" }), " ", t("sell.changeMember")] })] }), _jsx("h3", { children: t("sell.step.pass") }), options.length === 0 ? _jsx(Alert, { tone: "info", children: t("sell.noPasses") }) : (_jsx("div", { className: "sell-passes", role: "radiogroup", "aria-label": t("sell.step.pass"), children: options.map((p) => (_jsxs("label", { className: `sell-pass ${pass?.itemId === p.itemId ? "on" : ""}`, children: [_jsx("input", { type: "radio", name: "pass", checked: pass?.itemId === p.itemId, onChange: () => pickPass(p) }), _jsx(Ticket, { size: 18, "aria-hidden": "true" }), _jsx("b", { children: p.name }), _jsx("span", { className: "tabular", children: taka(p.price) }), _jsx("small", { children: p.kind === "visits" ? t("passes.uses.visits", { visits: p.visits, days: p.durationDays }) : t("passes.uses.unlimited", { days: p.durationDays }) })] }, p.itemId))) })), pass && price ? (_jsxs(_Fragment, { children: [first && pass.admissionFee > 0 ? (_jsxs("div", { className: "sell-admission", children: [_jsx("p", { children: waive ? t("sell.admissionWaived") : t("sell.admission", { fee: taka(pass.admissionFee) }) }), _jsxs("label", { className: "check-field", children: [_jsx("input", { type: "checkbox", checked: waive, onChange: (e) => toggleWaive(e.target.checked) }), _jsx("span", { children: t("sell.waive") })] }), waive ? _jsx(FormField, { label: t("sell.waiveReason"), required: true, value: waiveReason, onChange: (e) => setWaiveReason(e.target.value) }) : null] })) : null, _jsxs("p", { className: "sell-total", children: [t("sell.total"), " ", _jsx("b", { className: "tabular", children: taka(price.total) })] }), _jsxs("div", { className: "form-grid", children: [_jsx(FormField, { label: t("sell.paidNow"), type: "number", value: amount, onChange: (e) => setAmount(e.target.value === "" ? 0 : Number(e.target.value)) }), _jsx(MethodPicker, { method: method, trxId: trxId, onMethod: (m) => { setMethod(m); setConfirming(false); }, onTrx: (v) => { setTrxId(v); setConfirming(false); } }), _jsx(PaperDateField, { isOwner: isOwner, onChange: (at) => { setPaperAt(at); setConfirming(false); } }), due > 0 ? _jsx(FormField, { label: t("sell.promisedDate", { due: taka(due) }), type: "date", required: true, min: toDateInput(new Date()), value: promisedDate, onChange: (e) => setPromisedDate(e.target.value) }) : null] }), error ? _jsx(Alert, { tone: "error", children: error }) : null, confirming ? (_jsxs("div", { className: "sell-confirm", role: "alertdialog", "aria-label": t("sell.confirmTitle"), children: [_jsx("p", { children: method === "cash"
                                            ? t("sell.confirm", { amount: taka(amount), name: member.fullName, phone: maskPhone(member.phone), pass: pass.name })
                                            : t("sell.confirmMethod", { amount: taka(amount), method: t(`method.${method}`), trx: cleanTrx(trxId) || "—", name: member.fullName, phone: maskPhone(member.phone), pass: pass.name }) }), due > 0 ? _jsx("p", { children: t("sell.confirmDue", { due: taka(due) }) }) : null, paperAt ? _jsx("p", { className: "paper-note", children: t("paper.confirm", { when: new Date(paperAt).toLocaleString(dateLocale(language), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) }) }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", disabled: saving, onClick: () => setConfirming(false), children: t("sell.edit") }), _jsx("button", { type: "button", className: "primary-button", disabled: saving, onClick: () => void save(), children: saving ? t("sell.saving") : t("sell.yes") })] })] })) : (_jsx("div", { className: "form-actions", children: _jsx("button", { className: "primary-button", children: t("sell.review") }) }))] })) : null] }))] }));
}
