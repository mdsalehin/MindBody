import { Building2, DoorOpen, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Alert } from "../../shared/ui/Alert";
import { PhotoPicker } from "../../shared/ui/PhotoPicker";
import { publicImageUrl } from "../../lib/blocks/files";
import { StudioLink } from "./StudioLink";
import { HolidaysPanel } from "./HolidaysPanel";
import { byId, useRecordMutations, useRecords, useStudioId } from "./model";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { Studio } from "./model";
import { CAPACITY_MAX, CAPACITY_MIN, GRACE_MAX, GRACE_MIN, isCapacityValid, isGraceValid } from "../setup/setupProgress";
import { useRemove } from "./removal";

const EMPTY_STUDIO: Studio = {
  name: "", currencyCode: "BDT", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  primaryColor: "#0d7a62", logoUrl: "", freeCancelHours: 12,
  businessType: "gym", phone: "", address: "", graceDays: 3, opensAt: "", closesAt: "", logoFileId: ""
};

export function StudioSetupPage() {
  const { t } = useT();
  return (
    <section>
      <PageHeader title={t("nav.setup")} subtitle={t("setup.subtitle")} help={t("help.setup")} />
      <StudioProfile />
      <div className="two-col">
        <Locations />
        <Rooms />
      </div>
      <HolidaysPanel />
    </section>
  );
}

function StudioProfile() {
  const { t } = useT();
  const studios = useRecords("studio");
  const { create, update } = useRecordMutations("studio");
  const existing = studios.data?.[0];
  const [form, setForm] = useState<Studio>(EMPTY_STUDIO);
  const [saved, setSaved] = useState(false);
  const [rangeError, setRangeError] = useState<string | undefined>();
  const studioId = useStudioId();

  useEffect(() => {
    // Blocks sends null for a field never saved (the sample studio has no colour or logo);
    // fall back to the empty value so every input stays controlled.
    if (existing) {
      const keys = Object.keys(EMPTY_STUDIO) as (keyof Studio)[];
      setForm(Object.fromEntries(keys.map((key) => [key, existing[key] ?? EMPTY_STUDIO[key]])) as Studio);
    }
  }, [existing]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    setRangeError(undefined);
    if (!isGraceValid(form.graceDays)) { setRangeError(t("setup.error.grace", { min: GRACE_MIN, max: GRACE_MAX })); return; }
    const input: Studio = { ...form, freeCancelHours: Number(form.freeCancelHours), graceDays: Number(form.graceDays) };
    if (existing) await update.mutateAsync({ itemId: existing.itemId, input });
    else await create.mutateAsync(input);
    setSaved(true);
  }

  const error = create.error ?? update.error ?? studios.error;
  return (
    <form className="panel" onSubmit={save}>
      <div className="panel-title"><Building2 size={16} /> {t("setup.profile.title")}</div>
      {studioId ? <StudioLink studioId={studioId} /> : null}
      <div className="form-grid">
        <FormField label={t("setup.field.studioName")} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Flow Yoga" />
        <FormField label={t("setup.field.currency")} required maxLength={3} value={form.currencyCode} onChange={(e) => setForm({ ...form, currencyCode: e.target.value.toUpperCase() })} />
        <FormField label={t("setup.field.timeZone")} required value={form.timeZone} onChange={(e) => setForm({ ...form, timeZone: e.target.value })} placeholder="Asia/Dhaka" />
        <SelectField
          label={t("setup.field.businessType")} value={form.businessType}
          onChange={(e) => setForm({ ...form, businessType: e.target.value })}
          options={[{ value: "gym", label: t("admin.type.gym") }, { value: "studio", label: t("admin.type.studio") }]}
        />
        <FormField label={t("setup.field.graceDays")} type="number" value={form.graceDays} onChange={(e) => setForm({ ...form, graceDays: Number(e.target.value) })} />
        <FormField label={t("wizard.field.phone")} type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <FormField label={t("setup.field.address")} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <FormField label={t("wizard.field.opensAt")} type="time" value={form.opensAt} onChange={(e) => setForm({ ...form, opensAt: e.target.value })} />
        <FormField label={t("wizard.field.closesAt")} type="time" value={form.closesAt} onChange={(e) => setForm({ ...form, closesAt: e.target.value })} />
        <FormField label={t("setup.field.freeCancel")} type="number" min={0} max={72} value={form.freeCancelHours} onChange={(e) => setForm({ ...form, freeCancelHours: Number(e.target.value) })} />
        <label className="form-field">
          <span>{t("setup.field.brandColour")}</span>
          <input type="color" value={form.primaryColor} onChange={(e) => setForm({ ...form, primaryColor: e.target.value })} />
        </label>
        <PhotoPicker label={t("setup.logo")} fileId={form.logoFileId} name={form.name} tags={`studio-logo,${studioId ?? ""}`} access="Public"
          onChange={async (logoFileId) => { const logoUrl = await publicImageUrl(logoFileId); setForm((f) => ({ ...f, logoFileId, logoUrl })); }} />
        <div className="form-actions">
          {saved ? <span className="pill pill-good">{t("ui.saved")}</span> : null}
          <button className="primary-button" disabled={create.isPending || update.isPending}>{existing ? t("setup.saveChanges") : t("setup.createStudio")}</button>
        </div>
      </div>
      {rangeError ? <Alert tone="error">{rangeError}</Alert> : null}
      {error ? <Alert tone="error">{String((error as Error).message ?? error)}</Alert> : null}
    </form>
  );
}

