import { CheckCircle2, DoorOpen, Search, UserPlus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../shared/ui/Alert";
import { byId, useRecords, useStudioId } from "../studio/model";
import type { Booking, ClassSession } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { BOOKING_FUNCTION_ID, callFunction, FunctionError } from "../../lib/blocks/functions";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { maskMemberPhone, matchesSearch } from "../members/memberRules";
import { attendOpen, canFixNoShow, CHECKIN_CLOSES_MIN, cancelPreview, sortForList } from "./bookingRules";

type BookingRow = Booking & WithId;
type BookResult = { result: "booked" | "waitlist"; position: number | null; passName: string };
type CancelResult = { result: string; creditBack: boolean; promoted: { member: string; result: "booked" | "offered" } | null };

const ERRORS: Record<string, TranslationKey> = {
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

function go(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/**
 * Who is in a class (M2.1, FR-BKG-02…05): booked places and the waitlist in order. The owner and
 * the front desk book a member (search, one tap) and cancel, seeing first whether the credit
 * comes back. Instructors see the list only. The booking function checks every rule.
 */
export function BookingsPanel({ session }: { session: ClassSession & WithId }) {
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
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string; sellTo?: string } | undefined>();
  const [cancelling, setCancelling] = useState<BookingRow | undefined>();
  const open = session.status !== "Cancelled" && Date.parse(session.startAt) > Date.now();
  // After check-in closes, a booked place nobody checked in is a no-show; the morning job writes it.
  const closed = session.status !== "Cancelled" && Date.parse(session.endAt) + CHECKIN_CLOSES_MIN * 60_000 < Date.now();
  // FR-CHK-05: for 24 hours after the class, staff can correct a wrong "Didn't come".
  const fixable = canFixNoShow(session, Date.now());
  const matches = query.trim().length >= 2 ? members.filter((m) => matchesSearch(m, query)).slice(0, 6) : [];
  const name = (b: BookingRow) => memberById.get(b.memberId)?.fullName ?? "—";

  async function refresh() { await queryClient.invalidateQueries({ queryKey: ["records", studioId] }); }

  async function book(memberId: string, memberName: string) {
    setBusy(true);
    setMessage(undefined);
    try {
      const r = await callFunction<BookResult>(BOOKING_FUNCTION_ID, "book", { sessionId: session.itemId, memberId });
      setMessage({ tone: "info", text: r.result === "booked" ? t("booking.done.booked", { name: memberName, pass: r.passName }) : t("booking.done.waitlist", { name: memberName, position: r.position ?? 1 }) });
      setQuery("");
      await refresh();
    } catch (caught) {
      const code = caught instanceof FunctionError ? caught.code : "";
      setMessage({ tone: "error", text: t(ERRORS[code] ?? "staff.error.unknown", { name: memberName }), sellTo: code === "no_pass" ? `/sell?member=${memberId}` : undefined });
    } finally {
      setBusy(false);
    }
  }

  async function attend(b: BookingRow) {
    setBusy(true);
    setMessage(undefined);
    try {
      const r = await callFunction<{ fixed?: boolean }>(BOOKING_FUNCTION_ID, "attend", { bookingId: b.itemId });
      setMessage({ tone: "info", text: t(r.fixed ? "booking.fixedNoShow" : "booking.attended", { name: name(b) }) });
      await refresh();
    } catch (caught) {
      setMessage({ tone: "error", text: t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown", { name: name(b) }) });
    } finally {
      setBusy(false);
    }
  }

  // A walk-in during the check-in window: booked and checked in at once, if a seat is free.
  async function walkin(memberId: string, memberName: string) {
    setBusy(true);
    setMessage(undefined);
    try {
      const r = await callFunction<{ passName: string }>(BOOKING_FUNCTION_ID, "walkin", { sessionId: session.itemId, memberId });
      setMessage({ tone: "info", text: t("booking.walkedIn", { name: memberName, pass: r.passName }) });
      setQuery("");
      await refresh();
    } catch (caught) {
      const code = caught instanceof FunctionError ? caught.code : "";
      setMessage({ tone: "error", text: t(ERRORS[code] ?? "staff.error.unknown", { name: memberName }), sellTo: code === "no_pass" ? `/sell?member=${memberId}` : undefined });
    } finally {
      setBusy(false);
    }
  }

  async function cancel(b: BookingRow) {
    setBusy(true);
    setMessage(undefined);
    try {
      const r = await callFunction<CancelResult>(BOOKING_FUNCTION_ID, "cancel", { bookingId: b.itemId });
      const parts = [t(r.result === "late" ? "booking.cancelled.late" : r.result === "left-waitlist" ? "booking.cancelled.waitlist" : "booking.cancelled.free", { name: name(b) })];
      if (r.promoted) parts.push(t(r.promoted.result === "booked" ? "booking.promoted" : "booking.offered", { name: r.promoted.member }));
      setMessage({ tone: "info", text: parts.join(" ") });
      setCancelling(undefined);
      await refresh();
    } catch (caught) {
      setMessage({ tone: "error", text: t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown", { name: name(b) }) });
    } finally {
      setBusy(false);
    }
  }

  const row = (b: BookingRow, label: string) => (
    <li key={b.itemId} className="booking-row">
      <span className="booking-label tabular">{label}</span>
      <span><strong>{name(b)}</strong> <small className="muted-text">{maskMemberPhone(memberById.get(b.memberId) ?? {})}</small></span>
      <span className="booking-actions">
        {b.status === "no-show" || (b.status === "booked" && closed) ? <span className="pill pill-bad no-show">{t("booking.noShow")}</span> : null}
        {b.status === "attended" ? <span className="pill pill-good"><CheckCircle2 size={12} aria-hidden="true" /> {t("booking.here")}</span>
          : b.status === "booked" && canAttend && attending ? <button type="button" className="icon-button attend-button" disabled={busy} onClick={() => void attend(b)}><CheckCircle2 size={14} aria-hidden="true" /> {t("booking.checkIn")}</button>
          : (b.status === "no-show" || b.status === "booked") && canAttend && fixable ? <button type="button" className="icon-button fix-no-show" disabled={busy} onClick={() => void attend(b)}><CheckCircle2 size={14} aria-hidden="true" /> {t("booking.wasHere")}</button> : null}
        {canBook && open && b.status !== "attended" ? <button type="button" className="icon-button" aria-label={t("booking.cancel", { name: name(b) })} onClick={() => { setMessage(undefined); setCancelling(b); }}><X size={14} /></button> : null}
      </span>
    </li>
  );

  const preview = cancelling ? cancelPreview(cancelling.status, session.startAt, studio?.freeCancelHours, Date.now()) : undefined;

  return (
    <div className="bookings">
      <div className="bookings-head">
        <h3>{t("booking.title")}</h3>
        <span className={`pill ${booked.length >= session.capacity ? "pill-warn" : "pill-good"}`}>{t("booking.seats", { taken: booked.length, total: session.capacity })}</span>
      </div>
      {booked.length === 0 ? <p className="muted-text small-text">{t("booking.none")}</p> : <ul className="booking-list">{booked.map((b, i) => row(b, String(i + 1)))}</ul>}
      {waiting.length ? (
        <>
          <p className="booking-sub">{t("booking.waitlist", { count: waiting.length })}</p>
          <ul className="booking-list waiting">{waiting.map((b, i) => row(b, `#${i + 1}`))}</ul>
        </>
      ) : null}

      {cancelling && preview ? (
        <div className="sell-confirm" role="alertdialog" aria-label={t("booking.cancel", { name: name(cancelling) })}>
          <p>{t(`booking.preview.${preview}` as TranslationKey, { name: name(cancelling), hours: studio?.freeCancelHours ?? 12 })}</p>
          <div className="form-actions">
            <button type="button" className="icon-button" disabled={busy} onClick={() => setCancelling(undefined)}>{t("booking.keep")}</button>
            <button type="button" className="primary-button danger" disabled={busy || preview === "started"} onClick={() => void cancel(cancelling)}>{t("booking.confirmCancel")}</button>
          </div>
        </div>
      ) : null}

      {message ? (
        <Alert tone={message.tone}>
          {message.text}{" "}
          {message.sellTo ? <button type="button" className="link-button" onClick={() => go(message.sellTo!)}>{t("checkin.sell")}</button> : null}
        </Alert>
      ) : null}

      {canBook && attending ? <p className="booking-sub"><DoorOpen size={14} aria-hidden="true" /> {t("booking.walkinHint")}</p> : null}
      {canBook && (open || attending) ? (
        <div className="booking-add">
          <label className="search-box">
            <Search size={16} aria-hidden="true" />
            <input type="search" value={query} placeholder={attending ? t("booking.walkinPlaceholder") : t("booking.searchPlaceholder")} aria-label={t("booking.add")} onChange={(e) => setQuery(e.target.value)} />
          </label>
          {matches.length ? (
            <ul className="sell-matches">
              {matches.map((m) => (
                <li key={m.itemId}>
                  <button type="button" disabled={busy} onClick={() => void (attending ? walkin(m.itemId, m.fullName) : book(m.itemId, m.fullName))}>
                    <UserPlus size={16} aria-hidden="true" />
                    <span><strong>{m.fullName}</strong><small>{m.memberNo} · {maskMemberPhone(m)}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
