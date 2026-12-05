// Shot 2 (b4-b7, 7.2-18.0 s): why the head has to turn. Eight cuts, one clear picture each:
// 1-2 your eyeball is a ball and rolls in its socket; 3 it stretches into an owl's tube eye; 4 bone rings clamp it;
// 5 it strains and barely moves; 6 the owl stares, eyes fixed; 7-8 so the whole head swings, and a light cone on the floor
// shows where those fixed eyes point.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { render3d, orbit, sphereSet, groundPlane, hash3 } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom, vignette } from "../../../../toolkits/pixel-space/kit/lit.js";
import { eye } from "./eyes.js";
import { renderPerch, owlPose } from "./s01-perch.js";
import { ease, seg, lerp, local, DEG, studioSky, LIGHT, OUTLINE, FOG } from "./common.js";

const snap = (a, b, u) => a + (b - a) * ease.snap(u);

function gazeAt(τ) {
  // three quick flicks: right, left, up-left; each lands hard
  if (τ < 0.4) return [snap(0, 0.85, seg(τ, 0.05, 0.4)), 0];
  if (τ < 0.85) return [snap(0.85, -0.85, seg(τ, 0.4, 0.8)), 0];
  if (τ < 1.3) return [snap(-0.85, -0.3, seg(τ, 0.85, 1.2)), snap(0, 0.6, seg(τ, 0.85, 1.2))];
  if (τ < 1.7) return [snap(-0.3, 0.9, seg(τ, 1.3, 1.65)), snap(0.6, -0.4, seg(τ, 1.3, 1.65))];
  if (τ < 2.1) return [snap(0.9, -0.5, seg(τ, 1.7, 2.05)), snap(-0.4, 0.3, seg(τ, 1.7, 2.05))];
  return [snap(-0.5, 0.0, seg(τ, 2.1, 2.4)), snap(0.3, 0, seg(τ, 2.1, 2.4))];
}

const sparks = (τ, n, r0, cx, cy, cz) => {
  const xs = [], ys = [], zs = [], rs = [];
  for (let k = 0; k < n; k++) {
    const a = hash3(k, 1, 1, 8) * 6.283, u = (τ * 1.8 + hash3(k, 2, 1, 8)) % 1, rr = r0 + u * 0.9;
    xs.push(cx + Math.cos(a) * rr); ys.push(cy + Math.sin(a) * rr); zs.push(cz + (hash3(k, 3, 1, 8) - 0.5) * 0.5); rs.push(0.07 * (1 - u));
  }
  return { n, x: Float32Array.from(xs), y: Float32Array.from(ys), z: Float32Array.from(zs), r: Float32Array.from(rs) };
};

const spark = (d) => sphereSet({ ...d, shadowOnGround: false, outline: false, material: (h) => { h.r = 1; h.g = 0.85; h.b = 0.4; h.unlit = 1; h.er = 1.4; h.eg = 1.0; h.eb = 0.3; } });

function eyeShot(g, τ) {
  // τ in 0..5.6 of the eye shots (E1-E5)
  let o, camera, shake = [0, 0, 0];
  if (τ < 2.4) {
    // E1/E2: the ball rolls. front, then the side with the socket
    const gz = gazeAt(τ);
    o = eye({ gaze: gz, m: 0, cup: 1 });
    camera = τ < 1.2
      ? { pos: orbit([0, 0, 0], lerp(10.4, 9.0, seg(τ, 0, 1.2)), 0.18 - 0.1 * seg(τ, 0, 1.2), 0.1), target: [0, 0.1, 0], fov: 32 }
      : { pos: orbit([0, 0, -0.2], lerp(10.4, 11, seg(τ, 1.2, 2.4)), 1.35 + 0.15 * seg(τ, 1.2, 2.4), 0.08), target: [0, 0, -0.3], fov: 32, roll: Math.PI / 2 * ease.inOut(seg(τ, 1.2, 1.5)) };
  } else if (τ < 3.8) {
    // E3: it stretches into a tube (side, vertical on screen)
    const u = seg(τ, 2.5, 3.5);
    const m = ease.outBack(u) * 0.97 + 0.03 * u;
    o = eye({ gaze: [0, 0], m: Math.min(1.08, m), cup: 1 - ease.inOut(seg(τ, 2.4, 2.9)) });
    camera = { pos: orbit([0, 0, -0.9], lerp(11, 12, seg(τ, 2.4, 3.8)), 1.5 + 0.1 * seg(τ, 2.4, 3.8), 0.1), target: [0, 0, -0.9 - 0.4 * seg(τ, 2.4, 3.6)], fov: 32, roll: Math.PI / 2 };
  } else if (τ < 5.4) {
    // E4: three rings slam on the tube, each with a flash and a kick of the camera
    const u = τ - 3.8;
    const rz = [0.15, -0.65, -1.45].map((z, i) => lerp(5, z, ease.outBack(seg(u, 0.1 + i * 0.35, 0.35 + i * 0.35))));
    const rings = rz.filter((z, i) => u > 0.1 + i * 0.35);
    const hit = [0.35, 0.7, 1.05].map((t0) => (u > t0 ? Math.exp(-(u - t0) * 9) : 0));
    const glow = Math.max(...hit);
    o = eye({ gaze: [0, 0], m: 1, cup: 0, rings, glow });
    shake = [Math.sin(u * 80) * 0.05 * glow, Math.cos(u * 70) * 0.05 * glow, 0];
    camera = { pos: orbit([0, 0, -0.7], lerp(12, 9.4, ease.inOut(seg(u, 0, 1.6))), 1.1 + 0.5 * seg(u, 0, 1.6), 0.25 + 0.15 * seg(u, 0, 1.6)), target: [0 + shake[0], 0 + shake[1], -0.7], fov: 32, roll: Math.PI / 2 * (1 - 0.8 * seg(u, 0, 1.6)) };
  }
  return { o, camera, τ };
}

