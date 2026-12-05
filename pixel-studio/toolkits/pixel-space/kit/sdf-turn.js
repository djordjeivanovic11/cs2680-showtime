// Turn any render3d sdfObject (kit/sdf.js) by a 3x3 rotation about its own origin, so a rig that only knows a yaw (a person, an
// animal) can stand on a globe, lie on a wall or float upside down. The map, the bound and the material's local coordinates are
// all turned, so painted faces and textures stay on the body. Pure: no clocks, no randomness.
//
//   const kid = turnObject(chibi({ pos: p, scale: 400, face: { mood: "happy" } }), upTo(normal));
import { sdfObject } from "./sdf.js";

const { sqrt, abs } = Math;
const tr = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

/** obj turned by R (3x3, row-major: world = R * local). */
export function turnObject(obj, R) {
  const RT = tr(R);
  const map0 = obj.map, mat0 = obj.material;
  const map = (x, y, z) => map0(RT[0] * x + RT[1] * y + RT[2] * z, RT[3] * x + RT[4] * y + RT[5] * z, RT[6] * x + RT[7] * y + RT[8] * z);
  const material = (h) => {
    const x = h.lx, y = h.ly, z = h.lz, nx = h.nx, ny = h.ny, nz = h.nz, vx = h.vx, vy = h.vy, vz = h.vz;
    h.lx = RT[0] * x + RT[1] * y + RT[2] * z; h.ly = RT[3] * x + RT[4] * y + RT[5] * z; h.lz = RT[6] * x + RT[7] * y + RT[8] * z;
    h.nx = RT[0] * nx + RT[1] * ny + RT[2] * nz; h.ny = RT[3] * nx + RT[4] * ny + RT[5] * nz; h.nz = RT[6] * nx + RT[7] * ny + RT[8] * nz;
    h.vx = RT[0] * vx + RT[1] * vy + RT[2] * vz; h.vy = RT[3] * vx + RT[4] * vy + RT[5] * vz; h.vz = RT[6] * vx + RT[7] * vy + RT[8] * vz;
    mat0(h);
    h.nx = nx; h.ny = ny; h.nz = nz; h.vx = vx; h.vy = vy; h.vz = vz;
  };
  const c = obj.bound;
  const bc = [R[0] * c[0] + R[1] * c[1] + R[2] * c[2], R[3] * c[0] + R[4] * c[1] + R[5] * c[2], R[6] * c[0] + R[7] * c[1] + R[8] * c[2], c[3]];
  return sdfObject({ map, bound: bc, origin: obj.o, scale: obj.s, material, castShadow: obj.castShadow, ao: obj.ao, outline: obj.outline, id: obj.id + "-turned", minPx: obj.minPx });
}

/** A rotation taking +y to the unit vector n (shortest turn), then turning `twist` rad about n. */
export function upTo(n, twist = 0) {
  const l = sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1;
  const u = [n[0] / l, n[1] / l, n[2] / l];
  // axis = y x u, angle = acos(y . u)
  let ax = [u[2], 0, -u[0]];
  const s = sqrt(ax[0] * ax[0] + ax[2] * ax[2]), c = u[1];
  let R;
  if (s < 1e-9) R = c > 0 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : [1, 0, 0, 0, -1, 0, 0, 0, -1];
  else {
    ax = [ax[0] / s, 0, ax[2] / s];
    const k = 1 - c, [x, y, z] = ax;
    R = [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
  }
  if (twist) {
    const ct = Math.cos(twist), st = Math.sin(twist), k = 1 - ct, [x, y, z] = u;
    const T = [ct + x * x * k, x * y * k - z * st, x * z * k + y * st, y * x * k + z * st, ct + y * y * k, y * z * k - x * st, z * x * k - y * st, z * y * k + x * st, ct + z * z * k];
    R = mul(T, R);
  }
  return R;
}
function mul(a, b) {
  const o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return o;
}
void abs;

export const meta = [
  { id: "sdf-turn.turnObject", tags: ["sdf", "transform", "rotate"], params: { R: "3x3" }, note: "turn any sdfObject about its origin (map, bound and painted material together)" },
  { id: "sdf-turn.upTo", tags: ["sdf", "transform"], params: { n: "unit vector", twist: "rad" }, note: "rotation taking +y to a direction, e.g. to stand a figure on a globe" },
];
