import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { planClasses } from "./scheduling";
import type { RuleInput } from "./scheduling";

// Walks the owner's slice-1 story with the real scheduling code. The Blocks
// Data tables are replaced by in-memory arrays with the same shape, so this
// checks the flow and the rules, not the network. Set FLOW_LOG=<path> to save
// a step-by-step log.

type Row = Record<string, unknown> & { itemId: string };
const db: Record<string, Row[]> = { Studio: [], Location: [], Room: [], StaffMember: [], ClassType: [], ScheduleRule: [], ClassSession: [] };
let nextId = 1;
function insert(table: string, record: Record<string, unknown>): string {
  const itemId = `${table.toLowerCase()}-${nextId++}`;
  db[table]!.push({ ...record, itemId });
  return itemId;
}
const counts = () => Object.fromEntries(Object.entries(db).map(([k, v]) => [k, v.length]));

type Step = { title: string; screen: string; action: string; result: string; ok: boolean; wrote: string[]; counts: Record<string, number>; details?: string[] };
const log: Step[] = [];
function step(s: Omit<Step, "counts">) { log.push({ ...s, counts: counts() }); }

const fmt = (d: Date) => d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function addClass(label: string, input: { classTypeId: string; roomId: string; instructorId: string; rule: Omit<RuleInput, "durationMinutes"> }) {
  const type = db.ClassType!.find((t) => t.itemId === input.classTypeId)!;
  const rule: RuleInput = { ...input.rule, durationMinutes: type.durationMinutes as number };
  const plan = planClasses(rule, input.roomId, input.instructorId, db.ClassSession as never);
  if (plan.error || plan.clashes.length > 0) {
    step({
      title: label, screen: "Schedule → Add class", action: summary(input),
      result: plan.error || `Blocked: ${plan.clashes.length} clash(es). Nothing saved.`, ok: false, wrote: [],
      details: plan.clashes.map((c) => `${fmt(c.when)} — ${c.reason === "room" ? "room already in use" : "instructor already teaching"}`)
    });
    return plan;
  }
  const ruleId = insert("ScheduleRule", { ...input, ...input.rule });
  for (const o of plan.occurrences) {
    insert("ClassSession", { ruleId, classTypeId: input.classTypeId, roomId: input.roomId, instructorId: input.instructorId, startAt: o.startAt.toISOString(), endAt: o.endAt.toISOString(), status: "Scheduled" });
  }
  step({
    title: label, screen: "Schedule → Add class", action: summary(input),
    result: `Saved: 1 ScheduleRule + ${plan.occurrences.length} ClassSession.`, ok: true,
    wrote: ["ScheduleRule", "ClassSession"], details: plan.occurrences.map((o) => fmt(o.startAt))
  });
  return plan;
}

function name(table: string, id: string, field: string) { return String(db[table]!.find((r) => r.itemId === id)?.[field]); }
function summary(input: { classTypeId: string; roomId: string; instructorId: string; rule: Omit<RuleInput, "durationMinutes"> }) {
  const days = input.rule.daysOfWeek.map((d) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]).join("+");
  return `${name("ClassType", input.classTypeId, "name")} · ${name("StaffMember", input.instructorId, "fullName")} · ${name("Room", input.roomId, "name")} · ${days} ${input.rule.startTime} · from ${input.rule.startDate} · ${input.rule.weeks} week(s)`;
}

describeFlow();

