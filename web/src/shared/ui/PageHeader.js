import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { HelpButton } from "./HelpButton";
// `help`: the short note behind the "?" next to the title.
export function PageHeader({ actions, help, subtitle, title }) {
    return (_jsxs("header", { className: "page-header", children: [_jsxs("div", { className: "page-header-text", children: [_jsxs("div", { className: "page-title-row", children: [_jsx("h2", { children: title }), help ? _jsx(HelpButton, { text: help }) : null] }), _jsx("p", { children: subtitle })] }), actions ? _jsx("div", { className: "page-actions", children: actions }) : null] }));
}
