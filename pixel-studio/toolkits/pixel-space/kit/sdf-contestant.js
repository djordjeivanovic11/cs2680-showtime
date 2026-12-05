// A game-show contestant for the SDF renderer (kit/sdf.js): a kid of about ten seen from the waist up (behind a podium, a
// desk, a counter, a window), with round glasses, hair in two curly puffs (or a short crop, or a ponytail), a striped
// tee with a collar and a name badge, and two arms in forward kinematics with hands that make a fist, point with the index
// finger, open flat, or slap a buzzer. The face is painted (eyes, brows and the eyelids from kit faceLayer) plus its own
// mouth set for talking and reacting: closed smile, frown, "o", a wide open grin, a teeth-clenched "eek", and a talk
// shape whose openness the film animates syllable by syllable. Reads at 40 px tall from the front, three-quarter and side.
//
// Person space: +y up, +z forward (the face looks along +z), +x the person's left. The waist is at y = 0.75 (the body below
// it is a short stub, hidden by whatever the kid stands behind); head centre near y = 1.33, head radius 0.15.
//
// pose = {
//   pos [x,y,z], yaw (rad), lean (forward tilt of the torso, rad), bob (small vertical offset, for bouncing on the toes),
//   head: { yaw, pitch (+ looks up), tilt (roll) }   radians, relative to the torso
//   face: { mood ("neutral"|"wide"|"happy"|"worry"|"focus"|"smug"|"scared"), blink 0-1, look [x,y] -1..1,
//           mouth: "smile"|"frown"|"o"|"grin"|"eek"|"talk"|"flat", open 0-1 (for "o", "grin", "talk") }
//   arms: { l: arm, r: arm }  arm = { raise (0 down, PI/2 forward, PI up), swing (rad, + outward), bend (elbow, rad, + up),
//           hand: "fist"|"point"|"open" }
//   look: { skin, hair, tee, stripe, collar, badge, frames, lens, iris, hairStyle: "puffs"|"crop"|"pony", glasses: true }
// }
// Exports contestant(pose) -> sdfObject, contestantHand(pose, side) -> world position of a hand (props, buzzers),
// contestantEye(pose) -> world point between the eyes. Pure functions: no clocks, no randomness.

import { sdfObject, sdSphere, sdRoundCone, sdCapsule, sdEllipsoid, sdTorus, sdRoundBox, smin, smax, setPart, clamp01, mix, noise3, faceLayer } from "./sdf.js";
import { rotX, rotY, rotZ, mul3, tr3, ap3 } from "./sdf-assets.js";

const { abs, min, max, sin, cos, sqrt, PI } = Math;

export const CONTESTANT_LOOKS = {
  // bright game-show kid: deep brown skin, black puffs, red frames, a yellow tee with blue stripes
  sunny: { skin: [0.46, 0.28, 0.18], hair: [0.07, 0.05, 0.05], tee: [1.0, 0.8, 0.12], stripe: [0.14, 0.38, 0.95], collar: [0.14, 0.38, 0.95],
    badge: [0.98, 0.96, 0.9], frames: [0.92, 0.14, 0.18], lens: [0.85, 0.95, 1.0], iris: [0.28, 0.16, 0.08], cheek: null, hairStyle: "puffs", glasses: true },
  // a second look for crowds or rivals
  mint: { skin: [0.98, 0.78, 0.62], hair: [0.82, 0.42, 0.12], tee: [0.2, 0.75, 0.5], stripe: [0.98, 0.96, 0.9], collar: [0.98, 0.96, 0.9],
    badge: [0.98, 0.96, 0.9], frames: [0.12, 0.2, 0.5], lens: [0.85, 0.95, 1.0], iris: [0.2, 0.45, 0.35], cheek: true, hairStyle: "pony", glasses: false },
};

const SKIN = 1, HAIR = 2, TEE = 3, COLLAR = 4, BADGE = 5, FRAMES = 6, HEAD = 7, LENS = 8;

const addv = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

function limbDir(raise, swing, side) {
  const r = [0, -cos(raise), sin(raise)];
  const a = swing * side;
  return [r[0] * cos(a) + r[2] * sin(a), r[1], -r[0] * sin(a) + r[2] * cos(a)];
}

