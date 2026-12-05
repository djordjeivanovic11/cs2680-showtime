// A chibi person for the SDF renderer (kit/sdf.js): a big round head with an expressive face (kit faceLayer), hair with
// a bun or a bob, a padded jacket with a scarf, trousers and boots, and two arms and legs in forward kinematics, so one
// rig stands, sits on a hay bale, lies back, points, waves, or holds a fist up with the little finger out (the
// "pinky test"). Reads at 40 px tall from the front, the side, the back and from above.
//
// Person space: +y up, +z forward (the face looks along +z), +x the person's left. Feet at y = 0 when standing,
// head top near y = 1.32 (about 1 unit = 1 metre for a child; the head is big on purpose).
//
// pose = {
//   pos [x,y,z], yaw (rad about y), lean (forward tilt of the torso, rad), sit 0-1 (0 stand, 1 seated: hips drop to
//        `seatY`, thighs forward), lie 0-1 (lean back on the elbows), seatY (default 0.42)
//   head: { yaw, pitch (+ looks up), tilt (roll) }   radians, relative to the torso
//   face: { mood ("neutral"|"wide"|"happy"|"worry"|"focus"|"smug"|"scared"), blink 0-1, mouth 0-1, look [x,y] -1..1 }
//   arms: { l: arm, r: arm }  arm = { raise (0 down, PI/2 forward, PI up), swing (rad, + outward), bend (elbow, rad, + up),
//           fist 0-1, pinky 0-1 (the little finger straightens out of the fist), wave (rad, hand roll) }
//   legs: { l: { lift, kick }, r: ... } small offsets on top of stand/sit (rad)
//   look: { skin, hair, jacket, jacketDark, scarf, trousers, boots, cheek, iris }  colours 0-1, and hair: "bun"|"bob"
// }
// Exports chibi(pose) -> sdfObject, chibiHand(pose, side) -> world position of a hand (for props and sight lines),
// chibiEye(pose) -> world position between the eyes. Pure functions: no clocks, no randomness.

import { sdfObject, sdSphere, sdRoundCone, sdCapsule, sdEllipsoid, sdTorus, smin, smax, setPart, clamp01, mix, smoothstep, noise3, faceLayer } from "./sdf.js";
import { rotX, rotY, rotZ, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, min, max, sin, cos, PI } = Math;

export const CHIBI_LOOKS = {
  harvest: { skin: [0.66, 0.42, 0.29], hair: [0.13, 0.08, 0.06], jacket: [0.44, 0.5, 0.2], jacketDark: [0.3, 0.34, 0.13], scarf: [1.0, 0.72, 0.18],
    trousers: [0.42, 0.24, 0.16], boots: [0.95, 0.9, 0.8], cheek: [0.95, 0.42, 0.36], iris: [0.33, 0.2, 0.1], hairStyle: "bun" },
  coral: { skin: [1.0, 0.76, 0.6], hair: [0.55, 0.26, 0.1], jacket: [0.96, 0.42, 0.32], jacketDark: [0.7, 0.24, 0.18], scarf: [0.2, 0.55, 0.62],
    trousers: [0.2, 0.24, 0.36], boots: [0.32, 0.2, 0.14], cheek: [1, 0.5, 0.45], iris: [0.2, 0.45, 0.35], hairStyle: "bob" },
};

// parts
const SKIN = 1, HAIR = 2, JACKET = 3, TROUSERS = 4, BOOTS = 5, SCARF = 6, HEAD = 7, NAIL = 8;

const v3 = (x, y, z) => [x, y, z];
const addv = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

/** Direction of a limb from (raise, swing) in torso space: raise 0 = down, PI/2 = forward (+z), PI = up; swing turns it out to `side`. */
function limbDir(raise, swing, side) {
  const r = [0, -cos(raise), sin(raise)];
  const a = swing * side;
  return [r[0] * cos(a) + r[2] * sin(a), r[1], -r[0] * sin(a) + r[2] * cos(a)];
}

