// Shared helpers and the places of the film (film-specific, not kit). World units are metres, y up.
// 1. The photo room: a bamboo-green wall (z = -2) with two framed photos of the same panda and a tag under each, a straw mat
//    floor, two potted bamboos; the panda sits under the photos, the machine stands on its tripod beside it.
// 2. The board: the photo as square tiles, each as tall as it is bright (what the machine is given: numbers).
// 3. The roadside: a stop sign with stickers, the machine looking up at it.
// The "photo" is a small render of the kit panda in the grove, made once and used as a texture on the wall and the board.
import { render3d, sdfObject, groundPlane, sphereSet, sdCapsule, sdSphere, sdBox, sdRoundBox, sdCylinder, smin, setPart, clamp01, orbit, noise3, hash3, mixCol, mix, ramp3, skyGradient } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom, vignette } from "../../../../toolkits/pixel-space/kit/lit.js";
import { projectPoint } from "../../../../toolkits/pixel-space/kit/sdf-planet.js";
import { Framebuffer } from "../../../../toolkits/pixel-space/runtime/framebuffer.js";
import { panda } from "../../../../toolkits/pixel-space/kit/sdf-panda.js";
import { groveSky, groveGround, bambooClump } from "../../../../toolkits/pixel-space/kit/sdf-bamboo.js";
import { END } from "./plan.js";

export { render3d, sdfObject, groundPlane, sphereSet, clamp01, hash3, mix, mixCol, panda };
export const W = 360, H = 640;
export const TAU = Math.PI * 2;
export const ease = {
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  io2: (u) => u * u * (3 - 2 * u),
  outBack: (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
};
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
export const cam = (target, r, az, el, fov = 38, roll = 0) => ({ pos: orbit(target, r, az, el), target, fov, roll });
export const mixCam = (a, b, u) => ({ pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u), roll: 0 });
/** Idle clocks that close with the film: n whole cycles over the film's length, so the last frame meets the first. */
export const cyc = (t, n, ph = 0) => Math.sin((TAU * n * t) / END + ph);

// ---- the film's colours (0-1 RGB): bamboo green from ink to paper, static grey, honey wood, the sign's red
export const C = {
  ink: [0.07, 0.1, 0.07], deep: [0.2, 0.34, 0.22], leaf: [0.36, 0.56, 0.34], bamboo: [0.56, 0.74, 0.44], pale: [0.76, 0.87, 0.68], mist: [0.86, 0.93, 0.82],
  paper: [0.96, 0.95, 0.88], straw: [0.78, 0.78, 0.52], honey: [0.72, 0.52, 0.26], wood: [0.5, 0.35, 0.18],
  grey: [0.62, 0.66, 0.63], steel: [0.44, 0.48, 0.46], dark: [0.16, 0.19, 0.18], staticHi: [0.9, 0.92, 0.9], staticLo: [0.3, 0.33, 0.32],
  glow: [0.72, 1.0, 0.52], red: [0.82, 0.17, 0.1],
};
// soft daylight from the upper left front, a pale green fill, a cool rim
export const LIGHT = { dir: [-0.45, 0.85, 0.6], color: [1.7, 1.38, 0.95], ambSky: [0.2, 0.4, 0.36], ambGround: [0.2, 0.22, 0.14], rimDir: [0.6, 0.4, -0.7], rimColor: [0.45, 1.0, 0.9], shadowK: 7, bands: 3 };
export const OUTLINE = { mul: 0.4, tint: C.ink };
export const setC = (h, c, spec = 0.08, rim = 0.8) => { h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = spec; h.rim = rim; };
export const glow = (h, c, k) => { h.er = c[0] * k; h.eg = c[1] * k; h.eb = c[2] * k; };

// ---------- small matrix kit for the machine's rig (row-major 3x3) ----------
export const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
export const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
export const mmul = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
export const mapp = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** An sdfObject in a rig frame: world = O + M * local. map and material see local coordinates (h.ox, h.oy, h.oz). */
export function rigObj({ O, M, bound, map, material, id = "rig", castShadow = true }) {
  const bc = mapp(M, bound);
  return sdfObject({
    id, origin: O, bound: [bc[0], bc[1], bc[2], bound[3]], castShadow,
    map: (x, y, z) => map(M[0] * x + M[3] * y + M[6] * z, M[1] * x + M[4] * y + M[7] * z, M[2] * x + M[5] * y + M[8] * z),
    material: (h) => { const x = h.lx, y = h.ly, z = h.lz; h.ox = M[0] * x + M[3] * y + M[6] * z; h.oy = M[1] * x + M[4] * y + M[7] * z; h.oz = M[2] * x + M[5] * y + M[8] * z; material(h); },
  });
}