const HR = 0.15;          // head radius
const WAIST = 0.75;

function skeleton(pose) {
  const P = { lean: 0, bob: 0, ...pose };
  const hip = [0, WAIST + P.bob, 0];
  const Rt = rotX(P.lean);
  const chest = addv(hip, app(Rt, [0, 0.27, 0]));
  const neck = addv(hip, app(Rt, [0, 0.4, 0]));
  const head = { yaw: 0, pitch: 0, tilt: 0, ...P.head };
  const Rh = mul3(Rt, mul3(rotY(head.yaw), mul3(rotX(-head.pitch), rotZ(head.tilt))));
  const headC = addv(neck, app(Rh, [0, 0.17, 0.01]));
  const arms = {};
  for (const [k, side] of [["l", 1], ["r", -1]]) {
    const a = { raise: 0.12, swing: 0.15, bend: 0.25, hand: "fist", ...(P.arms?.[k] || {}) };
    const sh = addv(hip, app(Rt, [0.175 * side, 0.36, 0]));
    const d1 = app(Rt, limbDir(a.raise, a.swing, side));
    const d2 = app(Rt, limbDir(a.raise + a.bend, a.swing * 0.8, side));
    const el = addv(sh, scl(d1, 0.23));
    const wr = addv(el, scl(d2, 0.2));
    const hand = addv(wr, scl(d2, 0.05));
    const tip = addv(hand, scl(d2, 0.09));
    arms[k] = { sh, el, wr, hand, tip, d2, a, side };
  }
  return { P, hip, chest, neck, headC, Rt, Rh, arms };
}

const place = (pose, p) => {
  const R = rotY(pose.yaw || 0), o = pose.pos || [0, 0, 0];
  const w = app(R, p);
  return [o[0] + w[0], o[1] + w[1], o[2] + w[2]];
};
/** World position of a hand ("l" | "r"); with tip = true, the tip of the pointing finger. */
export function contestantHand(pose = {}, side = "r", tip = false) { const s = skeleton(pose); return place(pose, tip ? s.arms[side].tip : s.arms[side].hand); }
/** World position between the eyes. */
export function contestantEye(pose = {}) { const s = skeleton(pose); return place(pose, addv(s.headC, app(s.Rh, [0, 0.01, HR]))); }

/** Paint the mouth at face coords (u, v) (head-radius units). Returns true where it painted. */
function mouthLayer(h, u, v, shape, open, skin) {
  const my = -0.44, au = abs(u);
  const dark = [0.26, 0.04, 0.07], tongue = [0.95, 0.42, 0.45], teeth = [1, 0.98, 0.94];
  const line = (yy, w, k) => au < w && abs(v - yy) < k;
  if (shape === "smile" || shape === "frown" || shape === "flat") {
    const sgn = shape === "smile" ? 1 : shape === "frown" ? -1 : 0;
    const yy = my + 0.06 * sgn - sgn * 0.13 * (1 - (u / 0.22) ** 2);
    if (line(yy, 0.22, 0.032)) { h.r = dark[0]; h.g = dark[1]; h.b = dark[2]; return true; }
    return false;
  }
  if (shape === "o" || shape === "talk") {
    const o = clamp01(open);
    const rx = shape === "o" ? 0.07 + 0.08 * o : 0.12 + 0.05 * o, ry = 0.03 + 0.14 * o;
    const e = (u / rx) ** 2 + ((v - my) / ry) ** 2;
    if (e < 1) {
      h.r = dark[0]; h.g = dark[1]; h.b = dark[2]; h.spec = 0;
      if (v < my - ry * 0.35 && e > 0.25) { h.r = tongue[0]; h.g = tongue[1]; h.b = tongue[2]; }
      if (shape === "talk" && v > my + ry * 0.55) { h.r = teeth[0]; h.g = teeth[1]; h.b = teeth[2]; }
      return true;
    }
    return false;
  }
  if (shape === "grin") {
    // a wide D: flat top with teeth, round bottom
    const o = 0.5 + 0.5 * clamp01(open);
    const w = 0.3, top = my + 0.09, bot = my + 0.09 - (0.12 + 0.12 * o) * (1 - (u / w) ** 2);
    if (au < w && v < top && v > bot) {
      h.spec = 0;
      if (v > top - 0.055) { h.r = teeth[0]; h.g = teeth[1]; h.b = teeth[2]; }
      else if (v < bot + 0.05 && au < w * 0.6) { h.r = tongue[0]; h.g = tongue[1]; h.b = tongue[2]; }
      else { h.r = dark[0]; h.g = dark[1]; h.b = dark[2]; }
      return true;
    }
    // little dimples at the corners
    if ((((au - w - 0.02) / 0.025) ** 2 + ((v - top + 0.02) / 0.025) ** 2) < 1) { h.r = skin[0] * 0.6; h.g = skin[1] * 0.5; h.b = skin[2] * 0.5; return true; }
    return false;
  }
  if (shape === "eek") {
    // teeth clenched in a wide, slightly wavy rectangle
    const w = 0.26, cy = my + 0.01 * sin(u * 30);
    if (au < w && abs(v - cy) < 0.07) {
      h.spec = 0;
      const edge = abs(v - cy) > 0.05 || au > w - 0.025;
      if (edge) { h.r = dark[0]; h.g = dark[1]; h.b = dark[2]; }
      else if (abs(v - cy) < 0.008 || abs(((u + w) % 0.087) - 0.0435) < 0.006) { h.r = 0.55; h.g = 0.45; h.b = 0.42; }
      else { h.r = teeth[0]; h.g = teeth[1]; h.b = teeth[2]; }
      return true;
    }
  }
  return false;
}

