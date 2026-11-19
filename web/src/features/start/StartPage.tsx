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
      title: "স্টুডিওর পরিচয়", href: "/setup", button: "Studio setup খুলুন",
      what: "আপনার ব্যবসার নাম, কোন টাকায় দাম, কোন সময় অঞ্চল, ব্র্যান্ডের রং।",
      example: "Flow Yoga · BDT · Asia/Dhaka · সবুজ রং",
      why: "সব কিছু এই স্টুডিওর নামে চলে। পরে ক্লায়েন্টের app এই নাম আর রং দেখাবে।",
      done: studio.length > 0, status: studio[0] ? `হয়েছে: ${studio[0].name}` : "এখনো হয়নি"
    },
    {
      title: "শাখা আর রুম", href: "/setup", button: "Studio setup খুলুন",
      what: "স্টুডিও কোথায় (শাখা), আর ভেতরে কোন কোন ঘরে ক্লাস হয় (রুম)। প্রতিটা রুমে সর্বোচ্চ কতজন ধরে।",
      example: "শাখা: Dhanmondi · রুম ১ (১৫ জন), রুম ২ (১২ জন)",
      why: "ক্লাস কোনো একটা রুমে হয়। রুমে কতজন ধরে, তার বেশি বুকিং নেওয়া যাবে না।",
      done: locations.length > 0 && rooms.length > 0, status: `${locations.length}টা শাখা · ${rooms.length}টা রুম`
    },
    {
      title: "স্টাফ", href: "/staff", button: "Staff খুলুন",
      what: "যারা স্টুডিওতে কাজ করে। অন্তত একজন ক্লাস নিতে পারে (Can teach) এমন থাকতে হবে।",
      example: "আপনি নিজে (Owner), তানিয়া (Instructor), সাকিব (Front desk)",
      why: "ক্লাস বানানোর সময় “কে ক্লাস নেবে” বাছতে হয়। শুধু Can teach টিক দেওয়া মানুষ সেখানে আসে।",
      done: teachers.length > 0, status: `${staff.length} জন স্টাফ · ${teachers.length} জন ক্লাস নিতে পারে`
    },
    {
      title: "ক্লাসের ধরন", href: "/class-types", button: "Class types খুলুন",
      what: "আপনি কী কী ক্লাস দেন: নাম, কত মিনিট, সাধারণত কতজন।",
      example: "Vinyasa Yoga · ৬০ মিনিট · ১৫ জন",
      why: "রুটিনে ক্লাস বসানোর সময় এখান থেকে বাছাই করবেন। মিনিট দিয়ে শেষের সময় হিসাব হয়।",
      done: types.length > 0, status: `${types.length}টা ধরন`
    },
    {
      title: "সাপ্তাহিক রুটিন", href: "/schedule", button: "Schedule খুলুন",
      what: "কোন ক্লাস, কোন দিন, কয়টায়, কোন রুমে, কে নেবে। একবার বললে app প্রতি সপ্তাহের তারিখ নিজে বানিয়ে নেয়।",
      example: "Vinyasa · তানিয়া · রুম ১ · প্রতি সোম ও বুধ সকাল ৭টা · ৮ সপ্তাহ",
      why: "এই ক্লাসগুলোই পরে ক্লায়েন্টরা দেখে বুক করবে। একই রুম বা একই মানুষ একসাথে দুই জায়গায় দিলে app আটকে দেয়।",
      done: sessions.length > 0, status: `${sessions.length}টা ক্লাস ক্যালেন্ডারে`
    }
  ];

  const doneCount = steps.filter((s) => s.done).length;
  const nextIndex = steps.findIndex((s) => !s.done);

  return (
    <section className="start">
      <header className="start-hero">
        <span className="chip">শুরু এখানে</span>
        <h2>আপনার স্টুডিও চালু করার ৫টা ধাপ</h2>
        <p>উপর থেকে নিচে যান। প্রতিটা ধাপ তার আগের ধাপের উপর দাঁড়িয়ে। কোনটা হয়েছে, সেটা আপনার আসল ডেটা দেখে এখানে নিজে নিজে টিক পড়ে।</p>
        <div className="progress" aria-label={`${doneCount} of ${steps.length} done`}>
          <div style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <strong>{doneCount === steps.length ? "সেটআপ শেষ! এখন Schedule-এ আপনার সপ্তাহ দেখুন।" : `${doneCount}/${steps.length} হয়েছে · এখন: ধাপ ${nextIndex + 1}, ${steps[nextIndex]?.title}`}</strong>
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
              <Row label="এটা কী">{step.what}</Row>
              <Row label="উদাহরণ">{step.example}</Row>
              <Row label="কেন লাগে">{step.why}</Row>
              <a className={index === nextIndex ? "primary-button" : "icon-button start-link"} href={step.href} onClick={go(step.href)}>{step.button} →</a>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="start-sub">কে কী করে (৩টা স্টাফ ভূমিকা + ক্লায়েন্ট)</h2>
      <div className="role-grid">
        <Role name="Owner (মালিক)" who="ব্যবসার মালিক, যেমন আপনি।" does={["স্টুডিও, রুম, ক্লাস, দাম সেট করে", "স্টাফ যোগ করে", "আয় আর রিপোর্ট দেখে"]} teach="ছোট স্টুডিওতে মালিক নিজেও ক্লাস নেন। তাহলে Can teach টিক দিন।" />
        <Role name="Front desk (রিসেপশন)" who="কাউন্টারে বসা মানুষ।" does={["ক্লায়েন্ট এলে চেক-ইন করায় (ধাপ ২-এ আসবে)", "কাউন্টারে পাস বিক্রি করে (ধাপ ৩-এ আসবে)", "ফোনে বুকিং ঠিক করে দেয়"]} teach="সাধারণত ক্লাস নেয় না, তাই Can teach টিক না দেওয়াই ঠিক।" />
        <Role name="Instructor (প্রশিক্ষক)" who="যে ক্লাস নেয়: যোগা টিচার, ট্রেইনার।" does={["রুটিনে তার নাম বসে", "কোন ক্লাসে কে আসছে দেখে", "ছুটি চায় (পরে আসবে)"]} teach="সবসময় Can teach = হ্যাঁ।" />
        <Role name="Client (ক্লায়েন্ট)" who="যে টাকা দিয়ে ক্লাস করতে আসে। ইনি স্টাফ না।" does={["ক্লাস দেখে বুক করে (ধাপ ২)", "পাস কেনে (ধাপ ৩)", "QR দিয়ে ঢোকে (ধাপ ২)"]} teach="ক্লায়েন্টের অংশ এখনো বানানো হয়নি। এটা পরের ধাপ।" muted />
      </div>
      <p className="alert alert-info start-note">এখন ভূমিকা শুধু লেবেল হিসেবে আছে। এখনো কাউকে আটকায় না, তাই লগইন করা যে কেউ সব পেজ দেখতে পারে। কে কোন পেজ দেখবে, সেটা পরে Blocks-এর role দিয়ে সেট করা হবে।</p>

      <h2 className="start-sub">পুরো ব্যবসাটা কীভাবে ঘোরে</h2>
      <ol className="biz-flow">
        <Biz n="১" who="Owner" text="স্টুডিও, রুম, স্টাফ, ক্লাসের ধরন আর রুটিন সেট করে" state="এখন আছে" on />
        <Biz n="২" who="Client" text="ফোনে রুটিন দেখে একটা ক্লাস বুক করে" state="ধাপ ২" />
        <Biz n="৩" who="Client" text="পাস কেনে (যেমন ১০ ক্লাস প্যাক), কার্ডে টাকা দেয়" state="ধাপ ৩" />
        <Biz n="৪" who="Front desk" text="ক্লাসের দিন QR স্ক্যান করে চেক-ইন করায়" state="ধাপ ২" />
        <Biz n="৫" who="Instructor" text="ক্লাস নেয়, আর দেখে কে কে এসেছে" state="ধাপ ২" />
        <Biz n="৬" who="Owner" text="আয় দেখে, আর যে নতুন ক্লায়েন্টরা আসা বন্ধ করেছে তাদের মেসেজ দেয়" state="পরে" />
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