/** The house frame keeps its lower fifth for the brand band and its top for the question: aim every shot a little low. */
export function aim(camera, k = 0.02) {
  const p = camera.pos, t = camera.target, d = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
  const s = 2 * d * Math.tan(((camera.fov || 38) * Math.PI) / 360) * k;
  return { ...camera, pos: [p[0], p[1] - s, p[2]], target: [t[0], t[1] - s, t[2]] };
}
export function toOut(camera, p) { const P = projectPoint(aim(camera), W, H, p); return P ? { x: P.x * 3, y: P.y * 3, s: P.scale * 3 } : null; }

// ---------- the photo: the kit panda in the grove, rendered once at TEX x TEX ----------
export const TEX = 88;
let PHOTO = null;
export function photo() {
  if (PHOTO) return PHOTO;
  const fb = new Framebuffer(TEX, TEX);
  render3d(fb, {
    camera: { pos: [-0.14, 1.22, 2.95], target: [-0.44, 1.0, 0.45], fov: 34 },
    light: { dir: [0.45, 0.85, 0.55], color: [1.38, 1.26, 1.02], ambSky: [0.52, 0.68, 0.62], ambGround: [0.34, 0.44, 0.28], rimDir: [-0.6, 0.4, -0.7], rimColor: [0.95, 1.0, 0.92], shadowK: 6, bands: 3 },
    sky: groveSky(0, { shaft: 0.4 }), ground: groundPlane({ y: 0, maxDist: 60, material: groveGround }),
    objects: [
      panda({ pos: [0, 0, 0], yaw: -Math.PI / 2, sit: 1, saddle: "shoulder", head: { tilt: 0.08, yaw: -0.12 }, face: { mood: "content", look: [0.1, 0] }, id: "photo" }),
      bambooClump({ pos: [-1.5, 0, -1.4], n: 5, seed: 3, height: 3.4, id: "pc1" }), bambooClump({ pos: [0.7, 0, -2.2], n: 5, seed: 7, height: 3.6, id: "pc2" }),
    ],
    fog: { color: [0.8, 0.9, 0.84], density: 0.05, steps: 6 }, outline: { mul: 0.36, tint: [0.06, 0.1, 0.07] },
  });
  const n = TEX * TEX, r = new Float32Array(n), g = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = fb.data[i]; r[i] = (p & 255) / 255; g[i] = ((p >>> 8) & 255) / 255; b[i] = ((p >>> 16) & 255) / 255; }
  PHOTO = { r, g, b };
  return PHOTO;
}
/** The photo's colour at (u, v), 0-1 from its top-left corner. */
export function photoAt(u, v, out) {
  const P = photo(), x = Math.min(TEX - 1, Math.max(0, Math.floor(u * TEX))), y = Math.min(TEX - 1, Math.max(0, Math.floor(v * TEX))), i = y * TEX + x;
  out[0] = P.r[i]; out[1] = P.g[i]; out[2] = P.b[i]; return out;
}

// ---------- place 1: the photo room ----------
export const WALL_Z = -2.0;
export const PH = { L: [-0.43, 2.2], R: [0.43, 2.2], h: 0.37 };
export const TAG = { y: 1.68, w: 0.22, h: 0.075 };
// the kit panda turns about its hip, 0.44 behind its origin: sitting and facing the camera, its head is at PANDA_HEAD
export const PANDA_AT = [0.02, 0, -1.5], PANDA_HEAD = [-0.42, 1.27, -1.01];
export const MACH_AT = [0.52, 0, -0.85];
const _c = [0, 0, 0];
/** The wall with its rail and skirting, the two framed photos and their tags. `scan` 0-1 runs a light down the first photo;
 *  `tagR` 0-1 is how far the second tag has turned to face us. */
