// Keyboard shortcuts for experienced staff (FR-PRO-01). Optional: every action still has a button.
export type Shortcut = { key: string; action: "search" | "checkin" | "payments" | "newMember" | "help"; labelKey: string };

export const SHORTCUTS: Shortcut[] = [
  { key: "/", action: "search", labelKey: "shortcuts.search" },
  { key: "c", action: "checkin", labelKey: "shortcuts.checkin" },
  { key: "p", action: "payments", labelKey: "shortcuts.payments" },
  { key: "n", action: "newMember", labelKey: "shortcuts.newMember" },
  { key: "?", action: "help", labelKey: "shortcuts.help" }
];

type KeyLike = { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; target?: unknown };

/** True when the key press is going into a text box (or a menu), so shortcuts must stay quiet. */
export function isTyping(target: unknown): boolean {
  const el = target as { tagName?: string; isContentEditable?: boolean; type?: string } | null;
  if (!el?.tagName) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable) return true;
  return tag === "INPUT" && !["checkbox", "radio", "button", "submit"].includes((el.type ?? "text").toLowerCase());
}

/** The shortcut a key press means, or undefined (typing, Ctrl/Cmd/Alt held, or no such key). */
export function shortcutFor(event: KeyLike): Shortcut["action"] | undefined {
  if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return undefined;
  return SHORTCUTS.find((s) => s.key === event.key.toLowerCase() || s.key === event.key)?.action;
}
