// The film's sequences (t = film seconds). Scenes bind to beat ids through B(); local time τ = t - start of the beat.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { Framebuffer } from "../../../../toolkits/pixel-space/runtime/framebuffer.js";
import { BAYER8 } from "../../../../toolkits/pixel-space/runtime/bayer.js";
import { render3d, makeCamera, lastDepth } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { B } from "./plan.js";
import { webShot, builder, camAt, N_SPIRAL, WEB, ease, seg, lerp, flyObject } from "./world.js";
import { spiderFeet, spinneretOf } from "./spider.js";
import { footShot, labShot } from "./micro.js";
import { beads } from "./foot.js";
import { line3, dawnSky, DAWN_LIGHT, OUTLINE } from "./web.js";
const { sin, cos, atan2, PI, hypot, max, floor, exp } = Math;

const S = (id) => B(id).start;
const D = (id) => B(id).dur ?? (B(id).end - B(id).start);
const loc = (t, id) => t - S(id);
const DISS = { kind: "dissolve", dur: "0.35s", align: "center" };

// ---------- the build clock: spiral points laid, as a function of film time ----------
const B0 = 470;                         // where frame one starts on the spiral
function buildAt(t) {
  // one attachment a second until b6, then the time-lapse races on
  const t6 = S("b6"), t6e = t6 + D("b6");
  if (t < t6) return B0 + t * 1.0;
  if (t < t6e) { const u = (t - t6) / (t6e - t6); return B0 + t6 + ease.in(u) * 640 + u * 3; }
  return B0 + t6e - t6 + 643 + (t - t6e) * 1.0;
}

/** Frame one (and the close): a low macro on the builder, her back leg dabbing the glue line. */
export function frameOne(g, t) {
  const build = buildAt(t);
  const st = builder(build);
  const sp = spinneretOf(st.pose);
  const tgt = [st.pos[0] + sp[0] * 0.35, st.pos[1] + sp[1] * 0.35, 6];
  return webShot(g, t, { build, camera: camAt(tgt, 150 - t * 3, 0.42, -0.38, 40, 0.15), showFly: false });
}

// the fly: caught two laps out from where she is in b2, on her side of the web
const FLY_IDX = B0 + 4 - 2 * WEB.nRad;
const FLY = { x: WEB.spiral[FLY_IDX].x, y: WEB.spiral[FLY_IDX].y };
const flyArrive = () => S("b2") + 0.5;

// ---------- a dither mix of two shots (inside one sequence) ----------
const SCR = { a: null, b: null };
function mixShots(g, u, drawA, drawB) {
  if (u <= 0) return drawA(g);
  if (u >= 1) return drawB(g);
  const W = g.fb.w, H = g.fb.h;
  if (!SCR.a || SCR.a.w !== W) { SCR.a = new Framebuffer(W, H); SCR.b = new Framebuffer(W, H); }
  drawA({ ...g, fb: SCR.a }); drawB({ ...g, fb: SCR.b });
  const L = Math.round(u * 64), d = g.fb.data, a = SCR.a.data, b = SCR.b.data;
  for (let y = 0; y < H; y++) { const row = (y & 7) << 3; for (let x = 0, i = y * W; x < W; x++, i++) d[i] = BAYER8[row | (x & 7)] < L ? b[i] : a[i]; }
}

// ---------- shots ----------

// b1: frame one
const s01 = sequence({ id: "s01-builder", span: ["b1"], layers: [layer("web", (g, t) => frameOne(g, t))] });

// b2: a fly hits the spiral beside her and stays; the camera eases back to show both
const s02 = sequence({ id: "s02-fly", span: ["b2"], enter: DISS, layers: [layer("web", (g, t) => {
  const τ = loc(t, "b2"), build = buildAt(t), st = builder(build);
  const mid = [lerp(st.pos[0], FLY.x, 0.4), lerp(st.pos[1], FLY.y, 0.4), 4];
  const r = lerp(150, 215, ease.inOut(seg(τ, 0, 1.6)));
  const shake = τ > 0.5 && τ < 0.8 ? sin(τ * 90) * 1.5 * (0.8 - τ) * 3 : 0;
  webShot(g, t, { build, camera: camAt([mid[0] + shake, mid[1], mid[2]], r, 0.3, -0.25, 40, 0.1), showFly: true, flyT: t, flyArrive: flyArrive(), flyAt: FLY });
})] });

