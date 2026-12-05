// Shot 3 (b8-b9, 18.0-22.8 s): the neck bones as bones. You have 7: each flashes as it is counted, the stack turns to about
// 80 degrees and stops. The owl has 14 in the same height, counted faster, and they keep twisting past 180.
// Four cuts: your stack / its top (the stop) / the owl's stack / the spiral from above.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { render3d, orbit } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { bloom, vignette } from "../../../../toolkits/pixel-space/kit/lit.js";
import { spine } from "./spine.js";
import { ease, seg, lerp, local, DEG, studioSky, LIGHT, OUTLINE } from "./common.js";

const twist = (n, total) => Array.from({ length: n }, (_, i) => total * ((i + 1) / (n + 1)));

export default sequence({
  id: "s03-bones",
  span: ["b8"],
  layers: [
    layer("bones", (g, t, ctx) => {
      const τ = local(t, ctx);
      let obj, cam;
      if (τ < 2.4) {
        // YOU: 7 chunky bones counted every 0.2 s, then the stack turns to 80 degrees and stops with a shudder
        const yaw = 80 * DEG * ease.out(seg(τ, 1.3, 2.0)) + Math.sin(τ * 55) * 0.014 * seg(τ, 2.0, 2.1) * (1 - seg(τ, 2.1, 2.4));
        const flash = (i) => { const t0 = 0.15 + i * 0.17; return τ > t0 ? Math.exp(-(τ - t0) * 6) * (τ < t0 + 0.8 ? 1 : 0) : 0; };
        obj = spine({ n: 7, dy: 0.55, R: 0.5, yaws: twist(7, yaw), flash, skull: { kind: "human" }, y0: 0, x0: 0, id: "you" });
        if (τ < 1.5) cam = { pos: orbit([0, 2.5, 0], lerp(13, 11.2, seg(τ, 0, 1.5)), 0.5 - 0.2 * seg(τ, 0, 1.5), 0.5), target: [0, 2.5, 0], fov: 32 };
        else cam = { pos: orbit([0, 3.7, 0], lerp(8.8, 7.4, seg(τ, 1.5, 2.4)), 0.9 + 0.5 * seg(τ, 1.5, 2.2), 0.4), target: [0, 3.9, 0], fov: 32 };
      } else {
        // THE OWL: 14 thin bones in the same height, counted in 1.1 s, then they twist on, past 180
        const u = τ - 2.4;
        const yaw = 205 * DEG * ease.inOut(seg(u, 1.1, 2.4));
        const flash = (i) => { const t0 = 0.1 + i * 0.08; return u > t0 ? Math.exp(-(u - t0) * 6) * (u < t0 + 0.8 ? 1 : 0) : 0; };
        obj = spine({ n: 14, dy: 0.275, R: 0.5, yaws: twist(14, yaw), flash, skull: { kind: "owl" }, y0: 0, x0: 0, id: "owl-neck" });
        if (u < 1.2) cam = { pos: orbit([0, 2.5, 0], lerp(13, 11.2, seg(u, 0, 1.2)), -0.6 + 0.3 * seg(u, 0, 1.2), 0.5), target: [0, 2.5, 0], fov: 32 };
        else cam = { pos: orbit([0, 2.5, 0], lerp(11.2, 8.4, seg(u, 1.2, 2.4)), -0.3 + 0.9 * seg(u, 1.2, 2.4), lerp(0.5, 1.15, ease.inOut(seg(u, 1.2, 2.4)))), target: [0, 2.3, 0], fov: 32 };
      }
      render3d(g.fb, {
        camera: cam,
        light: LIGHT,
        sky: studioSky(τ),
        objects: [obj],
        outline: OUTLINE,
      });
      bloom(g.fb, { threshold: 0.82, radius: 6, strength: 0.35 });
      vignette(g.fb, { amount: 0.18, color: "#06143a" });
    }),
  ],
});