export function contestant(pose = {}) {
  const S = skeleton(pose);
  const look = { ...CONTESTANT_LOOKS.sunny, ...(typeof pose.look === "string" ? CONTESTANT_LOOKS[pose.look] : pose.look || {}) };
  const face = { mood: "neutral", blink: 0, look: [0, 0], mouth: "smile", open: 0, ...(pose.face || {}) };
  const RhT = tr3(S.Rh), RtT = tr3(S.Rt);
  const tmp = [0, 0, 0], tq = [0, 0, 0];
  const caps = [];
  const cap = (a, b, ra, rb, part) => caps.push(a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, part);
  const balls = [];
  for (const k of ["l", "r"]) {
    const A = S.arms[k];
    cap(A.sh, A.el, 0.062, 0.05, TEE);                 // short sleeve over the upper arm
    cap(A.el, A.wr, 0.043, 0.038, SKIN);
    if (A.a.hand === "open") {
      cap(A.wr, addv(A.hand, scl(A.d2, 0.04)), 0.04, 0.03, SKIN);   // a flat-ish open hand
    } else {
      balls.push(A.hand[0], A.hand[1], A.hand[2], 0.05);              // the fist
      if (A.a.hand === "point") cap(A.hand, A.tip, 0.019, 0.016, SKIN);
    }
  }
  const NC = caps.length / 9;
  const C = Float64Array.from(caps), BL = Float64Array.from(balls), NB = balls.length / 4;
  const hip = S.hip, neck = S.neck, hc = S.headC;
  const puffs = look.hairStyle === "puffs", pony = look.hairStyle === "pony";
  const EX = 0.36, EY = 0.06; // eye centres on the face, head-radius units
  const ez = sqrt(max(0, 1 - EX * EX - EY * EY)) * HR + 0.012;

  const map = (x, y, z) => {
    let pid = TEE;
    ap3(RtT, x - hip[0], y - hip[1], z - hip[2], tq);
    // torso: a soft tapered body, slightly flattened front to back
    let d = sdRoundCone(tq[0] * 1.0, tq[1], tq[2] * 1.35, 0, -0.25, 0, 0, 0.3, 0, 0.16, 0.17) / 1.15;
    let best = d;
    // collar: a band around the neck
    const dc = sdTorus(tq[0], tq[1] - 0.395, tq[2] * 1.2, 0.065, 0.022);
    if (dc < best) { best = dc; pid = COLLAR; }
    d = smin(d, dc, 0.01);
    // name badge: a thin rounded tile on the left chest
    const db = sdRoundBox(tq[0] - 0.075, tq[1] - 0.24, tq[2] - 0.118, 0.042, 0.03, 0.008, 0.006);
    if (db < best) { best = db; pid = BADGE; }
    d = min(d, db);
    // head
    ap3(RhT, x - hc[0], y - hc[1], z - hc[2], tmp);
    const hx = tmp[0], hy = tmp[1], hz = tmp[2];
    let dh = sdEllipsoid(hx, hy, hz, HR, HR * 1.04, HR * 0.98);
    dh = smin(dh, sdEllipsoid(hx, hy + HR * 0.45, hz + HR * 0.15, HR * 0.72, HR * 0.55, HR * 0.75), 0.04); // cheeks and jaw
    dh = smin(dh, min(sdSphere(hx - HR * 0.97, hy - 0.01, hz - 0.01, 0.035), sdSphere(hx + HR * 0.97, hy - 0.01, hz - 0.01, 0.035)), 0.015);
    dh = smin(dh, sdSphere(hx, hy + HR * 0.12, hz - HR * 0.98, HR * 0.13), 0.03); // nose
    if (dh < best) { pid = HEAD; best = dh; }
    // hair
    let dhair = sdEllipsoid(hx, hy + 0.01, hz - 0.016, HR * 1.08, HR * 1.1, HR * 1.07);
    dhair = max(dhair, -max(HR * 0.42 - hz, hy - HR * 0.52));   // keep it behind the face and above the hairline
    dhair = max(dhair, -(hy + HR * 0.15));                       // short at the sides
    if (puffs) {
      const curl = 0.012 * noise3(hx * 60, hy * 60, hz * 60, 3);
      for (const s of [-1, 1]) dhair = smin(dhair, sdSphere(hx - s * HR * 0.86, hy - HR * 0.9, hz + HR * 0.12, HR * 0.5) + curl, 0.03);
    } else if (pony) {
      dhair = smin(dhair, sdRoundCone(hx, hy, hz, 0, HR * 0.55, -HR * 0.95, 0, -HR * 0.6, -HR * 1.4, HR * 0.28, HR * 0.14), 0.04);
    }
    if (dhair < best) { pid = HAIR; best = dhair; }
    dh = smin(dh, dhair, 0.008);
    // glasses: two rings around the eyes and a bridge (not blended into the face)
    let dg = 1e9;
    if (look.glasses) {
      for (const s of [-1, 1]) {
        const ex = s * EX * HR, ey = EY * HR;
        dg = min(dg, sdTorus(hx - ex, hz - ez, hy - ey, HR * 0.26, 0.011));
        dg = min(dg, sdCapsule(hx, hy, hz, s * HR * 0.62, ey + 0.01, ez - 0.01, s * HR * 0.98, ey + 0.012, -0.02, 0.008)); // arms to the ears
      }
      dg = min(dg, sdCapsule(hx, hy, hz, -HR * 0.11, EY * HR + 0.012, ez + 0.004, HR * 0.11, EY * HR + 0.012, ez + 0.004, 0.009));
      if (dg < best) { pid = FRAMES; best = dg; }
    }
    d = smin(d, dh, 0.03);
    d = min(d, dg);
    // neck
    const dn = sdCapsule(x, y, z, neck[0], neck[1] - 0.05, neck[2], hc[0], hc[1] - 0.09, hc[2], 0.055);
    if (dn < best) { best = dn; pid = SKIN; }
    d = smin(d, dn, 0.02);
    // arms and hands
    for (let i = 0, o = 0; i < NC; i++, o += 9) {
      const dl = sdRoundCone(x, y, z, C[o], C[o + 1], C[o + 2], C[o + 3], C[o + 4], C[o + 5], C[o + 6], C[o + 7]);
      if (dl < best) { best = dl; pid = C[o + 8]; }
      d = smin(d, dl, 0.02);
    }
    for (let i = 0, o = 0; i < NB; i++, o += 4) {
      const dl = sdSphere(x - BL[o], y - BL[o + 1], z - BL[o + 2], BL[o + 3]);
      if (dl < best) { best = dl; pid = SKIN; }
      d = smin(d, dl, 0.02);
    }
    setPart(pid);
    return d;
  };

  const material = (h) => {
    const p = h.part;
    let c = look.tee;
    h.spec = 0.08; h.shin = 14; h.wrap = 0.2; h.rim = 1.1;
    if (p === TEE) {
      ap3(RtT, h.lx - hip[0], h.ly - hip[1], h.lz - hip[2], tq);
      const row = ((tq[1] + 0.3) * 9) % 1;
      c = row < 0.3 ? look.stripe : look.tee;
    } else if (p === COLLAR) c = look.collar;
    else if (p === BADGE) {
      c = look.badge; h.spec = 0.3;
      // a red stripe across the top of the badge and two lines of "writing"
      ap3(RtT, h.lx - hip[0], h.ly - hip[1], h.lz - hip[2], tq);
      if (tq[1] - 0.24 > 0.016) c = [0.92, 0.16, 0.2];
      else if (abs(tq[1] - 0.24 + 0.004) < 0.004 && abs(tq[0] - 0.075) < 0.03) c = [0.2, 0.18, 0.2];
    } else if (p === FRAMES) { c = look.frames; h.spec = 0.6; h.shin = 40; }
    else if (p === SKIN) { c = look.skin; h.wrap = 0.35; }
    else if (p === HAIR) {
      c = look.hair; h.spec = 0.3; h.shin = 24; h.rim = 1.5;
      const n = noise3(h.lx * 70, h.ly * 70, h.lz * 70, 5);
      if (n > 0.7) c = [c[0] + 0.07, c[1] + 0.06, c[2] + 0.06];
    } else if (p === HEAD) {
      c = look.skin; h.wrap = 0.35;
      ap3(RhT, h.lx - hc[0], h.ly - hc[1], h.lz - hc[2], tmp);
      if (tmp[2] > HR * 0.25) {
        h.r = c[0]; h.g = c[1]; h.b = c[2];
        const u = tmp[0] / HR, v = tmp[1] / HR;
        const hit = faceLayer(h, u, v, { eyeX: EX, eyeY: EY, eyeW: 0.15, eyeH: 0.19, look: face.look, mood: face.mood, blink: face.blink, mouth: 0,
          iris: look.iris, irisR: 0.8, slit: 0.5, brow: true, cheek: !!look.cheek, nose: null });
        if (!hit) mouthLayer(h, u, v, face.mouth, face.open, c);
        // the lit tip of the nose
        if (((u) / 0.07) ** 2 + ((v + 0.16) / 0.05) ** 2 < 1 && tmp[2] > HR * 0.95) { h.r = c[0] * 1.25; h.g = c[1] * 1.2; h.b = c[2] * 1.2; }
        return;
      }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  const bc = [0, WAIST + 0.35, 0];
  return sdfObject({ id: pose.id || "contestant", map: wrapPlace(map, pose), bound: [bc[0], bc[1], bc[2], 0.95], origin: pose.pos || [0, 0, 0], scale: pose.scale || 1, material: wrapMat(material, pose) });
}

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

/** Syllable-ish mouth openness for a talking kid: a pure function of time (t, s) and a rate in syllables a second. */
export function talkOpen(t, rate = 6, seed = 1) {
  const k = Math.floor(t * rate), f = t * rate - k;
  const amp = 0.35 + 0.65 * (((k * 2654435761 + seed * 97) >>> 0) % 1000) / 1000;
  return amp * sin(PI * f);
}

export const meta = [
  { name: "sdfContestant.contestant", tags: ["3d", "sdf", "character", "person", "kid", "face", "rig", "game show"],
    params: { lean: "rad", bob: "units", head: "{yaw,pitch,tilt}", face: "{mood,blink,look,mouth:smile|frown|o|grin|eek|talk|flat,open}", arms: "{l,r:{raise,swing,bend,hand:fist|point|open}}", look: "sunny|mint|{...}" },
    note: "waist-up kid contestant with round glasses, curly puffs (or crop, pony), striped tee with collar and name badge; painted face with a talking mouth set; points, slaps, cheers; contestantHand/contestantEye give world points; talkOpen(t) animates speech" },
];
