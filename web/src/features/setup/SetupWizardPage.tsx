import { ArrowLeft, ArrowRight, Building2, CheckCircle2, DoorOpen, Dumbbell, Minus, Plus, Ticket, Users } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent, MouseEvent } from "react";
import { Alert } from "../../shared/ui/Alert";
import { HelpButton } from "../../shared/ui/HelpButton";
import { FormField } from "../../shared/ui/FormField";
import { SelectField } from "../../shared/ui/SelectField";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { byId, useRecordMutations, useRecords } from "../studio/model";
import { CAPACITY_MAX, CAPACITY_MIN, clampGrace, defaultPass, doneSteps, GRACE_MAX, GRACE_MIN, isCapacityValid, passProblem, SETUP_STEPS } from "./setupProgress";
import type { SetupStep } from "./setupProgress";

// The owner's first-time setup, one question per step (FR-SET-01..04, grace days from the
// brother's feedback). Every step saves straight away, so leaving halfway keeps the work.

function go(path: string) {
  return (event?: MouseEvent) => {
    event?.preventDefault();
    window.history.pushState({}, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };
}

const STEP_TITLE: Record<SetupStep, TranslationKey> = {
  type: "wizard.type.title", details: "wizard.details.title", branches: "wizard.branches.title", rooms: "wizard.rooms.title", pass: "wizard.pass.title", grace: "wizard.grace.title"
};

export function SetupWizardPage() {
  const { t } = useT();
  const studios = useRecords("studio");
  const locations = useRecords("location");
  const rooms = useRecords("room");
  const passes = useRecords("passType");
  const studio = studios.data?.[0];
  const branchRows = (locations.data ?? []).filter((row) => !row.isArchived);
  const roomRows = (rooms.data ?? []).filter((row) => !row.isArchived);
  const done = doneSteps(studio, branchRows, roomRows, passes.data ?? []);
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const step: SetupStep = SETUP_STEPS[index] ?? "type";

  if (studios.isLoading) return <section className="wizard"><p className="muted-text">{t("ui.loading")}</p></section>;
  if (!studio) return <section className="wizard"><Alert tone="error">{t("wizard.noStudio")}</Alert></section>;

  if (finished) {
    return (
      <section className="wizard">
        <div className="wizard-card wizard-done">
          <CheckCircle2 size={44} aria-hidden="true" />
          <h1>{t("wizard.done.title", { name: studio.name })}</h1>
          <p>{t("wizard.done.text")}</p>
          <div className="wizard-actions">
            <a className="icon-button" href="/" onClick={go("/")}>{t("wizard.done.today")}</a>
            <a className="primary-button" href="/staff" onClick={go("/staff")}><Users size={16} aria-hidden="true" /> {t("wizard.done.staff")}</a>
          </div>
        </div>
      </section>
    );
  }

  const next = () => (index === SETUP_STEPS.length - 1 ? setFinished(true) : setIndex(index + 1));
  const back = () => setIndex(Math.max(0, index - 1));

  return (
    <section className="wizard">
      <header className="wizard-head">
        <span className="chip">{t("wizard.chip")}</span>
        <div className="page-title-row">
          <h1>{t("wizard.title")}</h1>
          <HelpButton text={t("help.wizard")} />
        </div>
        <p className="muted-text">{t("wizard.subtitle")}</p>
      </header>

      <ol className="wizard-steps" aria-label={t("wizard.progress", { step: index + 1, total: SETUP_STEPS.length })}>
        {SETUP_STEPS.map((name, i) => (
          <li key={name} className={i === index ? "on" : done.has(name) ? "ok" : ""} aria-current={i === index ? "step" : undefined}>
            <button type="button" onClick={() => setIndex(i)}>
              <span className="wizard-dot">{done.has(name) && i !== index ? "✓" : i + 1}</span>
              <span>{t(STEP_TITLE[name])}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="wizard-card">
        <p className="wizard-count">{t("wizard.progress", { step: index + 1, total: SETUP_STEPS.length })}</p>
        <h2>{t(STEP_TITLE[step])}</h2>
        {step === "type" ? <TypeStep studio={studio} onNext={next} /> : null}
        {step === "details" ? <DetailsStep studio={studio} onBack={back} onNext={next} /> : null}
        {step === "branches" ? <BranchesStep onBack={back} onNext={next} /> : null}
        {step === "rooms" ? <RoomsStep onBack={back} onNext={next} /> : null}
        {step === "pass" ? <PassStep businessType={studio.businessType} onBack={back} onNext={next} /> : null}
        {step === "grace" ? <GraceStep studio={studio} onBack={back} onNext={next} /> : null}
      </div>
    </section>
  );
}

type StudioRow = NonNullable<ReturnType<typeof useRecords<"studio">>["data"]>[number];

function useSaveStudio(studio: StudioRow) {
  const { update } = useRecordMutations("studio");
  return { save: (input: Parameters<typeof update.mutateAsync>[0]["input"]) => update.mutateAsync({ itemId: studio.itemId, input }), update };
}

// `onSkip`: "Later" moves on without saving this step (FR-EASY-02: any question can be skipped).
function Nav({ onBack, onSkip, nextLabel, disabled, pending }: { onBack?: () => void; onSkip?: () => void; nextLabel?: string; disabled?: boolean; pending?: boolean }) {
  const { t } = useT();
  return (
    <div className="wizard-actions">
      {onBack ? <button type="button" className="icon-button" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> {t("wizard.back")}</button> : <span />}
      <div className="wizard-actions-right">
        {onSkip ? <button type="button" className="link-button wizard-later" onClick={onSkip}>{t("wizard.later")}</button> : null}
        <button className="primary-button" type="submit" disabled={disabled || pending}>
          {pending ? t("wizard.saving") : nextLabel ?? t("wizard.next")} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function TypeStep({ studio, onNext }: { studio: StudioRow; onNext: () => void }) {
  const { t } = useT();
  const { save, update } = useSaveStudio(studio);
  const [type, setType] = useState(studio.businessType === "studio" ? "studio" : studio.businessType === "gym" ? "gym" : "");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (type !== studio.businessType) await save({ businessType: type });
    onNext();
  }

  return (
    <form onSubmit={submit} className="wizard-form">
      <p className="muted-text">{t("wizard.type.text")}</p>
      <div className="wizard-choices" role="radiogroup" aria-label={t("wizard.type.title")}>
        {(["gym", "studio"] as const).map((value) => (
          <label key={value} className={`wizard-choice ${type === value ? "on" : ""}`}>
            <input type="radio" name="businessType" value={value} checked={type === value} onChange={() => setType(value)} />
            {value === "gym" ? <Dumbbell size={26} aria-hidden="true" /> : <Building2 size={26} aria-hidden="true" />}
            <b>{t(value === "gym" ? "admin.type.gym" : "admin.type.studio")}</b>
            <span>{t(value === "gym" ? "wizard.type.gym" : "wizard.type.studio")}</span>
          </label>
        ))}
      </div>
      <p className="muted-text small-text">{t("wizard.type.later")}</p>
      {update.error ? <Alert tone="error">{String((update.error as Error).message)}</Alert> : null}
      <Nav onSkip={onNext} disabled={!type} pending={update.isPending} />
    </form>
  );
}

function DetailsStep({ studio, onBack, onNext }: { studio: StudioRow; onBack: () => void; onNext: () => void }) {
  const { t } = useT();
  const { save, update } = useSaveStudio(studio);
  const [form, setForm] = useState({ name: studio.name ?? "", phone: studio.phone ?? "", address: studio.address ?? "", opensAt: studio.opensAt ?? "", closesAt: studio.closesAt ?? "" });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const input = { name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim(), opensAt: form.opensAt, closesAt: form.closesAt };
    const changed = input.name !== studio.name || input.phone !== (studio.phone ?? "") || input.address !== (studio.address ?? "")
      || input.opensAt !== (studio.opensAt ?? "") || input.closesAt !== (studio.closesAt ?? "");
    if (changed) await save(input);
    onNext();
  }

  return (
    <form onSubmit={submit} className="wizard-form">
      <p className="muted-text">{t("wizard.details.text")}</p>
      <div className="form-grid">
        <FormField label={t("setup.field.studioName")} required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <FormField label={t("wizard.field.phone")} type="tel" value={form.phone} placeholder="+8801…" onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <FormField label={t("setup.field.address")} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <FormField label={t("wizard.field.opensAt")} type="time" value={form.opensAt} onChange={(e) => setForm({ ...form, opensAt: e.target.value })} />
        <FormField label={t("wizard.field.closesAt")} type="time" value={form.closesAt} onChange={(e) => setForm({ ...form, closesAt: e.target.value })} />
      </div>
      {update.error ? <Alert tone="error">{String((update.error as Error).message)}</Alert> : null}
      <Nav onBack={onBack} onSkip={onNext} disabled={form.name.trim().length < 2} pending={update.isPending} />
    </form>
  );
}

function BranchesStep({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const { t } = useT();
  const branches = (useRecords("location").data ?? []).filter((row) => !row.isArchived);
  const { create } = useRecordMutations("location");
  const [form, setForm] = useState({ name: "", address: "" });

  async function add() {
    if (form.name.trim().length < 2) return;
    await create.mutateAsync({ name: form.name.trim(), address: form.address.trim(), isArchived: false });
    setForm({ name: "", address: "" });
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); onNext(); }} className="wizard-form">
      <p className="muted-text">{t("wizard.branches.text")}</p>
      {branches.length ? (
        <ul className="wizard-list">
          {branches.map((row) => <li key={row.itemId}><Building2 size={16} aria-hidden="true" /> <b>{row.name}</b> <span className="muted-text">{row.address}</span></li>)}
        </ul>
      ) : <p className="wizard-empty">{t("wizard.branches.none")}</p>}
      <div className="wizard-add">
        <FormField label={t("setup.field.branchName")} value={form.name} placeholder={t("wizard.branches.example")} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <FormField label={t("setup.field.address")} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <button type="button" className="icon-button" disabled={form.name.trim().length < 2 || create.isPending} onClick={() => void add()}><Plus size={16} aria-hidden="true" /> {t("wizard.branches.add")}</button>
      </div>
      {create.error ? <Alert tone="error">{String((create.error as Error).message)}</Alert> : null}
      <Nav onBack={onBack} onSkip={onNext} disabled={branches.length === 0} />
    </form>
  );
}

function RoomsStep({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const { t } = useT();
  const branches = (useRecords("location").data ?? []).filter((row) => !row.isArchived);
  const branchById = byId(branches);
  const rooms = (useRecords("room").data ?? []).filter((row) => !row.isArchived);
  const { create } = useRecordMutations("room");
  const [form, setForm] = useState({ locationId: "", name: "", capacity: 20 });

  useEffect(() => {
    const first = branches[0];
    if (!form.locationId && first) setForm((current) => ({ ...current, locationId: first.itemId }));
  }, [branches, form.locationId]);

  const [capacityError, setCapacityError] = useState<string | undefined>();

  async function add() {
    if (!form.locationId || form.name.trim().length < 1) return;
    setCapacityError(undefined);
    if (!isCapacityValid(form.capacity)) { setCapacityError(t("setup.error.capacity", { min: CAPACITY_MIN, max: CAPACITY_MAX })); return; }
    await create.mutateAsync({ locationId: form.locationId, name: form.name.trim(), capacity: Number(form.capacity), isArchived: false });
    setForm({ ...form, name: "", capacity: 20 });
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); onNext(); }} className="wizard-form">
      <p className="muted-text">{t("wizard.rooms.text")}</p>
      {rooms.length ? (
        <ul className="wizard-list">
          {rooms.map((row) => (
            <li key={row.itemId}><DoorOpen size={16} aria-hidden="true" /> <b>{row.name}</b> <span className="muted-text">{branchById.get(row.locationId)?.name ?? ""} · {t("setup.rooms.upTo", { count: row.capacity })}</span></li>
          ))}
        </ul>
      ) : <p className="wizard-empty">{t("wizard.rooms.none")}</p>}
      <div className="wizard-add">
        <SelectField label={t("setup.field.branch")} value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })} options={branches.map((row) => ({ value: row.itemId, label: row.name }))} />
        <FormField label={t("setup.field.roomName")} value={form.name} placeholder={t("wizard.rooms.example")} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <FormField label={t("setup.field.maxPeople")} type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
        <button type="button" className="icon-button" disabled={!form.locationId || !form.name.trim() || create.isPending} onClick={() => void add()}><Plus size={16} aria-hidden="true" /> {t("wizard.rooms.add")}</button>
      </div>
      {capacityError ? <Alert tone="error">{capacityError}</Alert> : null}
      {create.error ? <Alert tone="error">{String((create.error as Error).message)}</Alert> : null}
      <Nav onBack={onBack} onSkip={onNext} disabled={rooms.length === 0} />
    </form>
  );
}

