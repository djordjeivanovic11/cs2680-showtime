// A rigged 3D rorqual whale (blue whale by default) with a face, for the SDF renderer (kit/sdf.js), 2026-11-13 (Why Arcade
// "whale-heart"). Built from the animal's real proportions: a long slender body, a broad flat U-shaped head about a quarter of
// the length with a central ridge and a raised splash guard in front of the twin blowholes, a lower jaw that bulges under the
// head, throat pleats from the chin to about the navel, slim flippers about an eighth of the body length set low behind the
// mouth corner, a small dorsal fin about three quarters of the way back, a laterally flattened tail stock and broad swept
// flukes with a middle notch. Mottled blue-grey, paler underneath. The fluke stroke is up and down (a travelling wave whose
// amplitude grows toward the tail; the head heaves a little against it), never side to side.
// The face is stylised for reading at phone size but sits where a real one does: the eye just above and behind the corner
// of the mouth, the mouth line running from the snout tip back to under the eye with a slight upward curl at the corner.
// Optional: a warm heart glow inside the chest (`heart` 0-1, a soft light seen through the skin, never gore) and a dark
// see-through `ghost` body (0-1) for diagram shots where the film draws vessels or organs over it.
// Pure function of its pose: no clocks, no randomness (integer hashes only).
//
// Whale space: +x forward (the snout tip at x = 0.5, the fluke notch at about x = -0.49), +y up (the back), +z the whale's
// left; units are body lengths (the object's `scale` = the length in world units, e.g. 23 for an average adult in metres).
// pose = {
//   pos [x,y,z], length (world units, default 23), yaw, pitch (+ raises the snout), roll   root transform (radians)
//   stroke (cycles), amp 0-1        fluke stroke phase and amplitude (amp 1 = a hard stroke, about 0.12 body lengths at
//                                   the fluke tips peak to peak; 0 = a glide)
//   arch -1..1                      bends the whole body: + humps the back up (the roll before a dive: head and tail go down),
//                                   - sags it (head and tail up)
//   flipper -1..1                   flipper angle (0 = held back along the body, + raised out, - tucked down)
//   blow 0-1                        blowholes open (0 shut tight)
//   face: { mood, blink 0-1, look [x,y] }   moods: neutral | happy | calm | wide | squint
//   heart 0-1, heartColor [r,g,b]   glow of the heart inside the chest
//   ghost 0-1, ghostColor [r,g,b]   dark see-through body (rim lit), for diagram overlays
//   skin: { back, belly, mottle, pleat, eye }
// }
// whalePoint(pose, x, theta, out = 1) -> world point on the body surface at body station x (body lengths) and angle theta
//   around the cross-section (0 = the top of the back, PI/2 = the whale's left side, PI = the belly); `out` scales the radius
//   (1 = on the skin, 0 = on the centre line, 0.4 = inside the chest).
// whaleFrame(pose) -> (p) => world point of a whale-space point p (with the bend), for props, labels and overlays.
import { sdfObject, sdEllipsoid, sdRoundCone, smin, setPart, clamp01, mix, smoothstep, noise3, fbm3, lodFade, render3d } from "./sdf.js";
import { rotY, rotZ, rotX, mul3, tr3, ap3 } from "./sdf-assets.js";

const { sqrt, abs, max, min, sin, cos, atan2, PI, exp, pow } = Math;
const TAU = PI * 2;

export const WHALE_SKINS = {
  // mottled blue-grey that reads light blue under water, a paler belly and pale pleat grooves
  blue: { back: [0.4, 0.5, 0.6], belly: [0.66, 0.72, 0.76], mottle: [0.58, 0.66, 0.74], pleat: [0.3, 0.36, 0.42], eye: [0.12, 0.08, 0.07], lip: [0.2, 0.22, 0.27] },
};

