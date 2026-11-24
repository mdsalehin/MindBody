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
import { useT } from "../../lib/i18n/LocalizationProvider";
import { useRemove } from "./removal";

const NEW_TYPE: ClassType = { name: "", description: "", durationMinutes: 60, defaultCapacity: 15, color: "#0d7a62", isArchived: false };

export function ClassTypesPage() {
  const { t } = useT();
  const types = useRecords("classType");
  const remove = useRemove();
  const [editing, setEditing] = useState<(ClassType & Partial<WithId>) | null>(null);
  const rows = (types.data ?? []).filter((t) => !t.isArchived);

  return (
    <section>
      <PageHeader
        help={t("help.classTypes")}
        title={t("nav.classTypes")}
        subtitle={t("classTypes.subtitle")}
        actions={<button className="primary-button" onClick={() => setEditing(NEW_TYPE)}><Plus size={16} /> {t("classTypes.add")}</button>}
      />
      {types.error ? <Alert tone="error">{String((types.error as Error).message)}</Alert> : null}
      {rows.length === 0 && !types.isLoading ? (
        <EmptyState icon={<Dumbbell size={28} />} title={t("classTypes.empty.title")} description={t("classTypes.empty.text")} />
      ) : (
        <DataTable
          rows={rows}
          columns={[
            { key: "name", header: t("classTypes.col.class"), render: (type) => <span className="name-with-dot"><i style={{ background: type.color }} /> <strong>{type.name}</strong></span> },
            { key: "len", header: t("classTypes.col.length"), render: (type) => t("classTypes.minutes", { count: type.durationMinutes }) },
            { key: "cap", header: t("classTypes.col.defaultSpots"), render: (type) => type.defaultCapacity },
            { key: "desc", header: t("classTypes.col.description"), render: (type) => <span className="muted">{type.description}</span> },
            {
              key: "actions", header: "", render: (type) => (
                <div className="row-actions">
                  <button className="icon-button" aria-label={t("ui.edit", { name: type.name })} onClick={() => setEditing(type)}><Pencil size={16} /></button>
                  <button className="icon-button" aria-label={t("ui.archive", { name: type.name })} title={t("ui.archive", { name: type.name })} onClick={() => void remove("classType", type.itemId, type.name)}><Trash2 size={16} /></button>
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
  const { t } = useT();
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
    <Modal title={initial.itemId ? t("classTypes.edit") : t("classTypes.add")} onClose={onClose}>
      <form className="form-grid" onSubmit={save}>
        <FormField label={t("classTypes.field.name")} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Vinyasa Yoga" />
        <label className="form-field">
          <span>{t("classTypes.field.colour")}</span>
          <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
        </label>
        <FormField label={t("classTypes.field.length")} type="number" min={5} max={240} required value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} />
        <FormField label={t("classTypes.col.defaultSpots")} type="number" min={1} max={500} required value={form.defaultCapacity} onChange={(e) => setForm({ ...form, defaultCapacity: Number(e.target.value) })} />
        <label className="form-field full">
          <span>{t("classTypes.col.description")}</span>
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={t("classTypes.field.descriptionPlaceholder")} />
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
