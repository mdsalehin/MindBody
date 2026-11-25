import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Landmark, Plus } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { recordStore } from "../../lib/blocks/records";
import { callFunction, FunctionError, STUDIO_ADMIN_FUNCTION_ID } from "../../lib/blocks/functions";
import { TEST_STUDIO } from "../../lib/studio/myStudio";
import { useT } from "../../lib/i18n/LocalizationProvider";
// The platform admin reads every studio: the Data rules let platform-admin read Studio and StaffMember.
const studios = recordStore("Studio", "Studios", ["name", "businessType", "graceDays", "isActive"]);
const owners = recordStore("StaffMember", "StaffMembers", ["fullName", "email", "role", "status"]);
const TYPE_LABEL = { gym: "admin.type.gym", studio: "admin.type.studio" };
const ERROR_TEXT = {
    bad_studio_name: "admin.error.badStudioName",
    bad_name: "staff.error.badName",
    bad_email: "staff.error.badEmail",
    studio_name_taken: "admin.error.nameTaken",
    email_taken: "staff.error.emailTaken",
    network: "staff.error.network",
    pending: "ui.error.pending"
};
async function loadStudios() {
    const [studioRows, ownerRows] = await Promise.all([studios.listWhere({}), owners.listWhere({ role: "owner" })]);
    const ownerOf = new Map();
    for (const row of ownerRows)
        ownerOf.set(row.studioId, [...(ownerOf.get(row.studioId) ?? []), row]);
    return studioRows
        .filter((row) => row.studioId && row.studioId !== TEST_STUDIO)
        .map((row) => ({ ...row, owners: ownerOf.get(row.studioId) ?? [] }))
        .sort((a, b) => a.name.localeCompare(b.name));
}
export function AdminStudiosPage() {
    const { t } = useT();
    const list = useQuery({ queryKey: ["admin", "studios"], queryFn: loadStudios });
    const [creating, setCreating] = useState(false);
    const [notice, setNotice] = useState();
    const ready = Boolean(STUDIO_ADMIN_FUNCTION_ID);
    const rows = list.data ?? [];
    return (_jsxs("section", { children: [_jsx(PageHeader, { title: t("nav.studios"), subtitle: t("admin.subtitle"), help: t("help.adminStudios"), actions: _jsxs("button", { className: "primary-button", disabled: !ready, onClick: () => { setNotice(undefined); setCreating(true); }, children: [_jsx(Plus, { size: 16, "aria-hidden": "true" }), " ", t("admin.new")] }) }), notice ? _jsx(Alert, { tone: "info", children: notice }) : null, list.error ? _jsx(Alert, { tone: "error", children: String(list.error.message) }) : null, rows.length === 0 && !list.isLoading ? (_jsx(EmptyState, { icon: _jsx(Landmark, { size: 28 }), title: t("admin.empty.title"), description: t("admin.empty.text") })) : (_jsx(DataTable, { rows: rows.map((row) => ({ ...row, itemId: row.itemId })), columns: [
                    { key: "name", header: t("admin.col.studio"), render: (s) => _jsx("strong", { children: s.name }) },
                    { key: "type", header: t("admin.col.type"), render: (s) => { const key = TYPE_LABEL[s.businessType]; return key ? t(key) : s.businessType || "—"; } },
                    { key: "owner", header: t("admin.col.owner"), render: (s) => s.owners.length ? s.owners.map((o) => _jsxs("div", { children: [o.fullName, " ", _jsxs("span", { className: "muted-text", children: ["\u00B7 ", o.email] })] }, o.email)) : "—" },
                    { key: "grace", header: t("admin.col.grace"), render: (s) => (s.graceDays ?? "—") },
                    { key: "status", header: t("staff.col.status"), render: (s) => _jsx("span", { className: `pill ${s.isActive === false ? "pill-neutral" : "pill-good"}`, children: s.isActive === false ? t("staff.status.disabled") : t("staff.status.active") }) }
                ] })), creating ? _jsx(NewStudioDialog, { onClose: () => setCreating(false), onDone: (email, name) => { setCreating(false); setNotice(t("admin.created", { name, email })); } }) : null] }));
}
function NewStudioDialog({ onClose, onDone }) {
    const { t } = useT();
    const queryClient = useQueryClient();
    const [form, setForm] = useState({ studioName: "", businessType: "gym", ownerName: "", ownerEmail: "" });
    const [pending, setPending] = useState(false);
    const [error, setError] = useState();
    async function send(event) {
        event.preventDefault();
        setPending(true);
        setError(undefined);
        try {
            await callFunction(STUDIO_ADMIN_FUNCTION_ID, "create", form);
            await queryClient.invalidateQueries({ queryKey: ["admin", "studios"] });
            onDone(form.ownerEmail.trim(), form.studioName.trim());
        }
        catch (caught) {
            const code = caught instanceof FunctionError ? caught.code : "unknown";
            setError(t(ERROR_TEXT[code] ?? "staff.error.unknown"));
            setPending(false);
        }
    }
    return (_jsx(Modal, { title: t("admin.new"), onClose: onClose, children: _jsxs("form", { className: "form-grid", onSubmit: send, children: [_jsx("p", { className: "role-hint full", children: t("admin.newAbout") }), _jsx(FormField, { label: t("admin.field.studioName"), required: true, value: form.studioName, onChange: (e) => setForm({ ...form, studioName: e.target.value }) }), _jsx(SelectField, { label: t("admin.col.type"), value: form.businessType, onChange: (e) => setForm({ ...form, businessType: e.target.value }), options: [{ value: "gym", label: t("admin.type.gym") }, { value: "studio", label: t("admin.type.studio") }] }), _jsx(FormField, { label: t("admin.field.ownerName"), required: true, value: form.ownerName, onChange: (e) => setForm({ ...form, ownerName: e.target.value }) }), _jsx(FormField, { label: t("admin.field.ownerEmail"), type: "email", required: true, value: form.ownerEmail, onChange: (e) => setForm({ ...form, ownerEmail: e.target.value }) }), error ? _jsx(Alert, { tone: "error", children: error }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("ui.cancel") }), _jsx("button", { className: "primary-button", disabled: pending, children: pending ? t("admin.creating") : t("admin.create") })] })] }) }));
}
