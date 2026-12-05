// people.notable: a likeness figure drawn from a look spec on ONE shared
// template, at three scales. Built for respectful, equal pixel likenesses of
// real public figures (a film keeps the named specs; the kit never names
// anyone) and for any generic suited figure (an anchor, an official).
//
// Scales (logical px; light from the upper left, shade on screen right):
//   hero   56 px tall front view (head 10 px wide + ears, 12 px crown to chin)
//   bust   40x48 portrait (head 16 px wide + ears), for frames and thumbnails
//   street 22 px tall (head 6x6), for crowds
//
// The template is fixed: head size, eye line, ears, mouth row, neck and
// shoulder line are the same for every spec. A spec changes only layers:
// hair (shape, keys, part side, strands, temples), facial hair, glasses, hat,
// skin keys, build (shoulders only: slim / medium / broad), jaw (oval / round /
// long, within 1 px), suit (cut, keys, jacket open, cape), collar, tie, shirt,
// a lapel pin, a pocket square and a rosette (keys come from the film).
// No height parameter, no exaggeration options: equality is built in.
//
// Implementation: each pose/frame/shape is memoised as a grid of ROLE
// characters; colours are resolved per call from the spec, so recolouring
// never rebuilds a sprite.

import { grid, memo } from "./sprites.js";
import { step } from "../runtime/clock.js";
import { hash } from "../runtime/rng.js";

// ---------------------------------------------------------------------------
// Look specs

/** Defaults: a generic suited figure in kit keys. */
const BASE_LOOK = {
  skin: ["1", "2"],
  mouth: null, // null = the skin shade key
  hair: { shape: "short", keys: ["d", "K"], part: "left", strand: null, temples: null },
  brows: null, // null = the hair shade key
  facial: "none", // "none" | "chinCurtain" | "moustache"
  glasses: "none", // "none" | "round" | "pinceNez" | "aviator"
  glassKeys: { rim: "m", lens: "a", glint: "W" },
  hat: "none", // "none" | "stovepipe"
  hatKeys: ["a", "K", "c"], // body, shade, band
  build: "medium", // "slim" | "medium" | "broad"
  jaw: "oval", // "oval" | "round" | "long"
  suit: { keys: ["c", "a"], cut: "single", jacket: "buttoned", cape: null },
  collar: "normal", // "normal" | "wing"
  tie: { style: "long", key: "m", pattern: "plain", patternKey: null }, // style "long" | "slim" | "bow" | "none"; pattern "plain" | "dots"
  shirt: ["W", "b"],
  pin: null, // key of a small lapel pin above the rosette
  pocketSquare: null, // key
  rosette: null, // [fill, shade] party keys from the film
  shoes: ["K", "c"],
  seed: 1,
};

/** Merge a partial spec over the defaults (nested hair / suit / tie merge too). */
export function notableLook(spec = {}) {
  const s = spec && spec.__notable ? spec : null;
  if (s) return s;
  const out = { ...BASE_LOOK, ...spec };
  out.hair = { ...BASE_LOOK.hair, ...(spec.hair || {}) };
  out.suit = { ...BASE_LOOK.suit, ...(spec.suit || {}) };
  out.tie = { ...BASE_LOOK.tie, ...(spec.tie || {}) };
  out.glassKeys = { ...BASE_LOOK.glassKeys, ...(spec.glassKeys || {}) };
  Object.defineProperty(out, "__notable", { value: true });
  return out;
}

/** The parts of a spec that change the sprite's shape (not its colours). */
function shapeKey(L) {
  return [
    L.hair.shape, L.hair.part, L.hair.strand ? 1 : 0, L.hair.temples ? 1 : 0,
    L.facial, L.glasses, L.hat, L.build, L.jaw,
    L.suit.cut, L.suit.jacket, L.suit.cape ? 1 : 0, L.collar,
    L.tie.style, L.tie.pattern, L.pin ? 1 : 0, L.pocketSquare ? 1 : 0, L.rosette ? 1 : 0,
  ].join(",");
}

/** Role character -> palette key for one look (plus call options). */
function roleMap(L, { rim = null, itemKeys = null } = {}) {
  const hs = L.hair.keys;
  const cape = L.suit.cape || L.suit.keys;
  const ros = L.rosette || ["Y", "y"];
  const card = itemKeys || ["W", "b"];
  return {
    K: "K",
    E: "K",
    A: L.skin[0],
    a: L.skin[1],
    M: L.mouth || L.skin[1],
    B: L.brows || hs[1],
    H: hs[0],
    h: hs[1],
    p: L.hair.strand || hs[1],
    g: L.hair.temples || hs[0],
    r: "l", // lit crown rim (bald crowns)
    S: L.suit.keys[0],
    s: L.suit.keys[1],
    V: cape[0],
    v: cape[1],
    W: L.shirt[0],
    w: L.shirt[1],
    T: L.tie.key,
    t: L.tie.patternKey || L.suit.keys[1],
    P: ros[0],
    q: ros[1],
    F: L.pin || "y",
    G: L.glassKeys.rim,
    L: L.glassKeys.lens,
    l: L.glassKeys.glint,
    Z: L.hatKeys[0],
    z: L.hatKeys[1],
    b: L.hatKeys[2] || L.hatKeys[1],
    N: L.shoes[0],
    n: L.shoes[1],
    C: card[0],
    c: card[1],
    D: "D",
    d: "d",
    X: rim || "l",
    m: "m",
  };
}

/** Draw a role grid at (left, top) through a role map (run-length rects). */
function blit(g, G, left, top, map) {
  for (let r = 0; r < G.length; r++) {
    const row = G[r];
    let c = 0;
    while (c < row.length) {
      const k = row[c];
      let e = c + 1;
      while (e < row.length && row[e] === k) e++;
      if (k !== ".") g.rect(left + c, top + r, e - c, 1, map[k] || k);
      c = e;
    }
  }
}

// ---------------------------------------------------------------------------
// Grid helpers (figure space: x relative to the centre line, which runs
// between column x = -1 and x = 0; y = figure row from the crown).

function canvas(W, H, C, TOP) {
  const G = grid(W, H);
  const inG = (x, y) => y + TOP >= 0 && y + TOP < H && x + C >= 0 && x + C < W;
  const api = {
    G,
    get: (x, y) => (inG(x, y) ? G[y + TOP][x + C] : "."),
    set: (x, y, v) => {
      if (inG(x, y)) G[y + TOP][x + C] = v;
    },
    /** Fill cells where inside(x, y); sep inks the 4-neighbour border (over anything). */
    fill(inside, colorAt, { sep = false, only = null } = {}) {
      const x0 = -C;
      const x1 = W - C;
      const y0 = -TOP;
      const y1 = H - TOP;
      if (sep) {
        for (let y = y0; y < y1; y++)
          for (let x = x0; x < x1; x++) {
            if (inside(x, y)) continue;
            if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) api.set(x, y, "K");
          }
      }
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) if (inside(x, y) && (!only || only(api.get(x, y)))) api.set(x, y, colorAt(x, y));
    },
    /** Final silhouette: ink every empty cell next to a filled, non-ink cell. */
    outline() {
      const marks = [];
      for (let Y = 0; Y < H; Y++)
        for (let X = 0; X < W; X++) {
          if (G[Y][X] !== ".") continue;
          const n = (xx, yy) => yy >= 0 && yy < H && xx >= 0 && xx < W && G[yy][xx] !== "." && G[yy][xx] !== "K";
          if (n(X - 1, Y) || n(X + 1, Y) || n(X, Y - 1) || n(X, Y + 1)) marks.push([X, Y]);
        }
      for (const [X, Y] of marks) G[Y][X] = "K";
    },
    /** Lit rim: filled cells on the upper-left silhouette edge take role X. */
    rim(roles = null) {
      const marks = [];
      for (let Y = 1; Y < H; Y++)
        for (let X = 1; X < W; X++) {
          const v = G[Y][X];
          if (v === "." || v === "K" || v === "E") continue;
          if (roles && !roles.includes(v)) continue;
          const out = (xx, yy) => G[yy][xx] === "." || (G[yy][xx] === "K" && (G[yy][xx - 1] === "." || G[yy - 1][xx] === "." || xx === 0));
          if (out(X - 1, Y) || out(X, Y - 1)) marks.push([X, Y]);
        }
      for (const [X, Y] of marks) G[Y][X] = "X";
    },
  };
  return api;
}

/** A limb (rotated ellipse) from (sx, sy) toward ang (deg; 0 right, 90 down). */
function limb(sx, sy, ang, len, halfW) {
  const a = (ang * Math.PI) / 180;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const h = len / 2;
  const cx = sx + dx * h;
  const cy = sy + dy * h;
  return {
    end: [sx + dx * len, sy + dy * len],
    inside(x, y) {
      const px = x + 0.5 - cx;
      const py = y + 0.5 - cy;
      const u = px * dx + py * dy;
      const v = -px * dy + py * dx;
      return (u / (h + 0.6)) ** 2 + (v / halfW) ** 2 <= 1;
    },
  };
}

/** Stamp rows of hair roles onto the head; origin (ox, oy) in figure space. */
function stamp(cv, rowsArr, ox, oy, mirror, W) {
  for (let j = 0; j < rowsArr.length; j++) {
    const s = rowsArr[j];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === ".") continue;
      const x = mirror ? ox + (W - 1 - i) : ox + i;
      cv.set(x, oy + j, ch);
    }
  }
}

/** Where the hair crosses the centre of a crown row, hair covers that whole head row (no skin specks at the crown edge). */
function coverCrown(cv, ys, x0, x1) {
  const isHair = (v) => v === "H" || v === "p" || v === "h";
  for (const y of ys) {
    if (!isHair(cv.get(-1, y)) || !isHair(cv.get(0, y))) continue;
    for (let x = x0; x <= x1; x++) {
      const v = cv.get(x, y);
      if (v === "A" || v === "a") cv.set(x, y, "H");
    }
  }
}

