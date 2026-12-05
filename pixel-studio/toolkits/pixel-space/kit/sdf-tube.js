// An organic tunnel for the SDF renderer (kit/sdf.js), seen from inside: a gut, a vein, a burrow, a pipe. 2026-11-13 (Why
// Arcade "wombat-cubes"). The tunnel runs along -z from z = 0 (the camera travels into -z); its centreline wanders sideways,
// its radius can change along the way, ring folds stand out of the wall, a squeeze wave can travel along it, and the wall
// can carry lengthwise bands (stiffer, thicker strips) from a given depth on.
// Pure function of its options: no clocks, no randomness (integer hashes only).
//
//   const tube = organTube({ radius: (s) => 0.5, foldPitch: 0.45, wave: { at: 3.2, width: 0.6, depth: 0.3 }, bands: { from: 8, angles: [0, Math.PI] } });
//   render3d(fb, { camera: tube.camera(s, { ahead: 1.2 }), objects: [tube.object], ... });
//   tube.center(s) -> [x, y, -s]   (s = distance along the tunnel, >= 0)
import { sdfObject, setPart, clamp01, mix, smoothstep, noise3, render3d } from "./sdf.js";

const { sqrt, abs, sin, cos, atan2, max, min, PI } = Math;

export const TUBE_PALETTES = {
  // soft rose (a gut): wall, crest, groove, band, glow
  rose: { wall: [0.92, 0.58, 0.6], crest: [1.0, 0.76, 0.74], groove: [0.62, 0.3, 0.36], band: [0.74, 0.32, 0.38], vein: [0.7, 0.3, 0.42], glow: [0.32, 0.12, 0.14] },
};

/**
 * opts: length (s range), radius(s) -> R, wander: { ax, ay, fx, fy } centreline sway, foldPitch, foldDepth (0-1 of R),
 * wave: { at (s), width, depth (0-1) } a squeeze ring, bands: { from (s), angles [rad], width (rad), lift (0-1 of R, thicker
 * wall = narrower lumen there) }, palette (TUBE_PALETTES key or object), darken(s) 0-1 (deeper colour further in),
 * mark: { at (s), glow 0-1 } a glowing ring painted on the wall.
 */
