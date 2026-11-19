import { CheckCircle2, Circle, Lock } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { useRecords } from "../studio/model";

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

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function StartPage() {
  const studio = useRecords("studio").data ?? [];
  const locations = (useRecords("location").data ?? []).filter((l) => !l.isArchived);
  const rooms = (useRecords("room").data ?? []).filter((r) => !r.isArchived);
  const staff = (useRecords("staff").data ?? []).filter((s) => !s.isArchived);
  const types = (useRecords("classType").data ?? []).filter((t) => !t.isArchived);
  const sessions = (useRecords("session").data ?? []).filter((s) => s.status !== "Cancelled");
  const teachers = staff.filter((s) => s.canTeach);

  const steps: Step[] = [
    {
      title: "Studio profile", href: "/setup", button: "Open Studio setup",
      what: "Your business name, currency, time zone and brand colour.",
      example: "Flow Fitness · BDT · Asia/Dhaka · green",
      why: "Everything in the app runs under this studio's name.",
      done: studio.length > 0, status: studio[0] ? `Done: ${studio[0].name}` : "Not yet"
    },
    {
      title: "Branches and rooms", href: "/setup", button: "Open Studio setup",
      what: "Where the studio is (branches) and which rooms hold classes, with the most people each room fits.",
      example: "Branch: Dhanmondi · Room 1 (15 people), Room 2 (12 people)",
      why: "Every class happens in a room, and a class can never take more people than its room holds.",
      done: locations.length > 0 && rooms.length > 0, status: `${plural(locations.length, "branch", "branches")} · ${plural(rooms.length, "room")}`
    },
    {
      title: "Staff", href: "/staff", button: "Open Staff",
      what: "The people who work at the studio. At least one of them must be able to teach.",
      example: "You (Owner), Tania (Instructor), Sakib (Front desk)",
      why: "When you add a class you pick who teaches it. Only staff marked “Can teach” appear there.",
      done: teachers.length > 0, status: `${plural(staff.length, "staff member")} · ${teachers.length} can teach`
    },
    {
      title: "Class types", href: "/class-types", button: "Open Class types",
      what: "The classes you offer: name, length in minutes and usual group size.",
      example: "Vinyasa Yoga · 60 min · 15 people",
      why: "You pick from this list when you build the weekly schedule. The length sets each class's end time.",
      done: types.length > 0, status: plural(types.length, "type")
    },
    {
      title: "Weekly schedule", href: "/schedule", button: "Open Schedule",
      what: "Which class, on which days, at what time, in which room and with whom. Say it once and the app creates every week's dates.",
      example: "Vinyasa · Tania · Room 1 · every Mon and Wed at 7:00 · 8 weeks",
      why: "The app blocks a room or an instructor from being in two places at once.",
      done: sessions.length > 0, status: `${plural(sessions.length, "class", "classes")} on the calendar`
    }
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const nextIndex = steps.findIndex((s) => !s.done);

  return (
    <section className="start">
      <header className="start-hero">
        <span className="chip">Start here</span>
        <h2>Five steps to get your studio running</h2>
        <p>Work from top to bottom; each step builds on the one before. Ticks come from your real data, so they update on their own.</p>
        <div className="progress" aria-label={`${doneCount} of ${steps.length} done`}>
          <div style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <strong>{doneCount === steps.length ? "Setup complete. Open Schedule to see your week." : `${doneCount} of ${steps.length} done · Next: step ${nextIndex + 1}, ${steps[nextIndex]?.title}`}</strong>
      </header>

      <ol className="start-steps">
        {steps.map((step, index) => (
          <li key={step.title} className={step.done ? "done" : index === nextIndex ? "next" : ""}>
            <div className="start-mark">{step.done ? <CheckCircle2 size={22} /> : <Circle size={22} />}<span>{index + 1}</span></div>
            <div className="start-body">
              <div className="start-head">
                <h3>{step.title}</h3>
                <span className={`pill ${step.done ? "pill-good" : index === nextIndex ? "pill-warn" : "pill-neutral"}`}>{step.status}</span>
              </div>
              <Row label="What it is">{step.what}</Row>
              <Row label="Example">{step.example}</Row>
              <Row label="Why it matters">{step.why}</Row>
              <a className={index === nextIndex ? "primary-button" : "icon-button start-link"} href={step.href} onClick={go(step.href)}>{step.button} →</a>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="start-sub">Who does what</h2>
      <div className="role-grid">
        <Role name="Owner" who="Runs the business." does={["Sets up the studio, rooms, classes and prices", "Invites and removes staff", "Voids payments and sees who did what"]} teach="Small studios often have the owner teaching too. If so, tick Can teach." />
        <Role name="Front desk" who="Works the counter." does={["Adds members and finds them fast", "Sells passes and takes cash", "Checks members in"]} teach="Usually does not teach, so leave Can teach off." />
        <Role name="Instructor" who="Teaches classes: yoga teacher, trainer." does={["Is assigned to classes on the schedule", "Sees their own classes", "Sees members' names, not their full phone numbers"]} teach="Always Can teach = yes." />
        <Role name="Member" who="Pays to train at the studio. Not staff." does={["Is added by the front desk", "Gets receipts and reminders by email", "Does not log in to the demo"]} teach="Members are records, not app users, in this demo." muted />
      </div>
      <p className="alert alert-info start-note">Roles are labels for now and do not restrict anything yet: anyone signed in can open every page. Blocks roles will control who sees what from phase 2.</p>

      <h2 className="start-sub">How the business runs</h2>
      <ol className="biz-flow">
        <Biz n="1" who="Owner" text="sets up the studio, rooms, staff, class types and schedule" state="Available now" on />
        <Biz n="2" who="Front desk" text="adds members, or imports them from Excel" state="Phase 4" />
        <Biz n="3" who="Owner" text="creates passes: monthly, visit packs, admission fee" state="Phase 4" />
        <Biz n="4" who="Front desk" text="sells a pass for cash and the member gets an email receipt" state="Phase 5" />
        <Biz n="5" who="Front desk" text="checks the member in; an expired pass shows a red warning" state="Phase 5" />
        <Biz n="6" who="Owner" text="closes the day's cash and sees who did what" state="Phase 5" />
      </ol>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <p className="start-row"><b>{label}:</b> {children}</p>;
}

function Role({ name, who, does, teach, muted }: { name: string; who: string; does: string[]; teach: string; muted?: boolean }) {
  return (
    <div className={`panel role${muted ? " role-muted" : ""}`}>
      <h3>{name}</h3>
      <p className="muted-text">{who}</p>
      <ul>{does.map((d) => <li key={d}>{d}</li>)}</ul>
      <p className="role-teach"><b>Can teach?</b> {teach}</p>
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