function describeFlow() {
  describe("owner flow (slice 1)", () => {
    it("runs the whole story", () => {
      insert("Studio", { name: "Flow Yoga", currencyCode: "BDT", timeZone: "Asia/Dhaka", freeCancelHours: 12 });
      step({ title: "Create the studio", screen: "Studio setup → Studio profile", action: "Name Flow Yoga, BDT, Asia/Dhaka, free cancel 12 h", result: "Saved", ok: true, wrote: ["Studio"] });

      const branch = insert("Location", { name: "Dhanmondi", address: "Road 27" });
      const room1 = insert("Room", { locationId: branch, name: "Room 1", capacity: 15 });
      const room2 = insert("Room", { locationId: branch, name: "Room 2", capacity: 12 });
      step({ title: "Add a branch and two rooms", screen: "Studio setup → Branches, Rooms", action: "Dhanmondi; Room 1 (15 people), Room 2 (12 people)", result: "Saved", ok: true, wrote: ["Location", "Room"] });

      const tania = insert("StaffMember", { fullName: "Tania", role: "Instructor", canTeach: true });
      const rafi = insert("StaffMember", { fullName: "Rafi", role: "Instructor", canTeach: true });
      insert("StaffMember", { fullName: "Sakib", role: "FrontDesk", canTeach: false });
      const teachers = db.StaffMember!.filter((s) => s.canTeach).map((s) => s.fullName);
      expect(teachers).toEqual(["Tania", "Rafi"]);
      step({ title: "Add staff", screen: "Staff → Add staff", action: "Tania (Instructor), Rafi (Instructor), Sakib (Front desk, cannot teach)", result: `Saved. The instructor picker will show only: ${teachers.join(", ")}`, ok: true, wrote: ["StaffMember"] });

      const vinyasa = insert("ClassType", { name: "Vinyasa Yoga", durationMinutes: 60, defaultCapacity: 15 });
      const pilates = insert("ClassType", { name: "Mat Pilates", durationMinutes: 45, defaultCapacity: 12 });
      step({ title: "Add class types", screen: "Class types → Add", action: "Vinyasa Yoga 60 min; Mat Pilates 45 min", result: "Saved", ok: true, wrote: ["ClassType"] });

      const a = addClass("Add a repeating class", { classTypeId: vinyasa, roomId: room1, instructorId: tania, rule: { daysOfWeek: [1, 3], startTime: "07:00", startDate: "2026-11-16", weeks: 2 } });
      expect(a.occurrences).toHaveLength(4);
      expect(db.ClassSession).toHaveLength(4);

      const b = addClass("Try the same room at an overlapping time", { classTypeId: pilates, roomId: room1, instructorId: rafi, rule: { daysOfWeek: [1], startTime: "07:30", startDate: "2026-11-16", weeks: 2 } });
      expect(b.clashes.map((c) => c.reason)).toEqual(["room", "room"]);
      expect(db.ClassSession).toHaveLength(4);

      const c = addClass("Try the same instructor in another room", { classTypeId: pilates, roomId: room2, instructorId: tania, rule: { daysOfWeek: [3], startTime: "07:00", startDate: "2026-11-16", weeks: 1 } });
      expect(c.clashes.map((x) => x.reason)).toEqual(["instructor"]);

      const d = addClass("Back-to-back class right after", { classTypeId: pilates, roomId: room1, instructorId: rafi, rule: { daysOfWeek: [1], startTime: "08:00", startDate: "2026-11-16", weeks: 2 } });
      expect(d.clashes).toEqual([]);
      expect(db.ClassSession).toHaveLength(6);

      const first = db.ClassSession!.find((s) => s.startAt === new Date(2026, 10, 16, 7, 0).toISOString())!;
      first.status = "Cancelled";
      step({ title: "Cancel one class", screen: "Schedule → click the class → Cancel this class", action: `Vinyasa Yoga, ${fmt(new Date(first.startAt as string))}`, result: "Only that class is Cancelled. The other 3 Vinyasa classes stay.", ok: true, wrote: ["ClassSession (status changed)"] });

      const e = addClass("Use the freed slot", { classTypeId: pilates, roomId: room1, instructorId: rafi, rule: { daysOfWeek: [1], startTime: "07:00", startDate: "2026-11-16", weeks: 1 } });
      expect(e.clashes).toEqual([]);
      expect(db.ClassSession).toHaveLength(7);

      if (process.env.FLOW_LOG) writeFileSync(process.env.FLOW_LOG, JSON.stringify(log, null, 2));
    });
  });
}