export function wall({ scan = -1, tagR = 1 } = {}) {
  const ph = PH.h;
  return sdfObject({
    id: "wall", origin: [0, 0, 0], bound: [0, 1.7, WALL_Z, 6.5], castShadow: false,
    map: (x, y, z) => {
      const zz = z - WALL_Z;
      let d = sdBox(x, y - 2.0, zz + 0.1, 6, 2.1, 0.1);
      d = Math.min(d, sdBox(x, y - 0.98, zz - 0.012, 6, 0.028, 0.022), sdBox(x, y - 0.07, zz - 0.014, 6, 0.07, 0.02));
      for (const p of [PH.L, PH.R]) {
        const fr = Math.max(sdBox(x - p[0], y - p[1], zz - 0.03, ph + 0.055, ph + 0.055, 0.034), -sdBox(x - p[0], y - p[1], zz - 0.06, ph, ph, 0.05));
        d = Math.min(d, fr, sdBox(x - p[0], y - p[1], zz - 0.008, ph, ph, 0.008));
        const sx = p === PH.R ? Math.max(0.06, Math.abs(tagR)) : 1;
        d = Math.min(d, sdBox(x - p[0], y - TAG.y, zz - 0.014, TAG.w * sx, TAG.h, 0.012));
      }
      return d;
    },
    material: (h) => {
      const x = h.x, y = h.y, zz = h.z - WALL_Z;
      for (const p of [PH.L, PH.R]) {
        const dx = x - p[0], dy = y - p[1];
        if (Math.abs(dx) < ph && Math.abs(dy) < ph && zz < 0.04) {
          photoAt((dx + ph) / (2 * ph), (ph - dy) / (2 * ph), _c);
          h.r = _c[0]; h.g = _c[1]; h.b = _c[2]; h.unlit = 1; h.outlineMul = 0; h.er = _c[0] * 0.28; h.eg = _c[1] * 0.28; h.eb = _c[2] * 0.2;
          if (p === PH.L && scan >= 0) { const sy = p[1] + ph - scan * 2 * ph, k = Math.exp(-(((y - sy) / 0.03) ** 2)); h.r = mix(h.r, 1, 0.6 * k); h.g = mix(h.g, 1, 0.75 * k); h.b = mix(h.b, 0.8, 0.5 * k); glow(h, C.glow, 0.5 * k); }
          return;
        }
        if (Math.abs(dx) < ph + 0.06 && Math.abs(dy) < ph + 0.06 && zz > 0.012) { setC(h, mixCol(C.honey, C.wood, 0.35 + 0.3 * noise3(x * 30, y * 4, 1, 3)), 0.25, 0.8); return; }
        if (Math.abs(dx) < TAG.w + 0.01 && Math.abs(y - TAG.y) < TAG.h + 0.01 && zz > 0.006) { setC(h, C.paper, 0.05, 0.4); h.unlit = 1; return; }
      }
      if (y < 0.14) { setC(h, C.deep, 0.1, 0.5); return; }
      if (Math.abs(y - 0.98) < 0.03 && zz > 0.004) { setC(h, mixCol(C.honey, C.wood, 0.5), 0.2, 0.7); return; }
      if (y < 0.98) {
        // wainscot: split-bamboo slats
        const s = x / 0.11, fs = s - Math.floor(s), is = Math.floor(s);
        let c = mixCol(C.deep, C.leaf, 0.3 + 0.4 * hash3(is, 2, 1, 7));
        if (fs < 0.08) c = mixCol(c, C.ink, 0.5);
        const kn = (y / 0.34 + hash3(is, 5, 2, 9)) % 1; if (kn < 0.05) c = mixCol(c, C.deep, 0.6);
        setC(h, c, 0.15, 0.6); return;
      }
      // upper wall: pale bamboo green with a faint sprig
      const u = x / 0.3 + Math.floor(y / 0.3) * 0.5, v = y / 0.3, fu = u - Math.floor(u) - 0.5, fv = v - Math.floor(v) - 0.5;
      let c = mixCol(C.deep, C.leaf, 0.12 + 0.3 * noise3(x * 1.3, y * 1.3, 2, 5));
      c = mixCol(c, C.ink, 0.35 * clamp01((y - 1.6) / 1.2)); // the wall falls into shadow above the photos
      if (Math.abs(fu + fv * 0.5) < 0.035 && Math.abs(fv) < 0.22) c = mixCol(c, C.bamboo, 0.3);
      setC(h, c, 0.02, 0.5);
    },
  });
}
/** The floor: a woven straw mat. */
export function mat() {
  return groundPlane({
    y: 0, maxDist: 40,
    material: (h) => {
      const u = h.x / 0.14, v = h.z / 0.14, iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv;
      let c = ((iu + iv) & 1) === 0 ? mixCol(C.straw, C.bamboo, 0.25) : mixCol(C.straw, C.honey, 0.2);
      c = mixCol(c, C.wood, 0.25 * noise3(h.x * (((iu + iv) & 1) ? 40 : 5), 0, h.z * (((iu + iv) & 1) ? 5 : 40), 4));
      if (fu < 0.06 || fv < 0.06) c = mixCol(c, C.wood, 0.5);
      c = [c[0] * 0.62, c[1] * 0.58, c[2] * 0.5];
      setC(h, c, 0.1, 0.5);
    },
  });
}
// ---------- the machine: a grey box on a tripod with one lens eye on a neck; a tag in its front slot, a bar under it ----------
/** m = { pos, yaw, pitch (head, radians; yaw 0 faces the camera side +z, negative turns towards -x), lens 0.6-1.4 (iris), blink 0-1,
 *        bar 0-1 (how full), barG 0-1 (0 green = panda, 1 static grey = gibbon), hop (m), wig (antenna) } */
