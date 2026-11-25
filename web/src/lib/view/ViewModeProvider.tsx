import { createContext, useCallback, useContext, useState } from "react";
import type { ReactNode } from "react";
import { readViewMode, VIEW_KEY } from "./viewMode";
import type { ViewMode } from "./viewMode";

type Value = { mode: ViewMode; detailed: boolean; setMode: (mode: ViewMode) => void };
const ViewModeContext = createContext<Value>({ mode: "simple", detailed: false, setMode: () => undefined });

function stored(): string | null {
  try { return localStorage.getItem(VIEW_KEY); } catch { return null; }
}

export function ViewModeProvider({ children }: { children: ReactNode }) {
  const [mode, setState] = useState<ViewMode>(() => readViewMode(stored()));
  const setMode = useCallback((next: ViewMode) => {
    setState(next);
    try { localStorage.setItem(VIEW_KEY, next); } catch { /* private window: the choice lasts this visit */ }
  }, []);
  return <ViewModeContext.Provider value={{ mode, detailed: mode === "detailed", setMode }}>{children}</ViewModeContext.Provider>;
}

export function useViewMode(): Value {
  return useContext(ViewModeContext);
}
