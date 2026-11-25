import { describe, expect, it } from "vitest";
import { autoRunDue } from "./autoRun";

describe("quiet hourly run from Today", () => {
  const now = Date.parse("2026-11-25T16:00:00Z");
  it("runs the first time and then at most once an hour", () => {
    expect(autoRunDue(null, now)).toBe(true);
    expect(autoRunDue("2026-11-25T15:30:00Z", now)).toBe(false);
    expect(autoRunDue("2026-11-25T15:00:00Z", now)).toBe(true);
    expect(autoRunDue("2026-11-26T15:00:00Z", now)).toBe(true); // clock moved back: run again
  });
});
