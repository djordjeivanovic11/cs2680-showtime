// Shot 6 (b17-b18, 48.6-56.4 s): back on the branch. The owl unwinds its 270 degrees (spinning back, "room"), settles facing
// you, then glances to your 80 and back, so the last picture is frame one (the loop). Four cuts.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { orbit } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { renderPerch, owlPose, frameOne } from "./s01-perch.js";
import { ease, seg, lerp, local, DEG } from "./common.js";

const cam = (az, el, r, ty, fov = 32, tx = 0) => ({ pos: orbit([tx, ty, 0], r, az, el), target: [tx, ty, 0], fov, roll: 0 });
const mix = (a, b, u) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], u)), target: a.target.map((v, i) => lerp(v, b.target[i], u)), fov: lerp(a.fov, b.fov, u), roll: 0 });

export default sequence({
  id: "s06-room",
  span: ["b17"],
  layers: [
    layer("room", (g, t, ctx) => {
      const τ = local(t, ctx);
      // the head: unwinds from 270 to 0 fast (overshoot), a small settle, then a playful turn to 80 and back to 0 by 7.3
      const unwind = 270 * (1 - ease.outBack(seg(τ, 0.2, 1.7)) * 1.0);
      const peek = 80 * ease.inOut(seg(τ, 4.6, 5.5)) * (1 - ease.inOut(seg(τ, 5.9, 7.0)));
      const yaw = (unwind + peek) * DEG;
      const blink = (c) => (τ > c && τ < c + 0.16 ? Math.sin(Math.PI * seg(τ, c, c + 0.16)) : 0);
      const dizzy = 0.18 * Math.sin(τ * 9) * seg(τ, 1.6, 2.0) * (1 - seg(τ, 2.0, 3.0));
      const base = owlPose(0);
      const pose = {
        ...base,
        lean: 0.03 * Math.sin(τ * 1.4) * (1 - seg(τ, 6.5, 7.3)),
        head: { yaw, pitch: -0.04 + dizzy * 0.4, tilt: 0.3 * Math.sin(Math.PI * seg(τ, 1.9, 3.2)) + dizzy },
        eyes: { open: 1 - 0.95 * Math.max(blink(3.0), blink(5.2)), look: [0, 0], pupil: 0.45 + 0.3 * (1 - seg(τ, 0, 1.5)), tilt: 0.2 },
        puff: 1 + 0.08 * Math.sin(Math.PI * seg(τ, 0.2, 2.6)),
      };
      let camera;
      if (τ < 1.9) camera = mix(cam(-2.2, 0.1, 5.2, 0.4, 34), cam(-1.0, 0.08, 4.4, 0.4, 34), ease.inOut(seg(τ, 0, 1.9)));        // wide, low: the spin back
      else if (τ < 3.6) camera = mix(cam(-0.5, 0.05, 4.4, 0.4, 30), cam(0.25, 0.05, 3.7, 0.42, 30), ease.inOut(seg(τ, 1.9, 3.6)));  // closer, orbiting to the front: it settles
      else if (τ < 5.2) camera = mix(cam(0.0, 0.03, 3.2, 0.5, 28), cam(0.0, 0.03, 3.6, 0.42, 29), seg(τ, 3.6, 5.2));                    // the face, eyes to us
      else camera = mix(cam(0.0, 0.03, 3.6, 0.42, 29), frameOne(), ease.inOut(seg(τ, 5.2, 7.3)));                                       // pull back to frame one
      renderPerch(g, Math.min(τ, 7.3) - 7.3, camera, pose);
    }),
  ],
});
