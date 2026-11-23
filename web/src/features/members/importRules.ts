// Pure rules for importing members from Excel or CSV (FR-BD-03); no Blocks calls, so tests can import them.
import { nextMemberNo, normalizePhone } from "./memberRules";

/** Our template's columns, in order. The first row of the file may repeat them as headings. */
export const TEMPLATE_HEADERS = ["Full name", "Phone", "Email", "Gender", "Branch", "Joined", "Pass", "Pass ends"] as const;
export const TEMPLATE_EXAMPLE = [
  ["Rahim Uddin", "01712345678", "rahim@example.com", "male", "", "01/03/2026", "Monthly Gym", "30/11/2026"],
  ["Farhana Begum", "01819904567", "", "female", "", "", "", ""]
];

export type Cell = string | number | boolean | Date | null | undefined;
export type Problem = { key: string; vars?: Record<string, string | number> };
export type GoodRow = {
  line: number; memberNo: string; fullName: string; phone: string; email: string; gender: string;
  homeLocationId: string; joinedOn: string; passTypeId: string; passEndsOn: string;
};
export type BadRow = { line: number; values: string[]; problem: Problem };
export type ImportPlan = { good: GoodRow[]; bad: BadRow[]; alreadyMembers: number };
export type ImportContext = {
  existingPhones: Set<string>;
  existingMemberNos: string[];
  branches: { itemId: string; name: string }[];
  passes: { itemId: string; name: string }[];
  defaultBranchId: string;
  today: Date;
};

const text = (cell: Cell) => (cell instanceof Date ? cell.toISOString().slice(0, 10) : cell === null || cell === undefined ? "" : String(cell)).trim();
const GENDERS: Record<string, string> = { male: "male", m: "male", female: "female", f: "female", other: "other" };

/** A CSV file as rows of cells; handles quotes, commas and line breaks inside quotes. */
export function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const input = csv.replace(/^﻿/, "");
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** A date from a cell: an Excel date, an Excel day number, dd/mm/yyyy, dd-mm-yyyy or yyyy-mm-dd. Returns yyyy-mm-dd. */
export function parseDate(cell: Cell): string | undefined {
  if (cell instanceof Date) return Number.isNaN(cell.getTime()) ? undefined : cell.toISOString().slice(0, 10);
  if (typeof cell === "number" && cell > 20000 && cell < 80000) {
    return new Date(Date.UTC(1899, 11, 30) + cell * 86_400_000).toISOString().slice(0, 10);
  }
  const value = text(cell);
  let y: number, m: number, d: number;
  const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(value);
  const ymd = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  if (dmy) [d, m, y] = [Number(dmy[1]), Number(dmy[2]), Number(dmy[3])];
  else if (ymd) [y, m, d] = [Number(ymd[1]), Number(ymd[2]), Number(ymd[3])];
  else return undefined;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return undefined;
  return date.toISOString().slice(0, 10);
}

const isHeading = (row: Cell[]) => row.some((cell) => /^phone$/i.test(text(cell)));
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Sorts the file's rows into good ones (ready to save, with member numbers) and bad ones (with a
 * reason). A phone that is already a member is skipped, so importing the same file twice adds nobody.
 */
export function planImport(rows: Cell[][], ctx: ImportContext): ImportPlan {
  const good: GoodRow[] = [];
  const bad: BadRow[] = [];
  let alreadyMembers = 0;
  const seen = new Map<string, number>();
  const memberNos = [...ctx.existingMemberNos];

  rows.forEach((row, index) => {
    const line = index + 1;
    const values = TEMPLATE_HEADERS.map((_, i) => text(row[i]));
    if (values.every((v) => v === "") || (index === 0 && isHeading(row))) return;
    const [fullName = "", rawPhone = "", email = "", rawGender = "", branchName = "", , passName = ""] = values;
    const fail = (key: string, vars?: Problem["vars"]) => bad.push({ line, values, problem: { key, vars } });

    if (fullName.length < 2) return fail("import.error.name");
    const phone = normalizePhone(rawPhone);
    if (!phone) return fail("import.error.phone", { phone: rawPhone || "—" });
    if (ctx.existingPhones.has(phone)) { alreadyMembers += 1; return; }
    if (seen.has(phone)) return fail("import.error.twice", { line: seen.get(phone) ?? 0 });

    const gender = rawGender ? GENDERS[rawGender.toLowerCase()] : "";
    if (gender === undefined) return fail("import.error.gender", { gender: rawGender });
    const branch = branchName ? ctx.branches.find((b) => sameName(b.name, branchName)) : undefined;
    if (branchName && !branch) return fail("import.error.branch", { branch: branchName });

    const joined = row[5] === null || row[5] === undefined || text(row[5]) === "" ? ctx.today.toISOString().slice(0, 10) : parseDate(row[5]);
    if (!joined) return fail("import.error.date", { column: "Joined", value: values[5] ?? "" });

    let passTypeId = "";
    let passEndsOn = "";
    if (passName) {
      const pass = ctx.passes.find((p) => sameName(p.name, passName));
      if (!pass) return fail("import.error.pass", { pass: passName });
      const ends = parseDate(row[7]);
      if (!ends) return fail("import.error.date", { column: "Pass ends", value: values[7] || "—" });
      passTypeId = pass.itemId;
      passEndsOn = ends;
    }

    seen.set(phone, line);
    const memberNo = nextMemberNo(memberNos);
    memberNos.push(memberNo);
    good.push({
      line, memberNo, fullName: fullName.replace(/\s+/g, " "), phone, email, gender: gender ?? "",
      homeLocationId: branch?.itemId ?? ctx.defaultBranchId, joinedOn: `${joined}T00:00:00.000Z`, passTypeId, passEndsOn
    });
  });

  return { good, bad, alreadyMembers };
}

/** The template as CSV text; Excel opens it. */
export function templateCsv(): string {
  const quote = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [TEMPLATE_HEADERS as readonly string[], ...TEMPLATE_EXAMPLE].map((row) => row.map(quote).join(",")).join("\r\n") + "\r\n";
}