export function machineRig(m) {
  const pos = m.pos || MACH_AT, hop = m.hop || 0;
  const O = [pos[0], pos[1] + hop, pos[2]], HO = add3(O, [0, 1.13, 0]);
  const M = mmul(rotY(m.yaw || 0), rotX(-(m.pitch || 0)));
  return { O, HO, M, lens: add3(HO, mapp(M, [0, 0, 0.2])), card: add3(O, [0, 0.8, 0.165]), bar: add3(O, [0, 0.655, 0.165]), m };
}
export function machine(m) {
  const R = machineRig(m), bar = clamp01(m.bar || 0), barG = clamp01(m.barG || 0), lens = m.lens == null ? 1 : m.lens, blink = clamp01(m.blink || 0), wig = m.wig || 0;
  const body = sdfObject({
    id: "mbody", origin: R.O, bound: [0, 0.5, 0, 0.72],
    map: (x, y, z) => {
      let d = 1e9, part = 1;
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; d = Math.min(d, sdCapsule(x, y, z, 0, 0.56, 0, 0.26 * Math.cos(a), 0.015, 0.26 * Math.sin(a), 0.018)); }
      d = Math.min(d, sdCapsule(x, y, z, 0, 0.9, 0, 0, 1.04, 0, 0.032));
      const b = sdRoundBox(x, y - 0.73, z, 0.21, 0.17, 0.15, 0.04); if (b < d) { d = b; part = 2; }
      const cd = sdBox(x, y - 0.8, z - 0.155, 0.15, 0.052, 0.008); if (cd < d) { d = cd; part = 3; }
      const br = sdBox(x, y - 0.655, z - 0.153, 0.16, 0.036, 0.008); if (br < d) { d = br; part = 4; }
      setPart(part); return d;
    },
    material: (h) => {
      if (h.part === 1) { setC(h, C.steel, 0.4, 1); return; }
      if (h.part === 2) { const side = Math.abs(h.lx) > 0.19 && Math.abs(h.ly - 0.73) < 0.1 && ((h.ly * 40) % 1) < 0.4; setC(h, side ? C.steel : mixCol(C.grey, C.staticHi, 0.25 * noise3(h.lx * 9, h.ly * 9, h.lz * 9, 2)), 0.35, 1); return; }
      if (h.part === 3) { setC(h, C.paper, 0.02, 0.3); h.unlit = 1; return; }
      const u = (h.lx + 0.15) / 0.3;
      if (u >= 0 && u < bar && Math.abs(h.ly - 0.655) < 0.026) { const c = mixCol(C.glow, C.staticHi, barG), tick = ((u * 20) % 1) < 0.12 ? 0.75 : 1; h.r = c[0] * tick; h.g = c[1] * tick; h.b = c[2] * tick; h.unlit = 1; glow(h, c, 0.3); }
      else setC(h, C.dark, 0.3, 0.3);
    },
  });
  const head = rigObj({
    id: "mhead", O: R.HO, M: R.M, bound: [0, 0.05, 0.03, 0.34],
    map: (x, y, z) => {
      let d = sdRoundBox(x, y, z, 0.14, 0.11, 0.115, 0.035), part = 5;
      const brl = Math.max(Math.hypot(x, y) - 0.085, Math.abs(z - 0.15) - 0.05) - 0.006; if (brl < d) { d = brl; part = 6; }
      for (const s of [-1, 1]) { const a = sdCapsule(x, y, z, s * 0.085, 0.1, -0.02, s * (0.115 + 0.02 * wig), 0.21, -0.03, 0.01); const k = sdSphere(x - s * (0.115 + 0.02 * wig), y - 0.215, z + 0.03, 0.024); const e = Math.min(a, k); if (e < d) { d = e; part = 7; } }
      setPart(part); return d;
    },
    material: (h) => {
      if (h.part === 5) { setC(h, mixCol(C.grey, C.staticHi, 0.35), 0.4, 1); return; }
      if (h.part === 7) { setC(h, h.oy > 0.195 ? C.glow : C.steel, 0.5, 1); if (h.oy > 0.195) glow(h, C.glow, 0.25); return; }
      const rr = Math.hypot(h.ox, h.oy);
      if (h.oz > 0.195 && rr < 0.08) {
        // the glass: a pale green iris ring round a dark pupil, a catchlight, and a shutter that comes down to blink
        const ir = 0.05 * lens, pu = 0.026 * lens;
        if (h.oy > 0.08 - 0.16 * blink) { setC(h, C.steel, 0.3, 0.6); return; }
        if (Math.hypot(h.ox + 0.022, h.oy - 0.026) < 0.012) { h.r = 1; h.g = 1; h.b = 0.96; h.unlit = 1; return; }
        if (rr < pu) { setC(h, [0.04, 0.06, 0.05], 0.9, 0.2); h.shin = 60; return; }
        if (rr < ir) { const c = mixCol(C.glow, C.bamboo, rr / ir); h.r = c[0]; h.g = c[1]; h.b = c[2]; h.unlit = 1; glow(h, C.glow, 0.18); return; }
        setC(h, [0.1, 0.14, 0.12], 0.8, 0.3); return;
      }
      setC(h, C.dark, 0.5, 1);
    },
  });
  return [body, head];
}

