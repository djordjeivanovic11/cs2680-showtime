// A whole-body person for the SDF renderer (kit/sdf.js): a work crew member (hard hat, hi-vis vest with reflective bands,
// work trousers, boots) or, with another look, a passenger in a hoodie. Big round head with a painted face (eyes, brows and
// lids from kit faceLayer) and a mouth set (smile, grin, "o", flat, frown, talk); arms and legs in forward kinematics, so one
// rig stands, walks, looks up, points, cheers with both arms up, sits (a seat), and stands on someone's head (stacking).
// Reads at 30-40 px tall from the front, three-quarter and side, and from below.
//
// Person space (metres): +y up, +z forward (the face looks along +z), +x the person's left. Feet at y = 0 standing; the
// top of the head (without a hat) at about y = 1.75 * proportions; the head is big on purpose (cartoon). Sitting (sit = 1)
// puts the hips at y = 0.45 with the thighs forward.
//
// pose = {
//   pos [x,y,z], yaw, scale, lean (torso forward tilt), bob (vertical offset),
//   head: { yaw, pitch (+ looks up), tilt },
//   face: { mood ("neutral"|"wide"|"happy"|"worry"|"focus"|"smug"|"scared"), blink 0-1, look [x,y], mouth: "smile"|"grin"|"o"|"flat"|"frown"|"talk", open 0-1 },
//   arms: { l, r: { raise (0 down, PI/2 forward, PI up), swing (+ outward), bend (elbow), hand: "fist"|"open"|"point" } },
//   legs: { stride -1..1 (walk phase swing), spread }, sit 0-1,
//   look: "crew" | "crewB" | "passenger" | {...}
// }
// Exports crew(pose) -> sdfObject; crewPoint(pose, which) -> world point ("head", "hatTop", "handL", "handR", "eye").
// Pure functions: no clocks, no randomness.

import { sdfObject, sdSphere, sdRoundCone, sdCapsule, sdEllipsoid, sdTorus, sdCylinder, sdRoundBox, smin, smax, setPart, clamp01, noise3, faceLayer } from "./sdf.js";
import { rotX, rotY, rotZ, mul3, tr3, ap3 } from "./sdf-assets.js";

const { abs, min, max, sin, cos, sqrt, PI } = Math;

export const CREW_LOOKS = {
  // test engineer: warm brown skin, short black hair, yellow hard hat, orange vest with silver bands, navy work trousers
  crew: { skin: [0.62, 0.4, 0.26], hair: [0.08, 0.06, 0.05], hat: [1.0, 0.8, 0.1], vest: [1.0, 0.45, 0.08], band: [0.86, 0.88, 0.9], shirt: [0.2, 0.32, 0.62],
    pants: [0.14, 0.18, 0.32], boots: [0.32, 0.2, 0.1], iris: [0.25, 0.14, 0.07], hairStyle: "crop", beard: false, cheek: false },
  // a second engineer: pale skin, ginger beard, white hard hat
  crewB: { skin: [0.97, 0.76, 0.6], hair: [0.78, 0.36, 0.12], hat: [0.98, 0.97, 0.92], vest: [1.0, 0.82, 0.1], band: [0.86, 0.88, 0.9], shirt: [0.62, 0.2, 0.18],
    pants: [0.2, 0.22, 0.28], boots: [0.22, 0.14, 0.08], iris: [0.18, 0.38, 0.5], hairStyle: "crop", beard: true, cheek: true },
  // a third: tan skin, a dark bun, yellow hat, lime vest
  crewC: { skin: [0.84, 0.6, 0.42], hair: [0.12, 0.08, 0.06], hat: [1.0, 0.8, 0.1], vest: [0.78, 0.95, 0.2], band: [0.86, 0.88, 0.9], shirt: [0.25, 0.25, 0.3],
    pants: [0.16, 0.2, 0.3], boots: [0.3, 0.18, 0.1], iris: [0.3, 0.18, 0.08], hairStyle: "bun", beard: false, cheek: true },
  // a passenger kid: freckles, curly auburn hair, a sky-blue hoodie (no hat, no vest)
  passenger: { skin: [0.98, 0.8, 0.66], hair: [0.62, 0.24, 0.1], hat: null, vest: null, band: null, shirt: [0.32, 0.62, 0.95], pants: [0.25, 0.3, 0.45],
    boots: [0.95, 0.95, 0.92], iris: [0.22, 0.5, 0.3], hairStyle: "curly", beard: false, cheek: true, hoodie: true },
};

