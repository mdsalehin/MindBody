import { jsxs as _jsxs } from "react/jsx-runtime";
export function ActionButton({ children, icon, variant = "primary", ...props }) {
    return _jsxs("button", { className: variant === "icon" ? "icon-button" : "primary-button", ...props, children: [icon, children] });
}
