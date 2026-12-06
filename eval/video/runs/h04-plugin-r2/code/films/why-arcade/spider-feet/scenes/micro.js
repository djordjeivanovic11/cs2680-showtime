// The microscope shots: (1) footShot, the tip of leg IV meeting the sticky line on the web (hairs, tips, slow push / fast pull,
// the non-stick coat); (2) labShot, the reconstruction of the isolated-leg tests in S1 (a leg pressed on a sticky line and pulled
// off, coated vs rinsed vs hairs removed), seen down a dissecting microscope. Units 0.1 mm.
import { render3d, clamp01, mix, makeCamera, lastDepth, sdfObject, sdEllipsoid, sdCapsule, sdBox, sdSphere, setPart, smin, hash3, fbm3, mixCol } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { BAYER8 } from "../../../../toolkits/pixel-space/runtime/bayer.js";
import { foot, beads } from "./foot.js";
import { line3, dawnSky } from "./web.js";
import { ease, seg, lerp } from "./world.js";
const { sin, cos, exp, floor, abs, min, max, PI, hypot, sqrt } = Math;
const bayer = (X, Y) => BAYER8[((Y & 7) << 3) | (X & 7)] / 64;

const MICRO_LIGHT = { dir: [-0.3, 0.7, 0.65], color: [1.15, 0.98, 0.75], ambSky: [0.4, 0.3, 0.2], ambGround: [0.18, 0.12, 0.07], rimDir: [0.5, 0.3, -0.8], rimColor: [1.4, 0.95, 0.5], bands: 3, shadowK: 8 };
const OUT = { mul: 0.32, tint: [0.1, 0.05, 0.02] };

// ---------- the foot on the web ----------
const BEAD_R = 0.29, BEAD_GAP = 1.15;   // S1: droplets 0.058 mm across, about 0.057 mm apart
const LINE_X = -5.0;                     // where along the tarsus the line crosses

/**
 * footShot(g, t, s): s = { camera, approach 0-1, slide 0-1, press 0-1, pull 0-1, sheen 0-1, sheenX, roll }
 * The line runs along z at x = LINE_X above the foot; the foot pushes into it (press) and pulls away along its axis (-x, pull).
 */
export function footShot(g, t, s) {
  const pullX = -6.5 * ease.inOut(clamp01(s.pull || 0));
  const ft = foot({ pos: [pullX, 0, 0], sheen: s.sheen || 0, sheenX: s.sheenX || 0, id: "macro", camPos: s.camera.pos });
  const yRest = 7.2, yTip = 3.25;
  const yLine = lerp(yRest, yTip, ease.inOut(clamp01(s.approach ?? 1))) - 0.35 * (s.press || 0);
  // beads along the line; those within the contact window sit on hair tips while in contact
  const list = [];
  const pts = [];
  const N = 17;
  const phase = (s.drift || 0) % BEAD_GAP;
  const pullU = clamp01(s.pull || 0);
  for (let k = 0; k < N; k++) {
    const z = (k - (N - 1) / 2) * BEAD_GAP + phase;
    const inContact = abs(z) < 2.4 && (s.approach ?? 1) > 0.95;
    let x = LINE_X, y = yLine, r = BEAD_R;
    // a gentle sag where the foot pushes
    y -= 0.5 * (s.press || 0) * max(0, 1 - (z / 5) ** 2);
    if (inContact) {
      // slide: the bead creeps down a hair and snags on a branch (never the skin)
      y -= 0.45 * ease.out(clamp01(s.slide || 0)) * (1 - abs(z) / 2.4);
      // pull: stuck beads ride with the foot until they let go one by one; then spring back
      const rel = 0.25 + 0.5 * hash3(k, 3, 1, 9);
      if (pullU > 0) {
        const follow = min(pullU, rel);
        const fx = -6.5 * ease.inOut(follow) * 0.35;
        x += fx; y += 0.25 * ease.inOut(follow);
        if (pullU > rel) {
          const dt = (pullU - rel) * 2.2;
          const k2 = exp(-dt * 6) * cos(dt * 30);
          x = LINE_X + fx * k2; y = yLine + 0.4 * k2;
        }
      }
    }
    list.push([x, y, z, r]);
    pts.push([x, y, z]);
  }
  const objects = [...ft.objects];
  const spheres = [...ft.spheres, beads(list)];
  render3d(g.fb, { camera: s.camera, light: MICRO_LIGHT, sky: dawnSky(t, { sunAz: 0.5, sunEl: 0.35, seed: 9 }), objects, spheres, outline: OUT, levels: 48 });
  // the core thread through the beads
  const C = makeCamera(s.camera, g.fb.w, g.fb.h), T = lastDepth(g.fb.w, g.fb.h);
  const ext0 = [LINE_X, yLine, -14], ext1 = [LINE_X, yLine, 14];
  const poly = [ext0, ...pts, ext1];
  for (let i = 1; i < poly.length; i++) line3(g.fb, C, T, poly[i - 1], poly[i], { color: [1, 0.85, 0.55], alpha: 0.85, width: 2 });
  bloom(g.fb, { threshold: 0.8, strength: 0.45, radius: 3 });
}

