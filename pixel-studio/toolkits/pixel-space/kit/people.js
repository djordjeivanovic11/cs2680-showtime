// People. `person` is the modular human sprite system: a 22 px street-scale
// figure built from parts on a sprite grid (head, hair, torso, limbs),
// recoloured by outfit keys, with a 4-frame walk driven by distance so feet
// never slide, plus work and crowd poses (push, point, wave, cheer,
// clipboard, weld, sit, hold, shake). `figure` is the 60 px close two-shot
// figure, `hands` the hero-scale hands, `rider` / `crowd` the tiny 5x10
// map-scale people, `queue` a line of people along a path, `dummy` a crash
// test dummy.
//
// Back-compat: a look without `style` (the plain `outfit(seed)`) in the walk
// or stand pose draws exactly the original sprite (`buildLegacy`). Looks from
// `outfit(seed, { era, role })` and every new pose go through `buildPerson`.

import { grid, paintEllipse, paintPoly, paintLimb, paintMask, rows, memo } from "./sprites.js";
import { rng, hash } from "../runtime/rng.js";
import { step, cycle } from "../runtime/clock.js";

const SKINS = ["1", "2", "3", "4"];
const COATS = [["R", "r"], ["C", "i"], ["O", "o"], ["G", "t"], ["p", "q"], ["m", "c"], ["D", "d"], ["P", "q"]];
const PANTS = [["u", "n"], ["c", "a"], ["a", "K"], ["q", "u"]];
const HAIR = ["K", "d", "D", "y", "w", "a"];

const pick = (r, list) => list[Math.floor(r() * list.length)];

// Wardrobes per role. Each entry: [fill, shade]. Alarm red (R) is kept out of
// clothes so it stays free for the one thing going wrong.
const WARDROBE = {
  workerOveralls: [["z", "Z"]], // workwear blue: never the near-white p/q of a shirt or lab coat
  workerJacket: [["z", "Z"], ["z", "Z"], ["Z", "a"]], // workwear blue; C stays a data colour
  workerPants: [["a", "K"], ["q", "a"], ["c", "a"]],
  sweater: [["k", "P"], ["C", "i"], ["L", "G"], ["P", "q"], ["Y", "y"]],
  windbreaker: [["P", "q"], ["C", "i"], ["k", "P"], ["G", "t"], ["W", "h"]],
  stripe: ["W", "Y", "k", "C", "P"],
  denim: [["p", "q"]],
  jeans: [["q", "a"], ["q", "a"], ["D", "d"], ["w", "m"]],
  blazer: [["k", "P"], ["C", "i"], ["L", "G"], ["W", "h"]],
  slacks: [["a", "K"], ["D", "d"], ["w", "m"], ["q", "a"]],
  suit: [["q", "a"], ["a", "K"], ["m", "c"]],
  tie: ["P", "k", "Y", "d", "C", "i", "T"], // no O: the data colour stays on the numbers
  hair80s: ["D", "y", "d", "K", "l"],
  hairWork: ["K", "d", "a", "w", "D"],
  hairOffice: ["K", "d", "D", "w", "a"],
  cap: [["q", "a"], ["W", "h"], ["z", "Z"], ["a", "K"]], // no C or Y: a cap is clothing, not data or a "look here"
};

/**
 * A deterministic outfit from a seed.
 * outfit(seed) gives the original street look { skin, hair, coat, coatShade,
 * pants, pantsShade } (unchanged for back-compat). With options, a styled look:
 *   outfit(seed, { era = "modern" | "1980s", role = null | "worker" | "buyer" | "dealer" | "office" | "lab", kid })
 * adds style ("coat" | "overalls" | "suit" | "salesman" | "shirt" | "denim" |
 * "sweater" | "windbreaker" | "labcoat"), hairStyle ("short" | "big" | "cap" |
 * "bald"), tie (key or null), and the detail keys check, stripe, shirt, cap,
 * capShade, sleeves ("long" | "rolled" | "short"), glasses, moustache, kid,
 * short (0 | 1 | 2: px shorter than the 22 px adult; seeded, about a third).
 * Any field can be overridden: person(g, x, y, { look: { ...outfit(4, o), tie: "Y" } }).
 *
 * exclude (option, added 2026-11 for role-key hygiene): palette keys no
 * clothing, hair or cap may use, e.g. outfit(seed, { role: "office", exclude:
 * ["O", "o", "C", "i", "k"] }) when a film reserves its data keys. Each
 * offending pair (coat, pants, cap) or key (hair, stripe, check, shirt) is
 * swapped for a seeded safe one (a tie on the list is dropped); overalls keep
 * coat = pants. outfit(seed, { exclude }) alone filters the original street
 * look. Without exclude every look is exactly as before.
 */
export function outfit(seed, opts) {
  if (opts && opts.exclude) {
    const { exclude, ...rest } = opts;
    const look = outfitLook(seed, Object.keys(rest).length ? rest : undefined);
    return excludeKeys(look, seed, exclude);
  }
  return outfitLook(seed, opts);
}

// Safe substitutes for excluded keys: neutral and cloth ramps only.
const SAFE_PAIRS = [["p", "q"], ["m", "c"], ["D", "d"], ["P", "q"], ["q", "a"], ["u", "n"], ["c", "a"], ["w", "m"], ["a", "K"]];
const SAFE_KEYS = ["W", "w", "p", "q", "m", "D", "d", "P", "a", "K"];

function excludeKeys(look, seed, exclude) {
  const ex = new Set(exclude);
  const bad = (k) => k != null && ex.has(k);
  const pairs = SAFE_PAIRS.filter(([a, b]) => !ex.has(a) && !ex.has(b));
  const singles = SAFE_KEYS.filter((k) => !ex.has(k));
  if (!pairs.length || !singles.length) throw new Error(`outfit: exclude ${[...ex].join(" ")} leaves no safe clothing keys`);
  const out = { ...look };
  const overalls = out.pants === out.coat && out.pantsShade === out.coatShade;
  [["coat", "coatShade"], ["pants", "pantsShade"], ["cap", "capShade"]].forEach(([f, s], i) => {
    if (!(f in out) || !(bad(out[f]) || bad(out[s]))) return;
    const pr = pairs[Math.floor(hash(seed, 7717, i) * pairs.length)];
    out[f] = pr[0];
    out[s] = pr[1];
  });
  if (overalls) {
    out.pants = out.coat;
    out.pantsShade = out.coatShade;
  }
  ["hair", "stripe", "check", "shirt"].forEach((f, i) => {
    if (bad(out[f])) out[f] = singles[Math.floor(hash(seed, 7741, i) * singles.length)];
  });
  if (bad(out.tie)) out.tie = null;
  return out;
}

function outfitLook(seed, opts) {
  const r = rng(seed * 7919 + 13);
  const coat = COATS[Math.floor(r() * COATS.length)];
  const pants = PANTS[Math.floor(r() * PANTS.length)];
  const base = {
    skin: SKINS[Math.floor(r() * SKINS.length)],
    hair: HAIR[Math.floor(r() * HAIR.length)],
    coat: coat[0],
    coatShade: coat[1],
    pants: pants[0],
    pantsShade: pants[1],
  };
  if (!opts) return base;
  const { era = "modern", role = null, kid = false } = opts;
  const s = rng(seed * 104729 + 71 + (era === "1980s" ? 7 : 0));
  const W = WARDROBE;
  const look = {
    ...base,
    style: "coat",
    hairStyle: "short",
    tie: null,
    check: null,
    stripe: null,
    shirt: "W",
    cap: "q",
    capShade: "a",
    sleeves: "long",
    glasses: false,
    moustache: false,
    kid: !!kid,
  };
  const set = (k, pair) => {
    look[k] = pair[0];
    look[k + "Shade"] = pair[1];
  };
  const hairStyle = (weights) => {
    let u = s();
    for (const [name, w] of weights) if ((u -= w) < 0) return name;
    return weights[0][0];
  };
  const capPair = pick(s, W.cap);
  look.cap = capPair[0];
  look.capShade = capPair[1];
  if (role === "worker") {
    look.skin = pick(s, ["1", "1", "2", "2", "3"]);
    look.hair = pick(s, W.hairWork);
    if (era === "1980s") {
      look.style = "overalls";
      set("coat", pick(s, W.workerOveralls));
      look.pants = look.coat;
      look.pantsShade = look.coatShade;
      look.sleeves = s() < 0.5 ? "rolled" : "long";
    } else {
      look.style = "windbreaker";
      set("coat", pick(s, W.workerJacket));
      set("pants", pick(s, W.workerPants));
      look.stripe = "h";
    }
    look.hairStyle = hairStyle([["short", 0.45], ["cap", 0.35], ["bald", 0.2]]);
    look.glasses = s() < 0.35;
    look.moustache = s() < 0.4;
  } else if (role === "buyer" || (role == null && era === "1980s")) {
    look.style = pick(s, ["denim", "sweater", "sweater", "windbreaker"]);
    if (look.style === "denim") set("coat", pick(s, W.denim));
    else if (look.style === "sweater") set("coat", pick(s, W.sweater));
    else {
      set("coat", pick(s, W.windbreaker));
      look.stripe = pick(s, W.stripe.filter((k) => k !== look.coat));
    }
    set("pants", pick(s, W.jeans));
    look.hair = pick(s, W.hair80s);
    look.hairStyle = hairStyle([["big", 0.55], ["short", 0.35], ["cap", 0.1]]);
    look.moustache = s() < 0.15;
  } else if (role === "dealer") {
    if (s() < 0.3) {
      look.style = "shirt";
      set("coat", ["W", "h"]);
      look.sleeves = "short";
    } else {
      look.style = "salesman";
      if (s() < 0.6) {
        set("coat", ["y", "D"]);
        look.check = "D";
      } else set("coat", pick(s, W.blazer));
    }
    set("pants", pick(s, W.slacks));
    look.tie = pick(s, W.tie.filter((k) => k !== look.coat));
    look.hair = pick(s, W.hairOffice);
    look.hairStyle = hairStyle([["short", 0.6], ["big", 0.25], ["bald", 0.15]]);
    look.moustache = s() < 0.5;
  } else if (role === "office") {
    if (s() < 0.35) {
      look.style = "shirt";
      set("coat", ["W", "h"]);
      set("pants", pick(s, W.suit));
    } else {
      look.style = "suit";
      set("coat", pick(s, W.suit));
      look.pants = look.coat;
      look.pantsShade = look.coatShade;
    }
    look.tie = pick(s, W.tie);
    look.hair = pick(s, W.hairOffice);
    look.hairStyle = hairStyle([["short", 0.7], ["bald", 0.2], ["big", 0.1]]);
    look.glasses = s() < 0.3;
    look.moustache = s() < 0.25;
  } else if (role === "lab") {
    look.style = "labcoat";
    set("coat", ["W", "h"]);
    set("pants", pick(s, W.slacks));
    look.hair = pick(s, W.hairOffice);
    look.hairStyle = hairStyle([["short", 0.6], ["bald", 0.2], ["big", 0.2]]);
    look.glasses = s() < 0.6;
    look.tie = s() < 0.4 ? pick(s, W.tie) : null;
  } else {
    // Modern street look with no role: the original coats, styled.
    look.hairStyle = hairStyle([["short", 0.6], ["big", 0.2], ["cap", 0.1], ["bald", 0.1]]);
  }
  // Heights vary: about a third of adults are 1-2 px shorter (20-21 px).
  if (!look.kid) {
    const hgt = hash(seed, 9173);
    look.short = hgt < 0.2 ? 1 : hgt < 0.32 ? 2 : 0;
  }
  if (look.kid) {
    look.tie = null;
    look.moustache = false;
    look.glasses = false;
    if (look.style === "suit" || look.style === "salesman" || look.style === "labcoat") look.style = "sweater";
  }
  return look;
}

// ---------------------------------------------------------------------------
// The original sprite (kept pixel-exact for looks without `style`).

// Walk cycle: [near leg, far leg, near arm, far arm] angles (deg, 90 = straight down), body bob.
const WALK = [
  { legs: [62, 118], arms: [112, 70], bob: 0 },
  { legs: [90, 104], arms: [92, 88], bob: -1 },
  { legs: [118, 62], arms: [70, 112], bob: 0 },
  { legs: [104, 90], arms: [88, 92], bob: -1 },
];
const STAND = { legs: [86, 94], arms: [94, 86], bob: 0 };

const buildLegacy = memo((pose, frame, o) => {
  const G = grid(15, 25);
  const spec = pose === "walk" ? WALK[frame & 3] : STAND;
  const b = spec.bob;
  const hipY = 14.5 + b;
  const hipX = 7;
  const legLen = 9 - b;
  const limbOpts = { outline: true };
  const foot = (angle, key) => {
    const a = (angle * Math.PI) / 180;
    const fx = Math.round(hipX + Math.cos(a) * (legLen - 0.5));
    const fy = Math.min(22, Math.round(hipY + Math.sin(a) * (legLen - 0.5)));
    paintMask(G, (x, y) => y === fy && x >= fx - 1 && x <= fx + 1, () => key, limbOpts);
  };
  // Far side first, darker.
  paintLimb(G, 7, 8 + b, spec.arms[1], 7, 1.1, { fill: o.coatShade }, limbOpts);
  paintLimb(G, hipX, hipY, spec.legs[1], legLen, 1.25, { fill: o.pantsShade }, limbOpts);
  foot(spec.legs[1], "K");
  // Torso (coat), with a lit front edge.
  paintPoly(G, [[4.5, 7 + b], [9.5, 7 + b], [10, 15 + b], [4, 15 + b]], { fill: o.coat, shade: o.coatShade }, limbOpts);
  // Head and hair; one dark eye pixel at the front of the face.
  const inHead = paintEllipse(G, 7.5, 3.6 + b, 2.7, 3.1, { fill: o.skin }, limbOpts);
  for (let y = 0; y < 25; y++) {
    for (let x = 0; x < 15; x++) {
      if (inHead(x, y) && (y <= 1 + b || (x <= 5 && y <= 4 + b))) G[y][x] = o.hair;
    }
  }
  G[Math.round(3 + b)][9] = "K";
  // Near side.
  paintLimb(G, hipX, hipY, spec.legs[0], legLen, 1.25, { fill: o.pants }, limbOpts);
  foot(spec.legs[0], "K");
  paintLimb(G, 7, 8 + b, spec.arms[0], 7, 1.1, { fill: o.coat, shade: o.coatShade }, limbOpts);
  return rows(G);
});

// ---------------------------------------------------------------------------
// The styled person: a 21x25 grid, anchor column 10. The soles' lowest
// pixels reach row 24, which person() places on the ground row y, the same
// row the legacy sprite's feet stand on. Facing right (+x); `facing: -1`
// mirrors the sprite.

const PW = 21;
const PH = 25;
const PC = 10; // anchor column

const D2R = Math.PI / 180;

/**
 * Paint a mask with a selective outline: ink (K) where the border meets empty
 * cells, and `inner` (a shade key) where it crosses an already painted part,
 * so overlapping limbs read without a heavy ink cage.
 */
