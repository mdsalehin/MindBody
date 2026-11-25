import { KeyRound } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../shared/ui/Alert";
import { useStudioId } from "../studio/model";
import type { Member } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { BOOKING_FUNCTION_ID, callFunction, FunctionError } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";

const ERRORS: Record<string, TranslationKey> = {
  no_email: "appLogin.error.noEmail",
  email_taken: "appLogin.error.taken",
  network: "staff.error.network",
  pending: "ui.error.pending"
};

/**
 * "Give app login" (M2.3): the member gets their own login to see their passes and book classes.
 * Blocks emails them a link to set a password; the login can only see this member's own things.
 */
export function MemberAppLogin({ member }: { member: Member & WithId }) {
  const { t } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string } | undefined>();

  async function give() {
    setBusy(true);
    setMessage(undefined);
    try {
      await callFunction(BOOKING_FUNCTION_ID, "memberAccess", { memberId: member.itemId });
      setMessage({ tone: "info", text: t("appLogin.sent", { email: member.email }) });
      await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
    } catch (caught) {
      setMessage({ tone: "error", text: t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-login full">
      <span className="app-login-text"><KeyRound size={16} aria-hidden="true" /> {member.userId ? t("appLogin.has") : t("appLogin.none")}</span>
      {member.userId ? null : <button type="button" className="icon-button app-login-button" disabled={busy || !member.email} title={member.email ? "" : t("appLogin.error.noEmail")} onClick={() => void give()}>{busy ? t("sell.saving") : t("appLogin.give")}</button>}
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}
    </div>
  );
}
