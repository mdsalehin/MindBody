import { Download, FileSpreadsheet, Pencil, QrCode, Search, Ticket, UserPlus, UsersRound } from "lucide-react";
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
import { roadMatches } from "./roadRules";
import type { RoadFilter } from "./roadRules";
import { useViewMode } from "../../lib/view/ViewModeProvider";
import { columnsFor } from "../../lib/view/viewMode";
import { downloadCsv } from "../../shared/download";
import { toCsv } from "../reports/reportRules";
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
  // Detailed view (FR-EASY-11): branch and Road to 5 filters, more columns, download the list.
  const { mode, detailed } = useViewMode();
  const [branchFilter, setBranchFilter] = useState("");
  const [roadFilter, setRoadFilter] = useState<RoadFilter>("all");
  const branchList = (useRecords("location").data ?? []).filter((b) => !b.isArchived);
  const studioName = useMyStudio()?.studioName ?? "";
  const all = members.data ?? [];
  const rows = useMemo(
    () => all.filter((m) => m.status !== "archived" && matchesSearch(m, query)
      && (!detailed || ((!branchFilter || m.homeLocationId === branchFilter) && roadMatches(roads.get(m.itemId), roadFilter))))
      .sort((a, b) => (a.memberNo ?? "").localeCompare(b.memberNo ?? "")),
    [all, query, detailed, branchFilter, roadFilter, roads]
  );
  const phoneOf = (m: Row) => (canEdit && m.phone ? displayPhone(m.phone) : maskMemberPhone(m));
  // A bulk action of the Detailed view: the list as shown, as a spreadsheet. Full phone numbers
  // only for owner and front desk, as on screen.
  function downloadList() {
    const header = [t("members.col.no"), t("members.col.name"), t("members.col.phone"), t("staff.col.email"), t("members.col.branch"), t("members.col.joined"), t("road.col")];
    const roadText = (m: Row) => { const r = roads.get(m.itemId); return !r || r.state === "settled" || r.state === "missed" ? "" : r.state === "done" ? t("road.done") : t("road.progress", { count: r.count }); };
    const body = rows.map((m) => [m.memberNo, m.fullName, phoneOf(m), canEdit ? m.email : "", branches.get(m.homeLocationId)?.name ?? "", (m.joinedOn ?? "").slice(0, 10), roadText(m)]);
    downloadCsv(`pulse-studio-members-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(header, body));
  }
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
        {detailed ? (
          <>
            {branchList.length > 1 ? (
              <select className="members-filter" aria-label={t("members.filter.branch")} value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)}>
                <option value="">{t("members.filter.allBranches")}</option>
                {branchList.map((b) => <option key={b.itemId} value={b.itemId}>{b.name}</option>)}
              </select>
            ) : null}
            <select className="members-filter" aria-label={t("members.filter.road")} value={roadFilter} onChange={(e) => setRoadFilter(e.target.value as RoadFilter)}>
              <option value="all">{t("members.filter.roadAll")}</option>
              <option value="atRisk">{t("members.filter.roadAtRisk")}</option>
              <option value="onRoad">{t("members.filter.roadOn")}</option>
              <option value="done">{t("members.filter.roadDone")}</option>
            </select>
          </>
        ) : null}
        <span className="muted-text">{t("members.count", { shown: rows.length, total: all.length })}</span>
        {detailed && rows.length ? (
          <button type="button" className="icon-button members-download" onClick={() => downloadList()}><Download size={16} aria-hidden="true" /> {t("members.download", { count: rows.length })}</button>
        ) : null}
      </div>
      {members.error ? <Alert tone="error">{String((members.error as Error).message)}</Alert> : null}
      {rows.length === 0 && !members.isLoading ? (
        <EmptyState icon={<UsersRound size={28} />} title={query ? t("members.noMatch.title") : t("members.empty.title")} description={query ? t("members.noMatch.text") : t("members.empty.text")} />
      ) : (
        <DataTable
          rows={rows}
          columns={columnsFor([
            { key: "no", header: t("members.col.no"), detailed: true, render: (m: Row) => <span className="tabular">{m.memberNo}</span> },
            { key: "name", header: t("members.col.name"), render: (m: Row) => <span className="member-name"><Photo fileId={m.photoFileId} name={m.fullName} /> <strong>{m.fullName}</strong></span> },
            { key: "phone", header: t("members.col.phone"), render: (m: Row) => <span className="tabular">{phoneOf(m)}</span> },
            { key: "branch", header: t("members.col.branch"), detailed: true, render: (m: Row) => branches.get(m.homeLocationId)?.name ?? "—" },
            { key: "joined", header: t("members.col.joined"), detailed: true, render: (m: Row) => joined(m.joinedOn) },
            { key: "road", header: t("road.col"), render: (m: Row) => { const road = roads.get(m.itemId); return road ? <RoadPill road={road} /> : null; } },
            ...(canEdit ? [{ key: "edit", header: "", render: (m: Row) => (
              <span className="row-actions">
                <button className="icon-button" onClick={() => setPassesOf(m)}><Ticket size={16} aria-hidden="true" /> {t("memberPasses.button")}</button>
                <button className="icon-button qr-button" aria-label={t("qr.cardTitle", { name: m.fullName })} title={t("qr.cardTitle", { name: m.fullName })} onClick={() => setQrOf(m)}><QrCode size={16} /></button>
                <button className="icon-button" aria-label={t("ui.edit", { name: m.fullName })} onClick={() => setEditing(m)}><Pencil size={16} /></button>
              </span>
            ) }] : [])
          ], mode)}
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
  // Simple view: 5 boxes (photo, name, phone, email, branch). Gender and notes are in Detailed;
  // notes already written stay visible so nothing is hidden from the desk.
  const { detailed } = useViewMode();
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
        {detailed ? <SelectField label={t("members.field.gender")} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}
          options={GENDERS.map((g) => ({ value: g, label: t(g ? `members.gender.${g}` as const : "members.gender.none") }))} /> : null}
        <SelectField label={t("members.col.branch")} value={form.homeLocationId} onChange={(e) => setForm({ ...form, homeLocationId: e.target.value })}
          options={branches.map((b) => ({ value: b.itemId, label: b.name }))} />
        {detailed || initial?.notes ? <FormField label={t("members.field.notes")} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /> : null}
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
