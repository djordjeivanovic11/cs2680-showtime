// Shots 1 (b1-b3, 0-7.2 s): a great horned owl on a branch under a teal night sky turns its head with the viewer, stops
// with them at 80 degrees, waits a beat, then keeps going until it faces its own tail (180). The head angle is the meter.
// Six cuts in 7.2 s: front close-up (the turn) / side wait / eye macro / side-high (it starts) / from behind (it whips round) / punch-in.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { render3d, groundPlane, sphereSet, sdfObject, sdCapsule, smin, setPart, orbit, smoothstep, hash3, noise3, fbm3 } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { owl } from "../../../../toolkits/pixel-space/kit/sdf-birds.js";
import { bloom, vignette } from "../../../../toolkits/pixel-space/kit/lit.js";
import { ease, seg, lerp, local, DEG, nightSky, FOG, LIGHT, OUTLINE } from "./common.js";

export const branch = (extra = {}) => sdfObject({
  id: "branch", bound: [0, -0.5, 0, 6.5], ...extra,
  map: (x, y, z) => {
    const wob = 0.05 * Math.sin(x * 1.7) + 0.03 * Math.sin(x * 4.1 + 1);
    let d = sdCapsule(x, y, z, -6, -0.62 + wob, 0, 6, -0.62 - wob, 0, 0.115 + 0.025 * Math.sin(x * 2.3));
    d = smin(d, sdCapsule(x, y, z, -1.6, -0.6, 0, -2.4, -0.2, 0.15, 0.045), 0.06);
    d = smin(d, sdCapsule(x, y, z, 2.0, -0.62, 0, 3.0, -0.35, -0.1, 0.04), 0.05);
    d += 0.012 * noise3(x * 9, y * 9, z * 9, 1);
    setPart(0);
    return d;
  },
  material: (h) => {
    const g = noise3(h.lx * 3, h.ly * 40, h.lz * 40, 2);
    const k = 0.75 + 0.5 * g;
    // bark with a mossy teal top
    const moss = smoothstep(0.55, 0.9, h.ny ?? 0);
    h.r = (0.45 - 0.2 * moss) * k; h.g = (0.27 + 0.2 * moss) * k; h.b = (0.15 + 0.08 * moss) * k; h.wrap = 0.1; h.rim = 0.9;
  },
});

export function yawAt(τ) {
  // viewer-matched turn to 80 degrees by 1.7 s, a wait, then on to 180 by 6.8 s (the meter's "owl" run)
  const a = 80 * ease.out(seg(τ, 0.1, 1.7));
  const b = 100 * ease.inOut(seg(τ, 4.2, 6.8));
  return (a + b) * DEG;
}

export function owlPose(τ, base = {}) {
  const yaw = yawAt(τ);
  const wait = seg(τ, 1.8, 2.4) * (1 - seg(τ, 4.0, 4.2));
  const blink = (c, w = 0.16) => (τ > c && τ < c + w ? Math.sin(Math.PI * seg(τ, c, c + w)) : 0);
  const shock = seg(τ, 5.9, 6.3) * (1 - seg(τ, 6.9, 7.2));
  const strain = Math.sin(τ * 38) * 0.012 * wait;
  return {
    pos: [0, 0, 0], yaw: -Math.PI / 2, lean: 0.03 * Math.sin(τ * 1.4),
    head: { yaw: yaw + strain, pitch: -0.04 + 0.08 * Math.sin(τ * 0.9) + 0.1 * wait, tilt: 0.28 * wait * Math.sin(Math.PI * seg(τ, 2.2, 4.2)) - 0.1 * shock },
    eyes: { open: 1 - 0.95 * Math.max(blink(0.9), blink(3.0, 0.2), blink(3.7, 0.2)) - 0.12 * wait, look: [0, 0], pupil: 0.45 + 0.4 * shock, tilt: 0.2 + 0.25 * wait },
    puff: 1 + 0.06 * wait + 0.1 * shock, wing: 0.15 * shock,
    ...base,
  };
}

