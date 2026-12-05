// Walking seats: a chair (or a desk) that stands up on two little legs and
// waddles off, and a crowd of them, one per seat, following a path. The
// numbers-as-pictures device: a count becomes that many walkers, never
// trimmed, with the exact figure on a placard carried by the leader.
// Re-exported as props.walkingChair, props.chairCrowd, props.pathAt.
//
// Every walker carries its code three ways: the fill colour (keys), the
// SHAPE of its back (diamond | notch = square with an ink notch top right |
// round), and from size "l" a LETTER on the back. Party marks sit on ink: the
// coloured panel always has a 1 px K outline, so it reads on wood, grass or
// sand too. Nothing here names a party: the film passes keys, shape and letter.
//
// Sizes (front view; the chair faces the camera and waddles, so one drawing
// serves every direction):
//   dot  1x2       (a row of 41 tiny buildings)
//   s    5x8       street scale (people 22 px): back 5x5, seat, 2 px legs
//   m    9x12      close shots: back 7x7 with a highlight
//   l    13x18     hero close-ups: back 11x11 with the letter
// Desks (kind "desk"): s 7x6, m 11x10, l 15x15, a party-coloured lid, the
// shape lens on the front panel.
//
// Animation: stand 0-1 (crouch, legs grow, a hop; the four wooden chair legs
// fold away), travel (px walked: a 4-drawing waddle, one drawing per stride,
// so feet never slide), rot (quarter turns, a tumble). 10 fps-friendly: the
// drawing changes with distance, not with t.

import { hash } from "../runtime/rng.js";
import { grid, rows, memo } from "./sprites.js";

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

const SIZES = {
  s: { back: 5, r: 2, seatW: 5, seatH: 1, chairLegs: 2, legs: 2, stride: 2, lean: 1, hl: false, letter: false },
  m: { back: 7, r: 3, seatW: 9, seatH: 2, chairLegs: 3, legs: 3, stride: 3, lean: 1, hl: true, letter: false },
  l: { back: 11, r: 5, seatW: 13, seatH: 3, chairLegs: 4, legs: 4, stride: 4, lean: 1, hl: true, letter: true },
};
const DESKS = {
  s: { w: 7, lid: 2, front: 2, lens: 0, legs: 2, stride: 2, chairLegs: 1 },
  m: { w: 11, lid: 2, front: 5, lens: 3, legs: 3, stride: 3, chairLegs: 2 },
  l: { w: 15, lid: 3, front: 7, lens: 5, legs: 4, stride: 4, chairLegs: 3 },
};

// Placeholders in the built rows: "*" fill, "+" shade, "#" letter.
const inBack = (shape, n, dx, dy) => {
  const r = (n - 1) / 2;
  if (shape === "diamond") return Math.abs(dx - r) + Math.abs(dy - r) <= r;
  if (shape === "round") return (dx - r) ** 2 + (dy - r) ** 2 <= r * r + r * 0.6;
  return dx >= 0 && dy >= 0 && dx < n && dy < n;
};

/** The back panel (n x n incl. its ink edge) painted into G at (ox, oy). */
function paintBack(G, ox, oy, n, shape, { hl = false, letterRows = null } = {}) {
  const inner = (dx, dy) => inBack(shape, n, dx, dy);
  for (let dy = 0; dy < n; dy++) {
    for (let dx = 0; dx < n; dx++) {
      if (!inner(dx, dy)) continue;
      const edge = !inner(dx - 1, dy) || !inner(dx + 1, dy) || !inner(dx, dy - 1) || !inner(dx, dy + 1);
      let k = edge ? "K" : "*";
      if (!edge && !inner(dx, dy + 2)) k = "+"; // bottom shade
      if (!edge && !inner(dx + 2, dy) && shape !== "diamond") k = "+"; // right shade (square, round)
      G[oy + dy][ox + dx] = k;
    }
  }
  if (shape === "notch") {
    const nn = n >= 9 ? 2 : 1;
    for (let a = 0; a < nn; a++) for (let b = 0; b < nn; b++) G[oy + 1 + a][ox + n - 2 - b] = "K";
  }
  if (hl) {
    // A shine pixel near the top left of the fill.
    const c = (n - 1) / 2;
    const hx = shape === "diamond" ? c - 1 : 2;
    const hy = shape === "diamond" ? 2 : 2;
    if (G[oy + hy] && G[oy + hy][ox + hx] === "*") G[oy + hy][ox + hx] = "W";
  }
  if (letterRows) {
    const c = Math.floor(n / 2);
    letterRows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) if (row[rx] === "1") G[oy + c - 2 + ry][ox + c - 2 + rx] = "#";
    });
  }
}

