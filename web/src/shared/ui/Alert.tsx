import type { ReactNode } from "react";

// Errors are announced to screen readers as soon as they appear.
export function Alert({ children, tone = "warn" }: { children: ReactNode; tone?: "error" | "info" | "warn" }) {
  return <div className={`alert alert-${tone}`} role={tone === "error" ? "alert" : undefined}>{children}</div>;
}