// b3: macro along the sticky spiral beside the fly: glue beads on the line, the fly's wing pulling it
function spiralMacro(g, t, τ) {
  const k0 = FLY_IDX + 1;
  const a = WEB.spiral[k0], b = WEB.spiral[k0 + 1];
  const u = 0.97;
  const p = [lerp(a.x, b.x, u), lerp(a.y, b.y, u), 0];
  const dir = [b.x - a.x, b.y - a.y]; const dl = hypot(dir[0], dir[1]); dir[0] /= dl; dir[1] /= dl;
  // face-on, very close: one beaded spiral line crossing a dry spoke
  const camera = { pos: [p[0] + 0.1 * τ, p[1], 2.0 - 0.2 * ease.inOut(seg(τ, 0, D("b3")))], target: [p[0] + 0.15 * τ, p[1], 0], fov: 40, roll: -atan2(dir[1], dir[0]) + 0.9 };
  // beads along the nearby spiral segments (S1: 0.058 mm beads about 0.115 mm apart)
  const list = [];
  for (let j = max(1, k0 - 3 * WEB.nRad - 3); j <= k0 + 3; j++) {
    const q0 = WEB.spiral[j - 1], q1 = WEB.spiral[j];
    const mx = (q0.x + q1.x) / 2 - p[0], my = (q0.y + q1.y) / 2 - p[1];
    if (hypot(mx, my) > 30) continue;
    const L = hypot(q1.x - q0.x, q1.y - q0.y), n = floor(L / 0.115);
    for (let k = 0; k < n; k++) {
      const v = (k + 0.5) / n, x = lerp(q0.x, q1.x, v), y = lerp(q0.y, q1.y, v);
      if (hypot(x - camera.pos[0], y - camera.pos[1]) > 5) continue;
      list.push([x, y, 0, 0.029 * (0.85 + 0.3 * ((k * 7919) % 13) / 13)]);
    }
  }
  render3d(g.fb, { camera, light: DAWN_LIGHT, sky: dawnSky(t, { sunAz: 0.6, sunEl: 0.3, seed: 7 }), objects: [], spheres: [beads(list, { glow: 0.2 })], outline: OUTLINE, levels: 48 });
  const C = makeCamera(camera, g.fb.w, g.fb.h), T = lastDepth(g.fb.w, g.fb.h);
  for (const rd of WEB.radii) line3(g.fb, C, T, [0, 0, 0], [cos(rd.a) * rd.r1, sin(rd.a) * rd.r1, 0], { color: [1, 0.85, 0.6], alpha: 0.4, width: 2 });
  for (let i = max(1, k0 - 4 * WEB.nRad); i <= k0 + 3; i++) line3(g.fb, C, T, [WEB.spiral[i - 1].x, WEB.spiral[i - 1].y, 0], [WEB.spiral[i].x, WEB.spiral[i].y, 0], { color: [1, 0.85, 0.55], alpha: 0.55, width: 2 });
  bloom(g.fb, { threshold: 0.78, strength: 0.45, radius: 3 });
}
const s03 = sequence({ id: "s03-beads", span: ["b3"], enter: DISS, layers: [layer("macro", (g, t) => spiralMacro(g, t, loc(t, "b3")))] });

// b4: the usual answer: the dry spokes light up; she keeps stepping on them
const s04 = sequence({ id: "s04-dry", span: ["b4"], enter: DISS, layers: [layer("web", (g, t) => {
  const τ = loc(t, "b4"), build = buildAt(t), st = builder(build);
  const tgt = [lerp(st.pos[0], 0, 0.45), lerp(st.pos[1], 0, 0.45), 0];
  webShot(g, t, { build, camera: camAt(tgt, lerp(430, 400, τ / D("b4")), 0.12, -0.08, 40), showFly: true, flyT: t, flyAt: FLY, spokeGlow: ease.out(seg(τ, 0.3, 1.0)), beadsPx: 2 });
})] });

// b5: close on the back leg at the spinnerets: it pushes the beaded line at every spoke
const s05 = sequence({ id: "s05-push", span: ["b5"], enter: DISS, layers: [layer("web", (g, t) => {
  const τ = loc(t, "b5"), build = buildAt(t), st = builder(build);
  const sp = spinneretOf(st.pose);
  const tgt = [st.pos[0] + sp[0] * 0.9, st.pos[1] + sp[1] * 0.9, 3];
  webShot(g, t, { build, camera: camAt(tgt, lerp(62, 52, τ / D("b5")), -0.55, 0.42, 40, -0.3), showFly: false, beadsPx: 3 });
})] });

