import { CheckCircle2, Circle, Lock } from "lucide-react";
import { useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import { useRecords } from "../studio/model";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";

// The owner's guided setup: what each step is, why it is needed, and whether
// it is done, read live from the Blocks Data tables.

function go(path: string) {
  return (event: MouseEvent) => {
    event.preventDefault();
    window.history.pushState({}, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };
}

type Step = { title: string; what: string; example: string; why: string; done: boolean; status: string; href: string; button: string };
type StepName = "profile" | "rooms" | "staff" | "types" | "schedule";
type RoleName = "owner" | "frontdesk" | "instructor" | "member";

export function StartPage() {
  const { t } = useT();
  const studio = useRecords("studio").data ?? [];
  const locations = (useRecords("location").data ?? []).filter((l) => !l.isArchived);
  const rooms = (useRecords("room").data ?? []).filter((r) => !r.isArchived);
  const staff = (useRecords("staff").data ?? []).filter((s) => !s.isArchived);
  const types = (useRecords("classType").data ?? []).filter((t) => !t.isArchived);
  const sessions = (useRecords("session").data ?? []).filter((s) => s.status !== "Cancelled");
  const teachers = staff.filter((s) => s.canTeach);

  const plural = (count: number, one: TranslationKey, many: TranslationKey) => t(count === 1 ? one : many, { count });
  const step = (name: StepName, href: string, button: TranslationKey, done: boolean, status: string): Step => ({
    title: t(`start.${name}.title`), what: t(`start.${name}.what`), example: t(`start.${name}.example`), why: t(`start.${name}.why`),
    href, button: t(button), done, status
  });

  // A gym has no class schedule (FR-SET-01), so its guide stops at staff, and staff means
  // anyone besides the owner rather than someone who teaches.
  const isGym = studio[0]?.businessType === "gym";
  const allSteps: Step[] = [
    step("profile", "/setup", "start.open.setup", studio.length > 0, studio[0] ? t("start.doneName", { name: studio[0].name }) : t("start.notYet")),
    step("rooms", "/setup", "start.open.setup", locations.length > 0 && rooms.length > 0,
      `${plural(locations.length, "start.count.branchOne", "start.count.branchMany")} · ${plural(rooms.length, "start.count.roomOne", "start.count.roomMany")}`),
    step("staff", "/staff", "start.open.staff", isGym ? staff.length > 1 : teachers.length > 0,
      `${plural(staff.length, "start.count.staffOne", "start.count.staffMany")} · ${t("start.count.canTeach", { count: teachers.length })}`),
    step("types", "/class-types", "start.open.classTypes", types.length > 0, plural(types.length, "start.count.typeOne", "start.count.typeMany")),
    step("schedule", "/schedule", "start.open.schedule", sessions.length > 0, plural(sessions.length, "start.count.classOne", "start.count.classMany"))
  ];
  const steps = isGym ? allSteps.slice(0, 3) : allSteps;
  const [showSteps, setShowSteps] = useState(false);

  const doneCount = steps.filter((s) => s.done).length;
  const nextIndex = steps.findIndex((s) => !s.done);
  const role = (name: RoleName) => ({
    who: t(`start.roles.${name}.who`),
    does: [t(`start.roles.${name}.do1`), t(`start.roles.${name}.do2`), t(`start.roles.${name}.do3`)],
    teach: t(`start.roles.${name}.teach`)
  });

  return (
    <section className="start">
      <header className="start-hero">
        <span className="chip">{t("nav.start")}</span>
        <h2>{t("start.hero.title")}</h2>
        <p>{t("start.hero.text")}</p>
        <div className="progress" aria-label={t("start.progress", { done: doneCount, total: steps.length })}>
          <div style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <strong>{doneCount === steps.length ? t("start.complete") : t("start.progressNext", { done: doneCount, total: steps.length, step: nextIndex + 1, title: steps[nextIndex]?.title ?? "" })}</strong>
      </header>

      {/* FR-SET-05: once every step is done the guide folds up and can be opened again. */}
      {doneCount === steps.length ? (
        <div className="panel start-folded">
          <CheckCircle2 size={22} aria-hidden="true" />
          <span>{t("start.folded", { total: steps.length })}</span>
          <button type="button" className="icon-button" aria-expanded={showSteps} onClick={() => setShowSteps((v) => !v)}>
            {showSteps ? t("start.hideSteps") : t("start.showSteps")}
          </button>
        </div>
      ) : null}

      {doneCount < steps.length || showSteps ? <ol className="start-steps">
        {steps.map((step, index) => (
          <li key={step.title} className={step.done ? "done" : index === nextIndex ? "next" : ""}>
            <div className="start-mark">{step.done ? <CheckCircle2 size={22} /> : <Circle size={22} />}<span>{index + 1}</span></div>
            <div className="start-body">
              <div className="start-head">
                <h3>{step.title}</h3>
                <span className={`pill ${step.done ? "pill-good" : index === nextIndex ? "pill-warn" : "pill-neutral"}`}>{step.status}</span>
              </div>
              <Row label={t("start.row.what")}>{step.what}</Row>
              <Row label={t("start.row.example")}>{step.example}</Row>
              <Row label={t("start.row.why")}>{step.why}</Row>
              <a className={index === nextIndex ? "primary-button" : "icon-button start-link"} href={step.href} onClick={go(step.href)}>{step.button} →</a>
            </div>
          </li>
        ))}
      </ol> : null}

      <h2 className="start-sub">{t("start.roles.title")}</h2>
      <div className="role-grid">
        <Role name={t("staff.role.owner")} canTeach={t("start.roles.canTeach")} {...role("owner")} />
        <Role name={t("staff.role.frontdesk")} canTeach={t("start.roles.canTeach")} {...role("frontdesk")} />
        <Role name={t("staff.role.instructor")} canTeach={t("start.roles.canTeach")} {...role("instructor")} />
        <Role name={t("start.roles.member.name")} canTeach={t("start.roles.canTeach")} {...role("member")} muted />
      </div>
      <p className="alert alert-info start-note">{t("start.roles.note")}</p>

      <h2 className="start-sub">{t("start.flow.title")}</h2>
      <ol className="biz-flow">
        <Biz n="1" who={t("staff.role.owner")} text={t("start.flow.step1")} state={t("start.flow.available")} on />
        <Biz n="2" who={t("staff.role.frontdesk")} text={t("start.flow.step2")} state={t("start.flow.phase", { n: 4 })} />
        <Biz n="3" who={t("staff.role.owner")} text={t("start.flow.step3")} state={t("start.flow.phase", { n: 4 })} />
        <Biz n="4" who={t("staff.role.frontdesk")} text={t("start.flow.step4")} state={t("start.flow.phase", { n: 5 })} />
        <Biz n="5" who={t("staff.role.frontdesk")} text={t("start.flow.step5")} state={t("start.flow.phase", { n: 5 })} />
        <Biz n="6" who={t("staff.role.owner")} text={t("start.flow.step6")} state={t("start.flow.phase", { n: 5 })} />
      </ol>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <p className="start-row"><b>{label}:</b> {children}</p>;
}

function Role({ name, who, does, teach, canTeach, muted }: { name: string; who: string; does: string[]; teach: string; canTeach: string; muted?: boolean }) {
  return (
    <div className={`panel role${muted ? " role-muted" : ""}`}>
      <h3>{name}</h3>
      <p className="muted-text">{who}</p>
      <ul>{does.map((d) => <li key={d}>{d}</li>)}</ul>
      <p className="role-teach"><b>{canTeach}</b> {teach}</p>
    </div>
  );
}

function Biz({ n, who, text, state, on }: { n: string; who: string; text: string; state: string; on?: boolean }) {
  return (
    <li className={on ? "on" : ""}>
      <span className="biz-n">{n}</span>
      <div><b>{who}</b> {text}</div>
      <span className={`pill ${on ? "pill-good" : "pill-neutral"}`}>{state}</span>
      {on ? null : <Lock size={14} aria-hidden="true" className="biz-lock" />}
    </li>
  );
}