function part(G, inside, colorAt, inner = "K") {
  const h = G.length;
  const w = G[0].length;
  const border = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (inside(x, y)) continue;
      if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) border.push([x, y]);
    }
  }
  for (const [x, y] of border) {
    const c = G[y][x];
    G[y][x] = c === "." || c === "K" ? "K" : inner;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x, y)) G[y][x] = colorAt(x, y);
}

/** Capsule chain from (sx, sy): segments [[angleDeg, len], ...]. Returns { inside, joints, end, u(x, y) }. */
function chain(sx, sy, segs, r) {
  const pts = [[sx, sy]];
  for (const [a, len] of segs) {
    const [px, py] = pts[pts.length - 1];
    pts.push([px + Math.cos(a * D2R) * len, py + Math.sin(a * D2R) * len]);
  }
  const total = segs.reduce((s, q) => s + q[1], 0);
  // Distance along the chain of the closest point (0 at the root, 1 at the tip).
  const near = (x, y) => {
    let best = Infinity;
    let along = 0;
    let acc = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      const dx = bx - ax;
      const dy = by - ay;
      const L2 = dx * dx + dy * dy || 1;
      const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
      const d = Math.hypot(x - ax - k * dx, y - ay - k * dy);
      if (d < best) {
        best = d;
        along = acc + k * Math.sqrt(L2);
      }
      acc += Math.sqrt(L2);
    }
    return [best, total ? along / total : 0];
  };
  return {
    inside: (x, y) => near(x + 0.5, y + 0.5)[0] <= r,
    u: (x, y) => near(x + 0.5, y + 0.5)[1],
    joints: pts,
    end: pts[pts.length - 1],
  };
}

// Pose table. Coordinates on the 21x25 grid, facing right. Angles in degrees
// (0 = forward, 90 = down, -90 = up). Each leg/arm is a chain of [angle, len].
// lean: shear of the torso top (px forward); head: [dx, dy] from the upright head.
const L9 = 9;
const POSES = {
  walk: (f) => {
    const s = WALK[f & 3];
    const b = s.bob;
    const len = L9 - b;
    return { bob: b, legs: [[[s.legs[0], len]], [[s.legs[1], len]]], arms: [[[s.arms[0], 7]], [[s.arms[1], 7]]] };
  },
  stand: () => ({ legs: [[[86, L9]], [[94, L9]]], arms: [[[94, 7]], [[86, 7]]] }),
  push: (f) => {
    const L = [[95, 128], [108, 114], [128, 95], [114, 108]][f & 3];
    const reach = [6, 6.5, 7, 6.5][f & 3];
    return {
      hip: [9.5, 14.5],
      lean: 3,
      head: [3.5, 1.2],
      legs: [[[L[0], L9]], [[L[1], L9]]],
      arms: [[[8, reach]], [[2, reach]]],
      hand: "near",
    };
  },
  point: (f, o) => ({
    legs: [[[84, L9]], [[95, L9]]],
    arms: [[[o.aim ?? -25, 8]], [[92, 7]]],
    finger: true,
    hand: "near",
  }),
  wave: (f) => ({
    legs: [[[86, L9]], [[94, L9]]],
    arms: [[[-22, 4], [[-62, -84, -106][[0, 1, 2, 1][f & 3]], 5]], [[92, 7]]],
    raised: true,
    hand: "near",
  }),
  cheer: (f) => {
    const up = f & 1;
    return {
      bob: up ? -1 : 0,
      legs: [[[84, L9 + (up ? 1 : 0)]], [[96, L9 + (up ? 1 : 0)]]],
      arms: [[[-14, 4], [up ? -78 : -62, 4.5]], [[-150, 3.5], [up ? -104 : -118, 4.5]]],
      raised: true,
      hand: "near",
    };
  },
  clipboard: (f) => ({
    legs: [[[86, L9]], [[94, L9]]],
    arms: [[[78, 4], [[-38, -58][f & 1], 4]], [[100, 4], [-8, 4.5]]],
    item: { kind: "clipboard", at: [12, 8] },
    pen: true,
    hand: "near",
  }),
  weld: (f) => ({
    hip: [9, 18.5],
    torso: [[9, 11.5], [14, 12], [13, 19], [7, 19]],
    head: [3.6, 5.6],
    legs: [[[-8, 5], [96, 4.5]], [[72, 4], [180, 5]]],
    arms: [[[48, 4], [[22, 30][f & 1], 3.5]], [[62, 4], [18, 3.5]]],
    torch: true,
    visor: true,
    hand: "near",
  }),
  sit: (f, o) => {
    const k = o.typing ? f & 1 : 0;
    return {
      hip: [9.5, 17.5],
      torso: [[7.5, 10], [12, 10], [12.5, 18], [7, 18]],
      head: [0, 3],
      shoulderY: 11,
      legs: [[[0, 5], [92, 5]], [[-4, 5], [96, 5]]],
      arms: [[[72, 4], [k ? -12 : 2, 4]], [[78, 4], [k ? 4 : -8, 4]]],
      chair: o.chair !== false,
      hand: "near",
    };
  },
  hold: (f) => ({
    legs: [[[86, L9]], [[94, L9]]],
    arms: [[[80, 4], [-28, 4]], [[98, 4], [-14, 4.5]]],
    item: { kind: "held", at: [12, 7] },
    hand: "near",
  }),
  shake: (f) => ({
    legs: [[[84, L9]], [[95, L9]]],
    arms: [[[74, 4], [[-6, 10][f & 1], 4.5]], [[92, 7]]],
    hand: "near",
  }),
};

/** Small held items on the 21x25 grid, top-left (x, y). */
function paintItem(G, kind, x, y) {
  const box = (x0, y0, w, h, fill, detail) =>
    part(G, (cx, cy) => cx >= x0 && cx < x0 + w && cy >= y0 && cy < y0 + h, (cx, cy) => detail?.(cx - x0, cy - y0) || fill);
  if (kind === "clipboard") {
    box(x, y, 5, 7, "D", (i, j) => (i === 0 || j === 6 ? "d" : j === 0 && i === 2 ? "m" : i >= 1 && i <= 3 && j >= 1 && j <= 5 ? (j % 2 ? "W" : "w") : null));
  } else if (kind === "photo") {
    box(x, y + 1, 6, 5, "W", (i, j) => (i >= 1 && i <= 4 && j >= 1 && j <= 3 ? (j === 3 ? "f" : i === 3 && j === 1 ? "Y" : "B") : null));
  } else if (kind === "cash") {
    box(x, y + 2, 6, 3, "G", (i, j) => (j === 1 && i >= 2 && i <= 3 ? "L" : i === 0 || i === 5 ? "t" : null));
    G[y + 1][x + 1] = "K";
    G[y + 1][x + 2] = "K";
  } else if (kind === "stopwatch") {
    part(G, (cx, cy) => ((cx + 0.5 - (x + 2.5)) / 2.4) ** 2 + ((cy + 0.5 - (y + 3.5)) / 2.4) ** 2 <= 1, (cx, cy) => (cx === x + 2 && (cy === y + 2 || cy === y + 3) ? "K" : "W"));
    G[y][x + 2] = "m";
  } else {
    // fax / paper / letter: a sheet with typed lines
    box(x, y, 5, 7, "W", (i, j) => (j >= 2 && j <= 5 && i >= 1 && i <= 3 && j % 2 === 0 ? "m" : null));
  }
}

const buildPerson = memo((pose, frame, o, opt) => {
  const G = grid(PW, PH);
  const P = (POSES[pose] || POSES.stand)(frame, opt);
  const kid = !!o.kid;
  const b = P.bob || 0;
  const style = o.style || "coat";
  // Kids: the upper body drops 5 px, legs and arms shorten, the head stays.
  // A shorter adult (o.short 1-2) drops the head and shoulders 1-2 px.
  const KY = kid ? 5 : Math.max(0, Math.min(2, o.short | 0));
  const legScale = kid ? 0.56 : 1;
  const armScale = kid ? 0.72 : 1;
  const hip = P.hip ? [P.hip[0], P.hip[1] + b] : [PC, 14.5 + b];
  if (kid) hip[1] = Math.max(hip[1], 18.5 + b);
  const lean = P.lean || 0;
  const shY = (P.shoulderY ?? 8) + b + KY;
  const shoulder = [PC + lean * 0.8, shY + (lean ? 1 : 0)];
  const torsoPts = P.torso
    ? P.torso.map(([x, y]) => [x, y + b])
    : [[7.5 + lean, 7 + b + KY], [12.5 + lean, 7 + b + KY], [13, hip[1] + 0.5], [7, hip[1] + 0.5]];
  const headC = [10.5 + (P.head?.[0] || 0), 3.6 + b + KY + (P.head?.[1] || 0)];
  const skin = o.skin;
  const sleeveOf = (near) => (near ? o.coat : o.coatShade);
  const pants = (near) => (near ? o.pants : o.pantsShade);
  const scaleChain = (segs, k) => segs.map(([a, l]) => [a, l * k]);

  // Chair behind a sitter.
  if (P.chair) {
    part(G, (x, y) => (x === 5 && y >= 9 && y <= 22) || (y === 18 && x >= 5 && x <= 12) || (x === 11 && y >= 18 && y <= 22), (x, y) => (y === 18 ? "m" : "a"));
  }

  const legChains = P.legs.map((segs) => chain(hip[0], hip[1], scaleChain(segs, legScale), 1.25));
  const armChains = P.arms.map((segs) => chain(shoulder[0], shoulder[1], scaleChain(segs, armScale), 1.0));

  const paintLeg = (c, near) => {
    const fill = pants(near);
    part(G, c.inside, () => fill, near ? o.pantsShade : "K");
    // Shoe: 3 px along the ground (or the shin tip when kneeling).
    const [ex, ey] = c.end;
    const fx = Math.round(ex - 0.5);
    const fy = Math.min(22, Math.round(ey - 0.5));
    part(G, (x, y) => y === fy && x >= fx - 1 && x <= fx + 1, () => "K");
    G[fy][fx + 1] = "a";
  };
  const paintArm = (c, near) => {
    const sleeve = sleeveOf(near);
    const bare = style === "shirt" && o.sleeves === "short" ? 0.45 : o.sleeves === "rolled" ? 0.55 : 0.82;
    part(
      G,
      c.inside,
      (x, y) => (c.u(x, y) > bare ? skin : sleeve),
      near ? o.coatShade : "K",
    );
  };

  // Far side first.
  if (P.arms[1]) paintArm(armChains[1], false);
  paintLeg(legChains[1], false);

  // Torso.
  const inTorso = (() => {
    const pts = torsoPts;
    return (x, y) => {
      const px = x + 0.5;
      const py = y + 0.5;
      let hit = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
      }
      return hit;
    };
  })();
  let topY = 99;
  let botY = -1;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (inTorso(x, y)) {
    topY = Math.min(topY, y);
    botY = Math.max(botY, y);
  }
  const frontX = (y) => {
    for (let x = PW - 1; x >= 0; x--) if (inTorso(x, y)) return x;
    return -1;
  };
  const torsoColor = (x, y) => {
    const edgeR = !inTorso(x + 1, y);
    const bottom = !inTorso(x, y + 1);
    if (style === "salesman" && o.check && (x + y * 2) % 3 === 0 && !edgeR) return o.check;
    if (o.stripe && y === topY + 3) return o.stripe;
    if (style === "overalls" && y <= topY + 1 && !edgeR) return o.coatShade;
    if (style === "sweater" && bottom) return o.coatShade;
    if (edgeR || bottom) return o.coatShade;
    return o.coat;
  };
  part(G, inTorso, torsoColor, o.coatShade);
  // Collar, shirt and tie at the front of the chest.
  const fx0 = frontX(topY);
  if (style === "suit" || style === "salesman") {
    G[topY][fx0 - 1] = o.shirt;
    G[topY + 1][frontX(topY + 1) - 1] = o.shirt;
  }
  if (style === "overalls") {
    // Bib strap and a chest pocket.
    G[topY + 2][fx0 - 1] = o.coatShade;
    G[topY + 3][frontX(topY + 3) - 2] = o.coatShade;
  }
  if (o.tie) {
    const wide = style === "salesman";
    for (let y = topY; y <= Math.min(botY - 2, topY + 5); y++) {
      const fx = frontX(y);
      G[y][fx - 1] = o.tie;
      if (wide && y > topY + 1) G[y][fx - 2] = o.tie;
    }
  }
  if (style === "labcoat" && hip[1] < 16) {
    // The coat hangs to the knee over the legs.
    const hy = hip[1];
    part(G, (x, y) => y >= Math.round(hy) && y <= Math.round(hy) + 4 && x >= 7 - (y - hy) * 0.15 && x <= 13 + (y - hy) * 0.2, (x, y) => (!inTorso(x, y) && (x >= 13 || y === Math.round(hy) + 4) ? o.coatShade : o.coat), o.coatShade);
    for (let y = topY; y < Math.round(hy) + 4; y++) G[y][frontX(y) - 1] === o.coat && y > topY + 1 && (G[y][frontX(y) - 1] = o.coatShade);
  }

  // Near leg (over the torso hem), then the head.
  paintLeg(legChains[0], true);

  if (P.item) {
    const [ix, iy] = P.item.at;
    paintItem(G, P.item.kind === "held" ? opt.item || "paper" : P.item.kind, ix + (kid ? 0 : 0), iy + b + KY);
  }

  // A raised near arm goes behind the head, so the face stays clear.
  if (P.raised && P.arms[0]) paintArm(armChains[0], true);

  // Head.
  const [hx, hy] = headC;
  const rx = 2.7;
  const ry = 3.1;
  const inHead = (x, y) => ((x + 0.5 - hx) / rx) ** 2 + ((y + 0.5 - hy) / ry) ** 2 <= 1;
  if (o.hairStyle === "big") {
    // Volume: a bigger hair mass behind and above the face.
    const inHair = (x, y) => ((x + 0.5 - (hx - 0.9)) / 3.4) ** 2 + ((y + 0.5 - (hy - 0.6)) / 3.5) ** 2 <= 1 || inHead(x, y);
    part(G, inHair, () => o.hair);
  }
  part(G, inHead, () => skin, "K");
  for (let y = 0; y < PH; y++) {
    for (let x = 0; x < PW; x++) {
      if (!inHead(x, y)) continue;
      const top = y <= Math.floor(hy - 2.1);
      const back = x <= Math.floor(hx - 2) && y <= Math.floor(hy + 0.9);
      switch (o.hairStyle) {
        case "big":
          if (y <= Math.floor(hy - 1.6) || (x <= Math.floor(hx - 1) && y <= Math.floor(hy + 1.9))) G[y][x] = o.hair;
          break;
        case "cap":
          if (y <= Math.floor(hy - 1.6)) G[y][x] = x < hx - 1 ? o.capShade : o.cap;
          else if (back) G[y][x] = o.hair;
          break;
        case "bald":
          if (x <= Math.floor(hx - 2) && y >= Math.floor(hy - 0.6) && y <= Math.floor(hy + 0.9)) G[y][x] = o.hair;
          break;
        default:
          if (top || back) G[y][x] = o.hair;
      }
    }
  }
  const eyeX = Math.round(hx + 1.5);
  const eyeY = Math.round(hy - 0.6);
  if (o.hairStyle === "cap") {
    // Brim, 2 px forward.
    const by = Math.floor(hy - 1.6);
    G[by][Math.ceil(hx + rx) - 1] = o.capShade;
    G[by][Math.ceil(hx + rx)] = o.capShade;
    if (G[by][Math.ceil(hx + rx) + 1] === ".") G[by][Math.ceil(hx + rx) + 1] = "K";
  }
  if (P.visor) {
    for (let y = eyeY - 1; y <= eyeY + 1; y++) for (let x = eyeX - 1; x <= eyeX + 1; x++) if (inHead(x, y)) G[y][x] = "a";
    G[eyeY][eyeX] = "h";
  } else {
    G[eyeY][eyeX] = opt.blink ? skin : "K";
    if (o.glasses) {
      G[eyeY][eyeX] = opt.blink ? "h" : "K";
      if (inHead(eyeX + 1, eyeY)) G[eyeY][eyeX + 1] = "h";
      else G[eyeY][eyeX - 1] = "h";
    }
    if (o.moustache) {
      const my = eyeY + 2;
      if (inHead(eyeX, my)) G[my][eyeX] = o.hair === skin ? "d" : o.hair;
      if (inHead(eyeX + 1, my)) G[my][eyeX + 1] = o.hair === skin ? "d" : o.hair;
    }
  }

  // Near arm on top, with the pen, the torch or the pointing finger.
  if (P.arms[0] && !P.raised) paintArm(armChains[0], true);
  const [ex, ey] = armChains[0].end;
  const hxp = Math.max(0, Math.min(PW - 1, Math.round(ex - 0.5)));
  const hyp = Math.max(0, Math.min(PH - 1, Math.round(ey - 0.5)));
  const out = { hand: [hxp, hyp] };
  const at = (x, y, k) => {
    if (x >= 0 && x < PW && y >= 0 && y < PH) G[y][x] = k;
  };
  if (P.finger) {
    const a = Math.atan2(ey - shoulder[1], ex - shoulder[0]);
    at(Math.round(ex - 0.5 + Math.cos(a) * 1.2), Math.round(ey - 0.5 + Math.sin(a) * 1.2), skin);
  }
  if (P.pen) at(hxp + 1, hyp - 1, "K");
  if (P.torch) {
    at(hxp + 1, hyp, "m");
    at(hxp + 2, hyp + 1, "K");
    out.spark = [hxp + 3, hyp + 2];
  }
  return { rows: rows(G), ...out };
});

