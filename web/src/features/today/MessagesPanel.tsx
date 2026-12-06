import { Mail, Send } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { byId, useRecords, useStudioId } from "../studio/model";
import { callFunction, FunctionError, NOTICES_FUNCTION_ID } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { toDateInput } from "../schedule/scheduling";

type RunResult = { sent: number; noEmail: number; failed: number; noShows?: number };
const KINDS = new Set(["receipt", "expiry", "due", "void-alert", "cash-alert", "winback"]);
const STATUS_PILL: Record<string, string> = { sent: "pill-good", no_email: "pill-warn", failed: "pill-bad" };

// The owner's view of the emails the app sends (phase 5.6): today's receipts, reminders and
// alerts, and a button to run the morning reminders now instead of waiting for 07:00.
export function MessagesPanel() {
  const { t, language } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const members = byId(useRecords("member").data);
  const today = toDateInput(new Date());
  const notices = (useRecords("noticeLog").data ?? []).filter((n) => toDateInput(new Date(n.sentAt)) === today).sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | undefined>();
  const time = (iso: string) => new Date(iso).toLocaleTimeString(dateLocale(language), { hour: "numeric", minute: "2-digit" });

  async function runNow() {
    setBusy(true);
    setResult(undefined);
    try {
      const r = await callFunction<RunResult>(NOTICES_FUNCTION_ID, "run", {});
      const mails = r.sent + r.noEmail + r.failed === 0 ? t("messages.nothingDue") : t("messages.ran", { sent: r.sent, noEmail: r.noEmail, failed: r.failed });
      // The same morning run marks yesterday's no-shows (M2.2).
      setResult(r.noShows ? `${mails} ${t("messages.noShows", { count: r.noShows })}` : mails);
      await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
    } catch (caught) {
      setResult(caught instanceof FunctionError && caught.code === "network" ? t("staff.error.network") : caught instanceof FunctionError && caught.code === "pending" ? t("ui.error.pending") : t("staff.error.unknown"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel messages">
      <div className="messages-head">
        <h2><Mail size={18} aria-hidden="true" /> {t("messages.title")}</h2>
        <button className="icon-button" disabled={busy} onClick={() => void runNow()}><Send size={14} aria-hidden="true" /> {busy ? t("messages.running") : t("messages.runNow")}</button>
      </div>
      <p className="muted-text small-text">{t("messages.about")}</p>
      {result ? <p className="messages-result" role="status">{result}</p> : null}
      {notices.length === 0 ? <p className="muted-text">{t("messages.none")}</p> : (
        <ul className="checkin-list">
          {notices.map((n) => (
            <li key={n.itemId}>
              <span className="tabular">{time(n.sentAt)}</span>
              <span>{t(`messages.kind.${KINDS.has(n.kind) ? n.kind : "other"}` as TranslationKey)}{n.memberId ? ` · ${members.get(n.memberId)?.fullName ?? ""}` : ` · ${t("messages.toOwner")}`}</span>
              <span className={`pill ${STATUS_PILL[n.status] ?? "pill-neutral"}`}>{t(`messages.status.${STATUS_PILL[n.status] ? n.status : "other"}` as TranslationKey)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
