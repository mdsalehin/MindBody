import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";
const DAY = 86_400_000;
/** "yyyy-mm-ddThh:mm" in local time, for <input type="datetime-local">. */
export const toLocalInput = (ms) => {
    const d = new Date(ms);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
/**
 * "Written on paper earlier" (FR-PAY-08): a tick box that opens a date and time. Up to 3 days
 * back (60 for the owner); the server checks the same limits. onChange gets an ISO time, or
 * undefined when the box is not ticked (meaning "now").
 */
export function PaperDateField({ isOwner, onChange }) {
    const { t } = useT();
    const [on, setOn] = useState(false);
    const [value, setValue] = useState(() => toLocalInput(Date.now() - 2 * 60 * 60 * 1000));
    const min = toLocalInput(Date.now() - (isOwner ? 60 : 3) * DAY);
    const max = toLocalInput(Date.now());
    function update(nextOn, nextValue) {
        setOn(nextOn);
        setValue(nextValue);
        onChange(nextOn && nextValue ? new Date(nextValue).toISOString() : undefined);
    }
    return (_jsxs("div", { className: "paper-date full", children: [_jsxs("label", { className: "check-field", children: [_jsx("input", { type: "checkbox", checked: on, onChange: (e) => update(e.target.checked, value) }), _jsx("span", { children: t("paper.tick") })] }), on ? (_jsxs("label", { className: "form-field", children: [_jsx("span", { children: t("paper.when", { days: isOwner ? 60 : 3 }) }), _jsx("input", { type: "datetime-local", value: value, min: min, max: max, onChange: (e) => update(true, e.target.value) })] })) : null] }));
}
