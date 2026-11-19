import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { byId, stores, useRecordMutations, useRecords } from "../studio/model";
import type { ClassSession } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { MAX_WEEKS, planClasses, startOfWeek, toDateInput } from "./scheduling";

const WEEKDAYS = [
  { day: 1, label: "Mon" }, { day: 2, label: "Tue" }, { day: 3, label: "Wed" }, { day: 4, label: "Thu" },
  { day: 5, label: "Fri" }, { day: 6, label: "Sat" }, { day: 0, label: "Sun" }
];

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" });

type Session = ClassSession & WithId;

export function SchedulePage() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<Session | null>(null);
  const sessions = useRecords("session");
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
        title="Weekly schedule"
        subtitle={`${dayFormat.format(weekStart)} – ${dayFormat.format(weekEnd)}`}
        actions={
          <>
            <button className="icon-button" aria-label="Previous week" onClick={() => move(-1)}><ChevronLeft size={18} /></button>
            <button className="icon-button" onClick={() => setWeekStart(startOfWeek(new Date()))}>This week</button>
            <button className="icon-button" aria-label="Next week" onClick={() => move(1)}><ChevronRight size={18} /></button>
            <button className="primary-button" onClick={() => setAdding(true)}><Plus size={16} /> Add class</button>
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
                {list.length === 0 ? <p className="muted week-empty">No classes</p> : null}
                {list.map((s) => {
                  const type = types.get(s.classTypeId);
                  const cancelled = s.status === "Cancelled";
                  return (
                    <button key={s.itemId} className={`session-card${cancelled ? " cancelled" : ""}`} style={{ borderLeftColor: type?.color ?? "#888" }} onClick={() => setOpen(s)}>
                      <span className="session-time">{timeFormat.format(new Date(s.startAt))}</span>
                      <strong>{type?.name ?? "Class"}</strong>
                      <small>{staff.get(s.instructorId)?.fullName ?? "—"} · {rooms.get(s.roomId)?.name ?? "—"}</small>
                      {cancelled ? <small className="cancel-tag">Cancelled</small> : null}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      {adding ? <AddClassDialog existing={sessions.data ?? []} defaultDate={toDateInput(weekStart)} onClose={() => setAdding(false)} /> : null}
      {open ? <SessionDialog session={open} onClose={() => setOpen(null)} /> : null}
    </section>
  );
}

function AddClassDialog({ existing, defaultDate, onClose }: { existing: Session[]; defaultDate: string; onClose: () => void }) {
  const queryClient = useQueryClient();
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
    return planClasses({ daysOfWeek, startTime, startDate, weeks, durationMinutes: type.durationMinutes }, roomId, instructorId, existing);
  }, [type, roomId, instructorId, daysOfWeek, startTime, startDate, weeks, existing]);

  const overCapacity = room && spots > room.capacity;
  const canSave = !!check && !check.error && check.occurrences.length > 0 && check.clashes.length === 0 && !overCapacity && spots > 0 && !saving;

  function toggleDay(day: number) {
    setDaysOfWeek((current) => current.includes(day) ? current.filter((d) => d !== day) : [...current, day]);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!check || !canSave || !type) return;
    setSaving(true);
    setSaveError("");
    try {
      const ruleId = await stores.rule.create({ classTypeId, roomId, instructorId, daysOfWeek, startTime, startDate: new Date(startDate).toISOString(), weeks, capacity: spots });
      if (!ruleId) throw new Error("Blocks did not return an id for the new schedule rule.");
      for (const occurrence of check.occurrences) {
        await stores.session.create({
          ruleId, classTypeId, roomId, instructorId, capacity: spots, status: "Scheduled",
          startAt: occurrence.startAt.toISOString(), endAt: occurrence.endAt.toISOString()
        });
      }
      await queryClient.invalidateQueries({ queryKey: ["records"] });
      onClose();
    } catch (error) {
      setSaveError((error as Error).message);
      await queryClient.invalidateQueries({ queryKey: ["records"] });
    } finally {
      setSaving(false);
    }
  }

  const missingSetup = types.length === 0 || rooms.length === 0 || teachers.length === 0;
  return (
    <Modal title="Add a repeating class" onClose={onClose}>
      {missingSetup ? (
        <Alert tone="info">You need at least one class type, one room and one staff member who can teach. Set these up first under Studio setup, Staff and Class types.</Alert>
      ) : null}
      <form className="form-grid" onSubmit={save}>
        <SelectField label="Class type" required value={classTypeId} onChange={(e) => setClassTypeId(e.target.value)} placeholder="Choose…" options={types.map((t) => ({ value: t.itemId, label: `${t.name} (${t.durationMinutes} min)` }))} />
        <SelectField label="Instructor" required value={instructorId} onChange={(e) => setInstructorId(e.target.value)} placeholder="Choose…" options={teachers.map((s) => ({ value: s.itemId, label: s.fullName }))} />
        <SelectField label="Room" required value={roomId} onChange={(e) => setRoomId(e.target.value)} placeholder="Choose…" options={rooms.map((r) => ({ value: r.itemId, label: `${r.name} (max ${r.capacity})` }))} />
        <FormField label="Spots" type="number" min={1} value={capacity === "" ? spots || "" : capacity} onChange={(e) => setCapacity(e.target.value === "" ? "" : Number(e.target.value))} />
        <fieldset className="day-picker full">
          <legend>Days</legend>
          {WEEKDAYS.map((w) => (
            <label key={w.day} className={daysOfWeek.includes(w.day) ? "on" : ""}>
              <input type="checkbox" checked={daysOfWeek.includes(w.day)} onChange={() => toggleDay(w.day)} />
              {w.label}
            </label>
          ))}
        </fieldset>
        <FormField label="Start time" type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        <FormField label="First date" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        <FormField label={`Repeat for (weeks, max ${MAX_WEEKS})`} type="number" min={1} max={MAX_WEEKS} required value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} />

        <div className="full">
          {check?.error ? <Alert tone="error">{check.error}</Alert> : null}
          {overCapacity ? <Alert tone="error">{room?.name} holds at most {room?.capacity} people.</Alert> : null}
          {check && check.clashes.length > 0 ? (
            <Alert tone="error">
              <strong>Time clash — not saved.</strong>
              <ul className="clash-list">
                {check.clashes.slice(0, 5).map((c, i) => (
                  <li key={i}>{dayFormat.format(c.when)} {timeFormat.format(c.when)}: {c.reason === "room" ? "this room is already in use" : "this instructor is already teaching"}</li>
                ))}
              </ul>
              {check.clashes.length > 5 ? <span>…and {check.clashes.length - 5} more.</span> : null}
            </Alert>
          ) : null}
          {check && !check.error && check.clashes.length === 0 && check.occurrences.length > 0 ? (
            <Alert tone="info">This creates {check.occurrences.length} classes, from {dayFormat.format(check.occurrences.at(0)!.startAt)} to {dayFormat.format(check.occurrences.at(-1)!.startAt)}. No clashes.</Alert>
          ) : null}
          {saveError ? <Alert tone="error">Saving stopped part-way: {saveError}. The calendar shows what was saved.</Alert> : null}
        </div>
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onClose}>Cancel</button>
          <button className="primary-button" disabled={!canSave}><CalendarDays size={16} /> {saving ? "Saving…" : "Save classes"}</button>
        </div>
      </form>
    </Modal>
  );
}

