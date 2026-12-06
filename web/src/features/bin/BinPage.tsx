import { RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { EmptyState } from "../../shared/ui/EmptyState";
import { useRecords } from "../studio/model";
import { useRestore } from "../studio/removal";
import type { Removable } from "../studio/removal";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { daysLeft, inBin } from "../../shared/undo/binRules";

type BinRow = { itemId: string; kind: Removable; name: string; archivedAt: string };

// The bin (FR-EASY-04), owner only: everything removed in the last 30 days, newest first, each
// with a Restore button. After 30 days a thing drops out of the bin. Payments are never here:
// they can't be removed, only voided.
export function BinPage() {
  const { t, language } = useT();
  const restore = useRestore();
  const [busy, setBusy] = useState<string | undefined>();
  const now = Date.now();
  const members = useRecords("member").data ?? [];
  const classTypes = useRecords("classType").data ?? [];
  const locations = useRecords("location").data ?? [];
  const rooms = useRecords("room").data ?? [];
  const holidays = useRecords("holiday").data ?? [];
  const expenses = useRecords("expense").data ?? [];
  const enquiries = useRecords("enquiry").data ?? [];
  const when = (iso: string) => new Date(iso).toLocaleString(dateLocale(language), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  const rows: BinRow[] = [
    ...members.filter((m) => m.status === "archived").map((m) => ({ itemId: m.itemId, kind: "member" as const, name: `${m.fullName} (${m.memberNo})`, archivedAt: m.archivedAt ?? "" })),
    ...classTypes.filter((c) => c.isArchived).map((c) => ({ itemId: c.itemId, kind: "classType" as const, name: c.name, archivedAt: c.archivedAt ?? "" })),
    ...locations.filter((l) => l.isArchived).map((l) => ({ itemId: l.itemId, kind: "location" as const, name: l.name, archivedAt: l.archivedAt ?? "" })),
    ...rooms.filter((r) => r.isArchived).map((r) => ({ itemId: r.itemId, kind: "room" as const, name: r.name, archivedAt: r.archivedAt ?? "" })),
    ...holidays.filter((h) => h.isArchived).map((h) => ({ itemId: h.itemId, kind: "holiday" as const, name: `${h.date}${h.reason ? ` · ${h.reason}` : ""}`, archivedAt: h.archivedAt ?? "" })),
    ...expenses.filter((x) => x.isArchived).map((x) => ({ itemId: x.itemId, kind: "expense" as const, name: `${x.spentOn} · ${x.amount}`, archivedAt: x.archivedAt ?? "" })),
    ...enquiries.filter((x) => x.isArchived).map((x) => ({ itemId: x.itemId, kind: "enquiry" as const, name: x.fullName, archivedAt: x.archivedAt ?? "" }))
  ].filter((r) => inBin(r.archivedAt, now)).sort((a, b) => b.archivedAt.localeCompare(a.archivedAt));

  async function bringBack(row: BinRow) {
    setBusy(row.itemId);
    try { await restore(row.kind, row.itemId); } finally { setBusy(undefined); }
  }

  return (
    <section className="bin">
      <PageHeader title={t("nav.bin")} subtitle={t("bin.subtitle")} help={t("help.bin")} />
      {rows.length === 0 ? <EmptyState icon={<Trash2 size={28} />} title={t("bin.empty")} description={t("bin.emptyText")} /> : (
        <DataTable rows={rows} columns={[
          { key: "kind", header: t("bin.col.kind"), render: (r) => <span className="pill pill-neutral">{t(`bin.kind.${r.kind}` as TranslationKey)}</span> },
          { key: "name", header: t("bin.col.name"), render: (r) => <strong>{r.name}</strong> },
          { key: "when", header: t("bin.col.removed"), render: (r) => when(r.archivedAt) },
          { key: "left", header: t("bin.col.left"), render: (r) => <span className="tabular">{t("bin.daysLeft", { days: daysLeft(r.archivedAt, now) })}</span> },
          { key: "restore", header: "", render: (r) => <button className="icon-button" disabled={busy === r.itemId} onClick={() => void bringBack(r)}><RotateCcw size={14} aria-hidden="true" /> {t("bin.restore")}</button> }
        ]} />
      )}
    </section>
  );
}
