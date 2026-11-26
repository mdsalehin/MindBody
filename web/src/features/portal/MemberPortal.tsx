import { CalendarDays, LogOut, Ticket, Wallet } from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../shared/ui/Alert";
import { useAuth } from "../../app/providers/AuthProvider";
import { LanguageSwitcher } from "../../app/layout/LanguageSwitcher";
import { BOOKING_FUNCTION_ID, callFunction, FunctionError } from "../../lib/blocks/functions";
import { forgetJoinStudio, joinStudio } from "../public/joinStudio";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { taka } from "../sell/saleRules";
import { cancelPreview } from "../booking/bookingRules";

type PortalClass = {
  sessionId: string; startAt: string; endAt: string; name: string; color: string; instructor: string;
  seatsLeft: number; capacity: number; myBookingId: string | null; myStatus: string | null; position: number | null;
};
type Portal = {
  studio: { name: string; freeCancelHours: number; color: string };
  member: { fullName: string; memberNo: string };
  passes: { name: string; kind: string; coversClasses: boolean; endDate: string; visitsLeft: number; due: number; frozenUntil: string | null }[];
  due: number;
  classes: PortalClass[];
};
type Pending = { kind: "book" | "cancel"; cls: PortalClass };

const ERRORS: Record<string, TranslationKey> = {
  no_pass: "portal.error.noPass",
  already: "booking.error.already",
  session_closed: "booking.error.closed",
  started: "booking.error.closed",
  no_member_link: "portal.error.noLink",
  phone_taken: "portal.error.phoneTaken",
  phone_has_login: "portal.error.phoneHasLogin",
  no_phone: "portal.error.noPhone",
  network: "staff.error.network",
  pending: "ui.error.pending"
};

