import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { callFunction, NOTICES_FUNCTION_ID } from "../../lib/blocks/functions";
import { AUTO_RUN_KEY, AUTO_RUN_OFF_KEY, autoRunDue } from "./autoRun";

/** Quietly runs the hourly job when Today opens (see autoRun.ts). Errors are ignored: it retries next time. */
export function useAutoRun(enabled: boolean, studioId: string | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled || !studioId || !NOTICES_FUNCTION_ID) return;
    let last: string | null = null;
    try {
      if (localStorage.getItem(AUTO_RUN_OFF_KEY) === "1") return;
      last = localStorage.getItem(AUTO_RUN_KEY);
    } catch { /* private window */ }
    if (!autoRunDue(last, Date.now())) return;
    try { localStorage.setItem(AUTO_RUN_KEY, new Date().toISOString()); } catch { /* private window */ }
    callFunction<{ noShows?: number; sent?: number }>(NOTICES_FUNCTION_ID, "run", { auto: true })
      .then((r) => { if (r?.noShows || r?.sent) void queryClient.invalidateQueries({ queryKey: ["records", studioId] }); })
      .catch(() => { try { localStorage.removeItem(AUTO_RUN_KEY); } catch { /* ignore */ } });
  }, [enabled, studioId, queryClient]);
}