/** The skeleton of a posed chibi in person space (before pos/yaw). */
function skeleton(pose) {
  const P = { lean: 0, sit: 0, lie: 0, seatY: 0.42, ...pose };
  const sit = clamp01(P.sit), lie = clamp01(P.lie);
  const hipY = mix(0.6, P.seatY, sit);
  const hip = [0, hipY, 0];
  // torso tilt: forward lean, minus a lean back when lying on the elbows
  const tilt = P.lean - lie * 0.95;
  const Rt = rotX(tilt);
  const chest = addv(hip, app(Rt, [0, 0.34, 0]));
  const neck = addv(hip, app(Rt, [0, 0.43, 0]));
  const head = { yaw: 0, pitch: 0, tilt: 0, ...P.head };
  const Rh = mul3(Rt, mul3(rotY(head.yaw), mul3(rotX(-head.pitch), rotZ(head.tilt))));
  const headC = addv(neck, app(Rh, [0, 0.19, 0.0]));
  const arms = {};
  for (const [k, side] of [["l", 1], ["r", -1]]) {
    const a = { raise: 0.15 + lie * 0.9, swing: 0.18, bend: 0.2 + lie * 0.6, fist: 0.6, pinky: 0, wave: 0, ...(P.arms?.[k] || {}) };
    const sh = addv(hip, app(Rt, [0.155 * side, 0.3, 0]));
    const d1 = app(Rt, limbDir(a.raise, a.swing, side));
    // the forearm bends up from the upper arm (about the upper arm's sideways axis)
    const d2 = app(Rt, limbDir(a.raise + a.bend, a.swing, side));
    const el = addv(sh, scl(d1, 0.2));
    const wr = addv(el, scl(d2, 0.18));
    const hand = addv(wr, scl(d2, 0.055));
    // little finger: out of the fist, pointing up from the knuckles (perpendicular to the forearm, towards world up)
    const up = [0, 1, 0];
    const dot = d2[1];
    const perp = nrm([up[0] - d2[0] * dot, up[1] - d2[1] * dot, up[2] - d2[2] * dot]);
    const pk = addv(hand, scl(perp, 0.035));
    const pkTip = addv(pk, scl(nrm(addv(scl(perp, 1), scl(d2, 0.15))), 0.075 * clamp01(a.pinky)));
    arms[k] = { sh, el, wr, hand, d2, a, pk, pkTip, side };
  }
  const legs = {};
  for (const [k, side] of [["l", 1], ["r", -1]]) {
    const l = { lift: 0, kick: 0, ...(P.legs?.[k] || {}) };
    const top = [0.075 * side, hipY - 0.02, 0];
    // standing: straight down; seated: thighs forward, shins down
    const thR = sit * (PI / 2) * (1 - lie * 0.25) + l.lift;
    const knee = addv(top, scl(limbDir(thR, 0.08, side), 0.26));
    const shR = sit * 0.15 + lie * 0.9 + l.kick;
    const ankle = addv(knee, scl(limbDir(shR, 0.04, side), 0.26 * (1 - 0.05 * sit)));
    legs[k] = { top, knee, ankle, side, shR };
  }
  return { P, hip, chest, neck, headC, Rt, Rh, arms, legs, lie };
}

const place = (pose, p) => {
  const R = rotY(pose.yaw || 0), o = pose.pos || [0, 0, 0];
  const w = app(R, p);
  return [o[0] + w[0], o[1] + w[1], o[2] + w[2]];
};
/** World position of a hand (side "l" | "r"); with tip = true, the tip of the little finger. */
export function chibiHand(pose = {}, side = "r", tip = false) { const s = skeleton(pose); return place(pose, tip ? s.arms[side].pkTip : s.arms[side].hand); }
/** World position between the eyes. */
export function chibiEye(pose = {}) { const s = skeleton(pose); return place(pose, addv(s.headC, app(s.Rh, [0, 0.0, 0.15]))); }

