import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function FormField({ label, ...props }) {
    return (_jsxs("label", { className: "form-field", children: [_jsx("span", { children: label }), _jsx("input", { ...props })] }));
}
