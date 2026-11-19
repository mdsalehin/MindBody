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

const ROLE_LABEL: Record<StaffRole, string> = { Owner: "Owner", FrontDesk: "Front desk", Instructor: "Instructor" };
const ROLE_HINT: Record<StaffRole, string> = {
  Owner: "Owner: runs the business — sets up classes, prices and staff, sees money. Tick “Can teach” only if you also teach.",
  FrontDesk: "Front desk: works at the counter — checks clients in and sells passes. Usually does not teach.",
  Instructor: "Instructor: teaches classes. Always appears in the instructor list when you plan classes."
};
const NEW_STAFF: StaffMember = { fullName: "", email: "", phone: "", role: "Instructor", canTeach: true, isArchived: false };

export function StaffPage() {
  const staff = useRecords("staff");
  const { update } = useRecordMutations("staff");
  const [editing, setEditing] = useState<(StaffMember & Partial<WithId>) | null>(null);
  const rows = (staff.data ?? []).filter((s) => !s.isArchived);

  return (
    <section>
      <PageHeader
        title="Staff"
        subtitle="Everyone who works at the studio. Only people who can teach show up when you plan classes."
        actions={<button className="primary-button" onClick={() => setEditing(NEW_STAFF)}><Plus size={16} /> Add staff</button>}
      />
      {staff.error ? <Alert tone="error">{String((staff.error as Error).message)}</Alert> : null}
      {rows.length === 0 && !staff.isLoading ? (
        <EmptyState icon={<Users size={28} />} title="No staff yet" description="Add yourself as Owner, then your instructors and front desk." />
      ) : (
        <DataTable
          rows={rows}
          columns={[
            { key: "name", header: "Name", render: (s) => <strong>{s.fullName}</strong> },
            { key: "role", header: "Role", render: (s) => ROLE_LABEL[s.role] ?? s.role },
            { key: "teach", header: "Teaches", render: (s) => <span className={`pill ${s.canTeach ? "pill-good" : "pill-neutral"}`}>{s.canTeach ? "Yes" : "No"}</span> },
            { key: "email", header: "Email", render: (s) => s.email },
            { key: "phone", header: "Phone", render: (s) => s.phone },
            {
              key: "actions", header: "", render: (s) => (
                <div className="row-actions">
                  <button className="icon-button" aria-label={`Edit ${s.fullName}`} onClick={() => setEditing(s)}><Pencil size={16} /></button>
                  <button className="icon-button" aria-label={`Archive ${s.fullName}`} onClick={() => update.mutate({ itemId: s.itemId, input: { isArchived: true } })}><Trash2 size={16} /></button>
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
    <Modal title={initial.itemId ? "Edit staff" : "Add staff"} onClose={onClose}>
      <form className="form-grid" onSubmit={save}>
        <FormField label="Full name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <SelectField
          label="Role" value={form.role}
          onChange={(e) => {
            const role = e.target.value as StaffRole;
            setForm({ ...form, role, canTeach: role === "Instructor" ? true : form.canTeach });
          }}
          options={Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label }))}
        />
        <p className="role-hint full">{ROLE_HINT[form.role]}</p>
        <FormField label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <FormField label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <label className="check-field">
          <input type="checkbox" checked={form.canTeach} disabled={form.role === "Instructor"} onChange={(e) => setForm({ ...form, canTeach: e.target.checked })} />
          <span>Can teach classes</span>
        </label>
        {error ? <Alert tone="error">{String((error as Error).message)}</Alert> : null}
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onClose}>Cancel</button>
          <button className="primary-button" disabled={create.isPending || update.isPending}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
