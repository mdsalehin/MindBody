// Stand-in for the scheduled workflow (Blocks doesn't fire it in this project): when the owner or
// front desk opens Today, the app runs the morning job quietly, at most once an hour per browser.
// The job marks no-shows and, from 07:00 studio time, sends the day's emails once.
export const AUTO_RUN_KEY = "pulse:auto-run";
/** The demo browser sets this so its chapters press "Send reminders now" themselves. */
export const AUTO_RUN_OFF_KEY = "pulse:auto-run-off";
export const AUTO_RUN_EVERY_MS = 60 * 60_000;

export function autoRunDue(last: string | null | undefined, now: number): boolean {
  const at = Date.parse(last ?? "");
  return !Number.isFinite(at) || now - at >= AUTO_RUN_EVERY_MS || at > now;
}
