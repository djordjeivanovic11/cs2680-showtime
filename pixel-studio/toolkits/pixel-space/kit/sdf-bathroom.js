// A sunny tiled bathroom for render3d (kit/sdf.js) scenes: tiled walls with a window of warm daylight, a tiled floor, a clawfoot
// bathtub with brass feet, clear bath water that tints and ripples whatever is under it (any material can be wrapped), a retro
// kitchen scale with a live needle, a brass two-pan balance, a glass litre jug of water and a litre jar of anything swirled.
// Made for films/why-arcade/saturn-float (planets at bath-toy size); every piece is parametric and usable in any bathroom,
// kitchen or lab scene.
//
// World: y up, floor at y = 0, scene units about a metre. Pure functions of their arguments (t in seconds); no clocks, no randomness
// except integer hashes.
//
//   const tub = clawfootTub({ pos: [0, 0, 0] });
//   const W = bathWater({ tub, level: 0.95, t, ripples: [{ x: 0.3, z: 0, t0: 12.9, amp: 1 }] });
//   const objs = [bathroomShell({}), tub.object, ...].map((o) => underwater(o, W));
//   render3d(g.fb, { camera, light: bathLight(), sky: () => [0.95, 0.9, 0.8], ground: tileFloor({}), objects: objs });
import { sdfObject, groundPlane, setPart, smin, smax, sdRoundBox, sdCylinder, sdCapsule, sdSphere, sdTorus, sdRoundCone, fbm3, noise3, hash3, clamp01, mix, mixCol, smoothstep } from "./sdf.js";

const { sqrt, abs, max, min, sin, cos, floor, exp, atan2, PI } = Math;

export const BATH_PALETTE = {
  tile: [0.62, 0.86, 0.76], tileDeep: [0.36, 0.7, 0.62], grout: [0.95, 0.93, 0.86], paint: [0.99, 0.86, 0.66],
  floorA: [0.97, 0.93, 0.84], floorB: [0.8, 0.58, 0.4],
  enamel: [0.99, 0.98, 0.95], tubPaint: [0.2, 0.5, 0.47], brass: [0.93, 0.7, 0.3],
  water: [0.36, 0.78, 0.82], waterDeep: [0.12, 0.5, 0.6], sky: [1.0, 0.96, 0.84],
};

/** The house light for the bathroom: warm window sun from the left and above, cool-mint bounce from the tiles. */
export function bathLight(o = {}) {
  return { dir: [-0.62, 0.62, 0.42], color: [1.28, 1.14, 0.94], ambSky: [0.6, 0.66, 0.62], ambGround: [0.5, 0.44, 0.36], rimDir: [0.7, 0.4, -0.6], rimColor: [1.0, 0.92, 0.75], spec: [1, 0.98, 0.9], shadowK: 8, shadowStrength: 0.8, bands: 4, dither: 0.35, ...o };
}

// ---------- the room ----------

/**
 * The room's walls: a back wall at z = back and a left wall at x = left (window in it), tiled to `tileTop`, a deeper border band,
 * painted above. Parts: 1 wall, 2 window glass (emissive daylight), 3 window frame.
 */
