"use client";

import { useEffect, useState } from "react";
import { Wind, AlertTriangle, Clock, Snowflake, ArrowUpRight, RotateCw } from "lucide-react";
import DestinationMap from "@/components/ui/DestinationMap";
import CardScroller from "@/components/ui/CardScroller";
import type { ConditionSite, SiteWeather } from "@/types";
import { useMountainConditions } from "@/hooks/useMountainConditions";
import { compassPoint, describeWeatherCode, STALE_AFTER_MS } from "@/lib/weather";
import { format, type Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";

type ConditionsText = Dictionary["conditions"];

interface MountainConditionsProps {
  sites: ConditionSite[];
  locale: Locale;
  t: ConditionsText;
  mapText: Dictionary["map"];
}

/* ── Formatting ───────────────────────────────────────────────────
   The original cards were typeset with a real minus sign (U+2212) rather
   than a hyphen; live values keep that. */

function formatTemperature(celsius: number): string {
  const rounded = Math.round(celsius);
  return `${rounded < 0 ? "−" : ""}${Math.abs(rounded)}°C`;
}

/** Trims a trailing ".0" so whole centimetres read as "12 cm", not "12.0 cm". */
function formatCentimetres(cm: number): string {
  return `${Number(cm.toFixed(1))} cm`;
}

function formatRelative(fromMs: number, nowMs: number, t: ConditionsText): string {
  const minutes = Math.round((nowMs - fromMs) / 60_000);
  if (minutes < 1) return t.relative.justNow;
  if (minutes === 1) return t.relative.oneMinute;
  if (minutes < 60) return format(t.relative.minutes, { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours === 1) return t.relative.oneHour;
  if (hours < 24) return format(t.relative.hours, { count: hours });
  const days = Math.round(hours / 24);
  return days === 1 ? t.relative.oneDay : format(t.relative.days, { count: days });
}

/**
 * Clock time at the mountain. Only the site's UTC offset is known, not its
 * IANA zone, so the offset is added and the result read back in UTC.
 */
function formatLocalTime(epochMs: number, utcOffsetSeconds: number): string {
  return new Date(epochMs + utcOffsetSeconds * 1000).toISOString().slice(11, 16);
}

/* ── Card ─────────────────────────────────────────────────────────
   One shell for all three states, so a card never changes size or position
   as its data arrives. */

function CardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="condition-card flex-shrink-0 w-[85%] md:w-[calc(50%_-_0.375rem)] lg:w-[calc(33.333%_-_0.5rem)] bg-white/5 border border-white/10 p-6 lg:p-8 hover:bg-white/8 transition-colors duration-300">
      {children}
    </div>
  );
}

function StatRow({ icon, label, children }: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-t-accent flex-shrink-0 mt-0.5">{icon}</span>
      <div className="min-w-0">
        <p className="font-sans text-[10px] tracking-[0.14em] uppercase text-white/40 mb-0.5">{label}</p>
        {children}
      </div>
    </div>
  );
}

