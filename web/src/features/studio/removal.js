import { useQueryClient } from "@tanstack/react-query";
import { stores, useStudioId } from "./model";
import { useUndo } from "../../shared/undo/UndoProvider";
import { useT } from "../../lib/i18n/LocalizationProvider";
const removedInput = (name, at) => (name === "member" ? { status: "archived", archivedAt: at } : { isArchived: true, archivedAt: at });
const restoredInput = (name) => (name === "member" ? { status: "active", archivedAt: null } : { isArchived: false, archivedAt: null });
/** Restores a removed thing (Undo, or the bin). */
export function useRestore() {
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    return async (name, itemId) => {
        await stores[name].update(itemId, restoredInput(name));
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
    return async (name, itemId, label) => {
        await stores[name].update(itemId, removedInput(name, new Date().toISOString()));
        await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
        offerUndo(t("undo.removed", { name: label }), () => restore(name, itemId));
    };
}