// ---------- the body profile: half-width w, half-height h and the centre-line drop yo along x (body lengths) ----------
// x from the snout tip (0.5) back to where the flukes take over (-0.46); measured against side and top views of an adult
// blue whale (head about a quarter of the length, deepest at the throat, slim tail stock taller than wide).
const PROF = [
  // x,     w,     h,     yo
  [0.5, 0.0, 0.0, -0.012],
  [0.497, 0.016, 0.011, -0.012],
  [0.485, 0.03, 0.02, -0.013],
  [0.46, 0.042, 0.029, -0.015],
  [0.42, 0.051, 0.037, -0.017],
  [0.36, 0.058, 0.046, -0.018],
  [0.29, 0.063, 0.056, -0.016],
  [0.2, 0.066, 0.065, -0.012],
  [0.08, 0.066, 0.067, -0.007],
  [-0.05, 0.06, 0.062, -0.002],
  [-0.17, 0.047, 0.051, 0.0],
  [-0.27, 0.031, 0.039, 0.002],
  [-0.35, 0.018, 0.029, 0.002],
  [-0.41, 0.011, 0.019, 0.001],
  [-0.45, 0.007, 0.01, 0.0],
  [-0.47, 0.004, 0.005, 0.0],
];
const NT = 512, X0 = -0.5, X1 = 0.5;
const TW = new Float64Array(NT + 1), TH = new Float64Array(NT + 1), TY = new Float64Array(NT + 1);
(() => {
  // monotone cubic (smoothstep between samples) so the outline has no kinks
  for (let i = 0; i <= NT; i++) {
    const x = X0 + (X1 - X0) * (i / NT);
    let w = 0, h = 0, yo = 0;
    if (x >= PROF[0][0]) { w = 0; h = 0; yo = PROF[0][3]; }
    else if (x <= PROF[PROF.length - 1][0]) { const p = PROF[PROF.length - 1]; const u = clamp01((x - (-0.5)) / (p[0] + 0.5)); w = p[1] * u; h = p[2] * u; yo = 0; }
    else {
      for (let k = 0; k < PROF.length - 1; k++) {
        const a = PROF[k], b = PROF[k + 1];
        if (x <= a[0] && x >= b[0]) {
          const u = (a[0] - x) / (a[0] - b[0]), s = u * u * (3 - 2 * u), m = 0.5 * u + 0.5 * s;
          w = a[1] + (b[1] - a[1]) * m; h = a[2] + (b[2] - a[2]) * m; yo = a[3] + (b[3] - a[3]) * m;
          break;
        }
      }
    }
    // round the snout: an elliptic cap over the last 2.5% so the U-shaped head ends blunt and round
    if (x > 0.44) { const c = sqrt(clamp01(1 - ((x - 0.44) / 0.06) ** 2)); w = 0.048 * c; h = 0.033 * c; }
    TW[i] = w; TH[i] = h; TY[i] = yo;
  }
})();
function prof(x, out) {
  const f = (x - X0) / (X1 - X0) * NT;
  if (f <= 0) { out[0] = TW[0]; out[1] = TH[0]; out[2] = TY[0]; return out; }
  if (f >= NT) { out[0] = TW[NT]; out[1] = TH[NT]; out[2] = TY[NT]; return out; }
  const i = f | 0, u = f - i;
  out[0] = TW[i] + (TW[i + 1] - TW[i]) * u; out[1] = TH[i] + (TH[i + 1] - TH[i]) * u; out[2] = TY[i] + (TY[i + 1] - TY[i]) * u;
  return out;
}

// parts
const BODY = 1, FLUKE = 2, FLIPPER = 3, DORSAL = 4, EYE = 5, GUARD = 6;

function rigOf(pose) {
  const P = { pos: [0, 0, 0], length: 23, yaw: 0, pitch: 0, roll: 0, stroke: 0, amp: 0, arch: 0, flipper: 0, blow: 0, heart: 0, ghost: 0, heartColor: [1.0, 0.36, 0.3], ghostColor: [0.3, 0.62, 0.9], ...pose };
  P.face = { mood: "calm", blink: 0, look: [0, 0], ...(pose.face || {}) };
  P.skin = { ...WHALE_SKINS.blue, ...(pose.skin || {}) };
  P.R = mul3(rotY(P.yaw), mul3(rotZ(P.pitch), rotX(P.roll)));
  P.RT = tr3(P.R);
  // the bend: centre-line height yc(x) in body lengths
  const ph = P.stroke * TAU, A = 0.06 * P.amp, arch = P.arch;
  P.bend = (x) => {
    let y = 0;
    if (x < 0.18) { const s = (0.18 - x) / 0.68; y += A * pow(s, 2.1) * sin(ph - 3.4 * s); }
    y -= A * 0.06 * sin(ph + 1.2); // the small heave of the head against the stroke
    y += -arch * 0.35 * (x * x - 0.04);
    return y;
  };
  // fluke pitch about the root (radians): the tail stock's slope, led a little
  { const e = 0.012, a = Math.atan((P.bend(FL.root + e) - P.bend(FL.root - e)) / (2 * e)) * 1.4; P.flukeC = cos(a); P.flukeS = sin(a); }
  return P;
}