export default sequence({
  id: "s02-eyes",
  span: ["b4"],
  layers: [
    layer("eyes", (g, t, ctx) => {
      const τ = local(t, ctx);
      if (τ < 5.4) {
        // E1-E4
        const { o, camera } = eyeShot(g, τ);
        const sparkSet = τ > 4.1 ? [spark(sparks(τ, 14, 1.0, 0, 0, -0.6))] : [];
        render3d(g.fb, { camera, light: LIGHT, sky: studioSky(τ), objects: [o], spheres: sparkSet, outline: OUTLINE });
        bloom(g.fb, { threshold: 0.8, radius: 6, strength: 0.4 });
        vignette(g.fb, { amount: 0.18, color: "#06143a" });
      } else if (τ < 7.0) {
        // E5: the tube strains in its rings; barely moves (about 3 degrees)
        const u = τ - 5.4;
        const jig = [Math.sin(u * 46) * 0.05 * (1 - seg(u, 1.0, 1.6)) * (0.4 + 0.6 * seg(u, 0, 0.1)), Math.sin(u * 37 + 1) * 0.03 * (1 - seg(u, 1.0, 1.6))];
        const o = eye({ gaze: [0, 0], m: 1, cup: 0, rings: [0.15, -0.65, -1.45], jig, glow: 0.5 + 0.5 * Math.sin(u * 20) * (1 - seg(u, 1.2, 1.6)) });
        const camera = { pos: orbit([0, 0, -0.6], lerp(11, 8, ease.inOut(seg(u, 0, 1.6))), 1.45, 0.1), target: [0, 0, -0.6], fov: 32, roll: Math.PI / 2 };
        render3d(g.fb, { camera, light: LIGHT, sky: studioSky(τ), objects: [o], spheres: [spark(sparks(τ, 16, 1.0, 0, 0, -0.6))], outline: OUTLINE });
        bloom(g.fb, { threshold: 0.8, radius: 6, strength: 0.4 });
        vignette(g.fb, { amount: 0.18, color: "#06143a" });
      } else if (τ < 7.8) {
        // E6: the owl stares: macro on the face, eyes fixed, a tiny tremor
        const u = τ - 7.0;
        const pose = owlPose(0, { head: { yaw: 0, pitch: 0, tilt: 0 }, eyes: { open: 1, look: [Math.sin(u * 60) * 0.08, 0], pupil: 0.5, tilt: 0.25 } });
        const camera = { pos: orbit([0, 0.62, 0], lerp(3.4, 2.8, seg(u, 0, 0.8)), 0.0, 0.0), target: [0, 0.62, 0], fov: 26, roll: 0 };
        renderPerch(g, τ + 20, camera, pose);
      } else {
        // E7-E8: so the whole head swings; the light cone on the floor shows where the fixed eyes point
        const u = τ - 7.8;            // 0..3
        let yaw;
        if (u < 1.0) yaw = 140 * DEG * ease.inOut(seg(u, 0.0, 1.0));
        else if (u < 2.0) yaw = lerp(140, -140, ease.inOut(seg(u, 1.0, 2.0))) * DEG;
        else yaw = lerp(-140, 0, ease.out(seg(u, 2.0, 3.0))) * DEG;
        const pose = owlPose(0, { head: { yaw, pitch: 0, tilt: 0 }, eyes: { open: 1, look: [0, 0], pupil: 0.55, tilt: 0.2 } });
        const FY = -0.75;
        const cone = groundPlane({
          y: FY, maxDist: 400,
          material: (h) => {
            const r = Math.hypot(h.x, h.z);
            const ang = Math.atan2(h.x, h.z);
            let da = Math.abs(((ang - yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
            da = Math.PI - da;
            const inCone = da < 0.3 && r > 0.3 && r < 4.2;
            const base = [0.05 + 0.04 * Math.min(1, r / 5), 0.3 - 0.06 * Math.min(1, r / 6), 0.4];
            h.rim = 0;
            if (inCone) { const f = (1 - r / 4.4) * (1 - da / 0.34); h.r = base[0] + 1.0 * f; h.g = base[1] + 0.7 * f; h.b = base[2] + 0.1 * f; h.er = f * 0.35; h.eg = f * 0.22; }
            else { h.r = base[0]; h.g = base[1]; h.b = base[2]; if (Math.abs(r - 3.2) < 0.03 || Math.abs(r - 4.4) < 0.03) { h.r = 0.4; h.g = 0.8; h.b = 0.85; } }
          },
        });
        const camera = u < 1.5
          ? { pos: orbit([0, 0, 0], lerp(6.0, 5.0, seg(u, 0, 1.5)), 0.0 + 0.3 * seg(u, 0, 1.5), 1.2 - 0.1 * seg(u, 0, 1.5)), target: [0, -0.1, -0.9], fov: 34 }
          : { pos: orbit([0, 0.1, 0], lerp(4.6, 4.0, seg(u, 1.5, 3.0)), lerp(2.6, 3.2, seg(u, 1.5, 3.0)), 0.42), target: [0, 0.35, 0], fov: 34 };
        renderPerch(g, τ + 40, camera, pose, { ground: cone });
      }
    }),
  ],
});
void FOG;
