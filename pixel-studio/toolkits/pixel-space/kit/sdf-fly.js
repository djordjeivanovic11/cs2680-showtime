// A biting fly (horsefly / stable fly) for the SDF renderer: banded abdomen, big green compound eyes, two glassy wings, six legs.
// Pure function of its pose. Fly space: +x forward, +y up, +z left; the body is about 1 unit long (scale it with `scale`).
// pose = { pos, scale, yaw, pitch, roll, flap (cycles, wings), legs 0-1 (0 tucked while flying, 1 reaching down/forward to land),
//          hover 0-1 (extra wing blur amplitude) , id }
import { sdfObject, sdEllipsoid, sdCapsule, sdSphere, smin, setPart, clamp01, mix, render3d } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";
const { abs, sin, cos, PI } = Math;
const BODY = 0, EYE = 1, WING = 2, LEG = 3, ABD = 4, HEAD = 5;

export function fly(pose = {}) {
  const P = { pos: [0, 0, 0], scale: 1, yaw: 0, pitch: 0, roll: 0, flap: 0, legs: 0, ...pose };
  const R = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll)));
  const RT = tr3(R);
  const wa = sin(P.flap * PI * 2) * 0.32 + 0.5;      // wing angle (radians) about the body's long axis
  const L = clamp01(P.legs);
  const map = (x, y, z) => {
    const q = [0, 0, 0];
    ap3(RT, x, y, z, q);
    const qx = q[0], qy = q[1], qz = q[2];
    let d = sdEllipsoid(qx, qy, qz, 0.2, 0.15, 0.15), pid = BODY;                      // thorax
    const ab = sdEllipsoid(qx + 0.36, qy - 0.01, qz, 0.3, 0.14, 0.14);                  // abdomen
    if (ab < d) pid = ABD;
    d = smin(d, ab, 0.06);
    const hd = sdSphere(qx - 0.24, qy - 0.02, qz, 0.11);
    if (hd < d) pid = HEAD;
    d = smin(d, hd, 0.04);
    const az = abs(qz);
    const e = sdEllipsoid(qx - 0.29, qy + 0.0, az - 0.075, 0.075, 0.085, 0.085);       // compound eyes
    if (e < d + 0.01) pid = EYE;
    d = e < d ? e : smin(d, e, 0.01);
    d = smin(d, sdCapsule(qx, qy, qz, 0.33, -0.05, 0, 0.42, -0.1, 0, 0.012), 0.02);     // proboscis
    // wings: thin flat ellipsoids hinged on the thorax's top, swept back, rotating about x
    const c = cos(wa), s = sin(wa);
    const wz = az - 0.1, wy = qy - 0.12;
    const wy2 = wy * c - wz * s, wz2 = wy * s + wz * c;
    const w = sdEllipsoid(qx + 0.2, wy2 - 0.02, wz2 - 0.3, 0.17, 0.008, 0.38);
    if (w < d) pid = WING;
    d = w < d ? w : smin(d, w, 0.01);
    // legs: three a side; tucked under the body in flight, reaching down and out when landing
    let dl = 1e9;
    for (let i = 0; i < 3; i++) {
      const lx = 0.12 - i * 0.12;
      const a = [lx, -0.1, 0.07], b = [lx + (i === 0 ? 0.12 : i === 1 ? 0.0 : -0.14) * L, -0.1 - 0.22 * L - 0.04, 0.13 + 0.12 * L];
      dl = Math.min(dl, sdCapsule(qx, qy, az, a[0], a[1], a[2], b[0], b[1], b[2], 0.012));
    }
    if (dl < d) pid = LEG;
    d = smin(d, dl, 0.015);
    setPart(pid);
    return d;
  };
  const material = (h) => {
    h.spec = 0.3; h.shin = 20; h.rim = 1.2; h.wrap = 0.1;
    const part = h.part;
    if (part === EYE) { const m = 0.5 + 0.5 * sin(h.ly * 60); h.r = mix(0.28, 0.5, m); h.g = mix(0.07, 0.12, m); h.b = mix(0.05, 0.08, m); h.spec = 0.9; h.shin = 40; return; }
    if (part === WING) { h.r = 0.72; h.g = 0.76; h.b = 0.8; h.spec = 0.6; h.shin = 30; h.er = 0.02; h.eg = 0.02; h.eb = 0.03; return; }
    if (part === ABD) { const q = [0, 0, 0]; ap3(RT, h.lx, h.ly, h.lz, q); const band = Math.floor((q[0] + 0.7) * 11) % 2; h.r = band ? 0.2 : 0.3; h.g = band ? 0.19 : 0.28; h.b = band ? 0.17 : 0.25; return; }
    if (part === LEG) { h.r = 0.1; h.g = 0.08; h.b = 0.07; return; }
    h.r = 0.3; h.g = 0.28; h.b = 0.26;
  };
  return sdfObject({ map, bound: [0, 0, 0, 0.9], origin: P.pos, scale: P.scale, material, id: "fly" + (pose.id || ""), outline: true });
}
export const meta = [{ name: "sdfFly.fly", tags: ["3d", "sdf", "animal", "insect", "fly"], params: { flap: "wing cycles", legs: "0-1 reach" },
  demo: { w: 120, h: 120, draw: (g, t) => render3d(g.fb, { camera: { pos: [0.9, 0.5, 1.1], target: [0, 0, 0], fov: 36 }, light: { dir: [0.5, 0.8, 0.5] }, sky: () => [0.75, 0.84, 0.9], objects: [fly({ flap: t * 6 })] }) } }];
