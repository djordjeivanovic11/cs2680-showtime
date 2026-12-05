// Floating bath toys for the SDF renderer (kit/sdf.js): a duck, a beaver, a turtle and a frog, each a soft hollow-plastic
// toy with a painted face (eyes and lids from kit faceLayer), sitting on the waterline. Parametric colour (a fade toward
// sun-bleached white), mood, blink, look, a bob tilt, and a crack pattern for weathered plastic. Plus toyCrowd(): sphere
// impostors in the four toys' colours with little dot eyes, for crowds of thousands.
//
// Toy space (units): +y up, +z forward (the face looks along +z), the waterline at y = 0; a toy is about 1 unit long and
// 1 unit tall. scale = metres per unit (a real bath toy is about 0.1 m: scale 0.1).
//
// toy = {
//   kind: "duck" | "beaver" | "turtle" | "frog",
//   pos [x,y,z] (the waterline centre), yaw, pitch (+ nose down), roll, scale,
//   color [r,g,b] (default by kind), fade 0-1 (toward bleached white), crack 0-1 (weathering lines),
//   face: { mood ("neutral"|"wide"|"happy"|"worry"|"smug"|"scared"), blink 0-1, look [x,y], open 0-1 (mouth) },
//   id,
// }
// Exports bathToy(toy) -> sdfObject; TOY_COLORS; toyCrowd({...}) -> sphereSet.
// Pure functions: no clocks, no randomness except integer hashes.

import { sdfObject, sphereSet, sdSphere, sdEllipsoid, sdCapsule, sdRoundBox, sdTorus, smin, setPart, clamp01, mix, faceLayer, voronoi2, vor, hash3 } from "./sdf.js";
import { rotX, rotY, rotZ, mul3, tr3, ap3 } from "./sdf-assets.js";

const { abs, min, max, sqrt, sin, cos, floor } = Math;

/** The four toys' colours (yellow ducks, red beavers, blue turtles, green frogs) and their trim. */
export const TOY_COLORS = {
  duck: { body: [1.0, 0.82, 0.12], trim: [1.0, 0.48, 0.08] },
  beaver: { body: [0.86, 0.16, 0.12], trim: [0.98, 0.95, 0.88] },
  turtle: { body: [0.16, 0.42, 0.95], trim: [0.42, 0.7, 1.0] },
  frog: { body: [0.22, 0.78, 0.22], trim: [0.85, 0.95, 0.4] },
};
export const TOY_KINDS = ["duck", "beaver", "turtle", "frog"];
const BLEACH = [0.93, 0.91, 0.84];

const BODY = 1, HEAD = 2, TRIM = 3, EYE = 4, TOOTH = 5;

