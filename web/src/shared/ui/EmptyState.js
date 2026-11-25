import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function EmptyState({ action, description, icon, title }) {
    return (_jsxs("div", { className: "empty-state", children: [icon ? _jsx("div", { className: "empty-icon", children: icon }) : null, _jsx("h3", { children: title }), _jsx("p", { children: description }), action] }));
}
