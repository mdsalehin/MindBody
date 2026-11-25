import { Printer } from "lucide-react";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Modal } from "../../shared/ui/Modal";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { Member } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { qrText } from "../checkin/memberQr";

/** The member's QR card (FR-CHK-01), to print or show on screen. */
export function MemberQrCard({ member, studioName, onClose }: { member: Member & WithId; studioName: string; onClose: () => void }) {
  const { t } = useT();
  const [src, setSrc] = useState("");

  useEffect(() => {
    void QRCode.toDataURL(qrText(member.itemId), { margin: 1, width: 360, errorCorrectionLevel: "M" }).then(setSrc);
  }, [member.itemId]);

  return (
    <Modal title={t("qr.cardTitle", { name: member.fullName })} onClose={onClose}>
      <div className="qr-card" id="qr-card-print">
        <strong>{studioName}</strong>
        {src ? <img src={src} alt={t("qr.cardAlt", { name: member.fullName })} width={240} height={240} /> : <div className="qr-placeholder" />}
        <span className="qr-card-name">{member.fullName}</span>
        <span className="muted-text tabular">{member.memberNo}</span>
      </div>
      <p className="muted-text small-text">{t("qr.cardText")}</p>
      <div className="form-actions">
        <button type="button" className="icon-button" onClick={onClose}>{t("import.close")}</button>
        <button type="button" className="primary-button" onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> {t("qr.print")}</button>
      </div>
    </Modal>
  );
}