// per kind: the shape (local units) and where the face sits (head centre, radius)
function shapeOf(kind) {
  if (kind === "beaver") return {
    head: [0, 0.55, 0.32], hr: 0.27,
    map(x, y, z) {
      let pid = BODY;
      let d = sdEllipsoid(x, y - 0.18, z + 0.02, 0.46, 0.4, 0.5);
      const dh = sdEllipsoid(x, y - 0.55, z - 0.32, 0.27, 0.25, 0.26);
      d = smin(d, dh, 0.12); if (dh < d + 0.02) pid = HEAD;
      // ears
      const de = min(sdSphere(x - 0.19, y - 0.76, z - 0.26, 0.07), sdSphere(x + 0.19, y - 0.76, z - 0.26, 0.07));
      d = smin(d, de, 0.04);
      // muzzle
      const dm = sdEllipsoid(x, y - 0.47, z - 0.53, 0.14, 0.1, 0.09);
      if (dm < d) pid = HEAD; d = smin(d, dm, 0.05);
      // two buck teeth
      const dt = min(sdRoundBox(x - 0.035, y - 0.37, z - 0.58, 0.03, 0.045, 0.02, 0.01), sdRoundBox(x + 0.035, y - 0.37, z - 0.58, 0.03, 0.045, 0.02, 0.01));
      if (dt < d) { d = dt; pid = TOOTH; }
      // the flat paddle tail
      const dtl = sdRoundBox(x, y - 0.06, z + 0.62, 0.17, 0.035, 0.22, 0.03);
      if (dtl < d) pid = TRIM; d = smin(d, dtl, 0.06);
      setPart(pid);
      return d;
    },
  };
  if (kind === "turtle") return {
    head: [0, 0.28, 0.6], hr: 0.19,
    map(x, y, z) {
      let pid = BODY;
      // the domed shell and its rim
      let d = sdEllipsoid(x, y - 0.1, z, 0.52, 0.36, 0.56);
      d = max(d, -(y + 0.04));
      const drim = sdTorus(x, (y - 0.04) * 1.6, z * 0.93, 0.48, 0.06);
      if (drim < d) pid = TRIM; d = smin(d, drim, 0.04);
      // head on a short neck
      const dh = sdEllipsoid(x, y - 0.28, z - 0.6, 0.19, 0.17, 0.2);
      const dn = sdCapsule(x, y, z, 0, 0.16, 0.36, 0, 0.24, 0.55, 0.1);
      const dhn = smin(dh, dn, 0.06);
      if (dhn < d) pid = HEAD; d = smin(d, dhn, 0.04);
      // four flippers
      let df = 1e9;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) df = min(df, sdEllipsoid(x - sx * 0.46, y - 0.0, z - sz * 0.3, 0.16, 0.05, 0.1));
      if (df < d) pid = HEAD; d = smin(d, df, 0.03);
      setPart(pid);
      return d;
    },
  };
  if (kind === "frog") return {
    head: [0, 0.42, 0.18], hr: 0.32,
    map(x, y, z) {
      let pid = BODY;
      let d = sdEllipsoid(x, y - 0.22, z, 0.5, 0.36, 0.48);
      // the two eye bumps on top
      const db = min(sdSphere(x - 0.2, y - 0.5, z - 0.2, 0.15), sdSphere(x + 0.2, y - 0.5, z - 0.2, 0.15));
      if (db < d) pid = EYE; d = smin(d, db, 0.06);
      // folded back legs and front feet
      const dl = min(sdEllipsoid(x - 0.42, y - 0.08, z + 0.12, 0.16, 0.12, 0.28), sdEllipsoid(x + 0.42, y - 0.08, z + 0.12, 0.16, 0.12, 0.28));
      const dff = min(sdEllipsoid(x - 0.24, y - 0.0, z - 0.38, 0.1, 0.05, 0.09), sdEllipsoid(x + 0.24, y - 0.0, z - 0.38, 0.1, 0.05, 0.09));
      const dlg = min(dl, dff);
      if (dlg < d) pid = TRIM; d = smin(d, dlg, 0.05);
      setPart(pid);
      return d;
    },
  };
  // duck
  return {
    head: [0, 0.66, 0.24], hr: 0.29,
    map(x, y, z) {
      let pid = BODY;
      let d = sdEllipsoid(x, y - 0.14, z + 0.04, 0.44, 0.34, 0.54);
      // the upturned tail
      d = smin(d, sdEllipsoid(x, y - 0.36, z + 0.5, 0.16, 0.16, 0.12), 0.12);
      // the head on its chest
      const dh = sdSphere(x, y - 0.66, z - 0.24, 0.29);
      if (dh < d + 0.03) pid = HEAD; d = smin(d, dh, 0.12);
      // the beak
      const dk = sdEllipsoid(x, y - 0.58, z - 0.55, 0.15, 0.06, 0.13);
      if (dk < d) pid = TRIM; d = min(d, dk);
      // little wings
      const dw = min(sdEllipsoid(x - 0.4, y - 0.24, z + 0.02, 0.08, 0.15, 0.26), sdEllipsoid(x + 0.4, y - 0.24, z + 0.02, 0.08, 0.15, 0.26));
      d = smin(d, dw, 0.04);
      setPart(pid);
      return d;
    },
  };
}

