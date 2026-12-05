// A person seen from above for the "dials" shot: coral shirt, warm skin, a round head with dark hair, ears and a nose.
// Forward = +z (up the screen from the shot's camera); `yaw` turns the head only, to the +x side as it grows.
import { sdfObject, sdEllipsoid, sdCapsule, sdRoundCone, smin, setPart, noise3 } from "../../../../toolkits/pixel-space/kit/sdf.js";

export function personAbove({ origin = [0, 0, 0], yaw = 0, scale = 1, hair = [0.2, 0.1, 0.06], skin = [1.0, 0.72, 0.54], shirt = [1.0, 0.4, 0.3] } = {}) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const map = (x, y, z) => {
    let d = sdEllipsoid(x, y + 0.45, z - 0.05, 0.98, 0.36, 0.46);                 // shoulders
    d = smin(d, sdEllipsoid(x - 0.0, y + 0.3, z + 0.05, 0.6, 0.3, 0.4), 0.2);
    let pid = 0;
    // head frame: face direction (sin yaw, cos yaw)
    const zl = c * z + s * x, xl = c * x - s * z;
    d = smin(d, sdCapsule(xl, y, zl, 0, -0.3, 0, 0, 0.05, 0, 0.22), 0.1);
    const dh = sdEllipsoid(xl, y - 0.34, zl, 0.42, 0.46, 0.47);
    const dnose = sdRoundCone(xl, y, zl, 0, 0.22, 0.38, 0, 0.17, 0.66, 0.08, 0.035);
    const dear = Math.min(sdEllipsoid(xl - 0.43, y - 0.3, zl - 0.0, 0.07, 0.15, 0.11), sdEllipsoid(xl + 0.43, y - 0.3, zl, 0.07, 0.15, 0.11));
    let dhead = smin(dh, dear, 0.05);
    dhead = smin(dhead, dnose, 0.05);
    if (dhead < d) pid = 1;
    d = smin(d, dhead, 0.07);
    setPart(pid);
    return d;
  };
  const material = (h) => {
    h.wrap = 0.3; h.rim = 1.0;
    if (h.part === 0) { const k = 0.94 + 0.1 * noise3(h.x * 6, h.y * 6, h.z * 6, 2); h.r = shirt[0] * k; h.g = shirt[1] * k; h.b = shirt[2] * k; return; }
    const zl = c * h.lz + s * h.lx, xl = c * h.lx - s * h.lz;
    // hair covers the crown and the back; the face is the front low part
    const hairy = h.ly > 0.55 || zl < 0.08;
    if (hairy) {
      const n = noise3(xl * 30, h.ly * 30, zl * 30, 3);
      const sw = 0.88 + 0.2 * Math.sin(Math.atan2(xl, zl) * 6 + h.ly * 6);
      h.r = hair[0] * (0.8 + 0.5 * n) * sw; h.g = hair[1] * (0.8 + 0.5 * n) * sw; h.b = hair[2] * (0.8 + 0.5 * n) * sw;
    } else { h.r = skin[0]; h.g = skin[1]; h.b = skin[2]; }
  };
  return sdfObject({ map, bound: [0, 0.2, 0, 1.45], origin, scale, material, id: "person" });
}