function PassStep({ businessType, onBack, onNext }: { businessType: string; onBack: () => void; onNext: () => void }) {
  const { t } = useT();
  const passes = (useRecords("passType").data ?? []).filter((row) => row.isActive !== false);
  const { create } = useRecordMutations("passType");
  const [form, setForm] = useState(defaultPass(businessType));
  const [problem, setProblem] = useState<string | undefined>();

  // With no pass yet, Next saves the one in the form; with passes already there, Next just moves on.
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (passes.length === 0) {
      const reason = passProblem(form);
      if (reason) { setProblem(t(reason as TranslationKey)); return; }
      await create.mutateAsync({
        ...form, name: form.name.trim(), visits: form.kind === "visits" ? form.visits : 0,
        isIntroOffer: false, coversClasses: businessType === "studio", allowFreeze: form.kind === "time", maxFreezeDays: form.kind === "time" ? 15 : 0, freezeFee: 0, isActive: true
      });
    }
    onNext();
  }

  const number = (value: string) => (value === "" ? 0 : Math.round(Number(value)));
  return (
    <form onSubmit={submit} className="wizard-form">
      <p className="muted-text">{t("wizard.pass.text")}</p>
      {passes.length ? (
        <ul className="wizard-list">
          {passes.map((row) => (
            <li key={row.itemId}><Ticket size={16} aria-hidden="true" /> <b>{row.name}</b> <span className="muted-text">৳{row.price.toLocaleString("en-IN")} · {row.kind === "visits" ? t("wizard.pass.visitsIn", { visits: row.visits, days: row.durationDays }) : t("wizard.pass.daysLong", { days: row.durationDays })}</span></li>
          ))}
        </ul>
      ) : (
        <div className="form-grid">
          <FormField label={t("wizard.pass.name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <SelectField
            label={t("wizard.pass.kind")} value={form.kind}
            onChange={(e) => setForm({ ...form, kind: e.target.value as "time" | "visits", visits: e.target.value === "visits" ? form.visits || 8 : 0 })}
            options={[{ value: "time", label: t("wizard.pass.kindTime") }, { value: "visits", label: t("wizard.pass.kindVisits") }]}
          />
          <FormField label={t("wizard.pass.days")} type="number" value={form.durationDays} onChange={(e) => setForm({ ...form, durationDays: number(e.target.value) })} />
          {form.kind === "visits" ? <FormField label={t("wizard.pass.visits")} type="number" value={form.visits} onChange={(e) => setForm({ ...form, visits: number(e.target.value) })} /> : null}
          <FormField label={t("wizard.pass.price")} type="number" value={form.price} onChange={(e) => setForm({ ...form, price: number(e.target.value) })} />
          <FormField label={t("wizard.pass.admission")} type="number" value={form.admissionFee} onChange={(e) => setForm({ ...form, admissionFee: number(e.target.value) })} />
        </div>
      )}
      <p className="muted-text small-text">{t("wizard.pass.more")}</p>
      {problem ? <Alert tone="error">{problem}</Alert> : null}
      {create.error ? <Alert tone="error">{String((create.error as Error).message)}</Alert> : null}
      <Nav onBack={onBack} onSkip={onNext} nextLabel={passes.length ? undefined : t("wizard.pass.save")} pending={create.isPending} />
    </form>
  );
}

function GraceStep({ studio, onBack, onNext }: { studio: StudioRow; onBack: () => void; onNext: () => void }) {
  const { t } = useT();
  const { save, update } = useSaveStudio(studio);
  const [days, setDays] = useState(clampGrace(studio.graceDays ?? 3));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (days !== studio.graceDays) await save({ graceDays: days });
    onNext();
  }

  return (
    <form onSubmit={submit} className="wizard-form">
      <p className="muted-text">{t("wizard.grace.text")}</p>
      <div className="wizard-stepper" role="group" aria-label={t("wizard.grace.title")}>
        <button type="button" className="icon-button" aria-label={t("wizard.grace.less")} disabled={days <= GRACE_MIN} onClick={() => setDays(clampGrace(days - 1))}><Minus size={18} /></button>
        <output aria-live="polite"><b>{days}</b> {t("wizard.grace.days")}</output>
        <button type="button" className="icon-button" aria-label={t("wizard.grace.more")} disabled={days >= GRACE_MAX} onClick={() => setDays(clampGrace(days + 1))}><Plus size={18} /></button>
      </div>
      <p className="muted-text small-text">{t("wizard.grace.example", { days })}</p>
      {update.error ? <Alert tone="error">{String((update.error as Error).message)}</Alert> : null}
      <Nav onBack={onBack} onSkip={onNext} nextLabel={t("wizard.finish")} pending={update.isPending} />
    </form>
  );
}
