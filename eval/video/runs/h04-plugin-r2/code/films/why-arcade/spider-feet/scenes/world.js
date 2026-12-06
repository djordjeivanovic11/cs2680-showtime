// The web world at dawn: the golden silk orb-weaver laying her sticky spiral, a fly that hits the web, the camera.
// Every shot on the web is webShot(g, t, { camera, build, ... }); the builder's state is a pure function of `build`
// (spiral points laid, fractional).
import { render3d, clamp01, mix, orbit } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { fly } from "../../../../toolkits/pixel-space/kit/sdf-fly.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { spider, spiderFeet, spinneretOf } from "./spider.js";
import { makeWeb, drawWeb, dawnSky, DAWN_LIGHT, OUTLINE } from "./web.js";
const { sin, cos, atan2, floor, PI, hypot, min, max } = Math;

export const WEB = makeWeb({ R: 300, nRad: 42, spacing: 6.6, seed: 5 });
export const N_SPIRAL = WEB.spiral.length;
export const SUN = [70, 260];
const ANCHORS = [[[-120, 290], [-260, 620]], [[150, 280], [330, 640]], [[-280, -40], [-640, -120]], [[270, -150], [640, -330]], [[-60, -300], [-150, -640]]];

export const ease = {
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  out: (u) => 1 - (1 - u) ** 3,
  in: (u) => u * u * u,
  io: (u) => u * u * (3 - 2 * u),
};
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

/** The thrust of leg IV inside one attachment cycle u in [0, 1): a slow push, a fast pull (Briceño & Eberhard 2012). */
export function thrustOf(u) {
  if (u < 0.35) return 0;
  if (u < 0.85) return ease.io((u - 0.35) / 0.5);
  return 1 - ease.out((u - 0.85) / 0.15);
}

/** The builder at build position b (spiral points laid): her pose in the web plane. */
export function builder(b) {
  const i = Math.max(0, Math.min(N_SPIRAL - 2, floor(b)));
  const u = b - floor(b);
  const p0 = WEB.spiral[i], p1 = WEB.spiral[i + 1];
  // she walks the next spoke gap while the leg IV push happens near the end of each cycle
  const w = ease.io(clamp01(u / 0.6));
  const x = lerp(p0.x, p1.x, w), y = lerp(p0.y, p1.y, w);
  const heading = atan2(p1.y - p0.y, p1.x - p0.x);
  // body sits a little outward of the line (she stands on the spokes and the lap before)
  const rr = hypot(x, y) || 1;
  const out = 12;
  const spin = heading - PI / 2 + 0.25;
  const pose = { spin, walk: b * 0.5, stride: 7, thrust: thrustOf(u), raise: 0 };
  const spinTip = spinneretOf(pose);
  return { pos: [x + (x / rr) * out - spinTip[0] * 0.55, y + (y / rr) * out - spinTip[1] * 0.55, 0], pose, i, u, heading };
}

/** The fly stuck on the web: where, and how it struggles. */
export const FLY_AT = { x: -120, y: 30 };
export function flyObject(t, { arrive = -1, at = FLY_AT, scale = 14 } = {}) {
  // before `arrive` it flies in from the upper right; after, it is stuck and buzzes
  const k = arrive < 0 ? 1 : clamp01((t - arrive) / 0.5);
  const s = k < 1 ? 1 - ease.out(k) : 0;
  const pos = [at.x + s * 160, at.y + s * 90, 3 + s * 60];
  const stuck = k >= 1;
  const jit = stuck ? Math.sin(t * 47) * 0.6 : 0;
  return { obj: fly({ pos: [pos[0] + jit, pos[1], pos[2]], scale, yaw: 0.6 + (stuck ? Math.sin(t * 9) * 0.08 : 0), pitch: -1.2, roll: 0.2, flap: t * (stuck ? 9 : 26), legs: stuck ? 1 : 0.3, id: "f" }), pos, stuck };
}

/**
 * Draw one web shot.
 * o: camera, build (spiral points laid), flyT (time for the fly), flyArrive, showFly, spokeGlow, litUpTo, flashFrom,
 *    walk (override builder: { pos, pose }), bloomK, sky opts.
 */
export function webShot(g, t, o = {}) {
  const st = o.walker || builder(o.build ?? 400);
  const objects = spider({ pos: st.pos, scale: 1, ...st.pose, id: "hero" });
  let fl = null;
  if (o.showFly) { fl = flyObject(o.flyT ?? t, { arrive: o.flyArrive ?? -1, at: o.flyAt || FLY_AT }); objects.push(fl.obj); }
  render3d(g.fb, { camera: o.camera, light: DAWN_LIGHT, sky: dawnSky(t, o.sky || {}), objects, outline: OUTLINE, levels: 48, dof: o.dof || null });
  // silk on top, depth tested
  const spinTip = spinneretOf(st.pose);
  const tail = [st.pos[0] + spinTip[0], st.pos[1] + spinTip[1], spinTip[2] * 0.5];
  const feet = spiderFeet(st.pose);
  const extra = [];
  // the safety dragline and the new sticky line from the spinnerets back to the last attachment are drawn by drawWeb (tail)
  if (fl && fl.stuck) {
    // stuck strands: the spiral pulled toward the fly
    const fx = fl.pos[0], fy = fl.pos[1];
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * PI * 2 + 0.4;
      extra.push([[fx, fy, 2], [fx + cos(a) * 9, fy + sin(a) * 9, 0], { alpha: 0.7, color: [1, 0.9, 0.6] }]);
    }
  }
  drawWeb(g.fb, o.camera, WEB, { built: o.build ?? 400, tail: o.noTail ? null : tail, sun: SUN, anchors: ANCHORS, spokeGlow: o.spokeGlow || 0, litUpTo: o.litUpTo ?? -1, flashFrom: o.flashFrom, beadsPx: o.beadsPx ?? 3, extra, alpha: o.silkAlpha ?? 0.42 });
  bloom(g.fb, { threshold: 0.78, strength: o.bloomK ?? 0.4, radius: 3 });
  return { st, feet };
}

/** A camera looking at a point of the web plane from in front (z > 0), offset by az/el, at distance r. */
export function camAt(target, r, az = 0, el = 0, fov = 40, roll = 0) {
  return { pos: [target[0] + r * sin(az) * cos(el), target[1] + r * sin(el), target[2] + r * cos(az) * cos(el)], target, fov, roll };
}
