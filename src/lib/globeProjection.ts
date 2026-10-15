/*
 * Orthographic globe projection and limb clipping.
 *
 * Pure functions, no DOM and no React, so the geometry can be tested on its
 * own — which matters here because a spinning globe has to be correct at every
 * rotation, not just the one it happens to start at.
 *
 * The hard part is the limb (the silhouette edge). In an orthographic
 * projection the far hemisphere projects onto the SAME disc as the near one,
 * so anything behind the globe must be removed or it is drawn mirrored over
 * the front. Two tempting shortcuts both fail:
 *
 *   - Dropping hidden vertices closes a straddling landmass with a straight
 *     chord, slicing a lens-shaped bite out of the visible coast.
 *   - Pushing hidden vertices out onto the limb works for a small excursion,
 *     but a ring as large as Afro-Eurasia then wraps a long way around the rim
 *     and encloses open ocean, painting it as land.
 *
 * So `clipRing` does it properly: it keeps the visible spans, cuts each edge
 * exactly where it crosses the limb, and rejoins consecutive spans with a true
 * arc along the limb. Because `worldOutline.ts` emits every ring with the same
 * winding, that arc can always sweep the same way.
 */

export interface GlobeGeometry {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
}

/** Unit-sphere basis for a given view centre. */
export interface ViewBasis {
  /** Screen-right axis. */ ex: number; ey: number; ez: number;
  /** Screen-up axis.    */ nx: number; ny: number; nz: number;
  /** Toward the viewer. */ cx3: number; cy3: number; cz3: number;
}

const RAD = Math.PI / 180;
/** Degrees between samples when tracing an arc along the limb. */
const ARC_STEP = 4;

/**
 * Converts flat [lon, lat, ...] rings into flat [x, y, z, ...] unit vectors.
 * Done once at module load so that a frame costs only multiplications — no
 * trigonometry per point per frame.
 */
export function toUnitVectors(rings: readonly (readonly number[])[]): Float64Array[] {
  return rings.map((ring) => {
    const out = new Float64Array((ring.length / 2) * 3);
    for (let i = 0, o = 0; i < ring.length; i += 2, o += 3) {
      const lo = ring[i] * RAD;
      const la = ring[i + 1] * RAD;
      const cosLa = Math.cos(la);
      out[o] = cosLa * Math.cos(lo);
      out[o + 1] = cosLa * Math.sin(lo);
      out[o + 2] = Math.sin(la);
    }
    return out;
  });
}

/** Builds the basis for a view centred on (lon0, lat0), in degrees. */
export function viewBasis(lon0: number, lat0: number): ViewBasis {
  const lo = lon0 * RAD;
  const la = lat0 * RAD;
  const sinLo = Math.sin(lo), cosLo = Math.cos(lo);
  const sinLa = Math.sin(la), cosLa = Math.cos(la);
  return {
    ex: -sinLo, ey: cosLo, ez: 0,
    nx: -sinLa * cosLo, ny: -sinLa * sinLo, nz: cosLa,
    cx3: cosLa * cosLo, cy3: cosLa * sinLo, cz3: sinLa,
  };
}

/** Projects a lon/lat point. `visible` is false on the far side of the globe. */
export function projectLonLat(
  lon: number,
  lat: number,
  basis: ViewBasis,
  globe: GlobeGeometry,
): { x: number; y: number; visible: boolean } {
  const lo = lon * RAD;
  const la = lat * RAD;
  const cosLa = Math.cos(la);
  const vx = cosLa * Math.cos(lo);
  const vy = cosLa * Math.sin(lo);
  const vz = Math.sin(la);
  return {
    x: globe.cx + globe.r * (vx * basis.ex + vy * basis.ey + vz * basis.ez),
    y: globe.cy - globe.r * (vx * basis.nx + vy * basis.ny + vz * basis.nz),
    visible: vx * basis.cx3 + vy * basis.cy3 + vz * basis.cz3 >= 0,
  };
}

/** Angle of a screen point about the globe centre; +y is screen-down. */
function limbAngle(x: number, y: number, globe: GlobeGeometry): number {
  return Math.atan2(y - globe.cy, x - globe.cx);
}

