import { jsx as _jsx } from "react/jsx-runtime";
export function StatusPill({ tone, children }) {
    return _jsx("span", { className: `pill pill-${tone}`, children: children });
}
