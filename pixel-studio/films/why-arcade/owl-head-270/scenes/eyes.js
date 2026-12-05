// The cutaway eye for shot 2: one object that is a human eyeball (a ball that rolls in a bone cup), stretches into an owl's
// tube eye (cornea at the front, retina at the back) and is then clamped by bony rings. Axis of the eye = +z (it looks +z).
import { sdfObject, sdSphere, sdCapsule, sdTorus, smin, setPart, noise3, smoothstep, clamp01 } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { rotX, rotY, mul3, tr3, ap3 } from "../../../../toolkits/pixel-space/kit/sdf-assets.js";

const IVORY = [1.0, 0.95, 0.8];
const { sqrt, acos, atan2, sin, cos, max, min } = Math;

/** gaze [yaw, pitch] radians; m 0 = ball, 1 = tube; cup 0-1 (the bone socket around the ball); rings: z positions; jig: [yaw, pitch] shake of the whole tube. */
export function eye({ gaze = [0, 0], m = 0, cup = 1, rings = [], jig = [0, 0], glow = 0, id = "eye", scale = 1, origin = [0, 0, 0] } = {}) {
  const R = mul3(rotY(gaze[0] + jig[0]), rotX(gaze[1] + jig[1])), RT = tr3(R);
  const tmp = [0, 0, 0];
  const L = 1.9 * m;
  const rt = 1 - 0.2 * m;
  const map = (x, y, z) => {
    ap3(RT, x, y, z, tmp);
    const px = tmp[0], py = tmp[1], pz = tmp[2];
    let d = sdSphere(px, py, pz, 1);
    let pid = 0;
    if (m > 0.01) {
      const dt = sdCapsule(px, py, pz, 0, 0, -0.1, 0, 0, -L, rt);
      d = smin(d, dt, 0.25);
      d = smin(d, sdSphere(px, py, pz - 0.38 * m, 0.62), 0.2);   // the domed cornea
    } else {
      // optic nerve out of the back
      const dn = sdCapsule(px, py, pz, 0, 0, -0.9, 0.0, 0.0, -1.55, 0.3);
      if (dn < d) pid = 3;
      d = smin(d, dn, 0.2);
    }
    // bone cup (the socket) around the back of a ball; world-fixed, not rotated with the gaze
    if (cup > 0.01) {
      const q = sqrt(x * x + y * y + z * z);
      const shell = max(q - 1.25 * cup, -(q - 1.07 * cup));
      const dc = max(shell, z - 0.1);
      if (dc < d) { d = dc; pid = 2; } else d = min(d, dc);
    }
    // bony rings that lock the tube (world-fixed)
    for (const rz of rings) {
      const dr = sdTorus(x, z - rz, y, 0.9, 0.17);
      if (dr < d) { d = dr; pid = 4; } else d = min(d, dr);
    }
    setPart(pid);
    return d;
  };
  const lq = [0, 0, 0];
  const material = (h) => {
    h.spec = 0.1; h.wrap = 0.3; h.rim = 1.0;
    const part = h.part;
    if (part === 4 || part === 2) {
      const k = 0.95 + 0.08 * noise3(h.x * 14, h.y * 14, h.z * 14, 3);
      h.r = IVORY[0] * k; h.g = IVORY[1] * k; h.b = IVORY[2] * k;
      if (part === 4 && glow > 0) { h.er = glow * 0.5; h.eg = glow * 0.38; h.eb = glow * 0.1; }
      return;
    }
    ap3(RT, h.lx, h.ly, h.lz, lq);
    const nx = lq[0], ny = lq[1], nz = lq[2];
    const l = sqrt(nx * nx + ny * ny + nz * nz) + 1e-9;
    if (part === 3) { h.r = 0.95; h.g = 0.55; h.b = 0.6; return; }
    const ang = acos(max(-1, min(1, nz / l)));
    // front: iris and pupil; the iris is human brown-teal and turns owl amber as the eye stretches
    const irisR = 0.7 + 0.2 * m, pupR = 0.3 - 0.06 * m;
    let c = [0.97, 0.96, 0.92];
    if (noise3(nx * 9, ny * 9, nz * 9, 2) > 0.86 && m < 0.5) c = [0.96, 0.78, 0.74];
    const tubeBody = m > 0.05 && !(ang < irisR && nz > 0);
    if (tubeBody) {
      const back = clamp01((-nz - 0.6) * 0.8);
      const tc = [0.96, 0.78, 0.5], rc = [0.95, 0.5, 0.52];
      c = [c[0] + (tc[0] - c[0]) * m, c[1] + (tc[1] - c[1]) * m, c[2] + (tc[2] - c[2]) * m];
      if (nz < -1.0) c = [c[0] + (rc[0] - c[0]) * back * m, c[1] + (rc[1] - c[1]) * back * m, c[2] + (rc[2] - c[2]) * back * m];
    }
    if (ang < irisR && nz > 0) {
      const k = ang / irisR;
      const human = [0.2 + 0.35 * k, 0.58 - 0.2 * k, 0.78 - 0.4 * k], owlc = [1.0, 0.76 - 0.15 * k, 0.1];
      let ir = [human[0] + (owlc[0] - human[0]) * m, human[1] + (owlc[1] - human[1]) * m, human[2] + (owlc[2] - human[2]) * m];
      const st = 0.9 + 0.1 * sin(atan2(ny, nx) * 22 + noise3(nx * 6, ny * 6, 0, 5) * 3);
      ir = [ir[0] * st, ir[1] * st, ir[2] * st];
      c = ir;
      if (ang < pupR) c = [0.03, 0.03, 0.05];
      h.er = c[0] * 0.18 * m; h.eg = c[1] * 0.15 * m; h.eb = 0;
    }
    // catchlight
    const cx = nx / l - 0.3, cy = ny / l - 0.4, cz = nz / l - 0.85;
    if (nz > 0 && cx * cx + cy * cy + cz * cz < 0.05) { c = [1, 1, 0.95]; h.er = 0.5; h.eg = 0.5; h.eb = 0.45; }
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.5; h.shin = 40;
    if (glow > 0 && tubeBody) { h.er = (h.er || 0) + glow * 0.1; h.eg = (h.eg || 0) + glow * 0.07; }
  };
  void smoothstep;
  return sdfObject({ map, bound: [0, 0, -0.9, 4.2], origin, scale, material, id });
}