/** Stable key for a look (all fields that change pixels). */
function lookKey(l) {
  return [l.skin, l.hair, l.coat, l.coatShade, l.pants, l.pantsShade, l.style, l.hairStyle, l.tie, l.check, l.stripe, l.shirt, l.cap, l.capShade, l.sleeves, l.glasses ? 1 : 0, l.moustache ? 1 : 0, l.kid ? 1 : 0, l.short | 0].join(",");
}

const STEPPED = { wave: 8, cheer: 10, clipboard: 8, weld: 10, sit: 8, shake: 8 };

/**
 * A person standing on (x, y) = the point between the feet on the ground.
 * Street scale: 22 px tall (11 px/m); a kid look is about 14 px.
 * o: { pose: "walk" | "stand" | "push" | "point" | "wave" | "cheer" | "clipboard" |
 *      "weld" | "sit" | "hold" | "shake",
 *      travel (px walked or pushed: drives walk and push frames, so feet never slide),
 *      t (s: drives the idle poses' 8-10 fps steps and a blink; omit for a still),
 *      facing: 1 | -1, seed (outfit) or look (an outfit object),
 *      aim (point: arm angle in deg, default -25), item (hold: "paper" | "fax" |
 *      "photo" | "cash" | "stopwatch"), typing (sit), chair (sit, default true),
 *      sparks (weld, default true) }
 * Returns { hand: [x, y], spark?: [x, y] } in the caller's coordinates (the
 * near hand; for weld, where the torch tip meets the work).
 */
export function person(g, x, y, o = {}) {
  const pose = o.pose || "walk";
  const look = o.look || outfit(o.seed ?? 1);
  const flip = (o.facing ?? 1) < 0;
  if (!look.style && (pose === "walk" || pose === "stand")) {
    const frame = pose === "walk" ? Math.floor(Math.abs(o.travel || 0) / 4) & 3 : 0;
    const key = `${pose}:${frame}:${look.skin}${look.hair}${look.coat}${look.coatShade}${look.pants}${look.pantsShade}`;
    const sprite = buildLegacy(key, pose, frame, look);
    g.sprite(sprite, Math.round(x) - 7, Math.round(y) - 23, { flip });
    return { hand: [Math.round(x) + (flip ? -2 : 2), Math.round(y) - 9] };
  }
  const seed = o.seed ?? 1;
  const t = o.t;
  let frame = 0;
  if (pose === "walk" || pose === "push") frame = Math.floor(Math.abs(o.travel || 0) / 4) & 3;
  else if (STEPPED[pose] && t != null) {
    const phase = Math.floor(hash(seed, 31) * 8);
    const n = step(t, STEPPED[pose], phase);
    if (pose === "clipboard" || pose === "sit") {
      // Ticks and typing come in bursts: a few strokes, then a pause.
      const burst = Math.floor(n / 6);
      frame = hash(seed, burst, 5) < 0.55 ? n & 1 : 0;
    } else if (pose === "weld") frame = hash(seed, n, 9) < 0.5 ? 1 : 0;
    else frame = n & 3;
  }
  // A blink: one 0.1 s step every few seconds (only when t is given).
  let blink = false;
  if (t != null && pose !== "weld") {
    const n = step(t, 10);
    const period = 31 + Math.floor(hash(seed, 77) * 17);
    blink = (n + Math.floor(hash(seed, 78) * period)) % period === 0;
  }
  const opt = { aim: o.aim, item: o.item, typing: !!o.typing, chair: o.chair, blink };
  const key = `${pose}:${frame}:${lookKey(look)}:${opt.aim ?? ""}:${opt.item ?? ""}:${opt.typing ? 1 : 0}:${opt.chair === false ? 0 : 1}:${blink ? 1 : 0}`;
  const s = buildPerson(key, pose, frame, look, opt);
  const left = Math.round(x) - PC;
  const top = Math.round(y) - (PH - 1);
  g.sprite(s.rows, left, top, { flip });
  const wx = (c) => left + (flip ? PW - 1 - c : c);
  const res = { hand: [wx(s.hand[0]), top + s.hand[1]] };
  if (s.spark) {
    res.spark = [wx(s.spark[0]), top + s.spark[1]];
    if (o.sparks !== false && t != null) weldSpark(g, res.spark[0], res.spark[1], { t, seed, facing: flip ? -1 : 1 });
  }
  return res;
}

/** A weld point at (x, y): a hot core that flickers and a few sparks spitting on 10 fps steps. */
export function weldSpark(g, x, y, { t = 0, seed = 1, facing = 1, count = 5 } = {}) {
  const n = step(t, 10);
  const hot = hash(seed, n, 1) < 0.8;
  g.px(x, y, hot ? "l" : "x");
  if (!hot) return;
  g.px(x + (hash(seed, n, 2) < 0.5 ? 1 : -1), y, "x");
  for (let i = 0; i < count; i++) {
    const h = hash(seed, n, i, 3);
    if (h < 0.35) continue;
    // Sprays up and back from the work, falling at the far end.
    const ang = Math.PI * (0.55 + hash(seed, n, i, 4) * 0.6);
    const d = 2 + Math.floor(hash(seed, n, i, 5) * 5);
    const sx = Math.round(x + Math.cos(ang) * d * facing);
    const sy = Math.round(y - Math.sin(ang) * d * 0.7 + (d > 4 ? d - 4 : 0));
    g.px(sx, sy, h > 0.8 ? "Y" : "x");
  }
}

// ---------------------------------------------------------------------------
// Map-scale people.

/**
 * One tiny map-scale rider 5x10 with its top-left at (x, y); variant picks the
 * colours. arms: 0 down, 1 near arm up, 2 both up (cheer), 3 near arm out (wave).
 */
export function rider(g, x, y, variant = 0, arms = 0, tall = 0) {
  // Scenery colours only: a crowd is texture, so it never wears the alarm,
  // data, fix or accent keys (R O C G L Y) that charts and stamps rely on.
  // tall 1 / -1: the body is a pixel longer / shorter (feet stay at y + 9).
  const coats = ["k", "h", "y", "P", "w", "p", "b", "T"];
  const hair = ["K", "d", "y", "a"];
  const coat = coats[variant % coats.length];
  const skin = SKINS[(variant * 7) % SKINS.length];
  const tl = Math.max(-1, Math.min(1, tall | 0));
  y -= tl;
  const bh = 6 + tl; // ink body rows
  if (arms === 1 || arms === 2) {
    g.rect(x + 4, y - 1, 2, 6, "K");
    g.px(x + 4, y - 1, skin);
    g.rect(x + 4, y, 1, 4, coat);
  }
  if (arms === 2) {
    g.rect(x - 1, y - 1, 2, 6, "K");
    g.px(x, y - 1, skin);
    g.rect(x, y, 1, 4, coat);
  }
  if (arms === 3) {
    g.rect(x + 4, y + 1, 3, 4, "K");
    g.px(x + 6, y + 1, skin);
    g.rect(x + 4, y + 2, 2, 2, coat);
  }
  g.rect(x + 1, y, 3, 4, "K");
  g.rect(x, y + 4, 5, bh, "K");
  g.rect(x + 1, y + 1, 3, 2, skin);
  g.rect(x + 1, y, 3, 1, hair[(variant * 3) % hair.length]);
  g.rect(x + 1, y + 4, 3, 4 + tl, coat);
  if (arms === 1 || arms === 2) g.px(x + 3, y + 4, coat);
  g.rect(x + 1, y + 2 + bh, 1, 1, "a");
  g.rect(x + 3, y + 2 + bh, 1, 1, "a");
}

/**
 * A waiting crowd of tiny riders, top-left (x, y). Riders stand in loose,
 * staggered rows: `pitch` px apart in a row (default 7, each jittered by a
 * pixel), rows `rowPitch` px deeper (default 7, so a front row hides the
 * legs of the row behind, which reads as depth instead of stickers), and
 * heights vary by a pixel. Idle life: riders shift a pixel side to side and
 * bob on seeded beats. wave 0-1: the share of riders that wave or cheer
 * (seeded who), on an 8 fps cycle from t with seeded phases; cheerers hop
 * 1 px. `tight: true` keeps the old 6 x 10 px grid.
 */
export function crowd(g, x, y, { count = 12, perRow = 8, seed = 3, wave = 0, t = 0, pitch = 7, rowPitch = 7, tight = false, hold = null, flagKeys = ["W", "b"] } = {}) {
  const r = rng(seed);
  const n = step(t, 8);
  const px = tight ? 6 : pitch;
  const py = tight ? 10 : rowPitch;
  const people = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const jitter = Math.floor(r() * 2);
    const variant = Math.floor(r() * 8);
    let arms = 0;
    let hop = 0;
    if (wave > 0 && hash(seed, i, 11) < wave) {
      const k = n + Math.floor(hash(seed, i, 12) * 8);
      if (hash(seed, i, 13) < 0.5) arms = [1, 3, 1, 3, 1, 3, 0, 0][k & 7];
      else {
        arms = [2, 2, 2, 0][(k >> 1) & 3];
        hop = arms === 2 && k & 1 ? -1 : 0;
      }
    }
    if (tight) {
      rider(g, x + col * 6 + (row % 2) * 3, y + row * 10 + jitter + hop, variant, arms);
      continue;
    }
    const dx = Math.floor(hash(seed, i, 21) * 3) - 1;
    const tall = hash(seed, i, 22) < 0.25 ? 1 : hash(seed, i, 22) > 0.85 ? -1 : 0;
    // idle: a 1 px sway on a seeded 1.5-3 s beat, and a rare bob
    const beat = step(t, 0.5 + hash(seed, i, 23) * 0.3);
    const sway = arms ? 0 : hash(seed, i, beat, 24) < 0.3 ? (hash(seed, i, beat, 25) < 0.5 ? -1 : 1) : 0;
    const bob = !arms && hash(seed, i, step(t, 4), 26) < 0.04 ? -1 : 0;
    people.push({ row, x: x + col * px + (row % 2) * Math.round(px / 2) + dx + sway, y: y + row * py + jitter + hop + bob, variant, arms, tall });
  }
  for (const p of people) {
    rider(g, p.x, p.y, p.variant, p.arms, p.tall);
    if (hold === "flag") crowdFlag(g, p, t, seed, flagKeys);
  }
}

// hold: "flag" (added 2026-11-06 for a rally): every rider holds a little
// neutral flag on a stick, up in the raised hand when waving, else at the
// shoulder; the cloth flaps on an 8 fps step with a seeded phase.
function crowdFlag(g, p, t, seed, [cloth, shade]) {
  const up = p.arms === 1 || p.arms === 2;
  const sx = p.x + (up ? 4 : 5);
  const top = p.y - (up ? 7 : 4) - (p.tall | 0);
  const len = up ? 6 : 7;
  g.rect(sx, top, 1, len, "d");
  const f = (step(t, 8) + Math.floor(hash(seed, p.x, p.y, 31) * 4)) % 4;
  const flap = [0, 1, 0, -1][f];
  g.rect(sx + 1, top, 4, 3, "K");
  g.rect(sx + 1, top, 3, 2, cloth);
  g.px(sx + 3 + (flap > 0 ? 1 : 0), top + (flap < 0 ? 0 : 1), shade);
}

// ---------------------------------------------------------------------------
// A queue along a path.

/** Point and direction at distance s along a path ({ point(s), angle(s)? } or [[x, y], ...]); extrapolates past the ends. */
function pathAt(path, s) {
  if (!Array.isArray(path)) {
    const len = path.length;
    const c = Math.max(0, Math.min(len, s));
    const p = path.point(c);
    const pt = Array.isArray(p) ? p : [p.x, p.y];
    let ang = path.angle ? path.angle(c) : 0;
    if (!path.angle) {
      const q = path.point(Math.min(len, c + 1));
      const qq = Array.isArray(q) ? q : [q.x, q.y];
      ang = Math.atan2(qq[1] - pt[1], qq[0] - pt[0]);
    }
    const over = s - c;
    return { x: pt[0] + Math.cos(ang) * over, y: pt[1] + Math.sin(ang) * over, ang };
  }
  let acc = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, ay] = path[i];
    const [bx, by] = path[i + 1];
    const L = Math.hypot(bx - ax, by - ay);
    const last = i + 2 === path.length;
    if (s <= acc + L || last || (i === 0 && s < 0)) {
      const k = L ? (s - acc) / L : 0;
      return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, ang: Math.atan2(by - ay, bx - ax) };
    }
    acc += L;
  }
  return { x: path[0][0], y: path[0][1], ang: 0 };
}