export function bathroomShell({ back = -2.4, left = -3.4, right = 6, height = 4.2, tile = 0.24, tileTop = 1.62, window = { z: [-1.6, -0.2], y: [1.9, 3.3] }, pal = BATH_PALETTE, id = "bathroom" } = {}) {
  const T = 0.1;
  const map = (x, y, z) => {
    const dBack = sdRoundBox(x - (left + right) / 2, y - height / 2, z - (back - T), (right - left) / 2 + T, height / 2, T, 0.005);
    const dLeft = sdRoundBox(x - (left - T), y - height / 2, z - (back + 4), T, height / 2, 4 + T, 0.005);
    let d = min(dBack, dLeft), part = 1;
    if (window) {
      const wz = (window.z[0] + window.z[1]) / 2, wy = (window.y[0] + window.y[1]) / 2, hz = (window.z[1] - window.z[0]) / 2, hy = (window.y[1] - window.y[0]) / 2;
      // a recess in the left wall, with a frame and mullions
      const rec = sdRoundBox(x - left, y - wy, z - wz, 0.06, hy, hz, 0.01);
      {
        d = max(d, -rec);
        const glass = sdRoundBox(x - (left - 0.04), y - wy, z - wz, 0.01, hy, hz, 0.0);
        const frame = min(
          sdRoundBox(x - (left - 0.02), y - wy, z - wz, 0.03, hy, 0.025, 0.005),
          sdRoundBox(x - (left - 0.02), y - wy, z - wz, 0.03, 0.025, hz, 0.005));
        if (glass < d) { d = glass; part = 2; }
        if (frame < d) { d = frame; part = 3; }
      }
    }
    setPart(part);
    return d;
  };
  const material = (h) => {
    if (h.part === 2) { h.r = 1.0; h.g = 0.97; h.b = 0.86; h.unlit = 1; h.er = 0.25; h.eg = 0.22; h.eb = 0.15; h.outlineMul = 0; return; }
    if (h.part === 3) { h.r = pal.paint[0]; h.g = pal.paint[1]; h.b = pal.paint[2]; h.spec = 0.2; return; }
    const onLeft = abs(h.x - left) < 0.05;
    const u = onLeft ? h.z : h.x, v = h.y;
    if (v > tileTop + 0.12) {
      const c = mixCol(pal.paint, [1, 0.97, 0.9], 0.15 * noise3(u * 3, v * 3, 0.2, 3));
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.02;
      return;
    }
    const iu = floor(u / tile), iv = floor(v / tile);
    const fu = u / tile - iu, fv = v / tile - iv;
    const g = 0.055;
    const grout = fu < g || fv < g;
    if (grout) { h.r = pal.grout[0]; h.g = pal.grout[1]; h.b = pal.grout[2]; h.spec = 0; return; }
    const band = v > tileTop - tile * 0.1;
    const base = band ? pal.tileDeep : pal.tile;
    const k = hash3(iu, iv, onLeft ? 7 : 3, 11);
    const c = mixCol(base, [1, 1, 0.95], 0.08 * k);
    // a soft glaze highlight on each tile's upper left
    const gl = smoothstep(0.55, 0.95, (1 - fu) * 0.5 + fv * 0.5) * 0.1;
    h.r = c[0] + gl; h.g = c[1] + gl; h.b = c[2] + gl; h.spec = 0.6; h.shin = 40;
  };
  return sdfObject({ map, bound: [(left + right) / 2, height / 2, back + 2, 14], material, id, castShadow: false, ao: true });
}

/** A floor of small tiles in two colours (a diagonal check), as a render3d ground plane. */
export function tileFloor({ size = 0.2, pal = BATH_PALETTE, y = 0 } = {}) {
  return groundPlane({ y, maxDist: 60, material: (h) => {
    const a = (h.x + h.z) / size, b = (h.x - h.z) / size;
    const ia = floor(a), ib = floor(b);
    const fa = a - ia, fb = b - ib;
    if (fa < 0.06 || fb < 0.06) { h.r = 0.9; h.g = 0.88; h.b = 0.8; return; }
    const c = (ia + ib) & 1 ? pal.floorB : pal.floorA;
    const k = hash3(ia, ib, 1, 4) * 0.06;
    h.r = c[0] - k; h.g = c[1] - k; h.b = c[2] - k; h.spec = 0.3; h.shin = 30;
  } });
}

// ---------- the tub ----------

/**
 * A clawfoot tub, long along x, centred on pos (feet on the floor). Returns { object, inside(x, y, z), level range, rim, ... }.
 *   a: half the straight length, w0/w1: half width at the bottom and at the rim, y0: bottom of the bowl, y1: the rim, wall.
 * Parts: 1 enamel shell (inside white, outside painted), 2 rolled rim, 3 brass feet.
 */