// b6: the time-lapse: she races round the spiral, lap after lap
const s06 = sequence({ id: "s06-laps", span: ["b6"], enter: DISS, layers: [layer("web", (g, t) => {
  const τ = loc(t, "b6"), build = buildAt(t);
  webShot(g, t, { build, camera: camAt([0, 10, 0], lerp(560, 640, τ / D("b6")), 0.08, -0.06, 40, 0.04 * τ), showFly: true, flyT: t, flyAt: FLY, beadsPx: 2 });
})] });

// b7: dive into the tip of her back leg, then the microscope view of the foot (the line coming down onto the hairs)
const FOOT_CAM = (k = 0) => ({ pos: [-4.5 + 5 + sin(k) * 2.5, 2.4 + 12.5, 6.5 + cos(k) * 1.5], target: [-4.5, 2.4, 0], fov: 40, roll: -2.2 });
const s07 = sequence({ id: "s07-dive", span: ["b7"], enter: DISS, layers: [layer("dive", (g, t) => {
  const τ = loc(t, "b7");
  const u = seg(τ, 1.25, 1.75);
  mixShots(g, u, (gA) => {
    const build = buildAt(t), st = builder(build);
    const f = spiderFeet(st.pose)[7];
    const tgt = [st.pos[0] + f[0], st.pos[1] + f[1], f[2] + 0.5];
    webShot(gA, t, { build, camera: camAt(tgt, lerp(90, 4, ease.inOut(seg(τ, 0, 1.6))), 0.5, 0.25, 40, 0.2), showFly: false });
  }, (gB) => footShot(gB, t, { camera: FOOT_CAM(τ * 0.05), approach: ease.inOut(seg(τ, 1.5, 3.6)) }));
})] });

// b8: the line rests on hair tips; beads creep a little down a hair and snag on a branch
const s08 = sequence({ id: "s08-tips", span: ["b8"], layers: [layer("foot", (g, t) => {
  const τ = loc(t, "b8");
  footShot(g, t, { camera: FOOT_CAM(0.2 + τ * 0.08), approach: 1, slide: seg(τ, 0.5, 2.6) });
})] });

// b9: slow push, fast pull along the leg; the beads let go one by one
const s09 = sequence({ id: "s09-pull", span: ["b9"], layers: [layer("foot", (g, t) => {
  const τ = loc(t, "b9");
  footShot(g, t, { camera: FOOT_CAM(0.48 + τ * 0.03), approach: 1, slide: 1, press: ease.io(seg(τ, 0.1, 1.7)), pull: seg(τ, 1.9, 2.25) * 0.55 + seg(τ, 2.25, 3.4) * 0.45 });
})] });

// b10: the non-stick coat: an oily sheen runs along the hairs (the line has sprung away)
const s10 = sequence({ id: "s10-coat", span: ["b10"], enter: DISS, layers: [layer("foot", (g, t) => {
  const τ = loc(t, "b10");
  footShot(g, t, { camera: { pos: [-3, 9, 13], target: [-3, 1.5, 0], fov: 40, roll: -0.35 }, approach: 0, sheen: ease.out(seg(τ, 0.2, 0.8)), sheenX: lerp(-15, 6, seg(τ, 0.2, 3.2)) });
})] });

// b11: reconstruction of the lab test: coated leg pulls the line a little and lets go; rinse; it drags the line much further
function pullCurve(τ, t0, t1, depth, release) {
  // contact depth (deflection) as the leg rises, until it lets go at `release` (0-1 of the rise), then a damped twang
  if (τ < t0) return { c: 0, tip: lerp(-9, 0.6, ease.io(seg(τ, t0 - 0.6, t0))) };
  const u = seg(τ, t0, t1);
  if (u < release) { const k = u / release; return { c: depth * ease.io(k), tip: 0.6 - (depth + 0.6) * ease.io(k) }; }
  const dt = (u - release) * (t1 - t0);
  return { c: depth * exp(-dt * 7) * cos(dt * 38), tip: 0.6 - (depth + 0.6) - dt * 9 };
}
const s11 = sequence({ id: "s11-rinse", span: ["b11"], enter: DISS, layers: [layer("lab", (g, t) => {
  const τ = loc(t, "b11");
  let st;
  if (τ < 1.4) st = pullCurve(τ, 0.6, 1.4, 2.5, 0.55);
  else if (τ < 2.1) st = { c: 0, tip: -9 };
  else st = pullCurve(τ, 2.7, 3.5, 5.5, 0.8);
  const drop = seg(τ, 1.35, 1.75), splash = seg(τ, 1.75, 2.3), wet = seg(τ, 1.75, 1.95);
  labShot(g, t, { mode: wet > 0 ? "rinsed" : "coated", tipX: st.tip, contact: st.c, drop, splash, wet, sheen: wet > 0 ? 0 : 0.35 });
})] });