const SKIN = 1, HAIR = 2, SHIRT = 3, PANTS = 4, BOOT = 5, HEAD = 6, HAT = 7, HOOD = 8;

const addv = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

function limbDir(raise, swing, side) {
  const r = [0, -cos(raise), sin(raise)];
  const a = swing * side;
  return [r[0] * cos(a) + r[2] * sin(a), r[1], -r[0] * sin(a) + r[2] * cos(a)];
}

const HR = 0.2;          // head radius (big on purpose)
const HIP = 0.86;

function skeleton(pose) {
  const P = { lean: 0, bob: 0, sit: 0, ...pose };
  const sit = clamp01(P.sit);
  const hip = [0, HIP - 0.38 * sit + P.bob, 0];
  const Rt = rotX(P.lean);
  const neck = addv(hip, app(Rt, [0, 0.5, 0]));
  const head = { yaw: 0, pitch: 0, tilt: 0, ...P.head };
  const Rh = mul3(Rt, mul3(rotY(head.yaw), mul3(rotX(-head.pitch), rotZ(head.tilt))));
  const headC = addv(neck, app(Rh, [0, 0.22, 0.01]));
  const arms = {};
  for (const [k, side] of [["l", 1], ["r", -1]]) {
    const a = { raise: 0.1, swing: 0.12, bend: 0.2, hand: "fist", ...(P.arms?.[k] || {}) };
    const sh = addv(hip, app(Rt, [0.2 * side, 0.44, 0]));
    const d1 = app(Rt, limbDir(a.raise, a.swing, side));
    const d2 = app(Rt, limbDir(a.raise + a.bend, a.swing * 0.8, side));
    const el = addv(sh, scl(d1, 0.27));
    const wr = addv(el, scl(d2, 0.24));
    const hand = addv(wr, scl(d2, 0.05));
    const tip = addv(hand, scl(d2, 0.1));
    arms[k] = { sh, el, wr, hand, tip, d2, a, side };
  }
  const L = { stride: 0, spread: 0.1, ...(P.legs || {}) };
  const legs = {};
  for (const [k, side] of [["l", 1], ["r", -1]]) {
    const hp = addv(hip, [0.1 * side, -0.04, 0]);
    const sw = L.stride * side * 0.45;
    // standing: thigh down (swinging), shin down; sitting: thigh forward, shin down
    const thighDir = [L.spread * side * 0.3, -cos(sw) * (1 - sit) + 0, sin(sw) * (1 - sit) + sit * 1];
    const tl = sqrt(thighDir[0] ** 2 + thighDir[1] ** 2 + thighDir[2] ** 2) || 1;
    const kn = addv(hp, scl([thighDir[0] / tl, thighDir[1] / tl, thighDir[2] / tl], 0.42));
    const shin = [0, -1, max(0, -sw) * 0.4 * (1 - sit)];
    const sl = sqrt(shin[1] ** 2 + shin[2] ** 2);
    const an = addv(kn, scl([0, shin[1] / sl, shin[2] / sl], 0.4));
    legs[k] = { hp, kn, an, side };
  }
  return { P, hip, neck, headC, Rt, Rh, arms, legs };
}

