import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, DoorOpen, Dumbbell, Minus, Plus, Ticket, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert } from "../../shared/ui/Alert";
import { HelpButton } from "../../shared/ui/HelpButton";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { byId, useRecordMutations, useRecords } from "../studio/model";
import { CAPACITY_MAX, CAPACITY_MIN, clampGrace, defaultPass, doneSteps, GRACE_MAX, GRACE_MIN, isCapacityValid, passProblem, SETUP_STEPS } from "./setupProgress";
// The owner's first-time setup, one question per step (FR-SET-01..04, grace days from the
// brother's feedback). Every step saves straight away, so leaving halfway keeps the work.
function go(path) {
    return (event) => {
        event?.preventDefault();
        window.history.pushState({}, "", path);
        window.dispatchEvent(new PopStateEvent("popstate"));
    };
}
const STEP_TITLE = {
    type: "wizard.type.title", details: "wizard.details.title", branches: "wizard.branches.title", rooms: "wizard.rooms.title", pass: "wizard.pass.title", grace: "wizard.grace.title"
};
export function SetupWizardPage() {
    const { t } = useT();
    const studios = useRecords("studio");
    const locations = useRecords("location");
    const rooms = useRecords("room");
    const passes = useRecords("passType");
    const studio = studios.data?.[0];
    const branchRows = (locations.data ?? []).filter((row) => !row.isArchived);
    const roomRows = (rooms.data ?? []).filter((row) => !row.isArchived);
    const done = doneSteps(studio, branchRows, roomRows, passes.data ?? []);
    const [index, setIndex] = useState(0);
    const [finished, setFinished] = useState(false);
    const step = SETUP_STEPS[index] ?? "type";
    if (studios.isLoading)
        return _jsx("section", { className: "wizard", children: _jsx("p", { className: "muted-text", children: t("ui.loading") }) });
    if (!studio)
        return _jsx("section", { className: "wizard", children: _jsx(Alert, { tone: "error", children: t("wizard.noStudio") }) });
    if (finished) {
        return (_jsx("section", { className: "wizard", children: _jsxs("div", { className: "wizard-card wizard-done", children: [_jsx(CheckCircle2, { size: 44, "aria-hidden": "true" }), _jsx("h1", { children: t("wizard.done.title", { name: studio.name }) }), _jsx("p", { children: t("wizard.done.text") }), _jsxs("div", { className: "wizard-actions", children: [_jsx("a", { className: "icon-button", href: "/", onClick: go("/"), children: t("wizard.done.today") }), _jsxs("a", { className: "primary-button", href: "/staff", onClick: go("/staff"), children: [_jsx(Users, { size: 16, "aria-hidden": "true" }), " ", t("wizard.done.staff")] })] })] }) }));
    }
    const next = () => (index === SETUP_STEPS.length - 1 ? setFinished(true) : setIndex(index + 1));
    const back = () => setIndex(Math.max(0, index - 1));
    return (_jsxs("section", { className: "wizard", children: [_jsxs("header", { className: "wizard-head", children: [_jsx("span", { className: "chip", children: t("wizard.chip") }), _jsxs("div", { className: "page-title-row", children: [_jsx("h1", { children: t("wizard.title") }), _jsx(HelpButton, { text: t("help.wizard") })] }), _jsx("p", { className: "muted-text", children: t("wizard.subtitle") })] }), _jsx("ol", { className: "wizard-steps", "aria-label": t("wizard.progress", { step: index + 1, total: SETUP_STEPS.length }), children: SETUP_STEPS.map((name, i) => (_jsx("li", { className: i === index ? "on" : done.has(name) ? "ok" : "", "aria-current": i === index ? "step" : undefined, children: _jsxs("button", { type: "button", onClick: () => setIndex(i), children: [_jsx("span", { className: "wizard-dot", children: done.has(name) && i !== index ? "✓" : i + 1 }), _jsx("span", { children: t(STEP_TITLE[name]) })] }) }, name))) }), _jsxs("div", { className: "wizard-card", children: [_jsx("p", { className: "wizard-count", children: t("wizard.progress", { step: index + 1, total: SETUP_STEPS.length }) }), _jsx("h2", { children: t(STEP_TITLE[step]) }), step === "type" ? _jsx(TypeStep, { studio: studio, onNext: next }) : null, step === "details" ? _jsx(DetailsStep, { studio: studio, onBack: back, onNext: next }) : null, step === "branches" ? _jsx(BranchesStep, { onBack: back, onNext: next }) : null, step === "rooms" ? _jsx(RoomsStep, { onBack: back, onNext: next }) : null, step === "pass" ? _jsx(PassStep, { businessType: studio.businessType, onBack: back, onNext: next }) : null, step === "grace" ? _jsx(GraceStep, { studio: studio, onBack: back, onNext: next }) : null] })] }));
}
function useSaveStudio(studio) {
    const { update } = useRecordMutations("studio");
    return { save: (input) => update.mutateAsync({ itemId: studio.itemId, input }), update };
}
// `onSkip`: "Later" moves on without saving this step (FR-EASY-02: any question can be skipped).
function Nav({ onBack, onSkip, nextLabel, disabled, pending }) {
    const { t } = useT();
    return (_jsxs("div", { className: "wizard-actions", children: [onBack ? _jsxs("button", { type: "button", className: "icon-button", onClick: onBack, children: [_jsx(ArrowLeft, { size: 16, "aria-hidden": "true" }), " ", t("wizard.back")] }) : _jsx("span", {}), _jsxs("div", { className: "wizard-actions-right", children: [onSkip ? _jsx("button", { type: "button", className: "link-button wizard-later", onClick: onSkip, children: t("wizard.later") }) : null, _jsxs("button", { className: "primary-button", type: "submit", disabled: disabled || pending, children: [pending ? t("wizard.saving") : nextLabel ?? t("wizard.next"), " ", _jsx(ArrowRight, { size: 16, "aria-hidden": "true" })] })] })] }));
}
function TypeStep({ studio, onNext }) {
    const { t } = useT();
    const { save, update } = useSaveStudio(studio);
    const [type, setType] = useState(studio.businessType === "studio" ? "studio" : studio.businessType === "gym" ? "gym" : "");
    async function submit(event) {
        event.preventDefault();
        if (type !== studio.businessType)
            await save({ businessType: type });
        onNext();
    }
    return (_jsxs("form", { onSubmit: submit, className: "wizard-form", children: [_jsx("p", { className: "muted-text", children: t("wizard.type.text") }), _jsx("div", { className: "wizard-choices", role: "radiogroup", "aria-label": t("wizard.type.title"), children: ["gym", "studio"].map((value) => (_jsxs("label", { className: `wizard-choice ${type === value ? "on" : ""}`, children: [_jsx("input", { type: "radio", name: "businessType", value: value, checked: type === value, onChange: () => setType(value) }), value === "gym" ? _jsx(Dumbbell, { size: 26, "aria-hidden": "true" }) : _jsx(Building2, { size: 26, "aria-hidden": "true" }), _jsx("b", { children: t(value === "gym" ? "admin.type.gym" : "admin.type.studio") }), _jsx("span", { children: t(value === "gym" ? "wizard.type.gym" : "wizard.type.studio") })] }, value))) }), _jsx("p", { className: "muted-text small-text", children: t("wizard.type.later") }), update.error ? _jsx(Alert, { tone: "error", children: String(update.error.message) }) : null, _jsx(Nav, { onSkip: onNext, disabled: !type, pending: update.isPending })] }));
}
function DetailsStep({ studio, onBack, onNext }) {
    const { t } = useT();
    const { save, update } = useSaveStudio(studio);
    const [form, setForm] = useState({ name: studio.name ?? "", phone: studio.phone ?? "", address: studio.address ?? "", opensAt: studio.opensAt ?? "", closesAt: studio.closesAt ?? "" });
    async function submit(event) {
        event.preventDefault();
        const input = { name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim(), opensAt: form.opensAt, closesAt: form.closesAt };
        const changed = input.name !== studio.name || input.phone !== (studio.phone ?? "") || input.address !== (studio.address ?? "")
            || input.opensAt !== (studio.opensAt ?? "") || input.closesAt !== (studio.closesAt ?? "");
        if (changed)
            await save(input);
        onNext();
    }
    return (_jsxs("form", { onSubmit: submit, className: "wizard-form", children: [_jsx("p", { className: "muted-text", children: t("wizard.details.text") }), _jsxs("div", { className: "form-grid", children: [_jsx(FormField, { label: t("setup.field.studioName"), required: true, minLength: 2, value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }) }), _jsx(FormField, { label: t("wizard.field.phone"), type: "tel", value: form.phone, placeholder: "+8801\u2026", onChange: (e) => setForm({ ...form, phone: e.target.value }) }), _jsx(FormField, { label: t("setup.field.address"), value: form.address, onChange: (e) => setForm({ ...form, address: e.target.value }) }), _jsx(FormField, { label: t("wizard.field.opensAt"), type: "time", value: form.opensAt, onChange: (e) => setForm({ ...form, opensAt: e.target.value }) }), _jsx(FormField, { label: t("wizard.field.closesAt"), type: "time", value: form.closesAt, onChange: (e) => setForm({ ...form, closesAt: e.target.value }) })] }), update.error ? _jsx(Alert, { tone: "error", children: String(update.error.message) }) : null, _jsx(Nav, { onBack: onBack, onSkip: onNext, disabled: form.name.trim().length < 2, pending: update.isPending })] }));
}
function BranchesStep({ onBack, onNext }) {
    const { t } = useT();
    const branches = (useRecords("location").data ?? []).filter((row) => !row.isArchived);
    const { create } = useRecordMutations("location");
    const [form, setForm] = useState({ name: "", address: "" });
    async function add() {
        if (form.name.trim().length < 2)
            return;
        await create.mutateAsync({ name: form.name.trim(), address: form.address.trim(), isArchived: false });
        setForm({ name: "", address: "" });
    }
    return (_jsxs("form", { onSubmit: (event) => { event.preventDefault(); onNext(); }, className: "wizard-form", children: [_jsx("p", { className: "muted-text", children: t("wizard.branches.text") }), branches.length ? (_jsx("ul", { className: "wizard-list", children: branches.map((row) => _jsxs("li", { children: [_jsx(Building2, { size: 16, "aria-hidden": "true" }), " ", _jsx("b", { children: row.name }), " ", _jsx("span", { className: "muted-text", children: row.address })] }, row.itemId)) })) : _jsx("p", { className: "wizard-empty", children: t("wizard.branches.none") }), _jsxs("div", { className: "wizard-add", children: [_jsx(FormField, { label: t("setup.field.branchName"), value: form.name, placeholder: t("wizard.branches.example"), onChange: (e) => setForm({ ...form, name: e.target.value }) }), _jsx(FormField, { label: t("setup.field.address"), value: form.address, onChange: (e) => setForm({ ...form, address: e.target.value }) }), _jsxs("button", { type: "button", className: "icon-button", disabled: form.name.trim().length < 2 || create.isPending, onClick: () => void add(), children: [_jsx(Plus, { size: 16, "aria-hidden": "true" }), " ", t("wizard.branches.add")] })] }), create.error ? _jsx(Alert, { tone: "error", children: String(create.error.message) }) : null, _jsx(Nav, { onBack: onBack, onSkip: onNext, disabled: branches.length === 0 })] }));
}
function RoomsStep({ onBack, onNext }) {
    const { t } = useT();
    const branches = (useRecords("location").data ?? []).filter((row) => !row.isArchived);
    const branchById = byId(branches);
    const rooms = (useRecords("room").data ?? []).filter((row) => !row.isArchived);
    const { create } = useRecordMutations("room");
    const [form, setForm] = useState({ locationId: "", name: "", capacity: 20 });
    useEffect(() => {
        const first = branches[0];
        if (!form.locationId && first)
            setForm((current) => ({ ...current, locationId: first.itemId }));
    }, [branches, form.locationId]);
    const [capacityError, setCapacityError] = useState();
    async function add() {
        if (!form.locationId || form.name.trim().length < 1)
            return;
        setCapacityError(undefined);
        if (!isCapacityValid(form.capacity)) {
            setCapacityError(t("setup.error.capacity", { min: CAPACITY_MIN, max: CAPACITY_MAX }));
            return;
        }
        await create.mutateAsync({ locationId: form.locationId, name: form.name.trim(), capacity: Number(form.capacity), isArchived: false });
        setForm({ ...form, name: "", capacity: 20 });
    }
    return (_jsxs("form", { onSubmit: (event) => { event.preventDefault(); onNext(); }, className: "wizard-form", children: [_jsx("p", { className: "muted-text", children: t("wizard.rooms.text") }), rooms.length ? (_jsx("ul", { className: "wizard-list", children: rooms.map((row) => (_jsxs("li", { children: [_jsx(DoorOpen, { size: 16, "aria-hidden": "true" }), " ", _jsx("b", { children: row.name }), " ", _jsxs("span", { className: "muted-text", children: [branchById.get(row.locationId)?.name ?? "", " \u00B7 ", t("setup.rooms.upTo", { count: row.capacity })] })] }, row.itemId))) })) : _jsx("p", { className: "wizard-empty", children: t("wizard.rooms.none") }), _jsxs("div", { className: "wizard-add", children: [_jsx(SelectField, { label: t("setup.field.branch"), value: form.locationId, onChange: (e) => setForm({ ...form, locationId: e.target.value }), options: branches.map((row) => ({ value: row.itemId, label: row.name })) }), _jsx(FormField, { label: t("setup.field.roomName"), value: form.name, placeholder: t("wizard.rooms.example"), onChange: (e) => setForm({ ...form, name: e.target.value }) }), _jsx(FormField, { label: t("setup.field.maxPeople"), type: "number", value: form.capacity, onChange: (e) => setForm({ ...form, capacity: Number(e.target.value) }) }), _jsxs("button", { type: "button", className: "icon-button", disabled: !form.locationId || !form.name.trim() || create.isPending, onClick: () => void add(), children: [_jsx(Plus, { size: 16, "aria-hidden": "true" }), " ", t("wizard.rooms.add")] })] }), capacityError ? _jsx(Alert, { tone: "error", children: capacityError }) : null, create.error ? _jsx(Alert, { tone: "error", children: String(create.error.message) }) : null, _jsx(Nav, { onBack: onBack, onSkip: onNext, disabled: rooms.length === 0 })] }));
}
function PassStep({ businessType, onBack, onNext }) {
    const { t } = useT();
    const passes = (useRecords("passType").data ?? []).filter((row) => row.isActive !== false);
    const { create } = useRecordMutations("passType");
    const [form, setForm] = useState(defaultPass(businessType));
    const [problem, setProblem] = useState();
    // With no pass yet, Next saves the one in the form; with passes already there, Next just moves on.
    async function submit(event) {
        event.preventDefault();
        if (passes.length === 0) {
            const reason = passProblem(form);
            if (reason) {
                setProblem(t(reason));
                return;
            }
            await create.mutateAsync({
                ...form, name: form.name.trim(), visits: form.kind === "visits" ? form.visits : 0,
                isIntroOffer: false, coversClasses: businessType === "studio", allowFreeze: form.kind === "time", maxFreezeDays: form.kind === "time" ? 15 : 0, freezeFee: 0, isActive: true
            });
        }
        onNext();
    }
    const number = (value) => (value === "" ? 0 : Math.round(Number(value)));
    return (_jsxs("form", { onSubmit: submit, className: "wizard-form", children: [_jsx("p", { className: "muted-text", children: t("wizard.pass.text") }), passes.length ? (_jsx("ul", { className: "wizard-list", children: passes.map((row) => (_jsxs("li", { children: [_jsx(Ticket, { size: 16, "aria-hidden": "true" }), " ", _jsx("b", { children: row.name }), " ", _jsxs("span", { className: "muted-text", children: ["\u09F3", row.price.toLocaleString("en-IN"), " \u00B7 ", row.kind === "visits" ? t("wizard.pass.visitsIn", { visits: row.visits, days: row.durationDays }) : t("wizard.pass.daysLong", { days: row.durationDays })] })] }, row.itemId))) })) : (_jsxs("div", { className: "form-grid", children: [_jsx(FormField, { label: t("wizard.pass.name"), value: form.name, onChange: (e) => setForm({ ...form, name: e.target.value }) }), _jsx(SelectField, { label: t("wizard.pass.kind"), value: form.kind, onChange: (e) => setForm({ ...form, kind: e.target.value, visits: e.target.value === "visits" ? form.visits || 8 : 0 }), options: [{ value: "time", label: t("wizard.pass.kindTime") }, { value: "visits", label: t("wizard.pass.kindVisits") }] }), _jsx(FormField, { label: t("wizard.pass.days"), type: "number", value: form.durationDays, onChange: (e) => setForm({ ...form, durationDays: number(e.target.value) }) }), form.kind === "visits" ? _jsx(FormField, { label: t("wizard.pass.visits"), type: "number", value: form.visits, onChange: (e) => setForm({ ...form, visits: number(e.target.value) }) }) : null, _jsx(FormField, { label: t("wizard.pass.price"), type: "number", value: form.price, onChange: (e) => setForm({ ...form, price: number(e.target.value) }) }), _jsx(FormField, { label: t("wizard.pass.admission"), type: "number", value: form.admissionFee, onChange: (e) => setForm({ ...form, admissionFee: number(e.target.value) }) })] })), _jsx("p", { className: "muted-text small-text", children: t("wizard.pass.more") }), problem ? _jsx(Alert, { tone: "error", children: problem }) : null, create.error ? _jsx(Alert, { tone: "error", children: String(create.error.message) }) : null, _jsx(Nav, { onBack: onBack, onSkip: onNext, nextLabel: passes.length ? undefined : t("wizard.pass.save"), pending: create.isPending })] }));
}
function GraceStep({ studio, onBack, onNext }) {
    const { t } = useT();
    const { save, update } = useSaveStudio(studio);
    const [days, setDays] = useState(clampGrace(studio.graceDays ?? 3));
    async function submit(event) {
        event.preventDefault();
        if (days !== studio.graceDays)
            await save({ graceDays: days });
        onNext();
    }
    return (_jsxs("form", { onSubmit: submit, className: "wizard-form", children: [_jsx("p", { className: "muted-text", children: t("wizard.grace.text") }), _jsxs("div", { className: "wizard-stepper", role: "group", "aria-label": t("wizard.grace.title"), children: [_jsx("button", { type: "button", className: "icon-button", "aria-label": t("wizard.grace.less"), disabled: days <= GRACE_MIN, onClick: () => setDays(clampGrace(days - 1)), children: _jsx(Minus, { size: 18 }) }), _jsxs("output", { "aria-live": "polite", children: [_jsx("b", { children: days }), " ", t("wizard.grace.days")] }), _jsx("button", { type: "button", className: "icon-button", "aria-label": t("wizard.grace.more"), disabled: days >= GRACE_MAX, onClick: () => setDays(clampGrace(days + 1)), children: _jsx(Plus, { size: 18 }) })] }), _jsx("p", { className: "muted-text small-text", children: t("wizard.grace.example", { days }) }), update.error ? _jsx(Alert, { tone: "error", children: String(update.error.message) }) : null, _jsx(Nav, { onBack: onBack, onSkip: onNext, nextLabel: t("wizard.finish"), pending: update.isPending })] }));
}
