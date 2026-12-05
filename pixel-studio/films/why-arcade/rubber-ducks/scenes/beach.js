// The Alaska beach (b4, and b10 years later): a cold bright day near Sitka, grey sand and pebbles, a wash running up the
// beach, snowy peaks and spruce on the horizon; a beachcomber in a red rain jacket spots a duck at the tide line, picks it
// up and grins. Years later the same beachcomber, grey now, finds a duck bleached almost white.
import { crew, crewPoint } from "../../../../toolkits/pixel-space/kit/sdf-crew.js";
import { sdfObject, sdEllipsoid, setPart, hash3, clamp01, noise3 } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { render3d } from "../../../../toolkits/pixel-space/kit/sdf.js";
import { seaPlane } from "../../../../toolkits/pixel-space/kit/sdf-sea.js";
import { bloom } from "../../../../toolkits/pixel-space/kit/lit.js";
import { bathToy, alaskaSky, COLD_LIGHT, OUTLINE, look, lerp, ease, seg, TAU } from "./common.js";

export const SHORE_Z = 0;   // sea at z < 0, sand at z > 0 (with the wash running over it)
const BEACH_SEA = (t) => ({ t, amp: 0.35, len: 9, chop: 0.4, dir: 0.0, storm: 0.15, seed: 8, palette: { deep: [0.1, 0.24, 0.3], mid: [0.2, 0.4, 0.46], light: [0.46, 0.64, 0.68], foam: [0.95, 0.97, 0.98], sky: [0.78, 0.86, 0.92], glint: [1, 1, 1], sand: [0.7, 0.68, 0.62], wet: [0.42, 0.42, 0.4] },
  light: [0.5, 0.65, 0.4], glint: 0.8, shore: { z: SHORE_Z, wash: 1.6, speed: 1.3 } });

export const COMBER = { skin: [0.95, 0.74, 0.6], hair: [0.36, 0.2, 0.12], hat: null, vest: null, band: null, shirt: [0.86, 0.16, 0.14], pants: [0.2, 0.24, 0.3], boots: [0.22, 0.3, 0.24], iris: [0.2, 0.36, 0.5], hairStyle: "curly", beard: false, cheek: true, hoodie: true };
export const COMBER_OLD = { ...COMBER, hair: [0.82, 0.82, 0.8], beard: true, skin: [0.93, 0.72, 0.6], shirt: [0.72, 0.18, 0.15] };

/** A few beach boulders (dark grey, barnacled) as one SDF object. */
function rocks(seed = 3) {
  const R = [[-3.5, 0, 4.5, 0.9], [-4.6, 0, 5.4, 0.6], [5.5, 0, 6.5, 1.3], [7.0, 0, 5.2, 0.7], [-8, 0, 9, 1.6], [3.2, 0, 1.6, 0.35]];
  const map = (x, y, z) => {
    let d = 1e9;
    for (const r of R) d = Math.min(d, sdEllipsoid(x - r[0], y - r[1] * 0, z - r[2], r[3] * 1.2, r[3] * 0.75, r[3]) + noise3(x * 2, y * 2, z * 2, seed) * 0.12);
    setPart(1);
    return d * 0.8;
  };
  const material = (h) => {
    const n = noise3(h.x * 3, h.y * 3, h.z * 3, 5);
    h.r = 0.32 + n * 0.12; h.g = 0.33 + n * 0.12; h.b = 0.35 + n * 0.12;
    if (h.y > 0.25 && n > 0.62) { h.r = 0.85; h.g = 0.84; h.b = 0.8; }
    if (h.y < 0.15) { h.r *= 0.7; h.g *= 0.72; h.b *= 0.6; }
  };
  return sdfObject({ map, bound: [0, 0, 6, 14], material, id: "rocks" });
}

function drawBeach(g, t, { camera, objects = [] }) {
  const sea = BEACH_SEA(t);
  render3d(g.fb, { camera, light: COLD_LIGHT, sky: alaskaSky(t, { az0: -0.4 }), ground: seaPlane(sea), objects: [rocks(), ...objects], outline: OUTLINE, levels: 48, fog: { color: [0.82, 0.88, 0.92], density: 0.0025 } });
  bloom(g.fb, { threshold: 0.86, strength: 0.25, radius: 3 });
}

/** The beachcomber walking along the beach (+x), position by distance so feet don't slide. */
function comber(t, { x, z = 2.2, walk = true, look = COMBER, mood = "neutral", mouth = "smile", headPitch = -0.35, headYaw = 0.6, arms = null, yaw = Math.PI / 2, lean = 0.1 }) {
  const ph = walk ? x * 2.2 : 0;
  return crew({ id: "comber", look, pos: [x, 0, z], yaw, lean, head: { pitch: headPitch, yaw: headYaw, tilt: 0.05 }, face: { mood, mouth, open: mouth === "o" ? 0.6 : 0.4, blink: (t % 3.1) > 2.95 ? 1 : 0, look: [0.3, -0.6] },
    legs: { stride: walk ? Math.sin(ph) : 0, spread: 0.1 }, arms: arms || { l: { raise: 0.15 + (walk ? 0.25 * Math.sin(ph) : 0), swing: 0.15, bend: 0.3, hand: "fist" }, r: { raise: 0.15 - (walk ? 0.25 * Math.sin(ph) : 0), swing: 0.15, bend: 0.3, hand: "fist" } } });
}