function pathLength(path) {
  if (!Array.isArray(path)) return path.length;
  let L = 0;
  for (let i = 0; i + 1 < path.length; i++) L += Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
  return L;
}

/**
 * A queue of street-scale people along `path` (from the tail to the counter;
 * the front person stands at its end). `advance` (people served, may be
 * fractional) moves the line up: each unit, the front person walks off past
 * the end and everyone shuffles forward one place, front first, one step at a
 * time (walk frames by distance). A new person joins at the tail.
 * Spacing: `spacing` px per place (default 12: people never touch), and each
 * person keeps a seeded personal gap of up to `loose` px (default 3) more,
 * so the line is uneven, never a fence of clones. Heights and outfits vary
 * (outfit: about a third are 1-2 px shorter). Idle life on seeded beats from
 * t: weight shifts, a look back down the line, and some hold a paper or cash.
 * Path: map.makePath(...) ({ length, point(s), angle(s) }) or a polyline [[x, y], ...].
 * look(k) -> outfit for the k-th person (default outfit(seed + k, { era: "1980s", role: "buyer" })).
 * Draws back to front by y. Returns the people's positions.
 */
export function queue(g, path, { count = 6, seed = 1, spacing = 12, loose = 3, t = 0, advance = 0, look = null, era = "1980s", role = "buyer", idle = true } = {}) {
  const L = pathLength(path);
  const a = Math.max(0, advance);
  const base = Math.floor(a);
  const q = a - base;
  const w = 0.4;
  const d = count > 1 ? Math.min(0.12, (1 - w) / count) : 0;
  const gapOf = (k) => Math.floor(hash(seed, k, 41) * (loose + 1));
  const folks = [];
  for (let j = 0; j <= count; j++) {
    const k = base + j; // identity: the k-th person ever in the line
    const m = Math.max(0, Math.min(1, (q - j * d) / w));
    const slot = j - m; // 0 = the front place; < 0 walking off
    if (j === count && m <= 0) continue; // the next joiner is not here yet
    if (slot < -1.6) continue;
    // personal gaps of everyone ahead push a person back (blended while moving up)
    let extra = 0;
    for (let i = 1; i <= j; i++) extra += gapOf(base + i);
    extra -= m * gapOf(k);
    const s = L - slot * spacing - Math.max(0, extra);
    const p = pathAt(path, s);
    const moving = m > 0 && m < 1;
    const beat = step(t, 0.5);
    const hb = hash(seed, k, beat);
    const shuffle = idle && !moving && hb < 0.22 ? 1 : 0;
    const lookBack = idle && !moving && !shuffle && hb > 0.9;
    const facing = Math.cos(p.ang) >= 0 ? 1 : -1;
    const holds = idle && hash(seed, k, 43) < 0.15 ? (hash(seed, k, 44) < 0.5 ? "paper" : "cash") : null;
    folks.push({ k, x: p.x, y: p.y, s, moving, shuffle, facing: lookBack ? -facing : facing, holds });
  }
  folks.sort((u, v) => u.y - v.y || u.k - v.k);
  for (const f of folks) {
    const lk = look ? look(f.k) : outfit(seed * 101 + f.k, { era, role });
    if (f.moving) person(g, f.x, f.y, { pose: "walk", travel: f.s, facing: f.facing, look: lk, seed: seed + f.k, t });
    else if (f.shuffle) person(g, f.x, f.y, { pose: "walk", travel: 4, facing: f.facing, look: lk, seed: seed + f.k, t });
    else if (f.holds) person(g, f.x, f.y, { pose: "hold", item: f.holds, facing: f.facing, look: lk, seed: seed + f.k, t });
    else person(g, f.x, f.y, { pose: "stand", facing: f.facing, look: lk, seed: seed + f.k, t });
  }
  return folks.map((f) => ({ k: f.k, x: f.x, y: f.y }));
}

// ---------------------------------------------------------------------------
// The close two-shot figure.

const SKIN_SHADE = { 1: "2", 2: "3", 3: "4", 4: "d" };
const FW = 48;
const FH = 64;
const FA = 20; // anchor column (between the feet), facing right

// Figure poses at 60 px: legs from the hip, arms [near, far] from the shoulders.
const FPOSES = {
  stand: { arms: [[[94, 11], [88, 10]], [[88, 11], [92, 10]]] },
  hold: { arms: [[[102, 10], [-16, 9.5]], [[96, 10], [-26, 9]]], item: true },
  gesture: { arms: [[[58, 10], [-22, 10]], [[90, 11], [93, 10]]], palm: true },
  lookDown: { arms: [[[96, 11], [70, 9]], [[90, 11], [80, 9]]], head: [1.2, 1.6], down: true },
};