const placeW = (pose, p) => {
  const R = rotY(pose.yaw || 0), o = pose.pos || [0, 0, 0], s = pose.scale ?? 1;
  const w = app(R, p);
  return [o[0] + w[0] * s, o[1] + w[1] * s, o[2] + w[2] * s];
};
/** World points on the rig: "head" (centre), "hatTop", "eye", "handL", "handR". */
export function crewPoint(pose = {}, which = "head") {
  const S = skeleton(pose);
  if (which === "handL") return placeW(pose, S.arms.l.hand);
  if (which === "handR") return placeW(pose, S.arms.r.hand);
  if (which === "eye") return placeW(pose, addv(S.headC, app(S.Rh, [0, 0.02, HR])));
  if (which === "hatTop") return placeW(pose, addv(S.headC, app(S.Rh, [0, HR * 1.25, 0])));
  return placeW(pose, S.headC);
}
/** Height of the top of the head (or hat) above the feet, in person units, for stacking people. */
export const CREW_HEIGHT = HIP + 0.5 + 0.22 + HR * 1.05;

function mouthLayer(h, u, v, shape, open) {
  const my = -0.46, au = abs(u);
  const dark = [0.28, 0.05, 0.07], tongue = [0.95, 0.42, 0.45], teeth = [1, 0.98, 0.94];
  if (shape === "smile" || shape === "frown" || shape === "flat") {
    const sgn = shape === "smile" ? 1 : shape === "frown" ? -1 : 0;
    const yy = my + 0.06 * sgn - sgn * 0.13 * (1 - (u / 0.22) ** 2);
    if (au < 0.22 && abs(v - yy) < 0.035) { h.r = dark[0]; h.g = dark[1]; h.b = dark[2]; return true; }
    return false;
  }
  if (shape === "o" || shape === "talk") {
    const o = clamp01(open);
    const rx = shape === "o" ? 0.08 + 0.08 * o : 0.13 + 0.05 * o, ry = 0.035 + 0.15 * o;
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
    const o = 0.5 + 0.5 * clamp01(open);
    const w = 0.32, top = my + 0.1, bot = my + 0.1 - (0.13 + 0.13 * o) * (1 - (u / w) ** 2);
    if (au < w && v < top && v > bot) {
      h.spec = 0;
      if (v > top - 0.06) { h.r = teeth[0]; h.g = teeth[1]; h.b = teeth[2]; }
      else if (v < bot + 0.05 && au < w * 0.6) { h.r = tongue[0]; h.g = tongue[1]; h.b = tongue[2]; }
      else { h.r = dark[0]; h.g = dark[1]; h.b = dark[2]; }
      return true;
    }
  }
  return false;
}

