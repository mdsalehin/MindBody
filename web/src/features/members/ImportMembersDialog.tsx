import { CheckCircle2, Download, FileSpreadsheet } from "lucide-react";
import { useId, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Modal } from "../../shared/ui/Modal";
import { Alert } from "../../shared/ui/Alert";
import { stores, useRecords, useStudioId } from "../studio/model";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { parseCsv, planImport, templateCsv } from "./importRules";
import type { Cell, GoodRow, ImportPlan } from "./importRules";

const PARALLEL = 6;

// Members from our Excel/CSV template (FR-BD-03): bad rows are listed in red with the reason,
// good rows are saved, and phones that are already members are skipped. A pass and its end date
// are saved too, by the owner only: until phase 5 only the owner may write MemberPass.
export function ImportMembersDialog({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  const inputId = useId();
  const queryClient = useQueryClient();
  const studioId = useStudioId() ?? "";
  const staffId = useMyStudio()?.staffId ?? "";
  const { roles } = useAppRoles();
  const isOwner = hasAnyRole(roles, ["owner"]);
  const members = useRecords("member").data ?? [];
  const branches = (useRecords("location").data ?? []).filter((b) => !b.isArchived);
  const passTypes = useRecords("passType").data ?? [];
  const [plan, setPlan] = useState<ImportPlan | undefined>();
  const [fileName, setFileName] = useState("");
  const [readError, setReadError] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | undefined>();
  const [result, setResult] = useState<{ saved: number; failed: GoodRow[]; passesSkipped: number } | undefined>();

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([templateCsv()], { type: "text/csv;charset=utf-8" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "pulse-studio-members-template.csv" });
    link.click();
    URL.revokeObjectURL(url);
  }

  async function read(file: File | undefined) {
    if (!file) return;
    setReadError(false);
    setResult(undefined);
    setFileName(file.name);
    try {
      const rows: Cell[][] = file.name.toLowerCase().endsWith(".csv")
        ? parseCsv(await file.text())
        : ((await (await import("read-excel-file/browser")).readSheet(file)) as Cell[][]);
      setPlan(planImport(rows, {
        // Archived (removed) members don't count: importing them again brings them back as new rows.
        existingPhones: new Set(members.filter((m) => m.status !== "archived").map((m) => m.phone)),
        existingMemberNos: members.map((m) => m.memberNo),
        branches: branches.map((b) => ({ itemId: b.itemId, name: b.name })),
        passes: passTypes.map((p) => ({ itemId: p.itemId, name: p.name })),
        defaultBranchId: branches[0]?.itemId ?? "",
        today: new Date()
      }));
    } catch {
      setPlan(undefined);
      setReadError(true);
    }
  }

  async function save(row: GoodRow): Promise<"saved" | "savedNoPass"> {
    const memberId = await stores.member.create(studioId, {
      memberNo: row.memberNo, fullName: row.fullName, phone: row.phone, phoneLast4: row.phone.slice(-4), email: row.email,
      gender: row.gender, photoFileId: "", homeLocationId: row.homeLocationId, joinedOn: row.joinedOn, notes: "", status: "active"
    });
    if (!memberId) throw new Error("member not saved");
    if (!row.passTypeId) return "saved";
    if (!isOwner) return "savedNoPass";
    const pass = passTypes.find((p) => p.itemId === row.passTypeId);
    const end = new Date(`${row.passEndsOn}T23:59:59.000Z`);
    const start = new Date(end.getTime() - (pass?.durationDays ?? 30) * 86_400_000);
    await stores.memberPass.create(studioId, {
      memberId, passTypeId: row.passTypeId, startDate: start.toISOString(), endDate: end.toISOString(),
      visitsLeft: pass?.kind === "visits" ? pass.visits : 0, price: pass?.price ?? 0, paid: pass?.price ?? 0, due: 0,
      status: end.getTime() < Date.now() ? "expired" : "active", soldByStaffId: staffId
    });
    return "saved";
  }

  async function importAll() {
    if (!plan) return;
    const queue = [...plan.good];
    const failed: GoodRow[] = [];
    let saved = 0;
    let passesSkipped = 0;
    setProgress({ done: 0, total: queue.length });
    const worker = async () => {
      for (let row = queue.shift(); row; row = queue.shift()) {
        try {
          const outcome = await save(row);
          saved += 1;
          if (outcome === "savedNoPass") passesSkipped += 1;
        } catch {
          failed.push(row);
        }
        setProgress({ done: saved + failed.length, total: plan.good.length });
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
    setProgress(undefined);
    setPlan(undefined);
    setResult({ saved, failed, passesSkipped });
  }

  const working = Boolean(progress);
  return (
    <Modal title={t("import.title")} onClose={working ? () => undefined : onClose}>
      <div className="import">
        <p>{t("import.about")}</p>
        <div className="import-actions">
          <button type="button" className="icon-button" onClick={downloadTemplate}><Download size={16} aria-hidden="true" /> {t("import.template")}</button>
          <label className="primary-button" htmlFor={inputId}><FileSpreadsheet size={16} aria-hidden="true" /> {fileName ? t("import.chooseAnother") : t("import.choose")}</label>
          <input id={inputId} className="visually-hidden" type="file" accept=".xlsx,.csv" disabled={working} onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
        {readError ? <Alert tone="error">{t("import.readError")}</Alert> : null}

        {plan ? (
          <>
            <p className="import-file">{fileName}</p>
            <ul className="import-summary">
              <li className="ok">{t("import.ready", { count: plan.good.length })}</li>
              {plan.alreadyMembers ? <li>{t("import.already", { count: plan.alreadyMembers })}</li> : null}
              {plan.bad.length ? <li className="bad">{t("import.problems", { count: plan.bad.length })}</li> : null}
            </ul>
            {plan.bad.length ? (
              <div className="table-shell import-bad">
                <table>
                  <thead><tr><th>{t("import.col.line")}</th><th>{t("members.col.name")}</th><th>{t("members.col.phone")}</th><th>{t("import.col.reason")}</th></tr></thead>
                  <tbody>
                    {plan.bad.map((row) => (
                      <tr key={row.line}><td className="tabular">{row.line}</td><td>{row.values[0] || "—"}</td><td className="tabular">{row.values[1] || "—"}</td><td>{t(row.problem.key as TranslationKey, row.problem.vars)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {plan.bad.length ? <p className="muted-text small-text">{t("import.fixAndRetry")}</p> : null}
            {!isOwner && plan.good.some((row) => row.passTypeId) ? <Alert tone="info">{t("import.passesOwnerOnly")}</Alert> : null}
            <div className="form-actions">
              <button type="button" className="icon-button" disabled={working} onClick={onClose}>{t("ui.cancel")}</button>
              <button type="button" className="primary-button" disabled={working || plan.good.length === 0} onClick={() => void importAll()}>
                {progress ? t("import.saving", { done: progress.done, total: progress.total }) : t("import.go", { count: plan.good.length })}
              </button>
            </div>
          </>
        ) : null}

        {result ? (
          <div className="import-result" role="status">
            <CheckCircle2 size={22} aria-hidden="true" />
            <div>
              <strong>{t("import.done", { count: result.saved })}</strong>
              {result.passesSkipped ? <p>{t("import.passesSkipped", { count: result.passesSkipped })}</p> : null}
              {result.failed.length ? <p className="import-failed">{t("import.failed", { count: result.failed.length, lines: result.failed.map((r) => r.line).join(", ") })}</p> : null}
            </div>
            <button type="button" className="icon-button" onClick={onClose}>{t("import.close")}</button>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
