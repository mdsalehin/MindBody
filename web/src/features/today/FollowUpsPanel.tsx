import { PhoneCall } from "lucide-react";
import { useRecords } from "../studio/model";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { toDateInput } from "../schedule/scheduling";
import { displayPhone } from "../members/memberRules";
import { followUpsFor } from "../enquiries/enquiryRules";

/** Enquiries to call back today (FR-GROW-07), for the desk and the owner. */
export function FollowUpsPanel() {
  const { t } = useT();
  const due = followUpsFor(useRecords("enquiry").data ?? [], useRecords("member").data ?? [], toDateInput(new Date()));
  if (due.length === 0) return null;
  return (
    <div className="panel follow-ups">
      <h2><PhoneCall size={18} aria-hidden="true" /> {t("enquiries.todayTitle", { count: due.length })}</h2>
      <p className="muted-text small-text">{t("enquiries.todayText")}</p>
      <ul className="checkin-list">
        {due.map((e) => <li key={e.itemId}><span><strong>{e.fullName}</strong></span><span className="tabular">{displayPhone(e.phone)}</span></li>)}
      </ul>
    </div>
  );
}
