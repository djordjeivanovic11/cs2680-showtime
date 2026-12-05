// A generic stainless-steel orbital rocket stage and a catch tower for the SDF renderer (kit/sdf.js): no brand, no markings.
//
//   rocket({ kind: "ship" | "booster", origin, scale, tilt, spin, flame, flick, heat, legs, belly, id })
//     Local space: metres, +y along the axis, the base at y = 0 (radius R = 4.5; a ship is 50 m, a booster 70 m). The whole stage turns
//     about its middle: tilt (rad) tips the top toward +x (pi/2 = lying down, nose toward +x, the +x side then faces down); spin turns it
//     about its own axis. A ship has a black heat-tile side (the +x side at spin 0, `belly` rotates it), two small forward and two large
//     aft flaps on +-z, two catch pins on +-x, an ogive nose and six engine bells; a booster has a short cone, four grid fins and a skirt.
//     flame (m) draws an engine plume below the base (flick 0-1 wobbles its length and width); heat 0-1 glows the tile side (re-entry);
//     legs 0-1 draws four ghost landing legs growing out of the base (a "what if" picture, unlit blue).
//     face: { mood: "worry"|"happy"|"scared"|"wow"|"neutral", look: [x, y], blink: 0-1 } draws big cartoon eyes, brows and a mouth on the +z side of the
//     stage (a hero with a face, for films that want one); the flame lights the lower body (warm emission).
//   launchTower({ origin, scale, height, armY, armOpen, armLen, mount, id })
//     A square lattice tower (10 m across) with two catch arms hinged on its +z face at x = +-5 at height armY. armOpen 1 swings them out
//     about 0.55 rad, 0 closes them parallel 9.2 m apart (a 9 m stage fits between, its pins resting on the arms). mount draws a launch
//     table; lamps draws warm floodlights up the corners; glow { x, y, z, k } warms the lattice near a flame.
//     (mount draws a launch table on legs 17 m in front of the tower. Ground is the scene's: put the plane at y = 0.
// Pure functions of their arguments: no clocks, no randomness (noise3 is a seeded hash).
import { render3d, groundPlane, dotFace, sdSphere, sdfObject, sdCapsule, sdBox, sdCylinder, smin, setPart, clamp01, noise3, mixCol } from "./sdf.js";

const { abs, min, max, sqrt, sin, cos, PI, hypot, floor, atan2, pow } = Math;

export const ROCKET = { R: 4.5, shipL: 50, boosterL: 70, pinY: 36, pinOut: 5.4 };
const R = ROCKET.R;
const STEEL = [0.8, 0.82, 0.84], TILE = [0.07, 0.07, 0.085], DARK = [0.2, 0.21, 0.23], GHOST = [0.35, 0.8, 1.0];
const FACE_Y = { ship: 30, booster: 56 };
const BODY = 1, TILES = 2, FLAP = 3, PIN = 4, ENGINE = 5, FLAME = 6, LEG = 7, FIN = 8;

