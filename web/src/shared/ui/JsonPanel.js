import { jsx as _jsx } from "react/jsx-runtime";
export function JsonPanel({ value }) {
    return _jsx("pre", { children: typeof value === "string" ? value : JSON.stringify(value ?? {}, null, 2) });
}