// 5x5 letters for the "l" back (cap height 5, matching the house font).
const LETTERS = {
  R: ["1111.", "1...1", "1111.", "1..1.", "1...1"],
  D: ["1111.", "1...1", "1...1", "1...1", "1111."],
  I: ["11111", "..1..", "..1..", "..1..", "11111"],
  "?": [".111.", "1...1", "..11.", ".....", "..1.."],
};
const letterRowsOf = (ch) => (LETTERS[ch] || null);

/**
 * Build one drawing: kind chair|desk, size s|m|l, shape, frame (0-3 walk,
 * -1 = no walk), legs (cartoon leg length, 0 = sitting on chair legs),
 * chairLegs (wooden legs shown, px), lean (-1|0|1), letter.
 * Returns { rows, w, h, ox (centre col), foot (row index of the ground) }.
 */
const build = memo((kind, size, shape, frame, legs, chairLegs, lean, letter, dir) => {
  const isDesk = kind === "desk";
  const S = isDesk ? DESKS[size] : SIZES[size];
  const W = (isDesk ? S.w : Math.max(S.seatW, S.back)) + 4;
  const bodyH = isDesk ? S.lid + S.front + 1 : S.back + S.seatH;
  const legH = Math.max(legs, chairLegs, 1);
  const H = bodyH + legH;
  const G = grid(W, H);
  const cx = Math.floor(W / 2);
  const top = 0; // body top row; legs below it, the ground row is H - 1
  if (!isDesk) {
    // Back panel, shifted by the waddle lean on its upper half.
    const bx = cx - Math.floor(S.back / 2);
    paintBack(G, bx, top, S.back, shape, { hl: S.hl, letterRows: S.letter && letter ? letterRowsOf(letter) : null });
    // Seat: a wooden board (lit top D, shade d) in an ink outline.
    const sx = cx - Math.floor(S.seatW / 2);
    const sy = top + S.back;
    for (let r = 0; r < S.seatH; r++) {
      for (let c = 0; c < S.seatW; c++) {
        const edge = c === 0 || c === S.seatW - 1 || (S.seatH > 1 && r === S.seatH - 1);
        G[sy + r][sx + c] = edge ? "K" : r === 0 ? "D" : "d";
      }
    }
    if (S.seatH === 1) {
      G[sy][sx] = "K";
      G[sy][sx + S.seatW - 1] = "K";
    }
  } else {
    // Desk: a party-coloured lid, a wooden front with the shape lens.
    const dx0 = cx - Math.floor(S.w / 2);
    for (let r = 0; r < S.lid + S.front + 1; r++) {
      for (let c = 0; c < S.w; c++) {
        const edge = c === 0 || c === S.w - 1 || r === 0 || r === S.lid + S.front;
        let k = edge ? "K" : r < S.lid ? (r === S.lid - 1 && S.lid > 1 ? "+" : "*") : r === S.lid ? "K" : "D";
        if (!edge && r > S.lid && (c === 1 || r === S.lid + S.front - 1)) k = "d";
        G[top + r][dx0 + c] = k;
      }
    }
    if (S.lens) {
      const n = S.lens + 2;
      const lx = cx - Math.floor(n / 2);
      const ly = top + S.lid + 1 + Math.floor((S.front - n) / 2);
      paintBack(G, lx, ly, n, shape, {});
    }
  }
  // The waddle: the whole body sways 1 px over its legs.
  if (lean) {
    for (let r = 0; r < bodyH; r++) {
      const line = G[r].slice();
      for (let c = 0; c < W; c++) G[r][c] = line[c - lean] ?? ".";
    }
  }
  // Legs: rows bodyH .. H - 1 (the ground row).
  const legTop = bodyH;
  const span = isDesk ? S.w : S.seatW;
  const lx0 = cx - Math.floor(span / 2);
  for (let r = 0; r < chairLegs; r++) {
    // Wooden chair legs at the corners (they fold up as the cartoon legs grow).
    G[legTop + r][lx0 + (span > 5 ? 1 : 0)] = "K";
    G[legTop + r][lx0 + span - 1 - (span > 5 ? 1 : 0)] = "K";
  }
  if (legs > 0) {
    // Two cartoon legs under the seat; a lifted leg is 1 px short (the foot is up).
    const thick = size === "l" ? 2 : 1;
    const gapX = size === "s" ? 1 : size === "m" ? 2 : 3;
    const legsX = [cx - gapX - (thick - 1), cx + gapX];
    const lift = [frame === 0 ? 1 : 0, frame === 2 ? 1 : 0];
    legsX.forEach((lxp, k) => {
      const len = legs - lift[k];
      for (let r = 0; r < len; r++) for (let q = 0; q < thick; q++) G[legTop + r][lxp + q] = "K";
      if (size !== "s") {
        // Feet point the way it walks (outward when it stands still).
        const out = dir !== 0 ? dir : k === 0 ? -1 : 1;
        const fx = out < 0 ? lxp - 1 : lxp + thick;
        const fy = legTop + len - 1;
        if (fx >= 0 && fx < W) G[fy][fx] = "K";
      }
    });
  }
  return { rows: rows(G), w: W, h: H, ox: cx, foot: H - 1 };
});