// The member's own page (M2.3, FR-BKG-01, FR-GROW-02): their passes, visits left and money due,
// and the next 7 days of classes. Book in 3 taps (class → Book → Yes); cancel after seeing
// whether the credit comes back. Everything comes from the booking function, which only ever
// returns this member's own details.
export function MemberPortal({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { t, language } = useT();
  const { logout } = useAuth();
  const queryClient = useQueryClient();
  const portal = useQuery({ queryKey: ["portal"], queryFn: async () => {
    // FR-ACC-05: the first visit after signing up on a studio link sends that studio along.
    const data = await callFunction<Portal>(BOOKING_FUNCTION_ID, "portal", joinStudio() ? { studioId: joinStudio() } : {});
    forgetJoinStudio();
    return data;
  }, retry: 1 });
  const [pending, setPending] = useState<Pending | undefined>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string } | undefined>();
  const day = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(language), { weekday: "long", day: "numeric", month: "long" });
  const time = (iso: string) => new Date(iso).toLocaleTimeString(dateLocale(language), { hour: "numeric", minute: "2-digit" });
  const date = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" });
  const data = portal.data;
  const errorCode = portal.error instanceof FunctionError ? portal.error.code : portal.error ? "unknown" : "";
  const classPass = data?.passes.find((p) => p.coversClasses && !p.frozenUntil && (p.kind !== "visits" || p.visitsLeft > 0));

  async function go() {
    if (!pending) return;
    setBusy(true);
    setMessage(undefined);
    try {
      if (pending.kind === "book") {
        const r = await callFunction<{ result: string; position: number | null }>(BOOKING_FUNCTION_ID, "book", { sessionId: pending.cls.sessionId });
        setMessage({ tone: "info", text: r.result === "booked" ? t("portal.booked", { name: pending.cls.name, when: `${day(pending.cls.startAt)}, ${time(pending.cls.startAt)}` }) : t("portal.waitlisted", { position: r.position ?? 1 }) });
      } else {
        const r = await callFunction<{ creditBack: boolean }>(BOOKING_FUNCTION_ID, "cancel", { bookingId: pending.cls.myBookingId });
        setMessage({ tone: "info", text: r.creditBack ? t("portal.cancelledBack") : t("portal.cancelled") });
      }
      setPending(undefined);
      await queryClient.invalidateQueries({ queryKey: ["portal"] });
    } catch (caught) {
      setMessage({ tone: "error", text: t(ERRORS[caught instanceof FunctionError ? caught.code : ""] ?? "staff.error.unknown") });
      setPending(undefined);
    } finally {
      setBusy(false);
    }
  }

  const byDay = new Map<string, PortalClass[]>();
  for (const c of data?.classes ?? []) {
    const key = new Date(c.startAt).toDateString();
    byDay.set(key, [...(byDay.get(key) ?? []), c]);
  }

  return (
    <div className="portal">
      <header className="portal-head">
        <div>
          <strong className="portal-studio">{data?.studio.name || t("app.name")}</strong>
          {data ? <span className="muted-text">{t("portal.hello", { name: data.member.fullName })} · {data.member.memberNo}</span> : null}
        </div>
        <div className="portal-head-actions">
          <LanguageSwitcher />
          <button type="button" className="icon-button" onClick={() => { void logout(); onNavigate("/login"); }}><LogOut size={16} aria-hidden="true" /> {t("nav.logout")}</button>
        </div>
      </header>

      <main className="portal-main">
        {portal.isLoading ? <p className="muted-text">{t("ui.loading")}</p> : null}
        {errorCode ? <Alert tone="error">{t(ERRORS[errorCode] ?? "staff.error.unknown")}</Alert> : null}
        {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

        {data ? (
          <>
            <section className="portal-section">
              <h2><Ticket size={18} aria-hidden="true" /> {t("portal.myPasses")}</h2>
              {data.passes.length === 0 ? <p className="muted-text">{t("portal.noPass")}</p> : (
                <div className="portal-cards">
                  {data.passes.map((p, i) => (
                    <div key={i} className="panel portal-pass">
                      <strong>{p.name}</strong>
                      <span>{p.frozenUntil ? t("portal.frozen", { date: date(p.frozenUntil) }) : t("portal.until", { date: date(p.endDate) })}</span>
                      {p.kind === "visits" ? <b className="tabular">{t("portal.visitsLeft", { count: p.visitsLeft })}</b> : null}
                    </div>
                  ))}
                </div>
              )}
              {data.due > 0 ? <p className="portal-due"><Wallet size={16} aria-hidden="true" /> {t("portal.due", { due: taka(data.due) })}</p> : null}
            </section>

            <section className="portal-section">
              <h2><CalendarDays size={18} aria-hidden="true" /> {t("portal.classes")}</h2>
              {byDay.size === 0 ? <p className="muted-text">{t("portal.noClasses")}</p> : [...byDay.entries()].map(([key, list]) => (
                <div key={key} className="portal-day">
                  <h3>{day(list[0]!.startAt)}</h3>
                  <ul className="portal-classes">
                    {list.map((c) => (
                      <li key={c.sessionId} className="panel portal-class" style={{ borderLeftColor: c.color || undefined }} data-session-id={c.sessionId}>
                        <div>
                          <strong>{time(c.startAt)} · {c.name}</strong>
                          <small className="muted-text">{c.instructor}{c.instructor ? " · " : ""}{c.seatsLeft > 0 ? t("portal.seatsLeft", { count: c.seatsLeft }) : t("portal.full")}</small>
                        </div>
                        {c.myStatus === "booked" || c.myStatus === "attended" ? (
                          <span className="portal-mine">
                            <span className="pill pill-good">{c.myStatus === "attended" ? t("booking.here") : t("portal.youreIn")}</span>
                            {c.myStatus === "booked" ? <button type="button" className="link-button" onClick={() => { setMessage(undefined); setPending({ kind: "cancel", cls: c }); }}>{t("portal.cancel")}</button> : null}
                          </span>
                        ) : c.myStatus === "waitlist" ? (
                          <span className="portal-mine">
                            <span className="pill pill-warn">{t("portal.inLine", { position: c.position ?? 1 })}</span>
                            <button type="button" className="link-button" onClick={() => { setMessage(undefined); setPending({ kind: "cancel", cls: c }); }}>{t("portal.leave")}</button>
                          </span>
                        ) : (
                          <button type="button" className="primary-button" disabled={!classPass} onClick={() => { setMessage(undefined); setPending({ kind: "book", cls: c }); }}>
                            {c.seatsLeft > 0 ? t("portal.book") : t("portal.joinLine")}
                          </button>
                        )}
                        {pending?.cls.sessionId === c.sessionId ? (
                          <div className="sell-confirm portal-confirm" role="alertdialog" aria-label={t("sell.confirmTitle")}>
                            <p>{pending.kind === "book"
                              ? (c.seatsLeft > 0
                                ? t("portal.confirmBook", { name: c.name, when: `${day(c.startAt)}, ${time(c.startAt)}`, pass: classPass?.name ?? "" })
                                : t("portal.confirmLine", { name: c.name }))
                              : t(`booking.preview.${cancelPreview(c.myStatus ?? "booked", c.startAt, data.studio.freeCancelHours, Date.now())}` as TranslationKey, { name: data.member.fullName, hours: data.studio.freeCancelHours })}</p>
                            <div className="form-actions">
                              <button type="button" className="icon-button" disabled={busy} onClick={() => setPending(undefined)}>{t("sell.edit")}</button>
                              <button type="button" className={`primary-button ${pending.kind === "cancel" ? "danger" : ""}`} disabled={busy} onClick={() => void go()}>{busy ? t("sell.saving") : pending.kind === "book" ? t("portal.yesBook") : t("booking.confirmCancel")}</button>
                            </div>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              {!classPass && data.classes.length ? <p className="muted-text small-text">{t("portal.needPass")}</p> : null}
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
