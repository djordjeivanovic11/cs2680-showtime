// Winter clothes for the crew rig (kit/sdf-crew.js): a parka look (puffy coat, dark trousers, snow boots), a hood pulled up with
// a fur trim round the face, and mittens over the hands. For people at mid distance in snow and ice scenes (field scientists,
// skaters, ice fishers). The hood and mittens are one extra SDF object placed from the rig's own points, so they follow every pose.
//
//   parkaPerson(pose, { coat, trim, mitts, pants, boots, hood }) -> [crew sdfObject, hood+mitts sdfObject]
//        pose: the crew rig's pose (pos, yaw, scale, lean, head, face, arms, legs); coat/trim/mitts/pants/boots: [r,g,b]; hood 0-1
//        (0 = down on the shoulders, 1 = up round the face)
//   PARKA_LOOKS: forest, red, navy: coat colours with matching trims
// Pure functions of their arguments.
import { sdfObject, sdEllipsoid, sdTorus, sdSphere, smin, setPart, noise3, mixCol } from "./sdf.js";
import { crew, crewPoint } from "./sdf-crew.js";

const { sqrt, max, abs } = Math;

export const PARKA_LOOKS = {
  forest: { coat: [0.16, 0.36, 0.26], trim: [0.9, 0.84, 0.72], mitts: [0.62, 0.16, 0.12], pants: [0.12, 0.13, 0.16], boots: [0.26, 0.2, 0.16] },
  red: { coat: [0.72, 0.16, 0.12], trim: [0.92, 0.86, 0.74], mitts: [0.14, 0.14, 0.16], pants: [0.12, 0.13, 0.16], boots: [0.24, 0.18, 0.14] },
  navy: { coat: [0.14, 0.2, 0.38], trim: [0.9, 0.86, 0.78], mitts: [0.86, 0.66, 0.2], pants: [0.12, 0.13, 0.16], boots: [0.26, 0.2, 0.16] },
};

const norm = (v) => { const l = sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A person in a parka with the hood up and mittens on. */
export function parkaPerson(pose = {}, { look = "forest", coat, trim, mitts, pants, boots, hood = 1, skin = [0.93, 0.72, 0.58], hair = [0.32, 0.2, 0.12], iris = [0.25, 0.32, 0.4], id = "parka" } = {}) {
  const L = PARKA_LOOKS[look] || PARKA_LOOKS.forest;
  const C = { coat: coat || L.coat, trim: trim || L.trim, mitts: mitts || L.mitts, pants: pants || L.pants, boots: boots || L.boots };
  const body = crew({ ...pose, id: id + "-body", look: { skin, hair, hat: null, vest: null, band: null, shirt: C.coat, pants: C.pants, boots: C.boots, iris, hairStyle: "crop", beard: false, cheek: true, hoodie: true } });
  const s = pose.scale ?? 1;
  const head = crewPoint(pose, "head"), eye = crewPoint(pose, "eye");
  const hl = crewPoint(pose, "handL"), hr = crewPoint(pose, "handR");
  const fwd = norm([eye[0] - head[0], (eye[1] - head[1]) * 0.3, eye[2] - head[2]]);
  const right = norm(cross([0, 1, 0], fwd)), up = cross(fwd, right);
  const HR = 0.2 * s;
  const o = head;
  const map = (x, y, z) => {
    const dx = x - o[0], dy = y - o[1], dz = z - o[2];
    // head frame: u right, v up, w forward
    const u = dx * right[0] + dy * right[1] + dz * right[2], v = dx * up[0] + dy * up[1] + dz * up[2], w = dx * fwd[0] + dy * fwd[1] + dz * fwd[2];
    let d = 9, pid = 1;
    if (hood > 0) {
      // the hood shell round the head (open at the front)
      let dh = sdEllipsoid(u, v - HR * 0.08, w + HR * 0.12, HR * 1.32, HR * 1.42, HR * 1.3);
      dh = max(dh, -(HR * 0.42 - w + abs(v) * 0.05));                  // cut the face opening
      dh = max(dh, -sdEllipsoid(u, v - HR * 0.05, w + HR * 0.05, HR * 1.1, HR * 1.18, HR * 1.12));   // hollow
      d = dh; pid = 1;
      // the fur ring round the face
      const fr = sdTorus(u, w - HR * 0.42, v - HR * 0.02, HR * 0.98, HR * 0.27) - 0.012 * s * noise3(u * 60 / s, v * 60 / s, w * 60 / s, 5);
      if (fr < d) { d = fr; pid = 2; }
      d = smin(d, fr, 0.01 * s);
    }
    // mittens over the fists
    for (const p of [hl, hr]) {
      const dm = sdEllipsoid(x - p[0], y - p[1], z - p[2], 0.072 * s, 0.078 * s, 0.07 * s);
      if (dm < d) { d = dm; pid = 3; }
    }
    setPart(pid);
    return d;
  };
  const material = (h) => {
    let c = C.coat;
    if (h.part === 2) { c = mixCol(C.trim, [C.trim[0] * 0.75, C.trim[1] * 0.72, C.trim[2] * 0.68], noise3(h.x * 140, h.y * 140, h.z * 140, 3)); h.wrap = 0.4; h.spec = 0; h.rim = 1.6; }
    else if (h.part === 3) { c = C.mitts; h.wrap = 0.3; h.spec = 0.05; }
    else { h.spec = 0.18; h.shin = 16; h.wrap = 0.25; h.rim = 1.2; }
    h.r = c[0]; h.g = c[1]; h.b = c[2];
  };
  const R = max(sqrt((hl[0] - o[0]) ** 2 + (hl[1] - o[1]) ** 2 + (hl[2] - o[2]) ** 2), sqrt((hr[0] - o[0]) ** 2 + (hr[1] - o[1]) ** 2 + (hr[2] - o[2]) ** 2)) + HR * 2;
  const extra = sdfObject({ id: id + "-hood", map: (x, y, z) => map(x + o[0], y + o[1], z + o[2]), bound: [0, 0, 0, R], origin: o, material: (h) => material(h) });
  return [body, extra];
}

export const meta = [
  { id: "sdf-winterwear.parkaPerson", tags: ["person", "parka", "winter", "scientist", "snow", "sdf"], params: { look: "forest|red|navy", hood: "0-1" }, note: "the crew rig in a parka with the hood up, fur trim and mittens" },
];
void sdSphere;