const fireflies = (τ) => {
  const n = 26, xs = [], ys = [], zs = [], rs = [];
  for (let k = 0; k < n; k++) {
    const a = hash3(k, 1, 1, 4) * 6.28, d = 1.4 + hash3(k, 2, 1, 4) * 4.5;
    xs.push(Math.sin(a) * d * 1.0 + Math.sin(τ * (0.5 + hash3(k, 3, 1, 4)) + k) * 0.3);
    zs.push(-Math.cos(a) * d * 0.9 + Math.cos(τ * 0.7 + k * 2) * 0.25);
    ys.push(-0.6 + hash3(k, 4, 1, 4) * 3.2 + Math.sin(τ * 0.9 + k * 1.3) * 0.2);
    rs.push(0.035 + 0.025 * hash3(k, 5, 1, 4));
  }
  return { n, x: Float32Array.from(xs), y: Float32Array.from(ys), z: Float32Array.from(zs), r: Float32Array.from(rs) };
};

const ground = groundPlane({
  y: -7, maxDist: 4000,
  material: (h) => {
    const n = fbm3(h.x * 0.35, 0, h.z * 0.35, 3, 2);
    h.r = 0.05 + 0.04 * n; h.g = 0.22 + 0.1 * n; h.b = 0.28 + 0.08 * n; h.rim = 0;
  },
});

/** Draw the perch world: camera spec, owl pose, time (sky and fireflies). Shared with the last shot. */
export function renderPerch(g, τ, cam, pose, { ground: groundOverride } = {}) {
  const body = owl(pose);
  render3d(g.fb, {
    camera: cam,
    light: LIGHT,
    sky: nightSky(τ),
    fog: { color: FOG, density: 0.016, steps: 6 },
    ground: groundOverride || ground,
    spheres: [sphereSet({ ...fireflies(τ), shadowOnGround: false, outline: false, material: (h) => { h.r = 1; h.g = 0.82; h.b = 0.3; h.unlit = 1; h.er = 1.4; h.eg = 1.0; h.eb = 0.3; } })],
    objects: [body, branch()],
    outline: OUTLINE,
  });
  bloom(g.fb, { threshold: 0.78, radius: 7, strength: 0.42 });
  vignette(g.fb, { amount: 0.18, color: "#06143a" });
}

const cam = (az, el, r, ty, fov = 32, tx = 0) => ({ pos: orbit([tx, ty, 0], r, az, el), target: [tx, ty, 0], fov, roll: 0 });
const mixCam = (a, b, u) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], u)), target: a.target.map((v, i) => lerp(v, b.target[i], u)), fov: lerp(a.fov, b.fov, u), roll: lerp(a.roll || 0, b.roll || 0, u) });

/** The frame-one camera (also the loop's last camera): the owl full length, face to us, eyes about a third from the top. */
export const frameOne = () => cam(0.02, 0.04, 3.7, 0.3, 30);

export function perchCamera(τ) {
  if (τ < 1.8) return mixCam(frameOne(), cam(0.0, 0.03, 2.6, 0.55, 28), ease.inOut(seg(τ, 0.2, 1.8)));        // the turn: push to the face
  if (τ < 3.3) return mixCam(cam(0.95, 0.1, 4.6, 0.25, 33), cam(0.7, 0.14, 4.0, 0.3, 33), seg(τ, 1.8, 3.3));    // the wait, side on
  if (τ < 4.2) return mixCam(cam(1.3, 0.02, 3.3, 0.66, 28, 0.32), cam(1.2, 0.02, 2.6, 0.66, 26, 0.34), seg(τ, 3.3, 4.2)); // the eye, macro
  if (τ < 5.2) return mixCam(cam(2.3, 0.5, 4.8, 0.3, 34), cam(2.0, 0.55, 4.2, 0.3, 34), seg(τ, 4.2, 5.2));      // side-high: it starts
  if (τ < 6.2) return mixCam(cam(3.5, 0.0, 4.4, 0.4, 34), cam(3.2, 0.0, 3.5, 0.5, 32), ease.inOut(seg(τ, 5.2, 6.2)));  // from behind: the face whips round
  return mixCam(cam(3.2, 0.0, 3.5, 0.64, 28), cam(3.18, 0.0, 3.0, 0.64, 26), seg(τ, 6.2, 7.2));              // punch in on the arrival
}

export default sequence({
  id: "s01-perch",
  span: ["b1"],
  layers: [
    layer("perch", (g, t, ctx) => {
      const τ = local(t, ctx);
      renderPerch(g, τ, perchCamera(τ), owlPose(τ));
    }),
  ],
});
