import { MessageCircleQuestion, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { FormField } from "../../shared/ui/FormField";
import { Alert } from "../../shared/ui/Alert";
import { useRecordMutations, useRecords } from "../studio/model";
import { useRemove } from "../studio/removal";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { toDateInput } from "../schedule/scheduling";
import { displayPhone, normalizePhone } from "../members/memberRules";
import { joinedAs, monthStats } from "./enquiryRules";

// The enquiry book (FR-GROW-07): people who came or called to ask about prices. Name and phone
// are enough; the follow-up day shows on Today. When the phone later becomes a member the
// enquiry is marked joined, and the month shows how many enquiries joined.
export function EnquiriesPage() {
  const { t, language } = useT();
  const today = toDateInput(new Date());
  const [form, setForm] = useState({ fullName: "", phone: "", followUpOn: "" });
  const [error, setError] = useState<string | undefined>();
  const enquiries = (useRecords("enquiry").data ?? []).filter((e) => !e.isArchived);
  const members = useRecords("member").data ?? [];
  const { create } = useRecordMutations("enquiry");
  const remove = useRemove();
  const stats = monthStats(enquiries, members, today.slice(0, 7));
  const show = (day?: string | null) => (day ? new Date(`${day.slice(0, 10)}T12:00:00`).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short" }) : "—");
  const rows = [...enquiries].sort((a, b) => (b.CreatedDate ?? "").localeCompare(a.CreatedDate ?? ""));

  async function add(event: FormEvent) {
    event.preventDefault();
    const phone = normalizePhone(form.phone);
    if (!form.fullName.trim()) { setError(t("members.error.name")); return; }
    if (!phone) { setError(t("members.error.phone")); return; }
    setError(undefined);
    await create.mutateAsync({ fullName: form.fullName.trim(), phone, followUpOn: form.followUpOn, isArchived: false });
    setForm({ fullName: "", phone: "", followUpOn: "" });
  }

  return (
    <section className="enquiries">
      <PageHeader title={t("nav.enquiries")} subtitle={t("enquiries.subtitle")} help={t("help.enquiries")} />
      <form className="panel inline-form" onSubmit={add}>
        <FormField label={t("members.col.name")} required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <FormField label={t("members.col.phone")} type="tel" required placeholder="01712-345678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <FormField label={t("enquiries.field.followUp")} type="date" min={today} value={form.followUpOn} onChange={(e) => setForm({ ...form, followUpOn: e.target.value })} />
        <button className="primary-button" disabled={create.isPending}><Plus size={16} aria-hidden="true" /> {t("enquiries.add")}</button>
      </form>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {create.error ? <Alert tone="error">{String((create.error as Error).message)}</Alert> : null}
      <p className="enquiry-stats"><MessageCircleQuestion size={16} aria-hidden="true" /> {t("enquiries.month", { asked: stats.asked, joined: stats.joined })}</p>

      {rows.length === 0 ? <p className="muted-text">{t("enquiries.none")}</p> : (
        <DataTable rows={rows} columns={[
          { key: "name", header: t("members.col.name"), render: (e) => <strong>{e.fullName}</strong> },
          { key: "phone", header: t("members.col.phone"), render: (e) => <span className="tabular">{displayPhone(e.phone)}</span> },
          { key: "asked", header: t("enquiries.col.asked"), render: (e) => show(e.CreatedDate), detailed: true },
          { key: "follow", header: t("enquiries.field.followUp"), render: (e) => (e.followUpOn === today ? <span className="pill pill-warn">{t("enquiries.today")}</span> : show(e.followUpOn)) },
          { key: "status", header: t("enquiries.col.status"), render: (e) => (joinedAs(e, members) ? <span className="pill pill-good">{t("enquiries.joined")}</span> : <span className="pill pill-neutral">{t("enquiries.open")}</span>) },
          { key: "remove", header: "", render: (e) => <button className="icon-button" aria-label={t("enquiries.remove")} title={t("enquiries.remove")} onClick={() => void remove("enquiry", e.itemId, e.fullName)}><Trash2 size={16} /></button> }
        ]} />
      )}
    </section>
  );
}
