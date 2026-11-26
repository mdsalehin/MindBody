import { Mail, Pencil, Power, Users } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { useRecordMutations, useRecords, useStudioId } from "./model";
import type { StaffMember, StaffRole } from "./model";
import type { WithId } from "../../lib/blocks/records";
import { callFunction, FunctionError, STAFF_ACCESS_FUNCTION_ID } from "../../lib/blocks/functions";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";

const ROLE_LABEL: Record<StaffRole, TranslationKey> = { owner: "staff.role.owner", frontdesk: "staff.role.frontdesk", instructor: "staff.role.instructor" };
const ROLE_HINT: Record<StaffRole, TranslationKey> = { owner: "staff.hint.owner", frontdesk: "staff.hint.frontdesk", instructor: "staff.hint.instructor" };
const INVITE_ROLES: StaffRole[] = ["frontdesk", "instructor"];

// Error codes the staff-access function answers with (web/functions/staff-access).
const ERROR_TEXT: Record<string, TranslationKey> = {
  bad_name: "staff.error.badName",
  bad_email: "staff.error.badEmail",
  already_staff: "staff.error.alreadyStaff",
  email_taken: "staff.error.emailTaken",
  network: "staff.error.network",
  pending: "ui.error.pending"
};

function errorText(t: (key: TranslationKey) => string, caught: unknown): string {
  const code = caught instanceof FunctionError ? caught.code : "unknown";
  return t(ERROR_TEXT[code] ?? "staff.error.unknown");
}

type Row = StaffMember & WithId;

export function StaffPage() {
  const { t } = useT();
  const staff = useRecords("staff");
  const me = useMyStudio();
  const [editing, setEditing] = useState<Row | null>(null);
  const [inviting, setInviting] = useState(false);
  const [switching, setSwitching] = useState<Row | null>(null);
  const [notice, setNotice] = useState<string | undefined>();
  const rows = (staff.data ?? []).filter((s) => !s.isArchived);
  const invitesReady = Boolean(STAFF_ACCESS_FUNCTION_ID);

  return (
    <section>
      <PageHeader
        help={t("help.staff")}
        title={t("nav.staff")}
        subtitle={t("staff.subtitle")}
        actions={
          <button className="primary-button" disabled={!invitesReady} onClick={() => { setNotice(undefined); setInviting(true); }}>
            <Mail size={16} aria-hidden="true" /> {t("staff.invite")}
          </button>
        }
      />
      {!invitesReady ? <Alert tone="info">{t("staff.invitesNotReady")}</Alert> : null}
      {notice ? <Alert tone="info">{notice}</Alert> : null}
      {staff.error ? <Alert tone="error">{String((staff.error as Error).message)}</Alert> : null}
      {rows.length === 0 && !staff.isLoading ? (
        <EmptyState icon={<Users size={28} />} title={t("staff.empty.title")} description={t("staff.empty.text")} />
      ) : (
        <DataTable
          rows={rows}
          columns={[
            { key: "name", header: t("staff.col.name"), render: (s) => <strong>{s.fullName}</strong> },
            { key: "role", header: t("staff.col.role"), render: (s) => (ROLE_LABEL[s.role] ? t(ROLE_LABEL[s.role]) : s.role) },
            { key: "status", header: t("staff.col.status"), render: (s) => <span className={`pill ${s.status === "disabled" ? "pill-neutral" : "pill-good"}`}>{s.status === "disabled" ? t("staff.status.disabled") : t("staff.status.active")}</span> },
            { key: "teach", detailed: true, header: t("staff.col.teaches"), render: (s) => (s.canTeach ? t("ui.yes") : t("ui.no")) },
            { key: "email", detailed: true, header: t("staff.col.email"), render: (s) => s.email },
            { key: "phone", header: t("staff.col.phone"), render: (s) => s.phone },
            {
              key: "actions", header: "", render: (s) => (
                <div className="row-actions">
                  <button className="icon-button" aria-label={t("ui.edit", { name: s.fullName })} onClick={() => setEditing(s)}><Pencil size={16} /></button>
                  {INVITE_ROLES.includes(s.role) && s.userId && s.itemId !== me?.staffId && invitesReady ? (
                    <button
                      className="icon-button"
                      aria-label={t(s.status === "disabled" ? "staff.enableNamed" : "staff.disableNamed", { name: s.fullName })}
                      title={t(s.status === "disabled" ? "staff.enable" : "staff.disable")}
                      onClick={() => setSwitching(s)}
                    >
                      <Power size={16} />
                    </button>
                  ) : null}
                </div>
              )
            }
          ]}
        />
      )}
      {editing ? <EditDialog row={editing} onClose={() => setEditing(null)} /> : null}
      {inviting ? <InviteDialog onClose={() => setInviting(false)} onDone={(email) => { setInviting(false); setNotice(t("staff.invited", { email })); }} /> : null}
      {switching ? <SwitchDialog row={switching} onClose={() => setSwitching(null)} /> : null}
    </section>
  );
}