export function clawfootTub({ pos = [0, 0, 0], a = 1.25, w0 = 0.6, w1 = 0.74, y0 = 0.32, y1 = 1.15, wall = 0.06, pal = BATH_PALETTE, id = "tub" } = {}) {
  const wAt = (y) => w0 + (w1 - w0) * clamp01((y - y0) / (y1 - y0));
  const ds = (x, z, w) => sqrt(max(abs(x) - a, 0) ** 2 + z * z) - w;
  const outer = (x, y, z) => max(smax(ds(x, z, wAt(y)), y0 - y, 0.18), y - y1);
  const innerD = (x, y, z) => smax(ds(x, z, wAt(y) - wall), y0 + 0.16 - y, 0.12);   // the bowl's floor sits well above the outer bottom
  const feetPos = [[-(a + 0.12), -(w0 - 0.18)], [-(a + 0.12), w0 - 0.18], [a + 0.12, -(w0 - 0.18)], [a + 0.12, w0 - 0.18]];
  const map = (x, y, z) => {
    let d = max(outer(x, y, z), -innerD(x, y, z)), part = 1;
    // a solid floor slab under the bowl (keeps grazing rays from slipping through the rounded shell)
    d = min(d, max(ds(x, z, wAt(y0 + 0.1) - wall * 0.6), abs(y - (y0 + 0.1)) - 0.06));
    const rim = sqrt(ds(x, z, w1 - wall * 0.5) ** 2 + (y - y1) ** 2) - 0.05;
    if (rim < d) { d = rim; part = 2; }
    if (y < y0 + 0.25) {
      for (const [fx, fz] of feetPos) {
        const sx = Math.sign(fx), sz = Math.sign(fz);
        const f = min(sdRoundCone(x, y, z, fx - sx * 0.08, y0 + 0.12, fz - sz * 0.04, fx + sx * 0.02, 0.07, fz + sz * 0.05, 0.075, 0.05),
          sdSphere(x - (fx + sx * 0.04), y - 0.05, z - (fz + sz * 0.06), 0.07));
        if (f < d) { d = f; part = 3; }
      }
    }
    setPart(part);
    return d;
  };
  const material = (h) => {
    const x = h.lx, y = h.ly, z = h.lz;
    if (h.part === 3) { h.r = pal.brass[0]; h.g = pal.brass[1]; h.b = pal.brass[2]; h.spec = 1.0; h.shin = 50; return; }
    if (h.part === 2) { h.r = pal.enamel[0]; h.g = pal.enamel[1]; h.b = pal.enamel[2]; h.spec = 0.9; h.shin = 60; return; }
    const inner = innerD(x, y, z) < wall * 0.5;
    const c = inner ? pal.enamel : pal.tubPaint;
    h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = inner ? 0.7 : 0.5; h.shin = 50;
  };
  const object = sdfObject({ map, bound: [0, 0.6, 0, a + w1 + 0.4], origin: pos, material, id });
  return {
    object, pos, a, w0, w1, y0, y1, wall, wAt,
    /** Inside the bowl's water footprint at height y (world point)? */
    inFootprint: (x, y, z) => ds(x - pos[0], z - pos[2], wAt(y - pos[1]) - wall) < 0,
    /** The rim's top height and a point on the near (+z) rim at x. */
    rimY: pos[1] + y1 + 0.05, rimZ: (side = 1) => pos[2] + side * (w1 - wall * 0.5), floorY: pos[1] + y0 + 0.16,
  };
}

// ---------- bath water ----------

/**
 * Clear water in a tub (or any vessel): { level (world y), inside(x, y, z) -> bool, t, ripples: [{ x, z, t0, amp, speed }], calm,
 * color, deep, absorb, cut: { z } (cutaway: no water in front of z, for a diorama view) }.
 */
export function bathWater({ tub, level, t = 0, ripples = [], calm = 1, pal = BATH_PALETTE, absorb = 0.9, cut = null, clarity = 0.2 } = {}) {
  const inside = (x, y, z) => y < level && tub.inFootprint(x, Math.min(y, level), z) && (!cut || z < cut.z);
  return { level, inside, t, ripples, calm, color: pal.water, deep: pal.waterDeep, absorb, cut, tub, clarity };
}

/** Height-field brightness of the water surface at (x, z): a crest highlight 0-1 from the ripples and a gentle chop. */
export function waterSparkle(W, x, z) {
  let s = 0;
  for (const R of W.ripples) {
    const age = W.t - R.t0;
    if (age < 0) continue;
    const sp = R.speed ?? 0.9;
    const r = sqrt((x - R.x) ** 2 + (z - R.z) ** 2);
    const front = sp * age;
    if (r > front + 0.05) continue;
    const decay = exp(-age * 0.55) * (R.amp ?? 1);
    const ph = (r - front) * 22;
    s = max(s, decay * smoothstep(0.55, 0.95, sin(ph)) * smoothstep(-2.5, -0.1, r - front) * smoothstep(0, 0.12, r));
  }
  const chop = noise3(x * 6 + W.t * 0.4, z * 6, W.t * 0.3, 9) * 0.6 + noise3(x * 14 - W.t * 0.6, z * 14, 1.3, 4) * 0.4;
  s = max(s, W.calm * smoothstep(0.74, 0.8, chop));
  return s;
}