/** World point of a whale-space point (x, y, z in body lengths; y measured from the bent centre line). */
export function whaleFrame(pose = {}) {
  const P = rigOf(pose);
  const o = [0, 0, 0];
  return (p) => {
    ap3(P.R, p[0], p[1] + P.bend(p[0]), p[2], o);
    return [P.pos[0] + o[0] * P.length, P.pos[1] + o[1] * P.length, P.pos[2] + o[2] * P.length];
  };
}
/** World point on (or inside, out < 1) the body at station x and angle theta (0 back, PI/2 left side, PI belly). */
export function whalePoint(pose = {}, x = 0, theta = 0, out = 1) {
  const pr = prof(x, [0, 0, 0]);
  return whaleFrame(pose)([x, pr[2] + cos(theta) * pr[1] * out, sin(theta) * pr[0] * out]);
}

// 2D ellipse distance (approximate, Lipschitz <= 1): point (a, b), radii (ra, rb)
function sdEll2(a, b, ra, rb) {
  const k0 = sqrt((a / ra) ** 2 + (b / rb) ** 2);
  const k1 = sqrt((a / (ra * ra)) ** 2 + (b / (rb * rb)) ** 2);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -min(ra, rb);
}

// fluke planform (x, z) in whale space, thickness around y = 0: span 0.135 a side, swept leading edge, notch at the middle
const FL = { root: -0.405, span: 0.135, sweep: 0.42, chord: 0.062 };
function sdFluke(x, y, z) {
  const az = abs(z), u = clamp01(az / FL.span);
  const le = FL.root - FL.sweep * az * (0.75 + 0.25 * u);                 // leading edge goes back toward the tips
  const c = FL.chord * (1 - pow(u, 1.8)) + 0.004;
  let te = le - c;                                                          // trailing edge
  te += 0.012 * (1 - smoothstep(0, 0.03, az));                              // the notch in the middle of the trailing edge
  const din = max(max(x - le, te - x), az - FL.span);
  const th = 0.011 * (1 - 0.65 * u) + 0.002;
  const dy = abs(y) - th * (1 - 0.6 * clamp01((le - x) / max(c, 1e-3)) ** 2);
  return max(din * 0.85, dy);
}

