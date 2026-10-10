"use client";

import { useEffect, useState } from "react";
import { Wind, AlertTriangle, Clock, Snowflake, ArrowUpRight, RotateCw } from "lucide-react";
import DestinationMap from "@/components/ui/DestinationMap";
import type { ConditionSite, SiteWeather } from "@/types";
import { useMountainConditions } from "@/hooks/useMountainConditions";
import { compassPoint, describeWeatherCode, STALE_AFTER_MS } from "@/lib/weather";

interface MountainConditionsProps {
  sites: ConditionSite[];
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

function formatRelative(fromMs: number, nowMs: number): string {
  const minutes = Math.round((nowMs - fromMs) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes === 1) return "1 minute ago";
  if (minutes < 60) return `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (hours === 1) return "1 hour ago";
  if (hours < 24) return `${hours} hours ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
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
    <div className="condition-card flex-1 min-w-[260px] bg-white/5 border border-white/10 p-6 lg:p-8 hover:bg-white/8 transition-colors duration-300">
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
function AvalancheRow({ site }: { site: ConditionSite }) {
  const { avalancheForecast: forecast } = site;
  return (
    <StatRow icon={<AlertTriangle size={14} strokeWidth={1.5} />} label="Avalanche">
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
        Official bulletin &mdash; {forecast.region}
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

function LoadingCard({ site }: { site: ConditionSite }) {
  return (
    <CardShell>
      <CardHeader
        site={site}
        trailing={<SkeletonBar className="h-[22px] w-14 mt-1" />}
        subtitle={site.terrain}
      />
      <div className="space-y-3.5">
        <StatRow icon={<Snowflake size={14} strokeWidth={1.5} />} label="Snow">
          <SkeletonBar className="h-[13px] w-40 mt-1" />
          <SkeletonBar className="h-[13px] w-32 mt-1.5" />
        </StatRow>
        <StatRow icon={<Wind size={14} strokeWidth={1.5} />} label="Wind">
          <SkeletonBar className="h-[13px] w-24 mt-1" />
        </StatRow>
        <AvalancheRow site={site} />
      </div>
      <div className="flex items-center gap-1.5 mt-6 pt-5 border-t border-white/8">
        <Clock size={11} className="text-white/30" strokeWidth={1.5} />
        <p className="font-sans text-[10px] text-white/30 tracking-wide">Loading live conditions&hellip;</p>
      </div>
    </CardShell>
  );
}

function UnavailableCard({ site, onRetry }: { site: ConditionSite; onRetry: () => void }) {
  return (
    <CardShell>
      <CardHeader
        site={site}
        trailing={<span className="font-sans text-[13px] text-white/30 mt-1.5">&mdash;</span>}
        subtitle={site.terrain}
      />
      <div className="space-y-3.5">
        <StatRow icon={<Snowflake size={14} strokeWidth={1.5} />} label="Snow">
          <p className="font-sans text-[13px] text-white/45">No reading available</p>
        </StatRow>
        <StatRow icon={<Wind size={14} strokeWidth={1.5} />} label="Wind">
          <p className="font-sans text-[13px] text-white/45">No reading available</p>
        </StatRow>
        <AvalancheRow site={site} />
      </div>
      <div className="flex items-center justify-between gap-3 mt-6 pt-5 border-t border-white/8">
        <p className="font-sans text-[10px] text-white/30 tracking-wide">
          Live conditions unavailable
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 font-sans text-[10px] tracking-[0.14em] uppercase text-white/50 hover:text-t-accent transition-colors duration-200"
        >
          <RotateCw size={11} strokeWidth={1.5} />
          Retry
        </button>
      </div>
    </CardShell>
  );
}

function ReadyCard({ site, weather, now }: {
  site: ConditionSite;
  weather: SiteWeather;
  now: number;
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
        subtitle={`${describeWeatherCode(weather.weatherCode)} · ${weather.elevationM} m · ${site.terrain}`}
      />

      <div className="space-y-3.5">
        {/* Modelled past and forecast future are labelled on their own lines —
            they are different claims and must not read as one figure. */}
        <StatRow icon={<Snowflake size={14} strokeWidth={1.5} />} label="Snow">
          <p className="font-sans text-[13px] text-white/80">
            {recent === null
              ? "Last 24 h unavailable"
              : recent > 0
                ? `${formatCentimetres(recent)} modelled, last 24 h`
                : "No snow modelled, last 24 h"}
          </p>
          <p className="font-sans text-[13px] text-white/55 mt-0.5">
            {forecast === null
              ? "Next 24 h unavailable"
              : forecast > 0
                ? `${formatCentimetres(forecast)} forecast, next 24 h`
                : "None forecast, next 24 h"}
          </p>
        </StatRow>

        <StatRow icon={<Wind size={14} strokeWidth={1.5} />} label="Wind">
          <p className="font-sans text-[13px] text-white/80">
            {Math.round(weather.windSpeedKmh)} km/h {compassPoint(weather.windDirectionDeg)}
          </p>
        </StatRow>

        <AvalancheRow site={site} />
      </div>

      <div className="flex items-center gap-1.5 mt-6 pt-5 border-t border-white/8">
        <Clock size={11} className="text-white/30 flex-shrink-0" strokeWidth={1.5} />
        <p className="font-sans text-[10px] text-white/30 tracking-wide">
          {formatLocalTime(weather.observedAt, weather.utcOffsetSeconds)} local
          {" · "}
          {formatRelative(weather.observedAt, now)}
        </p>
        {isStale && (
          <span className="font-sans text-[9px] tracking-[0.14em] uppercase text-amber-400 border border-amber-400/40 px-1.5 py-0.5 ml-auto flex-shrink-0">
            Delayed
          </span>
        )}
      </div>
    </CardShell>
  );
}

/* ── Section ──────────────────────────────────────────────────────── */

export default function MountainConditions({ sites }: MountainConditionsProps) {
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
              Mountain Conditions
            </p>
            <h2 className="font-serif font-medium text-white leading-[1.1]"
                style={{ fontSize: "clamp(32px, 3vw, 46px)" }}>
              Current Conditions
            </h2>
          </div>
          <div className="font-sans text-[12px] text-white/35 tracking-wide lg:text-right anim-fade-right">
            <p>
              Live weather model data &mdash;{" "}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-white/65 transition-colors duration-200"
              >
                Weather data by Open-Meteo.com
              </a>
              {", "}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-white/65 transition-colors duration-200"
              >
                CC BY 4.0
              </a>
            </p>
            <p className="mt-1 text-white/30">
              A forecast model, not a snowpack observation. Always check the
              avalanche bulletin before you go.
            </p>
          </div>
        </div>

        {/* Cards */}
        <div className="flex flex-col md:flex-row gap-3">
          {sites.map((site) => {
            const reading = weather[site.id];
            if (status === "loading") return <LoadingCard key={site.id} site={site} />;
            if (!reading) return <UnavailableCard key={site.id} site={site} onRetry={retry} />;
            return <ReadyCard key={site.id} site={site} weather={reading} now={now} />;
          })}
        </div>

        {/* Where those sites are — a hand-drawn globe, not a live map service. */}
        <div className="mt-3">
          <DestinationMap sites={sites} />
        </div>
      </div>
    </section>
  );
}
