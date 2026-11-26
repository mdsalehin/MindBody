import { useViewMode } from "../../lib/view/ViewModeProvider";
import { columnsFor } from "../../lib/view/viewMode";
import type { ReactNode } from "react";

/** `detailed`: shown only in the Detailed view (FR-EASY-11: Simple keeps at most 5 columns). */
export type Column<T> = { key: string; header: ReactNode; render: (row: T) => ReactNode; detailed?: boolean };

export function DataTable<T>({ columns: all, rows }: { columns: Column<T>[]; rows: T[] }) {
  const { mode } = useViewMode();
  const columns = columnsFor(all, mode);
  return (
    <div className="table-shell">
      <table>
        <thead>
          <tr>{columns.map((column) => <th key={column.key}>{column.header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={String((row as Record<string, unknown>).itemId ?? (row as Record<string, unknown>).id ?? index)}>
              {columns.map((column) => <td key={column.key}>{column.render(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
