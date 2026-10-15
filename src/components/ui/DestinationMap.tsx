"use client";

/*
 * Spinning destination globe.
 *
 * Real coastlines, drawn entirely offline: `data/worldOutline.ts` holds the
 * Natural Earth 1:110m land outline (public domain) as raw lon/lat rings, and
 * `lib/globeProjection.ts` re-projects them every frame. No map library, no
 * tile service, no API key and no network request — it works offline.
 *
 * It idles with a slow rotation, can be dragged, and swings round to centre a
 * region when one is picked. Rotation never passes through React state: the
 * frame loop writes the path `d` and the marker transforms straight onto the
 * DOM through refs, so spinning costs no re-render. React re-renders only when
 * the selected region changes. Measured cost of a frame's reprojection is
 * about 1ms, roughly 6% of the 60fps budget.
 *
 * The first paint is rendered from INITIAL_* below — a module constant, so the
 * server and the client agree and the globe is visible before JS runs.
 *
 * Theming note: this sits inside `.section-invert`, which flips the section to
 * a light bed in day mode by remapping `text-white/N` utilities. SVG
 * `fill`/`stroke` are NOT covered by that remap, so every fill and stroke here
 * is `currentColor` driven by one of those remapped classes. Hard-coded white
 * would disappear against the day-mode background.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { mapRegions } from "@/data/destinations";
import { GLOBE, LAND_RINGS } from "@/data/worldOutline";
import {
  graticulePath,
  landPath,
  projectLonLat,
  toUnitVectors,
  viewBasis,
} from "@/lib/globeProjection";
import type { ConditionSite } from "@/types";
import { format, type Dictionary } from "@/i18n";

interface DestinationMapProps {
  /** Reused from the section above, to mark which regions have a report. */
  sites: ConditionSite[];
  t: Dictionary["map"];
}

/** Converted once for the whole module — a frame then costs only arithmetic. */
const RING_VECTORS = toUnitVectors(LAND_RINGS);

/** Degrees of rotation per second while idling. */
const SPIN_RATE = 4;
/** How long the globe holds still after swinging to a region. */
const HOLD_AFTER_SELECT_MS = 2600;
const TWEEN_MS = 900;
/** Tilt limit, so the globe never rolls past its poles. */
const MAX_TILT = 72;
/** Pointer travel (px) past which a drag is not also treated as a click. */
const DRAG_SLOP = 4;

const DEFAULT_REGION =
  mapRegions.find((r) => r.destinations.length > 0) ?? mapRegions[0];

const INITIAL_LON = DEFAULT_REGION?.lon ?? 0;
const INITIAL_LAT = Math.max(-MAX_TILT, Math.min(MAX_TILT, DEFAULT_REGION?.lat ?? 0));
const INITIAL_BASIS = viewBasis(INITIAL_LON, INITIAL_LAT);
const INITIAL_LAND = landPath(RING_VECTORS, INITIAL_BASIS, GLOBE);
const INITIAL_GRATICULE = graticulePath(INITIAL_BASIS, GLOBE);

type Cardinal = Dictionary["map"]["cardinal"];

const formatLat = (lat: number, c: Cardinal) =>
  `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? c.north : c.south}`;
const formatLon = (lon: number, c: Cardinal) =>
  `${Math.abs(lon).toFixed(1)}°${lon >= 0 ? c.east : c.west}`;