// ---------------------------------------------------------------------------
// HERO (56 px). Head columns x = -5..4 (10 px), crown row 1, chin row 12.
// Hair stamps: 14 columns (x = -7..6), rows from y = -3. Roles: H hair, p part
// or strand line, g temple, A bare skin, r crown rim. Authored with the part
// on the viewer's left; `part: "right"` mirrors.

const HERO_HAIR = {
  // Short, side-parted, slightly receding temples (no volume).
  short: [
    "..............",
    "..............",
    "..............",
    "..............",
    "....HHpHHH....",
    "...HHHpHHHH...",
    "..H........H..",
    "..H........H..",
  ],
  // Close-cropped tight cap, squared hairline, temples (no volume).
  cropped: [
    "..............",
    "..............",
    "..............",
    "..............",
    "....HHHHHH....",
    "...HHHHHHHH...",
    "..gH......Hg..",
    "..g........g..",
  ],
  // Neatly parted and combed back, 1 px of volume.
  combed: [
    "..............",
    "..............",
    "....HHHHHH....",
    "...HpHHHHHH...",
    "..HHpHHHHHHH..",
    "..HH......HH..",
    "..H........H..",
  ],
  // Combed straight back from a high forehead, no part, 1 px of volume.
  back: [
    "..............",
    "..............",
    "....HHHHHH....",
    "...HHpHHpHH...",
    "..HHHHHHHHHH..",
    "..HH......HH..",
    "..H........H..",
  ],
  // Thick and full, side-parted, swept back, 2 px of volume, 1 px wider.
  full: [
    "..............",
    "..............",
    "...HHpHHHHH...",
    "..HHHHpHHHHH..",
    ".HHHHHpHHHHHH.",
    ".HHH......HHH.",
    ".HH........HH.",
    ".H..........H.",
  ],
  // Pompadour: rises 2 px at the front, a wave swept up and back.
  pompadour: [
    "..............",
    "..............",
    "....HHHHHHH...",
    "...HHHppHHHH..",
    "..HHHpHHHHHH..",
    "..HHH.....HH..",
    "..H........H..",
  ],
  // Thick side-parted front swept across, forelock over the far brow.
  forelock: [
    "..............",
    "..............",
    "...HHHHHH.....",
    "..HpHHHHHHH...",
    "..HHpHHHHHHHH.",
    "..HHH..HHHHHH.",
    "..H......HHHH.",
  ],
  // Swept back with volume at the front and over the crown (2 px).
  swept: [
    "..............",
    "..............",
    "...HHHHHHHHH..",
    "..HHHppHHHHHH.",
    ".HHHHHHpHHHHH.",
    ".HHHHHH...HHH.",
    ".HH........HH.",
  ],
  // Thin, swept back, receding 2 px at the temples.
  thin: [
    "..............",
    "..............",
    ".....HHHH.....",
    "....HHHHHH....",
    "....HHHHHH....",
    "..H........H..",
    "..H........H..",
  ],
  // Bald crown, a light fringe above the ears and round the back.
  fringe: [
    "..............",
    "..............",
    "..............",
    "..............",
    "....rA........",
    "...rA.........",
    ".HH........HH.",
    ".HH........HH.",
  ],
  // Balding crown, hair at the sides (2 px).
  balding: [
    "..............",
    "..............",
    "..............",
    "..............",
    "....rA........",
    "...rA.........",
    "..HH......HH..",
    ".HHH......HHH.",
    ".HH........HH.",
  ],
  // Dark and unruly, side part, full over the ears.
  unruly: [
    "..............",
    "..............",
    "...HHHHHHHH...",
    "..HpHHHHHHHH..",
    ".HHHpHHHHHHHH.",
    ".HHHH.....HHH.",
    ".HHH.......HH.",
    ".HH........HH.",
    ".HH........HH.",
    ".HH........HH.",
    "..H........H..",
  ],
  // Bald (no hair at all), with the lit rim.
  bald: [
    "..............",
    "..............",
    "..............",
    "..............",
    "....rA........",
    "...rA.........",
  ],
};

/** Head silhouette half-insets for rows 1..13 by jaw. */
const HERO_JAW = {
  oval: { 1: 2, 2: 1, 10: 1, 11: 2, 12: 3 },
  round: { 1: 2, 2: 1, 10: 0, 11: 1, 12: 2 },
  long: { 1: 2, 2: 1, 10: 1, 11: 2, 12: 3, 13: 4 },
};
const HERO_SHOULDER = { slim: 8, medium: 9, broad: 10 };

// Arm chains (screen-left arm; the right arm mirrors): [upper angle, len], [fore angle, len], hand.
const HERO_ARMS = {
  down: [[96, 9], [91, 8], "fist"],
  swingA: [[92, 9], [86, 8], "fist"],
  swingB: [[101, 9], [97, 8], "fist"],
  collar: [[102, 7], [-52, 7], "fist"],
  over: [[-104, 9.5], [-76, 9], "fist"],
  card: [[100, 8], [28, 4], "fist"],
  fold: [[100, 7], [-6, 9], "fist"],
  foldUnder: [[100, 7], [4, 9], "fist"],
  desk: [[98, 7], [62, 6], "fist"],
  shrug: [[104, 7], [-138, 5], "palm"],
  waveA: [[-150, 8], [-102, 7], "palm"],
  waveB: [[-150, 8], [-80, 7], "palm"],
};

/** Hero pose state -> parameters (resolved from pose, u, t, travel). */
function heroState(pose, u, t, travel, seed, dir) {
  const st = { pose, armL: "down", armR: "down", legs: "stand", bodyDy: 0, headDy: 0, featDy: 0, blink: false, item: null, collar: false, seated: false, lean: 0 };
  // Breathing: 1 px on a 3 s cycle (seeded phase), on steps.
  const breathe = () => (((step(t, 10) + Math.floor(hash(seed, 11) * 30)) % 30) < 12 ? -1 : 0);
  switch (pose) {
    case "walk": {
      const f = ((Math.floor(travel / 3) % 4) + 4) % 4;
      st.legs = dir < 0 ? ["strideL0", "strideL1", "strideL2", "strideL1"][f] : ["strideR0", "strideR1", "strideR2", "strideR1"][f];
      st.bodyDy = f % 2 ? -1 : 0;
      st.armL = f < 2 ? "swingA" : "swingB";
      st.armR = f < 2 ? "swingB" : "swingA";
      break;
    }
    case "wave": {
      st.armL = cycleOf(t, 2, 8) ? "waveB" : "waveA";
      st.bodyDy = breathe();
      break;
    }
    case "lookUp":
      st.featDy = -1;
      st.headDy = 0;
      break;
    case "collarUp":
      st.armL = st.armR = "collar";
      st.collar = true;
      st.bodyDy = -1;
      st.featDy = -1;
      break;
    case "hatOver":
    case "shelter":
      st.armL = st.armR = "over";
      st.item = "over";
      st.featDy = -1;
      break;
    case "headTip":
    case "nod": {
      const ph = u == null ? (step(t, 10) % 16) / 16 : u;
      st.headDy = ph > 0.3 && ph < 0.6 ? 1 : 0;
      st.bodyDy = 0;
      break;
    }
    case "sigh": {
      const ph = u == null ? (step(t, 10) % 20) / 20 : u;
      const down = ph > 0.35 && ph < 0.75;
      st.bodyDy = down ? 1 : ph > 0.15 && ph <= 0.35 ? -1 : 0;
      st.blink = down;
      break;
    }
    case "shrug":
      st.armL = st.armR = "shrug";
      st.bodyDy = -1;
      break;
    case "holdCard":
      st.armL = st.armR = "card";
      st.item = "card";
      st.bodyDy = breathe();
      break;
    case "foldArms":
      st.armL = "fold";
      st.armR = "foldUnder";
      st.bodyDy = breathe();
      break;
    case "stepOut": {
      const ph = u == null ? (step(t, 10) % 12) / 12 : Math.max(0, Math.min(1, u));
      if (ph < 0.2) st.lean = -1;
      else if (ph < 0.5) st.legs = "liftL", st.bodyDy = -1;
      else if (ph < 0.8) st.legs = "liftR", st.bodyDy = -1;
      break;
    }
    case "sit":
      st.seated = true;
      st.legs = "sit";
      st.armL = st.armR = "desk";
      st.bodyDy = breathe();
      break;
    case "sitLookUp":
      st.seated = true;
      st.legs = "sit";
      st.armL = st.armR = "desk";
      st.featDy = -1;
      break;
    default:
      st.bodyDy = breathe();
  }
  return st;
}
const cycleOf = (t, n, rate) => ((step(t, rate) % n) + n) % n;

const SIT_DROP = 10;

