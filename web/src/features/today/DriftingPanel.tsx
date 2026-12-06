import { Send, UserMinus } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRecords, useStudioId } from "../studio/model";
import { callFunction, FunctionError, NOTICES_FUNCTION_ID } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { displayPhone } from "../members/memberRules";
import { canWinback, driftingAway, lastWinback } from "../members/drifting";

/** "Drifting away" (FR-GROW-03): active members away 14 days, each with a one-tap message (owner). */
export function DriftingPanel() {
  const { t } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const members = useRecords("member").data ?? [];
  const passes = useRecords("memberPass").data ?? [];
  const visits = useRecords("checkIn").data ?? [];
  const notices = useRecords("noticeLog").data ?? [];
  const [busy, setBusy] = useState<string | undefined>();
  const [said, setSaid] = useState<Record<string, string>>({});
  const now = Date.now();
  const list = driftingAway({ members, passes, visits, now });
  if (list.length === 0) return null;
  const daysSince = (iso: string) => Math.max(0, Math.floor((now - Date.parse(iso)) / 86_400_000));

  async function send(memberId: string, daysAway: number) {
    setBusy(memberId);
    try {
      const r = await callFunction<{ status: string }>(NOTICES_FUNCTION_ID, "winback", { memberId, daysAway });
      setSaid((s) => ({ ...s, [memberId]: r.status === "sent" ? t("drift.sent") : r.status === "no_email" ? t("drift.noEmail") : t("drift.failed") }));
      await queryClient.invalidateQueries({ queryKey: ["records", studioId, "noticeLog"] });
    } catch (caught) {
      setSaid((s) => ({ ...s, [memberId]: caught instanceof FunctionError && caught.code === "too_soon" ? t("drift.tooSoon") : t("staff.error.unknown") }));
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <div className="panel drifting">
      <h2><UserMinus size={18} aria-hidden="true" /> {t("drift.title", { count: list.length })}</h2>
      <p className="muted-text small-text">{t("drift.text")}</p>
      <ul className="checkin-list">
        {list.slice(0, 10).map(({ member: m, daysAway }) => {
          const last = lastWinback(notices, m.itemId);
          const allowed = canWinback(notices, m.itemId, now);
          return (
            <li key={m.itemId}>
              <span className="pill pill-bad">{t("drift.away", { days: daysAway })}</span>
              <span><strong>{m.fullName}</strong> <small className="muted-text">{displayPhone(m.phone)}</small></span>
              {said[m.itemId] ? <span className="muted-text small-text">{said[m.itemId]}</span>
                : allowed ? <button className="icon-button drift-send" disabled={busy === m.itemId} onClick={() => void send(m.itemId, daysAway)}><Send size={14} aria-hidden="true" /> {t("drift.send")}</button>
                : <span className="muted-text small-text">{t("drift.sentAgo", { days: daysSince(last ?? "") })}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
