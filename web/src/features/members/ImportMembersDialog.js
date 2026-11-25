import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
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
import { parseCsv, planImport, templateCsv } from "./importRules";
const PARALLEL = 6;
// Members from our Excel/CSV template (FR-BD-03): bad rows are listed in red with the reason,
// good rows are saved, and phones that are already members are skipped. A pass and its end date
// are saved too, by the owner only: until phase 5 only the owner may write MemberPass.
export function ImportMembersDialog({ onClose }) {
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
    const [plan, setPlan] = useState();
    const [fileName, setFileName] = useState("");
    const [readError, setReadError] = useState(false);
    const [progress, setProgress] = useState();
    const [result, setResult] = useState();
    function downloadTemplate() {
        const url = URL.createObjectURL(new Blob([templateCsv()], { type: "text/csv;charset=utf-8" }));
        const link = Object.assign(document.createElement("a"), { href: url, download: "pulse-studio-members-template.csv" });
        link.click();
        URL.revokeObjectURL(url);
    }
    async function read(file) {
        if (!file)
            return;
        setReadError(false);
        setResult(undefined);
        setFileName(file.name);
        try {
            const rows = file.name.toLowerCase().endsWith(".csv")
                ? parseCsv(await file.text())
                : (await (await import("read-excel-file/browser")).readSheet(file));
            setPlan(planImport(rows, {
                // Archived (removed) members don't count: importing them again brings them back as new rows.
                existingPhones: new Set(members.filter((m) => m.status !== "archived").map((m) => m.phone)),
                existingMemberNos: members.map((m) => m.memberNo),
                branches: branches.map((b) => ({ itemId: b.itemId, name: b.name })),
                passes: passTypes.map((p) => ({ itemId: p.itemId, name: p.name })),
                defaultBranchId: branches[0]?.itemId ?? "",
                today: new Date()
            }));
        }
        catch {
            setPlan(undefined);
            setReadError(true);
        }
    }
    async function save(row) {
        const memberId = await stores.member.create(studioId, {
            memberNo: row.memberNo, fullName: row.fullName, phone: row.phone, phoneLast4: row.phone.slice(-4), email: row.email,
            gender: row.gender, photoFileId: "", homeLocationId: row.homeLocationId, joinedOn: row.joinedOn, notes: "", status: "active"
        });
        if (!memberId)
            throw new Error("member not saved");
        if (!row.passTypeId)
            return "saved";
        if (!isOwner)
            return "savedNoPass";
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
        if (!plan)
            return;
        const queue = [...plan.good];
        const failed = [];
        let saved = 0;
        let passesSkipped = 0;
        setProgress({ done: 0, total: queue.length });
        const worker = async () => {
            for (let row = queue.shift(); row; row = queue.shift()) {
                try {
                    const outcome = await save(row);
                    saved += 1;
                    if (outcome === "savedNoPass")
                        passesSkipped += 1;
                }
                catch {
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
    return (_jsx(Modal, { title: t("import.title"), onClose: working ? () => undefined : onClose, children: _jsxs("div", { className: "import", children: [_jsx("p", { children: t("import.about") }), _jsxs("div", { className: "import-actions", children: [_jsxs("button", { type: "button", className: "icon-button", onClick: downloadTemplate, children: [_jsx(Download, { size: 16, "aria-hidden": "true" }), " ", t("import.template")] }), _jsxs("label", { className: "primary-button", htmlFor: inputId, children: [_jsx(FileSpreadsheet, { size: 16, "aria-hidden": "true" }), " ", fileName ? t("import.chooseAnother") : t("import.choose")] }), _jsx("input", { id: inputId, className: "visually-hidden", type: "file", accept: ".xlsx,.csv", disabled: working, onChange: (e) => { void read(e.target.files?.[0]); e.target.value = ""; } })] }), readError ? _jsx(Alert, { tone: "error", children: t("import.readError") }) : null, plan ? (_jsxs(_Fragment, { children: [_jsx("p", { className: "import-file", children: fileName }), _jsxs("ul", { className: "import-summary", children: [_jsx("li", { className: "ok", children: t("import.ready", { count: plan.good.length }) }), plan.alreadyMembers ? _jsx("li", { children: t("import.already", { count: plan.alreadyMembers }) }) : null, plan.bad.length ? _jsx("li", { className: "bad", children: t("import.problems", { count: plan.bad.length }) }) : null] }), plan.bad.length ? (_jsx("div", { className: "table-shell import-bad", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: t("import.col.line") }), _jsx("th", { children: t("members.col.name") }), _jsx("th", { children: t("members.col.phone") }), _jsx("th", { children: t("import.col.reason") })] }) }), _jsx("tbody", { children: plan.bad.map((row) => (_jsxs("tr", { children: [_jsx("td", { className: "tabular", children: row.line }), _jsx("td", { children: row.values[0] || "—" }), _jsx("td", { className: "tabular", children: row.values[1] || "—" }), _jsx("td", { children: t(row.problem.key, row.problem.vars) })] }, row.line))) })] }) })) : null, plan.bad.length ? _jsx("p", { className: "muted-text small-text", children: t("import.fixAndRetry") }) : null, !isOwner && plan.good.some((row) => row.passTypeId) ? _jsx(Alert, { tone: "info", children: t("import.passesOwnerOnly") }) : null, _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", disabled: working, onClick: onClose, children: t("ui.cancel") }), _jsx("button", { type: "button", className: "primary-button", disabled: working || plan.good.length === 0, onClick: () => void importAll(), children: progress ? t("import.saving", { done: progress.done, total: progress.total }) : t("import.go", { count: plan.good.length }) })] })] })) : null, result ? (_jsxs("div", { className: "import-result", role: "status", children: [_jsx(CheckCircle2, { size: 22, "aria-hidden": "true" }), _jsxs("div", { children: [_jsx("strong", { children: t("import.done", { count: result.saved }) }), result.passesSkipped ? _jsx("p", { children: t("import.passesSkipped", { count: result.passesSkipped }) }) : null, result.failed.length ? _jsx("p", { className: "import-failed", children: t("import.failed", { count: result.failed.length, lines: result.failed.map((r) => r.line).join(", ") }) }) : null] }), _jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("import.close") })] })) : null] }) }));
}
