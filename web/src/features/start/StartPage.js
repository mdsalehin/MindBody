import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { CheckCircle2, Circle, Lock } from "lucide-react";
import { useState } from "react";
import { useRecords } from "../studio/model";
import { useT } from "../../lib/i18n/LocalizationProvider";
// The owner's guided setup: what each step is, why it is needed, and whether
// it is done, read live from the Blocks Data tables.
function go(path) {
    return (event) => {
        event.preventDefault();
        window.history.pushState({}, "", path);
        window.dispatchEvent(new PopStateEvent("popstate"));
    };
}
export function StartPage() {
    const { t } = useT();
    const studio = useRecords("studio").data ?? [];
    const locations = (useRecords("location").data ?? []).filter((l) => !l.isArchived);
    const rooms = (useRecords("room").data ?? []).filter((r) => !r.isArchived);
    const staff = (useRecords("staff").data ?? []).filter((s) => !s.isArchived);
    const types = (useRecords("classType").data ?? []).filter((t) => !t.isArchived);
    const sessions = (useRecords("session").data ?? []).filter((s) => s.status !== "Cancelled");
    const teachers = staff.filter((s) => s.canTeach);
    const plural = (count, one, many) => t(count === 1 ? one : many, { count });
    const step = (name, href, button, done, status) => ({
        title: t(`start.${name}.title`), what: t(`start.${name}.what`), example: t(`start.${name}.example`), why: t(`start.${name}.why`),
        href, button: t(button), done, status
    });
    // A gym has no class schedule (FR-SET-01), so its guide stops at staff, and staff means
    // anyone besides the owner rather than someone who teaches.
    const isGym = studio[0]?.businessType === "gym";
    const allSteps = [
        step("profile", "/setup", "start.open.setup", studio.length > 0, studio[0] ? t("start.doneName", { name: studio[0].name }) : t("start.notYet")),
        step("rooms", "/setup", "start.open.setup", locations.length > 0 && rooms.length > 0, `${plural(locations.length, "start.count.branchOne", "start.count.branchMany")} · ${plural(rooms.length, "start.count.roomOne", "start.count.roomMany")}`),
        step("staff", "/staff", "start.open.staff", isGym ? staff.length > 1 : teachers.length > 0, `${plural(staff.length, "start.count.staffOne", "start.count.staffMany")} · ${t("start.count.canTeach", { count: teachers.length })}`),
        step("types", "/class-types", "start.open.classTypes", types.length > 0, plural(types.length, "start.count.typeOne", "start.count.typeMany")),
        step("schedule", "/schedule", "start.open.schedule", sessions.length > 0, plural(sessions.length, "start.count.classOne", "start.count.classMany"))
    ];
    const steps = isGym ? allSteps.slice(0, 3) : allSteps;
    const [showSteps, setShowSteps] = useState(false);
    const doneCount = steps.filter((s) => s.done).length;
    const nextIndex = steps.findIndex((s) => !s.done);
    const role = (name) => ({
        who: t(`start.roles.${name}.who`),
        does: [t(`start.roles.${name}.do1`), t(`start.roles.${name}.do2`), t(`start.roles.${name}.do3`)],
        teach: t(`start.roles.${name}.teach`)
    });
    return (_jsxs("section", { className: "start", children: [_jsxs("header", { className: "start-hero", children: [_jsx("span", { className: "chip", children: t("nav.start") }), _jsx("h2", { children: t("start.hero.title") }), _jsx("p", { children: t("start.hero.text") }), _jsx("div", { className: "progress", "aria-label": t("start.progress", { done: doneCount, total: steps.length }), children: _jsx("div", { style: { width: `${(doneCount / steps.length) * 100}%` } }) }), _jsx("strong", { children: doneCount === steps.length ? t("start.complete") : t("start.progressNext", { done: doneCount, total: steps.length, step: nextIndex + 1, title: steps[nextIndex]?.title ?? "" }) })] }), doneCount === steps.length ? (_jsxs("div", { className: "panel start-folded", children: [_jsx(CheckCircle2, { size: 22, "aria-hidden": "true" }), _jsx("span", { children: t("start.folded", { total: steps.length }) }), _jsx("button", { type: "button", className: "icon-button", "aria-expanded": showSteps, onClick: () => setShowSteps((v) => !v), children: showSteps ? t("start.hideSteps") : t("start.showSteps") })] })) : null, doneCount < steps.length || showSteps ? _jsx("ol", { className: "start-steps", children: steps.map((step, index) => (_jsxs("li", { className: step.done ? "done" : index === nextIndex ? "next" : "", children: [_jsxs("div", { className: "start-mark", children: [step.done ? _jsx(CheckCircle2, { size: 22 }) : _jsx(Circle, { size: 22 }), _jsx("span", { children: index + 1 })] }), _jsxs("div", { className: "start-body", children: [_jsxs("div", { className: "start-head", children: [_jsx("h3", { children: step.title }), _jsx("span", { className: `pill ${step.done ? "pill-good" : index === nextIndex ? "pill-warn" : "pill-neutral"}`, children: step.status })] }), _jsx(Row, { label: t("start.row.what"), children: step.what }), _jsx(Row, { label: t("start.row.example"), children: step.example }), _jsx(Row, { label: t("start.row.why"), children: step.why }), _jsxs("a", { className: index === nextIndex ? "primary-button" : "icon-button start-link", href: step.href, onClick: go(step.href), children: [step.button, " \u2192"] })] })] }, step.title))) }) : null, _jsx("h2", { className: "start-sub", children: t("start.roles.title") }), _jsxs("div", { className: "role-grid", children: [_jsx(Role, { name: t("staff.role.owner"), canTeach: t("start.roles.canTeach"), ...role("owner") }), _jsx(Role, { name: t("staff.role.frontdesk"), canTeach: t("start.roles.canTeach"), ...role("frontdesk") }), _jsx(Role, { name: t("staff.role.instructor"), canTeach: t("start.roles.canTeach"), ...role("instructor") }), _jsx(Role, { name: t("start.roles.member.name"), canTeach: t("start.roles.canTeach"), ...role("member"), muted: true })] }), _jsx("p", { className: "alert alert-info start-note", children: t("start.roles.note") }), _jsx("h2", { className: "start-sub", children: t("start.flow.title") }), _jsxs("ol", { className: "biz-flow", children: [_jsx(Biz, { n: "1", who: t("staff.role.owner"), text: t("start.flow.step1"), state: t("start.flow.available"), on: true }), _jsx(Biz, { n: "2", who: t("staff.role.frontdesk"), text: t("start.flow.step2"), state: t("start.flow.phase", { n: 4 }) }), _jsx(Biz, { n: "3", who: t("staff.role.owner"), text: t("start.flow.step3"), state: t("start.flow.phase", { n: 4 }) }), _jsx(Biz, { n: "4", who: t("staff.role.frontdesk"), text: t("start.flow.step4"), state: t("start.flow.phase", { n: 5 }) }), _jsx(Biz, { n: "5", who: t("staff.role.frontdesk"), text: t("start.flow.step5"), state: t("start.flow.phase", { n: 5 }) }), _jsx(Biz, { n: "6", who: t("staff.role.owner"), text: t("start.flow.step6"), state: t("start.flow.phase", { n: 5 }) })] })] }));
}
function Row({ label, children }) {
    return _jsxs("p", { className: "start-row", children: [_jsxs("b", { children: [label, ":"] }), " ", children] });
}
function Role({ name, who, does, teach, canTeach, muted }) {
    return (_jsxs("div", { className: `panel role${muted ? " role-muted" : ""}`, children: [_jsx("h3", { children: name }), _jsx("p", { className: "muted-text", children: who }), _jsx("ul", { children: does.map((d) => _jsx("li", { children: d }, d)) }), _jsxs("p", { className: "role-teach", children: [_jsx("b", { children: canTeach }), " ", teach] })] }));
}
function Biz({ n, who, text, state, on }) {
    return (_jsxs("li", { className: on ? "on" : "", children: [_jsx("span", { className: "biz-n", children: n }), _jsxs("div", { children: [_jsx("b", { children: who }), " ", text] }), _jsx("span", { className: `pill ${on ? "pill-good" : "pill-neutral"}`, children: state }), on ? null : _jsx(Lock, { size: 14, "aria-hidden": "true", className: "biz-lock" })] }));
}
