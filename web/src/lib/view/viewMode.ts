// "Simple" and "Detailed" views (FR-EASY-11). Simple shows only the fields and buttons needed for
// the day's work (at most 5 columns); Detailed adds every filter, column and the bulk actions.
// New users start in Simple. The choice is kept in this browser, like the language.
export type ViewMode = "simple" | "detailed";
export const VIEW_KEY = "pulse:view-mode";
export const SIMPLE_MAX_COLUMNS = 5;

export function readViewMode(stored: string | null | undefined): ViewMode {
  return stored === "detailed" ? "detailed" : "simple";
}

/** Keep only the columns marked for the mode: Simple drops the ones marked detailed. */
export function columnsFor<C extends { detailed?: boolean }>(columns: readonly C[], mode: ViewMode): C[] {
  return mode === "detailed" ? [...columns] : columns.filter((c) => !c.detailed);
}