const buildHero = memo((L, st) => {
  const W = 52;
  const H = 76;
  const C = 26;
  const TOP = 18;
  const cv = canvas(W, H, C, TOP);
  const { set, get, fill } = cv;
  const hw = HERO_SHOULDER[L.build] || 9;
  const sd = st.seated ? SIT_DROP : 0;
  const by = st.bodyDy + sd; // torso / arms offset
  const hy = by + st.headDy + st.lean; // head offset
  const fy = hy + st.featDy; // face features offset
  const jaw = HERO_JAW[L.jaw] || HERO_JAW.oval;
  const frock = L.suit.cut === "frock";
  const S = L.suit;

  // --- Legs ----------------------------------------------------------------
  const hip = 34 + by;
  if (st.legs === "sit") {
    // Seated, facing us: thighs toward the viewer (a short wide block), shins down.
    fill((x, y) => y >= hip && y <= hip + 3 && x >= -7 && x <= 6, (x, y) => (x >= 4 || y === hip + 3 ? "s" : "S"));
    fill((x, y) => y > hip + 3 && y <= 52 && ((x >= -6 && x <= -2) || (x >= 1 && x <= 5)), (x) => (x === -2 || x === 5 ? "s" : "S"));
    fill((x, y) => y >= 53 && y <= 55 && ((x >= -7 && x <= -2) || (x >= 1 && x <= 6)), (x, y) => (y === 53 && (x === -7 || x === 1) ? "n" : "N"));
  } else {
    const lift = { liftL: [3, 0], liftR: [0, 3] }[st.legs] || [0, 0];
    // Hips (joined), two legs with a 2 px gap, shoes.
    fill((x, y) => y >= hip && y <= 36 && x >= -7 && x <= 6, (x) => (x >= 4 ? "s" : "S"));
    if (st.legs.startsWith("stride")) {
      // Side stride under a front body: legs scissor (walk across the frame).
      const f = +st.legs.slice(-1);
      const sgn = st.legs[6] === "L" ? -1 : 1;
      const spread = [0, 2, 4][f];
      const legAt = (lx, y, off) => {
        const k = (y - 36) / 16;
        const cx = lx + off * k;
        return x0 => x0 >= Math.round(cx) - 2 && x0 <= Math.round(cx) + 2;
      };
      fill((x, y) => y > 36 && y <= 52 && (legAt(-3, y, -sgn * spread)(x) || legAt(2, y, sgn * spread)(x)), () => "S");
      for (const [lx, off] of [[-3, -sgn * spread], [2, sgn * spread]]) {
        const cx = Math.round(lx + off);
        fill((x, y) => y >= 53 && y <= 55 && x >= cx - 2 + (sgn > 0 ? 0 : -1) && x <= cx + 2 + (sgn > 0 ? 1 : 0), (x, y) => (y === 53 && x === cx - 2 ? "n" : "N"));
      }
    } else {
      fill((x, y) => y > 36 && y <= 52 - lift[0] && x >= -6 && x <= -2, (x) => (x === -2 ? "s" : "S"));
      fill((x, y) => y > 36 && y <= 52 - lift[1] && x >= 1 && x <= 5, (x) => (x === 5 ? "s" : "S"));
      fill((x, y) => y >= 53 - lift[0] && y <= 55 - lift[0] && x >= -7 && x <= -2, (x, y) => (y === 53 - lift[0] && x === -7 ? "n" : "N"));
      fill((x, y) => y >= 53 - lift[1] && y <= 55 - lift[1] && x >= 1 && x <= 6, (x, y) => (y === 53 - lift[1] && x === 1 ? "n" : "N"));
    }
    // The gap between the legs gets a shade line so the legs read apart.
    for (let y = 37; y <= 52; y++) if (get(-1, y) === "." && get(-2, y) !== "." && get(1, y) !== ".") set(-1, y, "K"), set(0, y, "K");
  }

  // --- Torso -----------------------------------------------------------------
  const top = 15 + by;
  const hem = (frock ? 39 : 33) + by - (st.seated && frock ? 4 : 0);
  const inset = (y) => (y === top ? 3 : y === top + 1 ? 1 : 0);
  const inTorso = (x, y) => {
    if (y < top || y > hem) return false;
    const i = inset(y);
    if (x < -hw + i || x > hw - 1 - i) return false;
    if (frock && y > 33 + by && x >= -1 && x <= 0) return false; // coat-tail split
    return true;
  };
  fill(inTorso, (x, y) => (x >= hw - 3 || y === hem ? "s" : "S"));
  // Shirt V and tie.
  const vRows = (y) => {
    const r = y - top;
    if (S.jacket === "open") return r >= 0 && y <= 33 + by ? (r <= 2 ? [-2, 1] : [-3, 2]) : null;
    if (r < 0) return null;
    if (r <= 2) return [-2, 1];
    if (r <= 6) return [-1, 0];
    return null;
  };
  for (let y = top; y <= top + 18; y++) {
    const v = vRows(y);
    if (!v) continue;
    for (let x = v[0]; x <= v[1]; x++) set(x, y, "W");
    // lapel line just outside the opening
    if (get(v[0] - 1, y) === "S" || get(v[0] - 1, y) === "s") set(v[0] - 1, y, "s");
    if (get(v[1] + 1, y) === "S" || get(v[1] + 1, y) === "s") set(v[1] + 1, y, "s");
  }
  // Lapel notches (a small step out at the third row).
  set(-4, top + 3, "s");
  set(3, top + 3, "s");
  const tieEnd = S.jacket === "open" ? 31 + by + 1 : top + 6;
  if (L.tie.style === "bow") {
    for (const [x, r] of [[-3, 0], [-2, 0], [1, 0], [2, 0], [-3, 1], [2, 1]]) set(x, top + r, "T");
    set(-1, top, "t");
    set(0, top, "t");
    set(-1, top + 1, "t");
    set(0, top + 1, "t");
    set(-2, top + 1, "W");
    set(1, top + 1, "W");
    // shirt front with one stud
    if (S.jacket !== "open") set(-1, top + 4, "w");
  } else if (L.tie.style !== "none") {
    for (let y = top; y <= tieEnd; y++) {
      set(-1, y, "T");
      set(0, y, y === top ? "T" : "t" === "t" && L.tie.pattern === "dots" && (y - top) % 2 === 1 ? "t" : "T");
      if (L.tie.pattern === "dots" && (y - top) % 2 === 0 && y > top) set(-1, y, "t");
    }
    if (L.tie.style !== "slim" && L.tie.pattern !== "dots") for (let y = top + 1; y <= tieEnd; y++) set(0, y, "t");
    if (L.tie.style === "slim") for (let y = top + 1; y <= tieEnd; y++) set(0, y, "T");
    if (S.jacket === "open") set(-1, tieEnd + 1, "W"), set(0, tieEnd + 1, "W");
  }
  // Collar: wing collar rises onto the neck.
  if (L.collar === "wing") {
    set(-3, top - 1, "W");
    set(2, top - 1, "W");
    set(-2, top - 1, "W");
    set(1, top - 1, "W");
  }
  // Buttons.
  if (S.cut === "double") for (const yy of [8, 12]) set(-3, top + yy, "m"), set(2, top + yy, "m");
  else if (S.jacket !== "open" && !frock) set(-1, top + 8, "s"), set(-1, top + 12, "s");
  if (frock) set(-1, top + 8, "s"), set(-1, top + 12, "s");
  // Pocket square, pin, rosette (on the man's left lapel: screen right).
  if (L.pocketSquare) set(4, top + 8, "W"), set(5, top + 8, "W");
  if (L.pin) set(3, top + 2, "F");
  if (L.rosette) {
    set(3, top + 4, "P");
    set(4, top + 4, "P");
    set(3, top + 5, "P");
    set(4, top + 5, "q");
    set(3, top + 6, "q");
  }
  // Cape: two navy panels over the shoulders to mid-thigh, open at the front.
  if (S.cape) {
    const cTop = top;
    const cBot = (st.seated ? 33 : 38) + by;
    const capeIn = (x, y) => {
      if (y < cTop || y > cBot) return false;
      const r = y - cTop;
      const spread = Math.floor(r / 6);
      const outer = hw + 1 + spread - (r === 0 ? 3 : r === 1 ? 1 : 0);
      const inner = r < 2 ? 3 : 4;
      return (x <= -inner && x >= -outer) || (x >= inner - 1 && x <= outer - 1);
    };
    fill(capeIn, (x, y) => (x >= hw - 2 || y === cBot ? "v" : "V"), { sep: true });
    // collar and clasp
    set(-3, top - 1, "V");
    set(2, top - 1, "V");
    set(-2, top + 1, "m");
    set(1, top + 1, "m");
    if (L.rosette) set(-5, top + 4, "."), set(5, top + 4, "P"), set(6, top + 4, "P"), set(5, top + 5, "P"), set(6, top + 5, "q"), set(5, top + 6, "q");
  }

  // --- Neck and head --------------------------------------------------------------
  fill((x, y) => y >= 13 + hy && y <= 14 + hy && x >= -2 && x <= 1 && get(x, y) === ".", () => "a");
  if (st.collar) {
    // turned-up collar points either side of the neck
    for (const [x, r] of [[-4, -1], [-3, -1], [-3, -2], [3, -1], [2, -1], [2, -2]]) set(x, top + r, S.cape ? "V" : "S");
  }
  const hidden = L.hat !== "none" && st.item !== "over" && !st.hatOff;
  const inHead = (x, y) => {
    const r = y - hy;
    const lastRow = L.jaw === "long" ? 13 : 12;
    if (r < 1 || r > lastRow) return false;
    const i = jaw[r] ?? 0;
    return x >= -5 + i && x <= 4 - i;
  };
  const inEar = (x, y) => (x === -6 || x === 5) && y - hy >= 5 && y - hy <= 8;
  fill(inHead, (x, y) => {
    const r = y - hy;
    const lastRow = L.jaw === "long" ? 13 : 12;
    const i = jaw[r] ?? 0;
    if (x === 4 - i && r >= 3) return "a";
    if (r === lastRow && x >= 0) return "a";
    return "A";
  }, { sep: true, only: (v) => v !== "W" || true });
  fill(inEar, (x) => (x < 0 ? "A" : "a"));
  // ink the ear's inner edge so the ears read as ears, not cheeks
  set(-6, 9 + hy, ".");
  set(5, 9 + hy, ".");

  // Features (template positions: brows row 4, eyes row 6, nose rows 7-8, mouth row 10).
  const brow = 4 + fy;
  const eye = 6 + fy;
  for (const x of [-4, -3, -2, 1, 2, 3]) set(x, brow, "B");
  const eyeAt = () => {
    if (st.blink) for (const x of [-3, -2, 1, 2]) set(x, eye + 1, "a");
    else for (const x of [-3, 2]) set(x, eye, "E"), set(x, eye + 1, "E");
  };
  eyeAt();
  set(0, 7 + fy, "a");
  set(0, 8 + fy, "a");
  set(-1, 8 + fy, "a");
  const mouth = 10 + fy;
  if (L.facial !== "moustache") {
    if (st.smile) {
      set(-2, mouth - 1, "M");
      set(1, mouth - 1, "M");
      set(-1, mouth, "M");
      set(0, mouth, "M");
    } else for (const x of [-2, -1, 0, 1]) set(x, mouth, "M");
  }
  // Facial hair.
  if (L.facial === "chinCurtain") {
    const last = L.jaw === "long" ? 13 : 12;
    for (let r = 7; r <= last + 1; r++) {
      const y = r + hy;
      for (let x = -6; x <= 5; x++) {
        if (!inHead(x, y) && !(r === last + 1 && x >= -2 && x <= 1)) continue;
        const i = jaw[r] ?? 0;
        const edge = x - (-5 + i);
        const edgeR = 4 - i - x;
        const along = r >= 7 && r <= 9 ? Math.min(edge, edgeR) < 1 : r <= 11 ? Math.min(edge, edgeR) < 2 : true;
        if (along) set(x, y, x >= 2 ? "h" : "H");
      }
    }
    // keep the clean upper lip and the mouth
    for (const x of [-2, -1, 0, 1]) set(x, mouth, "M");
    set(-1, mouth + 1, "A");
    set(0, mouth + 1, "a");
  } else if (L.facial === "moustache") {
    for (let x = -3; x <= 2; x++) set(x, 9 + fy, x >= 1 ? "h" : "H");
    for (let x = -3; x <= 2; x++) set(x, 10 + fy, x === -3 || x === 2 ? "h" : x >= 1 ? "h" : "H");
    set(-1, 11 + fy, "M");
    set(0, 11 + fy, "M");
  }
  // Glasses.
  if (L.glasses === "round") {
    // 4x4 rings (corners cut) round each eye, a 2 px bridge, arms to the ears
    for (const ox of [-5, 1]) {
      for (const [dx, dy] of [[1, 0], [2, 0], [0, 1], [3, 1], [0, 2], [3, 2], [1, 3], [2, 3]]) set(ox + dx, 5 + fy + dy, "G");
    }
    set(-1, 6 + fy, "G");
    set(0, 6 + fy, "G");
    eyeAt();
  } else if (L.glasses === "pinceNez") {
    // two small round lenses on the nose, a 2 px bridge, no arms
    for (const ox of [-3, 2]) for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [0, 2]]) set(ox + dx, 6 + fy + dy, "G");
    set(-1, 6 + fy, "G");
    set(0, 6 + fy, "G");
    eyeAt();
  } else if (L.glasses === "aviator") {
    for (let x = -4; x <= 3; x++) set(x, 5 + fy, "G");
    for (const x of [-4, -3, -2, -1, 0, 1, 2, 3]) set(x, 6 + fy, "L");
    for (const x of [-4, -3, -2, 1, 2, 3]) set(x, 7 + fy, "L");
    set(-3, 8 + fy, "L");
    set(2, 8 + fy, "L");
    set(-1, 6 + fy, "G");
    set(0, 6 + fy, "G");
    // glints (slide up with a look-up: the lens row above is the rim, so they ride the top lens row)
    set(-4, 6 + fy + (st.featDy < 0 ? 0 : 1), "l");
    set(1, 6 + fy + (st.featDy < 0 ? 0 : 1), "l");
    set(-5, 6 + fy, "G");
    set(4, 6 + fy, "G");
  }
  // Hair (or the hat over it).
  const hairRows = HERO_HAIR[L.hair.shape] || HERO_HAIR.short;
  stamp(cv, hairRows, -7, -3 + hy, L.hair.part === "right", 14);
  coverCrown(cv, [1 + hy, 2 + hy], -7, 6);
  // Shade the screen-right edge of the hair and drop the unauthored "A" (bare skin) marker.
  for (let y = -3 + hy; y < 10 + hy; y++)
    for (let x = -7; x <= 6; x++) {
      const v = get(x, y);
      if (v === "H" && get(x + 1, y) !== "H" && get(x + 1, y) !== "p" && x >= 0) set(x, y, "h");
      else if (v === "H" && x >= 3 && get(x, y - 1) !== "H") set(x, y, "h");
    }
  if (!L.hair.strand) for (let y = -3 + hy; y < 10 + hy; y++) for (let x = -7; x <= 6; x++) if (get(x, y) === "p") set(x, y, "h");
  if (!L.hair.temples) for (let y = -3 + hy; y < 10 + hy; y++) for (let x = -7; x <= 6; x++) if (get(x, y) === "g") set(x, y, "H");
  if (hidden && L.hat === "stovepipe") {
    // brim on row 2, crown rows -6..1 (8 px), band at row 1
    for (let x = -7; x <= 6; x++) set(x, 2 + hy, x >= 4 ? "z" : "Z");
    for (let y = -6 + hy; y <= 1 + hy; y++) for (let x = -4; x <= 3; x++) set(x, y, y === 1 + hy ? "b" : x >= 2 ? "z" : "Z");
    for (let y = -6 + hy; y <= -5 + hy; y++) set(-4, y, "Z");
  }

  // --- Arms, hands and the item ----------------------------------------------
  const arms = [];
  for (const side of [-1, 1]) {
    const name = side < 0 ? st.armL : st.armR;
    const [[a1, l1], [a2, l2], hand] = HERO_ARMS[name];
    const sx = side < 0 ? -hw + 1.7 : hw - 1.7;
    const sy = 16.6 + by + (st.collar ? -1 : 0);
    const ang = (a) => (side < 0 ? a : 180 - a);
    const up = limb(sx, sy, ang(a1), l1, 1.75);
    const fo = limb(up.end[0], up.end[1], ang(a2), l2, 1.55);
    arms.push({ side, name, up, fo, hand });
  }
  // Fold: draw the under arm first.
  arms.sort((p, q) => (p.name === "foldUnder" ? -1 : q.name === "foldUnder" ? 1 : 0));
  const hands = [];
  const capeArms = S.cape && !["over", "waveA", "waveB", "shrug", "card", "desk", "collar"].includes(arms[0].name);
  // Item behind the hands.
  const drawItem = () => {
    if (st.item === "card") {
      // card 14 x 10 at chest height, centred, held at its side edges
      fill((x, y) => x >= -7 && x <= 6 && y >= 21 + by && y <= 30 + by, (x, y) => (y === 30 + by || x === 6 ? "c" : "C"), { sep: true });
    }
  };
  if (st.item === "card") drawItem();
  for (const A of arms) {
    if (capeArms) break;
    const inArm = (x, y) => A.up.inside(x, y) || A.fo.inside(x, y);
    fill(inArm, (x, y) => (!inArm(x + 1, y) || !inArm(x, y + 1) ? "s" : "S"), { sep: true });
    const [ex, ey] = A.fo.end;
    const hx = Math.round(ex - 0.5);
    const hyy = Math.round(ey - 0.5);
    // An open hand (wave, shrug): three spread fingers over a palm, so a raised hand never reads as a fist.
    const OPEN = new Set(["-1,-2", "1,-2", "-1,-1", "0,-1", "1,-1", "-1,0", "0,0", "1,0", "0,1"]);
    const inHand = A.hand === "palm" ? (x, y) => OPEN.has(`${x - hx},${y - hyy}`) : (x, y) => (x - hx) ** 2 + (y - hyy) ** 2 <= 1.6;
    fill(inHand, (x, y) => (x > hx || y > hyy ? "a" : "A"), { sep: true });
    hands.push([hx, hyy]);
  }
  if (capeArms) {
    // Under a cape the arms rest inside it; the hands show at the front opening.
    for (const side of [-1, 1]) {
      const hx = side < 0 ? -4 : 3;
      const hyy = 30 + by;
      fill((x, y) => (x - hx) ** 2 + (y - hyy) ** 2 <= 1.6, (x, y) => (x > hx || y > hyy ? "a" : "A"), { sep: true });
      hands.push([hx, hyy]);
    }
  }
  if (st.item === "over") {
    // the held thing above the head, between the hands (drawn by notable()).
  }
  cv.outline();
  return { G: cv.G, C, TOP, hands, W, H, hy, by };
});

