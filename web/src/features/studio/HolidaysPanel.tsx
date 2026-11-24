import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { FormField } from "../../shared/ui/FormField";
import { Alert } from "../../shared/ui/Alert";
import { stores, useRecordMutations, useRecords, useStudioId } from "./model";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { toDateInput } from "../schedule/scheduling";
import { useRemove } from "./removal";

// Days the studio is closed (FR-SET-06). New classes skip them and the server refuses classes on them.
// A gym can also add the closed day to every running pass, so members don't lose a paid day.
export function HolidaysPanel() {
  const { t, language } = useT();
  const studioId = useStudioId() ?? "";
  const isGym = useMyStudio()?.businessType === "gym";
  const holidays = (useRecords("holiday").data ?? []).filter((h) => !h.isArchived && h.date >= toDateInput(new Date())).sort((a, b) => a.date.localeCompare(b.date));
  const { create } = useRecordMutations("holiday");
  const remove = useRemove();
  const [form, setForm] = useState({ date: "", reason: "", extendPasses: isGym });
  const [note, setNote] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const show = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString(dateLocale(language), { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  async function add(event: FormEvent) {
    event.preventDefault();
    if (!form.date || holidays.some((h) => h.date === form.date)) return;
    setBusy(true);
    setNote(undefined);
    try {
      let extended = 0;
      if (isGym && form.extendPasses) {
        // Every pass still running on that day gets one more day.
        const closedEnd = new Date(`${form.date}T00:00:00`).getTime();
        for (const pass of await stores.memberPass.listAll(studioId)) {
          if (pass.status !== "active" || new Date(pass.endDate).getTime() < closedEnd) continue;
          await stores.memberPass.update(pass.itemId, { endDate: new Date(new Date(pass.endDate).getTime() + 86_400_000).toISOString() });
          extended += 1;
        }
      }
      await create.mutateAsync({ date: form.date, reason: form.reason.trim(), extendedPasses: isGym && form.extendPasses, isArchived: false });
      setNote(isGym && form.extendPasses ? t("holidays.extended", { count: extended }) : undefined);
      setForm({ date: "", reason: "", extendPasses: isGym });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <div className="panel-title"><CalendarOff size={16} /> {t("holidays.title")}</div>
      <p className="muted-text small-text">{t("holidays.about")}</p>
      {holidays.length === 0 ? <p className="muted">{t("holidays.none")}</p> : (
        <ul className="plain-list">
          {holidays.map((h) => (
            <li key={h.itemId}>
              <div><strong>{show(h.date)}</strong><small>{h.reason || t("schedule.holiday")}{h.extendedPasses ? ` · ${t("holidays.passesExtended")}` : ""}</small></div>
              <button className="icon-button" aria-label={t("holidays.remove", { date: show(h.date) })} title={t("holidays.remove", { date: show(h.date) })} onClick={() => void remove("holiday", h.itemId, show(h.date))}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <form className="inline-form" onSubmit={add}>
        <FormField label={t("holidays.date")} type="date" required min={toDateInput(new Date())} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        <FormField label={t("holidays.reason")} placeholder={t("holidays.reasonExample")} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        {isGym ? (
          <label className="check-field">
            <input type="checkbox" checked={form.extendPasses} onChange={(e) => setForm({ ...form, extendPasses: e.target.checked })} />
            <span>{t("holidays.extendPasses")}</span>
          </label>
        ) : null}
        <button className="primary-button" disabled={busy || !form.date}><Plus size={16} /> {t("ui.add")}</button>
      </form>
      {note ? <Alert tone="info">{note}</Alert> : null}
      {create.error ? <Alert tone="error">{String((create.error as Error).message)}</Alert> : null}
    </div>
  );
}
