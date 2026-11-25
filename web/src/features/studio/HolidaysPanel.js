import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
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
    const [note, setNote] = useState();
    const [busy, setBusy] = useState(false);
    const show = (date) => new Date(`${date}T12:00:00`).toLocaleDateString(dateLocale(language), { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    async function add(event) {
        event.preventDefault();
        if (!form.date || holidays.some((h) => h.date === form.date))
            return;
        setBusy(true);
        setNote(undefined);
        try {
            let extended = 0;
            if (isGym && form.extendPasses) {
                // Every pass still running on that day gets one more day.
                const closedEnd = new Date(`${form.date}T00:00:00`).getTime();
                for (const pass of await stores.memberPass.listAll(studioId)) {
                    if (pass.status !== "active" || new Date(pass.endDate).getTime() < closedEnd)
                        continue;
                    await stores.memberPass.update(pass.itemId, { endDate: new Date(new Date(pass.endDate).getTime() + 86_400_000).toISOString() });
                    extended += 1;
                }
            }
            await create.mutateAsync({ date: form.date, reason: form.reason.trim(), extendedPasses: isGym && form.extendPasses, isArchived: false });
            setNote(isGym && form.extendPasses ? t("holidays.extended", { count: extended }) : undefined);
            setForm({ date: "", reason: "", extendPasses: isGym });
        }
        finally {
            setBusy(false);
        }
    }
    return (_jsxs("div", { className: "panel", children: [_jsxs("div", { className: "panel-title", children: [_jsx(CalendarOff, { size: 16 }), " ", t("holidays.title")] }), _jsx("p", { className: "muted-text small-text", children: t("holidays.about") }), holidays.length === 0 ? _jsx("p", { className: "muted", children: t("holidays.none") }) : (_jsx("ul", { className: "plain-list", children: holidays.map((h) => (_jsxs("li", { children: [_jsxs("div", { children: [_jsx("strong", { children: show(h.date) }), _jsxs("small", { children: [h.reason || t("schedule.holiday"), h.extendedPasses ? ` · ${t("holidays.passesExtended")}` : ""] })] }), _jsx("button", { className: "icon-button", "aria-label": t("holidays.remove", { date: show(h.date) }), title: t("holidays.remove", { date: show(h.date) }), onClick: () => void remove("holiday", h.itemId, show(h.date)), children: _jsx(Trash2, { size: 16 }) })] }, h.itemId))) })), _jsxs("form", { className: "inline-form", onSubmit: add, children: [_jsx(FormField, { label: t("holidays.date"), type: "date", required: true, min: toDateInput(new Date()), value: form.date, onChange: (e) => setForm({ ...form, date: e.target.value }) }), _jsx(FormField, { label: t("holidays.reason"), placeholder: t("holidays.reasonExample"), value: form.reason, onChange: (e) => setForm({ ...form, reason: e.target.value }) }), isGym ? (_jsxs("label", { className: "check-field", children: [_jsx("input", { type: "checkbox", checked: form.extendPasses, onChange: (e) => setForm({ ...form, extendPasses: e.target.checked }) }), _jsx("span", { children: t("holidays.extendPasses") })] })) : null, _jsxs("button", { className: "primary-button", disabled: busy || !form.date, children: [_jsx(Plus, { size: 16 }), " ", t("ui.add")] })] }), note ? _jsx(Alert, { tone: "info", children: note }) : null, create.error ? _jsx(Alert, { tone: "error", children: String(create.error.message) }) : null] }));
}
