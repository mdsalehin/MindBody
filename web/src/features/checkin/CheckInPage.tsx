import { AlertTriangle, Camera, CheckCircle2, Clock, Search, XCircle } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Alert } from "../../shared/ui/Alert";
import { Photo } from "../../shared/ui/Photo";
import { byId, useRecords, useStudioId } from "../studio/model";
import type { Member } from "../studio/model";
import type { WithId } from "../../lib/blocks/records";
import { callFunction, COUNTER_FUNCTION_ID, FunctionError } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { maskPhone, matchesSearch } from "../members/memberRules";
import { toDateInput } from "../schedule/scheduling";
import { taka } from "../sell/saleRules";
import { QrScanner } from "./QrScanner";
import { RoadPill } from "../members/RoadPill";
import { useRoads } from "../members/useRoads";
import { memberIdFromQr } from "./memberQr";
import { hasAnyRole } from "../../lib/auth/roles";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import { PaperDateField } from "../../shared/ui/PaperDateField";

type MemberRow = Member & WithId;
/** What the counter function answers (functions/counter/index.js, path "checkin"). */
type Outcome = {
  result: "ok" | "grace" | "blocked" | "already";
  reason?: "expired" | "no_visits" | "no_pass" | "frozen"; frozenUntil?: string | null;
  at: string; passName?: string; kind?: string; endDate?: string | null; visitsLeft?: number;
  daysOver?: number; graceLeft?: number; renewPrice?: number; due: number; promisedDate?: string | null;
  outsideHours?: boolean; opensAt?: string; closesAt?: string;
};

