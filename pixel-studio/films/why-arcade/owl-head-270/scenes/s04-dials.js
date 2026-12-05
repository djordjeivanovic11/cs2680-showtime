// Shot 4 (b10-b11, 22.8-29.4 s): a person and an owl from above, each inside a dial. The person's head turns and stops at 80
// degrees (a bright wall on the dial); the owl's keeps going to 270 (the number lands at 26.4 s), then swings the other way.
// Five cuts: overview / push to the owl / pull wide as 270 lands / low orbit as it swings back / rise.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { render3d, groundPlane, orbit } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { owl } from "../../../../toolkits/pixel-space/kit/sdf-birds.js";
import { bloom, vignette } from "../../../../toolkits/pixel-space/kit/lit.js";
import { personAbove } from "./person.js";
import { ease, seg, lerp, local, DEG, studioSky, LIGHT, OUTLINE } from "./common.js";

const P = { x: 0, z: 1.85 }, O = { x: 0, z: -1.6 };
const R0 = 1.2, R1 = 1.7;

/** Dial painted on the floor: ticks every 30 degrees, the swept band of the angle so far (and the other way), a wall at `wall`. */
function dial(cx, cz, sweep, other, tint, wall) {
  return (h) => {
    const dx = h.x - cx, dz = h.z - cz, r = Math.hypot(dx, dz);
    let c = [0.05, 0.22, 0.4];
    h.rim = 0;
    if (r < R1 + 0.5) c = [0.07, 0.32, 0.5];
    if (r > R0 - 0.06 && r < R1 + 0.08) {
      let a = Math.atan2(dx, dz); if (a < 0) a += Math.PI * 2;
      let b = Math.atan2(-dx, dz); if (b < 0) b += Math.PI * 2;
      if (r > R0 && r < R1) {
        c = [0.1, 0.4, 0.6];
        if (a <= sweep) c = [tint[0], tint[1], tint[2]];
        else if (other > 0 && b <= other) c = [tint[0] * 0.65, tint[1] * 0.65, tint[2] * 0.65];
        const m = a / (30 * DEG);
        if (Math.abs(m - Math.round(m)) < 0.04 && r > R1 - 0.22) c = [1, 0.97, 0.85];
        if (wall != null && Math.abs(a - wall) < 0.035) c = [1, 1, 0.9];
        const q = ((a / DEG) % 90) < 1.4 || ((a / DEG) % 90) > 88.6;
        if (q) c = [1, 0.97, 0.88];
      }
      if (Math.abs(r - R0) < 0.03 || Math.abs(r - R1) < 0.03) c = [0.8, 0.95, 0.9];
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
}

export default sequence({
  id: "s04-dials",
  span: ["b10"],
  layers: [
    layer("dials", (g, t, ctx) => {
      const τ = local(t, ctx);
      const pYaw = 80 * DEG * ease.out(seg(τ, 0.15, 1.2)) + Math.sin(τ * 45) * 0.018 * seg(τ, 1.2, 1.4) * (1 - seg(τ, 3.0, 3.4));
      let oYaw = 270 * DEG * ease.inOut(seg(τ, 0.15, 3.6));
      oYaw += (-540 * DEG) * ease.inOut(seg(τ, 4.5, 5.6));
      const swept = Math.max(0, oYaw), other = Math.max(0, -oYaw);
      const owlObj = owl({
        pos: [O.x, 0.95, O.z], yaw: -Math.PI / 2, lean: 0,
        head: { yaw: oYaw, pitch: 0, tilt: 0 },
        eyes: { open: 1, pupil: 0.55, tilt: 0.2 },
        puff: 1,
      });
      owlObj.s = 1.75;
      const person = personAbove({ origin: [P.x, 0.5, P.z], yaw: pYaw, scale: 1.12 });
      const ground = groundPlane({
        y: 0, maxDist: 200,
        material: (h) => {
          const nearP = Math.hypot(h.x - P.x, h.z - P.z) < Math.hypot(h.x - O.x, h.z - O.z);
          if (nearP) dial(P.x, P.z, pYaw, 0, [1.0, 0.8, 0.3], 80 * DEG)(h);
          else dial(O.x, O.z, swept, other, [1.0, 0.7, 0.2], null)(h);
        },
      });
      const tz = -0.5;
      let camera;
      if (τ < 1.6) camera = { pos: [0, lerp(9.5, 8.6, seg(τ, 0, 1.6)), tz - 5.2], target: [0, 0, tz], fov: 40 };
      else if (τ < 3.0) camera = { pos: orbit([0, 0, O.z], lerp(10.5, 8.5, ease.inOut(seg(τ, 1.6, 3.0))), -0.4 + 0.5 * seg(τ, 1.6, 3.0), lerp(0.9, 1.15, seg(τ, 1.6, 3.0))), target: [0, 0.2, O.z], fov: 38 };
      else if (τ < 3.9) camera = { pos: [0, lerp(8, 11, ease.out(seg(τ, 3.0, 3.9))), tz - 5.0], target: [0, 0, tz], fov: 40, roll: 0.07 * Math.sin(seg(τ, 3.5, 3.9) * Math.PI) };
      else if (τ < 5.3) camera = { pos: orbit([0, 0.5, O.z], 8.2, 0.2 + 2.6 * seg(τ, 3.9, 5.3), lerp(0.4, 0.3, seg(τ, 3.9, 5.3))), target: [0, 0.6, O.z], fov: 38 };
      else camera = { pos: orbit([0, 0.8, O.z], lerp(8.2, 6.6, ease.inOut(seg(τ, 5.3, 6.6))), 2.8 + 0.5 * seg(τ, 5.3, 6.6), lerp(0.3, 0.1, seg(τ, 5.3, 6.6))), target: [0, 0.8, O.z], fov: 34 };
      render3d(g.fb, {
        camera,
        light: LIGHT,
        sky: studioSky(τ),
        ground,
        objects: [person, owlObj],
        outline: OUTLINE,
      });
      bloom(g.fb, { threshold: 0.82, radius: 6, strength: 0.35 });
      vignette(g.fb, { amount: 0.18, color: "#06143a" });
    }),
  ],
});
