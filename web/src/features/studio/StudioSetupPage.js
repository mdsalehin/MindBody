import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Building2, DoorOpen, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Alert } from "../../shared/ui/Alert";
import { PhotoPicker } from "../../shared/ui/PhotoPicker";
import { HolidaysPanel } from "./HolidaysPanel";
import { byId, useRecordMutations, useRecords, useStudioId } from "./model";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { CAPACITY_MAX, CAPACITY_MIN, GRACE_MAX, GRACE_MIN, isCapacityValid, isGraceValid } from "../setup/setupProgress";
import { useRemove } from "./removal";
const EMPTY_STUDIO = {
    name: "", currencyCode: "BDT", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    primaryColor: "#0d7a62", logoUrl: "", freeCancelHours: 12,
    businessType: "gym", phone: "", address: "", graceDays: 3, opensAt: "", closesAt: "", logoFileId: ""
};
export function StudioSetupPage() {
    const { t } = useT();
    return (_jsxs("section", { children: [_jsx(PageHeader, { title: t("nav.setup"), subtitle: t("setup.subtitle"), help: t("help.setup") }), _jsx(StudioProfile, {}), _jsxs("div", { className: "two-col", children: [_jsx(Locations, {}), _jsx(Rooms, {})] }), _jsx(HolidaysPanel, {})] }));
}
function StudioProfile() {
    const { t } = useT();
    const studios = useRecords("studio");
    const { create, update } = useRecordMutations("studio");
    const existing = studios.data?.[0];
    const [form, setForm] = useState(EMPTY_STUDIO);
    const [saved, setSaved] = useState(false);
    const [rangeError, setRangeError] = useState();
    const studioId = useStudioId();
    useEffect(() => {
        // Blocks sends null for a field never saved (the sample studio has no colour or logo);
        // fall back to the empty value so every input stays controlled.
        if (existing) {
            const keys = Object.keys(EMPTY_STUDIO);
            setForm(Object.fromEntries(keys.map((key) => [key, existing[key] ?? EMPTY_STUDIO[key]])));
        }
    }, [existing]);
    async function save(event) {
        event.preventDefault();
        setSaved(false);
        setRangeError(undefined);
        if (!isGraceValid(form.graceDays)) {
            setRangeError(t("setup.error.grace", { min: GRACE_MIN, max: GRACE_MAX }));
            return;
        }
        const input = { ...form, freeCancelHours: Number(form.freeCancelHours), graceDays: Number(form.graceDays) };
        if (existing)
            await update.mutateAsync({ itemId: existing.itemId, input });
        else
            await create.mutateAsync(input);
        setSaved(true);
    }
    const error = create.error ?? update.error ?? studios.error;
    return (_jsxs("form", { className: "panel", onSubmit: save, children: [_jsxs("div", { className: "panel-title", children: [_jsx(Building2, { size: 16 }), " ", t("setup.profile.title")] }), _jsxs("div", { className: "form-grid", children: [_jsx(FormField, { label: t("setup.field.studioName"), required: true, value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }), placeholder: "Flow Yoga" }), _jsx(FormField, { label: t("setup.field.currency"), required: true, maxLength: 3, value: form.currencyCode, onChange: (e) => setForm({ ...form, currencyCode: e.target.value.toUpperCase() }) }), _jsx(FormField, { label: t("setup.field.timeZone"), required: true, value: form.timeZone, onChange: (e) => setForm({ ...form, timeZone: e.target.value }), placeholder: "Asia/Dhaka" }), _jsx(SelectField, { label: t("setup.field.businessType"), value: form.businessType, onChange: (e) => setForm({ ...form, businessType: e.target.value }), options: [{ value: "gym", label: t("admin.type.gym") }, { value: "studio", label: t("admin.type.studio") }] }), _jsx(FormField, { label: t("setup.field.graceDays"), type: "number", value: form.graceDays, onChange: (e) => setForm({ ...form, graceDays: Number(e.target.value) }) }), _jsx(FormField, { label: t("wizard.field.phone"), type: "tel", value: form.phone, onChange: (e) => setForm({ ...form, phone: e.target.value }) }), _jsx(FormField, { label: t("setup.field.address"), value: form.address, onChange: (e) => setForm({ ...form, address: e.target.value }) }), _jsx(FormField, { label: t("wizard.field.opensAt"), type: "time", value: form.opensAt, onChange: (e) => setForm({ ...form, opensAt: e.target.value }) }), _jsx(FormField, { label: t("wizard.field.closesAt"), type: "time", value: form.closesAt, onChange: (e) => setForm({ ...form, closesAt: e.target.value }) }), _jsx(FormField, { label: t("setup.field.freeCancel"), type: "number", min: 0, max: 72, value: form.freeCancelHours, onChange: (e) => setForm({ ...form, freeCancelHours: Number(e.target.value) }) }), _jsxs("label", { className: "form-field", children: [_jsx("span", { children: t("setup.field.brandColour") }), _jsx("input", { type: "color", value: form.primaryColor, onChange: (e) => setForm({ ...form, primaryColor: e.target.value }) })] }), _jsx(PhotoPicker, { label: t("setup.logo"), fileId: form.logoFileId, name: form.name, tags: `studio-logo,${studioId ?? ""}`, onChange: (logoFileId) => setForm({ ...form, logoFileId }) }), _jsxs("div", { className: "form-actions", children: [saved ? _jsx("span", { className: "pill pill-good", children: t("ui.saved") }) : null, _jsx("button", { className: "primary-button", disabled: create.isPending || update.isPending, children: existing ? t("setup.saveChanges") : t("setup.createStudio") })] })] }), rangeError ? _jsx(Alert, { tone: "error", children: rangeError }) : null, error ? _jsx(Alert, { tone: "error", children: String(error.message ?? error) }) : null] }));
}
function Locations() {
    const { t } = useT();
    const locations = useRecords("location");
    const { create, update } = useRecordMutations("location");
    const remove = useRemove();
    const [name, setName] = useState("");
    const [address, setAddress] = useState("");
    const active = (locations.data ?? []).filter((l) => !l.isArchived);
    async function add(event) {
        event.preventDefault();
        await create.mutateAsync({ name, address, isArchived: false });
        setName("");
        setAddress("");
    }
    return (_jsxs("div", { className: "panel", children: [_jsxs("div", { className: "panel-title", children: [_jsx(Building2, { size: 16 }), " ", t("setup.branches.title")] }), active.length === 0 ? _jsx("p", { className: "muted", children: t("setup.branches.empty") }) : (_jsx("ul", { className: "plain-list", children: active.map((l) => (_jsxs("li", { children: [_jsxs("div", { children: [_jsx("strong", { children: l.name }), _jsx("small", { children: l.address })] }), _jsx("button", { className: "icon-button", "aria-label": t("ui.archive", { name: l.name }), title: t("ui.archive", { name: l.name }), onClick: () => void remove("location", l.itemId, l.name), children: _jsx(Trash2, { size: 16 }) })] }, l.itemId))) })), _jsxs("form", { className: "inline-form", onSubmit: add, children: [_jsx(FormField, { label: t("setup.field.branchName"), required: true, value: name, onChange: (e) => setName(e.target.value), placeholder: "Dhanmondi" }), _jsx(FormField, { label: t("setup.field.address"), value: address, onChange: (e) => setAddress(e.target.value) }), _jsxs("button", { className: "primary-button", disabled: create.isPending, children: [_jsx(Plus, { size: 16 }), " ", t("ui.add")] })] })] }));
}
function Rooms() {
    const { t } = useT();
    const locations = useRecords("location");
    const rooms = useRecords("room");
    const { create, update } = useRecordMutations("room");
    const remove = useRemove();
    const [locationId, setLocationId] = useState("");
    const [name, setName] = useState("");
    const [capacity, setCapacity] = useState(15);
    const [capacityError, setCapacityError] = useState();
    const locationMap = byId(locations.data);
    const activeLocations = (locations.data ?? []).filter((l) => !l.isArchived);
    const active = (rooms.data ?? []).filter((r) => !r.isArchived);
    async function add(event) {
        event.preventDefault();
        setCapacityError(undefined);
        if (!isCapacityValid(capacity)) {
            setCapacityError(t("setup.error.capacity", { min: CAPACITY_MIN, max: CAPACITY_MAX }));
            return;
        }
        await create.mutateAsync({ locationId, name, capacity: Number(capacity), isArchived: false });
        setName("");
    }
    return (_jsxs("div", { className: "panel", children: [_jsxs("div", { className: "panel-title", children: [_jsx(DoorOpen, { size: 16 }), " ", t("setup.rooms.title")] }), active.length === 0 ? _jsx("p", { className: "muted", children: t("setup.rooms.empty") }) : (_jsx("ul", { className: "plain-list", children: active.map((r) => (_jsxs("li", { children: [_jsxs("div", { children: [_jsx("strong", { children: r.name }), _jsxs("small", { children: [locationMap.get(r.locationId)?.name ?? t("setup.rooms.unknownBranch"), " \u00B7 ", t("setup.rooms.upTo", { count: r.capacity })] })] }), _jsx("button", { className: "icon-button", "aria-label": t("ui.archive", { name: r.name }), title: t("ui.archive", { name: r.name }), onClick: () => void remove("room", r.itemId, r.name), children: _jsx(Trash2, { size: 16 }) })] }, r.itemId))) })), _jsxs("form", { className: "inline-form", onSubmit: add, children: [_jsx(SelectField, { label: t("setup.field.branch"), required: true, value: locationId, onChange: (e) => setLocationId(e.target.value), placeholder: t("ui.choose"), options: activeLocations.map((l) => ({ value: l.itemId, label: l.name })) }), _jsx(FormField, { label: t("setup.field.roomName"), required: true, value: name, onChange: (e) => setName(e.target.value), placeholder: t("setup.field.roomPlaceholder") }), _jsx(FormField, { label: t("setup.field.maxPeople"), type: "number", required: true, value: capacity, onChange: (e) => setCapacity(Number(e.target.value)) }), _jsxs("button", { className: "primary-button", disabled: create.isPending || !locationId, children: [_jsx(Plus, { size: 16 }), " ", t("ui.add")] })] }), capacityError ? _jsx(Alert, { tone: "error", children: capacityError }) : null] }));
}