/** One floating bath toy as an SDF object (see the header for the pose). */
export function bathToy(toy = {}) {
  const kind = toy.kind || "duck";
  const S = shapeOf(kind);
  const pal = TOY_COLORS[kind] || TOY_COLORS.duck;
  const fade = clamp01(toy.fade || 0), crack = clamp01(toy.crack || 0);
  const tint = (c) => [mix(c[0], BLEACH[0], fade), mix(c[1], BLEACH[1], fade), mix(c[2], BLEACH[2], fade)];
  const body = tint(toy.color || pal.body), trim = tint(pal.trim);
  const face = { mood: "happy", blink: 0, look: [0, 0], open: 0, ...(toy.face || {}) };
  const R = mul3(rotY(toy.yaw || 0), mul3(rotX(toy.pitch || 0), rotZ(toy.roll || 0)));
  const RT = tr3(R);
  const q = [0, 0, 0];
  const map = (x, y, z) => { ap3(RT, x, y, z, q); return S.map(q[0], q[1], q[2]); };
  const hc = S.head, hr = S.hr;
  const seed = toy.seed ?? 3;
  const material = (h) => {
    ap3(RT, h.lx, h.ly, h.lz, q);
    const x = q[0], y = q[1], z = q[2];
    const part = h.part;
    let c = part === TRIM ? trim : part === TOOTH ? [0.98, 0.97, 0.9] : body;
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    h.spec = 0.55; h.shin = 36; h.rim = 1.1; h.wrap = 0.15;
    // the turtle's shell plates
    if (kind === "turtle" && part === BODY && y > 0.02) {
      const f = voronoi2(x * 5.2, z * 5.2, 11, 0.6);
      if (vor.f2 - f < 0.12) { h.r *= 0.62; h.g *= 0.66; h.b *= 0.78; }
    }
    // the frog's spots
    if (kind === "frog" && part === BODY && y > 0.25) {
      const f = voronoi2(x * 6, z * 6, 5, 0.9);
      if (f < 0.18 && (vor.id & 3) === 0) { h.r *= 0.7; h.g *= 0.8; h.b *= 0.6; }
    }
    // weathering cracks
    if (crack > 0) {
      const f = voronoi2(x * 7 + 3, (y + z) * 7, seed, 0.95);
      if (vor.f2 - f < 0.05 * crack && ((vor.id * 2654435761) >>> 0) % 100 < crack * 100) { h.r *= 0.45; h.g *= 0.42; h.b *= 0.4; h.spec = 0; }
    }
    // the face
    if (kind === "frog" && part === EYE) {
      // big googly eyes on the two bumps, looking forward
      const sx = x < 0 ? -1 : 1;
      const ex = x - sx * 0.2, ey = y - 0.5, ez = z - 0.2;
      if (ez > 0.02) {
        const bl = face.blink || 0;
        if (bl > 0.5 && abs(ey - 0.0) > 0.02) return;
        const lk = face.look || [0, 0];
        const r2 = (ex - lk[0] * 0.04) ** 2 + (ey - 0.01 - lk[1] * 0.04) ** 2;
        if (ex * ex + ey * ey < 0.13 * 0.13) { h.r = 1; h.g = 1; h.b = 0.97; h.spec = 0.8; }
        if (r2 < 0.065 * 0.065) { h.r = 0.06; h.g = 0.05; h.b = 0.08; }
        if ((ex + 0.02 - lk[0] * 0.04) ** 2 + (ey - 0.04 - lk[1] * 0.04) ** 2 < 0.02 * 0.02) { h.r = 1; h.g = 1; h.b = 1; }
      }
      return;
    }
    if (kind === "frog" && part === BODY && z > 0.2) {
      // the wide grin across the front
      const u = x / 0.5, v = y - 0.2;
      const arc = -0.02 - 0.09 * (1 - u * u) * (face.mood === "worry" ? -1 : 1);
      if (abs(u) < 0.62 && abs(v - arc) < 0.022) { h.r = 0.12; h.g = 0.22; h.b = 0.08; }
      return;
    }
    if (part === HEAD || part === BODY) {
      const dz = z - hc[2];
      if (dz > hr * 0.25) {
        const u = (x - hc[0]) / hr, v = (y - hc[1]) / hr;
        const f = { eyeX: 0.4, eyeY: 0.12, eyeW: 0.2, eyeH: 0.27, iris: [0.08, 0.06, 0.1], irisR: 0.85, slit: 0.75, mood: face.mood, blink: face.blink, look: face.look,
          mouth: kind === "duck" ? 0 : face.open || 0, mouthY: -0.42, mouthW: 0.22, nose: kind === "beaver" ? [0.3, 0.12, 0.08] : null, noseY: -0.18, cheek: kind !== "turtle" };
        faceLayer(h, u, v, f);
      }
    }
  };
  return sdfObject({ map, bound: [0, 0.35, 0, 1.0], origin: toy.pos || [0, 0, 0], scale: toy.scale ?? 1, material, id: toy.id || "toy-" + kind });
}

