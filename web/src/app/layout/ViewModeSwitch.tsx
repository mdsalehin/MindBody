import { LayoutList, Rows3 } from "lucide-react";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { useViewMode } from "../../lib/view/ViewModeProvider";

/** One click between Simple and Detailed (FR-EASY-11). Shows the view you are in now. */
export function ViewModeSwitch() {
  const { t } = useT();
  const { mode, detailed, setMode } = useViewMode();
  const Icon = detailed ? LayoutList : Rows3;
  return (
    <button type="button" className={`icon-button view-switch ${mode}`} aria-pressed={detailed}
      title={detailed ? t("view.toSimple") : t("view.toDetailed")} onClick={() => setMode(detailed ? "simple" : "detailed")}>
      <Icon size={16} aria-hidden="true" /> <span>{detailed ? t("view.detailed") : t("view.simple")}</span>
    </button>
  );
}
