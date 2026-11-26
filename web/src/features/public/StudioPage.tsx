import { Activity, CalendarDays, MapPin, Phone, Ticket } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { recordStore } from "../../lib/blocks/records";
import { useT } from "../../lib/i18n/LocalizationProvider";
import { dateLocale } from "../../lib/i18n/format";
import { LanguageSwitcher } from "../../app/layout/LanguageSwitcher";
import { taka } from "../sell/saleRules";
import type { ClassSession, ClassType, PassType, Studio } from "../studio/model";
import { JoinForm } from "./JoinForm";
import { passesOnSale, upcomingClasses } from "./studioPageRules";
import type { PageClass } from "./studioPageRules";

// FR-COM-04: these four tables can be read without login (Blocks "Public" read). Nothing else is read here.
const studios = recordStore<Studio & { isActive: boolean }>("Studio", "Studios", ["name", "primaryColor", "logoUrl", "phone", "address", "isActive"]);
const kinds = recordStore<ClassType>("ClassType", "ClassTypes", ["name", "color"]);
const sessions = recordStore<ClassSession>("ClassSession", "ClassSessions", ["classTypeId", "startAt", "endAt", "status"]);
const passes = recordStore<PassType>("PassType", "PassTypes", ["name", "kind", "durationDays", "visits", "price", "isActive"]);

async function loadPage(studioId: string) {
  const studio = (await studios.listAll(studioId))[0];
  if (!studio || studio.isActive === false) return null;
  const [k, s, p] = await Promise.all([kinds.listAll(studioId), sessions.listAll(studioId), passes.listAll(studioId)]);
  const now = Date.now();
  return { studio, classes: upcomingClasses(s, k, now), passes: passesOnSale(p) };
}

/**
 * A studio's own page, open without login (FR-COM-04): its colour, logo, the next 7 days of
 * classes and its prices. Only this studio is shown; no other studio is listed or advertised.
 */
export function StudioPage({ studioId }: { studioId: string }) {
  const { t, language } = useT();
  const page = useQuery({ queryKey: ["studio-page", studioId], queryFn: () => loadPage(studioId), retry: 1 });
  const data = page.data;
  const color = data?.studio.primaryColor || "#0d7a62";
  const day = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(language), { weekday: "long", day: "numeric", month: "long" });
  const time = (iso: string) => new Date(iso).toLocaleTimeString(dateLocale(language), { hour: "numeric", minute: "2-digit" });
  const byDay = new Map<string, PageClass[]>();
  for (const c of data?.classes ?? []) {
    const key = new Date(c.startAt).toDateString();
    byDay.set(key, [...(byDay.get(key) ?? []), c]);
  }

  return (
    <div className="studio-page" style={{ ["--studio-color" as string]: color }}>
      <header className="studio-page-head">
        <div className="studio-page-brand">
          {data?.studio.logoUrl ? <img className="studio-page-logo" src={data.studio.logoUrl} alt="" /> : <span className="studio-page-logo studio-page-mark"><Activity size={22} aria-hidden="true" /></span>}
          <h1>{data?.studio.name ?? ""}</h1>
        </div>
        <LanguageSwitcher />
      </header>

      <main className="studio-page-main">
        {page.isLoading ? <p className="muted-text">{t("ui.loading")}</p> : null}
        {page.isError || data === null ? <p className="muted-text studio-page-missing">{t("studioPage.notFound")}</p> : null}
        {data ? (
          <>
            {data.studio.phone || data.studio.address ? (
              <p className="studio-page-contact">
                {data.studio.phone ? <a href={`tel:${data.studio.phone}`}><Phone size={15} aria-hidden="true" /> {data.studio.phone}</a> : null}
                {data.studio.address ? <span><MapPin size={15} aria-hidden="true" /> {data.studio.address}</span> : null}
              </p>
            ) : null}

            <section className="studio-page-section studio-page-schedule">
              <h2><CalendarDays size={18} aria-hidden="true" /> {t("studioPage.schedule")}</h2>
              {data.classes.length === 0 ? <p className="muted-text">{t("studioPage.noClasses")}</p> : [...byDay.entries()].map(([key, list]) => (
                <div key={key} className="studio-page-day">
                  <h3>{day(list[0]!.startAt)}</h3>
                  <ul>
                    {list.map((c) => (
                      <li key={c.startAt + c.name} style={{ borderLeftColor: c.color || color }}>
                        <span className="tabular">{time(c.startAt)}–{time(c.endAt)}</span> <strong>{c.name}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>

            <section className="studio-page-section studio-page-prices">
              <h2><Ticket size={18} aria-hidden="true" /> {t("studioPage.prices")}</h2>
              {data.passes.length === 0 ? <p className="muted-text">{t("studioPage.noPasses")}</p> : (
                <ul>
                  {data.passes.map((p) => (
                    <li key={p.name}>
                      <span><strong>{p.name}</strong> <small className="muted-text">{p.kind === "visits" ? t("studioPage.visits", { count: p.visits, days: p.durationDays }) : t("studioPage.days", { days: p.durationDays })}</small></span>
                      <b className="tabular">{taka(p.price)}</b>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <JoinForm studioId={studioId} />
          </>
        ) : null}
      </main>
    </div>
  );
}
