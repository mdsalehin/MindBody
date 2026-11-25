import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Camera, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { memberIdFromQr } from "./memberQr";
/**
 * Opens the camera and reads a member's QR card (FR-CHK-01). Calls onFound(memberId) once and
 * stops the camera. jsQR reads the frames, so it works in any browser with a camera.
 */
export function QrScanner({ onFound, onClose }) {
    const { t } = useT();
    const video = useRef(null);
    const [problem, setProblem] = useState();
    const [wrong, setWrong] = useState(false);
    useEffect(() => {
        let stream;
        let timer = 0;
        let done = false;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        async function start() {
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
            }
            catch (e) {
                // The browser's reason (NotAllowedError, NotFoundError, …) helps support find the problem.
                if (!done)
                    setProblem(`${t("qr.noCamera")} (${e instanceof Error ? e.name : "error"})`);
                return;
            }
            // Closed (or started twice by React) while the camera was opening: let this one go quietly.
            if (done || !video.current) {
                stream.getTracks().forEach((track) => track.stop());
                return;
            }
            video.current.srcObject = stream;
            // play() is interrupted (AbortError) when the scanner closes at once; that is not a camera failure.
            await video.current.play().catch(() => undefined);
            {
                timer = window.setInterval(() => {
                    const v = video.current;
                    if (done || !v || !ctx || v.videoWidth === 0)
                        return;
                    canvas.width = v.videoWidth;
                    canvas.height = v.videoHeight;
                    ctx.drawImage(v, 0, 0);
                    const code = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
                    if (!code)
                        return;
                    const id = memberIdFromQr(code.data);
                    if (!id) {
                        setWrong(true);
                        return;
                    }
                    done = true;
                    onFound(id);
                }, 250);
            }
        }
        void start();
        return () => { done = true; window.clearInterval(timer); stream?.getTracks().forEach((track) => track.stop()); };
    }, [onFound, t]);
    return (_jsxs("div", { className: "qr-scanner", role: "dialog", "aria-label": t("qr.scan"), children: [_jsxs("div", { className: "qr-scanner-head", children: [_jsxs("strong", { children: [_jsx(Camera, { size: 16, "aria-hidden": "true" }), " ", t("qr.scanTitle")] }), _jsx("button", { type: "button", className: "icon-button", "aria-label": t("ui.close"), onClick: onClose, children: _jsx(X, { size: 16 }) })] }), problem ? _jsx("p", { className: "alert alert-error", children: problem }) : _jsx("video", { ref: video, muted: true, playsInline: true, className: "qr-video" }), _jsx("p", { className: "muted-text small-text", children: wrong ? t("qr.notOurs") : t("qr.hold") })] }));
}