function go(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

// The door (FR-CHK-01, 02, 04; FR-SAFE-05): type the last 4 digits of the phone or a name, tap the
// member, and the server decides: green (in), yellow (in, in the grace days), red (turned away,
// with Renew). The photo is shown large so a card can't be shared. A second visit the same day
// shows the first time and is not counted again.
export function CheckInPage() {
  const { t, language } = useT();
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const searchRef = useRef<HTMLInputElement>(null);
  const allMembers = useRecords("member").data;
  const members = useMemo(() => (allMembers ?? []).filter((m) => m.status !== "archived"), [allMembers]);
  const byMember = byId(allMembers);
  const checkIns = useRecords("checkIn").data ?? [];
  const today = toDateInput(new Date());
  const holiday = (useRecords("holiday").data ?? []).find((h) => h.date === today && !h.isArchived);
  const [query, setQuery] = useState("");
  const [member, setMember] = useState<MemberRow | undefined>();
  const [outcome, setOutcome] = useState<Outcome | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [paperAt, setPaperAt] = useState<string | undefined>();
  const [scanning, setScanning] = useState(false);
  const roads = useRoads();
  const isOwner = hasAnyRole(useAppRoles().roles, ["owner"]);

  const matches = useMemo(() => (query.trim().length >= 2 ? members.filter((m) => matchesSearch(m, query)).slice(0, 8) : []), [members, query]);
  const todays = checkIns.filter((c) => toDateInput(new Date(c.at)) === today).sort((a, b) => b.at.localeCompare(a.at));
  const cameIn = todays.filter((c) => c.result !== "blocked").length;
  const time = (iso: string) => new Date(iso).toLocaleTimeString(dateLocale(language), { hour: "numeric", minute: "2-digit" });
  const date = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" });

  async function checkIn(next: MemberRow) {
    setMember(next);
    setOutcome(undefined);
    setError(undefined);
    setBusy(true);
    try {
      setOutcome(await callFunction<Outcome>(COUNTER_FUNCTION_ID, "checkin", { memberId: next.itemId, at: paperAt }));
      await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
    } catch (caught) {
      const code = caught instanceof FunctionError ? caught.code : "";
      const paperErrors: Record<string, TranslationKey> = { future_date: "paper.error.future", backdate_owner_only: "paper.error.ownerOnly", too_old: "paper.error.tooOld", bad_date: "paper.error.bad" };
      if (paperErrors[code]) { setError(t(paperErrors[code])); return; }
      setError(code === "holiday" ? t("checkin.error.holiday") : code === "network" ? t("staff.error.network") : code === "pending" ? t("ui.error.pending") : t("staff.error.unknown"));
    } finally {
      setBusy(false);
    }
  }

  // A QR card, from the camera or a USB scanner typing into the search box (FR-CHK-01).
  const byQr = (memberId: string) => {
    setScanning(false);
    const found = members.find((m) => m.itemId === memberId);
    if (found) void checkIn(found);
    else { setQuery(""); setError(t("qr.unknown")); }
  };

  function nextMember() {
    setMember(undefined); setOutcome(undefined); setError(undefined); setQuery("");
    window.setTimeout(() => searchRef.current?.focus(), 0);
  }

  return (
    <section className="checkin">
      <PageHeader title={t("nav.checkIn")} subtitle={t("checkin.subtitle")} help={t("help.checkIn")} />
      {holiday ? <Alert tone="warn">{t("checkin.closedToday", { reason: holiday.reason })}</Alert> : null}

      {!member ? (
        <div className="panel checkin-find">
          <div className="paper-row">
            <PaperDateField isOwner={isOwner} onChange={setPaperAt} />
            {paperAt ? <p className="paper-note">{t("paper.checkinMode", { when: new Date(paperAt).toLocaleString(dateLocale(language), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) })}</p> : null}
          </div>
          <label className="search-box checkin-search">
            <Search size={20} aria-hidden="true" />
            <input ref={searchRef} type="search" autoFocus value={query} placeholder={t("checkin.searchPlaceholder")} aria-label={t("members.search")} onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                const scanned = memberIdFromQr(query);
                if (scanned) { e.preventDefault(); byQr(scanned); return; }
                if (matches[0]) { e.preventDefault(); void checkIn(matches[0]); }
              }} />
          </label>
          <button type="button" className="icon-button qr-scan-button" onClick={() => { setError(undefined); setScanning(true); }}><Camera size={16} aria-hidden="true" /> {t("qr.scan")}</button>
          {scanning ? <QrScanner onFound={byQr} onClose={() => setScanning(false)} /> : null}
          {error && !member ? <Alert tone="error">{error}</Alert> : null}
          {matches.length ? (
            <ul className="sell-matches">
              {matches.map((m) => (
                <li key={m.itemId}>
                  <button onClick={() => void checkIn(m)}>
                    <Photo fileId={m.photoFileId} name={m.fullName} size={40} />
                    <span><strong>{m.fullName}</strong><small>{m.memberNo} · {maskPhone(m.phone)}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : query.trim().length >= 2 ? <p className="muted-text">{t("members.noMatch.text")}</p> : <p className="muted-text">{t("checkin.hint")}</p>}
        </div>
      ) : (
        <div className={`panel checkin-result ${outcome ? `is-${outcome.result}` : ""}`} role="status" aria-live="polite">
          <Photo fileId={member.photoFileId} name={member.fullName} size={160} />
          <div className="checkin-who">
            <h2>{member.fullName}</h2>
            <p className="muted-text">{member.memberNo} · {maskPhone(member.phone)}</p>
            {outcome && roads.get(member.itemId) ? <RoadPill road={roads.get(member.itemId)!} /> : null}
          </div>
          {busy ? <p className="checkin-banner">{t("checkin.checking")}</p> : null}
          {error ? <Alert tone="error">{error}</Alert> : null}
          {outcome ? <OutcomeBanner outcome={outcome} time={time} date={date} /> : null}
          {outcome && outcome.due > 0 ? (
            <p className="checkin-due">{outcome.promisedDate ? t("checkin.due", { due: taka(outcome.due), date: date(outcome.promisedDate) }) : t("checkin.dueNoDate", { due: taka(outcome.due) })}</p>
          ) : null}
          {outcome?.outsideHours ? <p className="muted-text">{t("checkin.outsideHours", { opens: outcome.opensAt ?? "", closes: outcome.closesAt ?? "" })}</p> : null}
          <div className="form-actions">
            {outcome && (outcome.result === "blocked" || outcome.result === "grace") && outcome.reason !== "frozen" ? (
              <button className={outcome.result === "blocked" ? "primary-button" : "icon-button"} onClick={() => go(`/sell?member=${member.itemId}`)}>
                {outcome.reason === "no_pass" ? t("checkin.sell") : t("checkin.renew")}
              </button>
            ) : null}
            <button className={outcome?.result === "blocked" ? "icon-button" : "primary-button"} disabled={busy} onClick={nextMember} autoFocus>{t("checkin.next")}</button>
          </div>
        </div>
      )}

      <h2 className="payments-sub">{t("checkin.today", { count: cameIn })}</h2>
      {todays.length === 0 ? <p className="muted-text">{t("checkin.none")}</p> : (
        <ul className="checkin-list">
          {todays.map((c) => {
            const m = byMember.get(c.memberId);
            return (
              <li key={c.itemId}>
                <span className="tabular">{time(c.at)}</span>
                <span>{m?.fullName ?? "—"}</span>
                <span className={`pill ${c.result === "ok" ? "pill-good" : c.result === "grace" ? "pill-warn" : "pill-bad"}`}>{t(`checkin.result.${c.result}` as TranslationKey)}{c.backdated ? ` · ${t("paper.pill")}` : ""}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function OutcomeBanner({ outcome, time, date }: { outcome: Outcome; time: (iso: string) => string; date: (iso: string) => string }) {
  const { t } = useT();
  const until = outcome.endDate ? date(outcome.endDate) : "";
  if (outcome.result === "already") {
    return <p className="checkin-banner"><Clock size={28} aria-hidden="true" /> {t("checkin.already", { time: time(outcome.at) })}</p>;
  }
  if (outcome.result === "ok") {
    return (
      <div className="checkin-banner">
        <CheckCircle2 size={32} aria-hidden="true" />
        <div>
          <strong>{t("checkin.ok")}</strong>
          <p>{outcome.kind === "visits" ? t("checkin.okVisits", { pass: outcome.passName ?? "", left: outcome.visitsLeft ?? 0, date: until }) : t("checkin.okUntil", { pass: outcome.passName ?? "", date: until })}</p>
        </div>
      </div>
    );
  }
  if (outcome.result === "grace") {
    return (
      <div className="checkin-banner">
        <AlertTriangle size={32} aria-hidden="true" />
        <div>
          <strong>{t("checkin.grace")}</strong>
          <p>{t("checkin.graceText", { days: outcome.daysOver ?? 0, left: outcome.graceLeft ?? 0 })}</p>
        </div>
      </div>
    );
  }
  const text = outcome.reason === "expired"
    ? t("checkin.expired", { days: outcome.daysOver ?? 0, price: taka(outcome.renewPrice ?? 0) })
    : outcome.reason === "no_visits" ? t("checkin.noVisits", { pass: outcome.passName ?? "" })
    : outcome.reason === "frozen" ? t("checkin.frozen", { pass: outcome.passName ?? "", date: outcome.frozenUntil ? date(outcome.frozenUntil) : "" })
    : t("checkin.noPass");
  return (
    <div className="checkin-banner">
      <XCircle size={32} aria-hidden="true" />
      <div><strong>{t("checkin.blocked")}</strong><p>{text}</p></div>
    </div>
  );
}
