import { jsx as _jsx } from "react/jsx-runtime";
export function Skeleton({ className, style }) {
    return _jsx("span", { className: ["skeleton", className].filter(Boolean).join(" "), style: style });
}