const TAU = Math.PI * 2;
/** Sweep from `from` to `to` in direction `dir`, as a positive angle. */
const sweepLength = (from: number, to: number, dir: 1 | -1) => {
  const delta = ((to - from) * dir) % TAU;
  return delta < 0 ? delta + TAU : delta;
};

/**
 * Direction the limb is traversed when closing a clipped ring.
 *
 * Every ring arrives from `worldOutline.ts` with the same winding, so this is
 * fixed rather than decided per shape. Each chain of visible coast is joined
 * to the next ENTRY met while sweeping the limb this way — crucially the next
 * one in circle order, not the next one in the ring's own vertex order, which
 * is what makes a continent broken into several slivers come out right.
 */
const ARC_DIR: 1 | -1 = -1;

/** Appends an arc of the limb from `from` to `to`, sweeping in `dir`. */
function pushArc(
  out: number[],
  from: number,
  to: number,
  dir: 1 | -1,
  globe: GlobeGeometry,
) {
  const span = sweepLength(from, to, dir);
  const steps = Math.max(1, Math.ceil(span / RAD / ARC_STEP));
  for (let i = 1; i <= steps; i++) {
    const a = from + dir * ((span * i) / steps);
    out.push(globe.cx + globe.r * Math.cos(a), globe.cy + globe.r * Math.sin(a));
  }
}

/**
 * Clips one ring of unit vectors to the visible hemisphere.
 *
 * Returns ONE closed outline per visible fragment, as flat [x, y, ...] screen
 * coordinates, or null if the ring is entirely on the far side. A ring can
 * easily cross the limb several times — Afro-Eurasia seen from the Pacific
 * shows up as several separate slivers — and each fragment is its own region,
 * bounded by its own stretch of coast closed by its own arc of the limb.
 * Emitting all fragments as a single outline instead would rope them together
 * and flood the ocean between them.
 */
export function clipRing(
  vectors: Float64Array,
  basis: ViewBasis,
  globe: GlobeGeometry,
): number[][] | null {
  const n = vectors.length / 3;
  const dots = new Float64Array(n);
  let firstVisible = -1;
  let visibleCount = 0;

  for (let i = 0; i < n; i++) {
    const o = i * 3;
    const d =
      vectors[o] * basis.cx3 + vectors[o + 1] * basis.cy3 + vectors[o + 2] * basis.cz3;
    dots[i] = d;
    if (d >= 0) {
      visibleCount++;
      if (firstVisible < 0) firstVisible = i;
    }
  }
  if (visibleCount === 0) return null;

  const screenX = (x: number, y: number, z: number) =>
    globe.cx + globe.r * (x * basis.ex + y * basis.ey + z * basis.ez);
  const screenY = (x: number, y: number, z: number) =>
    globe.cy - globe.r * (x * basis.nx + y * basis.ny + z * basis.nz);

  // Whole ring in view: no clipping needed.
  if (visibleCount === n) {
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const o = i * 3;
      out.push(screenX(vectors[o], vectors[o + 1], vectors[o + 2]),
               screenY(vectors[o], vectors[o + 1], vectors[o + 2]));
    }
    return [out];
  }

  /*
   * Exact limb crossing. Along the straight segment between two unit vectors
   * the dot product with the view centre is linear, and normalising scales it
   * by a positive factor — so the zero lies at this `t` exactly, with no
   * iteration and no trouble at the antimeridian.
   */
  const crossing = (i: number, j: number) => {
    const oi = i * 3, oj = j * 3;
    const t = dots[i] / (dots[i] - dots[j]);
    const x = vectors[oi] + (vectors[oj] - vectors[oi]) * t;
    const y = vectors[oi + 1] + (vectors[oj + 1] - vectors[oi + 1]) * t;
    const z = vectors[oi + 2] + (vectors[oj + 2] - vectors[oi + 2]) * t;
    const len = Math.hypot(x, y, z) || 1;
    return { x: screenX(x / len, y / len, z / len), y: screenY(x / len, y / len, z / len) };
  };

  /*
   * Begin at a vertex whose predecessor is hidden — the start of a fragment.
   * Some such vertex must exist, because the ring is neither fully visible nor
   * fully hidden here. Starting mid-fragment instead would leave the first
   * fragment open at one end and wrap it into the last.
   */
  let start = firstVisible;
  for (let i = 0; i < n; i++) {
    if (dots[i] >= 0 && dots[(i - 1 + n) % n] < 0) { start = i; break; }
  }

  /* Pass 1 — collect each unbroken chain of visible coast, with the limb
     angles at which it enters and leaves view. */
  interface Chain { pts: number[]; entry: number; exit: number }
  const chains: Chain[] = [];
  let current: Chain | null = null;

  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    const prev = (i - 1 + n) % n;

    if (dots[i] >= 0) {
      if (current === null) {
        const c = crossing(prev, i); // coast enters view
        current = { pts: [c.x, c.y], entry: limbAngle(c.x, c.y, globe), exit: 0 };
      }
      const o = i * 3;
      current.pts.push(screenX(vectors[o], vectors[o + 1], vectors[o + 2]),
                       screenY(vectors[o], vectors[o + 1], vectors[o + 2]));
    } else if (current !== null) {
      const c = crossing(prev, i); // coast leaves view
      current.pts.push(c.x, c.y);
      current.exit = limbAngle(c.x, c.y, globe);
      chains.push(current);
      current = null;
    }
  }
  // The walk begins at an entry, so the last vertex examined is hidden and any
  // open chain is always closed above. Belt and braces.
  if (current !== null) {
    current.exit = limbAngle(current.pts[current.pts.length - 2], current.pts[current.pts.length - 1], globe);
    chains.push(current);
  }
  if (chains.length === 0) return null;

  /* Pass 2 — stitch the chains into closed outlines. From a chain's exit,
     sweep the limb and join to whichever chain's entry comes first. */
  const used = new Array<boolean>(chains.length).fill(false);
  const fragments: number[][] = [];

  for (let seed = 0; seed < chains.length; seed++) {
    if (used[seed]) continue;
    const loop: number[] = [];
    let idx = seed;
    for (let guard = 0; guard <= chains.length; guard++) {
      used[idx] = true;
      loop.push(...chains[idx].pts);

      let next = -1;
      let nearest = Infinity;
      for (let j = 0; j < chains.length; j++) {
        if (used[j] && j !== seed) continue;
        const d = sweepLength(chains[idx].exit, chains[j].entry, ARC_DIR);
        if (d < nearest) { nearest = d; next = j; }
      }
      if (next < 0) break;
      pushArc(loop, chains[idx].exit, chains[next].entry, ARC_DIR, globe);
      if (next === seed) break; // loop closed
      idx = next;
    }
    if (loop.length >= 6) fragments.push(loop);
  }

  return fragments.length > 0 ? fragments : null;
}