/** Darken the top and bottom of the finished picture toward warm ink so the paper-white words and the meter read. */
export function frameInk(fb, { top = 0.22, bottom = 0.3, plate = 0, color = [14, 20, 13] } = {}) {
  const Wd = fb.w, Hd = fb.h, d = fb.data;
  const sm = (a, b, v) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
  for (let y = 0; y < Hd; y++) {
    const v = y / Hd;
    const k = Math.max(top * (1 - sm(0.05, 0.22, v)), bottom * sm(0.72, 0.92, v), plate * sm(0.58, 0.68, v));
    if (k <= 0.004) continue;
    for (let x = 0; x < Wd; x++) {
      const p = d[y * Wd + x];
      const r = p & 255, gg = (p >>> 8) & 255, b = (p >>> 16) & 255;
      d[y * Wd + x] = (0xff000000 | (Math.round(b + (color[2] - b) * k) << 16) | (Math.round(gg + (color[1] - gg) * k) << 8) | Math.round(r + (color[0] - r) * k)) >>> 0;
    }
  }
}

/** Dust motes drifting up through the lamp light (seeded, a pure function of t; whole cycles over the film so the loop closes). */
function motes(t) {
  const n = 28, X = [], Y = [], Z = [], R = [];
  for (let k = 0; k < n; k++) {
    const ph = hash3(k, 1, 2, 3), f = ((3 * t / END + ph) % 1 + 1) % 1;
    X.push(-1.6 + 3.2 * hash3(k, 2, 3, 4) + 0.12 * Math.sin(TAU * (6 * t / END + ph))); Y.push(0.2 + 2.6 * f); Z.push(-1.9 + 1.7 * hash3(k, 3, 4, 5)); R.push(0.012 + 0.012 * hash3(k, 4, 5, 6));
  }
  return sphereSet({ n, x: X, y: Y, z: Z, r: R, shadowOnGround: false, outline: false, material: (h) => { h.r = 1; h.g = 0.92; h.b = 0.6; h.unlit = 1; h.er = 0.9; h.eg = 0.75; h.eb = 0.35; } });
}
/** Draw the photo room. pose: the panda's pose (pos and yaw are set here); mach: the machine's state; wallS: { scan, tagR }. */
export function room(g, t, { camera, pose = {}, mach = {}, wallS = {}, extra = [], spheres = [], plate = 0, showPanda = true } = {}) {
  photo();
  const cmr = aim(camera);
  render3d(g.fb, {
    camera: cmr, light: LIGHT, sky: () => C.deep, ground: mat(),
    objects: [wall(wallS), showPanda ? panda({ pos: PANDA_AT, yaw: -Math.PI / 2, sit: 1, saddle: "shoulder", ...pose, id: "hero" }) : null, ...machine({ pos: MACH_AT, ...mach }), ...extra].filter(Boolean),
    spheres: [...spheres, motes(t)], fog: { color: C.deep, density: 0.02, steps: 6 }, outline: OUTLINE,
  });
  bloom(g.fb, { threshold: 0.66, radius: 8, strength: 0.6 });
  vignette(g.fb, { amount: 0.3, color: "#0a140c" });
  frameInk(g.fb, { plate });
}

