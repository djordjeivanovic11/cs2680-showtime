// A small, bright, tilted Earth for render3d diagrams (kit/sdf.js): the same hand-drawn continents as kit/sdf-earth.js, drawn on a ball
// that can sit anywhere, spin about ANY axis (so the 23.4 degree tilt is real), and is lit toward its own Sun direction (so four
// Earths round one Sun each have the right day side and terminator). Optional seasonal snow (a latitude line per hemisphere), city
// lights on the night side, a dithered cloud layer, a warm band on the terminator and an atmosphere rim. Plus a thin axis line with
// a bright north tip, and a drawn circle of latitude (day arc lit gold, night arc blue) for day-length shots.
//
// Frames: Earth-fixed has +y through the North Pole (the ball's `axis`), longitude 0 towards `lon0` (default: the axis's perpendicular
// that is closest to world +z), east counter-clockwise seen from the north; `spin` (rad) turns the ball eastward.
//
//   const e = earthBall({ pos, r, axis, spin, sunDir, t, snowN: 48, snowS: 90 });
//   render3d(fb, { camera, light, sky, spheres: [sun, e], objects: [axisLine({ pos, r, axis })] });
//   latRing(fb, camera, { pos, r, axis, spin, sunDir, lat: 40.7, lonFrom: -74 });     // after render3d
//
// Pure functions of their arguments (t in seconds, seeded hashes): no clocks, no randomness.
import { sphereSet, sdfObject, sdCapsule, fbm3, hash3, clamp01, mixCol, smoothstep } from "./sdf.js";
import { isLand } from "./sdf-earth.js";
import { projectPoint } from "./sdf-planet.js";

const { sqrt, abs, floor, sin, cos, atan2, asin, PI, max, min, exp } = Math;
const DEG = PI / 180;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The Earth-fixed basis for an axis: { y (north), z (lon 0 at spin 0), x (east at lon 0) }, right-handed. */
export function globeFrame(axis = [0, 1, 0]) {
  const y = nrm(axis);
  const ref = abs(y[2]) < 0.95 ? [0, 0, 1] : [1, 0, 0];
  let z = cross(cross(y, ref), y); z = nrm(z);          // the part of `ref` perpendicular to the axis
  const x = cross(y, z);
  return { x, y, z };
}
/** World position of (lon, lat) deg on a ball (pos, r) with this axis and spin. */
export function globePoint(lon, lat, { pos = [0, 0, 0], r = 1, axis = [0, 1, 0], spin = 0, alt = 0 } = {}) {
  const F = globeFrame(axis), la = lat * DEG, lo = lon * DEG + spin, rr = r + alt;
  const cx = cos(la) * sin(lo), cy = sin(la), cz = cos(la) * cos(lo);
  return [pos[0] + rr * (F.x[0] * cx + F.y[0] * cy + F.z[0] * cz), pos[1] + rr * (F.x[1] * cx + F.y[1] * cy + F.z[1] * cz), pos[2] + rr * (F.x[2] * cx + F.y[2] * cy + F.z[2] * cz)];
}

const OCEAN = [0.09, 0.36, 0.78], OCEAN2 = [0.05, 0.25, 0.64], SHALLOW = [0.2, 0.58, 0.86];

/**
 * pos, r; axis (unit-ish, north); spin (rad); sunDir (unit, from the ball towards the Sun); t (s, clouds drift); seed
 * snowN / snowS: latitude (deg, absolute) poleward of which land (and sea at the poles) is white; 90 = none. Antarctica and Greenland
 * are always white. clouds 0-1, lights 0-1, rim 0-1 (atmosphere), nightLift 0-1 (the night side's blue so it is never black).
 */
