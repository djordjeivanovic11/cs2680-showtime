// Shot 5 (b12-b16, 29.4-48.6 s): so why doesn't it black out? Rebuilt so every shot reads on a phone (the artery gap was hard to see before).
// The artery is never thinner than about 40 px at 1080, the hole
// is ringed in paper white, and the 10x comparison is one hole seen end-on, filling most of the frame.
// Ledger: holes about 10x wider than the artery (row 5, SAFE); blood pools without numbers (row 7). No human hole size.
//   b12 0-3.6     the owl wound round, push into the neck; the neck in x-ray, the artery glowing up through it
//   b13 3.6-7.2   three big vertebrae, each hole lights in turn, the artery threading them; rise to look down a hole
//   b14 7.2-11.4  one hole end-on: ten artery widths pop across it (the meter's 1x-10x), then merge into one artery
//   b15 11.4-15.0 the neck twists, the artery slides inside its wide holes instead of pinching
//   b16 15.0-19.2 spare blood pools swell beside the artery, close; pull back to the whole neck
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { render3d, sdfObject, sphereSet, groundPlane, smax, setPart, noise3, orbit, sdRoundBox, sdCapsule, sdTorus } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom, vignette } from "../../../../toolkits/pixel-space/kit/lit.js";
import { renderPerch, owlPose } from "./s01-perch.js";
import { spine } from "./spine.js";
import { ease, seg, lerp, local, DEG, studioSky, LIGHT, OUTLINE, frameInk } from "./common.js";

const NAVY = "#06143a";
const pulseAt = (τ) => (y) => Math.max(0, Math.sin(y * 4 - τ * 6)) ** 6;
const twist = (n, total) => Array.from({ length: n }, (_, i) => total * ((i + 1) / (n + 1)));

function finish(g, strength = 0.45) {
  bloom(g.fb, { threshold: 0.78, radius: 6, strength });
  vignette(g.fb, { amount: 0.2, color: NAVY });
  frameInk(g.fb);
}

function drawChain(g, τ, o, camera) {
  render3d(g.fb, { camera, light: LIGHT, sky: studioSky(τ), objects: [spine(o)], outline: OUTLINE });
  finish(g);
}

// ---------- the 10x shot: one vertebra wing seen straight down its hole ----------
const HR = 1.0, AR = HR / 10; // hole radius, artery radius: the ledger's "about 10x wider"
function holePlate(τ, ring, ox = 0, oz = 0) {
  const map = (x, y, z) => {
    const rh = Math.hypot(x - ox, z - oz);
    let d = sdRoundBox(x, y, z, 3.6, 0.32, 3.6, 0.1);
    d = smax(d, -(rh - HR), 0.03);
    const dr = sdTorus(x - ox, y - 0.33, z - oz, HR + 0.02, 0.045); // the paper-white rim that marks the hole's edge
    const da = sdCapsule(x, y, z, 0, -6, 0, 0, 0.22, 0, AR); // ends flush with the bone's top face
    let p = 1;
    if (dr < d) { d = dr; p = 3; }
    if (da < d) { d = da; p = 2; }
    setPart(p);
    return d;
  };
  const material = (h) => {
    h.wrap = 0.3; h.rim = 0.8;
    if (h.part === 2) {
      const pu = Math.max(0, Math.sin(-h.y * 2.5 - τ * 6)) ** 4;
      h.r = 0.92 + 0.08 * pu; h.g = 0.07 + 0.4 * pu; h.b = 0.15 + 0.2 * pu; h.spec = 0.8; h.shin = 30;
      h.er = 0.45 + 0.6 * pu; h.eg = 0.02 + 0.2 * pu; h.eb = 0.05;
    } else if (h.part === 3) {
      h.r = 1.0; h.g = 0.97; h.b = 0.9; h.er = 0.55 * ring; h.eg = 0.53 * ring; h.eb = 0.48 * ring; h.spec = 0.2;
    } else {
      const n = noise3(h.x * 9, h.y * 9, h.z * 9, 4);
      h.r = 1.0 - 0.06 * n; h.g = 0.94 - 0.08 * n; h.b = 0.78 - 0.1 * n; h.spec = 0.2;
    }
  };
  return sdfObject({ map, bound: [0, 0, 0, 7], material, id: "hole-plate" });
}

