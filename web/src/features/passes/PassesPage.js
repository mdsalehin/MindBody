import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { ClipboardList, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { useRecordMutations, useRecords } from "../studio/model";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { blankPass, passFormProblem, passRow } from "./passRules";
const taka = (n) => `৳${(n ?? 0).toLocaleString("en-IN")}`;
// The kinds of pass the studio sells (FR-PAS-01..04). Only the owner changes them; the front
// desk looks. A pass is never deleted: "Stop selling" hides it from sale and keeps its history.
// Prices are copied onto each sale (phase 5), so changing a price never changes passes already sold.
export function PassesPage() {
    const { t } = useT();
    const { roles } = useAppRoles();
    const isOwner = hasAnyRole(roles, ["owner"]);
    const passes = useRecords("passType");
    const { update } = useRecordMutations("passType");
    const [editing, setEditing] = useState(null);
    const rows = [...(passes.data ?? [])].sort((a, b) => Number(b.isActive !== false) - Number(a.isActive !== false) || a.name.localeCompare(b.name));
    const uses = (p) => (p.kind === "visits" ? t("passes.uses.visits", { visits: p.visits, days: p.durationDays }) : t("passes.uses.unlimited", { days: p.durationDays }));
    const extras = (p) => [
        p.admissionFee ? t("passes.extra.admission", { fee: taka(p.admissionFee) }) : "",
        p.isIntroOffer ? t("passes.extra.intro") : "",
        p.allowFreeze ? t("passes.extra.freeze", { days: p.maxFreezeDays, fee: taka(p.freezeFee ?? 0) }) : ""
    ].filter(Boolean).join(" · ");
    return (_jsxs("section", { children: [_jsx(PageHeader, { title: t("nav.passes"), subtitle: t("passes.subtitle"), help: t("help.passes"), actions: isOwner ? _jsxs("button", { className: "primary-button", onClick: () => setEditing("new"), children: [_jsx(Plus, { size: 16, "aria-hidden": "true" }), " ", t("passes.add")] }) : undefined }), passes.error ? _jsx(Alert, { tone: "error", children: String(passes.error.message) }) : null, rows.length === 0 && !passes.isLoading ? (_jsx(EmptyState, { icon: _jsx(ClipboardList, { size: 28 }), title: t("passes.empty.title"), description: t("passes.empty.text") })) : (_jsx(DataTable, { rows: rows, columns: [
                    { key: "name", header: t("passes.col.name"), render: (p) => _jsx("strong", { children: p.name }) },
                    { key: "price", header: t("passes.col.price"), render: (p) => _jsx("span", { className: "tabular", children: taka(p.price) }) },
                    { key: "covers", header: t("passes.col.covers"), render: (p) => t(p.coversClasses ? "passes.covers.classes" : "passes.covers.gym") },
                    { key: "uses", header: t("passes.col.uses"), render: uses },
                    { key: "extras", header: t("passes.col.extras"), render: (p) => extras(p) || "—" },
                    { key: "status", header: t("staff.col.status"), render: (p) => _jsx("span", { className: `pill ${p.isActive === false ? "pill-neutral" : "pill-good"}`, children: t(p.isActive === false ? "passes.status.stopped" : "passes.status.selling") }) },
                    ...(isOwner ? [{
                            key: "actions", header: "", render: (p) => (_jsxs("div", { className: "row-actions", children: [_jsx("button", { className: "icon-button", "aria-label": t("ui.edit", { name: p.name }), onClick: () => setEditing(p), children: _jsx(Pencil, { size: 16 }) }), _jsx("button", { className: "link-button", onClick: () => update.mutate({ itemId: p.itemId, input: { isActive: p.isActive === false } }), children: t(p.isActive === false ? "passes.restart" : "passes.stop") })] }))
                        }] : [])
                ] })), editing ? _jsx(PassDialog, { initial: editing === "new" ? undefined : editing, onClose: () => setEditing(null) }, editing === "new" ? "new" : editing.itemId) : null] }));
}
function PassDialog({ initial, onClose }) {
    const { t } = useT();
    const businessType = useMyStudio()?.businessType;
    const { create, update } = useRecordMutations("passType");
    const [form, setForm] = useState(initial ? {
        name: initial.name, kind: initial.kind === "visits" ? "visits" : "time", durationDays: initial.durationDays, visits: initial.visits,
        price: initial.price, admissionFee: initial.admissionFee, coversClasses: Boolean(initial.coversClasses), isIntroOffer: Boolean(initial.isIntroOffer),
        allowFreeze: Boolean(initial.allowFreeze), maxFreezeDays: initial.maxFreezeDays ?? 0, freezeFee: initial.freezeFee ?? 0
    } : blankPass(businessType));
    const [problem, setProblem] = useState();
    const whole = (value) => (value === "" ? 0 : Number(value));
    async function save(event) {
        event.preventDefault();
        const reason = passFormProblem(form);
        if (reason) {
            setProblem(t(reason));
            return;
        }
        const row = passRow(form);
        if (initial)
            await update.mutateAsync({ itemId: initial.itemId, input: row });
        else
            await create.mutateAsync({ ...row, isActive: true });
        onClose();
    }
    const error = create.error ?? update.error;
    return (_jsx(Modal, { title: initial ? t("passes.edit", { name: initial.name }) : t("passes.add"), onClose: onClose, children: _jsxs("form", { className: "form-grid", onSubmit: save, children: [_jsx(FormField, { label: t("wizard.pass.name"), required: true, placeholder: t("passes.namePlaceholder"), value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }) }), _jsx(FormField, { label: t("wizard.pass.price"), type: "number", value: form.price, onChange: (e) => setForm({ ...form, price: whole(e.target.value) }) }), _jsx(SelectField, { label: t("passes.col.covers"), value: form.coversClasses ? "classes" : "gym", onChange: (e) => setForm({ ...form, coversClasses: e.target.value === "classes" }), options: [{ value: "gym", label: t("passes.covers.gym") }, { value: "classes", label: t("passes.covers.classes") }] }), _jsx(SelectField, { label: t("passes.col.uses"), value: form.kind, onChange: (e) => setForm({ ...form, kind: e.target.value, visits: e.target.value === "visits" ? form.visits || 10 : 0 }), options: [{ value: "time", label: t("passes.kind.unlimited") }, { value: "visits", label: t("passes.kind.visits") }] }), form.kind === "visits" ? _jsx(FormField, { label: t("wizard.pass.visits"), type: "number", value: form.visits, onChange: (e) => setForm({ ...form, visits: whole(e.target.value) }) }) : null, _jsx(FormField, { label: t("wizard.pass.days"), type: "number", value: form.durationDays, onChange: (e) => setForm({ ...form, durationDays: whole(e.target.value) }) }), _jsx(FormField, { label: t("wizard.pass.admission"), type: "number", value: form.admissionFee, onChange: (e) => setForm({ ...form, admissionFee: whole(e.target.value) }) }), _jsxs("label", { className: "check-field full", children: [_jsx("input", { type: "checkbox", checked: form.isIntroOffer, onChange: (e) => setForm({ ...form, isIntroOffer: e.target.checked }) }), _jsx("span", { children: t("passes.introLabel") })] }), _jsxs("label", { className: "check-field full", children: [_jsx("input", { type: "checkbox", checked: form.allowFreeze, onChange: (e) => setForm({ ...form, allowFreeze: e.target.checked, maxFreezeDays: e.target.checked ? form.maxFreezeDays || 15 : 0 }) }), _jsx("span", { children: t("passes.freezeLabel") })] }), form.allowFreeze ? (_jsxs(_Fragment, { children: [_jsx(FormField, { label: t("passes.freezeDays"), type: "number", value: form.maxFreezeDays, onChange: (e) => setForm({ ...form, maxFreezeDays: whole(e.target.value) }) }), _jsx(FormField, { label: t("passes.freezeFee"), type: "number", value: form.freezeFee, onChange: (e) => setForm({ ...form, freezeFee: whole(e.target.value) }) })] })) : null, initial ? _jsx("p", { className: "role-hint full", children: t("passes.priceNote") }) : null, problem ? _jsx(Alert, { tone: "error", children: problem }) : null, error ? _jsx(Alert, { tone: "error", children: String(error.message) }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("ui.cancel") }), _jsx("button", { className: "primary-button", disabled: create.isPending || update.isPending, children: t("ui.save") })] })] }) }));
}