function SessionDialog({ session, onClose }: { session: Session; onClose: () => void }) {
  const { update } = useRecordMutations("session");
  const type = byId(useRecords("classType").data).get(session.classTypeId);
  const room = byId(useRecords("room").data).get(session.roomId);
  const teacher = byId(useRecords("staff").data).get(session.instructorId);
  const cancelled = session.status === "Cancelled";

  async function setStatus(status: ClassSession["status"]) {
    await update.mutateAsync({ itemId: session.itemId, input: { status } });
    onClose();
  }

  return (
    <Modal title={type?.name ?? "Class"} onClose={onClose}>
      <dl className="detail-list">
        <dt>When</dt><dd>{dayFormat.format(new Date(session.startAt))}, {timeFormat.format(new Date(session.startAt))}–{timeFormat.format(new Date(session.endAt))}</dd>
        <dt>Instructor</dt><dd>{teacher?.fullName ?? "—"}</dd>
        <dt>Room</dt><dd>{room?.name ?? "—"}</dd>
        <dt>Spots</dt><dd>{session.capacity}</dd>
        <dt>Status</dt><dd><span className={`pill ${cancelled ? "pill-warn" : "pill-good"}`}>{session.status}</span></dd>
      </dl>
      <p>Only this one class changes. The rest of the repeating schedule stays as it is.</p>
      {update.error ? <Alert tone="error">{String((update.error as Error).message)}</Alert> : null}
      <div className="modal-actions">
        <button className="icon-button" onClick={onClose}>Close</button>
        {cancelled
          ? <button className="primary-button" disabled={update.isPending} onClick={() => setStatus("Scheduled")}>Restore class</button>
          : <button className="primary-button danger" disabled={update.isPending} onClick={() => setStatus("Cancelled")}>Cancel this class</button>}
      </div>
    </Modal>
  );
}
