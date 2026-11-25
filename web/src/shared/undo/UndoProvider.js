import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Undo2, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { UNDO_SECONDS } from "./binRules";
const UndoContext = createContext(() => undefined);
/** Shows "Removed … [Undo]" for 8 seconds after a removal (FR-EASY-04). One at a time; a new one replaces the old. */
export function UndoProvider({ children }) {
    const { t } = useT();
    const [offer, setOffer] = useState();
    const [left, setLeft] = useState(UNDO_SECONDS);
    const [busy, setBusy] = useState(false);
    const counter = useRef(0);
    const show = useCallback((message, undo) => {
        counter.current += 1;
        setOffer({ id: counter.current, message, undo });
        setLeft(UNDO_SECONDS);
        setBusy(false);
    }, []);
    useEffect(() => {
        if (!offer || busy)
            return;
        if (left <= 0) {
            setOffer(undefined);
            return;
        }
        const timer = window.setTimeout(() => setLeft((s) => s - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [offer, left, busy]);
    async function undoNow() {
        if (!offer)
            return;
        setBusy(true);
        try {
            await offer.undo();
        }
        finally {
            setOffer(undefined);
            setBusy(false);
        }
    }
    return (_jsxs(UndoContext.Provider, { value: show, children: [children, offer ? (_jsxs("div", { className: "undo-bar", role: "status", "aria-live": "polite", children: [_jsx("span", { children: offer.message }), _jsxs("button", { type: "button", className: "undo-button", disabled: busy, onClick: () => void undoNow(), children: [_jsx(Undo2, { size: 16, "aria-hidden": "true" }), " ", t("undo.button")] }), _jsx("span", { className: "undo-left tabular", "aria-hidden": "true", children: left }), _jsx("button", { type: "button", className: "icon-button undo-close", "aria-label": t("ui.close"), onClick: () => setOffer(undefined), children: _jsx(X, { size: 14 }) }), _jsx("span", { className: "undo-track", style: { animationDuration: `${UNDO_SECONDS}s` } })] }, offer.id)) : null] }));
}
/** offerUndo("Removed Rahim", () => restore()) */
export const useUndo = () => useContext(UndoContext);