export function whale(pose = {}) {
  const P = rigOf(pose);
  const face = P.face, skin = P.skin;
  const mood = face.mood;
  let lid = mood === "wide" ? 1.15 : mood === "squint" ? 0.35 : mood === "happy" ? 0.55 : mood === "calm" ? 0.72 : 0.9;
  lid = mix(lid, 0, clamp01(face.blink));
  const pr = [0, 0, 0], q = [0, 0, 0];
  // flipper: root low on the side behind the mouth corner, slim, about an eighth of the length, swept back and down
  const fa = P.flipper;
  const flipDir = (s) => { const out = 0.55 + 0.35 * fa, down = 0.5 - 0.45 * fa; const l = sqrt(1 + out * out + down * down); return [-1 / l, -down / l, s * out / l]; };
  const FROOT = 0.205, FLEN = 0.125;
  const fRoot = (s) => { prof(FROOT, pr); return [FROOT, pr[2] - pr[1] * 0.42, s * pr[0] * 0.78]; };
  const flips = [-1, 1].map((s) => { const r = fRoot(s), d = flipDir(s); const tz = [-d[2] * d[0], -d[2] * d[1], 1 - d[2] * d[2]], tl = Math.hypot(tz[0], tz[1], tz[2]) || 1;
    return { s, a: r, b: [r[0] + d[0] * FLEN, r[1] + d[1] * FLEN, r[2] + d[2] * FLEN], d, t: [tz[0] / tl, tz[1] / tl, tz[2] / tl] }; });
  // the eye on each side: just above and behind the mouth corner
  const EX = 0.262; prof(EX, pr); const eyeY = pr[2] - pr[1] * 0.12, eyeZ = pr[0] * 0.93, ER = 0.0105;
  // dorsal fin
  const DX = -0.262;

  const map = (lx, ly, lz) => {
    ap3(P.RT, lx, ly, lz, q);
    const x = q[0], z = q[2];
    const yb = q[1] - P.bend(x);
    prof(x, pr);
    const w = pr[0], h = pr[1], y = yb - pr[2];
    // body: an ellipse in every cross-section, closed off past the ends
    let d;
    if (x > 0.5) d = sqrt((x - 0.5) ** 2 + y * y + z * z);
    else if (x < -0.47) d = sqrt((x + 0.47) ** 2 + max(sdEll2(y, z, 0.005, 0.004), 0) ** 2);
    else d = sdEll2(y, z, max(h, 1e-4), max(w, 1e-4)) * 0.8;
    // a flat top on the head with a low central ridge
    if (x > 0.24) { const s1 = smoothstep(0.24, 0.36, x), k = smoothstep(0.3, 0.42, x) * (1 - smoothstep(0.47, 0.5, x)); d = max(d, y - h * (1 - 0.12 * s1 - 0.08 * k) - 0.0025 * k * exp(-((z / 0.006) ** 2))); }
    let pid = BODY;
    // the splash guard in front of the blowholes
    if (x > 0.27 && x < 0.36) { const gd = sdEllipsoid(x - 0.318, y - h * 0.86, z, 0.022, 0.006, 0.013); if (gd < d) pid = GUARD; d = smin(d, gd, 0.006); }
    // flukes
    if (x < -0.37) {
      // the flukes pitch with the stroke (they follow the slope of the tail stock and lead it a little), so their broad
      // planform shows on the up- and downstroke instead of staying flat
      const yr = q[1] - P.bend(FL.root);
      const fx = FL.root + (x - FL.root) * P.flukeC + yr * P.flukeS, fy = -(x - FL.root) * P.flukeS + yr * P.flukeC;
      const fd = sdFluke(fx, fy, z); if (fd < d) pid = FLUKE; d = smin(d, fd, 0.008);
    }
    // dorsal fin: small and swept back
    if (x < DX + 0.04 && x > DX - 0.05 && y > 0) {
      prof(DX, pr);
      const base = pr[1] * 0.92;
      const fd = sdRoundCone(x, y, z * 2.6, DX + 0.012, base - 0.004, 0, DX - 0.02, base + 0.017, 0, 0.011, 0.003) * 0.42;
      if (fd < d) pid = DORSAL; d = smin(d, fd, 0.006);
    }
    // flippers (flattened round cones; the chord lies along the body, the thickness is thin)
    if (x > 0.02 && x < 0.26) {
      for (const f of flips) {
        if (f.s * z < 0) continue;
        // flatten across the flipper's thin axis (roughly the axis perpendicular to its direction and to the body's x)
        const yy = q[1] - P.bend(x);
        const fdd = sdRoundCone(x, yy, z, f.a[0], f.a[1] + 0.0, f.a[2], f.b[0], f.b[1], f.b[2], 0.012, 0.0045);
        const tn = (x - f.a[0]) * f.t[0] + (yy - f.a[1]) * f.t[1] + (z - f.a[2]) * f.t[2]; // along the thin axis
        const fd = max(fdd, abs(tn) - 0.0045) ;
        if (fd < d) pid = FLIPPER;
        d = smin(d, fd, 0.007);
      }
    }
    // eyes: glossy beads in a soft socket
    if (x > EX - 0.03 && x < EX + 0.03) {
      for (const s of [-1, 1]) {
        if (s * z < 0) continue;
        const e = sdEllipsoid(x - EX, y - (eyeY - pr[2]), z - s * eyeZ, ER * 1.05, ER * max(0.15, lid), ER * 0.9);
        if (e < d) { d = e; pid = EYE; }
      }
    }
    setPart(pid);
    return d;
  };

  const material = (hh) => {
    const part = hh.part;
    ap3(P.RT, hh.lx, hh.ly, hh.lz, q);
    const x = q[0], z = q[2];
    const yb = q[1] - P.bend(x);
    prof(x, pr);
    const w = max(pr[0], 1e-4), h = max(pr[1], 1e-4), y = yb - pr[2];
    // angle round the cross-section: 0 on the back, 1 on the belly
    const vside = clamp01(0.5 - 0.5 * (y / h));
    let r, g, b;
    // back to belly: the countershading line wanders a little
    const shadeLine = 0.62 + 0.05 * sin(x * 37) ;
    const bel = smoothstep(shadeLine - 0.08, shadeLine + 0.08, vside);
    r = mix(skin.back[0], skin.belly[0], bel); g = mix(skin.back[1], skin.belly[1], bel); b = mix(skin.back[2], skin.belly[2], bel);
    // mottling: pale blotches on the back and flanks (fades with distance so it never shimmers)
    const fade = lodFade(1 / 260, hh.px / P.length);
    const m = fbm3(x * 70, y * 120, z * 120, 23, 2);
    if (m > 0.6 && bel < 0.6) { const k = smoothstep(0.6, 0.72, m) * 0.7 * fade; r = mix(r, skin.mottle[0], k); g = mix(g, skin.mottle[1], k); b = mix(b, skin.mottle[2], k); }
    const m2 = noise3(x * 200, y * 300, z * 300, 41);
    if (m2 > 0.8 && bel < 0.5) { const k = 0.4 * fade; r = mix(r, skin.belly[0], k); g = mix(g, skin.belly[1], k); b = mix(b, skin.belly[2], k); }
    hh.spec = 0.32; hh.shin = 26; hh.rim = 1.25; hh.wrap = 0.12;
    // no marched ambient occlusion on the body: the swept-ellipse distance is approximate and reads as false dark patches
    hh.ao = part === FLIPPER || part === DORSAL ? -1 : 1;
    if (part === EYE) {
      r = skin.eye[0]; g = skin.eye[1]; b = skin.eye[2]; hh.spec = 1; hh.shin = 90; hh.wrap = 0; hh.rim = 0.3;
      // the catchlight, upper front of the eye, and a hint of a warm iris
      const s = z > 0 ? 1 : -1;
      const ey = y - (eyeY - pr[2]), ex = x - EX;
      const lk = face.look || [0, 0];
      if (lid > 0.3 && ex > 0.0015 + lk[0] * 0.002 && ex < 0.006 + lk[0] * 0.002 && ey > 0.002 + lk[1] * 0.002 && ey < 0.0065 + lk[1] * 0.002) { r = 1; g = 1; b = 0.97; hh.unlit = 1; }
      else if (ex * ex + ey * ey < (ER * 0.55) ** 2) { r = 0.07; g = 0.045; b = 0.04; }
      else { r = 0.36; g = 0.24; b = 0.17; }
      void s;
    } else if (part === FLUKE) {
      // flukes: back colour above, pale below, a darker trailing edge
      const under = (-(x - FL.root) * P.flukeS + (q[1] - P.bend(FL.root)) * P.flukeC) < 0 ? 1 : 0;
      r = mix(skin.back[0] * 0.92, skin.belly[0], under * 0.8); g = mix(skin.back[1] * 0.92, skin.belly[1], under * 0.8); b = mix(skin.back[2] * 0.92, skin.belly[2], under * 0.8);
    } else if (part === FLIPPER) {
      // flippers: pale underside, a pale tip
      const tip = smoothstep(0.07, 0.15, 0.24 - x);
      const k = max(tip * 0.6, yb < pr[2] - h * 0.5 ? 0.55 : 0);
      r = mix(skin.back[0], skin.belly[0], k); g = mix(skin.back[1], skin.belly[1], k); b = mix(skin.back[2], skin.belly[2], k);
    } else if (part === DORSAL) {
      r = skin.back[0] * 0.9; g = skin.back[1] * 0.9; b = skin.back[2] * 0.92;
    } else if (part === GUARD) {
      r = skin.back[0] * 1.05; g = skin.back[1] * 1.05; b = skin.back[2] * 1.03;
    }
    if (part === BODY || part === GUARD) {
      const az = abs(z);
      // blowholes: two slits behind the splash guard, open with `blow`
      if (x > 0.285 && x < 0.305 && y > h * 0.7) {
        for (const s of [-1, 1]) {
          const dz = z - s * (0.0065 + 0.0015 * P.blow), dx = x - 0.295;
          if ((dx / 0.0095) ** 2 + (dz / (0.0009 + 0.0035 * P.blow)) ** 2 < 1) { r = 0.08; g = 0.08; b = 0.1; hh.spec = 0; hh.outlineMul = 0; }
        }
      }
      // throat pleats: grooves along x on the underside, from the chin to about the navel
      if (x > 0.0 && x < 0.47 && y < -h * 0.25) {
        const th = atan2(z / w, -y / h); // 0 at the keel
        const n = 30, f = (th / PI) * n + 0.5;
        const fr = f - Math.floor(f);
        const fadeEnd = smoothstep(0.0, 0.08, x) * (1 - smoothstep(0.44, 0.47, x));
        const pf = lodFade(1 / (n * 3.4 * w), hh.px / P.length);
        if (fr < 0.2 && fadeEnd > 0.3) { const k = 0.55 * pf; r = mix(r, skin.pleat[0], k); g = mix(g, skin.pleat[1], k); b = mix(b, skin.pleat[2], k); }
      }
      // the mouth line: from the snout tip back to the corner under the eye, a slight upward curl at the corner
      if (x > EX - 0.012 && x < 0.497 && az > w * 0.45) {
        const u = clamp01((x - (EX - 0.012)) / (0.497 - EX + 0.012));     // 0 at the corner, 1 at the tip
        const curl = mood === "happy" ? 0.32 : mood === "wide" ? -0.05 : 0.15;
        const my = -h * (0.3 + 0.18 * sin(u * PI) * 0.5) + h * curl * 0.35 * (1 - smoothstep(0, 0.12, u));
        const thick = 0.0018 + 0.0012 * (1 - u);
        if (abs(y - my) < thick) { r = skin.lip[0]; g = skin.lip[1]; b = skin.lip[2]; hh.outlineMul = 0; hh.spec = 0.05; }
      }
      // eye socket: a soft darker ring and an upper lid edge around the eye
      if (x > EX - 0.03 && x < EX + 0.03 && az > w * 0.6) {
        const ey = y - (eyeY - pr[2]), ex = x - EX, dr = sqrt(ex * ex + ey * ey);
        if (dr < ER * 1.9 && dr > ER * 0.95) { const k = 0.18 * (1 - smoothstep(ER * 1.3, ER * 1.9, dr)); r *= 1 - k; g *= 1 - k; b *= 1 - k * 0.8; }
        // the upper lid line (lowers with `lid`)
        const lidY = ER * (max(0.15, lid) * 1.0 + 0.15);
        if (abs(ex) < ER * 1.25 && ey > 0 && abs(ey - lidY * (1 - (ex / (ER * 1.3)) ** 2)) < 0.0016) { r = skin.lip[0]; g = skin.lip[1]; b = skin.lip[2]; hh.outlineMul = 0; }
      }
    }
    // the heart: a warm glow seen through the skin, low in the chest between the flippers
    if (P.heart > 0.001) {
      const dx = x - 0.175, dy = y + h * 0.5, dz = z;
      const dd = (dx / 0.09) ** 2 + (dy / 0.075) ** 2 + (dz / 0.095) ** 2;
      const k = min(1, P.heart) * exp(-dd * 1.2);
      if (k > 0.01) { const c = P.heartColor; hh.er += c[0] * k * 2.0; hh.eg += c[1] * k * 2.0; hh.eb += c[2] * k * 2.0; r = mix(r, c[0], k * 0.8); g = mix(g, c[1], k * 0.8); b = mix(b, c[2], k * 0.8); }
    }
    // ghost: a dark see-through body, rim lit, for diagram overlays (the eye stays)
    if (P.ghost > 0 && part !== EYE) {
      const ndv = clamp01(hh.nx * hh.vx + hh.ny * hh.vy + hh.nz * hh.vz);
      const edge = (1 - ndv) ** 1.5, k = P.ghost, c = P.ghostColor;
      r = mix(r, c[0] * (0.16 + 0.7 * edge), k); g = mix(g, c[1] * (0.16 + 0.7 * edge), k); b = mix(b, c[2] * (0.16 + 0.7 * edge), k);
      if (k > 0.5) hh.unlit = 1;
      hh.er += c[0] * edge * 0.25 * k; hh.eg += c[1] * edge * 0.25 * k; hh.eb += c[2] * edge * 0.25 * k;
    }
    hh.r = r; hh.g = g; hh.b = b;
  };
  return sdfObject({ map, bound: [0, 0, 0, 0.56 + 0.08 * P.amp + 0.3 * abs(P.arch) * 0.25], origin: P.pos, scale: P.length, material, id: "whale" + (pose.id || "") });
}

const demoScene = (obj, cam) => ({ camera: cam, light: { dir: [0.4, 0.9, 0.4] }, sky: () => [0.45, 0.78, 0.82], objects: [obj] });
export const meta = [
  {
    name: "sdfWhale.whale", tags: ["3d", "sdf", "animal", "rig", "character", "face", "whale", "sea", "ocean"],
    params: { length: "world units", stroke: "fluke cycles", amp: "0-1", arch: "-1..1", flipper: "-1..1", blow: "0-1", face: "{mood,blink,look}", heart: "0-1 glow", ghost: "0-1" },
    demo: { w: 160, h: 100, draw: (g, t) => { render3d(g.fb, demoScene(whale({ length: 1, stroke: t * 0.3, amp: 0.8, heart: 0.5 + 0.5 * Math.sin(t * 3), face: { mood: "happy" } }), { pos: [0.35, 0.18, 0.75], target: [0, 0, 0], fov: 50 })); } },
  },
];