/**
 * One walking seat with its feet on (x, y).
 *   kind     "chair" | "desk"
 *   size     "dot" | "s" | "m" | "l"
 *   keys     { fill, shade } (default O / o); shape "diamond" | "notch" | "round"
 *   letter   "R" | "D" | ... on the back from size l (any of R D I ?)
 *   stand    0-1: 0 = sits on its wooden legs; crouch, legs grow, hop, 1 = up
 *   travel   px walked (drives the 4-drawing waddle and its bob); dir -1|0|1
 *   rot      quarter turns 0-3 (a tumble); dim: draw the shade only (in a crowd's back rows)
 *   tone     null | "dark": the seat sits outside the light (fill -> shade, wood -> a / K)
 * Returns { x, y, top, w, h } (top = the back's top row).
 */
export function walkingChair(g, x, y, { kind = "chair", size = "s", keys = {}, shape = "diamond", letter = null, stand = 1, travel = null, dir = 0, rot = 0, t = 0, seed = 1, dim = false, tone = null } = {}) {
  const fill = keys.fill || "O";
  const shade = keys.shade || "o";
  x = Math.round(x);
  y = Math.round(y);
  if (size === "dot") {
    const f = travel != null ? Math.floor(Math.abs(travel) / 1.5) & 1 : 0;
    g.px(x, y - 1 - (stand > 0.5 && f ? 1 : 0), dim ? shade : fill);
    g.px(x, y - (stand > 0.5 && f ? 1 : 0), shade);
    return { x, y, top: y - 2, w: 1, h: 2 };
  }
  const S = kind === "desk" ? DESKS[size] || DESKS.s : SIZES[size] || SIZES.s;
  const st = clamp01(stand);
  // Stand: 0-0.3 crouch (body 1 px down), 0.3-0.7 legs grow, 0.7-1 hop and land.
  let legs = 0;
  let chairLegs = S.chairLegs;
  let bob = 0;
  if (st > 0) {
    if (st < 0.3) bob = 1;
    else if (st < 0.7) {
      const u = (st - 0.3) / 0.4;
      legs = Math.max(1, Math.round(S.legs * u));
      chairLegs = Math.max(0, Math.round(S.chairLegs * (1 - u)));
    } else {
      legs = S.legs;
      chairLegs = 0;
      const u = (st - 0.7) / 0.3;
      bob = -Math.round(Math.sin(u * Math.PI) * (size === "s" ? 2 : 3));
    }
  }
  let frame = -1;
  let lean = 0;
  if (st >= 1 && travel != null) {
    frame = Math.floor(Math.abs(travel) / S.stride) & 3;
    lean = frame === 0 ? -S.lean || -1 : frame === 2 ? 1 : 0;
    if (frame === 1 || frame === 3) bob = 1;
    if (S.lean === 0) lean = 0;
  }
  const spr = build(`${kind}|${size}|${shape}|${frame}|${legs}|${chairLegs}|${lean}|${letter}|${dir}`, kind, size, shape, frame, legs, chairLegs, lean, letter, dir);
  let rws = spr.rows.map((r) => r.replace(/\*/g, dim ? shade : fill).replace(/\+/g, shade).replace(/#/g, "W"));
  // tone "dark": outside the light (wood and marks drop to the dark keys).
  if (tone === "dark") rws = rws.map((r) => r.replace(new RegExp(`[${fill}]`, "g"), shade).replace(/D/g, "a").replace(/d/g, "K").replace(/W/g, "m"));
  let w = spr.w;
  let h = spr.h;
  const q = ((rot % 4) + 4) % 4;
  if (q) {
    for (let k = 0; k < q; k++) {
      const R = [];
      for (let c = 0; c < w; c++) {
        let line = "";
        for (let r = h - 1; r >= 0; r--) line += rws[r][c];
        R.push(line);
      }
      rws = R;
      [w, h] = [h, w];
    }
  }
  const left = x - Math.floor(w / 2);
  const top = y - h + 1 + bob;
  g.sprite(rws, left, top);
  return { x, y, top, w, h };
}

// ------------------------------------------------------------ paths

/** Length of a polyline [[x, y], ...]. */
export function pathLength(path) {
  let L = 0;
  for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return L;
}

/**
 * Point at distance d along a polyline (corners included); beyond the end it
 * keeps going along the last segment, before the start along the first.
 * Returns { x, y, dx, dy } (unit direction of travel).
 */
export function pathAt(path, d) {
  if (path.length === 1) return { x: path[0][0], y: path[0][1], dx: 1, dy: 0 };
  let acc = 0;
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1];
    const [bx, by] = path[i];
    const L = Math.hypot(bx - ax, by - ay) || 1e-9;
    const last = i === path.length - 1;
    if (d <= acc + L || last) {
      const u = i === 1 && d < 0 ? d / L : (d - acc) / L;
      return { x: ax + (bx - ax) * u, y: ay + (by - ay) * u, dx: (bx - ax) / L, dy: (by - ay) / L };
    }
    acc += L;
  }
  const p = path[path.length - 1];
  return { x: p[0], y: p[1], dx: 0, dy: 1 };
}