export function chibi(pose = {}) {
  const S = skeleton(pose);
  const look = { ...CHIBI_LOOKS.harvest, ...(typeof pose.look === "string" ? CHIBI_LOOKS[pose.look] : pose.look || {}) };
  const face = { mood: "neutral", blink: 0, mouth: 0, look: [0, 0], ...(pose.face || {}) };
  const RhT = tr3(S.Rh), RtT = tr3(S.Rt);
  const HR = 0.2; // head radius
  const tmp = [0, 0, 0];
  const bun = look.hairStyle !== "bob";
  // the capsule list: [ax, ay, az, bx, by, bz, ra, rb, part]
  const caps = [];
  const cap = (a, b, ra, rb, part) => caps.push(a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, part);
  for (const k of ["l", "r"]) {
    const A = S.arms[k];
    cap(A.sh, A.el, 0.062, 0.055, JACKET);            // padded sleeve
    cap(A.el, A.wr, 0.055, 0.05, JACKET);
    cap(A.wr, A.hand, 0.042, 0.048, SKIN);            // the fist
    if (A.a.pinky > 0.02) cap(A.pk, A.pkTip, 0.017, 0.015, SKIN);
    const L = S.legs[k];
    cap(L.top, L.knee, 0.07, 0.062, TROUSERS);
    cap(L.knee, L.ankle, 0.06, 0.052, TROUSERS);
  }
  const NC = caps.length / 9;
  const C = Float64Array.from(caps);
  // boots: ellipsoids at the ankles, pointing forward along the foot
  const boots = ["l", "r"].map((k) => { const L = S.legs[k]; return [L.ankle[0], L.ankle[1] - 0.03, L.ankle[2] + 0.04]; });
  const hip = S.hip, chest = S.chest, neck = S.neck, hc = S.headC;
  const tq = [0, 0, 0];

  const map = (x, y, z) => {
    let pid = JACKET;
    // torso: a padded jacket, wider at the hem
    ap3(RtT, x - hip[0], y - hip[1], z - hip[2], tq);
    let d = sdRoundCone(tq[0], tq[1], tq[2], 0, 0.04, 0, 0, 0.3, 0, 0.165, 0.14);
    let best = d;
    // scarf: a fat ring at the collar plus a hanging tail
    const ds = min(sdTorus(tq[0], tq[1] - 0.36, tq[2], 0.085, 0.045), sdRoundCone(tq[0], tq[1], tq[2], 0.05, 0.34, 0.12, 0.08, 0.2, 0.16, 0.035, 0.03));
    if (ds < best) { pid = SCARF; best = ds; }
    d = min(d, ds);
    // head
    ap3(RhT, x - hc[0], y - hc[1], z - hc[2], tmp);
    const hx = tmp[0], hy = tmp[1], hz = tmp[2];
    let dh = sdEllipsoid(hx, hy, hz, HR, HR * 1.02, HR * 0.97);
    // ears
    dh = smin(dh, min(sdSphere(hx - HR * 0.95, hy + 0.01, hz + 0.01, 0.032), sdSphere(hx + HR * 0.95, hy + 0.01, hz + 0.01, 0.032)), 0.025);
    if (dh < best) { pid = HEAD; best = dh; }
    // hair: a shell over the top and back, cut away above the face; a bun on top, or a bob to the jaw
    let dhair = sdEllipsoid(hx, hy + 0.015, hz - 0.012, HR * 1.07, HR * 1.08, HR * 1.06);
    const keep = max(HR * 0.3 - hz, hy - HR * (0.3 + 0.09 * sin(hx / HR * 9))); // > 0: behind the face or above a wavy fringe line
    dhair = max(dhair, -keep);
    if (bun) {
      dhair = max(dhair, -(hy + HR * 0.2 - abs(hz) * 0.0));   // short: hair stops near the ears
      dhair = smin(dhair, sdSphere(hx, hy - HR * 0.98, hz + HR * 0.3, HR * 0.46), 0.03);
    } else dhair = max(dhair, -(hy + HR * 0.75));
    // bangs: a soft fringe across the forehead
    dhair = smin(dhair, sdEllipsoid(hx, hy - HR * 0.55, hz - HR * 0.62, HR * 0.8, HR * 0.28, HR * 0.3), 0.03);
    if (dhair < best) { pid = HAIR; best = dhair; }
    dh = smin(dh, dhair, 0.01);
    d = smin(d, dh, 0.04);
    // neck stub
    d = smin(d, sdCapsule(x, y, z, neck[0], neck[1] - 0.04, neck[2], hc[0], hc[1] - 0.1, hc[2], 0.06), 0.03);
    // limbs
    for (let i = 0, o = 0; i < NC; i++, o += 9) {
      const dl = sdRoundCone(x, y, z, C[o], C[o + 1], C[o + 2], C[o + 3], C[o + 4], C[o + 5], C[o + 6], C[o + 7]);
      if (dl < best) { best = dl; pid = C[o + 8]; }
      d = smin(d, dl, 0.025);
    }
    for (const b of boots) {
      const db = sdEllipsoid(x - b[0], y - b[1], z - b[2] - 0.03, 0.065, 0.055, 0.11);
      if (db < best) { best = db; pid = BOOTS; }
      d = min(d, db);
    }
    setPart(pid);
    return d;
  };

  const material = (h) => {
    const p = h.part;
    let c = look.jacket;
    h.spec = 0.1; h.shin = 14; h.wrap = 0.2; h.rim = 1.1;
    if (p === JACKET) {
      // quilted jacket: horizontal stitch rows
      ap3(RtT, h.lx - hip[0], h.ly - hip[1], h.lz - hip[2], tq);
      const row = (tq[1] * 14) % 1;
      c = row < 0.12 ? look.jacketDark : look.jacket;
    } else if (p === SCARF) { c = look.scarf; h.wrap = 0.35; }
    else if (p === TROUSERS) { c = look.trousers; }
    else if (p === BOOTS) { c = look.boots; h.spec = 0.25; }
    else if (p === SKIN) { c = look.skin; h.wrap = 0.35; }
    else if (p === HAIR) { c = look.hair; h.spec = 0.45; h.shin = 30; h.rim = 1.4; }
    else if (p === HEAD) {
      c = look.skin; h.wrap = 0.35;
      ap3(RhT, h.lx - hc[0], h.ly - hc[1], h.lz - hc[2], tmp);
      if (tmp[2] > HR * 0.3) {
        h.r = c[0]; h.g = c[1]; h.b = c[2];
        const u = tmp[0] / HR, v = tmp[1] / HR;
        const hit = faceLayer(h, u, v + 0.12, { eyeX: 0.36, eyeY: 0.0, eyeW: 0.15, eyeH: 0.2, look: face.look, mood: face.mood, blink: face.blink, mouth: face.mouth,
          mouthY: -0.36, mouthW: 0.15, iris: look.iris, irisR: 0.82, slit: 0.55, brow: true, cheek: true, nose: null });
        if (!hit && face.mouth <= 0.05) {
          // a closed smile line when the mouth is shut
          const sm = face.mood === "worry" || face.mood === "scared" ? -1 : face.mood === "neutral" || face.mood === "focus" ? 0.3 : 1;
          const mv = -0.24 - sm * 0.12 * (1 - (u / 0.13) ** 2);
          if (abs(u) < 0.13 && abs(v - mv) < 0.028) { h.r = 0.3; h.g = 0.08; h.b = 0.1; }
        }
        // a tiny nose dot catching the light
        if ((u / 0.035) ** 2 + ((v + 0.06) / 0.025) ** 2 < 1) { h.r = c[0] * 0.8; h.g = c[1] * 0.72; h.b = c[2] * 0.7; }
        return;
      }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  // bound: everything within 1 unit of the hips (arms raised reach about 0.95)
  const bc = place({ pos: [0, 0, 0], yaw: 0 }, [0, hip[1] + 0.25, 0]);
  return sdfObject({ id: pose.id || "chibi", map: wrapPlace(map, pose), bound: [bc[0], bc[1], bc[2], 1.05], origin: pose.pos || [0, 0, 0], scale: pose.scale || 1, material: wrapMat(material, pose) });
}

// the object is built in person space; yaw is applied by rotating the query point (origin/scale are handled by sdfObject)
function wrapPlace(map, pose) {
  const yaw = pose.yaw || 0;
  if (!yaw) return map;
  const c = cos(-yaw), s = sin(-yaw);
  return (x, y, z) => map(x * c + z * s, y, -x * s + z * c);
}
function wrapMat(material, pose) {
  const yaw = pose.yaw || 0;
  if (!yaw) return material;
  const c = cos(-yaw), s = sin(-yaw);
  return (h) => {
    const lx = h.lx, lz = h.lz;
    h.lx = lx * c + lz * s; h.lz = -lx * s + lz * c;
    material(h);
    h.lx = lx; h.lz = lz;
  };
}

export const meta = [
  { name: "sdfChibi.chibi", tags: ["3d", "sdf", "character", "person", "face", "rig"],
    params: { sit: "0-1", lie: "0-1", head: "{yaw,pitch,tilt}", face: "{mood,blink,mouth,look}", arms: "{l,r:{raise,swing,bend,fist,pinky}}", look: "harvest|coral|{...}" },
    note: "chibi person with a face, hair bun or bob, quilted jacket and scarf; stands, sits, lies back; pinky test pose (arm up, fist, little finger out); chibiHand/chibiEye give world points" },
];
