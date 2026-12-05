// Microbes with faces for the SDF renderer (kit/sdf.js): a crowd of soft single cells (round cocci, capsule rods, chains of beads)
// with dot faces that chew, puff, blink and look around, plus the dead leaves and plant bits they live on.
// A cartoon: real microbes are single cells far too small to see; a film says so in words where it matters.
//
// Units: whatever the scene uses (the cell radius r is in those units). Pure functions of their arguments (no clocks, no randomness).
//
//   microbes(members, { id }) -> sdfObject | null, members = [{ pos, r, kind: "coccus"|"rod"|"chain", len (rod half-length in r),
//        yaw, pitch, squash (-0.4..0.4: + flat and wide), body [r,g,b], belly [r,g,b], face: { mood, look, blink, mouth 0-1 }, glow 0-1 }]
//        The face looks along local +z (after yaw); mouth > 0 opens it (chewing, puffing).
//   MICROBE_LOOKS: moss, teal, rose, amber: body and belly colours
//   deadLeaf({ pos, size, yaw, seed, bite 0-1, color, id }) -> sdfObject: a flat, curled, half-rotten leaf with veins; bite eats a notch
import { sdfObject, sdSphere, sdCapsule, sdEllipsoid, smin, setPart, clamp01, mix, noise3, hash3, dotFace, mixCol } from "./sdf.js";

const { sqrt, abs, min, max, sin, cos, PI } = Math;

export const MICROBE_LOOKS = {
  moss: { body: [0.42, 0.66, 0.3], belly: [0.7, 0.85, 0.5] },
  teal: { body: [0.26, 0.62, 0.6], belly: [0.6, 0.86, 0.8] },
  rose: { body: [0.88, 0.5, 0.52], belly: [1, 0.78, 0.74] },
  amber: { body: [0.86, 0.62, 0.26], belly: [1, 0.86, 0.56] },
};