/**
 * A crowd of `count` walking seats, one per seat, filing out along `path`
 * (from its first point: a door) and spreading into lanes as they go.
 *   count     exact number of walkers (never trimmed: off-frame ones still count)
 *   start     time the first one stands up (same clock as t); gap s between departures
 *   pace      px/s; spread px of lane width once out (lanes ramp in over `spreadIn` px)
 *   standDur  s spent standing up at the door before walking
 *   end       "exit" (walk on past the end, out of frame) | "vanish" (gone at
 *             the end: walked in through a door) | "stop" (queue up at the end)
 *   stampede  0-1: faster, bunched, bouncier, a few tumble
 *   label     text on a placard carried by the leader (the exact figure);
 *             labelKeys { paper, ink, pole }; labelClamp keeps it in frame
 *   kind, size, keys, shape, letter as walkingChair
 * Draws back to front (by y). Returns { walkers: [{ i, x, y, state }],
 * leader: [x, y] | null, out: n walked past the end, label: rect | null }.
 */
export function chairCrowd(g, path, opts = {}) {
  const {
    count = 10, start = 0, gap = null, within = null, abreast = null, pace = 18, spread = 12, spreadIn = 14, standDur = 0.5, end = "exit",
    stampede = 0, label = null, labelKeys = {}, labelClamp = true, kind = "chair", size = "s", keys = {}, shape = "diamond",
    letter = null, t = 0, seed = 1,
  } = opts;
  const n = Math.max(0, Math.floor(count));
  const L = pathLength(path);
  const st = clamp01(stampede);
  const pitch = size === "dot" ? 1.5 : size === "s" ? 6 : size === "m" ? 10 : 15;
  // They leave the door in ranks of `abreast`, one rank per pitch of travel
  // (or all of them within `within` seconds).
  const ab = Math.max(1, abreast ?? Math.max(1, Math.floor(spread / pitch)));
  const gp = gap ?? (within != null ? within / Math.max(1, n) : (pitch * (1 - 0.4 * st)) / (pace * (1 + 1.2 * st)) / ab);
  const items = [];
  let outN = 0;
  for (let i = 0; i < n; i++) {
    const jit = hash(seed, i, 1);
    const depart = start + i * gp + (jit - 0.5) * gp * 0.6;
    const p = pace * (1 + 1.2 * st) * (0.88 + hash(seed, i, 2) * 0.24);
    const age = t - depart;
    if (age < 0) continue;
    const walkT = age - standDur;
    let d = walkT > 0 ? walkT * p : 0;
    let state = walkT > 0 ? "walk" : "stand";
    if (end === "stop") {
      const slot = Math.floor(i / Math.max(1, Math.round(spread / pitch) + 1));
      d = Math.min(d, Math.max(0, L - slot * pitch));
      if (d >= L - slot * pitch - 0.01 && walkT > 0) state = "rest";
    }
    if (d > L) {
      outN++;
      if (end === "vanish") continue;
    }
    const P = pathAt(path, d);
    // Lane offset, perpendicular to travel, ramping in after the door.
    const slotU = ab > 1 ? (i % ab) / (ab - 1) - 0.5 : 0;
    const lane = (slotU * 0.8 + (hash(seed, i, 3) - 0.5) * (ab > 1 ? 0.5 / ab + 0.15 : 1)) * spread * clamp01(d / Math.max(1, spreadIn));
    const nx = -P.dy;
    const ny = P.dx;
    const bounce = st > 0 && state === "walk" ? Math.round(Math.abs(Math.sin(d * 0.35 + i)) * 2 * st) : 0;
    const x = P.x + nx * lane;
    const y = P.y + ny * lane - bounce;
    const dirx = Math.abs(P.dx) > 0.3 ? Math.sign(P.dx) : 0;
    const tumble = st > 0.5 && hash(seed, i, 4) < 0.06 * st ? Math.floor(d / 6) % 4 : 0;
    items.push({ i, x, y, d, state, dirx, tumble, standU: walkT > 0 ? 1 : clamp01(age / Math.max(0.01, standDur)) });
  }
  items.sort((a, b) => a.y - b.y || a.i - b.i);
  for (const it of items) {
    walkingChair(g, it.x, it.y, {
      kind, size, keys, shape, letter, seed: seed + it.i,
      stand: it.standU, travel: it.state === "walk" ? it.d + it.i : null, dir: it.dirx, rot: it.tumble, t,
    });
  }
  // The leader: the walker furthest along (the first out).
  let lead = null;
  for (const it of items) if (!lead || it.d > lead.d) lead = it;
  let lab = null;
  if (label && lead) {
    const K = { paper: "W", ink: "K", pole: "d", ...labelKeys };
    const m = g.measure(label, { font: "silkscreen" });
    const w = m.w + 3;
    const h = 9;
    const hS = size === "dot" ? 2 : size === "s" ? 8 : size === "m" ? 12 : 18;
    const poleH = 5;
    let lx = Math.round(it0(lead.x) - w / 2);
    let ly = Math.round(lead.y - hS - poleH - h);
    if (labelClamp) {
      const minX = -g.ox + 2;
      const maxX = -g.ox + g.width - w - 2;
      lx = Math.max(minX, Math.min(maxX, lx));
      ly = Math.max(-g.oy + 2, ly);
    }
    const px = Math.round(Math.max(lx + 2, Math.min(lx + w - 3, lead.x)));
    g.rect(px, ly + h, 1, Math.max(1, Math.round(lead.y - hS) - (ly + h)), K.pole);
    g.rect(lx - 1, ly - 1, w + 2, h + 2, "K");
    g.rect(lx, ly, w, h, K.paper);
    g.rect(lx, ly + h - 1, w, 1, "w");
    g.text(label, lx + 1, ly - 1, { font: "silkscreen", color: K.ink }); // ink rows ly+2..ly+6
    lab = { x: lx - 1, y: ly - 1, w: w + 2, h: h + 2 };
  }
  return { walkers: items.map(({ i, x, y, state }) => ({ i, x, y, state })), leader: lead ? [lead.x, lead.y] : null, out: outN, label: lab };
}
const it0 = (v) => v;

