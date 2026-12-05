// Tilt any SDF object (a rig from kit/sdf-crew.js, sdf-chibi.js, ...) as a whole about a pivot, so a person can lean back, fall,
// lie down or spin: world = Ry(ry) * Rz(rz) * Rx(rx) applied about `pivot` (object-local, default the hips of a crew rig, y = 0.9).
// The object's origin and scale stay; rotations preserve distances, so the march stays exact. Pure: no clocks, no randomness.
//   tiltBody(obj, { pivot: [0, 0.9, 0], rx, ry, rz, radius: 1.5 }) -> sdfObject
// Sign: rx > 0 tips the head toward -z (a face looking along +z leans BACK); rx < 0 leans forward. Cheap: a 3x3 per sample.
import { sdfObject } from "./sdf.js";
import { rotX, rotY, rotZ, mul3, tr3, ap3 } from "./sdf-assets.js";

export function tiltBody(obj, { pivot = [0, 0.9, 0], rx = 0, ry = 0, rz = 0, radius = 1.5 } = {}) {
  const R = mul3(rotY(ry), mul3(rotZ(rz), rotX(-rx)));
  const Ri = tr3(R);
  const tmp = [0, 0, 0];
  const inner = obj.map, innerMat = obj.material;
  const map = (x, y, z) => { ap3(Ri, x - pivot[0], y - pivot[1], z - pivot[2], tmp); return inner(tmp[0] + pivot[0], tmp[1] + pivot[1], tmp[2] + pivot[2]); };
  const material = (h) => {
    const lx = h.lx, ly = h.ly, lz = h.lz;
    ap3(Ri, lx - pivot[0], ly - pivot[1], lz - pivot[2], tmp);
    h.lx = tmp[0] + pivot[0]; h.ly = tmp[1] + pivot[1]; h.lz = tmp[2] + pivot[2];
    innerMat(h);
    h.lx = lx; h.ly = ly; h.lz = lz;
  };
  return sdfObject({ map, bound: [pivot[0], pivot[1], pivot[2], radius], origin: obj.o, scale: obj.s, material, castShadow: obj.castShadow, ao: obj.ao, outline: obj.outline, id: obj.id, minPx: obj.minPx });
}

export const meta = [
  { name: "sdfBodytilt.tiltBody", tags: ["3d", "sdf", "pose", "rotate", "fall", "lean", "person", "wrapper"], params: { pivot: "[x,y,z] object-local", rx: "rad, + leans back", ry: "rad", rz: "rad", radius: "bound radius" },
    note: "wraps any sdfObject in a whole-body rotation about a pivot (a person falling backwards, lying down, spinning); distances preserved" },
];
