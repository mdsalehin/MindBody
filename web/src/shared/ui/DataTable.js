import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function DataTable({ columns, rows }) {
    return (_jsx("div", { className: "table-shell", children: _jsxs("table", { children: [_jsx("thead", { children: _jsx("tr", { children: columns.map((column) => _jsx("th", { children: column.header }, column.key)) }) }), _jsx("tbody", { children: rows.map((row, index) => (_jsx("tr", { children: columns.map((column) => _jsx("td", { children: column.render(row) }, column.key)) }, String(row.itemId ?? row.id ?? index)))) })] }) }));
}
