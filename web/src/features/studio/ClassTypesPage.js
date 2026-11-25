import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Dumbbell, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { useRecordMutations, useRecords } from "./model";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { useRemove } from "./removal";
const NEW_TYPE = { name: "", description: "", durationMinutes: 60, defaultCapacity: 15, color: "#0d7a62", isArchived: false };
export function ClassTypesPage() {
    const { t } = useT();
    const types = useRecords("classType");
    const remove = useRemove();
    const [editing, setEditing] = useState(null);
    const rows = (types.data ?? []).filter((t) => !t.isArchived);
    return (_jsxs("section", { children: [_jsx(PageHeader, { help: t("help.classTypes"), title: t("nav.classTypes"), subtitle: t("classTypes.subtitle"), actions: _jsxs("button", { className: "primary-button", onClick: () => setEditing(NEW_TYPE), children: [_jsx(Plus, { size: 16 }), " ", t("classTypes.add")] }) }), types.error ? _jsx(Alert, { tone: "error", children: String(types.error.message) }) : null, rows.length === 0 && !types.isLoading ? (_jsx(EmptyState, { icon: _jsx(Dumbbell, { size: 28 }), title: t("classTypes.empty.title"), description: t("classTypes.empty.text") })) : (_jsx(DataTable, { rows: rows, columns: [
                    { key: "name", header: t("classTypes.col.class"), render: (type) => _jsxs("span", { className: "name-with-dot", children: [_jsx("i", { style: { background: type.color } }), " ", _jsx("strong", { children: type.name })] }) },
                    { key: "len", header: t("classTypes.col.length"), render: (type) => t("classTypes.minutes", { count: type.durationMinutes }) },
                    { key: "cap", header: t("classTypes.col.defaultSpots"), render: (type) => type.defaultCapacity },
                    { key: "desc", header: t("classTypes.col.description"), render: (type) => _jsx("span", { className: "muted", children: type.description }) },
                    {
                        key: "actions", header: "", render: (type) => (_jsxs("div", { className: "row-actions", children: [_jsx("button", { className: "icon-button", "aria-label": t("ui.edit", { name: type.name }), onClick: () => setEditing(type), children: _jsx(Pencil, { size: 16 }) }), _jsx("button", { className: "icon-button", "aria-label": t("ui.archive", { name: type.name }), title: t("ui.archive", { name: type.name }), onClick: () => void remove("classType", type.itemId, type.name), children: _jsx(Trash2, { size: 16 }) })] }))
                    }
                ] })), editing ? _jsx(ClassTypeDialog, { initial: editing, onClose: () => setEditing(null) }) : null] }));
}
function ClassTypeDialog({ initial, onClose }) {
    const { t } = useT();
    const { create, update } = useRecordMutations("classType");
    const [form, setForm] = useState({ ...NEW_TYPE, ...initial });
    async function save(event) {
        event.preventDefault();
        const input = {
            name: form.name, description: form.description, color: form.color, isArchived: false,
            durationMinutes: Number(form.durationMinutes), defaultCapacity: Number(form.defaultCapacity)
        };
        if (initial.itemId)
            await update.mutateAsync({ itemId: initial.itemId, input });
        else
            await create.mutateAsync(input);
        onClose();
    }
    const error = create.error ?? update.error;
    return (_jsx(Modal, { title: initial.itemId ? t("classTypes.edit") : t("classTypes.add"), onClose: onClose, children: _jsxs("form", { className: "form-grid", onSubmit: save, children: [_jsx(FormField, { label: t("classTypes.field.name"), required: true, value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }), placeholder: "Vinyasa Yoga" }), _jsxs("label", { className: "form-field", children: [_jsx("span", { children: t("classTypes.field.colour") }), _jsx("input", { type: "color", value: form.color, onChange: (e) => setForm({ ...form, color: e.target.value }) })] }), _jsx(FormField, { label: t("classTypes.field.length"), type: "number", min: 5, max: 240, required: true, value: form.durationMinutes, onChange: (e) => setForm({ ...form, durationMinutes: Number(e.target.value) }) }), _jsx(FormField, { label: t("classTypes.col.defaultSpots"), type: "number", min: 1, max: 500, required: true, value: form.defaultCapacity, onChange: (e) => setForm({ ...form, defaultCapacity: Number(e.target.value) }) }), _jsxs("label", { className: "form-field full", children: [_jsx("span", { children: t("classTypes.col.description") }), _jsx("input", { value: form.description, onChange: (e) => setForm({ ...form, description: e.target.value }), placeholder: t("classTypes.field.descriptionPlaceholder") })] }), error ? _jsx(Alert, { tone: "error", children: String(error.message) }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("ui.cancel") }), _jsx("button", { className: "primary-button", disabled: create.isPending || update.isPending, children: t("ui.save") })] })] }) }));
}
