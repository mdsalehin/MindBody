import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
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
import type { ClassSession } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { MAX_WEEKS, planClasses, startOfWeek, toDateInput } from "./scheduling";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { dateLocale } from "../../lib/i18n/format";
import { BookingsPanel } from "../booking/BookingsPanel";
import { BOOKING_FUNCTION_ID } from "../../lib/blocks/functions";

const WEEKDAYS: { day: number; label: TranslationKey }[] = [
  { day: 1, label: "schedule.day.mon" }, { day: 2, label: "schedule.day.tue" }, { day: 3, label: "schedule.day.wed" }, { day: 4, label: "schedule.day.thu" },
  { day: 5, label: "schedule.day.fri" }, { day: 6, label: "schedule.day.sat" }, { day: 0, label: "schedule.day.sun" }
];

const STATUS_LABEL: Record<ClassSession["status"], TranslationKey> = { Scheduled: "schedule.status.scheduled", Cancelled: "schedule.status.cancelled" };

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

type Session = ClassSession & WithId;

const SCHEDULE_ERRORS: Record<string, TranslationKey> = {
  clash: "schedule.error.serverClash",
  over_capacity: "schedule.error.serverCapacity",
  holiday: "schedule.error.holiday",
  already_started: "schedule.cannotRestoreStarted",
  too_many_weeks: "schedule.error.weeksMax",
  network: "staff.error.network",
  pending: "ui.error.pending"
};

function scheduleErrorText(t: (key: TranslationKey) => string, error: unknown): string {
  const code = error instanceof FunctionError ? error.code : "unknown";
  return t(SCHEDULE_ERRORS[code] ?? "staff.error.unknown");
}

