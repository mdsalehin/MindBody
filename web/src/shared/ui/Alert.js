import { jsx as _jsx } from "react/jsx-runtime";
// Errors are announced to screen readers as soon as they appear.
export function Alert({ children, tone = "warn" }) {
    return _jsx("div", { className: `alert alert-${tone}`, role: tone === "error" ? "alert" : undefined, children: children });
}
