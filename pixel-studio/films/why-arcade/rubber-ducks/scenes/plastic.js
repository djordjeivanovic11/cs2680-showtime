// The plastic (b11): a calm sunny sea far from any beach. A few faded toys drift alone, far apart (most were never found);
// then one bleached duck, cracked by years of sun, crumbles into tiny flecks that spread through the water.
import { sphereSet, hash3, clamp01 } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { drawWorld, sunnySky, SUN_LIGHT, floatingToy, seaHeight, look, lerp, ease, seg, TAU } from "./common.js";

const CALM = (t) => ({ t, amp: 0.5, len: 18, chop: 0.3, dir: 1.2, storm: 0.05, seed: 11, palette: "sunny", light: [0.3, 0.5, -0.8], glint: 1 });

/** τ = shot time from 0 (61.33 s). */
export function plastic(g, τ) {
  const t = 61.33 + τ;
  const sea = CALM(t);
  const objs = [], spheres = [];
  if (τ < 2.3) {
    // wide: an empty bright sea with a few faded toys far apart
    const u = ease.io2(seg(τ, 0, 2.3));
    const lone = [["duck", -0.8, -5], ["turtle", 2.2, -9], ["frog", -2.6, -13], ["beaver", 3.6, -18]];
    for (const [kind, x, z] of lone) objs.push(floatingToy(sea, { kind, x, z, yaw: x * 0.3 + 0.5, scale: 0.55, fade: 0.75, face: { mood: "neutral" }, id: "lone-" + kind }));
    const camera = look([lerp(0, 0.8, u), 1.6, lerp(2, 0.5, u)], [lerp(0.3, 0.8, u), -0.6, -14], 48);
    drawWorld(g, { camera, sea, sky: sunnySky(t), light: SUN_LIGHT, objects: objs, near: 30 });
    return;
  }
  // close: the bleached duck, cracks spreading in the sun, then it breaks into flecks that drift apart
  const u = seg(τ, 2.3, 8);
  const crack = clamp01((τ - 2.3) / 1.8);
  const breakT = 4.2;
  const bx = 0, bz = -1.6;
  const camY = 0.75 + seaHeight(0, 0, sea) * 0.5;
  const camera = look([lerp(0.4, -0.2, u), camY + u * 0.6, lerp(0.2, 0.9, u)], [bx, seaHeight(bx, bz, sea) + 0.05, bz], lerp(40, 50, u));
  if (τ < breakT) {
    objs.push(floatingToy(sea, { kind: "duck", x: bx, z: bz, yaw: 0.4 + 0.1 * Math.sin(τ), scale: 0.36, fade: 0.88, crack, face: { mood: "worry", blink: 0, look: [0, 0.4] }, id: "bleached" }));
  }
  // flecks: born from the duck's body at breakT, drifting outward and sinking a little into the surface film
  const n = 900, age = τ - breakT;
  if (age > -0.1) {
    const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), R = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = hash3(i, 41, 1, 0) * TAU, r0 = Math.sqrt(hash3(i, 41, 2, 0)) * 0.13, sp = 0.05 + 0.3 * hash3(i, 41, 3, 0);
      const h0 = hash3(i, 41, 4, 0) * 0.3;
      const k = Math.max(0, age);
      const rr = r0 + sp * k * (1 + k * 0.2);
      X[i] = bx + Math.cos(a) * rr + Math.sin(k * 0.5 + i) * 0.02 * k;
      Z[i] = bz + Math.sin(a) * rr;
      const fall = Math.min(h0, k * 1.5 * h0);
      Y[i] = seaHeight(X[i], Z[i], sea) + (h0 - fall) * 0.36 + 0.004;
      R[i] = (0.01 + 0.018 * hash3(i, 41, 5, 0)) * (age < 0 ? 0 : 1);
    }
    const material = (h) => { const w = 0.85 + 0.15 * hash3(h.part, 41, 6, 0); h.r = w; h.g = w * 0.97; h.b = w * 0.88; h.spec = 0.3; };
    spheres.push(sphereSet({ n, x: X, y: Y, z: Z, r: R, material, outline: false, shadowOnGround: false }));
  }
  drawWorld(g, { camera, sea, sky: sunnySky(t), light: SUN_LIGHT, objects: objs, spheres, near: 16 });
}
