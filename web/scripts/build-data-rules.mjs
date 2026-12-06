// Builds blocks/data/rules.json: who may read, create and edit each Data table.
// Rules compare the signed-in user's Blocks roles (Auth.Roles) with role slugs.
// Delete is closed everywhere: the app archives records and voids payments instead.
// Run: node scripts/build-data-rules.mjs, then `blocks data rules deploy` (dry-run first).
import { writeFileSync } from "node:fs";

const STAFF = ["platform-admin", "owner", "frontdesk", "instructor"];
const OWNER = ["owner", "platform-admin"];
const DESK = ["owner", "frontdesk"];
// Held only by the server functions' machine key (client credential pulse-staff-access).
// Money tables are written only through the functions, which check the rules and keep the log.
const SERVICE = ["pulse-service"];

// table: [read, write+edit]. "Server only" tables are owner-writable until the
// phase 5 Logic Functions exist; then their write role replaces OWNER here.
const TABLES = {
  // Phase 5.6: the morning reminders run with no user, so the machine key reads these too.
  Studio: [[...STAFF, ...SERVICE], OWNER],
  Location: [STAFF, OWNER],
  Room: [STAFF, OWNER],
  // M2.3: the member page reads classes, class types and instructor names through the booking function.
  StaffMember: [[...STAFF, ...SERVICE], OWNER],
  PassType: [[...STAFF, ...SERVICE], OWNER],
  ClassType: [[...STAFF, ...SERVICE], OWNER],
  ScheduleRule: [STAFF, OWNER],
  ClassSession: [[...STAFF, ...SERVICE], OWNER],
  Holiday: [STAFF, OWNER],
  // M3 FR-BD-05: the expense book is the owner's alone. FR-GROW-07: the desk and the owner keep the enquiry book.
  Expense: [OWNER, OWNER],
  Enquiry: [DESK, DESK],
  // FR-ACC-05: the booking function links or creates the member of a client who signed up on the studio link.
  Member: [["owner", "frontdesk", "instructor", ...SERVICE], [...DESK, ...SERVICE]],
  // [read, write, edit]; edit defaults to write, and [] means nobody may edit.
  // MemberPass: the owner also writes (Excel import, adding a holiday to running passes).
  MemberPass: [[...DESK, ...SERVICE], [...SERVICE, "owner"]],
  Payment: [DESK, SERVICE],
  CashDay: [DESK, SERVICE],
  // M2.4: the morning reminders read check-ins for Road to 5.
  CheckIn: [[...DESK, ...SERVICE], SERVICE],
  NoticeLog: [[...DESK, ...SERVICE], SERVICE],
  // M2.1 (FR-BKG-*): every staff member sees who is booked; only the booking function writes,
  // because a booking takes a pass credit.
  Booking: [[...STAFF, ...SERVICE], SERVICE],
  // FR-SAFE-01: only the server functions write the log (studio-admin, staff-access and the money
  // functions, with the machine key); only owners read it; nobody, not even the owner, can edit it.
  AuditLog: [["owner"], SERVICE, []],
};

// Blocks policy rule codes, found by testing in dev (2026-11-19):
// leftSource 0 = signed-in user (Auth), rightSource 2 = fixed value,
// operator 6 = list contains, logicalOperator 1 = OR.
const hasAnyRole = (roles) => ({
  logicalOperator: 1,
  rules: roles.map((role) => ({ leftSource: 0, leftOperand: "Roles", operator: 6, rightSource: 2, rightOperand: role, staticValue: role })),
  nestedGroups: [],
});

// FR-COM-04: a studio's own page opens without login and shows its name, colour, logo, schedule
// and prices. These four tables can be read by anyone (Blocks "Public" read); writing stays
// governed by the policies below. No member, staff or money table is public.
const PUBLIC_READ = ["Studio", "ClassType", "ClassSession", "PassType"];

const OPS = { read: 0, write: 1, edit: 2, delete: 3 };
const security = [];
const policies = [];
for (const [schemaName, [read, write, edit = write]] of Object.entries(TABLES)) {
  for (const operation of Object.values(OPS)) {
    const isPublic = operation === OPS.read && PUBLIC_READ.includes(schemaName);
    security.push({ schemaName, operation, policyType: 0, accessLevel: isPublic ? 2 : 3, fieldNames: [] });
  }
  const allow = { read, write, edit };
  for (const [op, roles] of Object.entries(allow)) {
    if (roles.length === 0) continue; // no allow policy: Custom access denies
    policies.push({
      schemaName,
      policyName: `${schemaName}-${op}`,
      policyDescription: `${op} allowed for: ${roles.join(", ")}`,
      policyType: 0,
      operation: OPS[op],
      priority: 1,
      isAllowPolicy: true,
      ruleGroup: hasAnyRole(roles),
    });
  }
}
// Column rules (policyType 1, CLS). FR-SAFE-06: a member's full phone number is read only by the
// owner, the front desk and the server; instructors get only phoneLast4 (shown as "…456").
const COLUMNS = {
  Member: { phone: [...DESK, ...SERVICE] },
};
for (const [schemaName, fields] of Object.entries(COLUMNS)) {
  for (const [field, roles] of Object.entries(fields)) {
    security.push({ schemaName, operation: OPS.read, policyType: 1, accessLevel: 3, fieldNames: [field] });
    policies.push({
      schemaName,
      policyName: `${schemaName}-${field}-read`,
      policyDescription: `column ${field}: read allowed for: ${roles.join(", ")}`,
      policyType: 1,
      fieldNames: [field],
      operation: OPS.read,
      priority: 1,
      isAllowPolicy: true,
      ruleGroup: hasAnyRole(roles),
    });
  }
}

writeFileSync(new URL("../blocks/data/rules.json", import.meta.url), JSON.stringify({ security, policies }, null, 2) + "\n");
console.log(`${security.length} security entries, ${policies.length} policies`);
