import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { Modal } from "./Modal";
export function ConfirmDialog({ message, onCancel, onConfirm, title }) {
    const { t } = useT();
    return (_jsxs(Modal, { title: title, onClose: onCancel, children: [_jsx("p", { children: message }), _jsxs("div", { className: "modal-actions", children: [_jsx("button", { className: "icon-button", onClick: onCancel, children: t("ui.cancel") }), _jsx("button", { className: "primary-button danger", onClick: onConfirm, children: t("ui.delete") })] })] }));
}
