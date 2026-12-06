import { Plus, Trash2, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { PageHeader } from "../../shared/ui/PageHeader";
import { DataTable } from "../../shared/ui/DataTable";
import { FormField } from "../../shared/ui/FormField";
import { Alert } from "../../shared/ui/Alert";
import { useRecordMutations, useRecords } from "../studio/model";
import { useRemove } from "../studio/removal";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { toDateInput } from "../schedule/scheduling";
import { taka } from "../sell/saleRules";
import { buildReport, periodOf } from "../reports/reportRules";
import { EXPENSE_KINDS, expensesIn, profitOf } from "./expenseRules";

// The owner's expense book (FR-BD-05): what (rent, bill, salary, other), how much, when; and the
// month's real profit, income − expenses.
export function ExpensesPage() {
  const { t, language } = useT();
  const today = toDateInput(new Date());
  const [month, setMonth] = useState(today.slice(0, 7));
  const [form, setForm] = useState({ kind: "rent", amount: "", spentOn: today });
  const [error, setError] = useState<string | undefined>();
  const rows = useRecords("expense").data ?? [];
  const payments = useRecords("payment").data ?? [];
  const { create } = useRecordMutations("expense");
  const remove = useRemove();
  const period = periodOf("month", `${month}-01`);
  const income = useMemo(() => buildReport({ period, payments, visits: [], passes: [], closes: [], now: Date.now() }).income, [period.from, payments]);
  const spent = expensesIn(rows, period.from, period.to);
  const list = rows.filter((r) => !r.isArchived && r.spentOn >= period.from && r.spentOn <= period.to).sort((a, b) => b.spentOn.localeCompare(a.spentOn));
  const show = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" });
  const kindName = (kind: string) => t(`expenses.kind.${kind}` as TranslationKey);
  const profit = profitOf(income, spent.total);

  async function add(event: FormEvent) {
    event.preventDefault();
    const amount = Math.round(Number(form.amount));
    if (!(amount > 0)) { setError(t("expenses.error.amount")); return; }
    setError(undefined);
    await create.mutateAsync({ kind: form.kind, amount, spentOn: form.spentOn || today, isArchived: false });
    setForm({ ...form, amount: "" });
  }

  return (
    <section className="expenses">
      <PageHeader title={t("nav.expenses")} subtitle={t("expenses.subtitle")} help={t("help.expenses")} />
      <form className="panel inline-form expense-form" onSubmit={add}>
        <label className="form-field">
          <span>{t("expenses.field.kind")}</span>
          <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
            {EXPENSE_KINDS.map((k) => <option key={k} value={k}>{kindName(k)}</option>)}
          </select>
        </label>
        <FormField label={t("expenses.field.amount")} type="number" min={1} required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        <FormField label={t("expenses.field.date")} type="date" required max={today} value={form.spentOn} onChange={(e) => setForm({ ...form, spentOn: e.target.value })} />
        <button className="primary-button" disabled={create.isPending}><Plus size={16} aria-hidden="true" /> {t("expenses.add")}</button>
      </form>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {create.error ? <Alert tone="error">{String((create.error as Error).message)}</Alert> : null}

      <div className="panel reports-bar">
        <FormField label={t("expenses.month")} type="month" max={today.slice(0, 7)} value={month} onChange={(e) => setMonth(e.target.value || today.slice(0, 7))} />
      </div>
      <div className="reports-tiles profit-tiles">
        <div className="panel reports-tile"><span className="muted-text">{t("reports.tile.income")}</span><b className="tabular">{taka(income)}</b></div>
        <div className="panel reports-tile"><span className="muted-text">{t("reports.tile.expenses")}</span><b className="tabular">{taka(spent.total)}</b><small className="muted-text">{t("expenses.count", { count: spent.count })}</small></div>
        <div className="panel reports-tile"><span className="muted-text">{t("reports.tile.profit")}</span><b className={`tabular ${profit < 0 ? "text-bad" : "text-good"}`}>{profit < 0 ? `−${taka(-profit)}` : taka(profit)}</b><small className="muted-text">{t("reports.tile.profitNote")}</small></div>
      </div>

      {list.length === 0 ? <p className="muted-text"><Wallet size={16} aria-hidden="true" /> {t("expenses.none")}</p> : (
        <DataTable rows={list} columns={[
          { key: "day", header: t("expenses.field.date"), render: (r) => show(r.spentOn) },
          { key: "kind", header: t("expenses.field.kind"), render: (r) => <span className="pill pill-neutral">{kindName(r.kind)}</span> },
          { key: "amount", header: t("expenses.field.amount"), render: (r) => <span className="tabular">{taka(r.amount)}</span> },
          { key: "remove", header: "", render: (r) => <button className="icon-button" aria-label={t("expenses.remove")} title={t("expenses.remove")} onClick={() => void remove("expense", r.itemId, `${kindName(r.kind)} ${taka(r.amount)}`)}><Trash2 size={16} /></button> }
        ]} />
      )}
    </section>
  );
}
