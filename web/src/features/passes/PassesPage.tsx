import { ClipboardList, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { useRecordMutations, useRecords } from "../studio/model";
import type { PassType } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { blankPass, passFormProblem, passRow } from "./passRules";
import type { PassForm } from "./passRules";

type Row = PassType & WithId;
const taka = (n: number) => `৳${(n ?? 0).toLocaleString("en-IN")}`;

// The kinds of pass the studio sells (FR-PAS-01..04). Only the owner changes them; the front
// desk looks. A pass is never deleted: "Stop selling" hides it from sale and keeps its history.
// Prices are copied onto each sale (phase 5), so changing a price never changes passes already sold.
export function PassesPage() {
  const { t } = useT();
  const { roles } = useAppRoles();
  const isOwner = hasAnyRole(roles, ["owner"]);
  const passes = useRecords("passType");
  const { update } = useRecordMutations("passType");
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const rows = [...(passes.data ?? [])].sort((a, b) => Number(b.isActive !== false) - Number(a.isActive !== false) || a.name.localeCompare(b.name)) as Row[];

  const uses = (p: Row) => (p.kind === "visits" ? t("passes.uses.visits", { visits: p.visits, days: p.durationDays }) : t("passes.uses.unlimited", { days: p.durationDays }));
  const extras = (p: Row) => [
    p.admissionFee ? t("passes.extra.admission", { fee: taka(p.admissionFee) }) : "",
    p.isIntroOffer ? t("passes.extra.intro") : "",
    p.allowFreeze ? t("passes.extra.freeze", { days: p.maxFreezeDays, fee: taka(p.freezeFee ?? 0) }) : ""
  ].filter(Boolean).join(" · ");

  return (
    <section>
      <PageHeader
        title={t("nav.passes")}
        subtitle={t("passes.subtitle")}
        help={t("help.passes")}
        actions={isOwner ? <button className="primary-button" onClick={() => setEditing("new")}><Plus size={16} aria-hidden="true" /> {t("passes.add")}</button> : undefined}
      />
      {passes.error ? <Alert tone="error">{String((passes.error as Error).message)}</Alert> : null}
      {rows.length === 0 && !passes.isLoading ? (
        <EmptyState icon={<ClipboardList size={28} />} title={t("passes.empty.title")} description={t("passes.empty.text")} />
      ) : (
        <DataTable
          rows={rows}
          columns={[
            { key: "name", header: t("passes.col.name"), render: (p) => <strong>{p.name}</strong> },
            { key: "price", header: t("passes.col.price"), render: (p) => <span className="tabular">{taka(p.price)}</span> },
            { key: "covers", detailed: true, header: t("passes.col.covers"), render: (p) => t(p.coversClasses ? "passes.covers.classes" : "passes.covers.gym") },
            { key: "uses", header: t("passes.col.uses"), render: uses },
            { key: "extras", detailed: true, header: t("passes.col.extras"), render: (p) => extras(p) || "—" },
            { key: "status", header: t("staff.col.status"), render: (p) => <span className={`pill ${p.isActive === false ? "pill-neutral" : "pill-good"}`}>{t(p.isActive === false ? "passes.status.stopped" : "passes.status.selling")}</span> },
            ...(isOwner ? [{
              key: "actions", header: "", render: (p: Row) => (
                <div className="row-actions">
                  <button className="icon-button" aria-label={t("ui.edit", { name: p.name })} onClick={() => setEditing(p)}><Pencil size={16} /></button>
                  <button className="link-button" onClick={() => update.mutate({ itemId: p.itemId, input: { isActive: p.isActive === false } })}>
                    {t(p.isActive === false ? "passes.restart" : "passes.stop")}
                  </button>
                </div>
              )
            }] : [])
          ]}
        />
      )}
      {editing ? <PassDialog key={editing === "new" ? "new" : editing.itemId} initial={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} /> : null}
    </section>
  );
}

function PassDialog({ initial, onClose }: { initial?: Row; onClose: () => void }) {
  const { t } = useT();
  const businessType = useMyStudio()?.businessType;
  const { create, update } = useRecordMutations("passType");
  const [form, setForm] = useState<PassForm>(initial ? {
    name: initial.name, kind: initial.kind === "visits" ? "visits" : "time", durationDays: initial.durationDays, visits: initial.visits,
    price: initial.price, admissionFee: initial.admissionFee, coversClasses: Boolean(initial.coversClasses), isIntroOffer: Boolean(initial.isIntroOffer),
    allowFreeze: Boolean(initial.allowFreeze), maxFreezeDays: initial.maxFreezeDays ?? 0, freezeFee: initial.freezeFee ?? 0
  } : blankPass(businessType));
  const [problem, setProblem] = useState<string | undefined>();
  const whole = (value: string) => (value === "" ? 0 : Number(value));

  async function save(event: FormEvent) {
    event.preventDefault();
    const reason = passFormProblem(form);
    if (reason) { setProblem(t(reason as TranslationKey)); return; }
    const row = passRow(form);
    if (initial) await update.mutateAsync({ itemId: initial.itemId, input: row });
    else await create.mutateAsync({ ...row, isActive: true });
    onClose();
  }

  const error = create.error ?? update.error;
  return (
    <Modal title={initial ? t("passes.edit", { name: initial.name }) : t("passes.add")} onClose={onClose}>
      <form className="form-grid" onSubmit={save}>
        <FormField label={t("wizard.pass.name")} required placeholder={t("passes.namePlaceholder")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <FormField label={t("wizard.pass.price")} type="number" value={form.price} onChange={(e) => setForm({ ...form, price: whole(e.target.value) })} />
        <SelectField label={t("passes.col.covers")} value={form.coversClasses ? "classes" : "gym"} onChange={(e) => setForm({ ...form, coversClasses: e.target.value === "classes" })}
          options={[{ value: "gym", label: t("passes.covers.gym") }, { value: "classes", label: t("passes.covers.classes") }]} />
        <SelectField label={t("passes.col.uses")} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as PassForm["kind"], visits: e.target.value === "visits" ? form.visits || 10 : 0 })}
          options={[{ value: "time", label: t("passes.kind.unlimited") }, { value: "visits", label: t("passes.kind.visits") }]} />
        {form.kind === "visits" ? <FormField label={t("wizard.pass.visits")} type="number" value={form.visits} onChange={(e) => setForm({ ...form, visits: whole(e.target.value) })} /> : null}
        <FormField label={t("wizard.pass.days")} type="number" value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: whole(e.target.value) })} />
        <FormField label={t("wizard.pass.admission")} type="number" value={form.admissionFee} onChange={(e) => setForm({ ...form, admissionFee: whole(e.target.value) })} />
        <label className="check-field full">
          <input type="checkbox" checked={form.isIntroOffer} onChange={(e) => setForm({ ...form, isIntroOffer: e.target.checked })} />
          <span>{t("passes.introLabel")}</span>
        </label>
        <label className="check-field full">
          <input type="checkbox" checked={form.allowFreeze} onChange={(e) => setForm({ ...form, allowFreeze: e.target.checked, maxFreezeDays: e.target.checked ? form.maxFreezeDays || 15 : 0 })} />
          <span>{t("passes.freezeLabel")}</span>
        </label>
        {form.allowFreeze ? (
          <>
            <FormField label={t("passes.freezeDays")} type="number" value={form.maxFreezeDays} onChange={(e) => setForm({ ...form, maxFreezeDays: whole(e.target.value) })} />
            <FormField label={t("passes.freezeFee")} type="number" value={form.freezeFee} onChange={(e) => setForm({ ...form, freezeFee: whole(e.target.value) })} />
          </>
        ) : null}
        {initial ? <p className="role-hint full">{t("passes.priceNote")}</p> : null}
        {problem ? <Alert tone="error">{problem}</Alert> : null}
        {error ? <Alert tone="error">{String((error as Error).message)}</Alert> : null}
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onClose}>{t("ui.cancel")}</button>
          <button className="primary-button" disabled={create.isPending || update.isPending}>{t("ui.save")}</button>
        </div>
      </form>
    </Modal>
  );
}
