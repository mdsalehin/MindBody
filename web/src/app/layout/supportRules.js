// "Help on WhatsApp" (FR-EASY-06): a wa.me link to our support number with the studio and the
// screen already written, and whether support is answering now (Dhaka time).
export const SUPPORT_HOURS = { opens: "09:00", closes: "21:00", timeZone: "Asia/Dhaka" };
/** Digits only, as wa.me wants them ("+880 1700-000000" → "8801700000000"). */
export const waNumber = (raw) => raw.replace(/\D/g, "");
export function supportMessage(studio, screen) {
    return `Hello Pulse Studio support.\nStudio: ${studio || "-"}\nScreen: ${screen || "-"}\nMy question: `;
}
export function supportLink(number, studio, screen) {
    return `https://wa.me/${waNumber(number)}?text=${encodeURIComponent(supportMessage(studio, screen))}`;
}
/** True while support is answering (09:00–21:00 Dhaka). */
export function supportOpen(now) {
    const time = new Intl.DateTimeFormat("en-GB", { timeZone: SUPPORT_HOURS.timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
    return time >= SUPPORT_HOURS.opens && time < SUPPORT_HOURS.closes;
}
