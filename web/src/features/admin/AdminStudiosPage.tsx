import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Landmark, Plus } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { recordStore } from "../../lib/blocks/records";
import { callFunction, FunctionError, STUDIO_ADMIN_FUNCTION_ID } from "../../lib/blocks/functions";
import { TEST_STUDIO } from "../../lib/studio/myStudio";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";

type StudioRow = { name: string; businessType: string; graceDays: number; isActive: boolean; studioId: string };
type OwnerRow = { fullName: string; email: string; role: string; status: string; studioId: string };

// The platform admin reads every studio: the Data rules let platform-admin read Studio and StaffMember.
const studios = recordStore<StudioRow>("Studio", "Studios", ["name", "businessType", "graceDays", "isActive"]);
const owners = recordStore<OwnerRow>("StaffMember", "StaffMembers", ["fullName", "email", "role", "status"]);

const TYPE_LABEL: Record<string, TranslationKey> = { gym: "admin.type.gym", studio: "admin.type.studio" };
const ERROR_TEXT: Record<string, TranslationKey> = {
  bad_studio_name: "admin.error.badStudioName",
  bad_name: "staff.error.badName",
  bad_email: "staff.error.badEmail",
  studio_name_taken: "admin.error.nameTaken",
  email_taken: "staff.error.emailTaken",
  network: "staff.error.network",
  pending: "ui.error.pending"
};

async function loadStudios() {
  const [studioRows, ownerRows] = await Promise.all([studios.listWhere({}), owners.listWhere({ role: "owner" })]);
  const ownerOf = new Map<string, OwnerRow[]>();
  for (const row of ownerRows) ownerOf.set(row.studioId, [...(ownerOf.get(row.studioId) ?? []), row]);
  return studioRows
    .filter((row) => row.studioId && row.studioId !== TEST_STUDIO)
    .map((row) => ({ ...row, owners: ownerOf.get(row.studioId) ?? [] }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function AdminStudiosPage() {
  const { t } = useT();
  const list = useQuery({ queryKey: ["admin", "studios"], queryFn: loadStudios });
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | undefined>();
  const ready = Boolean(STUDIO_ADMIN_FUNCTION_ID);
  const rows = list.data ?? [];

  return (
    <section>
      <PageHeader
        title={t("nav.studios")}
        subtitle={t("admin.subtitle")}
        help={t("help.adminStudios")}
        actions={<button className="primary-button" disabled={!ready} onClick={() => { setNotice(undefined); setCreating(true); }}><Plus size={16} aria-hidden="true" /> {t("admin.new")}</button>}
      />
      {notice ? <Alert tone="info">{notice}</Alert> : null}
      {list.error ? <Alert tone="error">{String((list.error as Error).message)}</Alert> : null}
      {rows.length === 0 && !list.isLoading ? (
        <EmptyState icon={<Landmark size={28} />} title={t("admin.empty.title")} description={t("admin.empty.text")} />
      ) : (
        <DataTable
          rows={rows.map((row) => ({ ...row, itemId: row.itemId }))}
          columns={[
            { key: "name", header: t("admin.col.studio"), render: (s) => <strong>{s.name}</strong> },
            { key: "type", header: t("admin.col.type"), render: (s) => { const key = TYPE_LABEL[s.businessType]; return key ? t(key) : s.businessType || "—"; } },
            { key: "owner", header: t("admin.col.owner"), render: (s) => s.owners.length ? s.owners.map((o) => <div key={o.email}>{o.fullName} <span className="muted-text">· {o.email}</span></div>) : "—" },
            { key: "grace", header: t("admin.col.grace"), render: (s) => (s.graceDays ?? "—") },
            { key: "status", header: t("staff.col.status"), render: (s) => <span className={`pill ${s.isActive === false ? "pill-neutral" : "pill-good"}`}>{s.isActive === false ? t("staff.status.disabled") : t("staff.status.active")}</span> }
          ]}
        />
      )}
      {creating ? <NewStudioDialog onClose={() => setCreating(false)} onDone={(email, name) => { setCreating(false); setNotice(t("admin.created", { name, email })); }} /> : null}
    </section>
  );
}

function NewStudioDialog({ onClose, onDone }: { onClose: () => void; onDone: (email: string, name: string) => void }) {
  const { t } = useT();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ studioName: "", businessType: "gym", ownerName: "", ownerEmail: "" });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function send(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(undefined);
    try {
      await callFunction(STUDIO_ADMIN_FUNCTION_ID, "create", form);
      await queryClient.invalidateQueries({ queryKey: ["admin", "studios"] });
      onDone(form.ownerEmail.trim(), form.studioName.trim());
    } catch (caught) {
      const code = caught instanceof FunctionError ? caught.code : "unknown";
      setError(t(ERROR_TEXT[code] ?? "staff.error.unknown"));
      setPending(false);
    }
  }

  return (
    <Modal title={t("admin.new")} onClose={onClose}>
      <form className="form-grid" onSubmit={send}>
        <p className="role-hint full">{t("admin.newAbout")}</p>
        <FormField label={t("admin.field.studioName")} required value={form.studioName} onChange={(e) => setForm({ ...form, studioName: e.target.value })} />
        <SelectField
          label={t("admin.col.type")} value={form.businessType}
          onChange={(e) => setForm({ ...form, businessType: e.target.value })}
          options={[{ value: "gym", label: t("admin.type.gym") }, { value: "studio", label: t("admin.type.studio") }]}
        />
        <FormField label={t("admin.field.ownerName")} required value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
        <FormField label={t("admin.field.ownerEmail")} type="email" required value={form.ownerEmail} onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })} />
        {error ? <Alert tone="error">{error}</Alert> : null}
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onClose}>{t("ui.cancel")}</button>
          <button className="primary-button" disabled={pending}>{pending ? t("admin.creating") : t("admin.create")}</button>
        </div>
      </form>
    </Modal>
  );
}