function Locations() {
  const { t } = useT();
  const locations = useRecords("location");
  const { create, update } = useRecordMutations("location");
  const remove = useRemove();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const active = (locations.data ?? []).filter((l) => !l.isArchived);

  async function add(event: FormEvent) {
    event.preventDefault();
    await create.mutateAsync({ name, address, isArchived: false });
    setName(""); setAddress("");
  }

  return (
    <div className="panel">
      <div className="panel-title"><Building2 size={16} /> {t("setup.branches.title")}</div>
      {active.length === 0 ? <p className="muted">{t("setup.branches.empty")}</p> : (
        <ul className="plain-list">
          {active.map((l) => (
            <li key={l.itemId}>
              <div><strong>{l.name}</strong><small>{l.address}</small></div>
              <button className="icon-button" aria-label={t("ui.archive", { name: l.name })} title={t("ui.archive", { name: l.name })} onClick={() => void remove("location", l.itemId, l.name)}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <form className="inline-form" onSubmit={add}>
        <FormField label={t("setup.field.branchName")} required value={name} onChange={(e) => setName(e.target.value)} placeholder="Dhanmondi" />
        <FormField label={t("setup.field.address")} value={address} onChange={(e) => setAddress(e.target.value)} />
        <button className="primary-button" disabled={create.isPending}><Plus size={16} /> {t("ui.add")}</button>
      </form>
    </div>
  );
}

function Rooms() {
  const { t } = useT();
  const locations = useRecords("location");
  const rooms = useRecords("room");
  const { create, update } = useRecordMutations("room");
  const remove = useRemove();
  const [locationId, setLocationId] = useState("");
  const [name, setName] = useState("");
  const [capacity, setCapacity] = useState(15);
  const [capacityError, setCapacityError] = useState<string | undefined>();
  const locationMap = byId(locations.data);
  const activeLocations = (locations.data ?? []).filter((l) => !l.isArchived);
  const active = (rooms.data ?? []).filter((r) => !r.isArchived);

  async function add(event: FormEvent) {
    event.preventDefault();
    setCapacityError(undefined);
    if (!isCapacityValid(capacity)) { setCapacityError(t("setup.error.capacity", { min: CAPACITY_MIN, max: CAPACITY_MAX })); return; }
    await create.mutateAsync({ locationId, name, capacity: Number(capacity), isArchived: false });
    setName("");
  }

  return (
    <div className="panel">
      <div className="panel-title"><DoorOpen size={16} /> {t("setup.rooms.title")}</div>
      {active.length === 0 ? <p className="muted">{t("setup.rooms.empty")}</p> : (
        <ul className="plain-list">
          {active.map((r) => (
            <li key={r.itemId}>
              <div><strong>{r.name}</strong><small>{locationMap.get(r.locationId)?.name ?? t("setup.rooms.unknownBranch")} · {t("setup.rooms.upTo", { count: r.capacity })}</small></div>
              <button className="icon-button" aria-label={t("ui.archive", { name: r.name })} title={t("ui.archive", { name: r.name })} onClick={() => void remove("room", r.itemId, r.name)}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <form className="inline-form" onSubmit={add}>
        <SelectField label={t("setup.field.branch")} required value={locationId} onChange={(e) => setLocationId(e.target.value)} placeholder={t("ui.choose")} options={activeLocations.map((l) => ({ value: l.itemId, label: l.name }))} />
        <FormField label={t("setup.field.roomName")} required value={name} onChange={(e) => setName(e.target.value)} placeholder={t("setup.field.roomPlaceholder")} />
        <FormField label={t("setup.field.maxPeople")} type="number" required value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
        <button className="primary-button" disabled={create.isPending || !locationId}><Plus size={16} /> {t("ui.add")}</button>
      </form>
      {capacityError ? <Alert tone="error">{capacityError}</Alert> : null}
    </div>
  );
}