export function crew(pose = {}) {
  const S = skeleton(pose);
  const look = { ...CREW_LOOKS.crew, ...(typeof pose.look === "string" ? CREW_LOOKS[pose.look] : pose.look || {}) };
  const face = { mood: "neutral", blink: 0, look: [0, 0], mouth: "smile", open: 0, ...(pose.face || {}) };
  const RhT = tr3(S.Rh), RtT = tr3(S.Rt);
  const tmp = [0, 0, 0], tq = [0, 0, 0];
  const caps = [];
  const cap = (a, b, ra, rb, part) => caps.push(a[0], a[1], a[2], b[0], b[1], b[2], ra, rb, part);
  const balls = [];
  for (const k of ["l", "r"]) {
    const Aa = S.arms[k];
    cap(Aa.sh, Aa.el, 0.068, 0.058, SHIRT);
    cap(Aa.el, Aa.wr, 0.056, 0.048, look.hoodie ? SHIRT : SKIN);
    if (Aa.a.hand === "open") cap(Aa.wr, addv(Aa.hand, scl(Aa.d2, 0.05)), 0.05, 0.036, SKIN);
    else {
      balls.push(Aa.hand[0], Aa.hand[1], Aa.hand[2], 0.058);
      if (Aa.a.hand === "point") cap(Aa.hand, Aa.tip, 0.022, 0.018, SKIN);
    }
    const Lg = S.legs[k];
    cap(Lg.hp, Lg.kn, 0.095, 0.08, PANTS);
    cap(Lg.kn, Lg.an, 0.08, 0.068, PANTS);
  }
  const NC = caps.length / 9;
  const C = Float64Array.from(caps), BL = Float64Array.from(balls), NB = balls.length / 4;
  const boots = [S.legs.l, S.legs.r].map((Lg) => Lg.an);
  const hip = S.hip, neck = S.neck, hc = S.headC;
  const EX = 0.36, EY = 0.08;
  const hasHat = !!look.hat, curly = look.hairStyle === "curly", bun = look.hairStyle === "bun";

  const map = (x, y, z) => {
    let pid = SHIRT;
    ap3(RtT, x - hip[0], y - hip[1], z - hip[2], tq);
    // torso: a soft barrel, wider at the chest; the vest or hoodie is painted on it
    let d = sdRoundCone(tq[0], tq[1], tq[2] * 1.3, 0, 0.02, 0, 0, 0.4, 0, 0.19, 0.21) / 1.12;
    let best = d;
    // hips and seat
    const dp = sdEllipsoid(tq[0], tq[1] + 0.02, tq[2], 0.2, 0.12, 0.15);
    if (dp < best) { best = dp; pid = PANTS; }
    d = smin(d, dp, 0.05);
    if (look.hoodie) {
      // the hood resting on the shoulders behind the neck
      const dh = sdTorus(tq[0], tq[1] - 0.48, (tq[2] + 0.06) * 1.1, 0.12, 0.05);
      if (dh < best) { best = dh; pid = HOOD; }
      d = smin(d, dh, 0.02);
    }
    // head
    ap3(RhT, x - hc[0], y - hc[1], z - hc[2], tmp);
    const hx = tmp[0], hy = tmp[1], hz = tmp[2];
    let dh = sdEllipsoid(hx, hy, hz, HR, HR * 1.05, HR * 0.98);
    dh = smin(dh, sdEllipsoid(hx, hy + HR * 0.45, hz + HR * 0.12, HR * 0.74, HR * 0.55, HR * 0.76), 0.05);
    dh = smin(dh, min(sdSphere(hx - HR * 0.97, hy - 0.01, hz - 0.01, 0.045), sdSphere(hx + HR * 0.97, hy - 0.01, hz - 0.01, 0.045)), 0.02);
    dh = smin(dh, sdSphere(hx, hy + HR * 0.1, hz - HR * 0.98, HR * 0.15), 0.035);   // nose
    if (dh < best) { pid = HEAD; best = dh; }
    // hair: a cap behind the face, a beard if any, curls or a bun
    let dhair = sdEllipsoid(hx, hy + 0.012, hz - 0.02, HR * 1.07, HR * 1.09, HR * 1.06);
    dhair = max(dhair, -max(HR * 0.4 - hz, hy - HR * 0.5));
    dhair = max(dhair, -(hy + HR * 0.1));
    if (curly) {
      const cr = 0.016 * noise3(hx * 50, hy * 50, hz * 50, 3);
      let dcurl = sdEllipsoid(hx, hy - HR * 0.5, hz + HR * 0.12, HR * 1.1, HR * 0.6, HR * 1.0) + cr;
      dcurl = max(dcurl, -max(HR * 0.55 - hz, hy - HR * 0.62));   // a fringe line: the curls stay off the face
      dhair = smin(dhair, dcurl, 0.04);
    }
    if (bun) dhair = smin(dhair, sdSphere(hx, hy - HR * 0.7, hz + HR * 0.85, HR * 0.38), 0.04);
    if (look.beard) {
      const db = max(sdEllipsoid(hx, hy + HR * 0.55, hz - HR * 0.25, HR * 0.86, HR * 0.6, HR * 0.8), -(hy + HR * 0.35 - abs(hx) * 0.2));
      dhair = min(dhair, max(db, HR * 0.1 - hz + 0.0 * hx) );
    }
    if (dhair < best) { pid = HAIR; best = dhair; }
    dh = smin(dh, dhair, 0.01);
    // hard hat: a dome with a ridge and a brim
    if (hasHat) {
      let dhat = max(sdEllipsoid(hx, hy - HR * 0.42, hz + 0.0, HR * 1.13, HR * 0.95, HR * 1.18), -(hy - HR * 0.45));
      dhat = min(dhat, sdCylinder(hx, hy - HR * 0.45, (hz - HR * 0.12) * 0.9, HR * 1.32, 0.012) - 0.006);
      dhat = smin(dhat, sdEllipsoid(hx, hy - HR * 1.3, hz, HR * 0.12, HR * 0.14, HR * 1.0), 0.03);   // the ridge
      if (dhat < best) { pid = HAT; best = dhat; }
      dh = min(dh, dhat);
    }
    d = smin(d, dh, 0.035);
    // neck
    const dn = sdCapsule(x, y, z, neck[0], neck[1] - 0.06, neck[2], hc[0], hc[1] - 0.12, hc[2], 0.07);
    if (dn < best) { best = dn; pid = SKIN; }
    d = smin(d, dn, 0.03);
    // limbs
    for (let i = 0, o = 0; i < NC; i++, o += 9) {
      const dl = sdRoundCone(x, y, z, C[o], C[o + 1], C[o + 2], C[o + 3], C[o + 4], C[o + 5], C[o + 6], C[o + 7]);
      if (dl < best) { best = dl; pid = C[o + 8]; }
      d = smin(d, dl, 0.03);
    }
    for (let i = 0, o = 0; i < NB; i++, o += 4) {
      const dl = sdSphere(x - BL[o], y - BL[o + 1], z - BL[o + 2], BL[o + 3]);
      if (dl < best) { best = dl; pid = SKIN; }
      d = smin(d, dl, 0.02);
    }
    // boots: rounded blocks pointing forward
    for (const b of boots) {
      const db = sdRoundBox(x - b[0], y - b[1] + 0.02, z - b[2] - 0.06, 0.07, 0.06, 0.13, 0.04);
      if (db < best) { best = db; pid = BOOT; }
      d = smin(d, db, 0.02);
    }
    setPart(pid);
    return d;
  };

  const material = (h) => {
    const p = h.part;
    let c = look.shirt;
    h.spec = 0.08; h.shin = 14; h.wrap = 0.2; h.rim = 1.15;
    if (p === SHIRT) {
      ap3(RtT, h.lx - hip[0], h.ly - hip[1], h.lz - hip[2], tq);
      const onTorso = tq[1] > -0.05 && tq[1] < 0.47 && abs(tq[0]) < 0.24 && sqrt(tq[0] * tq[0] + tq[2] * tq[2]) < 0.27;
      // look.tucked (off by default): the barrel's bottom below the waistband is trousers, so no shirt shows between the legs
      if (look.tucked && tq[1] < -0.06) c = look.pants;
      else if (look.vest && onTorso) {
        c = look.vest;
        // two reflective bands round the body and two up over the shoulders
        if (abs(tq[1] - 0.12) < 0.025 || abs(tq[1] - 0.24) < 0.025 || (abs(abs(tq[0]) - 0.1) < 0.022 && tq[1] > 0.26)) { c = look.band; h.spec = 0.9; h.shin = 30; h.er = 0.08; h.eg = 0.08; h.eb = 0.08; }
        // the open front shows the shirt
        if (tq[2] > 0.1 && abs(tq[0]) < 0.03) c = look.shirt;
      } else if (look.hoodie && onTorso) {
        // a front pocket and two drawstrings
        if (tq[2] > 0.12 && tq[1] > 0.04 && tq[1] < 0.16 && abs(tq[0]) < 0.12) c = [look.shirt[0] * 0.82, look.shirt[1] * 0.82, look.shirt[2] * 0.85];
        if (tq[2] > 0.15 && abs(abs(tq[0]) - 0.04) < 0.008 && tq[1] > 0.26 && tq[1] < 0.42) c = [0.98, 0.97, 0.94];
      }
    } else if (p === HOOD) c = [look.shirt[0] * 0.9, look.shirt[1] * 0.9, look.shirt[2] * 0.92];
    else if (p === PANTS) c = look.pants;
    else if (p === BOOT) { c = look.boots; h.spec = 0.25; }
    else if (p === SKIN) { c = look.skin; h.wrap = 0.35; }
    else if (p === HAT) { c = look.hat; h.spec = 0.8; h.shin = 40; h.rim = 1.4; }
    else if (p === HAIR) {
      c = look.hair; h.spec = 0.3; h.shin = 24; h.rim = 1.5;
      const n = noise3(h.lx * 60, h.ly * 60, h.lz * 60, 5);
      if (n > 0.68) c = [c[0] + 0.08, c[1] + 0.06, c[2] + 0.05];
    } else if (p === HEAD) {
      c = look.skin; h.wrap = 0.35;
      ap3(RhT, h.lx - hc[0], h.ly - hc[1], h.lz - hc[2], tmp);
      if (tmp[2] > HR * 0.25) {
        h.r = c[0]; h.g = c[1]; h.b = c[2];
        const u = tmp[0] / HR, v = tmp[1] / HR;
        const hit = faceLayer(h, u, v, { eyeX: EX, eyeY: EY, eyeW: 0.16, eyeH: 0.2, look: face.look, mood: face.mood, blink: face.blink, mouth: 0,
          iris: look.iris, irisR: 0.8, slit: 0.5, brow: true, cheek: !!look.cheek, nose: null });
        // look.lashes (off by default): a dark lash line over the upper lid, thicker at the outer corner
        let lash = false;
        if (!hit && look.lashes) {
          const dx = abs(u) - EX, e2 = (dx / 0.16) ** 2 + ((v - EY) / 0.2) ** 2;
          if (v > EY + 0.06 && dx > -0.1 && e2 > 1.0 && (e2 < 1.38 || (dx > 0.1 && e2 < 1.75))) { h.r = 0.09; h.g = 0.05; h.b = 0.05; lash = true; }
        }
        if (!hit && !lash) mouthLayer(h, u, v, face.mouth, face.open);
        // freckles for the passenger look
        if (!hit && look.cheek && look.hoodie && abs(abs(u) - 0.42) < 0.12 && abs(v + 0.18) < 0.08) {
          const k = ((Math.floor(u * 40) * 7 + Math.floor(v * 40) * 13) & 7) === 0;
          if (k) { h.r = c[0] * 0.75; h.g = c[1] * 0.6; h.b = c[2] * 0.55; }
        }
        return;
      }
    }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };

  const bc = [0, 0.95, 0];
  return sdfObject({ id: pose.id || "crew", map: wrapPlace(map, pose), bound: [bc[0], bc[1], bc[2], 1.25], origin: pose.pos || [0, 0, 0], scale: pose.scale ?? 1, material: wrapMat(material, pose) });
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

export const meta = [
  { name: "sdfCrew.crew", tags: ["3d", "sdf", "character", "person", "worker", "engineer", "passenger", "face", "rig", "hard hat"],
    params: { lean: "rad", bob: "units", sit: "0-1", head: "{yaw,pitch,tilt}", face: "{mood,blink,look,mouth:smile|grin|o|flat|frown|talk,open}", arms: "{l,r:{raise,swing,bend,hand:fist|open|point}}", legs: "{stride,spread}", look: "crew|crewB|crewC|passenger|{...}" },
    note: "whole-body person in metres (about 1.75 m with a big head): test crew in hard hat and hi-vis vest, or a passenger kid in a hoodie; walks, looks up, points, cheers, sits, stacks (CREW_HEIGHT); crewPoint gives world points" },
];