/** Builds one SVG path `d` covering every land ring at this rotation. */
export function landPath(
  ringVectors: readonly Float64Array[],
  basis: ViewBasis,
  globe: GlobeGeometry,
): string {
  let d = "";
  for (const vectors of ringVectors) {
    const fragments = clipRing(vectors, basis, globe);
    if (!fragments) continue;
    for (const pts of fragments) {
      d += "M";
      for (let i = 0; i < pts.length; i += 2) {
        if (i > 0) d += "L";
        d += `${Math.round(pts[i] * 10) / 10},${Math.round(pts[i + 1] * 10) / 10}`;
      }
      d += "Z";
    }
  }
  return d;
}

/**
 * Meridians and parallels for the current rotation. These are open lines, not
 * filled rings, so a hidden run is simply a break — no limb arc is wanted.
 */
export function graticulePath(
  basis: ViewBasis,
  globe: GlobeGeometry,
  stepDeg = 30,
): string {
  let d = "";
  const line = (points: Array<[number, number]>) => {
    let open = false;
    for (const [lon, lat] of points) {
      const p = projectLonLat(lon, lat, basis, globe);
      if (!p.visible) { open = false; continue; }
      const x = Math.round(p.x * 10) / 10;
      const y = Math.round(p.y * 10) / 10;
      d += `${open ? "L" : "M"}${x},${y}`;
      open = true;
    }
  };
  for (let lon = -180; lon < 180; lon += stepDeg) {
    const pts: Array<[number, number]> = [];
    for (let lat = -90; lat <= 90; lat += 3) pts.push([lon, lat]);
    line(pts);
  }
  for (let lat = -60; lat <= 60; lat += stepDeg) {
    const pts: Array<[number, number]> = [];
    for (let lon = -180; lon <= 180; lon += 3) pts.push([lon, lat]);
    line(pts);
  }
  return d;
}
