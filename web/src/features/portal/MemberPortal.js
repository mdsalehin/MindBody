import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { CalendarDays, LogOut, Ticket, Wallet } from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../shared/ui/Alert";
import { useAuth } from "../../app/providers/AuthProvider";
import { LanguageSwitcher } from "../../app/layout/LanguageSwitcher";
import { BOOKING_FUNCTION_ID, callFunction, FunctionError } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { taka } from "../sell/saleRules";
import { cancelPreview } from "../booking/bookingRules";
const ERRORS = {
    no_pass: "portal.error.noPass",
    already: "booking.error.already",
    session_closed: "booking.error.closed",
    started: "booking.error.closed",
    no_member_link: "portal.error.noLink",
    network: "staff.error.network",
    pending: "ui.error.pending"
};
// The member's own page (M2.3, FR-BKG-01, FR-GROW-02): their passes, visits left and money due,
// and the next 7 days of classes. Book in 3 taps (class → Book → Yes); cancel after seeing
// whether the credit comes back. Everything comes from the booking function, which only ever
// returns this member's own details.
export function MemberPortal({ onNavigate }) {
    const { t, language } = useT();
    const { logout } = useAuth();
    const queryClient = useQueryClient();
    const portal = useQuery({ queryKey: ["portal"], queryFn: () => callFunction(BOOKING_FUNCTION_ID, "portal", {}), retry: 1 });
    const [pending, setPending] = useState();
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState();
    const day = (iso) => new Date(iso).toLocaleDateString(dateLocale(language), { weekday: "long", day: "numeric", month: "long" });
    const time = (iso) => new Date(iso).toLocaleTimeString(dateLocale(language), { hour: "numeric", minute: "2-digit" });
    const date = (iso) => new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" });
    const data = portal.data;
    const errorCode = portal.error instanceof FunctionError ? portal.error.code : portal.error ? "unknown" : "";
    const classPass = data?.passes.find((p) => p.coversClasses && !p.frozenUntil && (p.kind !== "visits" || p.visitsLeft > 0));
    async function go() {
        if (!pending)
            return;
        setBusy(true);
        setMessage(undefined);
        try {
            if (pending.kind === "book") {
                const r = await callFunction(BOOKING_FUNCTION_ID, "book", { sessionId: pending.cls.sessionId });
                setMessage({ tone: "info", text: r.result === "booked" ? t("portal.booked", { name: pending.cls.name, when: `${day(pending.cls.startAt)}, ${time(pending.cls.startAt)}` }) : t("portal.waitlisted", { position: r.position ?? 1 }) });
            }
            else {
                const r = await callFunction(BOOKING_FUNCTION_ID, "cancel", { bookingId: pending.cls.myBookingId });
                setMessage({ tone: "info", text: r.creditBack ? t("portal.cancelledBack") : t("portal.cancelled") });
            }
            setPending(undefined);
            await queryClient.invalidateQueries({ queryKey: ["portal"] });
        }
        catch (caught) {
            setMessage({ tone: "error", text: t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown") });
            setPending(undefined);
        }
        finally {
            setBusy(false);
        }
    }
    const byDay = new Map();
    for (const c of data?.classes ?? []) {
        const key = new Date(c.startAt).toDateString();
        byDay.set(key, [...(byDay.get(key) ?? []), c]);
    }
    return (_jsxs("div", { className: "portal", children: [_jsxs("header", { className: "portal-head", children: [_jsxs("div", { children: [_jsx("strong", { className: "portal-studio", children: data?.studio.name || t("app.name") }), data ? _jsxs("span", { className: "muted-text", children: [t("portal.hello", { name: data.member.fullName }), " \u00B7 ", data.member.memberNo] }) : null] }), _jsxs("div", { className: "portal-head-actions", children: [_jsx(LanguageSwitcher, {}), _jsxs("button", { type: "button", className: "icon-button", onClick: () => { void logout(); onNavigate("/login"); }, children: [_jsx(LogOut, { size: 16, "aria-hidden": "true" }), " ", t("nav.logout")] })] })] }), _jsxs("main", { className: "portal-main", children: [portal.isLoading ? _jsx("p", { className: "muted-text", children: t("ui.loading") }) : null, errorCode ? _jsx(Alert, { tone: "error", children: t(ERRORS[errorCode] ?? "staff.error.unknown") }) : null, message ? _jsx(Alert, { tone: message.tone, children: message.text }) : null, data ? (_jsxs(_Fragment, { children: [_jsxs("section", { className: "portal-section", children: [_jsxs("h2", { children: [_jsx(Ticket, { size: 18, "aria-hidden": "true" }), " ", t("portal.myPasses")] }), data.passes.length === 0 ? _jsx("p", { className: "muted-text", children: t("portal.noPass") }) : (_jsx("div", { className: "portal-cards", children: data.passes.map((p, i) => (_jsxs("div", { className: "panel portal-pass", children: [_jsx("strong", { children: p.name }), _jsx("span", { children: p.frozenUntil ? t("portal.frozen", { date: date(p.frozenUntil) }) : t("portal.until", { date: date(p.endDate) }) }), p.kind === "visits" ? _jsx("b", { className: "tabular", children: t("portal.visitsLeft", { count: p.visitsLeft }) }) : null] }, i))) })), data.due > 0 ? _jsxs("p", { className: "portal-due", children: [_jsx(Wallet, { size: 16, "aria-hidden": "true" }), " ", t("portal.due", { due: taka(data.due) })] }) : null] }), _jsxs("section", { className: "portal-section", children: [_jsxs("h2", { children: [_jsx(CalendarDays, { size: 18, "aria-hidden": "true" }), " ", t("portal.classes")] }), byDay.size === 0 ? _jsx("p", { className: "muted-text", children: t("portal.noClasses") }) : [...byDay.entries()].map(([key, list]) => (_jsxs("div", { className: "portal-day", children: [_jsx("h3", { children: day(list[0].startAt) }), _jsx("ul", { className: "portal-classes", children: list.map((c) => (_jsxs("li", { className: "panel portal-class", style: { borderLeftColor: c.color || undefined }, "data-session-id": c.sessionId, children: [_jsxs("div", { children: [_jsxs("strong", { children: [time(c.startAt), " \u00B7 ", c.name] }), _jsxs("small", { className: "muted-text", children: [c.instructor, c.instructor ? " · " : "", c.seatsLeft > 0 ? t("portal.seatsLeft", { count: c.seatsLeft }) : t("portal.full")] })] }), c.myStatus === "booked" || c.myStatus === "attended" ? (_jsxs("span", { className: "portal-mine", children: [_jsx("span", { className: "pill pill-good", children: c.myStatus === "attended" ? t("booking.here") : t("portal.youreIn") }), c.myStatus === "booked" ? _jsx("button", { type: "button", className: "link-button", onClick: () => { setMessage(undefined); setPending({ kind: "cancel", cls: c }); }, children: t("portal.cancel") }) : null] })) : c.myStatus === "waitlist" ? (_jsxs("span", { className: "portal-mine", children: [_jsx("span", { className: "pill pill-warn", children: t("portal.inLine", { position: c.position ?? 1 }) }), _jsx("button", { type: "button", className: "link-button", onClick: () => { setMessage(undefined); setPending({ kind: "cancel", cls: c }); }, children: t("portal.leave") })] })) : (_jsx("button", { type: "button", className: "primary-button", disabled: !classPass, onClick: () => { setMessage(undefined); setPending({ kind: "book", cls: c }); }, children: c.seatsLeft > 0 ? t("portal.book") : t("portal.joinLine") })), pending?.cls.sessionId === c.sessionId ? (_jsxs("div", { className: "sell-confirm portal-confirm", role: "alertdialog", "aria-label": t("sell.confirmTitle"), children: [_jsx("p", { children: pending.kind === "book"
                                                                        ? (c.seatsLeft > 0
                                                                            ? t("portal.confirmBook", { name: c.name, when: `${day(c.startAt)}, ${time(c.startAt)}`, pass: classPass?.name ?? "" })
                                                                            : t("portal.confirmLine", { name: c.name }))
                                                                        : t(`booking.preview.${cancelPreview(c.myStatus ?? "booked", c.startAt, data.studio.freeCancelHours, Date.now())}`, { name: data.member.fullName, hours: data.studio.freeCancelHours }) }), _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", disabled: busy, onClick: () => setPending(undefined), children: t("sell.edit") }), _jsx("button", { type: "button", className: `primary-button ${pending.kind === "cancel" ? "danger" : ""}`, disabled: busy, onClick: () => void go(), children: busy ? t("sell.saving") : pending.kind === "book" ? t("portal.yesBook") : t("booking.confirmCancel") })] })] })) : null] }, c.sessionId))) })] }, key))), !classPass && data.classes.length ? _jsx("p", { className: "muted-text small-text", children: t("portal.needPass") }) : null] })] })) : null] })] }));
}
