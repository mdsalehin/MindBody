import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Printer } from "lucide-react";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Modal } from "../../shared/ui/Modal";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { qrText } from "../checkin/memberQr";
/** The member's QR card (FR-CHK-01), to print or show on screen. */
export function MemberQrCard({ member, studioName, onClose }) {
    const { t } = useT();
    const [src, setSrc] = useState("");
    useEffect(() => {
        void QRCode.toDataURL(qrText(member.itemId), { margin: 1, width: 360, errorCorrectionLevel: "M" }).then(setSrc);
    }, [member.itemId]);
    return (_jsxs(Modal, { title: t("qr.cardTitle", { name: member.fullName }), onClose: onClose, children: [_jsxs("div", { className: "qr-card", id: "qr-card-print", children: [_jsx("strong", { children: studioName }), src ? _jsx("img", { src: src, alt: t("qr.cardAlt", { name: member.fullName }), width: 240, height: 240 }) : _jsx("div", { className: "qr-placeholder" }), _jsx("span", { className: "qr-card-name", children: member.fullName }), _jsx("span", { className: "muted-text tabular", children: member.memberNo })] }), _jsx("p", { className: "muted-text small-text", children: t("qr.cardText") }), _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", onClick: onClose, children: t("import.close") }), _jsxs("button", { type: "button", className: "primary-button", onClick: () => window.print(), children: [_jsx(Printer, { size: 16, "aria-hidden": "true" }), " ", t("qr.print")] })] })] }));
}
