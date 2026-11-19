import { Dumbbell, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { useRecordMutations, useRecords } from "./model";
import type { ClassType } from "./model";
import type { WithId } from "../../lib/blocks/records";

const NEW_TYPE: ClassType = { name: "", description: "", durationMinutes: 60, defaultCapacity: 15, color: "#0d7a62", isArchived: false };

export function ClassTypesPage() {
  const types = useRecords("classType");
  const { update } = useRecordMutations("classType");
  const [editing, setEditing] = useState<(ClassType & Partial<WithId>) | null>(null);
  const rows = (types.data ?? []).filter((t) => !t.isArchived);

  return (
    <section>
      <PageHeader
        title="Class types"
        subtitle="The kinds of class you offer. You pick one of these when you add a class to the schedule."
        actions={<button className="primary-button" onClick={() => setEditing(NEW_TYPE)}><Plus size={16} /> Add class type</button>}
      />
      {types.error ? <Alert tone="error">{String((types.error as Error).message)}</Alert> : null}
      {rows.length === 0 && !types.isLoading ? (
        <EmptyState icon={<Dumbbell size={28} />} title="No class types yet" description="For example: Vinyasa Yoga, 60 minutes, 15 people." />
      ) : (
        <DataTable
          rows={rows}
          columns={[
            { key: "name", header: "Class", render: (t) => <span className="name-with-dot"><i style={{ background: t.color }} /> <strong>{t.name}</strong></span> },
            { key: "len", header: "Length", render: (t) => `${t.durationMinutes} min` },
            { key: "cap", header: "Default spots", render: (t) => t.defaultCapacity },
            { key: "desc", header: "Description", render: (t) => <span className="muted">{t.description}</span> },
            {
              key: "actions", header: "", render: (t) => (
                <div className="row-actions">
                  <button className="icon-button" aria-label={`Edit ${t.name}`} onClick={() => setEditing(t)}><Pencil size={16} /></button>
                  <button className="icon-button" aria-label={`Archive ${t.name}`} onClick={() => update.mutate({ itemId: t.itemId, input: { isArchived: true } })}><Trash2 size={16} /></button>
                </div>
              )
            }
          ]}
        />
      )}
      {editing ? <ClassTypeDialog initial={editing} onClose={() => setEditing(null)} /> : null}
    </section>
  );
}

function ClassTypeDialog({ initial, onClose }: { initial: ClassType & Partial<WithId>; onClose: () => void }) {
  const { create, update } = useRecordMutations("classType");
  const [form, setForm] = useState<ClassType>({ ...NEW_TYPE, ...initial });

  async function save(event: FormEvent) {
    event.preventDefault();
    const input: ClassType = {
      name: form.name, description: form.description, color: form.color, isArchived: false,
      durationMinutes: Number(form.durationMinutes), defaultCapacity: Number(form.defaultCapacity)
    };
    if (initial.itemId) await update.mutateAsync({ itemId: initial.itemId, input });
    else await create.mutateAsync(input);
    onClose();
  }

  const error = create.error ?? update.error;
  return (
    <Modal title={initial.itemId ? "Edit class type" : "Add class type"} onClose={onClose}>
      <form className="form-grid" onSubmit={save}>
        <FormField label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Vinyasa Yoga" />
        <label className="form-field">
          <span>Colour on the calendar</span>
          <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
        </label>
        <FormField label="Length (minutes)" type="number" min={5} max={480} required value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
        <FormField label="Default spots" type="number" min={1} max={500} required value={form.defaultCapacity} onChange={(e) => setForm({ ...form, defaultCapacity: Number(e.target.value) })} />
        <label className="form-field full">
          <span>Description</span>
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="All levels, flowing sequence" />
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
