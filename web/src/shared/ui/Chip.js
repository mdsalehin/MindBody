import { jsx as _jsx } from "react/jsx-runtime";
export function ChipList({ empty, items }) {
    if (!items || items.length === 0)
        return _jsx("p", { className: "muted", children: empty });
    return (_jsx("div", { className: "chips", children: items.map((item) => _jsx("span", { className: "chip", children: item }, item)) }));
}
