import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { FileSpreadsheet, Pencil, QrCode, Search, Ticket, UserPlus, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { Photo } from "../../shared/ui/Photo";
import { PhotoPicker } from "../../shared/ui/PhotoPicker";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { ImportMembersDialog } from "./ImportMembersDialog";
import { MemberPassesDialog } from "./MemberPassesDialog";
import { useRemove } from "../studio/removal";
import { MemberQrCard } from "./MemberQrCard";
import { MemberAppLogin } from "./MemberAppLogin";
import { RoadPill } from "./RoadPill";
import { useRoads } from "./useRoads";
import { byId, useRecordMutations, useRecords } from "../studio/model";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { displayPhone, maskMemberPhone, findByPhone, matchesSearch, nextMemberNo, normalizePhone } from "./memberRules";
// Members of the signed-in person's studio. Owner and front desk add and edit; an instructor
// only looks, and sees the last 3 phone digits (FR-SAFE-06).
export function MembersPage() {
    const { t, language } = useT();
    const { roles } = useAppRoles();
    const canEdit = hasAnyRole(roles, ["owner", "frontdesk"]);
    const members = useRecords("member");
    const branches = byId(useRecords("location").data);
    const [query, setQuery] = useState("");
    // "N" (FR-PRO-01) arrives as /members?new=1 and opens the add form.
    const [editing, setEditing] = useState(() => (new URLSearchParams(window.location.search).get("new") === "1" ? "new" : null));
    const [importing, setImporting] = useState(false);
    const [passesOf, setPassesOf] = useState(null);
    const [qrOf, setQrOf] = useState(null);
    const roads = useRoads();
    const studioName = useMyStudio()?.studioName ?? "";
    const all = members.data ?? [];
    const rows = useMemo(() => all.filter((m) => m.status !== "archived" && matchesSearch(m, query)).sort((a, b) => (a.memberNo ?? "").localeCompare(b.memberNo ?? "")), [all, query]);
    const phoneOf = (m) => (canEdit && m.phone ? displayPhone(m.phone) : maskMemberPhone(m));
    const joined = (iso) => (iso ? new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" }) : "—");
    return (_jsxs("section", { children: [_jsx(PageHeader, { title: t("nav.members"), subtitle: t("members.subtitle"), help: t("help.members"), actions: canEdit ? (_jsxs(_Fragment, { children: [_jsxs("button", { className: "icon-button", onClick: () => setImporting(true), children: [_jsx(FileSpreadsheet, { size: 16, "aria-hidden": "true" }), " ", t("import.open")] }), _jsxs("button", { className: "primary-button", onClick: () => setEditing("new"), children: [_jsx(UserPlus, { size: 16, "aria-hidden": "true" }), " ", t("members.add")] })] })) : undefined }), _jsxs("div", { className: "members-bar", children: [_jsxs("label", { className: "search-box", children: [_jsx(Search, { size: 16, "aria-hidden": "true" }), _jsx("input", { type: "search", value: query, placeholder: t("members.searchPlaceholder"), "aria-label": t("members.search"), onChange: (e) => setQuery(e.target.value) })] }), _jsx("span", { className: "muted-text", children: t("members.count", { shown: rows.length, total: all.length }) })] }), members.error ? _jsx(Alert, { tone: "error", children: String(members.error.message) }) : null, rows.length === 0 && !members.isLoading ? (_jsx(EmptyState, { icon: _jsx(UsersRound, { size: 28 }), title: query ? t("members.noMatch.title") : t("members.empty.title"), description: query ? t("members.noMatch.text") : t("members.empty.text") })) : (_jsx(DataTable, { rows: rows, columns: [
                    { key: "no", header: t("members.col.no"), render: (m) => _jsx("span", { className: "tabular", children: m.memberNo }) },
                    { key: "name", header: t("members.col.name"), render: (m) => _jsxs("span", { className: "member-name", children: [_jsx(Photo, { fileId: m.photoFileId, name: m.fullName }), " ", _jsx("strong", { children: m.fullName })] }) },
                    { key: "phone", header: t("members.col.phone"), render: (m) => _jsx("span", { className: "tabular", children: phoneOf(m) }) },
                    { key: "branch", header: t("members.col.branch"), render: (m) => branches.get(m.homeLocationId)?.name ?? "—" },
                    { key: "joined", header: t("members.col.joined"), render: (m) => joined(m.joinedOn) },
                    { key: "road", header: t("road.col"), render: (m) => { const road = roads.get(m.itemId); return road ? _jsx(RoadPill, { road: road }) : null; } },
                    ...(canEdit ? [{ key: "edit", header: "", render: (m) => (_jsxs("span", { className: "row-actions", children: [_jsxs("button", { className: "icon-button", onClick: () => setPassesOf(m), children: [_jsx(Ticket, { size: 16, "aria-hidden": "true" }), " ", t("memberPasses.button")] }), _jsx("button", { className: "icon-button qr-button", "aria-label": t("qr.cardTitle", { name: m.fullName }), title: t("qr.cardTitle", { name: m.fullName }), onClick: () => setQrOf(m), children: _jsx(QrCode, { size: 16 }) }), _jsx("button", { className: "icon-button", "aria-label": t("ui.edit", { name: m.fullName }), onClick: () => setEditing(m), children: _jsx(Pencil, { size: 16 }) })] })) }] : [])
                ] })), qrOf ? _jsx(MemberQrCard, { member: qrOf, studioName: studioName, onClose: () => setQrOf(null) }) : null, passesOf ? _jsx(MemberPassesDialog, { member: passesOf, onClose: () => setPassesOf(null) }) : null, importing ? _jsx(ImportMembersDialog, { onClose: () => setImporting(false) }) : null, editing ? _jsx(MemberDialog, { initial: editing === "new" ? undefined : editing, members: all, onOpen: (m) => setEditing(m), onClose: () => setEditing(null) }, editing === "new" ? "new" : editing.itemId) : null] }));
}
const GENDERS = ["", "female", "male", "other"];
function MemberDialog({ initial, members, onOpen, onClose }) {
    const { t } = useT();
    const { create, update } = useRecordMutations("member");
    const remove = useRemove();
    const branches = (useRecords("location").data ?? []).filter((b) => !b.isArchived);
    const [form, setForm] = useState({
        fullName: initial?.fullName ?? "", phone: initial ? displayPhone(initial.phone ?? "") : "", email: initial?.email ?? "",
        gender: initial?.gender ?? "", homeLocationId: initial?.homeLocationId ?? branches[0]?.itemId ?? "", notes: initial?.notes ?? "",
        photoFileId: initial?.photoFileId ?? ""
    });
    const studioId = useMyStudio()?.studioId ?? "";
    const [problem, setProblem] = useState();
    const [duplicate, setDuplicate] = useState();
    async function save(event) {
        event.preventDefault();
        setProblem(undefined);
        setDuplicate(undefined);
        const phone = normalizePhone(form.phone);
        if (form.fullName.trim().length < 2) {
            setProblem(t("members.error.name"));
            return;
        }
        if (!phone) {
            setProblem(t("members.error.phone"));
            return;
        }
        const other = findByPhone(members.filter((m) => m.itemId !== initial?.itemId && m.status !== "archived"), phone);
        if (other) {
            setDuplicate(other);
            return;
        }
        const input = {
            fullName: form.fullName.trim(), phone, phoneLast4: phone.slice(-4), email: form.email.trim(),
            gender: form.gender, homeLocationId: form.homeLocationId, notes: form.notes.trim(), photoFileId: form.photoFileId
        };
        if (initial)
            await update.mutateAsync({ itemId: initial.itemId, input });
        else
            await create.mutateAsync({ ...input, memberNo: nextMemberNo(members.map((m) => m.memberNo)), joinedOn: new Date().toISOString(), status: "active" });
        onClose();
    }
    const error = create.error ?? update.error;
    return (_jsx(Modal, { title: initial ? t("members.edit", { name: initial.fullName }) : t("members.add"), onClose: onClose, children: _jsxs("form", { className: "form-grid", onSubmit: save, children: [_jsx("p", { className: "role-hint full", children: t("members.formAbout") }), _jsx(PhotoPicker, { label: t("members.photo"), fileId: form.photoFileId, name: form.fullName, tags: `member-photo,${studioId}`, onChange: (photoFileId) => setForm({ ...form, photoFileId }) }), _jsx(FormField, { label: t("members.col.name"), required: true, value: form.fullName, onChange: (e) => setForm({ ...form, fullName: e.target.value }) }), _jsx(FormField, { label: t("members.col.phone"), type: "tel", required: true, placeholder: "01712-345678", value: form.phone, onChange: (e) => setForm({ ...form, phone: e.target.value }) }), _jsx(FormField, { label: t("staff.col.email"), type: "email", value: form.email, onChange: (e) => setForm({ ...form, email: e.target.value }) }), _jsx(SelectField, { label: t("members.field.gender"), value: form.gender, onChange: (e) => setForm({ ...form, gender: e.target.value }), options: GENDERS.map((g) => ({ value: g, label: t(g ? `members.gender.${g}` : "members.gender.none") })) }), _jsx(SelectField, { label: t("members.col.branch"), value: form.homeLocationId, onChange: (e) => setForm({ ...form, homeLocationId: e.target.value }), options: branches.map((b) => ({ value: b.itemId, label: b.name })) }), _jsx(FormField, { label: t("members.field.notes"), value: form.notes, onChange: (e) => setForm({ ...form, notes: e.target.value }) }), problem ? _jsx(Alert, { tone: "error", children: problem }) : null, duplicate ? (_jsxs(Alert, { tone: "warn", children: [t("members.duplicate", { name: duplicate.fullName, no: duplicate.memberNo }), " ", _jsx("button", { type: "button", className: "link-button", onClick: () => onOpen(duplicate), children: t("members.openExisting", { name: duplicate.fullName }) })] })) : null, error ? _jsx(Alert, { tone: "error", children: String(error.message) }) : null, initial ? _jsx(MemberAppLogin, { member: initial }) : null, _jsxs("div", { className: "form-actions", children: [initial ? _jsx("button", { type: "button", className: "icon-button remove-button", onClick: () => { void remove("member", initial.itemId, initial.fullName); onClose(); }, children: t("ui.removeRestorable") }) : null, _jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("ui.cancel") }), _jsx("button", { className: "primary-button", disabled: create.isPending || update.isPending, children: t("ui.save") })] })] }) }));
}