export function organTube({
  length = 14, radius = () => 0.5, wander = { ax: 0.35, ay: 0.22, fx: 0.33, fy: 0.21 }, foldPitch = 0.42, foldDepth = 0.1,
  wave = null, bands = null, palette = "rose", darken = () => 0, mark = null, seed = 3, id = "tube",
} = {}) {
  const pal = typeof palette === "string" ? TUBE_PALETTES[palette] : palette;
  const cx = (s) => wander.ax * sin(s * wander.fx + 0.6) + wander.ax * 0.4 * sin(s * wander.fx * 2.3 + 1.7);
  const cy = (s) => wander.ay * sin(s * wander.fy + 2.1);
  const center = (s) => [cx(s), cy(s), -s];
  // local radius at depth s and angle a
  const Rof = (s, a) => {
    let R = radius(s);
    const f = cos((s / foldPitch) * PI * 2 + sin(a * 3 + s) * 0.4);
    R *= 1 - foldDepth * max(0, f) ** 4;
    if (wave) { const k = (s - wave.at) / wave.width; R *= 1 - wave.depth * Math.exp(-k * k); }
    if (bands && s > bands.from - 0.5) {
      const on = smoothstep(bands.from - 0.5, bands.from + 0.3, s);
      let b = 0;
      for (const ba of bands.angles) { const d = abs(((a - ba + PI * 3) % (PI * 2)) - PI); b = max(b, 1 - smoothstep(0, bands.width ?? 0.45, d)); }
      R *= 1 - (bands.lift ?? 0.08) * b * on;
    }
    R *= 1 + (noise3(s * 2.1, cos(a) * 1.5, sin(a) * 1.5, seed) - 0.5) * 0.08;
    return R;
  };
  const map = (x, y, z) => {
    const s = -z;
    const dx = x - cx(s), dy = y - cy(s);
    const rho = sqrt(dx * dx + dy * dy);
    const a = atan2(dy, dx);
    setPart(1);
    return (Rof(s, a) - rho) * 0.55;
  };
  const material = (h) => {
    const s = -h.z;
    const dx = h.x - cx(s), dy = h.y - cy(s);
    const a = atan2(dy, dx);
    const f = cos((s / foldPitch) * PI * 2 + sin(a * 3 + s) * 0.4);
    const dk = clamp01(darken(s));
    let c = [mix(pal.wall[0], pal.groove[0], dk * 0.45), mix(pal.wall[1], pal.groove[1], dk * 0.45), mix(pal.wall[2], pal.groove[2], dk * 0.45)];
    if (f > 0.55) c = [mix(c[0], pal.crest[0], 0.6), mix(c[1], pal.crest[1], 0.6), mix(c[2], pal.crest[2], 0.6)];
    else if (f < -0.6) c = [mix(c[0], pal.groove[0], 0.5), mix(c[1], pal.groove[1], 0.5), mix(c[2], pal.groove[2], 0.5)];
    // fine vessels
    const v = noise3(s * 3, a * 2.2, 1, seed + 5);
    if (abs(v - 0.5) < 0.018) c = pal.vein;
    if (bands && s > bands.from - 0.3) {
      const on = smoothstep(bands.from - 0.3, bands.from + 0.3, s);
      for (const ba of bands.angles) {
        const d = abs(((a - ba + PI * 3) % (PI * 2)) - PI);
        if (d < (bands.width ?? 0.45) * 0.8 * on) {
          const fib = sin(s * 40 + a * 3) > 0.3 ? 1 : 0.86;   // lengthwise muscle fibres
          c = [pal.band[0] * fib, pal.band[1] * fib, pal.band[2] * fib];
        }
      }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    h.spec = 0.55; h.shin = 36; h.wrap = 0.55; h.rim = 0.4;
    h.er = pal.glow[0]; h.eg = pal.glow[1]; h.eb = pal.glow[2];
    if (mark) {
      const k = abs(s - mark.at);
      if (k < 0.09) { const g = mark.glow ?? 1; h.r = mix(h.r, 1, 0.8 * g); h.g = mix(h.g, 0.96, 0.8 * g); h.b = mix(h.b, 0.84, 0.8 * g); h.er += 0.4 * g; h.eg += 0.36 * g; h.eb += 0.26 * g; }
    }
  };
  const object = sdfObject({ id, origin: [0, 0, 0], bound: [0, 0, -length / 2, length / 2 + 2], map, material, castShadow: false, ao: false, minPx: 0.6 });
  /** a camera inside at depth s, looking `ahead` further along, with optional roll and lateral offset */
  const camera = (s, { ahead = 1.2, roll = 0, fov = 62, off = [0, 0] } = {}) => {
    const p = center(s), q = center(s + ahead);
    return { pos: [p[0] + off[0], p[1] + off[1], p[2]], target: q, fov, roll };
  };
  return { object, center, camera, radiusAt: Rof };
}

export const meta = [
  {
    name: "sdfTube.organTube", tags: ["3d", "sdf", "tunnel", "gut", "vein", "inside"], params: { radius: "fn(s)", foldPitch: "s", wave: "{at,width,depth}", bands: "{from,angles,width,lift}", mark: "{at,glow}" },
    demo: { w: 90, h: 120, draw: (g, t) => {
      const tube = organTube({ wave: { at: 1.5 + (t % 2), width: 0.4, depth: 0.25 }, bands: { from: 2, angles: [0, Math.PI] }, mark: { at: 2.4, glow: 1 } });
      render3d(g.fb, { camera: tube.camera(0.3 + t * 0.3), light: { dir: [0.1, 0.3, 1], shadows: false }, sky: () => [0.2, 0.06, 0.08], objects: [tube.object], fog: { color: [0.3, 0.1, 0.12], density: 0.3, steps: 6 } });
    } },
  },
];
