import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { byId, useRecordMutations, useRecords, useStudioId } from "../studio/model";
import { callFunction, FunctionError, SCHEDULE_FUNCTION_ID } from "../../lib/blocks/functions";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { MAX_WEEKS, planClasses, startOfWeek, toDateInput } from "./scheduling";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { BookingsPanel } from "../booking/BookingsPanel";
import { BOOKING_FUNCTION_ID } from "../../lib/blocks/functions";
const WEEKDAYS = [
    { day: 1, label: "schedule.day.mon" }, { day: 2, label: "schedule.day.tue" }, { day: 3, label: "schedule.day.wed" }, { day: 4, label: "schedule.day.thu" },
    { day: 5, label: "schedule.day.fri" }, { day: 6, label: "schedule.day.sat" }, { day: 0, label: "schedule.day.sun" }
];
const STATUS_LABEL = { Scheduled: "schedule.status.scheduled", Cancelled: "schedule.status.cancelled" };
// Date and time formats follow the chosen language (Bangla keeps Latin digits).
function useFormats() {
    const { language } = useT();
    return useMemo(() => {
        const locale = dateLocale(language);
        return {
            timeFormat: new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }),
            dayFormat: new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" })
        };
    }, [language]);
}
const SCHEDULE_ERRORS = {
    clash: "schedule.error.serverClash",
    over_capacity: "schedule.error.serverCapacity",
    holiday: "schedule.error.holiday",
    already_started: "schedule.cannotRestoreStarted",
    network: "staff.error.network",
    pending: "ui.error.pending"
};
function scheduleErrorText(t, error) {
    const code = error instanceof FunctionError ? error.code : "unknown";
    return t(SCHEDULE_ERRORS[code] ?? "staff.error.unknown");
}
export function SchedulePage() {
    const { t } = useT();
    const { dayFormat, timeFormat } = useFormats();
    const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
    const [adding, setAdding] = useState(false);
    const [open, setOpen] = useState(null);
    const { roles } = useAppRoles();
    const isOwner = hasAnyRole(roles, ["owner"]);
    const me = useMyStudio();
    const onlyMine = !isOwner && !hasAnyRole(roles, ["frontdesk"]) && hasAnyRole(roles, ["instructor"]);
    const allSessions = useRecords("session");
    // Role matrix: an instructor sees only their own classes.
    const sessions = { ...allSessions, data: onlyMine ? (allSessions.data ?? []).filter((s) => s.instructorId === me?.staffId) : allSessions.data };
    const holidays = (useRecords("holiday").data ?? []).filter((h) => !h.isArchived);
    const holidayOn = new Map(holidays.map((h) => [h.date, h.reason]));
    const types = byId(useRecords("classType").data);
    const rooms = byId(useRecords("room").data);
    const staff = byId(useRecords("staff").data);
    const days = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i)), [weekStart]);
    const weekEnd = days[6];
    const byDay = useMemo(() => {
        const map = new Map();
        for (const s of sessions.data ?? []) {
            const key = toDateInput(new Date(s.startAt));
            map.set(key, [...(map.get(key) ?? []), s]);
        }
        for (const list of map.values())
            list.sort((a, b) => a.startAt.localeCompare(b.startAt));
        return map;
    }, [sessions.data]);
    const move = (weeks) => setWeekStart(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + weeks * 7));
    return (_jsxs("section", { className: "wide", children: [_jsx(PageHeader, { help: t("help.schedule"), title: t("schedule.title"), subtitle: `${dayFormat.format(weekStart)} – ${dayFormat.format(weekEnd)}`, actions: _jsxs(_Fragment, { children: [_jsx("button", { className: "icon-button", "aria-label": t("schedule.prevWeek"), onClick: () => move(-1), children: _jsx(ChevronLeft, { size: 18 }) }), _jsx("button", { className: "icon-button", onClick: () => setWeekStart(startOfWeek(new Date())), children: t("schedule.thisWeek") }), _jsx("button", { className: "icon-button", "aria-label": t("schedule.nextWeek"), onClick: () => move(1), children: _jsx(ChevronRight, { size: 18 }) }), isOwner ? _jsxs("button", { className: "primary-button", onClick: () => setAdding(true), children: [_jsx(Plus, { size: 16 }), " ", t("schedule.addClass")] }) : null] }) }), sessions.error ? _jsx(Alert, { tone: "error", children: String(sessions.error.message) }) : null, _jsx("div", { className: "week-scroll", children: _jsx("div", { className: "week-grid", children: days.map((day) => {
                        const list = byDay.get(toDateInput(day)) ?? [];
                        return (_jsxs("div", { className: "week-day", children: [_jsx("h3", { children: dayFormat.format(day) }), holidayOn.has(toDateInput(day)) ? _jsx("p", { className: "holiday-tag", children: t("schedule.closed", { reason: holidayOn.get(toDateInput(day)) || t("schedule.holiday") }) }) : null, list.length === 0 && !holidayOn.has(toDateInput(day)) ? _jsx("p", { className: "muted week-empty", children: t("schedule.noClasses") }) : null, list.map((s) => {
                                    const type = types.get(s.classTypeId);
                                    const cancelled = s.status === "Cancelled";
                                    return (_jsxs("button", { "data-session-id": s.itemId, className: `session-card${cancelled ? " cancelled" : ""}`, style: { borderLeftColor: type?.color ?? "#888" }, onClick: () => setOpen(s), children: [_jsx("span", { className: "session-time", children: timeFormat.format(new Date(s.startAt)) }), _jsx("strong", { children: type?.name ?? t("schedule.class") }), _jsxs("small", { children: [staff.get(s.instructorId)?.fullName ?? "—", " \u00B7 ", rooms.get(s.roomId)?.name ?? "—"] }), cancelled ? _jsx("small", { className: "cancel-tag", children: t("schedule.status.cancelled") }) : null] }, s.itemId));
                                })] }, day.toISOString()));
                    }) }) }), adding ? _jsx(AddClassDialog, { existing: allSessions.data ?? [], holidays: new Set(holidayOn.keys()), defaultDate: toDateInput(weekStart), onClose: () => setAdding(false) }) : null, open ? _jsx(SessionDialog, { session: open, canChange: isOwner, onClose: () => setOpen(null) }) : null] }));
}
function AddClassDialog({ existing, holidays, defaultDate, onClose }) {
    const { t } = useT();
    const { dayFormat, timeFormat } = useFormats();
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const types = (useRecords("classType").data ?? []).filter((t) => !t.isArchived);
    const rooms = (useRecords("room").data ?? []).filter((r) => !r.isArchived);
    const teachers = (useRecords("staff").data ?? []).filter((s) => !s.isArchived && s.canTeach);
    const [classTypeId, setClassTypeId] = useState("");
    const [roomId, setRoomId] = useState("");
    const [instructorId, setInstructorId] = useState("");
    const [daysOfWeek, setDaysOfWeek] = useState([]);
    const [startTime, setStartTime] = useState("07:00");
    const [startDate, setStartDate] = useState(defaultDate);
    const [weeks, setWeeks] = useState(8);
    const [capacity, setCapacity] = useState("");
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState("");
    const type = types.find((t) => t.itemId === classTypeId);
    const room = rooms.find((r) => r.itemId === roomId);
    const spots = capacity === "" ? Math.min(type?.defaultCapacity ?? 0, room?.capacity ?? Infinity) : capacity;
    // Recomputed on every change, so the owner sees clashes before pressing Save.
    const check = useMemo(() => {
        if (!type || !roomId || !instructorId || daysOfWeek.length === 0)
            return null;
        return planClasses({ daysOfWeek, startTime, startDate, weeks, durationMinutes: type.durationMinutes }, roomId, instructorId, existing, holidays);
    }, [type, roomId, instructorId, daysOfWeek, startTime, startDate, weeks, existing, holidays]);
    const overCapacity = room && spots > room.capacity;
    const canSave = !!check && !check.error && check.occurrences.length > 0 && check.clashes.length === 0 && !overCapacity && spots > 0 && !saving;
    function toggleDay(day) {
        setDaysOfWeek((current) => current.includes(day) ? current.filter((d) => d !== day) : [...current, day]);
    }
    async function save(event) {
        event.preventDefault();
        if (!check || !canSave || !type || !studioId)
            return;
        setSaving(true);
        setSaveError("");
        try {
            // Saved by the schedule function, which checks clashes, room size and holidays again on the server (FR-SCH-03).
            await callFunction(SCHEDULE_FUNCTION_ID, "add", {
                rule: { classTypeId, roomId, instructorId, daysOfWeek, startTime, startDate: new Date(startDate).toISOString(), weeks, capacity: spots },
                sessions: check.occurrences.map((o) => ({ startAt: o.startAt.toISOString(), endAt: o.endAt.toISOString() }))
            });
            await queryClient.invalidateQueries({ queryKey: ["records"] });
            onClose();
        }
        catch (error) {
            setSaveError(scheduleErrorText(t, error));
            await queryClient.invalidateQueries({ queryKey: ["records"] });
        }
        finally {
            setSaving(false);
        }
    }
    const missingSetup = types.length === 0 || rooms.length === 0 || teachers.length === 0;
    return (_jsxs(Modal, { title: t("schedule.add.title"), onClose: onClose, children: [missingSetup ? (_jsx(Alert, { tone: "info", children: t("schedule.add.missingSetup") })) : null, _jsxs("form", { className: "form-grid", onSubmit: save, children: [_jsx(SelectField, { label: t("schedule.field.classType"), required: true, value: classTypeId, onChange: (e) => setClassTypeId(e.target.value), placeholder: t("ui.choose"), options: types.map((type) => ({ value: type.itemId, label: t("schedule.option.classType", { name: type.name, minutes: type.durationMinutes }) })) }), _jsx(SelectField, { label: t("schedule.field.instructor"), required: true, value: instructorId, onChange: (e) => setInstructorId(e.target.value), placeholder: t("ui.choose"), options: teachers.map((s) => ({ value: s.itemId, label: s.fullName })) }), _jsx(SelectField, { label: t("schedule.field.room"), required: true, value: roomId, onChange: (e) => setRoomId(e.target.value), placeholder: t("ui.choose"), options: rooms.map((r) => ({ value: r.itemId, label: t("schedule.option.room", { name: r.name, capacity: r.capacity }) })) }), _jsx(FormField, { label: t("schedule.field.spots"), type: "number", min: 1, value: capacity === "" ? spots || "" : capacity, onChange: (e) => setCapacity(e.target.value === "" ? "" : Number(e.target.value)) }), _jsxs("fieldset", { className: "day-picker full", children: [_jsx("legend", { children: t("schedule.field.days") }), WEEKDAYS.map((w) => (_jsxs("label", { className: daysOfWeek.includes(w.day) ? "on" : "", children: [_jsx("input", { type: "checkbox", checked: daysOfWeek.includes(w.day), onChange: () => toggleDay(w.day) }), t(w.label)] }, w.day)))] }), _jsx(FormField, { label: t("schedule.field.startTime"), type: "time", required: true, value: startTime, onChange: (e) => setStartTime(e.target.value) }), _jsx(FormField, { label: t("schedule.field.firstDate"), type: "date", required: true, value: startDate, onChange: (e) => setStartDate(e.target.value) }), _jsx(FormField, { label: t("schedule.field.weeks", { max: MAX_WEEKS }), type: "number", min: 1, max: MAX_WEEKS, required: true, value: weeks, onChange: (e) => setWeeks(Number(e.target.value)) }), _jsxs("div", { className: "full", children: [check?.error ? _jsx(Alert, { tone: "error", children: weeks < 1 || weeks > MAX_WEEKS ? t("schedule.error.weeks", { max: MAX_WEEKS }) : t("schedule.error.rule") }) : null, check && check.skipped.length > 0 ? _jsx(Alert, { tone: "info", children: t("schedule.skippedHolidays", { count: check.skipped.length }) }) : null, overCapacity ? _jsx(Alert, { tone: "error", children: t("schedule.error.overCapacity", { room: room?.name ?? "", capacity: room?.capacity ?? 0 }) }) : null, check && check.clashes.length > 0 ? (_jsxs(Alert, { tone: "error", children: [_jsx("strong", { children: t("schedule.clash.title") }), _jsx("ul", { className: "clash-list", children: check.clashes.slice(0, 5).map((c, i) => (_jsxs("li", { children: [dayFormat.format(c.when), " ", timeFormat.format(c.when), ": ", c.reason === "room" ? t("schedule.clash.room") : t("schedule.clash.instructor")] }, i))) }), check.clashes.length > 5 ? _jsx("span", { children: t("schedule.clash.more", { count: check.clashes.length - 5 }) }) : null] })) : null, check && !check.error && check.clashes.length === 0 && check.occurrences.length > 0 ? (_jsx(Alert, { tone: "info", children: t(check.occurrences.length === 1 ? "schedule.preview.one" : "schedule.preview.many", {
                                    count: check.occurrences.length,
                                    from: dayFormat.format(check.occurrences.at(0).startAt),
                                    to: dayFormat.format(check.occurrences.at(-1).startAt)
                                }) })) : null, saveError ? _jsx(Alert, { tone: "error", children: t("schedule.error.saveStopped", { error: saveError }) }) : null] }), _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("ui.cancel") }), _jsxs("button", { className: "primary-button", disabled: !canSave, children: [_jsx(CalendarDays, { size: 16 }), " ", saving ? t("ui.saving") : t("schedule.saveClasses")] })] })] })] }));
}
function SessionDialog({ session, canChange, onClose }) {
    const { t } = useT();
    const { dayFormat, timeFormat } = useFormats();
    const { update } = useRecordMutations("session");
    const type = byId(useRecords("classType").data).get(session.classTypeId);
    const room = byId(useRecords("room").data).get(session.roomId);
    const teacher = byId(useRecords("staff").data).get(session.instructorId);
    const cancelled = session.status === "Cancelled";
    const started = new Date(session.startAt).getTime() <= Date.now();
    const queryClient = useQueryClient();
    const [restoreError, setRestoreError] = useState("");
    const [restoring, setRestoring] = useState(false);
    // BR-08: cancelling a class cancels every place, returns used credits and emails the members.
    const [cancelInfo, setCancelInfo] = useState("");
    const [cancelling, setCancelling] = useState(false);
    async function cancel() {
        setCancelling(true);
        setRestoreError("");
        try {
            const r = await callFunction(BOOKING_FUNCTION_ID, "cancelSession", { sessionId: session.itemId });
            await queryClient.invalidateQueries({ queryKey: ["records"] });
            if (r.cancelled === 0) {
                onClose();
                return;
            }
            setCancelInfo(t("schedule.cancelledWithBookings", { places: r.cancelled, credits: r.creditsBack }));
        }
        catch (error) {
            setRestoreError(scheduleErrorText(t, error));
        }
        finally {
            setCancelling(false);
        }
    }
    // FR-SCH-05: restore only before the class starts; the server checks the slot is still free.
    async function restore() {
        setRestoring(true);
        setRestoreError("");
        try {
            await callFunction(SCHEDULE_FUNCTION_ID, "restore", { sessionId: session.itemId });
            await queryClient.invalidateQueries({ queryKey: ["records"] });
            onClose();
        }
        catch (error) {
            setRestoreError(scheduleErrorText(t, error));
            setRestoring(false);
        }
    }
    return (_jsxs(Modal, { title: type?.name ?? t("schedule.class"), onClose: onClose, children: [_jsxs("dl", { className: "detail-list", children: [_jsx("dt", { children: t("schedule.detail.when") }), _jsxs("dd", { children: [dayFormat.format(new Date(session.startAt)), ", ", timeFormat.format(new Date(session.startAt)), "\u2013", timeFormat.format(new Date(session.endAt))] }), _jsx("dt", { children: t("schedule.field.instructor") }), _jsx("dd", { children: teacher?.fullName ?? "—" }), _jsx("dt", { children: t("schedule.field.room") }), _jsx("dd", { children: room?.name ?? "—" }), _jsx("dt", { children: t("schedule.field.spots") }), _jsx("dd", { children: session.capacity }), _jsx("dt", { children: t("schedule.detail.status") }), _jsx("dd", { children: _jsx("span", { className: `pill ${cancelled ? "pill-warn" : "pill-good"}`, children: t(STATUS_LABEL[session.status]) }) })] }), !cancelled ? _jsx(BookingsPanel, { session: session }) : null, _jsx("p", { children: t("schedule.detail.onlyThis") }), update.error ? _jsx(Alert, { tone: "error", children: String(update.error.message) }) : null, restoreError ? _jsx(Alert, { tone: "error", children: restoreError }) : null, cancelInfo ? _jsx(Alert, { tone: "info", children: cancelInfo }) : null, cancelled && started ? _jsx("p", { className: "muted-text", children: t("schedule.cannotRestoreStarted") }) : null, _jsxs("div", { className: "modal-actions", children: [_jsx("button", { className: "icon-button", onClick: onClose, children: t("ui.close") }), !canChange ? null : cancelled
                        ? _jsx("button", { className: "primary-button", disabled: restoring || started, onClick: () => void restore(), children: t("schedule.restore") })
                        : _jsx("button", { className: "primary-button danger", disabled: cancelling || started, onClick: () => void cancel(), children: t("schedule.cancelClass") })] })] }));
}
