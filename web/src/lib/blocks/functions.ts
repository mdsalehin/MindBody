import { BlocksApiError, BlocksFunctionRunError } from "@seliseblocks/client";
import { blocksClient } from "./client";
import { isPendingRun } from "./functionResult";

// Ids of the Blocks Logic functions the app calls. Not secrets: a function only runs
// for a signed-in user with the roles its trigger demands.
export const STAFF_ACCESS_FUNCTION_ID = (import.meta.env.VITE_STAFF_ACCESS_FUNCTION_ID as string | undefined) ?? "";
export const COUNTER_FUNCTION_ID = (import.meta.env.VITE_COUNTER_FUNCTION_ID as string | undefined) ?? "";
export const BOOKING_FUNCTION_ID = (import.meta.env.VITE_BOOKING_FUNCTION_ID as string | undefined) ?? "";
export const NOTICES_FUNCTION_ID = (import.meta.env.VITE_NOTICES_FUNCTION_ID as string | undefined) ?? "";
export const SCHEDULE_FUNCTION_ID = (import.meta.env.VITE_SCHEDULE_FUNCTION_ID as string | undefined) ?? "";
export const STUDIO_ADMIN_FUNCTION_ID = (import.meta.env.VITE_STUDIO_ADMIN_FUNCTION_ID as string | undefined) ?? "";

/** An error code from a function's { error } answer, or "network" / "pending" / "unknown". */
export class FunctionError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

function codeOf(caught: unknown): string {
  // Blocks stopped waiting but the run is still queued or running: it may yet go through, so the
  // page must not invite a second try that would save it twice.
  if (/still (QUEUED|RUNNING)|stopped waiting/i.test(caught instanceof Error ? caught.message : "")) return "pending";
  if (caught instanceof BlocksApiError) {
    const body: unknown = caught.body;
    const code = (body as { error?: unknown } | undefined)?.error ?? /"error":"([a-z_]+)"/.exec(JSON.stringify(body ?? ""))?.[1];
    return typeof code === "string" ? code : "unknown";
  }
  if (caught instanceof BlocksFunctionRunError) return "unknown";
  if (caught instanceof TypeError) return "network";
  return "unknown";
}

/** Calls a deployed function with the signed-in user's token; throws FunctionError with its error code. */
export async function callFunction<T>(functionId: string, path: string, body: unknown): Promise<T> {
  let result: unknown;
  try {
    result = await blocksClient.logic.functions.call<T>(functionId, { method: "POST", path, body });
  } catch (caught) {
    throw new FunctionError(codeOf(caught));
  }
  // Blocks may answer "your run is queued" ({ runId, status }) instead of the function's own
  // answer. Our functions never return a runId, so this means "not done yet", never success.
  if (isPendingRun(result)) throw new FunctionError("pending");
  const code = (result as { error?: unknown } | undefined)?.error;
  if (typeof code === "string") throw new FunctionError(code);
  return result as T;
}