/** A crowd of microbes (one SDF object, one part per cell). */
export function microbes(members, { id = "microbes" } = {}) {
  const M = members.filter(Boolean).map((m) => {
    const look = MICROBE_LOOKS[m.look || "moss"] || MICROBE_LOOKS.moss;
    const kind = m.kind || "coccus";
    const len = kind === "rod" ? (m.len ?? 1.2) : kind === "chain" ? (m.len ?? 1.6) : 0;
    const yaw = m.yaw || 0, pitch = m.pitch || 0;
    return { ...m, kind, len, r: m.r ?? 0.1, cy: cos(yaw), sy: sin(yaw), cp: cos(pitch), sp: sin(pitch), sq: m.squash || 0,
      body: m.body || look.body, belly: m.belly || look.belly };
  });
  if (!M.length) return null;
  let cx = 0, cy = 0, cz = 0;
  for (const m of M) { cx += m.pos[0]; cy += m.pos[1]; cz += m.pos[2]; }
  cx /= M.length; cy /= M.length; cz /= M.length;
  let R = 0;
  for (const m of M) R = max(R, sqrt((m.pos[0] - cx) ** 2 + (m.pos[1] - cy) ** 2 + (m.pos[2] - cz) ** 2) + m.r * (m.len + 1.6));
  // world offset -> the cell's unit frame (x along the rod, z the face direction)
  const toLocal = (m, x, y, z, out) => {
    const px = (x - (m.pos[0] - cx)) / m.r, py = (y - (m.pos[1] - cy)) / m.r, pz = (z - (m.pos[2] - cz)) / m.r;
    // yaw about y: +z faces (sin yaw, 0, cos yaw)
    const lx = px * m.cy - pz * m.sy, lz = px * m.sy + pz * m.cy;
    // pitch about x
    const ly = py * m.cp - lz * m.sp, lz2 = py * m.sp + lz * m.cp;
    out[0] = lx / (1 + m.sq * 0.5); out[1] = ly * (1 + m.sq); out[2] = lz2 / (1 + m.sq * 0.3);
    return out;
  };
  const L = [0, 0, 0];
  const cellDist = (m, lx, ly, lz) => {
    if (m.kind === "rod") return sdCapsule(lx, ly, lz, -m.len, 0, 0, m.len, 0, 0, 1);
    if (m.kind === "chain") {
      let d = 9;
      for (let k = -1; k <= 1; k++) d = smin(d, sdSphere(lx - k * m.len * 0.75, ly + 0.08 * k * k, lz, 0.82 + 0.1 * (k === 0)), 0.25);
      return d;
    }
    return sdEllipsoid(lx, ly, lz, 1.02, 0.96, 1.0);
  };
  const map = (x, y, z) => {
    let d = 1e9, pid = 1;
    for (let i = 0; i < M.length; i++) {
      const m = M[i];
      const dx = x - (m.pos[0] - cx), dy = y - (m.pos[1] - cy), dz = z - (m.pos[2] - cz);
      const rr = m.r * (m.len + 1.6);
      if (dx * dx + dy * dy + dz * dz > (rr + max(d, 0)) ** 2) continue;
      toLocal(m, x, y, z, L);
      // soft surface bumps (cell texture)
      const bump = 0.03 * noise3(L[0] * 3 + i, L[1] * 3, L[2] * 3, 7);
      const di = (cellDist(m, L[0], L[1], L[2]) + bump) * m.r / (1 + abs(m.sq));
      if (di < d) { d = di; pid = 1 + i; }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    const m = M[h.part - 1];
    if (!m) return;
    toLocal(m, h.lx, h.ly, h.lz, L);
    const [lx, ly, lz] = L;
    // body with a lighter belly and a soft translucent rim (jelly)
    const bel = clamp01((-ly + 0.2) * 1.4);
    const c = mixCol(m.body, m.belly, bel * 0.7);
    h.r = c[0]; h.g = c[1]; h.b = c[2];
    h.wrap = 0.45; h.rim = 1.5; h.spec = 0.45; h.shin = 30;
    // tiny inner granules
    if (noise3(lx * 5, ly * 5, lz * 5, 3) > 0.74) { h.r *= 0.85; h.g *= 0.88; h.b *= 0.85; }
    if (m.glow) { h.er = 0.3 * m.glow * c[0]; h.eg = 0.3 * m.glow * c[1]; h.eb = 0.25 * m.glow * c[2]; }
    // the face: on the +z side, centred on the body (on a rod, near its middle)
    if (lz > 0.3) {
      const f = m.face || {};
      const mo = clamp01(f.mouth || 0);
      const mood = mo > 0.4 ? "wow" : (f.mood || "happy");
      const hit = dotFace(h, lx, ly + 0.02, { eye: 0.3, ey: 0.2, er: 0.16, mouth: 0.16 + 0.12 * mo, mood, look: f.look || [0, 0], blink: f.blink || 0, mouthY: -0.22, color: [0.12, 0.06, 0.08] });
      if (!hit && abs(abs(lx) - 0.52) < 0.11 && abs(ly + 0.12) < 0.07) { h.r = mix(h.r, 1, 0.4); h.g = mix(h.g, 0.5, 0.4); h.b = mix(h.b, 0.55, 0.4); }
      if (hit) { h.spec = 0; h.er = 0; h.eg = 0; h.eb = 0; }
    }
  };
  return sdfObject({ map, bound: [0, 0, 0, R], origin: [cx, cy, cz], material, id, minPx: 0.3 });
}

/** A dead leaf lying flat (slightly curled), half rotten, with veins; `bite` eats a growing notch from its tip. */
export function deadLeaf({ pos = [0, 0, 0], size = 0.3, yaw = 0, seed = 1, bite = 0, color = [0.55, 0.36, 0.16], id = "leaf" } = {}) {
  const c = cos(-yaw), s = sin(-yaw);
  const map = (X, Y, Z) => {
    const x = (X * c + Z * s) / size, z = (-X * s + Z * c) / size, y = Y / size;
    // a pointed oval in x-z, curled up at the edges
    const w = 0.42 * sqrt(max(0, 1 - x * x)) * (1 - 0.25 * x);
    const curl = 0.12 * (z / max(0.05, w)) ** 2;
    let d = max(abs(z) - w, abs(x) - 1);
    d = max(d, abs(y - curl * w) - 0.03);
    if (bite > 0) d = max(d, -(sqrt((x - 1.05) ** 2 + z * z) - bite * 0.9));
    setPart(1);
    return d * size * 0.7;
  };
  const material = (h) => {
    const x = (h.lx * c + h.lz * s) / size, z = (-h.lx * s + h.lz * c) / size;
    const n = noise3(x * 4, z * 4, 0, seed);
    let col = mixCol(color, [color[0] * 0.55, color[1] * 0.5, color[2] * 0.45], n);
    const sv = (x + abs(z) * 1.3) * 4; const vein = abs(z) < 0.025 || abs(sv - Math.floor(sv) - 0.5) < 0.05;
    if (vein) col = mixCol(col, [0.82, 0.66, 0.4], 0.6);
    if (noise3(x * 9, z * 9, 3, seed) > 0.72) col = [col[0] * 0.6, col[1] * 0.6, col[2] * 0.55];     // rot spots
    h.r = col[0]; h.g = col[1]; h.b = col[2]; h.spec = 0.1; h.wrap = 0.3;
  };
  return sdfObject({ map, bound: [0, 0, 0, size * 1.2], origin: pos, material, id, minPx: 0.3 });
}

export const meta = [
  { id: "sdf-microbes.microbes", tags: ["microbe", "bacteria", "cell", "character", "face", "cute", "sdf"], params: { kind: "coccus|rod|chain", look: "moss|teal|rose|amber", mouth: "0-1" }, note: "a crowd of soft cells with dot faces that chew, puff and blink" },
  { id: "sdf-microbes.deadLeaf", tags: ["leaf", "plant", "dead", "mud", "sdf"], params: { size: "units", bite: "0-1" }, note: "a curled, half-rotten dead leaf with veins; bite eats a notch" },
];
void hash3; void PI;
