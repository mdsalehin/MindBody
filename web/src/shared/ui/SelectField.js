import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function SelectField({ label, options, placeholder, ...props }) {
    return (_jsxs("label", { className: "form-field", children: [_jsx("span", { children: label }), _jsxs("select", { ...props, children: [placeholder ? _jsx("option", { value: "", children: placeholder }) : null, options.map((option) => _jsx("option", { value: option.value, children: option.label }, option.value))] })] }));
}