// ------------------------------------------------------------ meta

const ground = (g, top = "v", k = "u") => {
  g.rect(0, 0, g.width, g.height, top);
  for (let y = 4; y < g.height; y += 6) g.rect(0, y, g.width, 1, k);
};
const R = { keys: { fill: "O", shade: "o" }, shape: "diamond", letter: "R" };
const D = { keys: { fill: "C", shade: "i" }, shape: "notch", letter: "D" };
const GREY = { keys: { fill: "w", shade: "m" }, shape: "round", letter: null };

export const meta = [
  {
    name: "props.walkingChair",
    tags: ["props", "seat", "chair", "walker", "data", "character", "count"],
    params: { kind: "chair | desk", size: "dot | s | m | l", keys: "{ fill, shade }", shape: "diamond | notch | round", letter: "R | D | I | ?", stand: "0-1", travel: "px", dir: "-1 | 0 | 1", rot: "0-3 quarter turns", t: "s" },
    demo: {
      w: 300,
      h: 92,
      draw: (g, t) => {
        ground(g);
        // Top: each size, standing up over 1 s, then waddling in place.
        const u = (t % 2) / 1;
        ["s", "m", "l"].forEach((size, k) => {
          [R, D, GREY].forEach((p, j) => {
            const x = 12 + k * 62 + j * (size === "s" ? 10 : size === "m" ? 16 : 22) + (size === "l" ? 10 : 0);
            walkingChair(g, x, 40, { ...p, size, stand: Math.min(1, u), travel: u > 1 ? (u - 1) * 30 : t * 12, t });
          });
        });
        walkingChair(g, 230, 40, { ...R, size: "dot", travel: t * 8, t });
        walkingChair(g, 234, 40, { ...D, size: "dot", travel: t * 8 + 1, t });
        // Bottom: desks, sitting and walking; a tumble.
        [R, D].forEach((p, j) => {
          walkingChair(g, 16 + j * 14, 84, { ...p, kind: "desk", size: "s", stand: 0, t });
          walkingChair(g, 52 + j * 18, 84, { ...p, kind: "desk", size: "m", travel: t * 12, t });
          walkingChair(g, 100 + j * 24, 84, { ...p, kind: "desk", size: "l", travel: t * 16, t });
          walkingChair(g, 160 + j * 14, 84, { ...p, size: "s", stand: 0, t });
          walkingChair(g, 196 + j * 18, 84, { ...p, size: "m", rot: Math.floor(t * 6) % 4, t });
        });
      },
    },
  },
  {
    name: "props.chairCrowd",
    tags: ["props", "crowd", "seats", "walkers", "data", "count", "label"],
    params: { count: "n (one per seat)", start: "s", gap: "s", pace: "px/s", spread: "px", standDur: "s", end: "exit | vanish | stop", stampede: "0-1", label: "text", kind: "chair | desk", size: "dot | s | m | l", keys: "{ fill, shade }", shape: "diamond | notch | round", t: "s", seed: "int" },
    demo: {
      w: 320,
      h: 120,
      draw: (g, t) => {
        ground(g);
        // A door at the top of a flight of steps; the crowd files down and turns left.
        g.rect(60, 4, 16, 20, "K");
        for (let k = 0; k < 6; k++) g.rect(46 - k * 2, 24 + k * 3, 44 + k * 4, 3, k % 2 ? "W" : "v");
        chairCrowd(g, [[68, 24], [68, 44], [60, 70], [-30, 96]], { count: 56, ...D, start: 0, pace: 34, spread: 26, within: 1.6, t: t * 2.5, label: "HOUSE −56", seed: 3 });
        g.rect(230, 4, 16, 20, "K");
        chairCrowd(g, [[238, 24], [238, 44], [250, 70], [360, 100]], { count: 8, kind: "desk", ...R, start: 0, pace: 26, spread: 14, t: t * 2.5, label: "SENATE −8", seed: 5 });
        chairCrowd(g, [[150, 20], [150, 110]], { count: 125, ...D, size: "dot", start: 0, pace: 40, stampede: 1, spread: 30, within: 1.2, t: t * 1.2, seed: 9 });
      },
    },
  },
];