/**
 * Wrap an sdfObject (or ground plane or sphere set) so whatever the camera sees through the water W is tinted, caustic-lit and
 * capped by the surface's sparkle and a foam line at the waterline. The camera ray is sampled between the eye and the hit point.
 */
export function underwater(obj, W, { foam = true } = {}) {
  if (!W) return obj;
  const base = obj.material;
  const material = (h) => {
    base(h);
    if (h.unlit) return;
    const px = h.x, py = h.y, pz = h.z;
    const cx = px + h.vx * h.t, cy = py + h.vy * h.t, cz = pz + h.vz * h.t;
    // quick reject: both ends above the water and the hit far from the tub
    if (py > W.level + 0.02 && cy > W.level) return;
    const N = 28;
    let len = 0, first = -1;
    const seg = h.t / N;
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N;
      const x = px + h.vx * h.t * u, y = py + h.vy * h.t * u, z = pz + h.vz * h.t * u;
      if (W.inside(x, y, z)) { len += seg; first = i; }
    }
    // foam where the surface meets this surface
    if (foam && abs(py - W.level) < max(0.012, h.px * 1.2) && W.tub.inFootprint(px, W.level, pz) && (!W.cut || pz < W.cut.z)) {
      h.r = mix(h.r, 1, 0.85); h.g = mix(h.g, 1, 0.85); h.b = mix(h.b, 1, 0.85); h.er += 0.08; h.eg += 0.08; h.eb += 0.08;
      return;
    }
    if (len <= 0) return;
    const k = 1 - exp(-W.absorb * len);
    const wc = mixCol(W.color, W.deep, clamp01(len * 0.5));
    const c0 = W.clarity ?? 0.35;
    h.r = mix(h.r, wc[0], c0 + 0.55 * k); h.g = mix(h.g, wc[1], c0 + 0.55 * k); h.b = mix(h.b, wc[2], c0 * 0.9 + 0.5 * k);
    h.spec *= 0.3;
    // caustics on what is under the water
    if (py < W.level - 0.01) {
      const cc = abs(noise3(px * 7 + W.t * 0.35, pz * 7, W.t * 0.25, 21) - 0.5) + abs(noise3(px * 11 - W.t * 0.3, pz * 11, 3.7, 8) - 0.5) * 0.7;
      const ca = smoothstep(0.1, 0.0, cc) * 0.22 * (1 - k * 0.6);
      h.er += ca * 0.9; h.eg += ca; h.eb += ca * 0.85;
    }
    // the surface where the ray entered: the sparkle and a sky glint at grazing angles
    if (cy > W.level && h.vy > 0.02) {
      const s = (W.level - py) / h.vy;
      const qx = px + h.vx * s, qz = pz + h.vz * s;
      const sp = waterSparkle(W, qx, qz);
      if (sp > 0.02) { h.r = mix(h.r, 1, 0.75 * sp); h.g = mix(h.g, 1, 0.78 * sp); h.b = mix(h.b, 1, 0.8 * sp); h.er += 0.12 * sp; h.eg += 0.12 * sp; h.eb += 0.12 * sp; }
      const fres = smoothstep(0.5, 0.08, h.vy) * 0.45;
      h.r = mix(h.r, 0.95, fres); h.g = mix(h.g, 0.97, fres); h.b = mix(h.b, 0.92, fres);
    }
    void first;
  };
  return { ...obj, material };
}

// ---------- the scale, the balance, the jug and the jar ----------

/**
 * A retro kitchen scale: a rounded body, a round dial on the front with ticks and a needle, a platform on top. `value` / `max`
 * turns the needle (0 at the top-left of the dial, max at 270 degrees round). Parts: 1 body, 2 dial, 3 needle, 4 platform.
 * Returns { object, top } (top = the platform's centre, world).
 */
