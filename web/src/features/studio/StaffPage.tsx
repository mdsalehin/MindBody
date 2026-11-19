import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { useRecordMutations, useRecords } from "./model";
import type { StaffMember, StaffRole } from "./model";
import type { WithId } from "../../lib/blocks/records";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";

const ROLE_LABEL: Record<StaffRole, TranslationKey> = { Owner: "staff.role.owner", FrontDesk: "staff.role.frontdesk", Instructor: "staff.role.instructor" };
const ROLE_HINT: Record<StaffRole, TranslationKey> = { Owner: "staff.hint.owner", FrontDesk: "staff.hint.frontdesk", Instructor: "staff.hint.instructor" };
const NEW_STAFF: StaffMember = { fullName: "", email: "", phone: "", role: "Instructor", canTeach: true, isArchived: false };

export function StaffPage() {
  const { t } = useT();
  const staff = useRecords("staff");
  const { update } = useRecordMutations("staff");
  const [editing, setEditing] = useState<(StaffMember & Partial<WithId>) | null>(null);
  const rows = (staff.data ?? []).filter((s) => !s.isArchived);

  return (
    <section>
      <PageHeader
        title={t("nav.staff")}
        subtitle={t("staff.subtitle")}
        actions={<button className="primary-button" onClick={() => setEditing(NEW_STAFF)}><Plus size={16} /> {t("staff.add")}</button>}
      />
      {staff.error ? <Alert tone="error">{String((staff.error as Error).message)}</Alert> : null}
      {rows.length === 0 && !staff.isLoading ? (
        <EmptyState icon={<Users size={28} />} title={t("staff.empty.title")} description={t("staff.empty.text")} />
      ) : (
        <DataTable
          rows={rows}
          columns={[
            { key: "name", header: t("staff.col.name"), render: (s) => <strong>{s.fullName}</strong> },
            { key: "role", header: t("staff.col.role"), render: (s) => (ROLE_LABEL[s.role] ? t(ROLE_LABEL[s.role]) : s.role) },
            { key: "teach", header: t("staff.col.teaches"), render: (s) => <span className={`pill ${s.canTeach ? "pill-good" : "pill-neutral"}`}>{s.canTeach ? t("ui.yes") : t("ui.no")}</span> },
            { key: "email", header: t("staff.col.email"), render: (s) => s.email },
            { key: "phone", header: t("staff.col.phone"), render: (s) => s.phone },
            {
              key: "actions", header: "", render: (s) => (
                <div className="row-actions">
                  <button className="icon-button" aria-label={t("ui.edit", { name: s.fullName })} onClick={() => setEditing(s)}><Pencil size={16} /></button>
                  <button className="icon-button" aria-label={t("ui.archive", { name: s.fullName })} onClick={() => update.mutate({ itemId: s.itemId, input: { isArchived: true } })}><Trash2 size={16} /></button>
                </div>
              )
            }
          ]}
        />
      )}
      {editing ? <StaffDialog initial={editing} onClose={() => setEditing(null)} /> : null}
    </section>
  );
}

function StaffDialog({ initial, onClose }: { initial: StaffMember & Partial<WithId>; onClose: () => void }) {
  const { t } = useT();
  const { create, update } = useRecordMutations("staff");
  const [form, setForm] = useState<StaffMember>({ ...NEW_STAFF, ...initial });

  async function save(event: FormEvent) {
    event.preventDefault();
    const input: StaffMember = { fullName: form.fullName, email: form.email, phone: form.phone, role: form.role, canTeach: form.canTeach, isArchived: false };
    if (initial.itemId) await update.mutateAsync({ itemId: initial.itemId, input });
    else await create.mutateAsync(input);
    onClose();
  }

  const error = create.error ?? update.error;
  return (
    <Modal title={initial.itemId ? t("staff.edit") : t("staff.add")} onClose={onClose}>
      <form className="form-grid" onSubmit={save}>
        <FormField label={t("staff.field.fullName")} required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <SelectField
          label={t("staff.col.role")} value={form.role}
          onChange={(e) => {
            const role = e.target.value as StaffRole;
            setForm({ ...form, role, canTeach: role === "Instructor" ? true : form.canTeach });
          }}
          options={Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label: t(label) }))}
        />
        <p className="role-hint full">{t(ROLE_HINT[form.role])}</p>
        <FormField label={t("staff.col.email")} type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <FormField label={t("staff.col.phone")} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <label className="check-field">
          <input type="checkbox" checked={form.canTeach} disabled={form.role === "Instructor"} onChange={(e) => setForm({ ...form, canTeach: e.target.checked })} />
          <span>{t("staff.canTeach")}</span>
        </label>
        {error ? <Alert tone="error">{String((error as Error).message)}</Alert> : null}
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onClose}>{t("ui.cancel")}</button>
          <button className="primary-button" disabled={create.isPending || update.isPending}>{t("ui.save")}</button>
        </div>
      </form>
    </Modal>
  );
}