/**
 * A crowd of toys as sphere impostors: arrays x, y, z, r (n of them) and a kind index per toy (0 duck, 1 beaver, 2 turtle,
 * 3 frog; default by hash). Each sphere is painted in its toy's colour with two dot eyes on the side facing the camera
 * when it is big enough on screen (more than about 5 px). fade 0-1 bleaches them all.
 */
export function toyCrowd({ n, x, y, z, r, kinds = null, fade = 0, seed = 7, outline = true, shadowOnGround = false }) {
  const cols = TOY_KINDS.map((k) => {
    const c = TOY_COLORS[k].body;
    return [mix(c[0], BLEACH[0], fade), mix(c[1], BLEACH[1], fade), mix(c[2], BLEACH[2], fade)];
  });
  const material = (h) => {
    const i = h.part;
    const k = kinds ? kinds[i] : floor(hash3(i, seed, 1, 0) * 4);
    const c = cols[k & 3];
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.5; h.shin = 30; h.rim = 1;
    // dot eyes on the camera-facing side, when the sphere is big enough to carry them
    const rr = r[i];
    if (rr / h.px > 2.6) {
      // local (u, v) on the sphere in camera-facing coordinates: u along screen right, v up
      const nx = h.nx, ny = h.ny, nz = h.nz;
      const vx = h.vx, vy = h.vy, vz = h.vz;
      const facing = nx * vx + ny * vy + nz * vz;
      if (facing > 0.55) {
        // screen-right axis: up x view
        let ux = vz, uz = -vx; const ul = sqrt(ux * ux + uz * uz) || 1; ux /= ul; uz /= ul;
        const u = nx * ux + nz * uz, v = ny - vy * facing;
        const eye = (ex) => (u - ex) ** 2 + (v - 0.18) ** 2 < 0.13 * 0.13;
        if (eye(-0.28) || eye(0.28)) { h.r = 0.06; h.g = 0.05; h.b = 0.08; h.spec = 0; }
      }
    }
  };
  return sphereSet({ n, x, y, z, r, material, outline, shadowOnGround });
}

export const meta = [
  { name: "sdfBathtoys.bathToy", tags: ["3d", "sdf", "toy", "duck", "rubber duck", "beaver", "turtle", "frog", "face", "float", "plastic"],
    params: { kind: "duck|beaver|turtle|frog", pos: "[x,y,z] waterline", yaw: "rad", pitch: "rad", roll: "rad", scale: "m per unit", fade: "0-1", crack: "0-1", face: "{mood,blink,look,open}" },
    note: "floating bath toys with painted faces (yellow duck, red beaver, blue turtle, green frog), about 1 unit long; fade bleaches toward white, crack adds weathering lines" },
  { name: "sdfBathtoys.toyCrowd", tags: ["3d", "crowd", "impostor", "toy", "particles"],
    params: { n: "int", x: "Float32Array", y: "Float32Array", z: "Float32Array", r: "Float32Array", kinds: "Uint8Array|null", fade: "0-1" },
    note: "thousands of toys as coloured sphere impostors with dot eyes when near" },
];