// ---------------------------------------------------------------------------
// BUST (40 x 48 portrait). Head columns x = -8..7 (16 px), crown row 7,
// brows row 15, eyes row 17, nose 19-20, mouth row 23, chin row 27 (oval).
// Figure space x is relative to the centre between columns 19 and 20.

const BUST_HAIR = {
  short: [
    "......................",
    "......................",
    "......................",
    "......................",
    "........HHHHHH........",
    "......HHHHpHHHHH......",
    ".....HHHHHpHHHHHHH....",
    "....HHHHHHpHHHHHHHH...",
    "...HHHHHpHHHHHHHHHHH..",
    "...HHH..........HHHH..",
    "...HH............HH...",
    "...H..............H...",
    "...H..............H...",
  ],
  cropped: [
    "......................",
    "......................",
    "......................",
    "......................",
    "........HHHHHH........",
    "......HHHHHHHHHH......",
    ".....HHHHHHHHHHHH.....",
    "....HHHHHHHHHHHHHH....",
    "...HHHHHHHHHHHHHHHH...",
    "...gHH..........HHg...",
    "...gg............gg...",
    "...gg............gg...",
    "...g..............g...",
  ],
  combed: [
    "......................",
    "......................",
    "......................",
    "........HHHHHHH.......",
    "......HHHHHHHHHHH.....",
    ".....HHpHHHHHHHHHH....",
    "....HHpHHHHHHHHHHHH...",
    "...HHpHHHHHHHHHHHHHH..",
    "...HHpp..........HHH..",
    "...HH.............HH..",
    "...HH.............HH..",
    "...H..............H...",
    "...H..............H...",
  ],
  back: [
    "......................",
    "......................",
    "......................",
    "........HHHHHH........",
    "......HHHHHHHHHH......",
    ".....HHHpHHHHpHHH.....",
    "....HHHpHHHHHHpHHH....",
    "...HHHHHHHHHHHHHHHH...",
    "...HHH..........HHH...",
    "...HH............HH...",
    "...HH............HH...",
    "...H..............H...",
    "...H..............H...",
  ],
  full: [
    "......................",
    "......................",
    "........HHHHHHH.......",
    "......HHHHHHHHHHH.....",
    ".....HHHHpHHHHHHHH....",
    "....HHHHpHHHHHHHHHH...",
    "...HHHHHpHHHHHHHHHHH..",
    "..HHHHHHpHHHHHHHHHHHH.",
    "..HHHHHppHHHHHHHHHHHH.",
    "..HHHH...........HHHH.",
    "..HHH.............HHH.",
    "..HH..............HH..",
    "..HH..............HH..",
    "...H..............H...",
  ],
  pompadour: [
    "......................",
    "......................",
    "........HHHHHHH.......",
    "......HHHHHHHHHHH.....",
    ".....HHHHppppHHHHH....",
    "....HHHppHHHHpppHHH...",
    "...HHHpHHHHHHHHHHpHH..",
    "...HHHHHHHHHHHHHHHHH..",
    "...HHH...........HHH..",
    "...HH.............HH..",
    "...H..............H...",
    "...H..............H...",
  ],
  forelock: [
    "......................",
    "......................",
    "......................",
    ".......HHHHHHH........",
    ".....HHHHHHHHHHH......",
    "....HHpHHHHHHHHHHH....",
    "...HHpHHHHHHHHHHHHHH..",
    "...HHpHHHHHHHHHHHHHHH.",
    "...HHHHHHHHHHHHHHHHHH.",
    "...HHH......HHHHHHHHH.",
    "...HH.........HHHHHH..",
    "...H.............HHH..",
    "...H..............H...",
  ],
  swept: [
    "......................",
    "......................",
    ".......HHHHHHHHH......",
    ".....HHHHHHHHHHHHH....",
    "....HHHHHHHHHHHHHHH...",
    "...HHHHHppHHHHHHHHHH..",
    "..HHHHHHHHppHHHHHHHH..",
    "..HHHHHHHHHHpHHHHHHHH.",
    "..HHHHHHHHHHHHHHHHHHH.",
    "..HHHHHHHH......HHHHH.",
    "..HHHH...........HHHH.",
    "..HH..............HH..",
    "..HH..............HH..",
  ],
  thin: [
    "......................",
    "......................",
    "......................",
    ".........HHHH.........",
    ".......HHHHHHHH.......",
    "......HHHHHHHHHH......",
    "......HHHHHHHHHH......",
    ".......HHHHHHHH.......",
    "...H..............H...",
    "...HH............HH...",
    "...H..............H...",
    "...H..............H...",
  ],
  fringe: [
    "......................",
    "......................",
    "......................",
    "......................",
    "......................",
    "......................",
    "........rr............",
    "......rr..............",
    ".....r................",
    "......................",
    "..HH..............HH..",
    "..HHH............HHH..",
    "..HHH............HHH..",
    "..HH..............HH..",
  ],
  balding: [
    "......................",
    "......................",
    "......................",
    "......................",
    "......................",
    "......................",
    "........rr............",
    "......rr..............",
    ".....r................",
    "...HHH..........HHH...",
    "..HHHH..........HHHH..",
    "..HHHH..........HHHH..",
    "..HHH............HHH..",
    "..HH..............HH..",
  ],
  unruly: [
    "......................",
    "......................",
    "..........HH..........",
    ".......HHHHHHHH.H.....",
    ".....HHHHHHHHHHHHH....",
    "....HHpHHHHHHHHHHHH...",
    "...HHpHHHHHHHHHHHHHH..",
    "..HHHpHHHHHHHHHHHHHHH.",
    "..HHHHpHHHHHHHHHHHHHH.",
    "..HHHHH.........HHHHH.",
    "..HHHH...........HHHH.",
    ".HHHH.............HHHH",
    ".HHH..............HHHH",
    ".HHH...............HHH",
    ".HHH...............HHH",
    ".HHH...............HHH",
    "..HH...............HH.",
    "..HH...............HH.",
  ],
  bald: [
    "......................",
    "......................",
    "......................",
    "......................",
    "......................",
    "......................",
    "........rr............",
    "......rr..............",
    ".....r................",
  ],
};

