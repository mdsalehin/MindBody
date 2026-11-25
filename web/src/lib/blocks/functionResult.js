/** True for Blocks' "accepted, still queued or running" answer rather than a function's result. */
export function isPendingRun(result) {
    const r = result;
    return Boolean(r) && typeof r?.runId === "string" && typeof r?.status === "string" && /^(queued|running|pending|accepted)$/i.test(r.status);
}
