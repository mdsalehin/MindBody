import { Building2, DoorOpen, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { Alert } from "../../shared/ui/Alert";
import { byId, useRecordMutations, useRecords } from "./model";
import type { Studio } from "./model";

const EMPTY_STUDIO: Studio = {
  name: "", currencyCode: "BDT", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  primaryColor: "#0d7a62", logoUrl: "", freeCancelHours: 12
};

export function StudioSetupPage() {
  return (
    <section>
      <PageHeader title="Studio setup" subtitle="Your studio's name and branding, its branches, and the rooms where classes happen." />
      <StudioProfile />
      <div className="two-col">
        <Locations />
        <Rooms />
      </div>
    </section>
  );
}

function StudioProfile() {
  const studios = useRecords("studio");
  const { create, update } = useRecordMutations("studio");
  const existing = studios.data?.[0];
  const [form, setForm] = useState<Studio>(EMPTY_STUDIO);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (existing) setForm({ ...EMPTY_STUDIO, ...existing });
  }, [existing]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    const input: Studio = { ...form, freeCancelHours: Number(form.freeCancelHours) };
    if (existing) await update.mutateAsync({ itemId: existing.itemId, input });
    else await create.mutateAsync(input);
    setSaved(true);
  }

  const error = create.error ?? update.error ?? studios.error;
  return (
    <form className="panel" onSubmit={save}>
      <div className="panel-title"><Building2 size={16} /> Studio profile</div>
      <div className="form-grid">
        <FormField label="Studio name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Flow Yoga" />
        <FormField label="Currency (ISO code)" required maxLength={3} value={form.currencyCode} onChange={(e) => setForm({ ...form, currencyCode: e.target.value.toUpperCase() })} />
        <FormField label="Time zone" required value={form.timeZone} onChange={(e) => setForm({ ...form, timeZone: e.target.value })} placeholder="Asia/Dhaka" />
        <FormField label="Free cancel until (hours before class)" type="number" min={0} max={72} value={form.freeCancelHours} onChange={(e) => setForm({ ...form, freeCancelHours: Number(e.target.value) })} />
        <label className="form-field">
          <span>Brand colour</span>
          <input type="color" value={form.primaryColor} onChange={(e) => setForm({ ...form, primaryColor: e.target.value })} />
        </label>
        <FormField label="Logo URL (optional)" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} />
        <div className="form-actions">
          {saved ? <span className="pill pill-good">Saved</span> : null}
          <button className="primary-button" disabled={create.isPending || update.isPending}>{existing ? "Save changes" : "Create studio"}</button>
        </div>
      </div>
      {error ? <Alert tone="error">{String((error as Error).message ?? error)}</Alert> : null}
    </form>
  );
}

function Locations() {
  const locations = useRecords("location");
  const { create, update } = useRecordMutations("location");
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
      <div className="panel-title"><Building2 size={16} /> Branches</div>
      {active.length === 0 ? <p className="muted">No branch yet. Add your first one.</p> : (
        <ul className="plain-list">
          {active.map((l) => (
            <li key={l.itemId}>
              <div><strong>{l.name}</strong><small>{l.address}</small></div>
              <button className="icon-button" aria-label={`Archive ${l.name}`} onClick={() => update.mutate({ itemId: l.itemId, input: { isArchived: true } })}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <form className="inline-form" onSubmit={add}>
        <FormField label="Branch name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Dhanmondi" />
        <FormField label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
        <button className="primary-button" disabled={create.isPending}><Plus size={16} /> Add</button>
      </form>
    </div>
  );
}

function Rooms() {
  const locations = useRecords("location");
  const rooms = useRecords("room");
  const { create, update } = useRecordMutations("room");
  const [locationId, setLocationId] = useState("");
  const [name, setName] = useState("");
  const [capacity, setCapacity] = useState(15);
  const locationMap = byId(locations.data);
  const activeLocations = (locations.data ?? []).filter((l) => !l.isArchived);
  const active = (rooms.data ?? []).filter((r) => !r.isArchived);

  async function add(event: FormEvent) {
    event.preventDefault();
    await create.mutateAsync({ locationId, name, capacity: Number(capacity), isArchived: false });
    setName("");
  }

  return (
    <div className="panel">
      <div className="panel-title"><DoorOpen size={16} /> Rooms</div>
      {active.length === 0 ? <p className="muted">No room yet. Add a branch first, then its rooms.</p> : (
        <ul className="plain-list">
          {active.map((r) => (
            <li key={r.itemId}>
              <div><strong>{r.name}</strong><small>{locationMap.get(r.locationId)?.name ?? "Unknown branch"} · up to {r.capacity} people</small></div>
              <button className="icon-button" aria-label={`Archive ${r.name}`} onClick={() => update.mutate({ itemId: r.itemId, input: { isArchived: true } })}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <form className="inline-form" onSubmit={add}>
        <SelectField label="Branch" required value={locationId} onChange={(e) => setLocationId(e.target.value)} placeholder="Choose…" options={activeLocations.map((l) => ({ value: l.itemId, label: l.name }))} />
        <FormField label="Room name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Room 1" />
        <FormField label="Max people" type="number" min={1} max={500} required value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
        <button className="primary-button" disabled={create.isPending || !locationId}><Plus size={16} /> Add</button>
      </form>
    </div>
  );
}