export function earthBall({ pos, r, axis = [0, 1, 0], spin = 0, sunDir = [-1, 0, 0], t = 0, seed = 11, snowN = 90, snowS = 90, clouds = 0.9, lights = 1, rim = 1, nightLift = 0.34, warm = 1, id = 0 } = {}) {
  const F = globeFrame(axis), sd = nrm(sunDir);
  const material = (h) => {
    const nx = h.nx, ny = h.ny, nz = h.nz;
    const qx = dot([nx, ny, nz], F.x), qy = dot([nx, ny, nz], F.y), qz = dot([nx, ny, nz], F.z);
    const lat = asin(max(-1, min(1, qy))) / DEG, lon = atan2(qx, qz) / DEG - spin / DEG;
    const lonW = ((lon + 540) % 360) - 180;
    const sunCos = nx * sd[0] + ny * sd[1] + nz * sd[2];
    // fixed (spin-independent) unit vector of the surface point, for noise
    const cs = cos(spin), sn = sin(spin);
    const ux = qx * cs + qz * sn, uz = -qx * sn + qz * cs;
    const wob = 0.5 * (fbm3(ux * 14, qy * 14, uz * 14, seed, 3) - 0.5);
    const land = isLand(lonW + wob, lat + wob * 0.8);
    const n1 = fbm3(ux * 6, qy * 6, uz * 6, seed + 3, 4);
    const alat = abs(lat);
    let col;
    if (land) {
      const jl = lonW + 9 * (n1 - 0.5) + 5 * (wob), jt = lat + 7 * (fbm3(ux * 5 + 3, qy * 5, uz * 5, seed + 21, 3) - 0.5);
      const box = (a, b, c, d, soft = 9) => smoothstep(a - soft, a + soft * 0.4, jl) * (1 - smoothstep(b - soft * 0.4, b + soft, jl)) * smoothstep(c - soft, c + soft * 0.4, jt) * (1 - smoothstep(d - soft * 0.4, d + soft, jt));
      // the big deserts by region (Sahara, Arabia, Gobi, the Australian interior, Kalahari/Namib, the US south-west, Atacama)
      const desert = max(box(-16, 36, 15, 31), box(37, 58, 16, 31), box(88, 112, 38, 46), box(120, 141, -31, -21), 0.7 * box(14, 25, -27, -19, 6), 0.8 * box(-116, -105, 29, 36, 6), 0.8 * box(-71, -68, -27, -18, 5), 0.8 * box(60, 72, 24, 31, 6));
      const dry = clamp01(desert * (0.55 + 0.6 * smoothstep(0.3, 0.6, n1)) + smoothstep(12, 18, alat) * (1 - smoothstep(28, 36, alat)) * smoothstep(0.62, 0.78, n1) * 0.7);
      col = mixCol([0.3, 0.62, 0.24], [0.2, 0.5, 0.2], smoothstep(0.4, 0.7, n1));
      if (alat > 52) col = mixCol(col, [0.33, 0.5, 0.3], 0.6);
      col = mixCol(col, [0.93, 0.76, 0.44], dry);
      const snowLat = lat > 0 ? snowN : snowS;
      const sn1 = 1 - smoothstep(snowLat - 3, snowLat + 3, alat);
      let snow = 1 - sn1;
      if (alat > 66 || (lonW < -15 && lonW > -75 && lat > 60) || lat < -62) snow = 1;
      col = mixCol(col, [0.96, 0.98, 1.0], snow);
    } else {
      const shallow = isLand(lonW + 0.7, lat) || isLand(lonW - 0.7, lat) || isLand(lonW, lat + 0.7) || isLand(lonW, lat - 0.7);
      col = mixCol(OCEAN, OCEAN2, n1);
      if (shallow) col = mixCol(col, SHALLOW, 0.4);
      const iceLat = lat > 0 ? max(72, snowN + 22) : max(66, snowS + 22);
      if (alat > iceLat) col = mixCol(col, [0.9, 0.95, 1.0], 0.85 * smoothstep(iceLat, iceLat + 4, alat));
    }
    // clouds: dithered swirls that drift
    let cl = 0;
    if (clouds > 0) {
      const sw = fbm3(ux * 2.2 + t * 0.006, qy * 3.5, uz * 2.2, seed + 7, 3);
      const cn = fbm3(ux * 5 + sw * 2.2, qy * 8 + sw * 1.5, uz * 5 - t * 0.004, seed + 9, 4);
      cl = clamp01((cn + 0.08 * cos(lat * DEG * 6) - 0.52) / 0.16);
      cl = clouds * min(1, floor(cl * 3 + B4[((h.Y | 0) & 3) * 4 + ((h.X | 0) & 3)] / 16) / 3);
      col = mixCol(col, [0.97, 0.98, 1.0], cl);
    }
    // light
    const day = smoothstep(-0.08, 0.26, sunCos);
    const warmK = warm * exp(-(((sunCos - 0.12) / 0.1) ** 2)) * 0.28;
    let R = col[0] * (0.1 + 1.0 * day), G = col[1] * (0.1 + 0.98 * day), Bl = col[2] * (0.14 + 0.92 * day);
    R += warmK * (0.14 + 0.4 * cl); G += warmK * (0.07 + 0.2 * cl); Bl += warmK * (0.01 + 0.06 * cl);
    const night = 1 - smoothstep(-0.1, 0.0, sunCos);
    if (night > 0) {
      R += night * nightLift * (col[0] * 0.22 + 0.02); G += night * nightLift * (col[1] * 0.3 + 0.05); Bl += night * nightLift * (col[2] * 0.45 + 0.12);
      if (land && lights > 0 && cl < 0.6) {
        const hh = hash3(floor(lonW * 3), floor(lat * 3), 7, seed);
        const dens = fbm3(ux * 9, qy * 9, uz * 9, seed + 5, 3);
        if (hh > 0.93 && dens > 0.5 && alat < 62) { const k = lights * night; R += 1.0 * k; G += 0.66 * k; Bl += 0.26 * k; }
      }
    }
    // the ocean's sun glint
    if (!land && day > 0) {
      const hx = sd[0] + h.vx, hy = sd[1] + h.vy, hz = sd[2] + h.vz, hl = sqrt(hx * hx + hy * hy + hz * hz) || 1;
      const g = max(0, (nx * hx + ny * hy + nz * hz) / hl) ** 220 * (1 - cl) * day * 0.5;
      R += g; G += g * 0.95; Bl += g * 0.8;
    }
    // the atmosphere on the rim, on the day side
    const graze = 1 - clamp01(nx * h.vx + ny * h.vy + nz * h.vz);
    const at = graze ** 3 * rim * (0.2 + 0.8 * smoothstep(-0.3, 0.4, sunCos));
    R += at * 0.28; G += at * 0.55; Bl += at * 0.9;
    h.r = R; h.g = G; h.b = Bl; h.unlit = 1;
  };
  return sphereSet({ n: 1, x: [pos[0]], y: [pos[1]], z: [pos[2]], r: [r], material, outline: true, shadowOnGround: false });
}

