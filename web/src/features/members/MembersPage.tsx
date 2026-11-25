import { FileSpreadsheet, Pencil, QrCode, Search, Ticket, UserPlus, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { Photo } from "../../shared/ui/Photo";
import { PhotoPicker } from "../../shared/ui/PhotoPicker";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { ImportMembersDialog } from "./ImportMembersDialog";
import { MemberPassesDialog } from "./MemberPassesDialog";
import { useRemove } from "../studio/removal";
import { MemberQrCard } from "./MemberQrCard";
import { MemberAppLogin } from "./MemberAppLogin";
import { RoadPill } from "./RoadPill";
import { useRoads } from "./useRoads";
import { byId, useRecordMutations, useRecords } from "../studio/model";
import type { Member } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { displayPhone, maskMemberPhone, findByPhone, maskPhone, matchesSearch, nextMemberNo, normalizePhone } from "./memberRules";

type Row = Member & WithId;

// Members of the signed-in person's studio. Owner and front desk add and edit; an instructor
// only looks, and sees the last 3 phone digits (FR-SAFE-06).
export function MembersPage() {
  const { t, language } = useT();
  const { roles } = useAppRoles();
  const canEdit = hasAnyRole(roles, ["owner", "frontdesk"]);
  const members = useRecords("member");
  const branches = byId(useRecords("location").data);
  const [query, setQuery] = useState("");
  // "N" (FR-PRO-01) arrives as /members?new=1 and opens the add form.
  const [editing, setEditing] = useState<Row | "new" | null>(() => (new URLSearchParams(window.location.search).get("new") === "1" ? "new" : null));
  const [importing, setImporting] = useState(false);
  const [passesOf, setPassesOf] = useState<Row | null>(null);
  const [qrOf, setQrOf] = useState<Row | null>(null);
  const roads = useRoads();
  const studioName = useMyStudio()?.studioName ?? "";
  const all = members.data ?? [];
  const rows = useMemo(
    () => all.filter((m) => m.status !== "archived" && matchesSearch(m, query)).sort((a, b) => (a.memberNo ?? "").localeCompare(b.memberNo ?? "")),
    [all, query]
  );
  const phoneOf = (m: Row) => (canEdit && m.phone ? displayPhone(m.phone) : maskMemberPhone(m));
  const joined = (iso: string) => (iso ? new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" }) : "—");

  return (
    <section>
      <PageHeader
        title={t("nav.members")}
        subtitle={t("members.subtitle")}
        help={t("help.members")}
        actions={canEdit ? (
          <>
            <button className="icon-button" onClick={() => setImporting(true)}><FileSpreadsheet size={16} aria-hidden="true" /> {t("import.open")}</button>
            <button className="primary-button" onClick={() => setEditing("new")}><UserPlus size={16} aria-hidden="true" /> {t("members.add")}</button>
          </>
        ) : undefined}
      />
      <div className="members-bar">
        <label className="search-box">
          <Search size={16} aria-hidden="true" />
          <input type="search" value={query} placeholder={t("members.searchPlaceholder")} aria-label={t("members.search")} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <span className="muted-text">{t("members.count", { shown: rows.length, total: all.length })}</span>
      </div>
      {members.error ? <Alert tone="error">{String((members.error as Error).message)}</Alert> : null}
      {rows.length === 0 && !members.isLoading ? (
        <EmptyState icon={<UsersRound size={28} />} title={query ? t("members.noMatch.title") : t("members.empty.title")} description={query ? t("members.noMatch.text") : t("members.empty.text")} />
      ) : (
        <DataTable
          rows={rows}
          columns={[
            { key: "no", header: t("members.col.no"), render: (m) => <span className="tabular">{m.memberNo}</span> },
            { key: "name", header: t("members.col.name"), render: (m) => <span className="member-name"><Photo fileId={m.photoFileId} name={m.fullName} /> <strong>{m.fullName}</strong></span> },
            { key: "phone", header: t("members.col.phone"), render: (m) => <span className="tabular">{phoneOf(m)}</span> },
            { key: "branch", header: t("members.col.branch"), render: (m) => branches.get(m.homeLocationId)?.name ?? "—" },
            { key: "joined", header: t("members.col.joined"), render: (m) => joined(m.joinedOn) },
            { key: "road", header: t("road.col"), render: (m) => { const road = roads.get(m.itemId); return road ? <RoadPill road={road} /> : null; } },
            ...(canEdit ? [{ key: "edit", header: "", render: (m: Row) => (
              <span className="row-actions">
                <button className="icon-button" onClick={() => setPassesOf(m)}><Ticket size={16} aria-hidden="true" /> {t("memberPasses.button")}</button>
                <button className="icon-button qr-button" aria-label={t("qr.cardTitle", { name: m.fullName })} title={t("qr.cardTitle", { name: m.fullName })} onClick={() => setQrOf(m)}><QrCode size={16} /></button>
                <button className="icon-button" aria-label={t("ui.edit", { name: m.fullName })} onClick={() => setEditing(m)}><Pencil size={16} /></button>
              </span>
            ) }] : [])
          ]}
        />
      )}
      {qrOf ? <MemberQrCard member={qrOf} studioName={studioName} onClose={() => setQrOf(null)} /> : null}
      {passesOf ? <MemberPassesDialog member={passesOf} onClose={() => setPassesOf(null)} /> : null}
      {importing ? <ImportMembersDialog onClose={() => setImporting(false)} /> : null}
      {editing ? <MemberDialog key={editing === "new" ? "new" : editing.itemId} initial={editing === "new" ? undefined : editing} members={all} onOpen={(m) => setEditing(m)} onClose={() => setEditing(null)} /> : null}
    </section>
  );
}

const GENDERS = ["", "female", "male", "other"] as const;

function MemberDialog({ initial, members, onOpen, onClose }: { initial?: Row; members: Row[]; onOpen: (m: Row) => void; onClose: () => void }) {
  const { t } = useT();
  const { create, update } = useRecordMutations("member");
  const remove = useRemove();
  const branches = (useRecords("location").data ?? []).filter((b) => !b.isArchived);
  const [form, setForm] = useState({
    fullName: initial?.fullName ?? "", phone: initial ? displayPhone(initial.phone ?? "") : "", email: initial?.email ?? "",
    gender: initial?.gender ?? "", homeLocationId: initial?.homeLocationId ?? branches[0]?.itemId ?? "", notes: initial?.notes ?? "",
    photoFileId: initial?.photoFileId ?? ""
  });
  const studioId = useMyStudio()?.studioId ?? "";
  const [problem, setProblem] = useState<string | undefined>();
  const [duplicate, setDuplicate] = useState<Row | undefined>();

  async function save(event: FormEvent) {
    event.preventDefault();
    setProblem(undefined);
    setDuplicate(undefined);
    const phone = normalizePhone(form.phone);
    if (form.fullName.trim().length < 2) { setProblem(t("members.error.name")); return; }
    if (!phone) { setProblem(t("members.error.phone")); return; }
    const other = findByPhone(members.filter((m) => m.itemId !== initial?.itemId && m.status !== "archived"), phone);
    if (other) { setDuplicate(other); return; }
    const input = {
      fullName: form.fullName.trim(), phone, phoneLast4: phone.slice(-4), email: form.email.trim(),
      gender: form.gender, homeLocationId: form.homeLocationId, notes: form.notes.trim(), photoFileId: form.photoFileId
    };
    if (initial) await update.mutateAsync({ itemId: initial.itemId, input });
    else await create.mutateAsync({ ...input, memberNo: nextMemberNo(members.map((m) => m.memberNo)), joinedOn: new Date().toISOString(), status: "active" });
    onClose();
  }

  const error = create.error ?? update.error;
  return (
    <Modal title={initial ? t("members.edit", { name: initial.fullName }) : t("members.add")} onClose={onClose}>
      <form className="form-grid" onSubmit={save}>
        <p className="role-hint full">{t("members.formAbout")}</p>
        <PhotoPicker label={t("members.photo")} fileId={form.photoFileId} name={form.fullName} tags={`member-photo,${studioId}`} onChange={(photoFileId) => setForm({ ...form, photoFileId })} />
        <FormField label={t("members.col.name")} required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <FormField label={t("members.col.phone")} type="tel" required placeholder="01712-345678" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <FormField label={t("staff.col.email")} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <SelectField label={t("members.field.gender")} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}
          options={GENDERS.map((g) => ({ value: g, label: t(g ? `members.gender.${g}` as const : "members.gender.none") }))} />
        <SelectField label={t("members.col.branch")} value={form.homeLocationId} onChange={(e) => setForm({ ...form, homeLocationId: e.target.value })}
          options={branches.map((b) => ({ value: b.itemId, label: b.name }))} />
        <FormField label={t("members.field.notes")} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        {problem ? <Alert tone="error">{problem}</Alert> : null}
        {duplicate ? (
          <Alert tone="warn">
            {t("members.duplicate", { name: duplicate.fullName, no: duplicate.memberNo })}{" "}
            <button type="button" className="link-button" onClick={() => onOpen(duplicate)}>{t("members.openExisting", { name: duplicate.fullName })}</button>
          </Alert>
        ) : null}
        {error ? <Alert tone="error">{String((error as Error).message)}</Alert> : null}
        {initial ? <MemberAppLogin member={initial} /> : null}
        <div className="form-actions">
          {initial ? <button type="button" className="icon-button remove-button" onClick={() => { void remove("member", initial.itemId, initial.fullName); onClose(); }}>{t("ui.removeRestorable")}</button> : null}
          <button type="button" className="icon-button" onClick={onClose}>{t("ui.cancel")}</button>
          <button className="primary-button" disabled={create.isPending || update.isPending}>{t("ui.save")}</button>
        </div>
      </form>
    </Modal>
  );
}
