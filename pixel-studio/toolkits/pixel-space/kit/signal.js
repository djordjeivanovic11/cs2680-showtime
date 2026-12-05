// Signals travelling through a body or a machine, drawn on a finished frame (after render3d): a nerve or wire path through 3D
// points projected with the scene's camera, a faint lit trace along it, and a bright spark with a fading trail that runs from
// one end to the other; plus an "x-ray" tone pass that turns a rendered picture into a cool translucent inside view while
// keeping the shapes readable (edges lifted, flat areas pushed down a band). 2026-11-13 (Why Arcade "falling-dollar": the
// eye-to-brain-to-fingers trip); general for nerves, wires, pipes, data paths, a route on a map.
//
// Pixels are drawn into fb (kit runtime Framebuffer, 0xAABBGGRR) with ordered-dither banding, so the glow stays pixel art.
// Pure functions of their arguments: no clocks, no randomness.

import { projectPoint } from "./sdf-planet.js";

const { sqrt, min, max, floor, abs, exp } = Math;
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rd = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const wr = (fb, i, r, g, b) => { fb.data[i] = (0xff000000 | (min(255, max(0, b | 0)) << 16) | (min(255, max(0, g | 0)) << 8) | min(255, max(0, r | 0))) >>> 0; };

/** Project a 3D polyline; returns [{x, y, s}] (s = arc length in px from the start) or null where a point is behind the camera. */
export function projectPath(camera, W, H, pts) {
  const out = [];
  let s = 0, prev = null;
  for (const p of pts) {
    const P = projectPoint(camera, W, H, p);
    if (!P) return null;
    if (prev) s += sqrt((P.x - prev.x) ** 2 + (P.y - prev.y) ** 2);
    out.push({ x: P.x, y: P.y, s, scale: P.scale });
    prev = P;
  }
  return out;
}