function holeShot(g, τ, u) {
  // u: 0-4.2 s inside b14. The meter counts 1x-10x from b14+0.4 over 2.4 s; the widths pop in step with it.
  const pop = (k) => ease.outBack(seg(u, 0.45 + k * 0.24, 0.7 + k * 0.24));
  const merge = ease.inOut(seg(u, 3.0, 3.8));
  const xs = [], ys = [], zs = [], rs = [];
  for (let k = 0; k < 10; k++) {
    xs.push((k - 4.5) * 2 * AR * (1 - merge)); ys.push(0.55); zs.push(0);
    rs.push(AR * 0.96 * pop(k) * (1 - merge * 0.999));
  }
  const widths = sphereSet({ n: 10, x: Float32Array.from(xs), y: Float32Array.from(ys), z: Float32Array.from(zs), r: Float32Array.from(rs),
    shadowOnGround: false, outline: true, material: (h) => { h.r = 0.95; h.g = 0.12; h.b = 0.2; h.spec = 0.7; h.shin = 30; h.er = 0.4; h.eg = 0.03; h.eb = 0.06; h.wrap = 0.5; } });
  const ring = 0.6 + 0.4 * Math.sin(u * 5) ** 2;
  const k = ease.inOut(seg(u, 0, 4.2));
  render3d(g.fb, {
    camera: { pos: [0, lerp(8.6, 7.4, k), 0.45], target: [0, 0, 0], fov: 34 },
    light: { ...LIGHT, dir: [-0.35, 0.9, 0.3] },
    sky: studioSky(τ),
    ground: groundPlane({ y: -3.2, material: (h) => { h.r = 0.03; h.g = 0.07; h.b = 0.2; } }),
    objects: [holePlate(τ, ring)],
    spheres: [widths],
    outline: OUTLINE,
  });
  finish(g, 0.5);
}

// b15, first half: the same hole, seen end-on, swings round as the neck twists; the artery stays put and slides
// across its room instead of being pinched by the bone
function slideShot(g, τ, u) {
  // u: 0-1.8 s. The hole's centre travels on an arc (the wing turns about the neck); the artery lags, so it wanders
  // from the centre toward the rim and back, never touching it (hole radius 1.0, artery 0.1, travel up to 0.62).
  const a = Math.sin(u * 2.6) * 0.62;
  const ox = Math.sin(u * 3.4) * 0.62 * Math.cos(u * 0.8), oz = -a * 0.55;
  render3d(g.fb, {
    camera: { pos: [0, lerp(9.6, 8.6, seg(u, 0, 1.8)), lerp(0.45, 1.8, ease.inOut(seg(u, 0.6, 1.8)))], target: [0, 0, 0], fov: 34 },
    light: { ...LIGHT, dir: [-0.35, 0.9, 0.3] },
    sky: studioSky(τ),
    ground: groundPlane({ y: -3.2, material: (h) => { h.r = 0.03; h.g = 0.07; h.b = 0.2; } }),
    objects: [holePlate(τ, 0.8, ox, oz)],
    outline: OUTLINE,
  });
  finish(g, 0.5);
}