/** A thin axis line through the ball, a little longer than the ball; the north half is bright cream with a gold tip. */
export function axisLine({ pos = [0, 0, 0], r = 1, axis = [0, 1, 0], len = 1.55, thick = 0.024, id = "axis" } = {}) {
  const a = nrm(axis), L = r * len;
  const map = (x, y, z) => sdCapsule(x, y, z, -a[0] * L, -a[1] * L, -a[2] * L, a[0] * L, a[1] * L, a[2] * L, r * thick);
  const material = (h) => {
    const k = (h.lx * a[0] + h.ly * a[1] + h.lz * a[2]) / L;        // -1 south end .. +1 north end
    const north = k > 0;
    const tip = smoothstep(0.9, 0.98, k);
    h.r = north ? 1 : 0.8; h.g = north ? 0.97 : 0.88; h.b = north ? 0.86 : 0.95; h.unlit = 1;
    h.er = tip * 0.8; h.eg = tip * 0.55; h.eb = tip * 0.1;
    h.outlineMul = 0.5;
  };
  return sdfObject({ map, bound: [0, 0, 0, L + r * 0.1], origin: pos, scale: 1, material, castShadow: false, ao: false, outline: true, id });
}

/**
 * A circle of latitude drawn on the finished frame (after render3d): sampled round the ball at a slight altitude, the part facing
 * the Sun gold, the night part blue, the part behind the ball (seen from the camera) skipped; `lonFrom`/`lonTo` draw only an arc.
 * Returns the fraction of the circle that is in daylight (0-1) for the day-length shot.
 */
export function latRing(fb, camera, { pos, r, axis = [0, 1, 0], spin = 0, sunDir, lat, thick = 1, alt = 0.012, day = [1, 0.82, 0.3], night = [0.35, 0.55, 1.0], strength = 1, from = 0, to = 1 } = {}) {
  const N = 360, sd = nrm(sunDir);
  const eye = [camera.pos[0], camera.pos[1], camera.pos[2]];
  let lit = 0;
  for (let i = 0; i < N; i++) {
    const lon = (i / N) * 360 - 180;
    const p = globePoint(lon, lat, { pos, r, axis, spin, alt: alt * r });
    const nrmP = nrm([p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]]);
    const isDay = dot(nrmP, sd) > 0;
    if (isDay) lit++;
  }
  const frac = lit / N;
  const a0 = floor(N * from), a1 = floor(N * to);
  for (let i = a0; i < a1; i++) {
    const lon = (i / N) * 360 - 180;
    const p = globePoint(lon, lat, { pos, r, axis, spin, alt: alt * r });
    const nP = nrm([p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]]);
    const toEye = nrm([eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]]);
    if (dot(nP, toEye) < 0.02) continue;                 // behind the limb
    const P = projectPoint(camera, fb.w, fb.h, p);
    if (!P) continue;
    const isDay = dot(nP, sd) > 0;
    const c = isDay ? day : night;
    for (let oy = 0; oy < thick; oy++) for (let ox = 0; ox < thick; ox++) {
      const X = floor(P.x) + ox, Y = floor(P.y) + oy;
      if (X < 0 || Y < 0 || X >= fb.w || Y >= fb.h) continue;
      fb.data[Y * fb.w + X] = (0xff000000 | (Math.round(255 * min(1, c[2] * strength)) << 16) | (Math.round(255 * min(1, c[1] * strength)) << 8) | Math.round(255 * min(1, c[0] * strength))) >>> 0;
    }
  }
  return frac;
}

export const meta = [
  { id: "sdf-globe.earthBall", tags: ["space", "earth", "planet", "globe", "tilt", "sdf"], params: { axis: "[x,y,z] tilt", spin: "rad", sunDir: "unit", snowN: "deg", snowS: "deg" }, note: "a bright lit Earth ball with the atlas continents, any tilt, its own day/night side, seasonal snow, city lights, clouds and an atmosphere rim" },
  { id: "sdf-globe.axisLine", tags: ["space", "earth", "axis", "sdf"], params: { axis: "[x,y,z]", len: "xr" }, note: "a thin axis line through a globe with a bright north tip" },
  { id: "sdf-globe.latRing", tags: ["space", "earth", "latitude", "overlay"], params: { lat: "deg", from: "0-1", to: "0-1" }, note: "a circle of latitude drawn on the finished frame, day arc gold, night arc blue; returns the lit fraction" },
];
