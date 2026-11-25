import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { useRecords } from "../studio/model";
import { useRestore } from "../studio/removal";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { daysLeft, inBin } from "../../shared/undo/binRules";
// The bin (FR-EASY-04), owner only: everything removed in the last 30 days, newest first, each
// with a Restore button. After 30 days a thing drops out of the bin. Payments are never here:
// they can't be removed, only voided.
export function BinPage() {
    const { t, language } = useT();
    const restore = useRestore();
    const [busy, setBusy] = useState();
    const now = Date.now();
    const members = useRecords("member").data ?? [];
    const classTypes = useRecords("classType").data ?? [];
    const locations = useRecords("location").data ?? [];
    const rooms = useRecords("room").data ?? [];
    const holidays = useRecords("holiday").data ?? [];
    const when = (iso) => new Date(iso).toLocaleString(dateLocale(language), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    const rows = [
        ...members.filter((m) => m.status === "archived").map((m) => ({ itemId: m.itemId, kind: "member", name: `${m.fullName} (${m.memberNo})`, archivedAt: m.archivedAt ?? "" })),
        ...classTypes.filter((c) => c.isArchived).map((c) => ({ itemId: c.itemId, kind: "classType", name: c.name, archivedAt: c.archivedAt ?? "" })),
        ...locations.filter((l) => l.isArchived).map((l) => ({ itemId: l.itemId, kind: "location", name: l.name, archivedAt: l.archivedAt ?? "" })),
        ...rooms.filter((r) => r.isArchived).map((r) => ({ itemId: r.itemId, kind: "room", name: r.name, archivedAt: r.archivedAt ?? "" })),
        ...holidays.filter((h) => h.isArchived).map((h) => ({ itemId: h.itemId, kind: "holiday", name: `${h.date}${h.reason ? ` · ${h.reason}` : ""}`, archivedAt: h.archivedAt ?? "" }))
    ].filter((r) => inBin(r.archivedAt, now)).sort((a, b) => b.archivedAt.localeCompare(a.archivedAt));
    async function bringBack(row) {
        setBusy(row.itemId);
        try {
            await restore(row.kind, row.itemId);
        }
        finally {
            setBusy(undefined);
        }
    }
    return (_jsxs("section", { className: "bin", children: [_jsx(PageHeader, { title: t("nav.bin"), subtitle: t("bin.subtitle"), help: t("help.bin") }), rows.length === 0 ? _jsx(EmptyState, { icon: _jsx(Trash2, { size: 28 }), title: t("bin.empty"), description: t("bin.emptyText") }) : (_jsx(DataTable, { rows: rows, columns: [
                    { key: "kind", header: t("bin.col.kind"), render: (r) => _jsx("span", { className: "pill pill-neutral", children: t(`bin.kind.${r.kind}`) }) },
                    { key: "name", header: t("bin.col.name"), render: (r) => _jsx("strong", { children: r.name }) },
                    { key: "when", header: t("bin.col.removed"), render: (r) => when(r.archivedAt) },
                    { key: "left", header: t("bin.col.left"), render: (r) => _jsx("span", { className: "tabular", children: t("bin.daysLeft", { days: daysLeft(r.archivedAt, now) }) }) },
                    { key: "restore", header: "", render: (r) => _jsxs("button", { className: "icon-button", disabled: busy === r.itemId, onClick: () => void bringBack(r), children: [_jsx(RotateCcw, { size: 14, "aria-hidden": "true" }), " ", t("bin.restore")] }) }
                ] }))] }));
}
