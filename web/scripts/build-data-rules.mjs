// Builds blocks/data/rules.json: who may read, create and edit each Data table.
// Rules compare the signed-in user's Blocks roles (Auth.Roles) with role slugs.
// Delete is closed everywhere: the app archives records and voids payments instead.
// Run: node scripts/build-data-rules.mjs, then `blocks data rules deploy` (dry-run first).
import { writeFileSync } from "node:fs";

const STAFF = ["platform-admin", "owner", "frontdesk", "instructor"];
const OWNER = ["owner", "platform-admin"];
const DESK = ["owner", "frontdesk"];

// table: [read, write+edit]. "Server only" tables are owner-writable until the
// phase 5 Logic Functions exist; then their write role replaces OWNER here.
const TABLES = {
  Studio: [STAFF, OWNER],
  Location: [STAFF, OWNER],
  Room: [STAFF, OWNER],
  StaffMember: [STAFF, OWNER],
  PassType: [STAFF, OWNER],
  ClassType: [STAFF, OWNER],
  ScheduleRule: [STAFF, OWNER],
  ClassSession: [STAFF, OWNER],
  Holiday: [STAFF, OWNER],
  Member: [["owner", "frontdesk", "instructor"], DESK],
  MemberPass: [DESK, ["owner"]],
  Payment: [DESK, ["owner"]],
  CashDay: [DESK, ["owner"]],
  CheckIn: [DESK, ["owner"]],
  NoticeLog: [DESK, ["owner"]],
  // The platform admin writes AuditLog when opening a studio (studio-admin function); only owners read it.
  AuditLog: [["owner"], ["owner", "platform-admin"]],
};

// Blocks policy rule codes, found by testing in dev (2026-11-19):
// leftSource 0 = signed-in user (Auth), rightSource 2 = fixed value,
// operator 6 = list contains, logicalOperator 1 = OR.
const hasAnyRole = (roles) => ({
  logicalOperator: 1,
  rules: roles.map((role) => ({ leftSource: 0, leftOperand: "Roles", operator: 6, rightSource: 2, rightOperand: role, staticValue: role })),
  nestedGroups: [],
});

const OPS = { read: 0, write: 1, edit: 2, delete: 3 };
const security = [];
const policies = [];
for (const [schemaName, [read, write]] of Object.entries(TABLES)) {
  for (const operation of Object.values(OPS)) security.push({ schemaName, operation, policyType: 0, accessLevel: 3, fieldNames: [] });
  const allow = { read, write, edit: write };
  for (const [op, roles] of Object.entries(allow)) {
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
writeFileSync(new URL("../blocks/data/rules.json", import.meta.url), JSON.stringify({ security, policies }, null, 2) + "\n");
console.log(`${security.length} security entries, ${policies.length} policies`);