/** Shortest signed way round from a to b, so a tween never takes the long road. */
function shortestDelta(from: number, to: number) {
  let d = (to - from) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export default function DestinationMap({ sites, t }: DestinationMapProps) {
  /* `mapRegions` carries the English name as a fallback; the translated one is
     looked up by region id. */
  const regionLabel = (id: string, fallback: string) =>
    t.regions[id as keyof Dictionary["map"]["regions"]] ?? fallback;
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_REGION?.id ?? "");
  const clipId = `globe-clip-${useId().replace(/:/g, "")}`;

  const svgRef = useRef<SVGSVGElement | null>(null);
  const landRef = useRef<SVGPathElement | null>(null);
  const graticuleRef = useRef<SVGPathElement | null>(null);
  const markerRefs = useRef(new Map<string, SVGGElement | null>());
  const labelRefs = useRef(new Map<string, SVGTextElement | null>());

  // Live rotation and interaction state. Deliberately refs: the frame loop
  // mutates these 60 times a second and must not re-render the tree.
  const rotation = useRef({ lon: INITIAL_LON, lat: INITIAL_LAT });
  const drag = useRef<{ active: boolean; moved: number; x: number; y: number }>({
    active: false, moved: 0, x: 0, y: 0,
  });
  const hovering = useRef(false);
  const holdUntil = useRef(0);
  const tween = useRef<
    { fromLon: number; fromLat: number; dLon: number; dLat: number; start: number } | null
  >(null);
  const reducedMotion = useRef(false);

  const selected = mapRegions.find((r) => r.id === selectedId) ?? DEFAULT_REGION;
  const selectedCondition = selected?.conditionId
    ? sites.find((s) => s.id === selected.conditionId)
    : undefined;

  /** Writes the current rotation to the DOM. Called once per frame. */
  const draw = useCallback(() => {
    const { lon, lat } = rotation.current;
    const basis = viewBasis(lon, lat);

    landRef.current?.setAttribute("d", landPath(RING_VECTORS, basis, GLOBE));
    graticuleRef.current?.setAttribute("d", graticulePath(basis, GLOBE));

    for (const region of mapRegions) {
      const group = markerRefs.current.get(region.id);
      if (!group) continue;
      const p = projectLonLat(region.lon, region.lat, basis, GLOBE);
      if (!p.visible) {
        group.style.display = "none";
        continue;
      }
      group.style.display = "";
      group.setAttribute("transform", `translate(${p.x} ${p.y})`);

      // Keep the label on whichever side of the marker has room.
      const label = labelRefs.current.get(region.id);
      if (label) {
        const toLeft = p.x > GLOBE.cx;
        label.setAttribute("x", String(toLeft ? -17 : 17));
        label.setAttribute("text-anchor", toLeft ? "end" : "start");
      }
    }
  }, []);

  // The frame loop: tween > drag/hover hold > idle spin.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = motionQuery.matches;
    const onMotionChange = () => { reducedMotion.current = motionQuery.matches; };
    motionQuery.addEventListener("change", onMotionChange);

    let frame = 0;
    let last = performance.now();
    let running = false;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); // ignore long tab-away gaps
      last = now;

      const active = tween.current;
      if (active) {
        const t = Math.min(1, (now - active.start) / TWEEN_MS);
        const e = easeInOut(t);
        rotation.current.lon = active.fromLon + active.dLon * e;
        rotation.current.lat = active.fromLat + active.dLat * e;
        if (t >= 1) {
          tween.current = null;
          holdUntil.current = now + HOLD_AFTER_SELECT_MS;
        }
      } else if (
        !drag.current.active &&
        !hovering.current &&
        !reducedMotion.current &&
        now >= holdUntil.current
      ) {
        rotation.current.lon += SPIN_RATE * dt;
      }

      if (rotation.current.lon > 180) rotation.current.lon -= 360;
      if (rotation.current.lon < -180) rotation.current.lon += 360;

      draw();
      frame = requestAnimationFrame(step);
    };

    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const stop = () => {
      if (!running) return;
      running = false;
      cancelAnimationFrame(frame);
    };

    // Don't burn frames on a globe that is scrolled out of view.
    const observer = new IntersectionObserver(
      ([entry]) => (entry?.isIntersecting ? start() : stop()),
      { rootMargin: "120px" },
    );
    observer.observe(svg);

    return () => {
      observer.disconnect();
      motionQuery.removeEventListener("change", onMotionChange);
      stop();
    };
  }, [draw]);

  // Swing round to a region when it is picked.
  useEffect(() => {
    const region = mapRegions.find((r) => r.id === selectedId);
    if (!region) return;
    const targetLat = Math.max(-MAX_TILT, Math.min(MAX_TILT, region.lat));
    if (reducedMotion.current) {
      rotation.current = { lon: region.lon, lat: targetLat };
      holdUntil.current = performance.now() + HOLD_AFTER_SELECT_MS;
      draw();
      return;
    }
    tween.current = {
      fromLon: rotation.current.lon,
      fromLat: rotation.current.lat,
      dLon: shortestDelta(rotation.current.lon, region.lon),
      dLat: targetLat - rotation.current.lat,
      start: performance.now(),
    };
  }, [selectedId, draw]);

  // ── Dragging ──
  const degreesPerPixel = useCallback(() => {
    const rect = svgRef.current?.getBoundingClientRect();
    const rendered = rect?.width || GLOBE.width;
    // viewBox units per screen px, then degrees per viewBox unit across the face.
    return (GLOBE.width / rendered) * (90 / GLOBE.r);
  }, []);

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    drag.current = { active: true, moved: 0, x: event.clientX, y: event.clientY };
    tween.current = null;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!drag.current.active) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current.x = event.clientX;
    drag.current.y = event.clientY;
    drag.current.moved += Math.abs(dx) + Math.abs(dy);

    const scale = degreesPerPixel();
    rotation.current.lon -= dx * scale;
    rotation.current.lat = Math.max(
      -MAX_TILT,
      Math.min(MAX_TILT, rotation.current.lat + dy * scale),
    );
  };

  const endDrag = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!drag.current.active) return;
    drag.current.active = false;
    holdUntil.current = performance.now() + HOLD_AFTER_SELECT_MS;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  /** A marker click only counts if the pointer barely moved. */
  const selectFromMarker = (id: string) => {
    if (drag.current.moved > DRAG_SLOP) return;
    setSelectedId(id);
  };

  const initialMarkers = useMemo(
    () =>
      mapRegions.map((region) => ({
        region,
        ...projectLonLat(region.lon, region.lat, INITIAL_BASIS, GLOBE),
      })),
    [],
  );

  if (!selected) return null;

  return (
    <div className="bg-white/5 border border-white/10 p-6 lg:p-8">
      {/* Panel header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-6">
        <div className="flex items-center gap-2.5">
          <MapPin size={16} className="text-t-accent flex-shrink-0" strokeWidth={1.5} />
          <h3 className="font-serif text-white text-[20px] font-medium">{t.heading}</h3>
        </div>
        <p className="font-sans text-[10px] tracking-[0.14em] uppercase text-white/30">
          {t.hint}
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
        {/* ── Globe ── */}
        <div className="lg:flex-1 lg:min-w-0">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${GLOBE.width} ${GLOBE.height}`}
            className="w-full h-auto block max-w-[600px] mx-auto touch-none select-none cursor-grab active:cursor-grabbing"
            role="img"
            aria-label={format(t.globeLabel, { count: mapRegions.length })}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerEnter={() => { hovering.current = true; }}
            onPointerLeave={() => { hovering.current = false; }}
          >
            <defs>
              <clipPath id={clipId}>
                <circle cx={GLOBE.cx} cy={GLOBE.cy} r={GLOBE.r} />
              </clipPath>
            </defs>

            {/* Ocean — the sphere itself */}
            <circle
              cx={GLOBE.cx}
              cy={GLOBE.cy}
              r={GLOBE.r}
              className="text-white/20"
              fill="currentColor"
              fillOpacity={0.16}
            />

            <g clipPath={`url(#${clipId})`}>
              <path
                ref={graticuleRef}
                d={INITIAL_GRATICULE}
                className="text-white/20"
                fill="none"
                stroke="currentColor"
                strokeWidth={0.7}
                strokeOpacity={0.4}
              />
              <path
                ref={landRef}
                d={INITIAL_LAND}
                className="text-white/30"
                fill="currentColor"
                fillOpacity={0.45}
                stroke="currentColor"
                strokeOpacity={0.5}
                strokeWidth={0.6}
                strokeLinejoin="round"
              />
            </g>

            {/* Limb — the edge of the sphere */}
            <circle
              cx={GLOBE.cx}
              cy={GLOBE.cy}
              r={GLOBE.r}
              className="text-white/30"
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.5}
              strokeWidth={1}
            />

            {/* Region markers. Positioned by the frame loop via transform, so
                their children sit at the origin. */}
            {initialMarkers.map(({ region, x, y, visible }) => {
              const isSelected = region.id === selected.id;
              return (
                <g
                  key={region.id}
                  ref={(node) => { markerRefs.current.set(region.id, node); }}
                  transform={`translate(${x} ${y})`}
                  style={visible ? undefined : { display: "none" }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${regionLabel(region.id, region.label)}, ${formatLat(region.lat, t.cardinal)} ${formatLon(region.lon, t.cardinal)}`}
                  aria-pressed={isSelected}
                  onClick={() => selectFromMarker(region.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedId(region.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {/* Generous invisible hit area — the dot itself is small. */}
                  <circle r={18} fill="transparent" />

                  {isSelected && (
                    <circle
                      r={12}
                      className="text-t-accent"
                      fill="currentColor"
                      fillOpacity={0.16}
                      stroke="currentColor"
                      strokeWidth={1.2}
                      strokeOpacity={0.65}
                    />
                  )}

                  <circle
                    r={isSelected ? 5 : 3.8}
                    className="text-t-accent"
                    fill="currentColor"
                    fillOpacity={isSelected ? 1 : 0.7}
                  />

                  {isSelected && (
                    <text
                      ref={(node) => { labelRefs.current.set(region.id, node); }}
                      x={x > GLOBE.cx ? -17 : 17}
                      y={4.5}
                      textAnchor={x > GLOBE.cx ? "end" : "start"}
                      className="text-white"
                      fill="currentColor"
                      fontSize={15}
                      style={{ fontFamily: "var(--font-sans)" }}
                    >
                      {regionLabel(region.id, region.label)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* ── Region list: the keyboard-accessible control ── */}
        <div className="lg:w-[262px] lg:flex-shrink-0 flex flex-col">
          <ul className="flex flex-col divide-y divide-white/8 border-y border-white/8">
            {mapRegions.map((region) => {
              const isSelected = region.id === selected.id;
              return (
                <li key={region.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(region.id)}
                    aria-pressed={isSelected}
                    className="w-full flex items-center justify-between gap-3 py-3 text-left hover:bg-white/8 transition-colors duration-200 px-2 -mx-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 bg-t-accent transition-opacity duration-200 ${
                          isSelected ? "opacity-100" : "opacity-30"
                        }`}
                      />
                      <span
                        className={`font-sans text-[13px] truncate ${
                          isSelected ? "text-white" : "text-white/55"
                        }`}
                      >
                        {regionLabel(region.id, region.label)}
                      </span>
                    </span>
                    <span className="font-sans text-[10px] text-white/30 flex-shrink-0 tabular-nums">
                      {formatLat(region.lat, t.cardinal)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Readout for the selected region */}
          <div className="mt-5" aria-live="polite">
            <p className="font-sans text-[10px] tracking-[0.14em] uppercase text-white/40 mb-1.5">
              {regionLabel(selected.id, selected.label)}
            </p>
            <p className="font-sans text-[11px] text-white/30 tabular-nums mb-3">
              {formatLat(selected.lat, t.cardinal)} {formatLon(selected.lon, t.cardinal)} ·{" "}
              {t.approximateCentre}
            </p>

            {selected.destinations.length > 0 ? (
              <ul className="flex flex-col gap-1.5">
                {selected.destinations.map((name) => (
                  <li key={name} className="font-sans text-[13px] text-white/80 leading-snug">
                    {name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-sans text-[13px] text-white/50 leading-snug">
                {t.noExpeditions}
              </p>
            )}

            {selectedCondition && (
              <p className="font-sans text-[11px] text-white/35 leading-relaxed mt-3 pt-3 border-t border-white/8">
                {format(t.liveReport, { location: selectedCondition.location })}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