export default sequence({
  id: "s05-artery",
  span: ["b12"],
  layers: [
    layer("artery", (g, t, ctx) => {
      const τ = local(t, ctx);
      if (τ < 1.5) {
        // the owl with its head wound right round; the camera pushes in toward the neck
        const u = seg(τ, 0, 1.5);
        const pose = owlPose(0, { head: { yaw: 270 * DEG, pitch: 0, tilt: 0 }, eyes: { open: 1, look: [0, 0], pupil: 0.5, tilt: 0.3 }, puff: 1.06 });
        const cam = { pos: orbit([0, 0.45, 0], lerp(6.0, 3.2, ease.inOut(u)), 0.9 - 0.5 * u, 0.12), target: [0, 0.35, 0], fov: 32 };
        renderPerch(g, τ + 60, cam, pose);
      } else if (τ < 3.6) {
        // the neck in x-ray: fourteen bones twisting, the artery a glowing red line up through their holes
        const u = seg(τ, 1.5, 3.6);
        const total = lerp(120, 200, ease.inOut(u)) * DEG;
        drawChain(g, τ, { n: 14, dy: 0.275, R: 0.5, artery: { r: 0.015, slack: 1 }, yaws: twist(14, total), skull: { kind: "owl" }, pulse: pulseAt(τ), glow: 0.6, id: "x-neck" },
          { pos: orbit([0.3, 2.3, 0], lerp(3.6, 2.4, ease.inOut(u)), 0.5 + 0.35 * u, 0.25), target: [0.35, lerp(2.4, 1.9, u), 0], fov: 32 });
      } else if (τ < 7.2) {
        // three big vertebrae; each hole lights in turn as the artery threads it; then the camera rises to look down a hole
        const u = τ - 3.6;
        const R = 1.0, hx = 0.95 * R;
        const lit = (i) => Math.max(0, 1 - Math.abs(u - (0.5 + (2 - i) * 0.7)) * 2.2) * 0.7;
        const rise = ease.inOut(seg(u, 2.4, 3.6));
        drawChain(g, τ, { n: 3, dy: 0.55, R, artery: { r: 0.03, slack: 0.3 }, yaws: [8 * DEG, 0, -8 * DEG], flash: lit, pulse: pulseAt(τ), id: "three" },
          { pos: orbit([hx, 0.8, 0], lerp(3.2, 2.7, rise), lerp(0.5, 0.15, rise), lerp(0.45, 1.2, rise)), target: [hx, lerp(0.75, 0.55, rise), 0], fov: 32 });
      } else if (τ < 11.4) {
        holeShot(g, τ, τ - 7.2);
      } else if (τ < 13.2) {
        slideShot(g, τ, τ - 11.4);
      } else if (τ < 15.0) {
        // the neck twists; the artery slides inside its wide holes instead of being pinched
        const u = seg(τ, 13.2, 15.0);
        const per = 14 * DEG * ease.inOut(seg(u, 0.1, 0.8));
        const yaws = [0, 1, 2, 3, 4].map((i) => i * per);
        drawChain(g, τ, { n: 5, dy: 0.55, R: 1.0, artery: { r: 0.03, slack: lerp(0.2, 1, ease.inOut(seg(u, 0.1, 0.8))) }, yaws, pulse: pulseAt(τ), id: "slide" },
          { pos: orbit([0.9, 1.4, 0], 4.4, 0.35 + 0.4 * u, 0.35), target: [0.9, 1.4, 0], fov: 32 });
      } else {
        // spare blood pools swell beside the artery, close; then pull back to the whole neck
        const u = τ - 15.0;
        const fill = (t0) => ease.outBack(seg(u, t0, t0 + 0.5));
        if (u < 2.4) {
          drawChain(g, τ, { n: 7, dy: 0.55, R: 0.62, artery: { r: 0.0186, slack: 1 }, yaws: twist(7, 60 * DEG), sacs: [{ i: 4, side: 1, fill: fill(0.2) }, { i: 2, side: -1, fill: fill(0.9) }], pulse: pulseAt(τ), glow: 0.3, id: "pools" },
            { pos: orbit([0.55, 1.9, 0], lerp(2.6, 3.4, u / 2.4), 0.5 + 0.5 * (u / 2.4), 0.3), target: [0.55, 1.85, 0], fov: 32 });
        } else {
          const v = seg(u, 2.4, 4.2);
          drawChain(g, τ, { n: 14, dy: 0.275, R: 0.5, artery: { r: 0.015, slack: 1 }, yaws: twist(14, (120 + 100 * v) * DEG), sacs: [{ i: 11, side: 1, fill: 1 }, { i: 7, side: -1, fill: 1 }, { i: 3, side: 1, fill: 1 }], skull: { kind: "owl" }, pulse: pulseAt(τ), glow: 1, id: "whole" },
            { pos: orbit([0, 2.6, 0], lerp(4.6, 8.5, ease.inOut(v)), lerp(1.2, 2.2, v), lerp(0.4, 0.3, v)), target: [0, 2.2, 0], fov: 32 });
        }
      }
    }),
  ],
});
