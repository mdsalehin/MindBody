import { Undo2, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { UNDO_SECONDS } from "./binRules";

type Offer = { id: number; message: string; undo: () => Promise<unknown> };
const UndoContext = createContext<(message: string, undo: () => Promise<unknown>) => void>(() => undefined);

/** Shows "Removed … [Undo]" for 8 seconds after a removal (FR-EASY-04). One at a time; a new one replaces the old. */
export function UndoProvider({ children }: { children: ReactNode }) {
  const { t } = useT();
  const [offer, setOffer] = useState<Offer | undefined>();
  const [left, setLeft] = useState(UNDO_SECONDS);
  const [busy, setBusy] = useState(false);
  const counter = useRef(0);

  const show = useCallback((message: string, undo: () => Promise<unknown>) => {
    counter.current += 1;
    setOffer({ id: counter.current, message, undo });
    setLeft(UNDO_SECONDS);
    setBusy(false);
  }, []);

  useEffect(() => {
    if (!offer || busy) return;
    if (left <= 0) { setOffer(undefined); return; }
    const timer = window.setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [offer, left, busy]);

  async function undoNow() {
    if (!offer) return;
    setBusy(true);
    try { await offer.undo(); } finally { setOffer(undefined); setBusy(false); }
  }

  return (
    <UndoContext.Provider value={show}>
      {children}
      {offer ? (
        <div className="undo-bar" role="status" aria-live="polite" key={offer.id}>
          <span>{offer.message}</span>
          <button type="button" className="undo-button" disabled={busy} onClick={() => void undoNow()}><Undo2 size={16} aria-hidden="true" /> {t("undo.button")}</button>
          <span className="undo-left tabular" aria-hidden="true">{left}</span>
          <button type="button" className="icon-button undo-close" aria-label={t("ui.close")} onClick={() => setOffer(undefined)}><X size={14} /></button>
          <span className="undo-track" style={{ animationDuration: `${UNDO_SECONDS}s` }} />
        </div>
      ) : null}
    </UndoContext.Provider>
  );
}

/** offerUndo("Removed Rahim", () => restore()) */
export const useUndo = () => useContext(UndoContext);