const DUCK_AT = [1.6, 1.4];   // where the duck lands on the beach (x, z)

/** b4 (shot time τ from 0 = 18.0 s): the wash brings a duck in; the beachcomber walks up, spots it, picks it up, grins. */
export function beachFind(g, τ, { old = false, t0 = 18 } = {}) {
  const t = t0 + τ;
  const lookC = old ? COMBER_OLD : COMBER;
  const fade = old ? 0.85 : 0;
  const objs = [];
  if (τ < 1.4) {
    // wide, low on the sand: the duck rides the wash in and is left on the sand; the beachcomber far off walking toward us
    const u = clamp01(τ / 1.4);
    const dz = lerp(-1.6, DUCK_AT[1], ease.out(clamp01(τ / 1.1)));
    const duck = bathToy({ kind: "duck", pos: [DUCK_AT[0], 0.0, dz], yaw: -2.2 + τ * 0.6, roll: 0.25 * Math.sin(τ * 6) * (1 - u), scale: 0.2, fade, face: { mood: "happy", blink: 0, look: [0.2, 0.2] }, id: "beach-duck" });
    objs.push(duck, comber(t, { x: lerp(-9, -7.6, u), z: 2.6, look: lookC }));
    const camera = look([lerp(4.6, 4.3, u), 0.55, lerp(4.4, 4.2, u)], [0.8, 0.35, 0.6], 46);
    return drawBeach(g, t, { camera, objects: objs });
  }
  if (τ < 2.6) {
    // medium: the beachcomber walking along the tide line, looking down; spots it at the end
    const u = clamp01((τ - 1.4) / 1.2);
    const x = lerp(-2.4, -0.6, u);
    const spot = τ > 2.25;
    objs.push(comber(t, { x, z: 2.0, look: lookC, mood: spot ? "wide" : "neutral", mouth: spot ? "o" : "smile", headPitch: -0.5, headYaw: spot ? 0.4 : 0.15 }));
    objs.push(bathToy({ kind: "duck", pos: [DUCK_AT[0], 0, DUCK_AT[1]], yaw: -1.2, scale: 0.2, fade, face: { mood: "happy", look: [-0.5, 0.2] }, id: "beach-duck" }));
    const camera = look([lerp(2.2, 2.8, u), 1.1, 7.2], [lerp(-1.4, -0.3, u), 0.85, 1.4], 46);
    return drawBeach(g, t, { camera, objects: objs });
  }
  // close: crouches, picks it up, holds it up by the face and grins; the duck smiles back
  const u = clamp01((τ - 2.6) / 0.7);
  const lift = ease.outBack(clamp01((τ - 2.75) / 0.6));
  const pose = { id: "comber", look: lookC, pos: [0.9, 0, 1.9], yaw: 0.25, lean: lerp(0.5, 0.05, lift), bob: lerp(-0.25, 0, lift),
    head: { pitch: lerp(-0.4, 0.05, lift), yaw: -0.1, tilt: 0.1 * lift }, face: { mood: "happy", mouth: lift > 0.5 ? "grin" : "o", open: 0.6, blink: 0, look: [0.4, 0.1] },
    arms: { l: { raise: 0.2, swing: 0.2, bend: 0.4, hand: "fist" }, r: { raise: lerp(0.6, 1.45, lift), swing: lerp(0.1, 0.55, lift), bend: lerp(0.6, 0.9, lift), hand: "open" } }, legs: { stride: 0, spread: 0.2 } };
  const hand = crewPoint(pose, "handR");
  objs.push(crew(pose));
  objs.push(bathToy({ kind: "duck", pos: lift > 0.02 ? [hand[0], hand[1] - 0.02, hand[2]] : [DUCK_AT[0], 0, DUCK_AT[1]], yaw: lerp(-1.2, 0.5, lift), scale: lerp(0.2, 0.22, lift), fade, face: { mood: "happy", blink: (τ % 1.9) > 1.8 ? 1 : 0, look: [0.3, 0.1] }, id: "beach-duck" }));
  const camera = look([lerp(1.4, 1.1, u), lerp(1.2, 1.55, lift), lerp(4.8, 4.3, u)], [lerp(1.2, 0.85, lift), lerp(0.6, 1.45, lift), 1.7], 42);
  return drawBeach(g, t, { camera, objects: objs });
}

/** b10 (years later): the same beach, the beachcomber grey-haired, finding a duck bleached almost white. */
export function beachLater(g, τ) { return beachFind(g, τ, { old: true, t0: 56.67 }); }