/** A Catmull-Rom smoothing of a 3D polyline (k sub-steps per segment), so a few anatomical points make a smooth nerve. */
export function smoothPath(pts, k = 6) {
  if (pts.length < 3) return pts.slice();
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((a) => 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function addGlow(fb, x, y, r, col, k, steps = 6) {
  const W = fb.w, H = fb.h;
  const x0 = max(0, floor(x - r - 1)), x1 = min(W - 1, floor(x + r + 1)), y0 = max(0, floor(y - r - 1)), y1 = min(H - 1, floor(y + r + 1));
  for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
    const d = sqrt((xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2) / r;
    if (d >= 1) continue;
    let a = (1 - d) ** 1.6 * k;
    const th = (B4[(yy & 3) * 4 + (xx & 3)] + 0.5) / 16;
    a = floor(a * steps + th) / steps;
    if (a <= 0) continue;
    const i = yy * W + xx;
    const c = rd(fb.data[i]);
    wr(fb, i, c[0] + col[0] * a, c[1] + col[1] * a, c[2] + col[2] * a);
  }
}

/** Point at arc length s along a projected path. */
function at(path, s) {
  if (s <= 0) return path[0];
  for (let i = 1; i < path.length; i++) {
    if (path[i].s >= s) {
      const a = path[i - 1], b = path[i], u = (s - a.s) / max(1e-6, b.s - a.s);
      return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, scale: a.scale + (b.scale - a.scale) * u };
    }
  }
  return path[path.length - 1];
}

/**
 * Draw a nerve/wire along 3D points and a spark on it.
 *   camera (render3d camera), pts [[x,y,z]...] (smoothed with smoothPath if smooth > 0),
 *   o = { progress 0-1 (where the spark is, by arc length; null for no spark), lit 0-1 (how much of the path behind the spark
 *         stays lit, 1 = all of it), trace 0-1 (brightness of the faint full trace), color [r,g,b] 0-255, width px, spark px,
 *         trail px, smooth (sub-steps), pulse (a phase 0-1 that makes the spark throb) }
 */
export function signalPath(fb, camera, pts, o = {}) {
  const P = { progress: 0, lit: 1, trace: 0.25, color: [80, 235, 255], width: 1.6, spark: 6, trail: 60, smooth: 6, pulse: 0, ...o };
  const path = projectPath(camera, fb.w, fb.h, P.smooth ? smoothPath(pts, P.smooth) : pts);
  if (!path || path.length < 2) return null;
  const L = path[path.length - 1].s;
  const sp = P.progress == null ? null : max(0, min(1, P.progress)) * L;
  const step = 0.7;
  for (let s = 0; s <= L; s += step) {
    const q = at(path, s);
    let k = P.trace;
    if (sp != null && s <= sp) {
      const behind = sp - s;
      const trail = behind < P.trail ? 1 - behind / P.trail : 0;
      k = max(k, P.lit * 0.55, trail);
    }
    if (k <= 0.01) continue;
    addGlow(fb, q.x, q.y, P.width * (1 + k), P.color, k * 0.9);
  }
  if (sp != null && P.progress > 0 && P.progress < 1.0001) {
    const q = at(path, sp);
    const throb = 1 + 0.18 * Math.sin(P.pulse * Math.PI * 2);
    addGlow(fb, q.x, q.y, P.spark * 2.6 * throb, P.color, 0.55);
    addGlow(fb, q.x, q.y, P.spark * throb, [255, 255, 255], 1.0);
  }
  return { length: L, head: sp != null ? at(path, sp) : null, end: path[path.length - 1], start: path[0] };
}

/** A soft burst of light at a screen point (where a signal arrives): r px, k 0-1+. */
export function signalBurst(fb, x, y, r, k = 1, color = [80, 235, 255]) {
  addGlow(fb, x, y, r * 1.8, color, 0.5 * k);
  addGlow(fb, x, y, r * 0.7, [255, 255, 255], 0.9 * k);
}

/**
 * Turn a finished picture into an x-ray inside view, by amount u 0-1 (dithered per pixel so it can sweep in): luminance mapped
 * onto a two-colour ramp (deep -> light), edges (luminance steps to the neighbours) lifted toward `edge`, so silhouettes and folds
 * read like a translucent body. Colours 0-255.
 */
export function xrayTone(fb, u = 1, { deep = [18, 30, 44], light = [120, 160, 188], edge = [170, 230, 245], gamma = 1.25, edgeK = 3.2 } = {}) {
  if (u <= 0) return;
  const W = fb.w, H = fb.h, d = fb.data;
  const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const c = d[i]; lum[i] = (0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255)) / 255; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const th = (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    if (u < 1 && th > u) continue;
    const i = y * W + x;
    const l = lum[i];
    const e = min(1, (abs(l - lum[i - (x > 0 ? 1 : 0)]) + abs(l - lum[i + (x < W - 1 ? 1 : 0)]) + abs(l - lum[i - (y > 0 ? W : 0)]) + abs(l - lum[i + (y < H - 1 ? W : 0)])) * edgeK);
    const v = l ** gamma;
    let r = deep[0] + (light[0] - deep[0]) * v, g = deep[1] + (light[1] - deep[1]) * v, b = deep[2] + (light[2] - deep[2]) * v;
    r += (edge[0] - r) * e; g += (edge[1] - g) * e; b += (edge[2] - b) * e;
    wr(fb, i, r, g, b);
  }
}

export const meta = [
  { name: "signal.signalPath", tags: ["fx", "glow", "nerve", "wire", "path", "3d-overlay"], params: { pts: "[[x,y,z]]", progress: "0-1", lit: "0-1", trace: "0-1", color: "[r,g,b]", spark: "px", trail: "px" },
    note: "a glowing nerve/wire through projected 3D points with a running spark and trail (pixel-dithered glow); smoothPath, projectPath, signalBurst" },
  { name: "signal.xrayTone", tags: ["fx", "grade", "x-ray", "inside view"], params: { u: "0-1 (dithered sweep)", deep: "rgb", light: "rgb", edge: "rgb" },
    note: "turns a rendered frame into a cool translucent inside view: luminance ramp plus lifted edges" },
];