export function SchedulePage() {
  const { t } = useT();
  const { dayFormat, timeFormat } = useFormats();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<Session | null>(null);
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
    const map = new Map<string, Session[]>();
    for (const s of sessions.data ?? []) {
      const key = toDateInput(new Date(s.startAt));
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    for (const list of map.values()) list.sort((a, b) => a.startAt.localeCompare(b.startAt));
    return map;
  }, [sessions.data]);

  const move = (weeks: number) => setWeekStart(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + weeks * 7));

  return (
    <section className="wide">
      <PageHeader
        help={t("help.schedule")}
        title={t("schedule.title")}
        subtitle={`${dayFormat.format(weekStart)} – ${dayFormat.format(weekEnd)}`}
        actions={
          <>
            <button className="icon-button" aria-label={t("schedule.prevWeek")} onClick={() => move(-1)}><ChevronLeft size={18} /></button>
            <button className="icon-button" onClick={() => setWeekStart(startOfWeek(new Date()))}>{t("schedule.thisWeek")}</button>
            <button className="icon-button" aria-label={t("schedule.nextWeek")} onClick={() => move(1)}><ChevronRight size={18} /></button>
            {isOwner ? <button className="primary-button" onClick={() => setAdding(true)}><Plus size={16} /> {t("schedule.addClass")}</button> : null}
          </>
        }
      />
      {sessions.error ? <Alert tone="error">{String((sessions.error as Error).message)}</Alert> : null}
      <div className="week-scroll">
        <div className="week-grid">
          {days.map((day) => {
            const list = byDay.get(toDateInput(day)) ?? [];
            return (
              <div className="week-day" key={day.toISOString()}>
                <h3>{dayFormat.format(day)}</h3>
                {holidayOn.has(toDateInput(day)) ? <p className="holiday-tag">{t("schedule.closed", { reason: holidayOn.get(toDateInput(day)) || t("schedule.holiday") })}</p> : null}
                {list.length === 0 && !holidayOn.has(toDateInput(day)) ? <p className="muted week-empty">{t("schedule.noClasses")}</p> : null}
                {list.map((s) => {
                  const type = types.get(s.classTypeId);
                  const cancelled = s.status === "Cancelled";
                  return (
                    <button key={s.itemId} data-session-id={s.itemId} className={`session-card${cancelled ? " cancelled" : ""}`} style={{ borderLeftColor: type?.color ?? "#888" }} onClick={() => setOpen(s)}>
                      <span className="session-time">{timeFormat.format(new Date(s.startAt))}</span>
                      <strong>{type?.name ?? t("schedule.class")}</strong>
                      <small>{staff.get(s.instructorId)?.fullName ?? "—"} · {rooms.get(s.roomId)?.name ?? "—"}</small>
                      {cancelled ? <small className="cancel-tag">{t("schedule.status.cancelled")}</small> : null}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      {adding ? <AddClassDialog existing={allSessions.data ?? []} holidays={new Set(holidayOn.keys())} defaultDate={toDateInput(weekStart)} onClose={() => setAdding(false)} /> : null}
      {open ? <SessionDialog session={open} canChange={isOwner} onClose={() => setOpen(null)} /> : null}
    </section>
  );
}

function AddClassDialog({ existing, holidays, defaultDate, onClose }: { existing: Session[]; holidays: Set<string>; defaultDate: string; onClose: () => void }) {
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
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]);
  const [startTime, setStartTime] = useState("07:00");
  const [startDate, setStartDate] = useState(defaultDate);
  const [weeks, setWeeks] = useState(8);
  const [capacity, setCapacity] = useState<number | "">("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const type = types.find((t) => t.itemId === classTypeId);
  const room = rooms.find((r) => r.itemId === roomId);
  const spots = capacity === "" ? Math.min(type?.defaultCapacity ?? 0, room?.capacity ?? Infinity) : capacity;

  // Recomputed on every change, so the owner sees clashes before pressing Save.
  const check = useMemo(() => {
    if (!type || !roomId || !instructorId || daysOfWeek.length === 0) return null;
    return planClasses({ daysOfWeek, startTime, startDate, weeks, durationMinutes: type.durationMinutes }, roomId, instructorId, existing, holidays);
  }, [type, roomId, instructorId, daysOfWeek, startTime, startDate, weeks, existing, holidays]);

  const overCapacity = room && spots > room.capacity;
  const canSave = !!check && !check.error && check.occurrences.length > 0 && check.clashes.length === 0 && !overCapacity && spots > 0 && !saving;

  function toggleDay(day: number) {
    setDaysOfWeek((current) => current.includes(day) ? current.filter((d) => d !== day) : [...current, day]);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!check || !canSave || !type || !studioId) return;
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
    } catch (error) {
      setSaveError(scheduleErrorText(t, error));
      await queryClient.invalidateQueries({ queryKey: ["records"] });
    } finally {
      setSaving(false);
    }
  }

  const missingSetup = types.length === 0 || rooms.length === 0 || teachers.length === 0;
  return (
    <Modal title={t("schedule.add.title")} onClose={onClose}>
      {missingSetup ? (
        <Alert tone="info">{t("schedule.add.missingSetup")}</Alert>
      ) : null}
      <form className="form-grid" onSubmit={save}>
        <SelectField label={t("schedule.field.classType")} required value={classTypeId} onChange={(e) => setClassTypeId(e.target.value)} placeholder={t("ui.choose")} options={types.map((type) => ({ value: type.itemId, label: t("schedule.option.classType", { name: type.name, minutes: type.durationMinutes }) }))} />
        <SelectField label={t("schedule.field.instructor")} required value={instructorId} onChange={(e) => setInstructorId(e.target.value)} placeholder={t("ui.choose")} options={teachers.map((s) => ({ value: s.itemId, label: s.fullName }))} />
        <SelectField label={t("schedule.field.room")} required value={roomId} onChange={(e) => setRoomId(e.target.value)} placeholder={t("ui.choose")} options={rooms.map((r) => ({ value: r.itemId, label: t("schedule.option.room", { name: r.name, capacity: r.capacity }) }))} />
        <FormField label={t("schedule.field.spots")} type="number" min={1} value={capacity === "" ? spots || "" : capacity} onChange={(e) => setCapacity(e.target.value === "" ? "" : Number(e.target.value))} />
        <fieldset className="day-picker full">
          <legend>{t("schedule.field.days")}</legend>
          {WEEKDAYS.map((w) => (
            <label key={w.day} className={daysOfWeek.includes(w.day) ? "on" : ""}>
              <input type="checkbox" checked={daysOfWeek.includes(w.day)} onChange={() => toggleDay(w.day)} />
              {t(w.label)}
            </label>
          ))}
        </fieldset>
        <FormField label={t("schedule.field.startTime")} type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        <FormField label={t("schedule.field.firstDate")} type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <FormField label={t("schedule.field.weeks", { max: MAX_WEEKS })} type="number" min={1} max={MAX_WEEKS} required value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} />

        <div className="full">
          {/* planClasses reports English messages; show a translated one instead. */}
          {check?.error ? <Alert tone="error">{weeks < 1 || weeks > MAX_WEEKS ? t("schedule.error.weeks", { max: MAX_WEEKS }) : t("schedule.error.rule")}</Alert> : null}
          {check && check.skipped.length > 0 ? <Alert tone="info">{t("schedule.skippedHolidays", { count: check.skipped.length })}</Alert> : null}
          {overCapacity ? <Alert tone="error">{t("schedule.error.overCapacity", { room: room?.name ?? "", capacity: room?.capacity ?? 0 })}</Alert> : null}
          {check && check.clashes.length > 0 ? (
            <Alert tone="error">
              <strong>{t("schedule.clash.title")}</strong>
              <ul className="clash-list">
                {check.clashes.slice(0, 5).map((c, i) => (
                  <li key={i}>{dayFormat.format(c.when)}: {t(c.reason === "room" ? "schedule.clash.roomBusy" : "schedule.clash.instructorBusy", {
                    name: (c.reason === "room" ? room?.name : teachers.find((s) => s.itemId === instructorId)?.fullName) ?? "",
                    from: timeFormat.format(c.busyFrom), to: timeFormat.format(c.busyTo)
                  })}</li>
                ))}
              </ul>
              {check.clashes.length > 5 ? <span>{t("schedule.clash.more", { count: check.clashes.length - 5 })}</span> : null}
            </Alert>
          ) : null}
          {check && !check.error && check.clashes.length === 0 && check.occurrences.length > 0 ? (
            <Alert tone="info">{t(check.occurrences.length === 1 ? "schedule.preview.one" : "schedule.preview.many", {
              count: check.occurrences.length,
              from: dayFormat.format(check.occurrences.at(0)!.startAt),
              to: dayFormat.format(check.occurrences.at(-1)!.startAt)
            })}</Alert>
          ) : null}
          {saveError ? <Alert tone="error">{t("schedule.error.saveStopped", { error: saveError })}</Alert> : null}
        </div>
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onClose}>{t("ui.cancel")}</button>
          <button className="primary-button" disabled={!canSave}><CalendarDays size={16} /> {saving ? t("ui.saving") : t("schedule.saveClasses")}</button>
        </div>
      </form>
    </Modal>
  );
}

function SessionDialog({ session, canChange, onClose }: { session: Session; canChange: boolean; onClose: () => void }) {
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
      const r = await callFunction<{ cancelled: number; creditsBack: number }>(BOOKING_FUNCTION_ID, "cancelSession", { sessionId: session.itemId });
      await queryClient.invalidateQueries({ queryKey: ["records"] });
      if (r.cancelled === 0) { onClose(); return; }
      setCancelInfo(t("schedule.cancelledWithBookings", { places: r.cancelled, credits: r.creditsBack }));
    } catch (error) {
      setRestoreError(scheduleErrorText(t, error));
    } finally {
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
    } catch (error) {
      setRestoreError(scheduleErrorText(t, error));
      setRestoring(false);
    }
  }

  return (
    <Modal title={type?.name ?? t("schedule.class")} onClose={onClose}>
      <dl className="detail-list">
        <dt>{t("schedule.detail.when")}</dt><dd>{dayFormat.format(new Date(session.startAt))}, {timeFormat.format(new Date(session.startAt))}–{timeFormat.format(new Date(session.endAt))}</dd>
        <dt>{t("schedule.field.instructor")}</dt><dd>{teacher?.fullName ?? "—"}</dd>
        <dt>{t("schedule.field.room")}</dt><dd>{room?.name ?? "—"}</dd>
        <dt>{t("schedule.field.spots")}</dt><dd>{session.capacity}</dd>
        <dt>{t("schedule.detail.status")}</dt><dd><span className={`pill ${cancelled ? "pill-warn" : "pill-good"}`}>{t(STATUS_LABEL[session.status])}</span></dd>
      </dl>
      {!cancelled ? <BookingsPanel session={session} /> : null}
      <p>{t("schedule.detail.onlyThis")}</p>
      {update.error ? <Alert tone="error">{String((update.error as Error).message)}</Alert> : null}
      {restoreError ? <Alert tone="error">{restoreError}</Alert> : null}
      {cancelInfo ? <Alert tone="info">{cancelInfo}</Alert> : null}
      {cancelled && started ? <p className="muted-text">{t("schedule.cannotRestoreStarted")}</p> : null}
      {cancelled && !started && canChange ? <p className="muted-text restore-note">{t("schedule.restoreNote")}</p> : null}
      <div className="modal-actions">
        <button className="icon-button" onClick={onClose}>{t("ui.close")}</button>
        {!canChange ? null : cancelled
          ? <button className="primary-button" disabled={restoring || started} onClick={() => void restore()}>{t("schedule.restore")}</button>
          : <button className="primary-button danger" disabled={cancelling || started} onClick={() => void cancel()}>{t("schedule.cancelClass")}</button>}
      </div>
    </Modal>
  );
}