// ---------- the lab: a leg on a sticky line under the microscope ----------

function steelArm(base) {
  const map = (x, y, z) => {
    const rod = sdCapsule(x, y, z, base[0] - 40, base[1] + 3, base[2], base[0] + 1, base[1], base[2], 1.4);
    const clamp = sdBox(x - base[0] + 2, y - base[1], z - base[2], 3.2, 2.6, 2.6) - 0.4;
    setPart(0);
    return smin(rod, clamp, 0.6);
  };
  const material = (h) => { const st = 0.55 + 0.25 * sin(h.lx * 0.7 + h.ly * 2); h.r = st * 0.82; h.g = st * 0.88; h.b = st * 0.95; h.spec = 1.4; h.shin = 70; h.rim = 1.4; };
  return sdfObject({ map, bound: [base[0] - 18, base[1], base[2], 26], material, id: "arm" });
}

function labSky() {
  return (dx, dy, dz, X, Y) => {
    const bt = bayer(X, Y);
    const r = hypot(dx * 1.1, dy - 0.05);
    let c = mixCol([0.34, 0.2, 0.08], [0.07, 0.04, 0.02], clamp01(r / 0.55));
    const q = 1 / 20;
    return [floor(c[0] / q + bt) * q, floor(c[1] / q + bt) * q, floor(c[2] / q + bt) * q];
  };
}

/**
 * labShot(g, t, s): s = { mode: "coated" | "rinsed" | "bare", contact (y of the line's middle pulled toward the leg: 0 at rest),
 *   tipX (the leg tip's x: line at x = 0, +x = pushing into it), drop 0-1 (a rinse drop falling), splash 0-1, wet 0-1, smear 0-1 }
 * World: the line runs along y at x = 0 between posts at y = +-24; the leg comes from -x; the camera is rolled so -x is up.
 */