// b12: the number: the whole finished web; every attachment lights up as the count rolls to 1,500
const HUB_POSE = { pos: [0, -14, 0], pose: { spin: PI, walk: 0, stride: 7, thrust: 0, raise: 0 } };
const s12 = sequence({ id: "s12-number", span: ["b12"], enter: DISS, layers: [layer("web", (g, t) => {
  const τ = loc(t, "b12");
  const lit = ease.out(seg(τ, 0.3, 2.6)) * (N_SPIRAL - 1);
  webShot(g, t, { build: N_SPIRAL, walker: HUB_POSE, camera: camAt([0, 0, 0], lerp(700, 830, ease.out(seg(τ, 0, 4.5))), 0.08, -0.04, 40), showFly: true, flyT: t, flyAt: FLY, litUpTo: lit, flashFrom: max(0, lit - 120), noTail: true, beadsPx: 2 });
})] });

// b13 and b15: she walks from the hub to the fly across the spiral, feet touching glue and lifting clean
function walkerAt(t) {
  const t0 = S("b13"), t1 = S("b15") + D("b15") * 0.7;
  const u = ease.io(seg(t, t0, t1));
  const from = [0, -14], to = [FLY.x + 18, FLY.y - 6];
  const x = lerp(from[0], to[0], u), y = lerp(from[1], to[1], u);
  const heading = atan2(to[1] - from[1], to[0] - from[0]);
  const spin = lerp(PI, heading - PI / 2, ease.io(seg(t, t0, t0 + 1.0)));
  const dist = hypot(to[0] - from[0], to[1] - from[1]) * u;
  return { pos: [x, y, 0], pose: { spin, walk: dist / 9 + seg(t, t0, t0 + 1) * 0.5, stride: 9, thrust: 0, raise: 0 } };
}
const s13 = sequence({ id: "s13-walk", span: ["b13"], enter: DISS, layers: [layer("web", (g, t) => {
  const τ = loc(t, "b13"), w = walkerAt(t);
  webShot(g, t, { build: N_SPIRAL, walker: w, camera: camAt([w.pos[0], w.pos[1], 4], lerp(190, 160, τ / D("b13")), -0.35, -0.3, 40, -0.1), showFly: true, flyT: t, flyAt: FLY, noTail: true, beadsPx: 3 });
})] });

// b14: reconstruction: a leg with its hairs removed; the glue spreads on the skin and the line won't let go
const s14 = sequence({ id: "s14-bare", span: ["b14"], enter: DISS, layers: [layer("lab", (g, t) => {
  const τ = loc(t, "b14");
  const down = ease.io(seg(τ, 0.1, 0.9));
  const up = ease.io(seg(τ, 1.2, 3.6));
  const tip = lerp(-9, 0.6, down) - up * 5 + (τ > 3.6 ? sin((τ - 3.6) * 14) * 0.5 : 0);
  labShot(g, t, { mode: "bare", tipX: tip, contact: down >= 1 ? max(0, -tip + 0.6) : 0, smear: seg(τ, 0.8, 2.0) });
})] });

const s15 = sequence({ id: "s15-reach", span: ["b15"], enter: DISS, layers: [layer("web", (g, t) => {
  const τ = loc(t, "b15"), w = walkerAt(t);
  const tgt = [lerp(w.pos[0], FLY.x, 0.4), lerp(w.pos[1], FLY.y, 0.4), 4];
  webShot(g, t, { build: N_SPIRAL, walker: w, camera: camAt(tgt, lerp(170, 140, ease.inOut(τ / D("b15"))), -0.2, -0.3, 40, 0.0), showFly: true, flyT: t, flyAt: FLY, noTail: true, beadsPx: 3 });
})] });

// b16: the close: frame one again, which the brand close collapses into the square (the loop)
const s16 = sequence({ id: "s16-close", span: ["b16"], enter: DISS, layers: [layer("close", (g) => frameOne(g, 0))] });

export const SEQUENCES = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15, s16];