const buildFigure = memo((pose, o, st) => {
  const G = grid(FW, FH);
  const P = FPOSES[pose] || FPOSES.stand;
  const style = o.style || "coat";
  const br = st.breath; // 0 or -1: the upper body rises 1 px
  const skin = o.skin;
  const skinS = SKIN_SHADE[skin] || "d";
  const hip = [20.5, 34];
  const headC = [21 + (P.head?.[0] || 0), 8.5 + br + (P.head?.[1] || 0)];
  const shN = [21.5, 17.5 + br];
  const shF = [16.5, 17.5 + br];

  // Legs: far then near, 27 px, with shoes forward.
  const leg = (x0, ang, near) => {
    const c = chain(x0, hip[1], [[ang, 25]], 2.6);
    part(G, c.inside, (x, y) => (!c.inside(x + 1, y) || !c.inside(x + 2, y) ? o.pantsShade : near ? o.pants : o.pantsShade), near ? o.pantsShade : "K");
    const fx = Math.round(c.end[0]);
    part(G, (x, y) => y >= 59 && y <= 61 && x >= fx - 3 && x <= fx + 4 - (y === 59 ? 2 : 0), (x, y) => (y === 59 && x <= fx ? "a" : "K"));
  };
  leg(18, 92, false);

  // Arms are a sleeve chain with a skin hand at the tip.
  const arm = (sh, segs, near) => {
    const c = chain(sh[0], sh[1], segs, 2.1);
    const bare = style === "shirt" && o.sleeves === "short" ? 0.42 : o.sleeves === "rolled" ? 0.6 : 0.86;
    const sleeve = near ? o.coat : o.coatShade;
    part(G, c.inside, (x, y) => {
      if (c.u(x, y) > bare) return near && c.inside(x, y + 1) && !c.inside(x + 1, y) ? skinS : skin;
      return near && (!c.inside(x + 1, y) || !c.inside(x, y + 1)) ? o.coatShade : sleeve;
    }, near ? o.coatShade : "K");
    const [hx, hy] = c.end;
    part(G, (x, y) => ((x + 0.5 - hx) / 2.2) ** 2 + ((y + 0.5 - hy) / 2.4) ** 2 <= 1 && c.u(x, y) > 0.7, (x, y) => (x + 0.5 > hx + 0.8 ? skinS : skin), near ? skinS : "K");
    return c;
  };
  arm(shF, P.arms[1], false);

  // Torso: a jacket to the hip (longer for a lab coat), shoulders rounded.
  const hem = style === "labcoat" ? 47 : style === "sweater" || style === "denim" || style === "shirt" || style === "overalls" ? 35 : 38;
  const sway = st.sway;
  const torso = [[16, 15 + br], [25.5, 15 + br], [27.5, 18 + br], [27.5, 26], [27, hem], [14.5 + sway, hem], [14, 26], [13.5, 18 + br]];
  const inT = (x, y) => {
    const px = x + 0.5;
    const py = y + 0.5;
    let hit = false;
    for (let i = 0, j = torso.length - 1; i < torso.length; j = i++) {
      const [xi, yi] = torso[i];
      const [xj, yj] = torso[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  // The near leg goes over the far leg but under a long coat.
  const longCoat = hem > 36;
  if (!longCoat) {
    leg(23, 88, true);
  }
  const top = Math.round(15 + br);
  // Neck (under the collar).
  part(G, (x, y) => x >= 20 && x <= 23 && y >= Math.floor(headC[1] + 3) && y <= top, () => skinS);
  const checkAt = (x, y) => o.check && (x % 4 === 1 || y % 4 === 1);
  part(G, inT, (x, y) => {
    const right = !inT(x + 1, y) || !inT(x + 2, y);
    if (o.stripe && (y === top + 9 || y === top + 10)) return right ? o.coatShade : o.stripe;
    if (right || y >= hem - 1) return o.coatShade;
    if (style === "salesman" && checkAt(x, y)) return o.check;
    if (style === "sweater" && y >= hem - 3) return (x & 1) ? o.coatShade : o.coat;
    return o.coat;
  }, o.coatShade);
  if (longCoat) {
    // The legs show below the hem; redraw the near leg from the hem down.
    const c = chain(23, hip[1], [[88, 25]], 2.6);
    part(G, (x, y) => c.inside(x, y) && y >= hem, (x, y) => (!c.inside(x + 1, y) || !c.inside(x + 2, y) ? o.pantsShade : o.pants), o.pantsShade);
    const fx = Math.round(c.end[0]);
    part(G, (x, y) => y >= 59 && y <= 61 && x >= fx - 3 && x <= fx + 4 - (y === 59 ? 2 : 0), (x, y) => (y === 59 && x <= fx ? "a" : "K"));
  }
  // Front details: collar, lapels, tie, buttons, straps.
  const front = (y) => {
    for (let x = FW - 1; x >= 0; x--) if (inT(x, y)) return x;
    return -1;
  };
  const set = (x, y, k) => {
    if (x >= 0 && x < FW && y >= 0 && y < FH && G[y][x] !== ".") G[y][x] = k;
  };
  const tieX = 25;
  if (style === "suit" || style === "salesman" || style === "labcoat" || style === "coat") {
    // Open collar: a V of shirt with lapel edges.
    for (let d = 0; d < 6; d++) {
      for (let x = tieX - 2 + Math.floor(d / 2); x <= tieX + 2 - Math.floor(d / 2); x++) set(x, top + d, style === "coat" ? o.coatShade : o.shirt);
      set(tieX - 3 + Math.floor(d / 2), top + d, o.coatShade);
      set(tieX + 3 - Math.floor(d / 2), top + d, o.coatShade);
    }
    if (style !== "coat") for (let y = top + 9; y < hem - 3; y += 5) set(tieX + 1, y, o.coatShade);
  }
  if (style === "shirt") {
    set(tieX - 1, top, o.coatShade);
    set(tieX + 1, top, o.coatShade);
    set(tieX, top + 1, o.coatShade);
    for (let y = top + 6; y < hem - 1; y += 4) set(tieX + 1, y, o.coatShade);
  }
  if (style === "overalls") {
    // Bib with straps and a pocket.
    for (let y = top; y < top + 8; y++) set(18, y, o.coatShade), set(26, y, o.coatShade);
    for (let x = 19; x <= 25; x++) set(x, top + 7, o.coatShade);
    for (let x = 22; x <= 25; x++) set(x, top + 10, o.coatShade);
    set(22, top + 11, o.coatShade);
    set(25, top + 11, o.coatShade);
  }
  if (style === "denim" || style === "windbreaker") {
    for (let y = top + 3; y < hem - 1; y++) set(tieX + 1, y, o.coatShade);
    set(tieX - 1, top, o.coatShade);
    set(tieX + 2, top, o.coatShade);
  }
  if (o.tie) {
    const wide = style === "salesman" ? 1 : 0;
    set(tieX, top, o.tie);
    set(tieX, top + 1, o.tie);
    for (let y = top + 2; y < Math.min(hem - 4, top + 14); y++) {
      set(tieX, y, o.tie);
      set(tieX + 1, y, y > top + 4 || wide ? o.tie : G[y][tieX + 1]);
      if (wide && y > top + 5) set(tieX - 1, y, o.tie);
    }
    set(tieX + 1, top + 1, "K");
  }

  // Held item, then the near arm on top.
  if (P.item) figureItem(G, st.item || "fax", P.itemAt ? P.itemAt[0] : 27, (P.itemAt ? P.itemAt[1] : 15) + br);

  // Head: hair mass, face, ear, features.
  const [hx, hy] = headC;
  const rx = 5.2;
  const ry = 6.3;
  const inHead = (x, y) => ((x + 0.5 - hx) / rx) ** 2 + ((y + 0.5 - hy) / ry) ** 2 <= 1;
  if (o.hairStyle === "big") part(G, (x, y) => ((x + 0.5 - (hx - 1.8)) / 6.8) ** 2 + ((y + 0.5 - (hy - 0.6)) / 7.2) ** 2 <= 1, (x, y) => (x + y) % 5 === 0 ? (o.hair === "K" ? "a" : "K") : o.hair);
  part(G, inHead, (x, y) => (x + 0.5 > hx + 3.2 && y + 0.5 > hy + 2 ? skinS : skin));
  const shadow = st.faceShadow;
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      if (!inHead(x, y)) continue;
      const cx = x + 0.5 - hx;
      const cy = y + 0.5 - hy;
      const hairline = -2.2 + (cx < -1 ? (-1 - cx) * 1.4 : 0);
      let hair = false;
      switch (o.hairStyle) {
        case "bald":
          hair = cx < -2.5 && cy > -1.5 && cy < 2.5;
          break;
        case "big":
          hair = cy < hairline + 0.6 || cx < -1.5;
          break;
        case "cap":
          hair = cx < -2 && cy > -2.5 && cy < 2;
          break;
        default:
          hair = cy < hairline;
      }
      if (hair) G[y][x] = (x + y) % 6 === 0 && o.hair !== "K" ? (o.hair === "y" || o.hair === "l" ? "D" : "K") : o.hair;
      else if (shadow && cx > -2.8) G[y][x] = cx > 3.6 && cy > -1 ? skinS : SKIN_SHADE[skinS] || "a";
    }
  }
  if (o.hairStyle === "cap") {
    part(G, (x, y) => inHead(x, y) && y + 0.5 < hy - 1.8, (x, y) => (x + 0.5 < hx - 1 ? o.capShade : o.cap));
    const by = Math.floor(hy - 2.2);
    for (let x = Math.round(hx + 3); x <= Math.round(hx + 7); x++) set(x, by, o.capShade), G[by][x] = o.capShade;
    for (let x = Math.round(hx + 4); x <= Math.round(hx + 7); x++) if (G[by + 1][x] === ".") G[by + 1][x] = "K";
    G[by][Math.round(hx + 8)] = "K";
  }
  // Ear (skin shade with an ink curl) at the side of the head.
  const ex = Math.round(hx - 1.5);
  const ey = Math.round(hy);
  if (o.hairStyle !== "big") {
    G[ey][ex] = skinS;
    G[ey + 1][ex] = skinS;
    G[ey][ex - 1] = G[ey][ex - 1] === "." ? "K" : skinS;
  }
  // Nose: one pixel out of the profile, with its ink.
  const nx = Math.round(hx + rx - 0.2);
  const ny = Math.round(hy + 0.8);
  if (!P.down) {
    G[ny][nx] = shadow ? skinS : skin;
    G[ny + 1][nx] = "K";
    G[ny][nx + 1] = "K";
  }
  // Eye, brow, mouth.
  const eyX = Math.round(hx + 2.6);
  const eyY = Math.round(hy - 0.4 + (P.down ? 1 : 0));
  if (!shadow) {
    if (st.blink || P.down) G[eyY + 1][eyX] = "K", G[eyY + 1][eyX - 1] = "K";
    else {
      G[eyY][eyX] = "K";
      G[eyY + 1][eyX] = "K";
      G[eyY][eyX - 1] = "W";
    }
    G[eyY - 2][eyX] = o.hair === skin ? "d" : o.hair === "y" || o.hair === "l" ? "D" : o.hair;
    G[eyY - 2][eyX + 1] = G[eyY - 2][eyX];
    const my = Math.round(hy + 3.4 + (P.down ? 0.6 : 0));
    if (o.moustache) {
      for (let x = Math.round(hx + 2); x <= Math.round(hx + 4); x++) if (inHead(x, my - 1)) G[my - 1][x] = o.hair === skin ? "d" : o.hair;
    }
    if (inHead(Math.round(hx + 3), my)) G[my][Math.round(hx + 3)] = skinS;
    if (inHead(Math.round(hx + 4), my)) G[my][Math.round(hx + 4)] = "d";
    if (o.glasses) {
      for (let x = eyX - 2; x <= eyX + 2; x++) G[eyY - 1][x] = "K";
      G[eyY][eyX - 2] = "K";
      G[eyY + 1][eyX - 2] = "K";
      G[eyY + 2][eyX - 1] = "K";
      G[eyY + 2][eyX] = "K";
      G[eyY + 2][eyX + 1] = "K";
      G[eyY][eyX + 1] = "h";
      for (let x = Math.round(hx - 1); x < eyX - 2; x++) if (inHead(x, eyY - 1)) G[eyY - 1][x] = "K";
    }
  } else {
    // In shadow: only a cool catch-light where the eye would be.
    G[eyY][eyX] = "a";
    if (o.glasses) G[eyY][eyX] = "h";
  }

  arm(shN, P.arms[0], true);
  if (P.palm) {
    // An open palm: the hand turned up, a lit edge.
    const c = chain(shN[0], shN[1], P.arms[0], 2.1);
    const [hx2, hy2] = c.end;
    set(Math.round(hx2), Math.round(hy2) - 2, skin);
    set(Math.round(hx2) + 1, Math.round(hy2) - 2, "K");
    set(Math.round(hx2), Math.round(hy2) - 3, "K");
  }
  return rows(G);
});

/** Items for figure "hold", top-left at (x, y) on the figure grid. */
function figureItem(G, kind, x, y) {
  const box = (x0, y0, w, h, colorAt) =>
    part(G, (cx, cy) => cx >= x0 && cx < x0 + w && cy >= y0 && cy < y0 + h, (cx, cy) => colorAt(cx - x0, cy - y0));
  if (kind === "photo") {
    box(x, y + 2, 12, 10, (i, j) => (i === 0 || j === 0 || i === 11 || j >= 8 ? "W" : j >= 6 ? "f" : i >= 7 && j <= 2 ? "Y" : "B"));
  } else if (kind === "cash") {
    box(x + 1, y + 4, 12, 6, (i, j) => (i === 0 || i === 11 ? "t" : (i >= 4 && i <= 7 && j >= 2 && j <= 3) ? "L" : "G"));
    box(x, y + 6, 12, 6, (i, j) => (i === 0 || i === 11 ? "t" : (i >= 4 && i <= 7 && j >= 2 && j <= 3) ? "L" : "G"));
  } else if (kind === "stopwatch") {
    part(G, (cx, cy) => ((cx + 0.5 - (x + 5)) / 4.5) ** 2 + ((cy + 0.5 - (y + 9)) / 4.5) ** 2 <= 1, (cx, cy) => {
      const dx = cx - (x + 5);
      const dy = cy - (y + 9);
      if (dx === 0 && dy >= -3 && dy <= 0) return "K";
      if (dy === 0 && dx > 0 && dx <= 2) return "R";
      return dx * dx + dy * dy >= 13 ? "w" : "W";
    });
    box(x + 4, y + 2, 2, 2, () => "m");
  } else if (kind === "clipboard") {
    box(x, y, 11, 15, (i, j) => (i === 0 || i === 10 || j === 14 || j === 0 ? "d" : j === 1 && i >= 4 && i <= 6 ? "m" : (j % 3 === 0 && i >= 2 && i <= 8 - (j % 2)) ? "m" : i >= 1 && i <= 9 && j >= 1 ? "W" : "D"));
  } else if (kind === "folded") {
    // a paper sign folded in four: cream with a crease and a shaded fold
    box(x, y, 9, 7, (i, j) => (j === 3 ? "w" : i === 8 || j === 6 ? "w" : i === 4 && j < 3 ? "w" : "W"));
  } else {
    // fax / paper: a curling sheet with a typed head and lines.
    box(x, y, 11, 15, (i, j) => {
      if (j === 14 && i < 7) return "w";
      if (j >= 2 && j <= 3 && i >= 2 && i <= 6) return "K";
      if (j >= 5 && j <= 12 && j % 2 === 1 && i >= 2 && i <= 8 - ((j * 3) % 4)) return "m";
      return "W";
    });
  }
}

/**
 * A close two-shot figure standing on (x, y), 60 px tall at 27 px/m.
 * o: { pose: "stand" | "hold" | "gesture" | "lookDown", look (outfit) or seed,
 *      facing: 1 | -1, t (s: breathing 1 px, blink, coat edge sway), item (hold:
 *      "fax" | "paper" | "photo" | "cash" | "stopwatch" | "clipboard"),
 *      faceShadow (true: the face in shadow, no features: for people who are
 *      named but never portrayed) }
 */
export function figure(g, x, y, { pose = "stand", look = null, seed = 1, facing = 1, t = 0, item = "fax", faceShadow = true, paper = null, contact = 1 } = {}) {
  if (pose === "press") return pressFigure(g, x, y, { look: look || outfit(seed, { era: "1980s", role: "buyer", kid: true }), seed, t, contact });
  if (pose === "lookDown" && paper != null) {
    pose = lookDownPaperPose(paper);
    item = "folded";
  }
  const lk = look || outfit(seed, { era: "1980s", role: "dealer" });
  const breath = Math.sin((t * 2 * Math.PI) / 3.6 + hash(seed, 3) * 6) > 0.35 ? -1 : 0;
  const n = step(t, 10);
  const period = 38 + Math.floor(hash(seed, 4) * 14);
  const blink = (n + Math.floor(hash(seed, 5) * period)) % period < 2;
  const sw = step(t, 4);
  const sway = hash(seed, Math.floor(sw / 3), 6) < 0.3 ? -1 : 0;
  const st = { breath, blink: blink && !faceShadow, sway, item, faceShadow: !!faceShadow };
  const key = `${pose}:${lookKey(lk)}:${breath}:${st.blink ? 1 : 0}:${sway}:${item}:${st.faceShadow ? 1 : 0}`;
  const spr = buildFigure(key, pose, lk, st);
  const flip = facing < 0;
  const left = Math.round(x) - (flip ? FW - 1 - FA : FA);
  g.sprite(spr, left, Math.round(y) - 62, { flip });
}

// ---------------------------------------------------------------------------
// Hands at hero scale.

/**
 * One hand on its own grid: back of the hand toward the viewer, fingers along
 * `ang` (deg, -90 = up), the thumb on the left (a right hand; flip for a left).
 * spread: finger fan (deg). k: size factor (scale / 66).
 */
const buildHand = memo((k, ang, spread, skin, cuff, knit, curl, arm) => {
  const s = (v) => v * k;
  const W = Math.ceil(s(30));
  const H = Math.ceil(s(26) + arm);
  const G = grid(W, H);
  const cx = W / 2;
  const cy = s(13);
  const rot = (dx, dy) => {
    const a = ((ang + 90) * Math.PI) / 180;
    return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
  };
  const skinS = SKIN_SHADE[skin] || "d";
  // Sleeve and cuff down to the bottom of the grid (the arm comes from the viewer).
  const [wx, wy] = rot(0, s(5));
  const sleeve = (x, y) => x + 0.5 >= wx - s(5) && x + 0.5 <= wx + s(5) && y + 0.5 >= wy + s(1.5);
  part(G, sleeve, (x, y) => {
    const u = x + 0.5 - (wx - s(5));
    if (knit) return Math.floor(u) % 2 ? cuff : SLEEVE_SHADE[cuff] || "Q";
    if (y + 0.5 < wy + s(1.5) + Math.max(1, s(2))) return SLEEVE_SHADE[cuff] || "a";
    return u > s(7.5) ? SLEEVE_SHADE[cuff] || "a" : cuff;
  });
  // Wrist, back of the hand, four fingers and the thumb.
  const caps = [];
  const palm = (x, y) => {
    const [px, py] = [x + 0.5, y + 0.5];
    const a = ((ang + 90) * Math.PI) / 180;
    const dx = (px - cx) * Math.cos(a) + (py - cy) * Math.sin(a);
    const dy = -(px - cx) * Math.sin(a) + (py - cy) * Math.cos(a);
    return (dx / s(4.4)) ** 2 + ((dy - s(0.5)) / s(4.6)) ** 2 <= 1 || (Math.abs(dx) <= s(3.4) && dy >= 0 && dy <= s(7));
  };
  const fingers = [
    [-s(3), -s(3), -spread * 1.5, s(6.5)],
    [-s(1), -s(3.8), -spread * 0.5, s(8)],
    [s(1), -s(3.6), spread * 0.5, s(7.6)],
    [s(3), -s(2.8), spread * 1.5, s(6)],
  ];
  for (const [fx, fy, fa, fl] of fingers) {
    const [bx, by] = rot(fx, fy);
    const c = chain(bx, by, [[ang + fa, fl * (1 - curl * 0.35)]], Math.max(0.8, s(0.95)));
    caps.push(c);
  }
  const [tx, ty] = rot(-s(3.6), s(1.5));
  caps.push(chain(tx, ty, [[ang - 62 + spread, s(5.5)]], Math.max(0.8, s(1))));
  const inHand = (x, y) => palm(x, y) || caps.some((c) => c.inside(x, y));
  // A shaded edge on the right and bottom (light from the top left).
  part(G, inHand, (x, y) => (!inHand(x + 1, y) || !inHand(x, y + 1) ? skinS : skin), skinS);
  // Finger gaps when the fingers are together: a shade line between them.
  for (let i = 0; i + 1 < 4; i++) {
    const a = caps[i];
    const b = caps[i + 1];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (a.inside(x, y) && b.inside(x + 1, y) && !palm(x, y)) G[y][x] = skinS;
  }
  // Knuckles: a row of shade dots across the top of the back of the hand.
  for (let i = 0; i < 4; i++) {
    const [kx, ky] = rot(fingers[i][0], fingers[i][1] + s(1.2));
    const X = Math.round(kx - 0.5);
    const Y = Math.round(ky - 0.5);
    if (G[Y] && G[Y][X] === skin) G[Y][X] = skinS;
  }
  return rows(G);
});
const SLEEVE_SHADE = { z: "Z", q: "a", T: "Q", p: "q", C: "i", W: "h", D: "d", m: "c", P: "q", k: "P", y: "D" };

/**
 * Hands at hero scale (default 66 px/m: a hand about 12x8 px plus its cuff).
 * (x, y) is the centre of the pose's contact line (between the palms for
 * press and push; the start of the tape stroke; the cash spot).
 * o: { pose: "press" | "push" | "tape" | "cash", scale = 66, skin = "2",
 *      cuff = "q" (coat; "T" draws a knitted sleeve), gap = 34 * scale / 66
 *      (between the two hands), arm = 24 (px of sleeve below the wrist), t,
 *      travel (push: a 2 px shove per 4 frames), stroke (tape: px), lay (cash: 0-1), seed }
 * Returns the hand centres [[x, y], ...].
 */
export function hands(g, x, y, { pose = "press", scale = 66, skin = "2", cuff = "q", gap = null, arm = 24, t = 0, travel = 0, seed = 1, stroke = 26, lay = 0, count = 3 } = {}) {
  // Drawn about 1.25x life size (a hero prop may be exaggerated up to 1.5x).
  const k = (scale / 66) * 0.86;
  const knit = cuff === "T";
  const sep = gap ?? Math.round(34 * k);
  const draw = (cx, cy, ang, spread, flip, curl = 0) => {
    const rowsH = buildHand(`${k}:${ang}:${spread}:${skin}:${cuff}:${knit}:${curl}:${arm}`, k, ang, spread, skin, cuff, knit, curl, arm);
    const W = rowsH[0].length;
    g.sprite(rowsH, Math.round(cx - W / 2), Math.round(cy - 13 * k), { flip });
    return [Math.round(cx), Math.round(cy)];
  };
  if (pose === "push") {
    // A 4-frame shove driven by distance: 0, 1, 2, 1 px into the work.
    const f = Math.floor(Math.abs(travel) / 2) & 3;
    const d = [0, 1, 2, 1][f];
    const d2 = [1, 2, 1, 0][f];
    return [draw(x - sep / 2, y - d, -88, 3, true, d / 4), draw(x + sep / 2, y - d2, -92, 3, false, d2 / 4)];
  }
  if (pose === "tape") {
    // The left hand holds the corner; the right smooths the tape along, out and back.
    const n = step(t, 10);
    const per = 14;
    const u = (n % per) / (per - 1);
    const sx = Math.round(stroke * (u < 0.7 ? u / 0.7 : 1 - (u - 0.7) / 0.3));
    return [draw(x - sep / 2, y, -100, 10, true), draw(x + sx, y + 2, -18, 2, false)];
  }
  if (pose === "cash") {
    // Notes under the right hand, laid down as `lay` goes 0 -> 1.
    const push = lay < 0.6 ? Math.round((lay / 0.6) * 4 * k) : Math.round(4 * k - ((lay - 0.6) / 0.4) * 12 * k);
    const placed = lay >= 0.6;
    for (let i = 0; i < count; i++) {
      const nx = Math.round(x - 9 * k + i * 2);
      const ny = Math.round(y - 6 * k - (placed ? 4 * k : push) - i);
      g.rect(nx - 1, ny - 1, Math.round(18 * k) + 2, Math.round(9 * k) + 2, "K");
      g.rect(nx, ny, Math.round(18 * k), Math.round(9 * k), "G");
      g.rect(nx, ny + Math.round(9 * k) - 1, Math.round(18 * k), 1, "t");
      g.ellipse(nx + 9 * k, ny + 4.5 * k, 2.6 * k, 2.6 * k, "L");
      g.frame(nx + 1, ny + 1, Math.round(18 * k) - 2, Math.round(9 * k) - 2, "t");
    }
    return [draw(x + 2 * k, y - push + (placed ? 6 * k : 0), -84, 2, false, placed ? 0 : 0.3)];
  }
  // press: fingers spread flat; a slow 1 px press every couple of seconds.
  const p = t ? (Math.sin(t * 2.2 + hash(seed, 2) * 6) > 0.6 ? 1 : 0) : 0;
  return [draw(x - sep / 2, y - p, -84, 9, true), draw(x + sep / 2, y - p, -96, 9, false)];
}

// ---------------------------------------------------------------------------
// The crash test dummy.

/**
 * A crash test dummy seated on (x, y) = the seat point under the hip, facing
 * right. 20 px seated at 11 px/m (scale 22 doubles it). Yellow-black target
 * marks (Y/K quadrants) on the head and hip; `flash` (a key) blinks the marks
 * at 4 fps from t. state "sit" upright, "result" slumped forward after the hit.
 */
export function dummy(g, x, y, { scale = 11, state = "sit", flash = null, t = 0, facing = 1, body = "l", shade = "y", joint = "m" } = {}) {
  const k = scale / 11;
  const on = flash && cycle(t, 2, 4) === 1;
  const mark = on ? flash : "Y";
  const key = `${k}:${state}:${mark}:${body}:${shade}:${joint}`;
  const spr = buildDummy(key, k, state, mark, body, shade, joint);
  const W = spr[0].length;
  const ax = Math.round(6 * k);
  const left = Math.round(x) - (facing < 0 ? W - 1 - ax : ax);
  g.sprite(spr, left, Math.round(y) - spr.length + Math.round(6 * k), { flip: facing < 0 });
}

const buildDummy = memo((k, state, mark, body, shade, joint) => {
  const W = Math.ceil(24 * k);
  const H = Math.ceil(26 * k);
  const G = grid(W, H);
  const s = (v) => v * k;
  const slump = state === "result";
  const hip = [s(6), H - s(6)];
  const lean = slump ? 38 : 4; // deg forward from upright
  const up = ((-90 + lean) * Math.PI) / 180;
  const sh = [hip[0] + Math.cos(up) * s(9), hip[1] + Math.sin(up) * s(9)];
  const head = [sh[0] + Math.cos(up) * s(3.6) + (slump ? s(1.2) : 0), sh[1] + Math.sin(up) * s(3.6) + (slump ? s(1.5) : 0)];
  const tone = (c) => (x, y) => (!c.inside(x + 1, y) || !c.inside(x, y + 1) ? shade : body);
  // Far arm, legs (thigh forward, shin down to the sled floor), torso, head, near arm.
  const farArm = chain(sh[0] - s(0.5), sh[1] + s(0.5), slump ? [[40, s(4)], [20, s(4)]] : [[70, s(4)], [10, s(4)]], Math.max(0.9, s(1)));
  part(G, farArm.inside, () => shade);
  const thigh = chain(hip[0], hip[1] - s(1), [[0, s(7)], [80, s(5)]], Math.max(1.1, s(1.5)));
  part(G, thigh.inside, tone(thigh));
  const [fx, fy] = thigh.end;
  part(G, (x, y) => y >= Math.round(fy) - 1 && y <= Math.round(fy) && x >= Math.round(fx) - 1 && x <= Math.round(fx + s(2)), () => "K");
  const torso = chain(hip[0], hip[1] - s(1), [[-90 + lean, s(8)]], Math.max(1.6, s(2.4)));
  part(G, torso.inside, tone(torso));
  // Neck joint and the head with its target quadrants.
  part(G, chain(sh[0], sh[1], [[-90 + lean, s(1.6)]], Math.max(0.6, s(0.8))).inside, () => joint);
  const hr = s(2.8);
  const inHead = (x, y) => ((x + 0.5 - head[0]) / hr) ** 2 + ((y + 0.5 - head[1]) / (hr * 1.12)) ** 2 <= 1;
  part(G, inHead, (x, y) => (!inHead(x + 1, y) || !inHead(x, y + 1) ? shade : body));
  const target = (cx, cy, r) => {
    for (let yy = Math.floor(cy - r); yy <= Math.ceil(cy + r); yy++) {
      for (let xx = Math.floor(cx - r); xx <= Math.ceil(cx + r); xx++) {
        if (!G[yy] || G[yy][xx] === undefined || G[yy][xx] === ".") continue;
        const dx = xx + 0.5 - cx;
        const dy = yy + 0.5 - cy;
        if (dx * dx + dy * dy > r * r) continue;
        G[yy][xx] = (dx < 0) === (dy < 0) ? mark : "K";
      }
    }
  };
  target(head[0] - s(0.6), head[1], Math.max(1.5, s(1.6)));
  target(hip[0] + s(1.2), hip[1] - s(2), Math.max(1.5, s(1.6)));
  // Near arm: hands on the wheel (sit), flung forward (result).
  const nearArm = chain(sh[0], sh[1] + s(0.5), slump ? [[30, s(4)], [8, s(4.5)]] : [[78, s(4)], [-8, s(4.5)]], Math.max(0.9, s(1.05)));
  part(G, nearArm.inside, tone(nearArm), shade);
  const [hx, hy] = nearArm.end;
  if (G[Math.round(hy - 0.5)]?.[Math.round(hx - 0.5)] !== undefined) G[Math.round(hy - 0.5)][Math.round(hx - 0.5)] = joint;
  // Elbow and knee joints as metal dots.
  const dot = (p) => {
    const X = Math.round(p[0] - 0.5);
    const Y = Math.round(p[1] - 0.5);
    if (G[Y] && G[Y][X] !== undefined && G[Y][X] !== ".") G[Y][X] = joint;
  };
  dot(nearArm.joints[1]);
  dot(thigh.joints[1]);
  return rows(G);
});

// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
const POSE_LIST = ["walk", "stand", "push", "point", "wave", "cheer", "clipboard", "weld", "sit", "hold", "shake"];
const ROLE_LIST = [["worker", "1980s"], ["worker", "modern"], ["buyer", "1980s"], ["dealer", "1980s"], ["office", "1980s"], ["lab", "1980s"]];

export const meta = [
  { name: "people.person", tags: ["people", "walk", "stand", "modern"], params: { pose: "walk|stand|push|point|wave|cheer|clipboard|weld|sit|hold|shake", travel: "px", t: "s", facing: "1|-1", seed: "outfit seed", look: "outfit object", aim: "deg (point)", item: "paper|fax|photo|cash|stopwatch (hold)", typing: "bool (sit)", chair: "bool (sit)", sparks: "bool (weld)" },
    demo: { w: 130, h: 30, draw: (g, t) => [1, 2, 3, 4, 5, 6].forEach((s, i) => person(g, 11 + i * 21, 27, { seed: s, pose: i < 4 ? "walk" : "stand", travel: t * 24 + i * 4, facing: i % 2 ? -1 : 1 })) } },
  { name: "people.person poses", tags: ["people", "pose", "work", "crowd"], params: { pose: POSE_LIST.join("|"), t: "s", travel: "px" },
    demo: { w: 280, h: 30, draw: (g, t) => POSE_LIST.forEach((p, i) => person(g, 12 + i * 25, 27, { look: outfit(3 + i, { role: i % 2 ? "buyer" : "worker", era: "1980s" }), pose: p, travel: t * 20, t, seed: 3 + i, item: "fax", typing: true })) } },
  { name: "people.outfit", tags: ["people", "look", "era", "role"], params: { seed: "int", era: "modern|1980s", role: "worker|buyer|dealer|office|lab|null", kid: "bool", exclude: "palette keys to keep off clothes (e.g. O o C i k)" },
    demo: { w: 290, h: 30, draw: (g, t) => ROLE_LIST.forEach(([role, era], i) => [0, 1].forEach((j) => person(g, 12 + (i * 2 + j) * 22, 27, { look: outfit(i * 5 + j + 1, { role, era, kid: role === "buyer" && j === 1 }), pose: j ? "stand" : "walk", travel: t * 22 + i * 3, t, seed: i * 2 + j, facing: j ? -1 : 1 }))) } },
  { name: "people.outfit.exclude", tags: ["people", "look", "role-keys"], params: { exclude: '["O", "o", "C", "i", "k"]: top row as drawn, bottom row with the data keys excluded' },
    demo: { w: 290, h: 56, draw: (g, t) => [0, 1].forEach((row) => Array.from({ length: 12 }, (_, i) => person(g, 12 + i * 23, 27 + row * 27, { look: outfit(i * 3 + 2, { role: [null, "buyer", "dealer", "office"][i % 4], era: i % 2 ? "1980s" : "modern", ...(row ? { exclude: ["O", "o", "C", "i", "k"] } : {}) }), pose: "stand", t, seed: i }))) } },
  { name: "people.figure", tags: ["people", "close", "two-shot", "60px"], params: { pose: "stand|hold|gesture|lookDown", look: "outfit", facing: "1|-1", t: "s", item: "fax|paper|photo|cash|stopwatch|clipboard", faceShadow: "bool" },
    demo: { w: 200, h: 66, draw: (g, t) => {
      figure(g, 24, 64, { pose: "hold", look: outfit(2, { role: "dealer", era: "1980s" }), t, item: "fax" });
      figure(g, 72, 64, { pose: "gesture", look: outfit(3, { role: "worker", era: "1980s" }), t, faceShadow: false });
      figure(g, 124, 64, { pose: "lookDown", look: outfit(7, { role: "office", era: "1980s" }), t, faceShadow: false });
      figure(g, 176, 64, { pose: "hold", look: outfit(4, { role: "lab", era: "1980s" }), t, item: "stopwatch", faceShadow: false, facing: -1 });
    } } },
  { name: "people.hands", tags: ["people", "hands", "close", "hero"], params: { pose: "press|push|tape|cash", scale: "px/m (66)", skin: "1-4", cuff: "key (T knitted)", gap: "px", arm: "px", t: "s", travel: "px", stroke: "px", lay: "0-1" },
    demo: { w: 210, h: 44, draw: (g, t) => {
      hands(g, 26, 20, { pose: "press", t, skin: "2", cuff: "q" });
      hands(g, 78, 20, { pose: "push", travel: t * 12, skin: "1", cuff: "T" });
      hands(g, 118, 20, { pose: "tape", t, skin: "3", cuff: "q", stroke: 20 });
      hands(g, 186, 26, { pose: "cash", lay: Math.min(1, t), skin: "4", cuff: "q" });
    } } },
  { name: "people.dummy", tags: ["people", "crash", "test"], params: { scale: "px/m (11)", state: "sit|result", flash: "key|null", t: "s", facing: "1|-1" },
    demo: { w: 120, h: 40, draw: (g, t) => {
      g.rect(0, 35, 120, 5, "c");
      dummy(g, 12, 33, { t });
      dummy(g, 38, 33, { t, state: "result", flash: "R" });
      dummy(g, 66, 33, { t, scale: 22 });
    } } },
  { name: "people.queue", tags: ["people", "queue", "path"], params: { count: "n", seed: "int", spacing: "px", t: "s", advance: "people served", look: "(k) => outfit" },
    demo: { w: 160, h: 46, draw: (g, t) => queue(g, [[20, 42], [70, 42], [110, 24], [156, 24]], { count: 10, seed: 4, t, advance: t / 1.5 }) } },
  { name: "people.rider", tags: ["people", "map", "tiny"], params: { variant: "int", arms: "0 down|1 up|2 both up|3 out" }, demo: { w: 64, h: 28, draw: (g) => [0, 1, 2, 3, 4, 5, 6, 7].forEach((v) => { rider(g, 3 + v * 7, 3, v); rider(g, 3 + v * 7, 16, v, v % 4); }) } },
  { name: "people.crowd", tags: ["people", "map", "crowd"], params: { count: "n", perRow: "n", seed: "int", wave: "0-1", t: "s" }, demo: { w: 58, h: 36, draw: (g, t) => crowd(g, 4, 6, { wave: 0.6, t }) } },
  { name: "people.crowd hold flag", tags: ["people", "crowd", "rally", "flag"], params: { hold: "null | flag", flagKeys: "[cloth, shade] (neutral keys)" }, demo: { w: 64, h: 40, draw: (g, t) => crowd(g, 4, 10, { count: 16, wave: 0.6, t, hold: "flag" }) } },
  { name: "people.weldSpark", tags: ["fx", "weld", "spark"], params: { t: "s", seed: "int", facing: "1|-1", count: "n" }, demo: { w: 30, h: 20, draw: (g, t) => weldSpark(g, 15, 12, { t }) } },
];

// ---------------------------------------------------------------------------
// Yugo kit pass: figure "lookDown" with a folded paper, figure "press" (a
// face and palms pressed to glass, seen from inside), and a brass band.

/**
 * lookDown + paper (0-1): the near hand comes up from the pocket to hold a
 * folded paper sign at the chest, eyes on it. Stepped in 5 drawings.
 */
function lookDownPaperPose(paper) {
  const q = Math.round(Math.max(0, Math.min(1, paper)) * 4);
  const name = `lookDown~${q}`;
  if (!FPOSES[name]) {
    const u = q / 4;
    const a1 = 96 + (104 - 96) * u;
    const a2 = 70 + (-48 - 70) * u;
    const l2 = 9;
    const sh = [21.5, 17.5];
    const e1 = [sh[0] + Math.cos(a1 * D2R) * 11, sh[1] + Math.sin(a1 * D2R) * 11];
    const end = [e1[0] + Math.cos(a2 * D2R) * l2, e1[1] + Math.sin(a2 * D2R) * l2];
    FPOSES[name] = {
      arms: [[[a1, 11 - u], [a2, l2]], [[90, 11], [80, 9]]],
      head: [1.2, 1.6 + u * 0.4],
      down: true,
      item: q >= 1,
      itemAt: [Math.round(end[0] - 1), Math.round(end[1] - 6 - 17.5 + 15)],
    };
  }
  return name;
}

const PRESS_W = 54;
const PRESS_H = 46;
const SKIN_LIGHT = { 1: "W", 2: "1", 3: "2", 4: "3" };

const buildPress = memo((o, contact, blink) => {
  const G = grid(PRESS_W, PRESS_H);
  const skin = o.skin;
  const skinS = SKIN_SHADE[skin] || "d";
  const skinL = SKIN_LIGHT[skin] || skin;
  const pressed = contact >= 0.5;
  const coat = o.coat;
  const coatS = o.coatShade;
  // sleeves: from the shoulders up to the hands on the glass
  const sleeveL = chain(9, 44, [[-80, 13]], 3.6);
  const sleeveR = chain(45, 44, [[-100, 13]], 3.6);
  part(G, sleeveL.inside, (x, y) => (sleeveL.inside(x + 1, y) ? coat : coatS));
  part(G, sleeveR.inside, (x, y) => (sleeveR.inside(x + 1, y) ? coat : coatS));
  // shoulders and chest (puffer quilting)
  const inBody = (x, y) => ((x + 0.5 - 27) / 19) ** 2 + ((y + 0.5 - 47) / 12) ** 2 <= 1;
  part(G, inBody, (x, y) => (y % 4 === 0 ? coatS : x > 36 && !inBody(x + 2, y) ? coatS : coat));
  // neck
  part(G, (x, y) => x >= 24 && x <= 29 && y >= 30 && y <= 36, () => skinS);
  // head: big (a child), cheeks a touch wider where they press the glass
  const hx = 27;
  const hy = 20;
  const inHead = (x, y) => {
    const dy = (y + 0.5 - hy) / 12.5;
    const rx = 11 + (pressed && dy > 0.1 ? 0.8 : 0);
    return ((x + 0.5 - hx) / rx) ** 2 + dy * dy <= 1;
  };
  // ears
  for (const ex of [15.5, 38.5]) part(G, (x, y) => ((x + 0.5 - ex) / 2) ** 2 + ((y + 0.5 - 21) / 3) ** 2 <= 1, () => skinS);
  part(G, inHead, (x, y) => (x + 0.5 > hx + 7 && y + 0.5 > hy + 1 ? skinS : skin));
  // hair: a cap of hair with a ragged fringe
  for (let y = 0; y < PRESS_H; y++)
    for (let x = 0; x < PRESS_W; x++) {
      if (!inHead(x, y)) continue;
      const fringe = hy - 6 + ((x * 7) % 3 === 0 ? 1 : 0) + (Math.abs(x + 0.5 - hx) > 8 ? 4 : 0);
      if (y + 0.5 < fringe) G[y][x] = (x + y) % 5 === 0 && o.hair !== "K" ? "K" : o.hair;
    }
  // eyes: big and bright, looking in; raised brows
  const eye = (cx) => {
    for (let x = cx - 2; x <= cx + 1; x++) for (let y = 18; y <= 20; y++) G[y][x] = "W";
    if (blink) {
      for (let x = cx - 2; x <= cx + 1; x++) G[19][x] = "K", G[18][x] = skin, G[20][x] = skin;
    } else {
      G[18][cx - 1] = "K";
      G[18][cx] = "K";
      G[19][cx - 1] = "K";
      G[19][cx] = "K";
      G[20][cx - 1] = "K";
      G[20][cx] = "K";
      G[18][cx - 1] = "W"; // catch-light
    }
    for (let x = cx - 2; x <= cx + 1; x++) G[15][x] = o.hair === skin ? "d" : "K";
    G[16][cx - 2] = skin;
  };
  eye(22);
  eye(33);
  // nose squashed pale on the glass (or a small nose)
  if (pressed) {
    for (let x = 26; x <= 28; x++) G[23][x] = skinL, G[24][x] = skinL;
    G[25][27] = skinS;
  } else {
    G[23][27] = skinS;
    G[24][28] = skinS;
  }
  // mouth: a small "o" of wonder
  G[27][26] = "K";
  G[27][27] = "d";
  G[27][28] = "K";
  G[26][27] = "K";
  G[28][27] = "K";
  // cheeks
  for (const cx of [19, 35]) G[24][cx] = "k", G[24][cx + 1] = "k";
  // hands: palms toward us, fingers spread up, pressed pale in the middle
  const hand = (cx, cy, side) => {
    const palm = (x, y) => ((x + 0.5 - cx) / 4.2) ** 2 + ((y + 0.5 - cy) / 4.6) ** 2 <= 1;
    const caps = [-3, -1, 1, 3].map((dx, i) => chain(cx + dx * 1.1, cy - 3, [[-90 + dx * 6, 5.5 - Math.abs(dx) * 0.4 - (i === 0 && side < 0 ? 1 : 0) - (i === 3 && side > 0 ? 1 : 0)]], 1.05));
    const thumb = chain(cx + side * 3.2, cy + 0.5, [[side > 0 ? -25 : -155, 4.5]], 1.1);
    const inH = (x, y) => palm(x, y) || caps.some((c) => c.inside(x, y)) || thumb.inside(x, y);
    part(G, inH, (x, y) => {
      if (pressed && ((x + 0.5 - cx) / 2.6) ** 2 + ((y + 0.5 - cy) / 2.8) ** 2 <= 1) return skinL;
      return !inH(x + 1, y) || !inH(x, y + 1) ? skinS : skin;
    }, skinS);
  };
  hand(10, 26, 1);
  hand(44, 26, -1);
  return rows(G);
});

/** Figure pose "press": bottom-centre (x, y); fog breathes on the glass. */
function pressFigure(g, x, y, { look, seed, t, contact }) {
  const n = step(t, 10);
  const period = 40 + Math.floor(hash(seed, 4) * 16);
  const blink = (n + Math.floor(hash(seed, 5) * period)) % period < 2;
  const spr = buildPress(`${lookKey(look)}:${contact >= 0.5 ? 1 : 0}:${blink ? 1 : 0}`, look, contact, blink);
  const left = Math.round(x) - Math.floor(PRESS_W / 2);
  const top = Math.round(y) - PRESS_H;
  g.sprite(spr, left, top);
  if (contact >= 0.5) {
    // breath fog on the glass under the nose: small, breathing
    const b = 0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / 3.2 + hash(seed, 6) * 6);
    g.opacity(0.4).ellipse(left + 27.5, top + 31, 2.5 + b * 2.5, 1 + b, "h");
  }
}