export function labShot(g, t, s) {
  const bare = s.mode === "bare";
  const tipX = s.tipX ?? -6;
  const lx1 = tipX - 1.2;
  const ft = foot({ pos: [lx1 - 6, 0, 0], x0: -26, x1: 6, R: 1.9, hairs: !bare, hairR: 0.2, hairLen: 1.9, cellsA: 14, cellX: 1.1, lean: 0.9, claws: true, sheen: s.sheen || 0, sheenX: 0, wet: s.wet || 0, id: "lab", camPos: [3, 0, 46] });
  const objects = [...ft.objects, steelArm([lx1 - 6 - 26, 0, 0])];
  // the line: a V from the posts to the contact point
  const cx = s.contact ?? 0;   // deflection toward -x (pulled up the screen)
  const pts = [];
  const list = [];
  const posts = 13;
  for (let i = -posts; i <= posts; i += BEAD_GAP) {
    const u = 1 - abs(i) / posts;
    const x = -cx * u;
    list.push([x, i, 0, s.smear && abs(i) < 2 ? BEAD_R * (1 - 0.6 * s.smear) : BEAD_R]);
  }
  pts.push([0, -posts, 0], [-cx, 0, 0], [0, posts, 0]);
  // the glue on bare skin: the beads at the contact merge into one blob that wets the tip and stretches with the line
  if (bare && s.smear > 0) {
    const sm = s.smear, tx = tipX;
    objects.push(sdfObject({ map: (x, y, z) => { setPart(0); return smin(sdEllipsoid(x - (tx - 0.9), y, z, 1.1 + 0.5 * sm, 1.5 + 1.6 * sm, 1.3 + 0.8 * sm), sdEllipsoid(x - (-cx), y, z, 0.7, 1.0 + 1.5 * sm, 0.7), 1.2); }, bound: [tx - 0.5, 0, 0, 7 + abs(cx)], material: (h) => { h.r = 1; h.g = 0.78; h.b = 0.32; h.spec = 1.6; h.shin = 70; h.wrap = 0.6; h.er = 0.14; h.eg = 0.09; h.eb = 0.02; }, id: "smear" }));
  }
  // posts (out of focus steel pins at the edges)
  for (const py of [-posts, posts]) objects.push(sdfObject({ map: (x, y, z) => { setPart(0); return sdCapsule(x, y - py, z, -2, 0, 0, 30, 0, 0, 1.6); }, bound: [14, py, 0, 18], material: (h) => { h.r = 0.6; h.g = 0.65; h.b = 0.72; h.spec = 1.2; h.shin = 50; }, id: "post" + py }));
  // the rinse drop and its splash
  const spheres = [...ft.spheres, beads(list)];
  if (s.drop > 0 && s.drop < 1) {
    const y0 = -26 + 0 * s.drop;
    const dx = lerp(-34, lx1 - 8, ease.in(s.drop));
    spheres.push(beads([[dx, 0, 0, 2.6]], { color: [0.75, 0.88, 1.0], glow: 0.05 }));
  }
  if (s.splash > 0 && s.splash < 1) {
    const sp = [];
    for (let k = 0; k < 14; k++) {
      const a = hash3(k, 1, 2, 3) * PI * 2, v = 6 + 8 * hash3(k, 4, 5, 6);
      const u = ease.out(s.splash);
      sp.push([lx1 - 8 + cos(a) * v * u * 0.6 - 2 * u, sin(a) * v * u, 3 + 2 * hash3(k, 7, 8, 9), 0.7 * (1 - s.splash) + 0.2]);
    }
    spheres.push(beads(sp, { color: [0.75, 0.88, 1.0], glow: 0.04 }));
  }
  const camera = s.camera || { pos: [3, 0, 46], target: [3, 0, 0], fov: 40, roll: PI / 2 };
  render3d(g.fb, { camera, light: MICRO_LIGHT, sky: labSky(), objects, spheres, outline: OUT, levels: 48 });
  const C = makeCamera(camera, g.fb.w, g.fb.h), T = lastDepth(g.fb.w, g.fb.h);
  for (let i = 1; i < pts.length; i++) line3(g.fb, C, T, pts[i - 1], pts[i], { color: [1, 0.86, 0.58], alpha: 0.9, width: 2 });
  bloom(g.fb, { threshold: 0.8, strength: 0.4, radius: 3 });
  scopeRing(g.fb, s.ring ?? 1);
}

/** The round field of a microscope: dark outside a circle, a dithered soft edge. */
export function scopeRing(fb, k = 1) {
  if (k <= 0) return;
  const W = fb.w, H = fb.h, cx = W / 2, cy = H * 0.4, R = (W * 0.72) / k + (1 - k) * 400;
  const d = fb.data;
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const r = hypot(X - cx, Y - cy);
    const e = clamp01((r - R) / 26);
    if (e <= 0) continue;
    if (e < 1 && bayer(X, Y) > e) continue;
    const i = Y * W + X, p = d[i];
    const m = 0.12;
    d[i] = (0xff000000 | (floor(((p >>> 16) & 255) * m) << 16) | (floor(((p >>> 8) & 255) * m) << 8) | floor((p & 255) * m)) >>> 0;
  }
}