export function kitchenScale({ pos = [0, 0, 0], yaw = 0, value = 0, max: vmax = 1200, size = 1, body = [0.42, 0.74, 0.7], id = "scale" } = {}) {
  const s = size;
  const cy = cos(yaw), sy = sin(yaw);
  const ang = (-135 + 270 * clamp01(value / vmax)) * PI / 180;
  const map = (x0, y, z0) => {
    const x = (x0 * cy - z0 * sy) / s, z = (x0 * sy + z0 * cy) / s; y /= s;
    let d = sdRoundBox(x, y - 0.17, z, 0.22, 0.17, 0.2, 0.05), part = 1;
    const dialD = sqrt(x * x + (y - 0.18) ** 2) - 0.15;   // a disc on the front face
    const front = max(dialD, abs(z - 0.205) - 0.01);
    if (front < d) { d = front; part = 2; }
    // the needle: a thin bar from the dial centre
    const nx = x, ny = y - 0.18;
    const along = nx * sin(ang) + ny * cos(ang), across = nx * cos(ang) - ny * sin(ang);
    const needle = max(max(abs(across) - 0.007, abs(along - 0.055) - 0.065), abs(z - 0.222) - 0.006);
    if (needle < d) { d = needle; part = 3; }
    const plat = max(sqrt(x * x + z * z) - 0.21, abs(y - 0.37) - 0.015);
    const stem = max(sqrt(x * x + z * z) - 0.04, abs(y - 0.35) - 0.03);
    if (min(plat, stem) < d) { d = min(plat, stem); part = 4; }
    setPart(part);
    return d * s;
  };
  const material = (h) => {
    const x = (h.lx * cy - h.lz * sy) / s, y = h.ly / s;
    if (h.part === 3) { h.r = 0.15; h.g = 0.1; h.b = 0.08; h.spec = 0.2; return; }
    if (h.part === 4) { h.r = 0.92; h.g = 0.9; h.b = 0.86; h.spec = 1.0; h.shin = 60; return; }
    if (h.part === 2) {
      const rx = x, ry = y - 0.18;
      const rr = sqrt(rx * rx + ry * ry);
      const a = atan2(rx, ry) * 180 / PI;           // 0 at the top, clockwise positive
      let c = [0.99, 0.96, 0.88];
      if (rr > 0.115 && rr < 0.14 && a > -137 && a < 137) {
        const k = ((a + 135) / 270) * 24;
        if (abs(k - Math.round(k)) < (Math.round(k) % 4 === 0 ? 0.14 : 0.08)) c = [0.2, 0.15, 0.12];
      }
      if (rr > 0.143) c = [0.85, 0.83, 0.78];
      if (rr < 0.014) c = [0.2, 0.15, 0.12];
      h.r = c[0]; h.g = c[1]; h.b = c[2]; h.spec = 0.6; h.shin = 70;
      return;
    }
    h.r = body[0]; h.g = body[1]; h.b = body[2]; h.spec = 0.5; h.shin = 40;
  };
  const object = sdfObject({ map, bound: [0, 0.22 * s, 0, 0.42 * s], origin: pos, material, id });
  return { object, top: [pos[0], pos[1] + 0.385 * s, pos[2]] };
}

/**
 * A brass two-pan balance: a foot, a column, a beam tilted by `tilt` rad (positive: the right pan goes down), two pans on rods.
 * Returns { object, pans: [leftCentre, rightCentre] } (world points on each pan's surface).
 */