// ---------- place 2: the board (the photo as numbers) ----------
export const BN = 26, BS = 0.08, BHALF = (BN * BS) / 2, BGAP = 0.006;
// which part of the photo the board shows: the panda's face and shoulders
export const CROP = { u0: 0.2, v0: 0.04, size: 0.6 };
let TILES = null;
/** The board's tiles: colour, brightness 0-1, the number 0-255 the machine is given, and the direction of its nudge (+1 or -1). */
export function tiles() {
  if (TILES) return TILES;
  const n = BN * BN, r = new Float32Array(n), g = new Float32Array(n), b = new Float32Array(n), lum = new Float32Array(n), val = new Int32Array(n), sgn = new Int8Array(n), c = [0, 0, 0];
  for (let j = 0; j < BN; j++) for (let i = 0; i < BN; i++) {
    photoAt(CROP.u0 + ((i + 0.5) / BN) * CROP.size, CROP.v0 + ((j + 0.5) / BN) * CROP.size, c);
    const k = j * BN + i; r[k] = c[0]; g[k] = c[1]; b[k] = c[2];
    lum[k] = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; val[k] = Math.round(lum[k] * 255); sgn[k] = hash3(i, j, 3, 41) > 0.5 ? 1 : -1;
    if (val[k] >= 255) sgn[k] = -1; if (val[k] <= 0) sgn[k] = 1;
  }
  TILES = { r, g, b, lum, val, sgn };
  return TILES;
}
/** Height of tile k: `rise` 0-1 from flat picture to full heights, `nudge` 0-1 the (exaggerated) step up or down. */
export const tileH = (T, k, rise, nudge) => 0.025 + rise * (0.03 + 0.17 * T.lum[k]) + (typeof nudge === "function" ? nudge(k % BN, (k / BN) | 0) : nudge) * 0.034 * T.sgn[k] * rise;
/** World position of the top centre of tile (i, j) on a board at `origin`. */
export const tileTop = (i, j, rise, nudge, origin = [0, 0, 0]) => { const T = tiles(), k = j * BN + i; return [origin[0] - BHALF + (i + 0.5) * BS, origin[1] + tileH(T, k, rise, nudge), origin[2] - BHALF + (j + 0.5) * BS]; };
export function board({ rise = 1, nudge = 0, chips = 0, origin = [0, 0, 0] } = {}) {
  const T = tiles(), n = BN * BN, Hh = new Float32Array(n);
  for (let k = 0; k < n; k++) Hh[k] = tileH(T, k, rise, nudge);
  const hs = BS / 2 - BGAP;
  return sdfObject({
    id: "board", origin, bound: [0, 0.12, 0, BHALF * 1.5],
    map: (x, y, z) => {
      const tray = sdBox(x, y + 0.02, z, BHALF + 0.05, 0.02, BHALF + 0.05) - 0.008;
      const out = sdBox(x, y - 0.2, z, BHALF, 0.21, BHALF);
      if (out > 0.06) { setPart(2); return Math.min(tray, out); }
      const bx = x + BHALF, bz = z + BHALF;
      const i = Math.min(BN - 1, Math.max(0, Math.floor(bx / BS))), j = Math.min(BN - 1, Math.max(0, Math.floor(bz / BS)));
      const fx = bx - (i + 0.5) * BS, fz = bz - (j + 0.5) * BS, hh = Hh[j * BN + i];
      const dT = sdBox(fx, y - hh / 2, fz, hs, hh / 2, hs);
      let db = 1e9;
      if (Math.abs(fx) <= BS / 2) db = Math.min(db, BS / 2 - Math.abs(fx));
      if (Math.abs(fz) <= BS / 2) db = Math.min(db, BS / 2 - Math.abs(fz));
      const d = Math.min(dT, Math.max(db + BGAP, 0.003));
      if (tray < d) { setPart(2); return tray; }
      setPart(1); return d;
    },
    material: (h) => {
      if (h.part === 2) { setC(h, mixCol(C.honey, C.wood, 0.4 + 0.3 * noise3(h.lx * 3, 0, h.lz * 30, 6)), 0.2, 0.7); return; }
      const bx = h.lx + BHALF, bz = h.lz + BHALF;
      const i = Math.min(BN - 1, Math.max(0, Math.floor(bx / BS))), j = Math.min(BN - 1, Math.max(0, Math.floor(bz / BS))), k = j * BN + i;
      const fx = bx - (i + 0.5) * BS, fz = bz - (j + 0.5) * BS;
      let c = [T.r[k], T.g[k], T.b[k]];
      if (h.ny > 0.5) {
        if (chips > 0 && Math.abs(fx) < BS * 0.2 && Math.abs(fz) < BS * 0.2) c = mixCol(c, T.sgn[k] > 0 ? C.staticHi : C.staticLo, 0.8 * chips);
        h.r = c[0]; h.g = c[1]; h.b = c[2]; h.unlit = 1; h.outlineMul = 0.5;
      } else { h.r = c[0] * 0.72; h.g = c[1] * 0.74; h.b = c[2] * 0.7; h.spec = 0.05; }
    },
  });
}
const voidSky = skyGradient(ramp3([[0, C.ink], [0.5, C.deep], [1, C.leaf]]), { steps: 10, horizon: -0.5, span: 1.3 });
/** Draw the board on its green felt. */
export function boardShot(g, t, { camera, rise = 1, nudge = 0, chips = 0, mach = null, spheres = [], plate = 0 } = {}) {
  photo();
  render3d(g.fb, {
    camera: aim(camera), light: { ...LIGHT, dir: [-0.5, 0.8, 0.45], shadowK: 9 }, sky: voidSky,
    ground: groundPlane({ y: -0.04, maxDist: 30, material: (h) => { const c = mixCol(C.deep, C.leaf, 0.25 + 0.2 * noise3(h.x * 30, 0, h.z * 30, 8)); setC(h, c, 0, 0.3); } }),
    objects: [board({ rise, nudge, chips }), ...(mach ? machine(mach) : [])],
    spheres, fog: { color: C.deep, density: 0.05, steps: 6 }, outline: OUTLINE,
  });
  bloom(g.fb, { threshold: 0.66, radius: 8, strength: 0.6 });
  vignette(g.fb, { amount: 0.32, color: "#08120a" });
  frameInk(g.fb, { plate });
}