// Half-insets of the bust head per row (row from 7 to 28), by jaw.
const BUST_HEAD = (() => {
  const base = { 7: 4, 8: 2, 9: 1, 10: 1, 23: 1, 24: 2, 25: 3, 26: 4, 27: 5 };
  return {
    oval: base,
    round: { ...base, 23: 0, 24: 1, 25: 2, 26: 3, 27: 4 },
    long: { ...base, 23: 1, 24: 2, 25: 3, 26: 4, 27: 5, 28: 5 },
  };
})();
const BUST_SHOULDER = { slim: 17, medium: 18, broad: 19 };

const buildBust = memo((L, st) => {
  const W = 40;
  const H = 66;
  const C = 20;
  const TOP = 18; // room for a hat above the 48 px box
  const cv = canvas(W, H, C, TOP);
  const { set, get, fill } = cv;
  const hy = st.headDy;
  const fy = hy + st.featDy;
  const jaw = BUST_HEAD[L.jaw] || BUST_HEAD.oval;
  const last = L.jaw === "long" ? 28 : 27;
  const hw = BUST_SHOULDER[L.build] || 18;
  const S = L.suit;

  // Shoulders and coat (rows 30..47).
  const sTop = 30;
  const sInset = (y) => {
    const r = y - sTop;
    return [8, 6, 4, 3, 2, 1, 1, 1, 1][r] ?? 0;
  };
  const inCoat = (x, y) => y >= sTop && y <= 47 && x >= -hw + sInset(y) && x <= hw - 1 - sInset(y);
  fill(inCoat, (x) => (x >= hw - 9 ? "s" : "S"));
  // Neck.
  fill((x, y) => y >= 25 + hy && y <= 33 && x >= -4 && x <= 3, (x, y) => (y <= 27 + hy ? "a" : x >= 1 ? "a" : "A"));
  // Shirt V, collar, tie.
  const vHalf = (y) => {
    const r = y - 30;
    if (S.jacket === "open") return r >= 0 ? [-3, 2] : null;
    if (r < 0) return null;
    if (r <= 3) return [-4 + Math.max(0, r - 1), 3 - Math.max(0, r - 1)];
    if (r <= 9) return [-2 + (r > 6 ? 1 : 0), 1 - (r > 6 ? 1 : 0)];
    return null;
  };
  for (let y = 30; y <= 47; y++) {
    const v = vHalf(y);
    if (!v) continue;
    for (let x = v[0]; x <= v[1]; x++) set(x, y, "W");
    set(v[0] - 1, y, "K");
    set(v[1] + 1, y, "K");
  }
  // collar points
  for (const [x, y] of [[-4, 30], [-3, 30], [-3, 31], [-4, 29], [3, 30], [2, 30], [2, 31], [3, 29]]) set(x, y, "W");
  set(-4, 31, "w");
  set(3, 31, "w");
  if (L.collar === "wing") {
    for (let x = -4; x <= 3; x++) set(x, 29, "W");
    set(-5, 30, "W");
    set(4, 30, "W");
  }
  if (L.tie.style === "bow") {
    const rowsBow = ["TTT..TTT", "TTTttTTT", "TT.tt.TT"];
    rowsBow.forEach((r, j) => [...r].forEach((ch, i) => ch !== "." && set(-4 + i, 30 + j, ch)));
    set(-1, 34, "w");
    set(-1, 36, "w");
  } else if (L.tie.style !== "none") {
    set(-1, 30, "T");
    set(0, 30, "t");
    set(-1, 31, "T");
    set(0, 31, "t");
    const end = 47;
    for (let y = 32; y <= end; y++) {
      if (!vHalf(y) && S.jacket !== "open") break;
      const wide = L.tie.style === "slim" ? [-1, 0] : y >= 33 ? [-2, 1] : [-1, 0];
      for (let x = wide[0]; x <= wide[1]; x++) {
        let r = x >= 0 ? "t" : "T";
        if (L.tie.pattern === "dots") r = (x + y) % 3 === 0 ? "t" : "T";
        set(x, y, r);
      }
    }
  }
  // Lapels: a shade line along the V, a notch.
  for (let y = 31; y <= 40; y++) {
    const v = vHalf(y);
    if (!v) break;
    if (get(v[0] - 2, y) === "S") set(v[0] - 2, y, "s");
    if (get(v[1] + 2, y) === "S" || get(v[1] + 2, y) === "s") set(v[1] + 2, y, "s");
  }
  set(-8, 34, "K");
  set(7, 34, "K");
  set(-7, 34, "s");
  set(6, 34, "K");
  if (S.cut === "double") for (const y of [42, 46]) set(-4, y, "m"), set(3, y, "m");
  // Cape over the coat (collar + clasp + drape).
  if (S.cape) {
    fill((x, y) => inCoat(x, y) && (x <= -5 || x >= 4) && !(y < 32 && x > -7 && x < 6), (x) => (x >= hw - 7 ? "v" : "V"));
    for (let y = 32; y <= 47; y++) set(-5, y, "K"), set(4, y, "K");
    for (const [x, y] of [[-6, 29], [-6, 30], [-7, 30], [5, 29], [5, 30], [6, 30]]) set(x, y, "V");
    set(-5, 32, "m");
    set(4, 32, "m");
  }
  // Pocket square, pin, rosette (man's left lapel: screen right).
  if (L.pocketSquare) for (const [x, y] of [[11, 42], [12, 42], [13, 42], [12, 41]]) set(x, y, "W");
  if (L.pin) set(7, 34, "F"), set(8, 34, "F");
  if (L.rosette) {
    const rx = S.cape ? 9 : 7; // 4 px wide disc
    for (const [dx, dy, r] of [[1, 0, "P"], [2, 0, "P"], [0, 1, "P"], [1, 1, "W"], [2, 1, "P"], [3, 1, "P"], [0, 2, "P"], [1, 2, "P"], [2, 2, "P"], [3, 2, "q"], [1, 3, "q"], [2, 3, "q"], [0, 4, "q"], [3, 4, "q"], [0, 5, "q"], [3, 5, "q"]])
      set(rx + dx, 35 + dy, r);
  }

  // Head (rows 7..27), ears (rows 16-21), features.
  const inHead = (x, y) => {
    const r = y - hy;
    if (r < 7 || r > last) return false;
    const i = jaw[r] ?? 0;
    return x >= -8 + i && x <= 7 - i;
  };
  fill(inHead, (x, y) => {
    const r = y - hy;
    const i = jaw[r] ?? 0;
    if (x >= 6 - i && r >= 11) return "a";
    if (r >= last - 1 && x >= 1) return "a";
    return "A";
  }, { sep: true });
  const inEar = (x, y) => (x === -10 || x === -9 || x === 8 || x === 9) && y - hy >= 16 && y - hy <= 21 && !((x === -10 || x === 9) && (y - hy === 16 || y - hy === 21));
  fill(inEar, (x, y) => (x > 0 ? "a" : y - hy === 20 ? "a" : x === -9 ? "a" : "A"), { sep: false });
  set(-9, 18 + hy, "a");
  set(8, 18 + hy, "a");
  // The neck over the head's under-chin ink: a shade band, no choker line.
  for (let y = last + 1 + hy; y <= 29; y++) for (let x = -4; x <= 3; x++) if (get(x, y) === "K" || get(x, y) === "a" || get(x, y) === "A") set(x, y, y <= last + 2 + hy || x >= 1 ? "a" : "A");
  // eyes, brows, nose, mouth
  const brow = 15 + fy;
  const eye = 17 + fy;
  for (const x of [-5, -4, -3, 2, 3, 4]) set(x, brow, "B");
  for (const x of [-5, 4]) set(x, brow + 1, get(x, brow + 1) === "A" ? "A" : get(x, brow + 1));
  if (st.blink) for (const x of [-5, -4, 3, 4]) set(x, eye, "a");
  else {
    for (const x of [-4, 3]) set(x, eye, "E"), set(x, eye + 1, "E");
    set(-5, eye, "W");
    set(4, eye, "W");
    set(-5, eye + 1, "A");
    set(4, eye + 1, "a");
  }
  set(0, 19 + fy, "a");
  set(0, 20 + fy, "a");
  set(-1, 21 + fy, "a");
  set(0, 21 + fy, "a");
  set(1, 21 + fy, "a");
  const mouth = 23 + fy;
  if (L.facial !== "moustache") {
    if (st.smile) {
      for (const x of [-2, -1, 0, 1]) set(x, mouth, "M");
      set(-3, mouth - 1, "M");
      set(2, mouth - 1, "M");
      set(-1, mouth + 1, "a");
      set(0, mouth + 1, "a");
    } else for (const x of [-2, -1, 0, 1]) set(x, mouth, "M");
  }
  if (L.facial === "chinCurtain") {
    for (let r = 18; r <= last + 2; r++) {
      const y = r + hy;
      const i = jaw[r] ?? 0;
      for (let x = -9; x <= 8; x++) {
        const insideRow = r <= last ? inHead(x, y) : x >= -5 + (r - last) && x <= 4 - (r - last);
        if (!insideRow) continue;
        const e = Math.min(x - (-8 + i), 7 - i - x);
        const take = r <= 20 ? e < 1 : r <= 22 ? e < 2 : r <= 24 ? e < 3 : true;
        if (take) set(x, y, x >= 3 ? "h" : "H");
      }
    }
    for (const x of [-2, -1, 0, 1]) set(x, mouth, "M");
    for (const x of [-2, -1, 0, 1]) set(x, mouth + 1, x >= 0 ? "a" : "A");
  } else if (L.facial === "moustache") {
    const mRows = ["..HHHHHHHH..", ".HHHHHHHHHH.", "HHH......HHH"];
    mRows.forEach((r, j) => [...r].forEach((ch, i) => ch !== "." && set(-6 + i, 21 + fy + j, i >= 7 ? "h" : "H")));
    for (const x of [-2, -1, 0, 1]) set(x, 23 + fy, "M");
  }
  if (L.glasses === "round") {
    const ring = [".GGGG.", "G....G", "G....G", "G....G", ".GGGG."];
    for (const ox of [-7, 1]) ring.forEach((r, j) => [...r].forEach((ch, i) => ch === "G" && set(ox + i, 15 + fy + j, "G")));
    set(-1, 17 + fy, "G");
    set(0, 17 + fy, "G");
    set(-8, 17 + fy, "G");
    set(7, 17 + fy, "G");
    // lens glints
    set(-6, 16 + fy, "l");
    set(2, 16 + fy, "l");
  } else if (L.glasses === "pinceNez") {
    const ring = [".GGG.", "G...G", ".GGG."];
    for (const ox of [-6, 1]) ring.forEach((r, j) => [...r].forEach((ch, i) => ch === "G" && set(ox + i, 16 + fy + j, "G")));
    set(-1, 17 + fy, "G");
    set(0, 17 + fy, "G");
  } else if (L.glasses === "aviator") {
    const lens = ["GGGGGG", "LLLLLL", "LLLLLL", ".LLLLL", "..LLL."];
    for (const [ox, mir] of [[-7, false], [1, true]])
      lens.forEach((r, j) => [...r].forEach((ch, i) => ch !== "." && set(mir ? ox + 5 - i : ox + i, 15 + fy + j, ch)));
    set(-1, 15 + fy, "G");
    set(0, 15 + fy, "G");
    set(-1, 16 + fy, "G");
    set(0, 16 + fy, "G");
    set(-8, 16 + fy, "G");
    set(7, 16 + fy, "G");
    const gy = st.featDy < 0 ? 16 : 17;
    set(-6, gy + fy - st.featDy * 0, "l");
    set(-5, gy + fy, "l");
    set(2, gy + fy, "l");
    set(3, gy + fy, "l");
  }
  // Hair stamp: 22 columns from x = -11, rows from y = 3.
  stamp(cv, BUST_HAIR[L.hair.shape] || BUST_HAIR.short, -11, 3 + hy, L.hair.part === "right", 22);
  coverCrown(cv, [7 + hy, 8 + hy], -11, 10);
  for (let y = 3 + hy; y < 24 + hy; y++)
    for (let x = -11; x <= 10; x++) {
      const v = get(x, y);
      if (v === "H" && x >= 2 && (get(x + 1, y) !== "H" && get(x + 1, y) !== "p" || get(x + 2, y) !== "H" && get(x + 2, y) !== "p")) set(x, y, "h");
      else if (v === "H" && x >= 5) set(x, y, "h");
    }
  if (!L.hair.strand) for (let y = 0; y < 30; y++) for (let x = -11; x <= 10; x++) if (get(x, y) === "p") set(x, y, "h");
  if (!L.hair.temples) for (let y = 0; y < 30; y++) for (let x = -11; x <= 10; x++) if (get(x, y) === "g") set(x, y, "H");
  if (L.hat === "stovepipe" && !st.hatOff) {
    // crown 14 px (rows -6..7), brim row 8 (overflows the 48 px box upward)
    for (let x = -12; x <= 11; x++) set(x, 8 + hy, x >= 6 ? "z" : "Z");
    for (let x = -11; x <= 10; x++) set(x, 9 + hy, get(x, 9 + hy) === "." ? "." : get(x, 9 + hy));
    for (let y = -6 + hy; y <= 7 + hy; y++) for (let x = -7; x <= 6; x++) set(x, y, y >= 5 + hy ? "b" : x >= 3 ? "z" : "Z");
  }
  cv.outline();
  return { G: cv.G, C, TOP, W, H };
});

