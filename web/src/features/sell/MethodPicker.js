import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { isWallet, METHODS } from "./methodRules";
/** Cash / bKash / Nagad / Rocket / Card / Bank, and the TrxID (wallets) or reference (card, bank). */
export function MethodPicker({ method, trxId, onMethod, onTrx }) {
    const { t } = useT();
    return (_jsxs("div", { className: "method-picker full", children: [_jsx("span", { className: "method-label", children: t("sell.method") }), _jsx("div", { className: "segmented method-options", role: "radiogroup", "aria-label": t("sell.method"), children: METHODS.map((m) => (_jsx("button", { type: "button", role: "radio", "aria-checked": method === m, className: method === m ? "on" : "", onClick: () => onMethod(m), children: t(`method.${m}`) }, m))) }), method !== "cash" ? (_jsxs("label", { className: "form-field method-trx", children: [_jsx("span", { children: isWallet(method) ? t("method.trxId", { method: t(`method.${method}`) }) : t("method.reference") }), _jsx("input", { value: trxId, required: isWallet(method), autoCapitalize: "characters", spellCheck: false, onChange: (e) => onTrx(e.target.value), placeholder: isWallet(method) ? "8N7A2KD91F" : "" })] })) : null] }));
}