export function balance({ pos = [0, 0, 0], tilt = 0, span = 1.1, height = 1.25, drop = 0.42, panR = 0.36, top = false, brass = BATH_PALETTE.brass, id = "balance" } = {}) {
  // top: pans stand on short stems above the beam ends (a top-pan balance), so a load never has a rod through it
  const ct = cos(tilt), st = sin(tilt);
  const end = (side) => [side * span * ct, height - side * span * st];
  const L = end(-1), R = end(1);
  const panY = (e) => (top ? e[1] + drop - 0.09 : e[1] - drop);
  const map = (x, y, z) => {
    let d = sdCylinder(x, y - 0.03, z, 0.32, 0.03);
    d = min(d, sdCapsule(x, y, z, 0, 0, 0, 0, height, 0, 0.045));
    d = min(d, sdCapsule(x, y, z, L[0], L[1], 0, R[0], R[1], 0, 0.035));
    d = min(d, sdSphere(x, y - height, z, 0.07));
    for (const e of [L, R]) {
      const py = panY(e);
      d = min(d, top ? sdCapsule(x, y, z, e[0], e[1], 0, e[0], py, 0, 0.025) : sdCapsule(x, y, z, e[0], e[1], 0, e[0], py + 0.06, 0, 0.012));
      // a shallow dish: a flattened bowl
      const bowl = max(sdSphere(x - e[0], y - (py + panR * 1.6), z, panR * 1.7) * -1, max(abs(y - (py + 0.04)) - 0.05, sqrt((x - e[0]) ** 2 + z * z) - panR));
      d = min(d, bowl);
    }
    return d;
  };
  const material = (h) => { h.r = brass[0]; h.g = brass[1]; h.b = brass[2]; h.spec = 1.1; h.shin = 45; };
  const object = sdfObject({ map, bound: [0, height * 0.6, 0, span + panR + 0.6], origin: pos, material, id });
  return { object, pans: [[pos[0] + L[0], pos[1] + panY(L) + 0.09, pos[2]], [pos[0] + R[0], pos[1] + panY(R) + 0.09, pos[2]]] };
}

/**
 * A glass litre vessel: kind "jug" (a measuring jug with a handle and spout, filled with water) or "jar" (a jar with a brass lid,
 * filled with a swirl of `fill` colours). Parts: 1 glass, 2 contents, 3 lid or handle.
 */
export function litreVessel({ pos = [0, 0, 0], kind = "jug", r = 0.11, h = 0.26, fill = null, level = 0.85, t = 0, seed = 3, tiltZ = 0, id = "vessel" } = {}) {
  const water = [0.45, 0.8, 0.92];
  const F = fill || [[0.98, 0.88, 0.62], [0.9, 0.6, 0.28], [0.75, 0.48, 0.26]];
  const ct = cos(tiltZ), st = sin(tiltZ);
  const map = (x0, y0, z) => {
    const x = x0 * ct + y0 * st, y = -x0 * st + y0 * ct;
    const glass = max(sdCylinder(x, y - h / 2, z, r, h / 2), -sdCylinder(x, y - h / 2 - 0.012, z, r - 0.008, h / 2));
    const contents = sdCylinder(x, y - (h * level) / 2 - 0.006, z, r - 0.01, (h * level) / 2);
    let d = glass, part = 1;
    if (contents < d) { d = contents; part = 2; }
    if (kind === "jug") {
      const handle = sdTorus(x - r - 0.04, z, y - h * 0.55, 0.07, 0.014);
      const hd = max(handle, -(x - r));
      if (hd < d) { d = hd; part = 3; }
    } else {
      const lid = sdCylinder(x, y - h - 0.02, z, r + 0.006, 0.022);
      if (lid < d) { d = lid; part = 3; }
    }
    setPart(part);
    return d;
  };
  const contents = (hh) => {
    if (kind === "jug") return water;
    const sw = fbm3(hh.lx * 22 + sin(hh.ly * 30 + t * 0.6) * 0.6, hh.ly * 9, hh.lz * 22, seed, 3);
    return sw < 0.42 ? F[0] : sw < 0.55 ? F[1] : F[2];
  };
  const material = (hh) => {
    if (hh.part === 3) {
      if (kind === "jar") { hh.r = 0.93; hh.g = 0.7; hh.b = 0.3; hh.spec = 1; hh.shin = 50; } else { hh.r = 0.9; hh.g = 0.96; hh.b = 1.0; hh.spec = 1; hh.shin = 60; }
      return;
    }
    const ly = (-hh.lx * st + hh.ly * ct);
    if (hh.part === 1) {
      // glass: the contents show through below the fill line, a pale glass tint above; graduation ticks on a jug
      const below = ly < h * level + 0.006;
      const c = below ? mixCol(contents(hh), [0.95, 0.98, 1.0], 0.22) : [0.9, 0.95, 0.96];
      hh.r = c[0]; hh.g = c[1]; hh.b = c[2]; hh.spec = 1.4; hh.shin = 80; hh.rim = 1.6;
      if (!below) { hh.r *= 0.92; hh.g *= 0.95; hh.b *= 0.97; }
      if (kind === "jug" && hh.lz > 0 && abs(hh.lx) < r * 0.35) {
        const k = ly / h * 10;
        if (abs(k - Math.round(k)) < 0.07 && k > 1.5 && k < 9.5) { hh.r *= 0.55; hh.g *= 0.6; hh.b *= 0.65; }
      }
      return;
    }
    const c = contents(hh);
    hh.r = c[0]; hh.g = c[1]; hh.b = c[2];
    if (kind === "jug") { hh.spec = 0.8; hh.er = 0.04; hh.eg = 0.08; hh.eb = 0.1; } else { hh.spec = 0.3; hh.wrap = 0.4; }
  };
  return sdfObject({ map, bound: [0, h / 2 + 0.02, 0, h + r + 0.1], origin: pos, material, id });
}