// ---------------------------------------------------------------------------
// STREET (22 px). Head x = -3..2, rows 0-5; torso rows 6-12; legs 13-21.

const STREET_HAIR = {
  short: ["......", ".HHHH.", "HHHHHH", "H....H"],
  cropped: ["......", ".HHHH.", "HHHHHH", "g....g"],
  combed: [".HHHH.", "HHHHHH", "HH...H", "H....H"],
  back: [".HHHH.", "HHHHHH", "H....H", "H....H"],
  full: [".HHHH.", "HHHHHH", "HHHHHH", "HH..HH"],
  pompadour: [".HHH..", "HHHHHH", "HHHHHH", "H....H"],
  forelock: [".HHH..", "HHHHHH", "HH..HH", "H....H"],
  swept: [".HHHH.", "HHHHHH", "HHH.HH", "H....H"],
  thin: ["......", "..HH..", ".HHHH.", "H....H"],
  fringe: ["......", "......", "......", "H....H"],
  balding: ["......", "......", "......", "HH..HH"],
  unruly: [".HHHH.", "HHHHHH", "HH..HH", "HH..HH"],
  bald: ["......", "......", "......", "......"],
};
const STREET_TORSO = { slim: 3, medium: 3.5, broad: 4 };

const buildStreet = memo((L, st) => {
  const W = 20;
  const H = 36;
  const C = 10;
  const TOP = 12;
  const cv = canvas(W, H, C, TOP);
  const { set, fill } = cv;
  const hwL = L.build === "slim" ? 3 : L.build === "broad" ? 4 : 4; // left half (cols -hwL..)
  const hwR = L.build === "slim" ? 3 : L.build === "broad" ? 4 : 3; // right half (..hwR-1)
  const by = st.bodyDy;
  // legs
  const f = st.walkFrame;
  const legRows = (y) => y >= 13 + by && y <= 21;
  if (f == null || f % 2 === 0) {
    fill((x, y) => legRows(y) && y <= 19 && (x === -2 || x === -1 || x === 0 || x === 1), (x) => (x === 0 || x === -1) && false ? "s" : x >= 0 ? "s" : "S");
    for (let y = 14; y <= 19; y++) set(-1, y, "K"), set(0, y, "K");
    fill((x, y) => y >= 20 && y <= 21 && (x === -3 || x === -2 || x === 1 || x === 2), () => "N");
  } else {
    const a = f === 1 ? 1 : -1;
    for (let y = 13 + by; y <= 19; y++) {
      const k = (y - 13) / 6;
      const lx = Math.round(-1 - a * 2 * k);
      const rx = Math.round(0 + a * 2 * k);
      set(lx - 1 < -3 ? -3 : lx - 1 + 1, y, "S");
      set(lx, y, "S");
      set(rx, y, "s");
      set(rx + (a > 0 ? 1 : -1) * 0, y, "s");
    }
    set(Math.round(-1 - a * 2) - 1, 20, "N");
    set(Math.round(-1 - a * 2), 20, "N");
    set(Math.round(a * 2), 20, "N");
    set(Math.round(a * 2) + 1, 20, "N");
  }
  // torso
  const tTop = 6 + by;
  fill((x, y) => y >= tTop && y <= 12 + by && x >= -hwL + (y === tTop ? 1 : 0) && x <= hwR - 1 - (y === tTop ? 1 : 0), (x, y) => (x >= hwR - 2 ? "s" : "S"));
  if (L.suit.cape) fill((x, y) => y >= tTop && y <= 14 + by && (x <= -2 || x >= 1) && x >= -hwL - Math.floor((y - tTop) / 4) && x <= hwR - 1 + Math.floor((y - tTop) / 4), (x) => (x >= 1 ? "v" : "V"));
  set(-1, tTop, "W");
  set(0, tTop, "W");
  if (L.tie.style === "bow") set(-1, tTop, "T"), set(0, tTop, "T");
  else if (L.tie.style !== "none") {
    set(-1, tTop + 1, "T");
    set(0, tTop, "W");
    if (L.suit.jacket === "open") for (let y = tTop + 1; y <= 12 + by; y++) set(-1, y, "T");
  }
  if (L.rosette) set(1, tTop + 2, "P"), set(1, tTop + 3, "q");
  // arms
  const armDown = (side) => {
    const x = side < 0 ? -hwL - 1 : hwR;
    for (let y = tTop + 1; y <= tTop + 5; y++) set(x, y, side < 0 ? "S" : "s");
    set(x, tTop + 6, "A");
  };
  const armUp = (side) => {
    const x = side < 0 ? -hwL - 1 : hwR;
    for (let y = tTop - 4; y <= tTop + 1; y++) set(x, y, side < 0 ? "S" : "s");
    set(x, tTop - 5, "A");
  };
  const armIn = (side) => {
    const x = side < 0 ? -hwL - 1 : hwR;
    set(x, tTop + 1, "S");
    set(x, tTop + 2, "S");
    set(side < 0 ? -hwL : hwR - 1, tTop + 3, "A");
  };
  for (const side of [-1, 1]) {
    const a = side < 0 ? st.armL : st.armR;
    if (a === "up") armUp(side);
    else if (a === "in") armIn(side);
    else if (!L.suit.cape) armDown(side);
  }
  // head
  const hy = st.headDy + by;
  fill((x, y) => y >= hy && y <= 5 + hy && x >= -3 && x <= 2 && !((y === hy || y === 5 + hy) && (x === -3 || x === 2)), (x, y) => (x === 2 || y === 5 + hy ? "a" : "A"));
  // eyes
  const ey = 3 + hy + st.featDy;
  set(-2, ey, "E");
  set(1, ey, "E");
  if (L.glasses === "round" || L.glasses === "pinceNez") set(-1, ey, "G"), set(0, ey, "G"), set(-3, ey, "G"), set(2, ey, "G");
  if (L.glasses === "aviator") for (let x = -2; x <= 1; x++) set(x, ey, x === -2 ? "l" : "L");
  if (L.facial === "chinCurtain") set(-2, 5 + hy, "H"), set(-1, 5 + hy, "H"), set(0, 5 + hy, "H"), set(1, 5 + hy, "h"), set(-3, 4 + hy, "H"), set(2, 4 + hy, "h");
  if (L.facial === "moustache") set(-1, 4 + hy, "H"), set(0, 4 + hy, "H"), set(-2, 4 + hy, "H"), set(1, 4 + hy, "h");
  stamp(cv, STREET_HAIR[L.hair.shape] || STREET_HAIR.short, -3, hy - 1, L.hair.part === "right", 6);
  if (!L.hair.temples) for (let y = hy - 1; y < hy + 4; y++) for (let x = -3; x <= 2; x++) if (cv.get(x, y) === "g") set(x, y, "H");
  for (let y = hy - 1; y < hy + 4; y++) if (cv.get(2, y) === "H") set(2, y, "h");
  if (L.hat === "stovepipe" && st.armL !== "up") {
    for (let x = -4; x <= 3; x++) set(x, hy, "Z");
    for (let y = hy - 4; y < hy; y++) for (let x = -2; x <= 1; x++) set(x, y, x === 1 ? "z" : "Z");
  }
  cv.outline();
  return { G: cv.G, C, TOP };
});