// Band member parts, facing right from the rider's top-left (x, y).
const BAND_KINDS = ["trumpet", "trombone", "tuba", "drum", "trumpet", "cymbals", "trombone", "trumpet"];

function bandsman(g, x, y, kind, { t, beat, coat, trim, skin, seed, i, facing, march }) {
  const R = (dx, dy, w, h, k) => g.rect(facing > 0 ? x + dx : x + 4 - dx - w + 1, y + dy, w, h, k);
  const P = (dx, dy, k) => R(dx, dy, 1, 1, k);
  const on = beat % 2 === 0;
  const glint = hash(seed, i, beat, 5) < 0.18;
  // feet: marching in place (lift alternate feet on the beat)
  const lift = march ? beat % 2 : -1;
  if (lift !== 0) R(0, 9, 2, 1, "K");
  if (lift !== 1) R(3, 9, 2, 1, "K");
  if (lift === 0) R(0, 8, 2, 1, "K");
  if (lift === 1) R(3, 8, 2, 1, "K");
  // body, head, peaked cap
  R(0, 4, 5, 5, "K");
  R(1, 4, 3, 4, coat);
  P(2, 5, trim);
  P(2, 7, trim);
  R(1, -1, 3, 5, "K");
  R(1, 1, 3, 2, skin);
  R(1, 0, 3, 1, coat);
  P(1, 0, trim);
  P(4, 1, "K");
  if (kind === "trumpet") {
    const up = on ? -1 : 0;
    R(4, 2 + up, 5, 1, "y");
    R(4, 3 + up, 4, 1, "K");
    R(9, 1 + up, 1, 3, "l");
    R(10, 1 + up, 1, 3, "K");
    if (glint) P(9, 1 + up, "W");
  } else if (kind === "trombone") {
    const L = [5, 7, 9, 7][(beat + i) & 3];
    R(4, 2, L, 1, "y");
    R(4, 4, L, 1, "y");
    R(4 + L, 2, 1, 3, "y");
    R(4, 3, 3, 1, "K");
    R(6, 0, 1, 2, "l");
    R(7, 0, 1, 2, "K");
    if (glint) P(4 + L, 3, "W");
  } else if (kind === "tuba") {
    // big bell over the shoulder, coils at the chest
    const b = on ? 0 : 1;
    R(3, 1, 2, 4, "K");
    R(3, 2, 1, 3, "y");
    R(-3, -4 + b, 7, 5, "K");
    R(-2, -3 + b, 5, 3, "y");
    R(-2, -3 + b, 5, 1, "l");
    R(-1, -2 + b, 3, 1, "d");
    R(3, 4, 4, 4, "K");
    R(4, 5, 2, 2, "y");
    if (glint) P(-1, -3 + b, "W");
  } else if (kind === "drum") {
    // a bass drum on the chest, the beater striking on the beat
    R(3, 3, 6, 7, "K");
    R(4, 4, 4, 5, "W");
    R(4, 4, 4, 1, "T");
    R(4, 8, 4, 1, "T");
    if (on) {
      R(8, 5, 2, 1, "d");
      P(9, 6, "W");
    } else {
      R(9, 1, 1, 3, "d");
      P(9, 0, "W");
    }
  } else if (kind === "cymbals") {
    const open = on ? 2 : 0;
    R(4 - open, 2, 1, 4, "y");
    R(6 + open, 2, 1, 4, "y");
    if (on) P(5, 1, "W"), P(5, 6, "W");
  }
}