export function rocket(o = {}) {
  const kind = o.kind || "ship", ship = kind === "ship";
  const L = ship ? ROCKET.shipL : ROCKET.boosterL, noseY = ship ? L - 13 : L - 4;
  const tilt = o.tilt || 0, spin = o.spin || 0, flame = o.flame || 0, flick = o.flick || 0, heat = o.heat || 0, legs = o.legs || 0, belly = o.belly || 0;
  const ct = cos(tilt), st = sin(tilt), cs = cos(spin + belly), ss = sin(spin + belly);
  const pv = L / 2, q = [0, 0, 0];
  const toLocal = (x, y, z) => {
    const yy = y - pv;
    // undo tilt (about z), then undo spin (about y)
    let X = x * ct + yy * st, Y = -x * st + yy * ct, Z = z;
    const X2 = X * cs - Z * ss, Z2 = X * ss + Z * cs;
    q[0] = X2; q[1] = Y + pv; q[2] = Z2;
  };
  const fl = flame * (1 + 0.12 * (flick - 0.5)), fr = 3.4 * (1 + 0.1 * (0.5 - flick));
  const map = (x, y, z) => {
    toLocal(x, y, z);
    const X = q[0], Y = q[1], Z = q[2], r = hypot(X, Z);
    let d, pid = BODY;
    // the body: a cylinder and an ogive (ship) or a short cone (booster)
    let rr = R;
    if (Y > noseY) { const u = clamp01((Y - noseY) / (L - noseY)); rr = ship ? R * pow(max(0, 1 - u * u), 0.72) : R * (1 - 0.82 * u); }
    d = max((r - rr) * 0.88, -Y, Y - L);
    const belt = ship ? (X * 1 > 0.35 * R ? 1 : 0) : 0;
    if (ship && X > 0.3 * R && Y < noseY + 1.5 && d < 0.2) pid = TILES;
    // flaps (ship): small forward pair, large aft pair, on +-z
    if (ship) {
      const az = abs(Z);
      const df = sdBox(X, Y - (L - 16), az - (R + 1.3), 0.25, 3.4, 1.7);
      const da = sdBox(X, Y - 6.2, az - (R + 2.0), 0.3, 5.6, 2.4);
      const dd = min(df, da);
      if (dd < d) { pid = FLAP; d = dd; }
      // catch pins on +-x
      const dp = sdCylinder(Y - ROCKET.pinY, abs(X) - (R + 0.45), Z, 0.5, 0.9);
      if (dp < d) { pid = PIN; d = dp; }
    } else {
      // grid fins: four small boxes near the top, a skirt at the base
      const ax = abs(X), az = abs(Z);
      const dg = min(sdBox(ax - (R + 0.9), Y - (L - 7), Z, 0.5, 1.3, 1.9), sdBox(X, Y - (L - 7), az - (R + 0.9), 1.9, 1.3, 0.5));
      if (dg < d) { pid = FIN; d = dg; }
    }
    // engine bells under the base
    if (Y < 0.4) {
      let de = sdCapsule(X, Y, Z, 0, 0, 0, 0, -1.7, 0, 0.8);
      const n = ship ? 6 : 8, rad = ship ? 2.4 : 3.2;
      for (let k = 0; k < n; k++) { const a = (k / n) * 2 * PI; de = min(de, sdCapsule(X, Y, Z, rad * cos(a), 0, rad * sin(a), rad * cos(a), -1.5, rad * sin(a), 0.62)); }
      if (de < d) { pid = ENGINE; d = de; }
    }
    // the plume
    if (fl > 0 && Y < 0.5 && Y > -fl) {
      const s = -Y / fl, rf = fr * pow(max(0.0001, 1 - s), 0.6) * (1 + 0.5 * s);
      const df = (r - rf) * 0.7;
      if (df < d) { pid = FLAME; d = df; }
    }
    // ghost legs
    if (legs > 0) {
      for (let k = 0; k < 4; k++) {
        const a = PI / 4 + (k * PI) / 2, ca = cos(a), sa = sin(a), e = legs;
        const dl = sdCapsule(X, Y, Z, R * 0.8 * ca, 8, R * 0.8 * sa, (R * 0.8 + 6.5 * e) * ca, 8 - 11 * e, (R * 0.8 + 6.5 * e) * sa, 0.55);
        if (dl < d) { pid = LEG; d = dl; }
      }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    toLocal(h.lx, h.ly, h.lz); h.er = 0; h.eg = 0; h.eb = 0;
    const X = q[0], Y = q[1], Z = q[2];
    let p = h.part;
    if (o.face && p === TILES && Z > 0 && abs(X) < 0.97 * R && Y > 8 && Y < L - 5) p = BODY;   // the face sits on a steel patch
    h.spec = 0.5; h.shin = 30; h.rim = 0.9;
    if (p === FLAME) {
      const s = clamp01(-Y / max(1, fl)), nv = abs(h.nx * h.vx + h.ny * h.vy + h.nz * h.vz);
      const band = 0.5 + 0.5 * sin(-Y * 1.3 + noise3(floor(X * 2), floor(Z * 2), 1, 7) * 6);
      const hot = clamp01(nv * nv * 1.5 * (1 - s * 0.75) + 0.12 * band);
      const c = mixCol([1.0, 0.32, 0.08], [1.0, 0.97, 0.8], hot);
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.unlit = 0.95; h.rim = 0; h.spec = 0; return;
    }
    if (p === LEG) { h.r = GHOST[0]; h.g = GHOST[1]; h.b = GHOST[2]; h.unlit = 0.8; h.rim = 0; h.spec = 0; return; }
    let c = STEEL;
    if (flame > 0 && p !== FLAME) { const k = clamp01(1 - Y / (flame * 1.6)) * clamp01(flame / 12); h.er += 0.55 * k; h.eg += 0.2 * k; h.eb += 0.04 * k; }
    if (o.face && p === BODY && Z > 0 && Y > 6 && Y < L - 4) {
      const f = o.face, fy = ship ? FACE_Y.ship : FACE_Y.booster, u = X / R, v = (Y - fy) / R, au = abs(u), mood = f.mood || "neutral";
      const hit = dotFace(h, u, v, { eye: 0.44, ey: 0.14, er: 0.32, mouth: 0.34, mouthY: -0.5, mood: mood === "neutral" ? "worry" : mood, look: f.look || [0, 0], blink: f.blink || 0, color: [0.08, 0.06, 0.1] });
      if (hit) { h.spec = 0.7; h.shin = 40; if (h.r > 0.9) { h.er += 0.12; h.eg += 0.12; h.eb += 0.12; } return; }
      if (au > 0.14 && au < 0.8) {
        const vb = mood === "worry" || mood === "scared" ? 0.98 - 0.6 * au + (mood === "scared" ? 0.1 : 0) : mood === "happy" ? 0.64 + 0.2 * (1 - ((au - 0.44) / 0.3) ** 2) : 0.66;
        if (abs(v - vb) < 0.06) { h.r = 0.08; h.g = 0.06; h.b = 0.1; return; }
      }
    }
    if (p === BODY || p === FIN) {
      // weld rings every 1.8 m, brighter at the lit side by the renderer; a faint brushed variation
      const w = ((Y / 1.8) % 1 + 1) % 1;
      c = w < 0.06 ? [0.52, 0.54, 0.57] : STEEL;
      const n = noise3(floor(atan2(Z, X) * 6), floor(Y / 1.8), 3, 4);
      c = [c[0] * (0.94 + 0.1 * n), c[1] * (0.94 + 0.1 * n), c[2] * (0.94 + 0.1 * n)];
      if (p === FIN) c = DARK;
      h.spec = 0.9; h.shin = 38;
    } else if (p === TILES) {
      const a = atan2(Z, X), gx = (a * R * 1.1) % 1, gy = (Y * 1.1) % 1;
      const ed = (gx < 0 ? gx + 1 : gx) < 0.07 || (gy < 0 ? gy + 1 : gy) < 0.07;
      const tn = noise3(floor(a * R * 1.1), floor(Y * 1.1), 5, 9);
      c = ed ? [0.2, 0.2, 0.22] : [TILE[0] + 0.03 * tn, TILE[1] + 0.03 * tn, TILE[2] + 0.04 * tn];
      if (heat > 0) {
        const g = clamp01(heat * (0.55 + 0.7 * tn) * (1 - 0.35 * clamp01((L - Y) / L)));
        c = mixCol(c, mixCol([1.0, 0.35, 0.08], [1.0, 0.78, 0.4], clamp01(g - 0.5)), clamp01(g * 1.4));
        if (g > 0.3) h.unlit = clamp01(g * 0.8);
      }
      h.spec = 0.25;
    } else if (p === FLAP) { c = DARK; h.spec = 0.3; }
    else if (p === PIN) { c = [0.95, 0.72, 0.3]; h.spec = 0.7; }
    else if (p === ENGINE) { c = [0.16, 0.15, 0.16]; h.spec = 0.4; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  return sdfObject({ map, bound: [0, pv, 0, pv + fl + 12], origin: o.origin || [0, 0, 0], scale: o.scale ?? 1, material, id: o.id || kind, minPx: 0.3 });
}

export function launchTower(o = {}) {
  const H = o.height ?? 140, armY = o.armY ?? 96, open = o.armOpen ?? 1, armLen = o.armLen ?? 26, mount = o.mount !== false;
  const ang = 0.55 * clamp01(open);
  const ca = cos(ang), sa = sin(ang);
  const map = (x, y, z) => {
    let d = 1e9, pid = 1;
    // lattice: four posts, square rings every 5 m, X-bracing on every face
    if (y < H + 3) {
      const ax = abs(x), az = abs(z);
      const dpost = max(hypot(ax - 5, az - 5) - 0.9, max(y - H, -y));
      const yy = ((y % 5) + 5) % 5 - 2.5;
      const dring = max(sqrt((max(ax, az) - 5) ** 2 + yy * yy) - 0.4, max(y - H, -y));
      const cell = floor(y / 5), sg = (cell & 1) ? 1 : -1;
      const brace = (u, dn) => { const dl = abs(yy - 0.5 * sg * u) / 1.118; return max(sqrt(dl * dl + dn * dn) - 0.33, abs(u) - 5); };
      const dbr = max(min(brace(x, az - 5), brace(z, ax - 5)), max(y - H, -y));
      d = min(dpost, min(dring, dbr));
      // the rooftop crane block
      const dt = sdBox(x, y - H - 4, z, 6, 3, 6);
      if (dt < d) d = dt;
    }
    if (o.lamps !== false && y > 3 && y < H) {
      const ly = (floor(y / 14) + 0.5) * 14, dl = sdSphere(abs(x) - 6.3, y - ly, abs(z) - 6.3, 0.75);
      if (dl < d) { d = dl; pid = 5; }
    }
    // arms: hinged at (+-5, armY, 5), tilted outward by `ang`
    for (const s of [1, -1]) {
      const px = x - s * 4.6, pz = z - 5;
      // rotate (px, pz) by -(s * ang) about the hinge so the arm lies along +z
      const lz = px * (s * sa) + pz * ca, lx = px * ca - pz * (s * sa);
      const dn = sdBox(lx, y - armY, lz - armLen / 2, 1.4, 1.9, armLen / 2);
      const dc = sdBox(lx + s * 0.8, y - armY - 2.1, lz - (armLen - 4), 0.6, 0.3, 3.2);
      const da = min(dn, dc);
      if (da < d) { d = da; pid = 2; }
    }
    // the launch table
    if (mount) {
      const tz = z - 17;
      const dtab = max(hypot(x, tz) - 9, abs(y - 8) - 1.4);
      const dleg = max(hypot(abs(x) - 6.5, abs(tz) - 6.5) - 0.9, max(y - 7, -y));
      const dm = min(dtab, dleg);
      if (dm < d) { d = dm; pid = 3; }
    }
    // the pad slab
    const dpad = sdBox(x, y - 0.7, z - 12, 38, 0.7, 38);
    if (dpad < d) { d = dpad; pid = 4; }
    setPart(pid);
    return d * 0.85;
  };
  const material = (h) => {
    h.er = 0; h.eg = 0; h.eb = 0; h.spec = 0.3; h.rim = 0.6;
    if (o.glow) { const gk = o.glow.k * clamp01(1 - hypot(h.x - o.glow.x, h.y - o.glow.y, h.z - o.glow.z) / 55); h.er += 0.9 * gk; h.eg += 0.38 * gk; h.eb += 0.08 * gk; }
    if (h.part === 5) { h.r = 1; h.g = 0.82; h.b = 0.5; h.unlit = 1; h.rim = 0; return; }
    if (h.part === 4) { const n = noise3(floor(h.lx * 0.5), floor(h.lz * 0.5), 2, 6); h.r = 0.52 + 0.06 * n; h.g = 0.5 + 0.06 * n; h.b = 0.48 + 0.05 * n; h.spec = 0.05; return; }
    if (h.part === 3) { h.r = 0.34; h.g = 0.35; h.b = 0.38; return; }
    if (h.part === 2) { h.r = 0.3; h.g = 0.32; h.b = 0.36; h.spec = 0.5; return; }
    // lattice: warm steel, lighter with height so the top sits in the haze
    h.r = 0.56; h.g = 0.57; h.b = 0.6;
  };
  return sdfObject({ map, bound: [0, H / 2, 10, H / 2 + 40], origin: o.origin || [0, 0, 0], scale: o.scale ?? 1, material, id: o.id || "tower", minPx: 0.25 });
}

export const meta = [
  { name: "sdf-rocket.rocket", tags: ["3d", "sdf", "rocket", "spaceship", "booster", "tower"], params: { kind: "ship|booster", tilt: "rad", flame: "m", heat: "0-1", legs: "0-1" },
    demo: { w: 60, h: 90, draw: (g, t) => {
      render3d(g.fb, { camera: { pos: [60, 30, 80], target: [0, 24, 0], fov: 32 }, light: { dir: [0.5, 0.8, 0.6] }, sky: () => [0.55, 0.7, 0.85],
        ground: groundPlane({ y: 0, material: (h) => { h.r = 0.5; h.g = 0.5; h.b = 0.46; } }), objects: [rocket({ kind: "ship", origin: [0, 2, 0], flame: 8, flick: (t * 3) % 1 })] });
    } } },
];