// ---------------------------------------------------------------------------
// Public draw

/** Poses every scale understands (street and bust map them to their few drawings). */
export const NOTABLE_POSES = ["stand", "walk", "wave", "lookUp", "collarUp", "hatOver", "headTip", "sigh", "shrug", "holdCard", "foldArms", "stepOut", "sit", "sitLookUp"];
export const NOTABLE_SCALES = { hero: 56, bust: 48, street: 22 };

/**
 * A likeness figure from a look spec (see notableLook for every field).
 * (x, y): hero / street = the ground point between the feet (the figure fills
 * rows y-56..y-1 / y-22..y-1); bust = the top-left of the 40x48 box (a hat
 * may overflow above it).
 * o: { scale: "hero" | "bust" | "street", spec, pose (NOTABLE_POSES),
 *      expression: "neutral" | "smile", u (0-1 progress of a one-shot pose:
 *      stepOut, headTip, sigh; null = loop on t), t (s), travel (px walked:
 *      walk steps are distance-driven), dir (walk direction 1 | -1),
 *      item: "card" | "paper" | "hat" (held: holdCard, hatOver),
 *      itemKeys: [fill, shade] for the card or paper, hatOff (hatless; item
 *      "hat" outside hatOver = the hat hanging in his hand), zoom (integer,
 *      about the anchor: TH2's x2 busts),
 *      rim: a key for a lit rim on the upper-left edge (night shots), chair:
 *      true draws a plain wooden chair back (sit), blink: false to disable }
 * Blinks are seeded per spec seed so a row never blinks in unison.
 * Returns { hands: [[x, y], [x, y]], head: { x, y, w, h }, eyes: y, top: y,
 *   item: { x, y, w, h } | null, rosette: [x, y] | null } in canvas pixels.
 */