/** A wooden bath caddy (a slatted tray) lying across a tub at x, from z0 to z1, its top at y. Returns { object, top(x, z) }. */
export function bathCaddy({ x = 0, y = 1.36, z0 = -1, z1 = 1, width = 0.36, wood = [0.78, 0.55, 0.34], id = "caddy" } = {}) {
  const cz = (z0 + z1) / 2, hz = (z1 - z0) / 2;
  const map = (px, py, pz) => {
    let d = sdRoundBox(px - x, py - (y - 0.025), pz - cz, width / 2, 0.025, hz, 0.012);
    // two rails along the long edges
    d = min(d, sdRoundBox(px - x - width / 2 + 0.02, py - (y + 0.02), pz - cz, 0.02, 0.03, hz, 0.01));
    d = min(d, sdRoundBox(px - x + width / 2 - 0.02, py - (y + 0.02), pz - cz, 0.02, 0.03, hz, 0.01));
    return d;
  };
  const material = (h) => {
    const slat = (h.lx - x + width / 2) / width * 5;
    const gap = abs(slat - Math.round(slat)) < 0.06 && h.ly > y - 0.01;
    const grain = noise3(h.lx * 40, h.ly * 5, h.lz * 4, 7) * 0.12;
    const k = gap ? 0.55 : 1;
    h.r = (wood[0] + grain) * k; h.g = (wood[1] + grain * 0.8) * k; h.b = (wood[2] + grain * 0.5) * k; h.spec = 0.25;
  };
  return { object: sdfObject({ map, bound: [x, y, cz, hz + 0.3], material, id }), topY: y + 0.0 };
}

export const meta = [
  { name: "sdfBathroom.bathroomShell", tags: ["3d", "sdf", "interior", "bathroom", "tiles", "window", "daylight"], params: { back: "z", left: "x", tile: "size", window: "{z:[a,b], y:[a,b]}" } },
  { name: "sdfBathroom.tileFloor", tags: ["3d", "sdf", "floor", "tiles"], params: { size: "tile size" } },
  { name: "sdfBathroom.clawfootTub", tags: ["3d", "sdf", "bathroom", "tub", "brass"], params: { pos: "[x,y,z]", a: "half length", w0: "bottom half width", w1: "rim half width" } },
  { name: "sdfBathroom.underwater", tags: ["3d", "sdf", "water", "caustics", "ripples", "wrapper"], params: { W: "bathWater({ tub, level, t, ripples })" } },
  { name: "sdfBathroom.kitchenScale", tags: ["3d", "sdf", "kitchen", "scale", "dial", "meter"], params: { value: "g", max: "g", yaw: "rad" } },
  { name: "sdfBathroom.balance", tags: ["3d", "sdf", "brass", "balance", "weigh"], params: { tilt: "rad", span: "half beam", panR: "pan radius", top: "pans on stems above the beam" } },
  { name: "sdfBathroom.bathCaddy", tags: ["3d", "sdf", "bathroom", "wood", "tray"], params: { x: "across the tub at x", y: "top", z0: "start", z1: "end" } },
  { name: "sdfBathroom.litreVessel", tags: ["3d", "sdf", "glass", "jug", "jar", "kitchen"], params: { kind: "jug|jar", fill: "colours", level: "0-1" } },
];