// ---------- place 3: the roadside ----------
export const SIGN_AT = [-0.3, 0, -0.5], SIGN_Y = 1.78, SIGN_R = 0.44, SIGN_YAW = 0.42;
/** The film's own sticker layout on the sign: [x, y, half width, half height, white?] in sign units (metres on its face). */
export const STICKERS = [[-0.2, 0.25, 0.13, 0.035, 1], [0.12, 0.27, 0.09, 0.03, 0], [-0.16, -0.22, 0.1, 0.035, 0], [0.17, -0.25, 0.12, 0.032, 1]];
export function stopSign({ stick = 1 } = {}) {
  const M = rotY(SIGN_YAW);
  return rigObj({
    id: "sign", O: SIGN_AT, M, bound: [0, 1.25, 0, 1.4],
    map: (x, y, z) => {
      const pole = Math.max(Math.hypot(x, z + 0.035) - 0.03, Math.abs(y - 0.9) - 0.9);
      const ax = Math.abs(x), ay = Math.abs(y - SIGN_Y);
      const oct = Math.max(Math.max(ax, ay) - SIGN_R, (ax + ay) * 0.7071 - SIGN_R * 1.0824, Math.abs(z) - 0.012);
      if (oct < pole) { setPart(2); return oct; }
      setPart(1); return pole;
    },
    material: (h) => {
      if (h.part === 1) { setC(h, C.steel, 0.5, 1); return; }
      if (h.oz < 0.005) { setC(h, C.grey, 0.3, 1); return; }
      const x = h.ox, y = h.oy - SIGN_Y, ax = Math.abs(x), ay = Math.abs(y);
      const e = Math.max(Math.max(ax, ay) - SIGN_R, (ax + ay) * 0.7071 - SIGN_R * 1.0824);
      let c = e > -0.035 ? C.paper : C.red;
      for (let i = 0; i < STICKERS.length; i++) { const s = STICKERS[i], k = clamp01(stick - i); if (k > 0 && Math.abs(x - s[0]) < s[2] * k && Math.abs(y - s[1]) < s[3]) c = s[4] ? [0.97, 0.97, 0.93] : [0.08, 0.09, 0.08]; }
      setC(h, c, 0.25, 0.6);
    },
  });
}
/** A point on the sign's face (sign units) in the world. */
export const signPoint = (x, y) => add3(SIGN_AT, mapp(rotY(SIGN_YAW), [x, SIGN_Y + y, 0.02]));
const roadSky = (() => {
  const base = skyGradient(ramp3([[0, [0.95, 0.6, 0.25]], [0.35, C.leaf], [1, C.ink]]), { steps: 10, horizon: 0, span: 0.9 });
  return (dx, dy, dz, X, Y) => {
    const a = Math.atan2(dx, -dz), hill = 0.07 + 0.045 * Math.sin(a * 3.1 + 1) + 0.02 * Math.sin(a * 9.3), hill2 = 0.035 + 0.03 * Math.sin(a * 5.2 + 2.4);
    if (dy < hill2) return C.deep; if (dy < hill) return C.leaf;
    return base(dx, dy, dz, X, Y);
  };
})();
export function roadShot(g, t, { camera, mach = {}, stick = 1, plate = 0 } = {}) {
  render3d(g.fb, {
    camera: aim(camera), light: LIGHT, sky: roadSky,
    ground: groundPlane({
      y: 0, maxDist: 80,
      material: (h) => {
        const z = h.z;
        if (z < -1.5 && z > -3.7) { let c = mixCol(C.steel, C.dark, 0.35 + 0.15 * noise3(h.x * 20, 0, z * 20, 3)); if (Math.abs(z + 2.6) < 0.05 && (((h.x / 1.1) % 1) + 1) % 1 < 0.55) c = C.paper; if (Math.abs(z + 1.6) < 0.035 || Math.abs(z + 3.6) < 0.035) c = C.staticHi; setC(h, c, 0.1, 0.3); return; }
        setC(h, mixCol(C.deep, C.leaf, 0.3 + 0.5 * noise3(h.x * 6, 0, z * 6, 5)), 0, 0.4);
      },
    }),
    objects: [stopSign({ stick }), ...machine(mach), bambooClump({ pos: [-1.5, 0, -4.6], n: 6, seed: 3, height: 3.6, t, id: "rc1" }), bambooClump({ pos: [1.3, 0, -4.3], n: 5, seed: 11, height: 3.2, t, id: "rc2" }), bambooClump({ pos: [2.6, 0, -5.4], n: 5, seed: 13, height: 3.4, t, id: "rc3" })],
    fog: { color: C.deep, density: 0.03, steps: 6 }, outline: OUTLINE,
  });
  bloom(g.fb, { threshold: 0.66, radius: 8, strength: 0.6 });
  vignette(g.fb, { amount: 0.3, color: "#08120a" });
  frameInk(g.fb, { plate });
}
