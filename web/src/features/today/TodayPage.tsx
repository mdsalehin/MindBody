import type { MouseEvent } from "react";
import { userDisplayName, useCurrentUser } from "../profile/useCurrentUser";
import { useMyStudio } from "../../lib/studio/StudioProvider";
import { HelpButton } from "../../shared/ui/HelpButton";
import { useRecords } from "../studio/model";
import { useAutoRun } from "./useAutoRun";
import { isSetupDone } from "../setup/setupProgress";
import { hasAnyRole } from "../../lib/auth/roles";
import { MessagesPanel } from "./MessagesPanel";
import { TodayNumbers } from "./TodayNumbers";
import { AtRiskPanel } from "./AtRiskPanel";
import { FollowUpsPanel } from "./FollowUpsPanel";
import { DriftingPanel } from "./DriftingPanel";
import { useAppRoles } from "../../lib/auth/useAppRoles";
import type { AppRole } from "../../lib/auth/roles";
import { useT } from "../../lib/i18n/LocalizationProvider";
import type { TranslationKey } from "../../lib/i18n/dictionary";
import { dateLocale } from "../../lib/i18n/format";

function go(path: string) {
  return (event: MouseEvent) => {
    event.preventDefault();
    window.history.pushState({}, "", path);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };
}

type Action = { href: string; key: "checkIn" | "sell" | "addMember" | "members" | "schedule" | "studios" };

// Up to three big actions per role (FR-EASY-01). The first is the main one.
function actionsFor(roles: readonly AppRole[]): Action[] {
  if (hasAnyRole(roles, ["owner"])) return [{ href: "/check-in", key: "checkIn" }, { href: "/sell", key: "sell" }, { href: "/members", key: "addMember" }];
  if (hasAnyRole(roles, ["frontdesk"])) return [{ href: "/check-in", key: "checkIn" }, { href: "/sell", key: "sell" }, { href: "/members", key: "members" }];
  if (hasAnyRole(roles, ["instructor"])) return [{ href: "/schedule", key: "schedule" }, { href: "/members", key: "members" }];
  return [{ href: "/admin/studios", key: "studios" }];
}

const ROLE_LABEL: Record<AppRole, TranslationKey> = { "platform-admin": "role.platformAdmin", owner: "role.owner", frontdesk: "role.frontdesk", instructor: "role.instructor", member: "role.member" };

export function TodayPage() {
  const { t, language } = useT();
  const { roles } = useAppRoles();
  const profile = useCurrentUser().data?.data;
  // The studio's own name for the person (their staff row) comes first; a platform admin has none.
  const studio = useMyStudio();
  const date = new Date().toLocaleDateString(dateLocale(language), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const roleNames = roles.map((role) => t(ROLE_LABEL[role])).join(", ");
  const isOwner = hasAnyRole(roles, ["owner"]);
  useAutoRun(hasAnyRole(roles, ["owner", "frontdesk"]), studio?.studioId);
  const studioRows = useRecords("studio");
  const branchRows = useRecords("location");
  const roomRows = useRecords("room");
  const needsSetup = isOwner && !studioRows.isLoading && !branchRows.isLoading && !roomRows.isLoading
    && !isSetupDone(studioRows.data?.[0], branchRows.data ?? [], roomRows.data ?? []);

  return (
    <section className="today">
      <header className="today-head">
        <div className="page-title-row">
          <h1>{t("today.greeting", { name: studio?.fullName || userDisplayName(profile) })}</h1>
          <HelpButton text={t("help.today")} />
        </div>
        <p className="muted-text">{studio ? t("today.roleLine", { studio: studio.studioName, date, role: roleNames }) : `${date} · ${roleNames}`}</p>
      </header>
      {needsSetup ? (
        <div className="panel today-wizard">
          <h2>{t("today.wizardCard.title")}</h2>
          <p>{t("today.wizardCard.text")}</p>
          <a className="primary-button" href="/setup/wizard" onClick={go("/setup/wizard")}>{t("today.wizardCard.open")} →</a>
        </div>
      ) : null}
      <div className="today-actions">
        {actionsFor(roles).map((action, index) => (
          <a key={action.key} href={action.href} onClick={go(action.href)} className={index === 0 ? "action-tile action-tile-main" : "action-tile"}>
            <b>{t(`today.action.${action.key}.title` as TranslationKey)}</b>
            <span>{t(`today.action.${action.key}.hint` as TranslationKey)}</span>
          </a>
        ))}
      </div>
      {isOwner && !needsSetup ? (
        <div className="panel today-setup">
          <h2>{t("today.setupCard.title")}</h2>
          <p className="muted-text">{t("today.setupCard.text")}</p>
          <a className="icon-button start-link" href="/setup/start" onClick={go("/setup/start")}>{t("today.setupCard.open")} →</a>
        </div>
      ) : null}
      {isOwner ? <MessagesPanel /> : null}
      {hasAnyRole(roles, ["owner", "frontdesk"]) && studio ? <TodayNumbers isOwner={isOwner} /> : null}
      {hasAnyRole(roles, ["owner", "frontdesk"]) && studio ? <FollowUpsPanel /> : null}
      {hasAnyRole(roles, ["owner", "frontdesk"]) && studio ? <AtRiskPanel showPhone /> : null}
      {isOwner && studio ? <DriftingPanel /> : null}
    </section>
  );
}