/**
 * A marching brass band of tiny riders (5x10 map/crowd scale, like
 * people.crowd), top-left (x, y), `perRow` per rank `pitch` px apart, ranks
 * `rowPitch` px deeper. Uniforms `coat` with `trim` (buttons and cap band);
 * brass bells catch the sun. On every beat (`bpm`) trumpets lift, trombone
 * slides pump, the tuba bell bobs, the drummer strikes and cymbals clash;
 * feet mark time when `march` (10 fps feel at 112 bpm). kinds: list cycled
 * over the players (trumpet | trombone | tuba | drum | cymbals).
 */
export function band(g, x, y, { count = 8, perRow = 4, pitch = 12, rowPitch = 8, t = 0, seed = 1, bpm = 112, march = true, coat = "q", trim = "W", kinds = null, facing = 1 } = {}) {
  const K = kinds || BAND_KINDS;
  const beat = Math.floor((t * bpm) / 60);
  const ranks = Math.ceil(count / perRow);
  for (let r = 0; r < ranks; r++) {
    for (let c = 0; c < perRow; c++) {
      const i = r * perRow + c;
      if (i >= count) break;
      const skin = SKINS[Math.floor(hash(seed, i, 1) * SKINS.length)];
      const bx = x + c * pitch + (r % 2) * Math.round(pitch / 3);
      const by = y + r * rowPitch;
      bandsman(g, bx, by, K[i % K.length], { t, beat: beat + (i % 2 ? 0 : 0), coat, trim, skin, seed, i, facing, march });
    }
  }
}

meta.push(
  { name: "people.figure press", tags: ["people", "close", "glass", "kid", "60px"], params: { pose: "press", look: "outfit", contact: "0-1 (pressed)", t: "s", seed: "int" },
    demo: { w: 130, h: 56, draw: (g, t) => {
      g.rect(0, 0, 130, 56, "B");
      figure(g, 34, 54, { pose: "press", look: { ...outfit(5, { era: "1980s", role: "buyer", kid: true }), hair: "K", skin: "2", coat: "P", coatShade: "q" }, t });
      figure(g, 96, 54, { pose: "press", look: { ...outfit(8, { era: "1980s", role: "buyer", kid: true }), hair: "d", skin: "3", coat: "C", coatShade: "i" }, t, contact: 0 });
    } } },
  { name: "people.figure lookDown paper", tags: ["people", "close", "60px", "paper"], params: { pose: "lookDown", paper: "0-1 (hand from pocket to chest)", look: "outfit", faceShadow: "bool", t: "s" },
    demo: { w: 170, h: 66, draw: (g, t) => {
      g.rect(0, 0, 170, 66, "u");
      [0, 0.5, 1].forEach((p, i) => figure(g, 26 + i * 56, 64, { pose: "lookDown", paper: i === 2 ? Math.min(1, t) : p, look: outfit(3, { role: "worker", era: "1980s" }), t, faceShadow: false }));
    } } },
  { name: "people.band", tags: ["people", "crowd", "band", "music", "brass", "tiny"], params: { count: "n", perRow: "n", pitch: "px", rowPitch: "px", t: "s", seed: "int", bpm: "n", march: "bool", coat: "key", trim: "key", kinds: "[trumpet|trombone|tuba|drum|cymbals]", facing: "1|-1" },
    demo: { w: 90, h: 40, draw: (g, t) => { g.rect(0, 0, 90, 40, "f"); band(g, 8, 10, { t, count: 10, perRow: 5, pitch: 15, rowPitch: 13 }); } } },
);

// ---------------------------------------------------------------------------
// Figurines (added 2026-11; general): small painted toy figures on an oval
// enamel base, for model worlds where people are pieces, not portraits.
// Plan: a peg-doll silhouette (round head, tapered coat, short legs, arms at
// the sides) on a 7x2 base; 12 px at scale 1 (room scale), 6 px at 0.5
// (wide), 24 / 48 px at 2 / 4 (close-ups). Toy palette by default: plum,
// cream, peach, lilac, grey and walnut coats; data and accent keys never
// appear unless the caller passes them in `look`. Idle: a 1 px weight
// shift every few seconds; sliding on the base rocks it 1 px by distance.

const FIG_COATS = [["u", "n"], ["b", "w"], ["T", "Q"], ["p", "q"], ["m", "c"], ["D", "d"], ["W", "w"], ["P", "q"]];
const FIG_PANTS = [["a", "K"], ["c", "a"], ["q", "a"], ["d", "K"]];
const FIG_HAIR = ["K", "d", "D", "w", "a"];
const FIG_HATS = [["a", "K"], ["c", "a"], ["d", "K"], ["q", "a"], ["D", "d"]];
const FIG_SHADE = { 1: "2", 2: "3", 3: "4", 4: "K", b: "w", W: "w", u: "n", T: "Q", p: "q", m: "c", D: "d", P: "q", a: "K", c: "a", q: "a", d: "K" };

/**
 * A figurine's look from a seed: { coat, coatShade, pants, pantsShade, skin,
 * hair, hat, hatShade, hatKind ("none" | "fedora" | "cloche"), long }.
 * era "1930s" gives hats and long coats; kind "president" is one fixed
 * template (dark suit, cream shirt, unpainted enamel head, no hat) that
 * ignores the seed, so every president figure is identical. exclude: keys
 * to keep off the figure (a pair using one is swapped for a safe one).
 */
export function figurineLook(seed = 1, { era = "modern", kind = "voter", exclude = null } = {}) {
  if (kind === "president") {
    return { coat: "a", coatShade: "K", pants: "a", pantsShade: "K", skin: "b", hair: "a", hat: null, hatShade: null, hatKind: "none", long: false, shirt: "W", tie: "q" };
  }
  const r = rng(seed * 6007 + (era === "1930s" ? 31 : 0) + (kind === "page" ? 17 : 0));
  const ex = new Set(exclude || []);
  const okPair = (list) => {
    const l = list.filter(([a, b]) => !ex.has(a) && !ex.has(b));
    return l.length ? l[Math.floor(r() * l.length)] : list[0];
  };
  const okKey = (list) => {
    const l = list.filter((k) => !ex.has(k));
    return l.length ? l[Math.floor(r() * l.length)] : list[0];
  };
  const coat = kind === "page" ? ["a", "K"] : okPair(FIG_COATS);
  const pants = okPair(FIG_PANTS);
  const hat = okPair(FIG_HATS);
  const skin = SKINS[Math.floor(r() * SKINS.length)];
  const hair = okKey(FIG_HAIR);
  const hatRoll = r();
  const hatKind = era === "1930s" ? (hatRoll < 0.62 ? "fedora" : "cloche") : kind === "page" ? "none" : hatRoll < 0.1 ? "cloche" : "none";
  return { coat: coat[0], coatShade: coat[1], pants: pants[0], pantsShade: pants[1], skin, hair, hat: hat[0], hatShade: hat[1], hatKind, long: era === "1930s", shirt: kind === "page" ? "W" : null, tie: null };
}

