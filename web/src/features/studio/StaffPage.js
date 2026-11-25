import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Mail, Pencil, Power, Users } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { useRecordMutations, useRecords, useStudioId } from "./model";
import { callFunction, FunctionError, STAFF_ACCESS_FUNCTION_ID } from "../../lib/blocks/functions";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
const ROLE_LABEL = { owner: "staff.role.owner", frontdesk: "staff.role.frontdesk", instructor: "staff.role.instructor" };
const ROLE_HINT = { owner: "staff.hint.owner", frontdesk: "staff.hint.frontdesk", instructor: "staff.hint.instructor" };
const INVITE_ROLES = ["frontdesk", "instructor"];
// Error codes the staff-access function answers with (web/functions/staff-access).
const ERROR_TEXT = {
    bad_name: "staff.error.badName",
    bad_email: "staff.error.badEmail",
    already_staff: "staff.error.alreadyStaff",
    email_taken: "staff.error.emailTaken",
    network: "staff.error.network",
    pending: "ui.error.pending"
};
function errorText(t, caught) {
    const code = caught instanceof FunctionError ? caught.code : "unknown";
    return t(ERROR_TEXT[code] ?? "staff.error.unknown");
}
export function StaffPage() {
    const { t } = useT();
    const staff = useRecords("staff");
    const me = useMyStudio();
    const [editing, setEditing] = useState(null);
    const [inviting, setInviting] = useState(false);
    const [switching, setSwitching] = useState(null);
    const [notice, setNotice] = useState();
    const rows = (staff.data ?? []).filter((s) => !s.isArchived);
    const invitesReady = Boolean(STAFF_ACCESS_FUNCTION_ID);
    return (_jsxs("section", { children: [_jsx(PageHeader, { help: t("help.staff"), title: t("nav.staff"), subtitle: t("staff.subtitle"), actions: _jsxs("button", { className: "primary-button", disabled: !invitesReady, onClick: () => { setNotice(undefined); setInviting(true); }, children: [_jsx(Mail, { size: 16, "aria-hidden": "true" }), " ", t("staff.invite")] }) }), !invitesReady ? _jsx(Alert, { tone: "info", children: t("staff.invitesNotReady") }) : null, notice ? _jsx(Alert, { tone: "info", children: notice }) : null, staff.error ? _jsx(Alert, { tone: "error", children: String(staff.error.message) }) : null, rows.length === 0 && !staff.isLoading ? (_jsx(EmptyState, { icon: _jsx(Users, { size: 28 }), title: t("staff.empty.title"), description: t("staff.empty.text") })) : (_jsx(DataTable, { rows: rows, columns: [
                    { key: "name", header: t("staff.col.name"), render: (s) => _jsx("strong", { children: s.fullName }) },
                    { key: "role", header: t("staff.col.role"), render: (s) => (ROLE_LABEL[s.role] ? t(ROLE_LABEL[s.role]) : s.role) },
                    { key: "status", header: t("staff.col.status"), render: (s) => _jsx("span", { className: `pill ${s.status === "disabled" ? "pill-neutral" : "pill-good"}`, children: s.status === "disabled" ? t("staff.status.disabled") : t("staff.status.active") }) },
                    { key: "teach", header: t("staff.col.teaches"), render: (s) => (s.canTeach ? t("ui.yes") : t("ui.no")) },
                    { key: "email", header: t("staff.col.email"), render: (s) => s.email },
                    { key: "phone", header: t("staff.col.phone"), render: (s) => s.phone },
                    {
                        key: "actions", header: "", render: (s) => (_jsxs("div", { className: "row-actions", children: [_jsx("button", { className: "icon-button", "aria-label": t("ui.edit", { name: s.fullName }), onClick: () => setEditing(s), children: _jsx(Pencil, { size: 16 }) }), INVITE_ROLES.includes(s.role) && s.userId && s.itemId !== me?.staffId && invitesReady ? (_jsx("button", { className: "icon-button", "aria-label": t(s.status === "disabled" ? "staff.enableNamed" : "staff.disableNamed", { name: s.fullName }), title: t(s.status === "disabled" ? "staff.enable" : "staff.disable"), onClick: () => setSwitching(s), children: _jsx(Power, { size: 16 }) })) : null] }))
                    }
                ] })), editing ? _jsx(EditDialog, { row: editing, onClose: () => setEditing(null) }) : null, inviting ? _jsx(InviteDialog, { onClose: () => setInviting(false), onDone: (email) => { setInviting(false); setNotice(t("staff.invited", { email })); } }) : null, switching ? _jsx(SwitchDialog, { row: switching, onClose: () => setSwitching(null) }) : null] }));
}
function InviteDialog({ onClose, onDone }) {
    const { t } = useT();
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const [form, setForm] = useState({ fullName: "", email: "", phone: "", role: "frontdesk", canTeach: false });
    const [pending, setPending] = useState(false);
    const [error, setError] = useState();
    async function send(event) {
        event.preventDefault();
        setPending(true);
        setError(undefined);
        try {
            await callFunction(STAFF_ACCESS_FUNCTION_ID, "invite", form);
            await queryClient.invalidateQueries({ queryKey: ["records", studioId, "staff"] });
            onDone(form.email.trim());
        }
        catch (caught) {
            setError(errorText(t, caught));
            setPending(false);
        }
    }
    return (_jsx(Modal, { title: t("staff.invite"), onClose: onClose, children: _jsxs("form", { className: "form-grid", onSubmit: send, children: [_jsx("p", { className: "role-hint full", children: t("staff.inviteAbout") }), _jsx(FormField, { label: t("staff.field.fullName"), required: true, value: form.fullName, onChange: (e) => setForm({ ...form, fullName: e.target.value }) }), _jsx(FormField, { label: t("staff.col.email"), type: "email", required: true, value: form.email, onChange: (e) => setForm({ ...form, email: e.target.value }) }), _jsx(SelectField, { label: t("staff.col.role"), value: form.role, onChange: (e) => {
                        const role = e.target.value;
                        setForm({ ...form, role, canTeach: role === "instructor" ? true : form.canTeach });
                    }, options: INVITE_ROLES.map((value) => ({ value, label: t(ROLE_LABEL[value]) })) }), _jsx(FormField, { label: t("staff.col.phone"), value: form.phone, onChange: (e) => setForm({ ...form, phone: e.target.value }) }), _jsx("p", { className: "role-hint full", children: t(ROLE_HINT[form.role]) }), _jsxs("label", { className: "check-field", children: [_jsx("input", { type: "checkbox", checked: form.canTeach, disabled: form.role === "instructor", onChange: (e) => setForm({ ...form, canTeach: e.target.checked }) }), _jsx("span", { children: t("staff.canTeach") })] }), error ? _jsx(Alert, { tone: "error", children: error }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("ui.cancel") }), _jsx("button", { className: "primary-button", disabled: pending, children: pending ? t("staff.sending") : t("staff.sendInvite") })] })] }) }));
}
function SwitchDialog({ row, onClose }) {
    const { t } = useT();
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const turningOn = row.status === "disabled";
    const [pending, setPending] = useState(false);
    const [error, setError] = useState();
    async function confirm() {
        setPending(true);
        setError(undefined);
        try {
            await callFunction(STAFF_ACCESS_FUNCTION_ID, "status", { staffId: row.itemId, active: turningOn });
            await queryClient.invalidateQueries({ queryKey: ["records", studioId, "staff"] });
            onClose();
        }
        catch (caught) {
            setError(errorText(t, caught));
            setPending(false);
        }
    }
    return (_jsx(Modal, { title: t(turningOn ? "staff.enableTitle" : "staff.disableTitle", { name: row.fullName }), onClose: onClose, children: _jsxs("div", { className: "form-grid", children: [_jsx("p", { className: "full", children: t(turningOn ? "staff.enableText" : "staff.disableText") }), error ? _jsx(Alert, { tone: "error", children: error }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("ui.cancel") }), _jsx("button", { className: "primary-button", disabled: pending, onClick: () => void confirm(), children: t(turningOn ? "staff.enable" : "staff.disable") })] })] }) }));
}
// Name, phone and "can teach" only: the role and email belong to the person's login.
function EditDialog({ row, onClose }) {
    const { t } = useT();
    const { update } = useRecordMutations("staff");
    const [form, setForm] = useState({ fullName: row.fullName, phone: row.phone ?? "", canTeach: row.canTeach });
    async function save(event) {
        event.preventDefault();
        await update.mutateAsync({ itemId: row.itemId, input: { fullName: form.fullName.trim(), phone: form.phone.trim(), canTeach: row.role === "instructor" ? true : form.canTeach } });
        onClose();
    }
    return (_jsx(Modal, { title: t("staff.edit"), onClose: onClose, children: _jsxs("form", { className: "form-grid", onSubmit: save, children: [_jsx(FormField, { label: t("staff.field.fullName"), required: true, value: form.fullName, onChange: (e) => setForm({ ...form, fullName: e.target.value }) }), _jsx(FormField, { label: t("staff.col.phone"), value: form.phone, onChange: (e) => setForm({ ...form, phone: e.target.value }) }), _jsxs("p", { className: "role-hint full", children: [t(ROLE_LABEL[row.role] ?? "staff.role.instructor"), " \u00B7 ", row.email] }), _jsxs("label", { className: "check-field", children: [_jsx("input", { type: "checkbox", checked: form.canTeach, disabled: row.role === "instructor", onChange: (e) => setForm({ ...form, canTeach: e.target.checked }) }), _jsx("span", { children: t("staff.canTeach") })] }), update.error ? _jsx(Alert, { tone: "error", children: String(update.error.message) }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("ui.cancel") }), _jsx("button", { className: "primary-button", disabled: update.isPending, children: t("ui.save") })] })] }) }));
}
