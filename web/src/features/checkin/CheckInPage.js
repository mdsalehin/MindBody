import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AlertTriangle, Camera, CheckCircle2, Clock, Search, XCircle } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Alert } from "../../shared/ui/Alert";
import { Photo } from "../../shared/ui/Photo";
import { byId, useRecords, useStudioId } from "../studio/model";
import { callFunction, COUNTER_FUNCTION_ID, FunctionError } from "../../lib/blocks/functions";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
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
function go(path) {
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
    const searchRef = useRef(null);
    const allMembers = useRecords("member").data;
    const members = useMemo(() => (allMembers ?? []).filter((m) => m.status !== "archived"), [allMembers]);
    const byMember = byId(allMembers);
    const checkIns = useRecords("checkIn").data ?? [];
    const today = toDateInput(new Date());
    const holiday = (useRecords("holiday").data ?? []).find((h) => h.date === today && !h.isArchived);
    const [query, setQuery] = useState("");
    const [member, setMember] = useState();
    const [outcome, setOutcome] = useState();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState();
    const [paperAt, setPaperAt] = useState();
    const [scanning, setScanning] = useState(false);
    const roads = useRoads();
    const isOwner = hasAnyRole(useAppRoles().roles, ["owner"]);
    const matches = useMemo(() => (query.trim().length >= 2 ? members.filter((m) => matchesSearch(m, query)).slice(0, 8) : []), [members, query]);
    const todays = checkIns.filter((c) => toDateInput(new Date(c.at)) === today).sort((a, b) => b.at.localeCompare(a.at));
    const cameIn = todays.filter((c) => c.result !== "blocked").length;
    const time = (iso) => new Date(iso).toLocaleTimeString(dateLocale(language), { hour: "numeric", minute: "2-digit" });
    const date = (iso) => new Date(iso).toLocaleDateString(dateLocale(language), { day: "numeric", month: "short", year: "numeric" });
    async function checkIn(next) {
        setMember(next);
        setOutcome(undefined);
        setError(undefined);
        setBusy(true);
        try {
            setOutcome(await callFunction(COUNTER_FUNCTION_ID, "checkin", { memberId: next.itemId, at: paperAt }));
            await queryClient.invalidateQueries({ queryKey: ["records", studioId] });
        }
        catch (caught) {
            const code = caught instanceof FunctionError ? caught.code : "";
            const paperErrors = { future_date: "paper.error.future", backdate_owner_only: "paper.error.ownerOnly", too_old: "paper.error.tooOld", bad_date: "paper.error.bad" };
            if (paperErrors[code]) {
                setError(t(paperErrors[code]));
                return;
            }
            setError(code === "holiday" ? t("checkin.error.holiday") : code === "network" ? t("staff.error.network") : code === "pending" ? t("ui.error.pending") : t("staff.error.unknown"));
        }
        finally {
            setBusy(false);
        }
    }
    // A QR card, from the camera or a USB scanner typing into the search box (FR-CHK-01).
    const byQr = (memberId) => {
        setScanning(false);
        const found = members.find((m) => m.itemId === memberId);
        if (found)
            void checkIn(found);
        else {
            setQuery("");
            setError(t("qr.unknown"));
        }
    };
    function nextMember() {
        setMember(undefined);
        setOutcome(undefined);
        setError(undefined);
        setQuery("");
        window.setTimeout(() => searchRef.current?.focus(), 0);
    }
    return (_jsxs("section", { className: "checkin", children: [_jsx(PageHeader, { title: t("nav.checkIn"), subtitle: t("checkin.subtitle"), help: t("help.checkIn") }), holiday ? _jsx(Alert, { tone: "warn", children: t("checkin.closedToday", { reason: holiday.reason }) }) : null, !member ? (_jsxs("div", { className: "panel checkin-find", children: [_jsxs("div", { className: "paper-row", children: [_jsx(PaperDateField, { isOwner: isOwner, onChange: setPaperAt }), paperAt ? _jsx("p", { className: "paper-note", children: t("paper.checkinMode", { when: new Date(paperAt).toLocaleString(dateLocale(language), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) }) }) : null] }), _jsxs("label", { className: "search-box checkin-search", children: [_jsx(Search, { size: 20, "aria-hidden": "true" }), _jsx("input", { ref: searchRef, type: "search", autoFocus: true, value: query, placeholder: t("checkin.searchPlaceholder"), "aria-label": t("members.search"), onChange: (e) => setQuery(e.target.value), onKeyDown: (e) => {
                                    if (e.key !== "Enter")
                                        return;
                                    const scanned = memberIdFromQr(query);
                                    if (scanned) {
                                        e.preventDefault();
                                        byQr(scanned);
                                        return;
                                    }
                                    if (matches[0]) {
                                        e.preventDefault();
                                        void checkIn(matches[0]);
                                    }
                                } })] }), _jsxs("button", { type: "button", className: "icon-button qr-scan-button", onClick: () => { setError(undefined); setScanning(true); }, children: [_jsx(Camera, { size: 16, "aria-hidden": "true" }), " ", t("qr.scan")] }), scanning ? _jsx(QrScanner, { onFound: byQr, onClose: () => setScanning(false) }) : null, error && !member ? _jsx(Alert, { tone: "error", children: error }) : null, matches.length ? (_jsx("ul", { className: "sell-matches", children: matches.map((m) => (_jsx("li", { children: _jsxs("button", { onClick: () => void checkIn(m), children: [_jsx(Photo, { fileId: m.photoFileId, name: m.fullName, size: 40 }), _jsxs("span", { children: [_jsx("strong", { children: m.fullName }), _jsxs("small", { children: [m.memberNo, " \u00B7 ", maskPhone(m.phone)] })] })] }) }, m.itemId))) })) : query.trim().length >= 2 ? _jsx("p", { className: "muted-text", children: t("members.noMatch.text") }) : _jsx("p", { className: "muted-text", children: t("checkin.hint") })] })) : (_jsxs("div", { className: `panel checkin-result ${outcome ? `is-${outcome.result}` : ""}`, role: "status", "aria-live": "polite", children: [_jsx(Photo, { fileId: member.photoFileId, name: member.fullName, size: 160 }), _jsxs("div", { className: "checkin-who", children: [_jsx("h2", { children: member.fullName }), _jsxs("p", { className: "muted-text", children: [member.memberNo, " \u00B7 ", maskPhone(member.phone)] }), outcome && roads.get(member.itemId) ? _jsx(RoadPill, { road: roads.get(member.itemId) }) : null] }), busy ? _jsx("p", { className: "checkin-banner", children: t("checkin.checking") }) : null, error ? _jsx(Alert, { tone: "error", children: error }) : null, outcome ? _jsx(OutcomeBanner, { outcome: outcome, time: time, date: date }) : null, outcome && outcome.due > 0 ? (_jsx("p", { className: "checkin-due", children: outcome.promisedDate ? t("checkin.due", { due: taka(outcome.due), date: date(outcome.promisedDate) }) : t("checkin.dueNoDate", { due: taka(outcome.due) }) })) : null, outcome?.outsideHours ? _jsx("p", { className: "muted-text", children: t("checkin.outsideHours", { opens: outcome.opensAt ?? "", closes: outcome.closesAt ?? "" }) }) : null, _jsxs("div", { className: "form-actions", children: [outcome && (outcome.result === "blocked" || outcome.result === "grace") && outcome.reason !== "frozen" ? (_jsx("button", { className: outcome.result === "blocked" ? "primary-button" : "icon-button", onClick: () => go(`/sell?member=${member.itemId}`), children: outcome.reason === "no_pass" ? t("checkin.sell") : t("checkin.renew") })) : null, _jsx("button", { className: outcome?.result === "blocked" ? "icon-button" : "primary-button", disabled: busy, onClick: nextMember, autoFocus: true, children: t("checkin.next") })] })] })), _jsx("h2", { className: "payments-sub", children: t("checkin.today", { count: cameIn }) }), todays.length === 0 ? _jsx("p", { className: "muted-text", children: t("checkin.none") }) : (_jsx("ul", { className: "checkin-list", children: todays.map((c) => {
                    const m = byMember.get(c.memberId);
                    return (_jsxs("li", { children: [_jsx("span", { className: "tabular", children: time(c.at) }), _jsx("span", { children: m?.fullName ?? "—" }), _jsxs("span", { className: `pill ${c.result === "ok" ? "pill-good" : c.result === "grace" ? "pill-warn" : "pill-bad"}`, children: [t(`checkin.result.${c.result}`), c.backdated ? ` · ${t("paper.pill")}` : ""] })] }, c.itemId));
                }) }))] }));
}
function OutcomeBanner({ outcome, time, date }) {
    const { t } = useT();
    const until = outcome.endDate ? date(outcome.endDate) : "";
    if (outcome.result === "already") {
        return _jsxs("p", { className: "checkin-banner", children: [_jsx(Clock, { size: 28, "aria-hidden": "true" }), " ", t("checkin.already", { time: time(outcome.at) })] });
    }
    if (outcome.result === "ok") {
        return (_jsxs("div", { className: "checkin-banner", children: [_jsx(CheckCircle2, { size: 32, "aria-hidden": "true" }), _jsxs("div", { children: [_jsx("strong", { children: t("checkin.ok") }), _jsx("p", { children: outcome.kind === "visits" ? t("checkin.okVisits", { pass: outcome.passName ?? "", left: outcome.visitsLeft ?? 0, date: until }) : t("checkin.okUntil", { pass: outcome.passName ?? "", date: until }) })] })] }));
    }
    if (outcome.result === "grace") {
        return (_jsxs("div", { className: "checkin-banner", children: [_jsx(AlertTriangle, { size: 32, "aria-hidden": "true" }), _jsxs("div", { children: [_jsx("strong", { children: t("checkin.grace") }), _jsx("p", { children: t("checkin.graceText", { days: outcome.daysOver ?? 0, left: outcome.graceLeft ?? 0 }) })] })] }));
    }
    const text = outcome.reason === "expired"
        ? t("checkin.expired", { days: outcome.daysOver ?? 0, price: taka(outcome.renewPrice ?? 0) })
        : outcome.reason === "no_visits" ? t("checkin.noVisits", { pass: outcome.passName ?? "" })
            : outcome.reason === "frozen" ? t("checkin.frozen", { pass: outcome.passName ?? "", date: outcome.frozenUntil ? date(outcome.frozenUntil) : "" })
                : t("checkin.noPass");
    return (_jsxs("div", { className: "checkin-banner", children: [_jsx(XCircle, { size: 32, "aria-hidden": "true" }), _jsxs("div", { children: [_jsx("strong", { children: t("checkin.blocked") }), _jsx("p", { children: text })] })] }));
}