export function notable(g, x, y, o = {}) {
  const zoom = Math.max(1, Math.round(o.zoom || 1));
  if (zoom > 1) {
    // Integer zoom about the anchor: draw at 1x through a scaling proxy, then map the anchors.
    const ax = Math.round(x);
    const ay = Math.round(y);
    const zg = {
      rect: (rx, ry, w, h, k) => g.rect(ax + (rx - ax) * zoom, ay + (ry - ay) * zoom, w * zoom, h * zoom, k),
      px: (rx, ry, k) => g.rect(ax + (rx - ax) * zoom, ay + (ry - ay) * zoom, zoom, zoom, k),
    };
    const r = notable(zg, x, y, { ...o, zoom: 1 });
    const P = ([px, py]) => [ax + (px - ax) * zoom, ay + (py - ay) * zoom];
    const B = (b) => b && { x: ax + (b.x - ax) * zoom, y: ay + (b.y - ay) * zoom, w: b.w * zoom, h: b.h * zoom };
    return { hands: r.hands.map(P), head: B(r.head), eyes: ay + (r.eyes - ay) * zoom, top: ay + (r.top - ay) * zoom, item: B(r.item), rosette: r.rosette && P(r.rosette) };
  }
  const { scale = "hero", pose = "stand", expression = "neutral", u = null, t = 0, travel = 0, dir = 1, item = null, itemKeys = null, rim = null, chair = false, blink: canBlink = true } = o;
  const hatOff = o.hatOff ?? (item === "hat");
  const L = notableLook(o.spec || o.look || {});
  const seed = L.seed | 0;
  const n = step(t, 10);
  const period = 34 + Math.floor(hash(seed, 41) * 22);
  const blinkNow = canBlink && (n + Math.floor(hash(seed, 42) * period)) % period < 2;
  const map = roleMap(L, { rim, itemKeys });
  const sk = shapeKey(L);
  const X0 = Math.round(x);
  const Y0 = Math.round(y);

  if (scale === "bust") {
    const st = { headDy: 0, featDy: pose === "lookUp" ? -1 : 0, blink: blinkNow, smile: expression === "smile", hatOff };
    if (pose === "headTip" || pose === "nod") st.headDy = (u == null ? (n % 16) / 16 : u) > 0.3 && (u == null ? (n % 16) / 16 : u) < 0.6 ? 1 : 0;
    const key = `b:${sk}:${st.headDy}:${st.featDy}:${st.blink ? 1 : 0}:${st.smile ? 1 : 0}:${hatOff ? 1 : 0}`;
    const spr = buildBust(key, L, st);
    if (rim) rimPass(spr);
    blit(g, rim ? spr.rimG : spr.G, X0, Y0 - spr.TOP, map);
    return { hands: [], head: { x: X0 + 10, y: Y0 + 7, w: 20, h: 21 }, eyes: Y0 + 17 + st.featDy, top: Y0 + (L.hat === "stovepipe" && !hatOff ? -6 : 3), item: null, rosette: L.rosette ? [X0 + 27, Y0 + 36] : null };
  }

  if (scale === "street") {
    const st = { bodyDy: 0, headDy: 0, featDy: 0, armL: "down", armR: "down", walkFrame: null };
    if (pose === "walk") {
      st.walkFrame = ((Math.floor(travel / 3) % 4) + 4) % 4;
      st.bodyDy = st.walkFrame % 2 ? -1 : 0;
    } else if (pose === "wave") st.armL = cycleOf(t, 2, 8) ? "up" : "down";
    else if (pose === "hatOver") st.armL = st.armR = "up";
    else if (pose === "collarUp") st.armL = st.armR = "in";
    else if (pose === "holdCard") st.armL = st.armR = "in";
    else if (pose === "lookUp") st.featDy = -1;
    else if (pose === "sigh") st.bodyDy = (u == null ? (n % 20) / 20 : u) > 0.35 && (u == null ? (n % 20) / 20 : u) < 0.75 ? 1 : 0;
    const key = `s:${sk}:${st.bodyDy}:${st.headDy}:${st.featDy}:${st.armL}:${st.armR}:${st.walkFrame}`;
    const spr = buildStreet(key, L, st);
    const left = X0 - spr.C;
    const top = Y0 - 22 - spr.TOP;
    if (rim) rimPass(spr, spr.TOP + 13);
    blit(g, rim ? spr.rimG : spr.G, left, top, map);
    return { hands: [[X0 - 4, Y0 - 10], [X0 + 3, Y0 - 10]], head: { x: X0 - 3, y: Y0 - 22, w: 6, h: 6 }, eyes: Y0 - 19, top: Y0 - 22, item: null, rosette: L.rosette ? [X0 + 1, Y0 - 14] : null };
  }

  // hero
  const st = heroState(pose, u, t, travel, seed, dir);
  st.smile = expression === "smile";
  st.hatOff = hatOff;
  st.blink = st.blink || (blinkNow && !["sigh"].includes(pose));
  const key = `h:${sk}:${pose}:${st.armL}:${st.armR}:${st.legs}:${st.bodyDy}:${st.headDy}:${st.featDy}:${st.blink ? 1 : 0}:${st.smile ? 1 : 0}:${st.lean}:${st.collar ? 1 : 0}:${st.item}:${hatOff ? 1 : 0}`;
  const spr = buildHero(key, L, st);
  const left = X0 - spr.C;
  const top = Y0 - 56 - spr.TOP;
  // A plain chair back behind a seated figure.
  if (chair && st.seated) {
    const cy = Y0 - 56 + 18;
    g.rect(X0 - 12, cy, 24, 26, "K");
    g.rect(X0 - 11, cy + 1, 22, 24, "D");
    g.rect(X0 + 7, cy + 1, 4, 24, "d");
  }
  if (rim) rimPass(spr, spr.TOP + 34 + spr.by);
  blit(g, rim ? spr.rimG : spr.G, left, top, map);
  const hands = spr.hands.map(([hx, hy]) => [left + spr.C + hx, top + spr.TOP + hy]);
  let itemBox = null;
  const fy0 = Y0 - 56;
  if (st.item === "card") itemBox = { x: X0 - 7, y: fy0 + 21 + st.bodyDy, w: 14, h: 10 };
  if (st.item === "over") {
    const what = item || (L.hat !== "none" ? "hat" : "paper");
    const hyTop = Math.min(hands[0][1], hands[1][1]);
    if (what === "hat" && L.hat === "stovepipe") {
      // the hat held over the head, crown up: brim 12 px, crown 8 px
      const bx = X0 - 7;
      const byy = hyTop - 1;
      g.rect(bx - 1, byy - 1, 16, 3, "K");
      g.rect(bx, byy, 14, 1, map.Z);
      g.rect(bx + 11, byy, 3, 1, map.z);
      g.rect(bx + 2, byy - 10, 10, 10, "K");
      g.rect(bx + 3, byy - 9, 8, 9, map.Z);
      g.rect(bx + 9, byy - 9, 2, 9, map.z);
      g.rect(bx + 3, byy - 2, 8, 1, map.b);
      itemBox = { x: bx, y: byy - 10, w: 14, h: 11 };
    } else {
      // a sheet held flat over the head like a roof (paper, newspaper or card)
      const fill = (itemKeys && itemKeys[0]) || "W";
      const shade = (itemKeys && itemKeys[1]) || "b";
      const bx = X0 - 10;
      const byy = hyTop - 3;
      g.rect(bx - 1, byy - 1, 22, 5, "K");
      g.rect(bx, byy, 20, 3, fill);
      g.rect(bx, byy + 2, 20, 1, shade);
      g.rect(bx + 9, byy, 2, 3, shade);
      itemBox = { x: bx, y: byy, w: 20, h: 3 };
    }
    // the hands over the item's edges
    for (const [hx, hy] of hands) {
      g.rect(hx - 1, hy - 1, 3, 3, "K");
      g.rect(hx, hy, 1, 1, map.A);
    }
  }
  if (item === "hat" && L.hat === "stovepipe" && st.item !== "over" && st.item !== "card") {
    // The hat in his hand, hanging by the brim at his side (screen left), crown down.
    const [hx, hy] = hands[0];
    const bx = hx - 5;
    const byy = hy;
    g.rect(bx - 1, byy - 1, 12, 3, "K");
    g.rect(bx, byy, 10, 1, map.Z);
    g.rect(bx + 1, byy + 1, 8, 9, "K");
    g.rect(bx + 2, byy + 1, 6, 7, map.Z);
    g.rect(bx + 6, byy + 1, 2, 7, map.z);
    g.rect(bx + 2, byy + 2, 6, 1, map.b);
    g.rect(hx - 1, hy - 1, 3, 3, "K");
    g.rect(hx, hy, 1, 1, map.A);
    itemBox = { x: bx, y: byy, w: 10, h: 9 };
  }
  const headTop = fy0 + spr.hy;
  return {
    hands,
    head: { x: X0 - 6, y: headTop, w: 12, h: 13 },
    eyes: fy0 + spr.hy + 6 + st.featDy,
    top: L.hat === "stovepipe" && st.item !== "over" ? headTop - 7 : headTop - 2,
    item: itemBox,
    rosette: L.rosette ? [X0 + 3, fy0 + 19 + spr.by] : null,
  };
}

/** Add a lit-rim copy of a built sprite (cached on the sprite): the cloth cells on the silhouette's left edge take role X. */
function rimPass(spr, maxRow = Infinity) {
  if (spr.rimG) return;
  const G = spr.G.map((r) => r.slice());
  const H = G.length;
  const W = G[0].length;
  const marks = [];
  for (let Y = 1; Y < Math.min(H, maxRow); Y++)
    for (let X = 1; X < W; X++) {
      const v = G[Y][X];
      // Cloth only (suit, cape, hat): hair and skin keep their colours, so a likeness never changes under the rim.
      if (!"SsVvZz".includes(v)) continue;
      const edge = (xx, yy) => G[yy][xx] === "K" && (xx === 0 || G[yy][xx - 1] === ".");
      if (edge(X - 1, Y)) marks.push([X, Y]);
    }
  for (const [X, Y] of marks) G[Y][X] = "X";
  spr.rimG = G;
}

// ---------------------------------------------------------------------------
// Catalogue

const DEMO_LOOKS = [
  { seed: 1, hair: { shape: "combed", keys: ["w", "q"] }, glasses: "round", tie: { style: "bow", key: "a" }, suit: { keys: ["q", "a"], cut: "double" }, rosette: ["C", "i"] },
  { seed: 2, hair: { shape: "fringe", keys: ["h", "p"] }, expression: "smile", tie: { key: "a" }, rosette: ["O", "o"] },
  { seed: 3, skin: ["3", "4"], hair: { shape: "cropped", keys: ["K", "a"], temples: "w" }, build: "slim", pin: "y", rosette: ["C", "i"] },
  { seed: 4, hair: { shape: "swept", keys: ["Y", "y"] }, build: "broad", jaw: "round", suit: { keys: ["q", "a"], jacket: "open" }, tie: { key: "m" }, pin: "y", rosette: ["O", "o"] },
  { seed: 5, hair: { shape: "unruly", keys: ["a", "K"] }, facial: "chinCurtain", hat: "stovepipe", jaw: "long", build: "slim", collar: "wing", suit: { keys: ["a", "K"], cut: "frock" }, tie: { style: "bow", key: "K" }, rosette: ["O", "o"] },
];

export const meta = [
  {
    name: "people.notable",
    tags: ["people", "likeness", "hero", "bust", "street", "portrait", "front"],
    params: {
      scale: "hero (56 px) | bust (40x48) | street (22 px)",
      spec: "notableLook(): skin, hair { shape: short|cropped|combed|back|full|pompadour|forelock|swept|thin|fringe|balding|unruly|bald, keys, part, strand, temples }, facial: none|chinCurtain|moustache, glasses: none|round|pinceNez|aviator, hat: none|stovepipe, build: slim|medium|broad, jaw: oval|round|long, suit { keys, cut: single|double|frock, jacket: buttoned|open, cape }, collar: normal|wing, tie { style: long|slim|bow|none, key, pattern: plain|dots }, pin, pocketSquare, rosette, seed",
      pose: NOTABLE_POSES.join("|"),
      expression: "neutral|smile",
      u: "0-1 (stepOut, headTip, sigh)",
      t: "s",
      travel: "px (walk)",
      item: "card|paper|hat",
      rim: "key (lit rim)",
    },
    demo: {
      w: 360,
      h: 78,
      draw: (g, t) => {
        DEMO_LOOKS.forEach((s, i) => notable(g, 18 + i * 30, 76, { spec: s, t, pose: i === 4 ? "hatOver" : "stand", expression: s.expression }));
        DEMO_LOOKS.slice(0, 3).forEach((s, i) => notable(g, 160 + i * 44, 22, { scale: "bust", spec: s, t }));
        DEMO_LOOKS.forEach((s, i) => notable(g, 300 + i * 11, 76, { scale: "street", spec: s, t, pose: "walk", travel: t * 24 + i * 3 }));
      },
    },
  },
  {
    name: "people.notable poses",
    tags: ["people", "likeness", "pose", "hero"],
    params: { pose: NOTABLE_POSES.join("|") },
    demo: {
      w: NOTABLE_POSES.length * 30 + 10,
      h: 82,
      draw: (g, t) => NOTABLE_POSES.forEach((p, i) => notable(g, 18 + i * 30, 80, { spec: DEMO_LOOKS[i % 4], pose: p, t, travel: t * 24, u: (t % 1.2) / 1.2, item: "paper" })),
    },
  },
];
