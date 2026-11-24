import { useState } from "react";
import { useT } from "../../lib/i18n/LocalizationProvider";

const DAY = 86_400_000;
/** "yyyy-mm-ddThh:mm" in local time, for <input type="datetime-local">. */
export const toLocalInput = (ms: number) => {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/**
 * "Written on paper earlier" (FR-PAY-08): a tick box that opens a date and time. Up to 3 days
 * back (60 for the owner); the server checks the same limits. onChange gets an ISO time, or
 * undefined when the box is not ticked (meaning "now").
 */
export function PaperDateField({ isOwner, onChange }: { isOwner: boolean; onChange: (iso: string | undefined) => void }) {
  const { t } = useT();
  const [on, setOn] = useState(false);
  const [value, setValue] = useState(() => toLocalInput(Date.now() - 2 * 60 * 60 * 1000));
  const min = toLocalInput(Date.now() - (isOwner ? 60 : 3) * DAY);
  const max = toLocalInput(Date.now());

  function update(nextOn: boolean, nextValue: string) {
    setOn(nextOn);
    setValue(nextValue);
    onChange(nextOn && nextValue ? new Date(nextValue).toISOString() : undefined);
  }

  return (
    <div className="paper-date full">
      <label className="check-field"><input type="checkbox" checked={on} onChange={(e) => update(e.target.checked, value)} /><span>{t("paper.tick")}</span></label>
      {on ? (
        <label className="form-field">
          <span>{t("paper.when", { days: isOwner ? 60 : 3 })}</span>
          <input type="datetime-local" value={value} min={min} max={max} onChange={(e) => update(true, e.target.value)} />
        </label>
      ) : null}
    </div>
  );
}
