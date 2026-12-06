import { useQueryClient } from "@tanstack/react-query";
import { stores, useStudioId } from "./model";
import { useUndo } from "../../shared/undo/UndoProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";

// "Remove (can restore)" (FR-EASY-04): nothing is deleted. A removed thing is marked archived
// with the time, an 8-second Undo is offered, and the owner can restore it from the bin for 30
// days. Payments are never removed (FR-SAFE-02); they are voided instead.
export type Removable = "member" | "classType" | "location" | "room" | "holiday" | "expense" | "enquiry";

const removedInput = (name: Removable, at: string) => (name === "member" ? { status: "archived", archivedAt: at } : { isArchived: true, archivedAt: at });
const restoredInput = (name: Removable) => (name === "member" ? { status: "active", archivedAt: null } : { isArchived: false, archivedAt: null });

/** Restores a removed thing (Undo, or the bin). */
export function useRestore() {
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  return async (name: Removable, itemId: string) => {
    await stores[name].update(itemId, restoredInput(name) as never);
    await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
  };
}

/** Removes a thing and offers Undo for 8 seconds. */
export function useRemove() {
  const { t } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const offerUndo = useUndo();
  const restore = useRestore();
  return async (name: Removable, itemId: string, label: string) => {
    await stores[name].update(itemId, removedInput(name, new Date().toISOString()) as never);
    await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
    offerUndo(t("undo.removed", { name: label }), () => restore(name, itemId));
  };
}