function InviteDialog({ onClose, onDone }: { onClose: () => void; onDone: (email: string) => void }) {
  const { t } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", role: "frontdesk" as StaffRole, canTeach: false });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function send(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(undefined);
    try {
      await callFunction(STAFF_ACCESS_FUNCTION_ID, "invite", form);
      await queryClient.invalidateQueries({ queryKey: ["records", studioId, "staff"] });
      onDone(form.email.trim());
    } catch (caught) {
      setError(errorText(t, caught));
      setPending(false);
    }
  }

  return (
    <Modal title={t("staff.invite")} onClose={onClose}>
      <form className="form-grid" onSubmit={send}>
        <p className="role-hint full">{t("staff.inviteAbout")}</p>
        <FormField label={t("staff.field.fullName")} required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <FormField label={t("staff.col.email")} type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <SelectField
          label={t("staff.col.role")} value={form.role}
          onChange={(e) => {
            const role = e.target.value as StaffRole;
            setForm({ ...form, role, canTeach: role === "instructor" ? true : form.canTeach });
          }}
          options={INVITE_ROLES.map((value) => ({ value, label: t(ROLE_LABEL[value]) }))}
        />
        <FormField label={t("staff.col.phone")} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <p className="role-hint full">{t(ROLE_HINT[form.role])}</p>
        <label className="check-field">
          <input type="checkbox" checked={form.canTeach} disabled={form.role === "instructor"} onChange={(e) => setForm({ ...form, canTeach: e.target.checked })} />
          <span>{t("staff.canTeach")}</span>
        </label>
        {error ? <Alert tone="error">{error}</Alert> : null}
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onClose}>{t("ui.cancel")}</button>
          <button className="primary-button" disabled={pending}>{pending ? t("staff.sending") : t("staff.sendInvite")}</button>
        </div>
      </form>
    </Modal>
  );
}

function SwitchDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  const { t } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const turningOn = row.status === "disabled";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | undefined>();

  async function confirm() {
    setPending(true);
    setError(undefined);
    try {
      await callFunction(STAFF_ACCESS_FUNCTION_ID, "status", { staffId: row.itemId, active: turningOn });
      await queryClient.invalidateQueries({ queryKey: ["records", studioId, "staff"] });
      onClose();
    } catch (caught) {
      setError(errorText(t, caught));
      setPending(false);
    }
  }

  return (
    <Modal title={t(turningOn ? "staff.enableTitle" : "staff.disableTitle", { name: row.fullName })} onClose={onClose}>
      <div className="form-grid">
        <p className="full">{t(turningOn ? "staff.enableText" : "staff.disableText")}</p>
        {error ? <Alert tone="error">{error}</Alert> : null}
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onClose}>{t("ui.cancel")}</button>
          <button className="primary-button" disabled={pending} onClick={() => void confirm()}>{t(turningOn ? "staff.enable" : "staff.disable")}</button>
        </div>
      </div>
    </Modal>
  );
}

// Name, phone and "can teach" only: the role and email belong to the person's login.
function EditDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  const { t } = useT();
  const { update } = useRecordMutations("staff");
  const [form, setForm] = useState({ fullName: row.fullName, phone: row.phone ?? "", canTeach: row.canTeach });

  async function save(event: FormEvent) {
    event.preventDefault();
    await update.mutateAsync({ itemId: row.itemId, input: { fullName: form.fullName.trim(), phone: form.phone.trim(), canTeach: row.role === "instructor" ? true : form.canTeach } });
    onClose();
  }

  return (
    <Modal title={t("staff.edit")} onClose={onClose}>
      <form className="form-grid" onSubmit={save}>
        <FormField label={t("staff.field.fullName")} required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <FormField label={t("staff.col.phone")} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <p className="role-hint full">{t(ROLE_LABEL[row.role] ?? "staff.role.instructor")} · {row.email}</p>
        <label className="check-field">
          <input type="checkbox" checked={form.canTeach} disabled={row.role === "instructor"} onChange={(e) => setForm({ ...form, canTeach: e.target.checked })} />
          <span>{t("staff.canTeach")}</span>
        </label>
        {update.error ? <Alert tone="error">{String((update.error as Error).message)}</Alert> : null}
        <div className="form-actions">
          <button type="button" className="icon-button" onClick={onClose}>{t("ui.cancel")}</button>
          <button className="primary-button" disabled={update.isPending}>{t("ui.save")}</button>
        </div>
      </form>
    </Modal>
  );
}