const figKey = (lk) => [lk.coat, lk.coatShade, lk.pants, lk.pantsShade, lk.skin, lk.hair, lk.hat, lk.hatShade, lk.hatKind, lk.long ? 1 : 0, lk.shirt, lk.tie].join("");

// The figurine sprite on a grid of 12 * k rows; (ox, oy) = base centre bottom.
const buildFigurine = memo((k, lk, pose, facing, shift, lean, item, itemKey, baseKey, baseShade) => {
  const u = (v) => v * k;
  const W = Math.ceil(u(12)) + 4;
  const H = Math.ceil(u(13)) + 2;
  const ox = Math.floor(W / 2);
  const oy = H - 1;
  const G = grid(W, H);
  const X = (v) => ox + u(v) * facing;
  const Y = (v) => oy - u(12 - v);
  const outline = { outline: true };
  const sk = (key) => FIG_SHADE[key] || "K";
  // base: an oval enamel puck, lit on its top face
  paintEllipse(G, ox, Y(11.1), u(3.6), Math.max(1.2, u(1)), { fill: baseKey, shade: baseShade, light: "W" }, outline);
  const bx = shift + lean; // body offset in px (weight shift, slide lean)
  const BX = (v) => X(v) + bx;
  // legs
  const legTop = lk.long ? 9 : 7.6;
  for (const s of [-1, 1]) {
    paintPoly(G, [[BX(s * 0.35) - u(0.55), Y(legTop)], [BX(s * 0.35) + u(0.55) + (k >= 2 ? 0 : 0), Y(legTop)], [BX(s * 0.35) + u(0.55), Y(10.6)], [BX(s * 0.35) - u(0.55), Y(10.6)]].map(([a, b]) => [Math.min(a, a), b]), { fill: lk.pants, shade: lk.pantsShade }, outline);
  }
  // coat: a tapered body, longer in the 1930s
  const hem = lk.long ? 9.4 : 8;
  const body = [[BX(-1.75), Y(4.3)], [BX(1.75), Y(4.3)], [BX(2.15), Y(hem)], [BX(-2.15), Y(hem)]];
  paintPoly(G, body, { fill: lk.coat, shade: lk.coatShade, light: lk.coat }, outline);
  // shoulders rounded
  paintEllipse(G, BX(0) + 0.0, Y(4.6), u(1.9), u(0.8), { fill: lk.coat }, outline);
  // shirt front / tie (pages and the president template)
  if (lk.shirt && k >= 1) {
    paintPoly(G, [[BX(-0.45), Y(4.1)], [BX(0.45), Y(4.1)], [BX(0.1), Y(6.2)], [BX(-0.1), Y(6.2)]], { fill: lk.shirt }, { outline: false });
    if (lk.tie && k >= 2) paintPoly(G, [[BX(-0.15), Y(4.4)], [BX(0.15), Y(4.4)], [BX(0.1), Y(5.9)], [BX(-0.1), Y(5.9)]], { fill: lk.tie }, { outline: false });
  }
  // arms: down at the sides, or forward to the hands (carry, drop, reach)
  const hands = [];
  const arm = (s, ang, len) => {
    paintLimb(G, BX(s * 1.75), Y(4.6), ang, u(len), Math.max(0.7, u(0.55)), { fill: lk.coat, shade: lk.coatShade }, outline);
    const a = (ang * Math.PI) / 180;
    hands.push([BX(s * 1.75) + Math.cos(a) * u(len), Y(4.6) + Math.sin(a) * u(len)]);
  };
  const fwd = facing > 0 ? 0 : 180;
  if (pose === "carry") {
    arm(-facing, facing > 0 ? 50 : 130, 3.2);
    arm(facing, fwd + (facing > 0 ? 35 : -35), 3.0);
  } else if (pose === "drop" || pose === "reach") {
    arm(-facing, facing > 0 ? 30 : 150, 3.3);
    arm(facing, fwd + (facing > 0 ? 12 : -12), 3.3);
  } else {
    arm(-1, 96, 3.3);
    arm(1, 84, 3.3);
  }
  // hands (skin dots)
  for (const [hx, hy] of hands) {
    paintEllipse(G, hx, hy, Math.max(0.6, u(0.5)), Math.max(0.6, u(0.5)), { fill: lk.skin, shade: k >= 2 ? sk(lk.skin) : null }, k >= 2 ? outline : { outline: false });
  }
  // head: a round enamel ball, hair cap or hat; no face (figures never emote)
  const hx = BX(0);
  const hy = Y(2.3);
  const hr = u(1.6);
  const inHead = paintEllipse(G, hx, hy, hr, hr, { fill: lk.skin, shade: sk(lk.skin), light: lk.skin }, outline);
  if (lk.hatKind === "none" && lk.hair) {
    paintMask(G, (x, y) => inHead(x, y) && y + 0.5 < hy - u(0.15) + (x + 0.5 - hx) * -facing * 0.25, () => lk.hair, { outline: false });
  }
  if (lk.hatKind === "fedora") {
    paintPoly(G, [[hx - u(1.25), Y(0.35)], [hx + u(1.25), Y(0.35)], [hx + u(1.35), Y(1.6)], [hx - u(1.35), Y(1.6)]], { fill: lk.hat, shade: lk.hatShade }, outline);
    paintPoly(G, [[hx - u(2.3), Y(1.35)], [hx + u(2.3), Y(1.35)], [hx + u(2.3), Y(1.95)], [hx - u(2.3), Y(1.95)]], { fill: lk.hat, shade: lk.hatShade }, outline);
  } else if (lk.hatKind === "cloche") {
    paintEllipse(G, hx, Y(1.5), u(1.85), u(1.25), { fill: lk.hat, shade: lk.hatShade, light: lk.hat }, outline);
  }
  if (k >= 2) {
    // enamel glint on the head and a painted seam on the coat
    const gx = Math.round(hx - u(0.7) * facing - 0.5);
    const gy = Math.round(hy - u(0.6) - 0.5);
    if (G[gy] && G[gy][gx] && G[gy][gx] !== "." && G[gy][gx] !== "K" && lk.hatKind === "none") G[gy][gx] = "W";
    for (let yy = Math.round(Y(5)); yy < Math.round(Y(hem)) - 1; yy++) {
      const xx = Math.round(BX(0.15) - 0.5);
      if (G[yy] && G[yy][xx] === lk.coat) G[yy][xx] = lk.coatShade;
    }
  }
  return { rows: rows(G), ox, oy, hands };
});

// Tiny 6 px figurine (wide scale): no outline, base, coat, head.
function tinyFigurine(g, x, y, lk, { baseKey, shift }) {
  const X = Math.round(x) - 2;
  const Y = Math.round(y) - 5;
  g.rect(X, Y + 5, 5, 1, baseKey);
  g.rect(X + 1 + shift, Y + 2, 3, 2, lk.coat);
  g.px(X + 3 + shift, Y + 3, lk.coatShade);
  g.px(X + 2 + shift, Y + 4, lk.long ? lk.coat : lk.pants);
  g.px(X + 2 + shift, Y + 1, lk.skin);
  g.px(X + 2 + shift, Y, lk.hatKind === "none" ? lk.hair : lk.hat);
  if (lk.hatKind === "fedora") g.rect(X + 1 + shift, Y + 1, 3, 1, lk.hat), g.px(X + 2 + shift, Y + 1, lk.skin);
}

// Carried items, drawn at the hands (scale k).
function figItem(g, hx, hy, k, item, key, facing, t, drop) {
  const u = (v) => Math.max(1, Math.round(v * k));
  const x = Math.round(hx);
  const y = Math.round(hy) + Math.round(drop);
  if (item === "weight") {
    const w = u(2.4);
    const h = u(1.8);
    g.rect(x - Math.floor(w / 2) - 1, y - 1, w + 2, h + 2, "K");
    g.rect(x - Math.floor(w / 2), y, w, h, key || "m");
    g.rect(x - Math.floor(w / 2), y, w, 1, k >= 2 ? "W" : key || "m");
    g.rect(x - Math.floor(u(0.8) / 2), y - 1 - u(0.6), u(0.8), u(0.6), "K");
  } else if (item === "desk") {
    const w = u(6);
    const h = u(3.2);
    const top = y - u(1.4);
    g.rect(x - Math.floor(w / 2) - 1, top - 1, w + 2, u(1) + 2, "K");
    g.rect(x - Math.floor(w / 2), top, w, u(1), key || "D");
    g.rect(x - Math.floor(w / 2), top, w, 1, "y");
    for (const s of [-1, 1]) g.rect(x + s * (Math.floor(w / 2) - u(0.6)) - (s > 0 ? u(0.5) : 0), top + u(1), u(0.5), h - u(1), "d");
    g.rect(x - Math.floor(w / 2) + u(0.6), top + u(1), w - u(1.2), u(1), "d");
  } else if (item === "ballot" || item === "paper") {
    const w = u(1.8);
    const h = u(2.4);
    g.rect(x - Math.floor(w / 2) - 1, y - h, w + 2, h + 2, "K");
    g.rect(x - Math.floor(w / 2), y - h + 1, w, h, "W");
    if (k >= 2) for (let i = 1; i < h - 1; i += 2) g.rect(x - Math.floor(w / 2) + 1, y - h + 1 + i, w - 2, 1, "w");
  } else if (item === "lamp") {
    const n = step(t, 10);
    g.opacity(0.25).ellipse(x + u(1.2) * facing, y, u(3), u(2), "l");
    g.rect(x - u(0.8), y - u(0.6), u(1.6), u(1.4), "K");
    g.rect(x - u(0.5) + facing, y - u(0.3), u(1), u(0.8), n % 23 === 0 ? "y" : "Y");
  }
}

/**
 * A small painted toy figurine standing on an oval enamel base; (x, y) is
 * the centre of the base's bottom edge. 12 px tall at scale 1 (room scale),
 * 6 px at scale 0.5 (a wide), 24 / 48 px at 2 / 4. kind "voter" (seeded toy
 * colours), "page" (dark jacket, shirt front) or "president" (one fixed
 * template for every president: dark suit, unpainted enamel head, nothing
 * that could be a likeness). era "modern" | "1930s" (hats, long coats).
 * pose "stand" | "carry" | "drop" | "reach"; carry: null | "weight" |
 * "desk" | "ballot" | "lamp" (or { item, key }: e.g. a weight in a data
 * colour); drop 0-1 lets the carried item fall `fall` px below the hands.
 * slide: px travelled on the base (rocks it 1 px by distance and leans
 * into the move); dir: the slide direction (1 / -1). Idle: a 1 px weight
 * shift every few seconds, seeded. No face: figurines never emote.
 * Returns { hands: [[x, y], ...], top: y of the head }.
 */
export function figurine(g, x, y, {
  seed = 1, scale = 1, kind = "voter", era = "modern", look = null, pose = "stand", carry = null, drop = 0, fall = null,
  slide = null, dir = 1, facing = 1, t = 0, exclude = null, base = "b", baseShade = "w", idle = true,
} = {}) {
  const lk = look || figurineLook(seed, { era, kind, exclude });
  const k = scale;
  const sw = step(t, 2);
  const shift = idle && slide == null && k >= 1 ? (hash(seed, Math.floor((sw + Math.floor(hash(seed, 9) * 7)) / 5), 4) < 0.35 ? 1 : 0) : 0;
  let lean = 0;
  let rock = 0;
  if (slide != null && slide !== 0) {
    lean = k >= 2 ? dir : 0;
    rock = Math.floor(Math.abs(slide) / Math.max(2, 3 * k)) % 2;
  }
  if (k < 1) {
    tinyFigurine(g, x, y - rock, lk, { baseKey: base, shift });
    return { hands: [[Math.round(x), Math.round(y) - 3]], top: Math.round(y) - 6 };
  }
  const item = carry && typeof carry === "object" ? carry.item : carry;
  const itemKey = carry && typeof carry === "object" ? carry.key : null;
  const p = item && pose === "stand" ? "carry" : pose;
  const spr = buildFigurine(`${k}:${figKey(lk)}:${p}:${facing}:${shift}:${lean}:${base}${baseShade}`, k, lk, p, facing, shift, lean, item, itemKey, base, baseShade);
  const left = Math.round(x) - spr.ox;
  const top = Math.round(y) - spr.oy - rock;
  g.sprite(spr.rows, left, top);
  const hands = spr.hands.map(([hx, hy]) => [left + hx, top + hy]);
  if (item) {
    const hx = (hands[0][0] + hands[1][0]) / 2;
    const hy = Math.max(hands[0][1], hands[1][1]);
    const fl = fall ?? 10 * k;
    const d = Math.max(0, Math.min(1, drop));
    figItem(g, hx, hy + (item === "desk" ? 0 : -k * 0.5), k, item, itemKey, facing, t, d * d * fl);
  }
  return { hands, top: top + Math.round(spr.oy - 12 * k) };
}

meta.push(
  { name: "people.figurine", tags: ["people", "toy", "figurine", "model", "neutral"], params: { seed: "int", scale: "0.5 | 1 | 2 | 4 (6 / 12 / 24 / 48 px)", kind: "voter | page | president (one fixed template)", era: "modern | 1930s", look: "figurineLook()", pose: "stand | carry | drop | reach", carry: "weight | desk | ballot | lamp | { item, key }", drop: "0-1", slide: "px travelled", dir: "1 | -1", facing: "1 | -1", exclude: "keys", t: "s" },
    demo: { w: 220, h: 64, draw: (g, t) => {
      g.rect(0, 0, 220, 64, "u");
      for (let i = 0; i < 10; i++) figurine(g, 6 + i * 6, 12, { seed: i + 1, scale: 0.5, t, era: i % 3 ? "modern" : "1930s" });
      for (let i = 0; i < 5; i++) figurine(g, 10 + i * 12, 34, { seed: i + 2, t, era: i % 2 ? "1930s" : "modern" });
      figurine(g, 10, 60, { kind: "page", t, carry: "lamp" });
      figurine(g, 26, 60, { seed: 4, t, carry: { item: "weight", key: "m" } });
      figurine(g, 42, 60, { seed: 6, t, slide: t * 24, dir: 1 });
      figurine(g, 82, 60, { seed: 3, scale: 2, era: "1930s", t });
      figurine(g, 108, 60, { kind: "president", scale: 2, t });
      figurine(g, 136, 60, { kind: "page", scale: 2, carry: "desk", t });
      figurine(g, 186, 60, { seed: 5, scale: 4, pose: "drop", carry: { item: "weight", key: "m" }, drop: Math.max(0, (t % 1.5) - 0.6), fall: 14, facing: -1, t });
    } } },
);

// people.notable: a likeness figure from a look spec on one shared template at
// three scales (hero 56 px, bust 40x48, street 22 px). Lives in notable.js;
// appended 2026-11-06 (midterms v2). Specs are film data; the kit names no one.
import { notable, notableLook, NOTABLE_POSES, NOTABLE_SCALES, meta as notableMeta } from "./notable.js";
export { notable, notableLook, NOTABLE_POSES, NOTABLE_SCALES };
meta.push(...notableMeta);