/** The avalanche block is identical in every state: it is editorial, not fetched. */
function AvalancheRow({ site, t }: { site: ConditionSite; t: ConditionsText }) {
  const { avalancheForecast: forecast } = site;
  if (!forecast) {
    return (
      <StatRow icon={<AlertTriangle size={14} strokeWidth={1.5} />} label={t.avalanche}>
        <p className="font-sans text-[13px] text-white/80">{t.noBulletin}</p>
        <p className="font-sans text-[11px] text-white/35 mt-0.5">{t.noBulletinHint}</p>
      </StatRow>
    );
  }
  return (
    <StatRow icon={<AlertTriangle size={14} strokeWidth={1.5} />} label={t.avalanche}>
      <a
        href={forecast.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 font-sans text-[13px] text-white/80 hover:text-t-accent transition-colors duration-200 group/av"
      >
        {forecast.service}
        <ArrowUpRight
          size={11}
          className="flex-shrink-0 group-hover/av:translate-x-0.5 group-hover/av:-translate-y-0.5 transition-transform duration-200"
        />
      </a>
      <p className="font-sans text-[11px] text-white/35 mt-0.5">
        {format(t.officialBulletin, { region: forecast.region })}
      </p>
    </StatRow>
  );
}

function CardHeader({ site, trailing, subtitle }: {
  site: ConditionSite;
  trailing: React.ReactNode;
  subtitle: React.ReactNode;
}) {
  return (
    <div className="mb-6">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-serif text-white text-[22px] font-medium">{site.location}</h3>
        {trailing}
      </div>
      <p className="font-sans text-[11px] text-white/35 mt-1">{subtitle}</p>
    </div>
  );
}

function SkeletonBar({ className }: { className: string }) {
  return <span className={`block bg-white/15 rounded-sm animate-pulse ${className}`} />;
}

function LoadingCard({ site, t }: { site: ConditionSite; t: ConditionsText }) {
  return (
    <CardShell>
      <CardHeader
        site={site}
        trailing={<SkeletonBar className="h-[22px] w-14 mt-1" />}
        subtitle={site.terrain}
      />
      <div className="space-y-3.5">
        <StatRow icon={<Snowflake size={14} strokeWidth={1.5} />} label={t.snow}>
          <SkeletonBar className="h-[13px] w-40 mt-1" />
          <SkeletonBar className="h-[13px] w-32 mt-1.5" />
        </StatRow>
        <StatRow icon={<Wind size={14} strokeWidth={1.5} />} label={t.wind}>
          <SkeletonBar className="h-[13px] w-24 mt-1" />
        </StatRow>
        <AvalancheRow site={site} t={t} />
      </div>
      <div className="flex items-center gap-1.5 mt-6 pt-5 border-t border-white/8">
        <Clock size={11} className="text-white/30" strokeWidth={1.5} />
        <p className="font-sans text-[10px] text-white/30 tracking-wide">{t.loading}</p>
      </div>
    </CardShell>
  );
}

function UnavailableCard({ site, t, onRetry }: {
  site: ConditionSite;
  t: ConditionsText;
  onRetry: () => void;
}) {
  return (
    <CardShell>
      <CardHeader
        site={site}
        trailing={<span className="font-sans text-[13px] text-white/30 mt-1.5">&mdash;</span>}
        subtitle={site.terrain}
      />
      <div className="space-y-3.5">
        <StatRow icon={<Snowflake size={14} strokeWidth={1.5} />} label={t.snow}>
          <p className="font-sans text-[13px] text-white/45">{t.noReading}</p>
        </StatRow>
        <StatRow icon={<Wind size={14} strokeWidth={1.5} />} label={t.wind}>
          <p className="font-sans text-[13px] text-white/45">{t.noReading}</p>
        </StatRow>
        <AvalancheRow site={site} t={t} />
      </div>
      <div className="flex items-center justify-between gap-3 mt-6 pt-5 border-t border-white/8">
        <p className="font-sans text-[10px] text-white/30 tracking-wide">
          {t.unavailable}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 font-sans text-[10px] tracking-[0.14em] uppercase text-white/50 hover:text-t-accent transition-colors duration-200"
        >
          <RotateCw size={11} strokeWidth={1.5} />
          {t.retry}
        </button>
      </div>
    </CardShell>
  );
}

function ReadyCard({ site, weather, now, locale, t }: {
  site: ConditionSite;
  weather: SiteWeather;
  now: number;
  locale: Locale;
  t: ConditionsText;
}) {
  const isStale = now - weather.observedAt > STALE_AFTER_MS;

  const recent = weather.recentSnowfallCm;
  const forecast = weather.forecastSnowfallCm;

  return (
    <CardShell>
      <CardHeader
        site={site}
        trailing={
          <span className="font-sans text-white text-[22px] font-light whitespace-nowrap">
            {formatTemperature(weather.temperatureC)}
          </span>
        }
        subtitle={`${describeWeatherCode(weather.weatherCode, locale)} · ${weather.elevationM} m · ${site.terrain}`}
      />

      <div className="space-y-3.5">
        {/* Modelled past and forecast future are labelled on their own lines —
            they are different claims and must not read as one figure. */}
        <StatRow icon={<Snowflake size={14} strokeWidth={1.5} />} label={t.snow}>
          <p className="font-sans text-[13px] text-white/80">
            {recent === null
              ? t.pastUnavailable
              : recent > 0
                ? format(t.pastSnow, { amount: formatCentimetres(recent) })
                : t.pastNone}
          </p>
          <p className="font-sans text-[13px] text-white/55 mt-0.5">
            {forecast === null
              ? t.nextUnavailable
              : forecast > 0
                ? format(t.nextSnow, { amount: formatCentimetres(forecast) })
                : t.nextNone}
          </p>
        </StatRow>

        <StatRow icon={<Wind size={14} strokeWidth={1.5} />} label={t.wind}>
          <p className="font-sans text-[13px] text-white/80">
            {Math.round(weather.windSpeedKmh)} km/h {compassPoint(weather.windDirectionDeg, locale)}
          </p>
        </StatRow>

        <AvalancheRow site={site} t={t} />
      </div>

      <div className="flex items-center gap-1.5 mt-6 pt-5 border-t border-white/8">
        <Clock size={11} className="text-white/30 flex-shrink-0" strokeWidth={1.5} />
        <p className="font-sans text-[10px] text-white/30 tracking-wide">
          {format(t.localTime, {
            time: formatLocalTime(weather.observedAt, weather.utcOffsetSeconds),
          })}
          {" · "}
          {formatRelative(weather.observedAt, now, t)}
        </p>
        {isStale && (
          <span className="font-sans text-[9px] tracking-[0.14em] uppercase text-amber-400 border border-amber-400/40 px-1.5 py-0.5 ml-auto flex-shrink-0">
            {t.delayed}
          </span>
        )}
      </div>
    </CardShell>
  );
}

/* ── Section ──────────────────────────────────────────────────────── */

export default function MountainConditions({
  sites,
  locale,
  t,
  mapText,
}: MountainConditionsProps) {
  const { status, weather, retry } = useMountainConditions(sites);

  // Relative timestamps and the staleness badge are time-dependent, so the
  // section re-renders each minute. Cards only reach the `ready` branch after
  // mount, so this never participates in hydration.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="section-invert invert-tone-a bg-t-dark py-14 lg:py-20">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        {/* Section header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-12">
          <div className="anim-fade-left">
            <p className="font-sans text-[10px] tracking-[0.24em] uppercase text-t-accent mb-4">
              {t.eyebrow}
            </p>
            <h2 className="font-serif font-medium text-white leading-[1.1]"
                style={{ fontSize: "clamp(32px, 3vw, 46px)" }}>
              {t.heading}
            </h2>
          </div>
          <div className="font-sans text-[12px] text-white/35 tracking-wide lg:text-right anim-fade-right">
            <p>
              {t.liveDataPrefix} &mdash;{" "}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-white/65 transition-colors duration-200"
              >
                {t.attribution}
              </a>
              {", "}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-white/65 transition-colors duration-200"
              >
                {t.licence}
              </a>
            </p>
            <p className="mt-1 text-white/30">
              {t.disclaimer}
            </p>
          </div>
        </div>

        {/* Cards */}
        <CardScroller
          ariaLabel={t.scrollerLabel}
          ariaLabelBack={t.scrollerLabelBack}
          gapClassName="gap-3"
          stepByCard
          controlClassName="bg-white/15 text-white hover:bg-t-accent"
        >
          {sites.map((site) => {
            const reading = weather[site.id];
            if (status === "loading") return <LoadingCard key={site.id} site={site} t={t} />;
            if (!reading) {
              return <UnavailableCard key={site.id} site={site} t={t} onRetry={retry} />;
            }
            return (
              <ReadyCard
                key={site.id}
                site={site}
                weather={reading}
                now={now}
                locale={locale}
                t={t}
              />
            );
          })}
        </CardScroller>

        {/* Where those sites are — a hand-drawn globe, not a live map service. */}
        <div className="mt-3">
          <DestinationMap sites={sites} t={mapText} />
        </div>
      </div>
    </section>
  );
}
