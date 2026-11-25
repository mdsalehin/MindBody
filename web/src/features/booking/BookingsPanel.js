import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { CheckCircle2, DoorOpen, Search, UserPlus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../shared/ui/Alert";
import { byId, useRecords, useStudioId } from "../studio/model";
import { BOOKING_FUNCTION_ID, callFunction, FunctionError } from "../../lib/blocks/functions";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { maskMemberPhone, matchesSearch } from "../members/memberRules";
import { attendOpen, cancelPreview, sortForList } from "./bookingRules";
const ERRORS = {
    no_pass: "booking.error.noPass",
    already: "booking.error.already",
    session_closed: "booking.error.closed",
    started: "booking.error.closed",
    not_active: "booking.error.notActive",
    full: "booking.error.full",
    too_early: "booking.error.tooEarly",
    too_late: "booking.error.tooLate",
    own_class_only: "booking.error.ownClass",
    network: "staff.error.network",
    pending: "ui.error.pending"
};
function go(path) {
    window.history.pushState({}, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
}
/**
 * Who is in a class (M2.1, FR-BKG-02…05): booked places and the waitlist in order. The owner and
 * the front desk book a member (search, one tap) and cancel, seeing first whether the credit
 * comes back. Instructors see the list only. The booking function checks every rule.
 */
export function BookingsPanel({ session }) {
    const { t } = useT();
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const { roles } = useAppRoles();
    const canBook = hasAnyRole(roles, ["owner", "frontdesk"]);
    const me = useMyStudio();
    // FR-CHK-03: the desk checks people in; an instructor only in their own class.
    const canAttend = canBook || (hasAnyRole(roles, ["instructor"]) && session.instructorId === me?.staffId);
    const attending = attendOpen(session, Date.now());
    const allMembers = useRecords("member").data;
    const members = useMemo(() => (allMembers ?? []).filter((m) => m.status !== "archived"), [allMembers]);
    const memberById = byId(allMembers);
    const studio = useRecords("studio").data?.[0];
    const bookings = (useRecords("booking").data ?? []).filter((b) => b.sessionId === session.itemId);
    const { booked, waiting } = sortForList(bookings);
    const [query, setQuery] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState();
    const [cancelling, setCancelling] = useState();
    const open = session.status !== "Cancelled" && Date.parse(session.startAt) > Date.now();
    const matches = query.trim().length >= 2 ? members.filter((m) => matchesSearch(m, query)).slice(0, 6) : [];
    const name = (b) => memberById.get(b.memberId)?.fullName ?? "—";
    async function refresh() { await queryClient.invalidateQueries({ queryKey: ["records", studioId] }); }
    async function book(memberId, memberName) {
        setBusy(true);
        setMessage(undefined);
        try {
            const r = await callFunction(BOOKING_FUNCTION_ID, "book", { sessionId: session.itemId, memberId });
            setMessage({ tone: "info", text: r.result === "booked" ? t("booking.done.booked", { name: memberName, pass: r.passName }) : t("booking.done.waitlist", { name: memberName, position: r.position ?? 1 }) });
            setQuery("");
            await refresh();
        }
        catch (caught) {
            const code = caught instanceof FunctionError ? caught.code : "";
            setMessage({ tone: "error", text: t(ERRORS[code] ?? "staff.error.unknown", { name: memberName }), sellTo: code === "no_pass" ? `/sell?member=${memberId}` : undefined });
        }
        finally {
            setBusy(false);
        }
    }
    async function attend(b) {
        setBusy(true);
        setMessage(undefined);
        try {
            await callFunction(BOOKING_FUNCTION_ID, "attend", { bookingId: b.itemId });
            setMessage({ tone: "info", text: t("booking.attended", { name: name(b) }) });
            await refresh();
        }
        catch (caught) {
            setMessage({ tone: "error", text: t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown", { name: name(b) }) });
        }
        finally {
            setBusy(false);
        }
    }
    // A walk-in during the check-in window: booked and checked in at once, if a seat is free.
    async function walkin(memberId, memberName) {
        setBusy(true);
        setMessage(undefined);
        try {
            const r = await callFunction(BOOKING_FUNCTION_ID, "walkin", { sessionId: session.itemId, memberId });
            setMessage({ tone: "info", text: t("booking.walkedIn", { name: memberName, pass: r.passName }) });
            setQuery("");
            await refresh();
        }
        catch (caught) {
            const code = caught instanceof FunctionError ? caught.code : "";
            setMessage({ tone: "error", text: t(ERRORS[code] ?? "staff.error.unknown", { name: memberName }), sellTo: code === "no_pass" ? `/sell?member=${memberId}` : undefined });
        }
        finally {
            setBusy(false);
        }
    }
    async function cancel(b) {
        setBusy(true);
        setMessage(undefined);
        try {
            const r = await callFunction(BOOKING_FUNCTION_ID, "cancel", { bookingId: b.itemId });
            const parts = [t(r.result === "late" ? "booking.cancelled.late" : r.result === "left-waitlist" ? "booking.cancelled.waitlist" : "booking.cancelled.free", { name: name(b) })];
            if (r.promoted)
                parts.push(t(r.promoted.result === "booked" ? "booking.promoted" : "booking.offered", { name: r.promoted.member }));
            setMessage({ tone: "info", text: parts.join(" ") });
            setCancelling(undefined);
            await refresh();
        }
        catch (caught) {
            setMessage({ tone: "error", text: t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown", { name: name(b) }) });
        }
        finally {
            setBusy(false);
        }
    }
    const row = (b, label) => (_jsxs("li", { className: "booking-row", children: [_jsx("span", { className: "booking-label tabular", children: label }), _jsxs("span", { children: [_jsx("strong", { children: name(b) }), " ", _jsx("small", { className: "muted-text", children: maskMemberPhone(memberById.get(b.memberId) ?? {}) })] }), _jsxs("span", { className: "booking-actions", children: [b.status === "attended" ? _jsxs("span", { className: "pill pill-good", children: [_jsx(CheckCircle2, { size: 12, "aria-hidden": "true" }), " ", t("booking.here")] })
                        : b.status === "booked" && canAttend && attending ? _jsxs("button", { type: "button", className: "icon-button attend-button", disabled: busy, onClick: () => void attend(b), children: [_jsx(CheckCircle2, { size: 14, "aria-hidden": "true" }), " ", t("booking.checkIn")] }) : null, canBook && open && b.status !== "attended" ? _jsx("button", { type: "button", className: "icon-button", "aria-label": t("booking.cancel", { name: name(b) }), onClick: () => { setMessage(undefined); setCancelling(b); }, children: _jsx(X, { size: 14 }) }) : null] })] }, b.itemId));
    const preview = cancelling ? cancelPreview(cancelling.status, session.startAt, studio?.freeCancelHours, Date.now()) : undefined;
    return (_jsxs("div", { className: "bookings", children: [_jsxs("div", { className: "bookings-head", children: [_jsx("h3", { children: t("booking.title") }), _jsx("span", { className: `pill ${booked.length >= session.capacity ? "pill-warn" : "pill-good"}`, children: t("booking.seats", { taken: booked.length, total: session.capacity }) })] }), booked.length === 0 ? _jsx("p", { className: "muted-text small-text", children: t("booking.none") }) : _jsx("ul", { className: "booking-list", children: booked.map((b, i) => row(b, String(i + 1))) }), waiting.length ? (_jsxs(_Fragment, { children: [_jsx("p", { className: "booking-sub", children: t("booking.waitlist", { count: waiting.length }) }), _jsx("ul", { className: "booking-list waiting", children: waiting.map((b, i) => row(b, `#${i + 1}`)) })] })) : null, cancelling && preview ? (_jsxs("div", { className: "sell-confirm", role: "alertdialog", "aria-label": t("booking.cancel", { name: name(cancelling) }), children: [_jsx("p", { children: t(`booking.preview.${preview}`, { name: name(cancelling), hours: studio?.freeCancelHours ?? 12 }) }), _jsxs("div", { className: "form-actions", children: [_jsx("button", { type: "button", className: "icon-button", disabled: busy, onClick: () => setCancelling(undefined), children: t("booking.keep") }), _jsx("button", { type: "button", className: "primary-button danger", disabled: busy || preview === "started", onClick: () => void cancel(cancelling), children: t("booking.confirmCancel") })] })] })) : null, message ? (_jsxs(Alert, { tone: message.tone, children: [message.text, " ", message.sellTo ? _jsx("button", { type: "button", className: "link-button", onClick: () => go(message.sellTo), children: t("checkin.sell") }) : null] })) : null, canBook && attending ? _jsxs("p", { className: "booking-sub", children: [_jsx(DoorOpen, { size: 14, "aria-hidden": "true" }), " ", t("booking.walkinHint")] }) : null, canBook && (open || attending) ? (_jsxs("div", { className: "booking-add", children: [_jsxs("label", { className: "search-box", children: [_jsx(Search, { size: 16, "aria-hidden": "true" }), _jsx("input", { type: "search", value: query, placeholder: attending ? t("booking.walkinPlaceholder") : t("booking.searchPlaceholder"), "aria-label": t("booking.add"), onChange: (e) => setQuery(e.target.value) })] }), matches.length ? (_jsx("ul", { className: "sell-matches", children: matches.map((m) => (_jsx("li", { children: _jsxs("button", { type: "button", disabled: busy, onClick: () => void (attending ? walkin(m.itemId, m.fullName) : book(m.itemId, m.fullName)), children: [_jsx(UserPlus, { size: 16, "aria-hidden": "true" }), _jsxs("span", { children: [_jsx("strong", { children: m.fullName }), _jsxs("small", { children: [m.memberNo, " \u00B7 ", maskMemberPhone(m)] })] })] }) }, m.itemId))) })) : null] })) : null] }));
}
