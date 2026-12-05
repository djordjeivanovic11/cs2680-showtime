// Industry: factory halls (outside and in), assembly lines, overhead body
// conveyors, presses, robot arms, crates of parts, foundry pours, sun shafts,
// spark showers and wall counters. Pure, seeded, t-aware.
//
// Street scale is 11 px/m (people 20-22 px, a small car body 38x15) unless a
// doc comment says otherwise. Light comes from the left: left edges catch
// light, right edges and undersides take the shade key. Nothing here names a
// maker or carries a logo: films pass labels and colours in.
//
// Animation: machines and bodies that move as objects (conveyor slats, bodies,
// trolleys) move every frame by distance; sprite-like parts (press rams, robot
// poses, workers shifting weight, curtains) step at 10 fps; particles
// (sparks, smoke, steam, dust motes) and light flicker move every frame.

import { hash, noise1 } from "../runtime/rng.js";
import { step } from "../runtime/clock.js";
import * as vehicles from "./vehicles.js";
import * as people from "./people.js";
import * as fx from "./fx.js";

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (u) => {
  u = clamp01(u);
  return u * u * (3 - 2 * u);
};
const mod = (a, n) => ((a % n) + n) % n;
const lerp = (a, b, u) => a + (b - a) * u;

/** Round-capped thick segment (radius r) for arms, cables and links. */
function bar(g, x0, y0, x1, y1, r, key) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    g.ellipse(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, r, r, key);
  }
}

// ---------------------------------------------------------------------------
// Particles: sparks and smoke
// ---------------------------------------------------------------------------

/**
 * Spark shower from a weld or grinder at (x, y). Bursts on a cycle
 * (`period` s, the first `burst` s struck), each spark a ballistic 1-px head
 * with a short trail cooling l -> Y -> x, bouncing once off `floor` (a y) if
 * given. A flickering glow sits on the source while the arc is struck.
 * Particles move every frame. `angle` (deg, -90 = up) and `spread` (deg)
 * aim the fan; `on: false` draws nothing (the gun is idle).
 */
export function sparkShower(g, x, y, { t = 0, seed = 1, period = 1.4, burst = 0.55, count = 16, speed = 44, angle = -100, spread = 150, gravity = 170, life = 0.75, floor = null, glow = true, on = true } = {}) {
  if (!on || count <= 0) return;
  const tt = t + hash(seed, 99) * period;
  const n = Math.floor(tt / period);
  const tb = tt - n * period;
  if (glow && tb < burst) {
    const f = hash(seed, n, Math.floor(t * 30));
    g.ditherEllipse(x, y, 4 + f * 2, 3 + f * 2, "x");
    g.ellipse(x, y, 1.6, 1.6, f < 0.3 ? "Y" : "l");
    g.px(x, y, "W");
  }
  for (const m of [n, n - 1]) {
    const local = m === n ? tb : tb + period;
    for (let j = 0; j < count; j++) {
      const e = hash(seed, m, j, 1) * burst;
      const age = local - e;
      const lj = life * (0.45 + hash(seed, m, j, 2) * 0.75);
      if (age < 0 || age > lj) continue;
      const a = ((angle + (hash(seed, m, j, 3) - 0.5) * spread) * Math.PI) / 180;
      const v = speed * (0.35 + hash(seed, m, j, 4) * 0.9);
      const pos = (s) => {
        const px = x + Math.cos(a) * v * s;
        let py = y + Math.sin(a) * v * s + 0.5 * gravity * s * s;
        if (floor != null && py > floor) py = floor - (py - floor) * 0.3;
        return [px, py];
      };
      const [px, py] = pos(age);
      const [qx, qy] = pos(Math.max(0, age - 0.05));
      const u = age / lj;
      g.line(qx, qy, px, py, "x");
      g.px(px, py, u < 0.3 ? "l" : u < 0.65 ? "Y" : "x");
    }
  }
}

/**
 * Smoke plume from a chimney mouth at (x, y): seeded puffs rise `height` px,
 * drift `drift` px downwind and grow, thinning out through ordered-dither
 * opacity. amount 0-1 scales puff count, size and density.
 */
export function plume(g, x, y, { t = 0, seed = 1, amount = 1, height = 80, drift = 36, period = 7, light = "w", shade = "m" } = {}) {
  if (amount <= 0) return;
  const N = Math.round(8 + amount * 10);
  const puffs = [];
  for (let i = 0; i < N; i++) {
    const a = mod(t / period + i / N + hash(seed, i) * 0.06, 1);
    puffs.push([a, i]);
  }
  puffs.sort((p, q) => q[0] - p[0]);
  for (const [a, i] of puffs) {
    const wob = noise1(seed + i, t * 0.35 + i * 3.1) * 3 * a;
    const px = x + a * drift * (0.8 + hash(seed, i, 1) * 0.4) + wob;
    const py = y - 2 - a * height;
    const r = (2.5 + a * 9) * (0.6 + amount * 0.4);
    const op = (a < 0.03 ? 0.6 + (a / 0.03) * 0.4 : 1 - (a - 0.03) / 0.97) * (0.5 + 0.45 * amount);
    const gg = g.opacity(op);
    gg.ellipse(px + 1, py + 1, r, r * 0.8, shade);
    gg.ellipse(px - 0.5, py - 0.5, r * 0.8, r * 0.65, light);
  }
}

// ---------------------------------------------------------------------------
// Factory, outside
// ---------------------------------------------------------------------------

/**
 * Factory works seen from outside at street scale: a brick hall with a
 * sawtooth roof (12 px teeth, glazed steep faces), bays of steel windows,
 * pilasters, a loading door, tall banded chimneys (120 px) with smoke, and an
 * optional gate (piers, sliding grille, gatehouse with a sign panel carrying
 * `label`, never a logo) to the right of the hall.
 * (x, y) is the bottom-centre of the hall; it spans w px, about `height` px
 * tall (wall + roof). Window panes are lit with probability `lit` and flick
 * on a 2 fps step. state: "working" | "quiet" (no smoke, few lights) |
 * "damaged" (holed roof, broken skylights and panes, no smoke). `edge` is the
 * sunlit-edge key on the cornice, pilasters and chimneys (pass the wall key at night).
 * era: "1950s" (tall arched windows) | "1980s" (ribbon windows, a clad
 * annex) | "2000s" (clad panels).
 */
export function factory(g, x, y, { w = 260, bays = 6, chimneys = 2, era = "1980s", wall = "T", shade = "Q", roof = "m", t = 0, seed = 1, smoke = 1, lit = 0.3, gate = true, label = null, state = "working", height = 66, edge = "y" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const x0 = x - Math.round(w / 2);
  const roofH = 12;
  const wallH = height - roofH;
  const top = y - wallH;
  const quiet = state === "quiet";
  const damaged = state === "damaged";
  const litP = damaged ? 0 : quiet ? lit * 0.25 : lit;
  const smokeAmt = damaged ? 0 : quiet ? 0 : smoke;

  // Chimneys behind the hall.
  for (let i = 0; i < chimneys; i++) {
    const f = chimneys === 1 ? 0.62 : 0.18 + (0.62 * i) / (chimneys - 1);
    const cx = x0 + Math.round(w * f + (hash(seed, i, 7) - 0.5) * 16);
    const ch = 120 - Math.round(hash(seed, i, 8) * 14);
    const ctop = y - ch;
    const bw = 6;
    const tw = 4;
    g.poly([[cx - bw - 1, top + 2], [cx - tw - 1, ctop], [cx + tw + 1, ctop], [cx + bw + 1, top + 2]], "K");
    g.poly([[cx - bw, top + 2], [cx - tw, ctop + 1], [cx + tw, ctop + 1], [cx + bw, top + 2]], wall);
    // Shade side and brick courses.
    for (let yy = ctop + 1; yy < top + 2; yy++) {
      const half = lerp(tw, bw, (yy - ctop) / (top + 2 - ctop));
      const rx = Math.round(cx + half);
      g.rect(rx - 2, yy, 2, 1, shade);
      g.px(Math.round(cx - half), yy, edge);
      if ((yy - ctop) % 6 === 3) g.rect(Math.round(cx - half) + 1, yy, Math.round(half * 2) - 3, 1, shade);
    }
    // Cream band and a dark cap.
    g.rect(cx - tw - 1, ctop + 6, tw * 2 + 2, 3, "K");
    g.rect(cx - tw, ctop + 7, tw * 2, 1, "W");
    g.rect(cx - tw - 2, ctop - 2, tw * 2 + 4, 3, "K");
    g.rect(cx - tw - 1, ctop - 1, tw * 2 + 2, 1, "a");
    plume(g, cx, ctop - 2, { t, seed: seed * 31 + i, amount: smokeAmt, height: 90, drift: 44 });
  }

  // Sawtooth roof: each tooth a glazed steep face (left) and a long slope.
  const tw = 16;
  const teeth = Math.ceil(w / tw);
  const rt = top - roofH;
  for (let k = 0; k < teeth; k++) {
    const xs = x0 + k * tw;
    const xe = Math.min(x0 + w, xs + tw);
    g.poly([[xs - 1, top + 1], [xs + 2, rt - 1], [xs + 5, rt - 1], [xe + 1, top + 1]], "K");
    g.poly([[xs + 4, rt + 1], [xe, top + 1], [xs + 4, top + 1]], roof);
    for (let yy = rt + 1; yy <= top; yy++) {
      const xr = Math.round(lerp(xs + 4, xe, (yy - rt) / (roofH + 1)));
      if (xr > xs + 4) g.px(xr - 1, yy, "w");
      if (yy > top - 4) g.rect(xs + 4, yy, Math.max(0, xr - xs - 5), 1, "c");
    }
    // Glazing: a 3 px band of sky-blue glass with a glint and one transom.
    const broken = damaged && hash(seed, k, 3) < 0.45;
    const night = lit >= 0.5 && hash(seed, k, 9) < litP;
    for (let yy = rt; yy <= top; yy++) {
      const gx = Math.round(lerp(xs + 1, xs + 3, (top - yy) / roofH));
      let key = night ? "y" : "B";
      if (yy === rt) key = night ? "l" : "h";
      if (yy === rt + Math.round(roofH / 2)) key = "K";
      if (broken && hash(seed, k, yy) < 0.6) key = "K";
      g.rect(gx, yy, 2, 1, key);
    }
    if (broken) {
      // Holed roof sheeting: jagged dark gaps along the slope.
      for (let i = 0; i < 4; i++) {
        const u = 0.2 + hash(seed, k, i, 5) * 0.6;
        const hx = Math.round(lerp(xs + 5, xe - 2, u));
        const hy = Math.round(lerp(rt + 1, top, u)) + 1;
        g.rect(hx, hy, 2 + Math.floor(hash(seed, k, i, 6) * 2), 2, "K");
        g.px(hx + 1, hy - 1, "K");
      }
    }
  }

  // Wall.
  g.rect(x0 - 1, top, w + 2, wallH, "K");
  g.rect(x0, top + 1, w, wallH - 1, wall);
  for (let i = 0; i < Math.round((w * wallH) / 90); i++) {
    const bx = x0 + 1 + Math.floor(hash(seed, i, 11) * (w - 4));
    const by = top + 4 + Math.floor(hash(seed, i, 12) * (wallH - 8));
    g.rect(bx, by, 2 + Math.floor(hash(seed, i, 13) * 2), 1, shade);
  }
  // Cornice and plinth.
  g.rect(x0, top + 1, w, 1, edge);
  g.rect(x0, top + 2, w, 2, shade);
  g.rect(x0, y - 4, w, 4, shade);
  g.rect(x0, y - 4, w, 1, "a");
  g.rect(x0 - 1, y - 1, w + 2, 1, "K");

  // Bays: pilasters and windows.
  const bw = w / bays;
  const doorBay = Math.floor(hash(seed, 5) * bays);
  let pane = 0;
  const paneKey = (px0, py0) => {
    pane++;
    const on = hash(seed, pane, 21) < litP;
    const flip = hash(seed, pane, step(t, 2) + Math.floor(hash(seed, pane, 22) * 50)) < 0.03;
    return (on !== flip) && !damaged ? "y" : damaged && hash(seed, pane, 23) < 0.3 ? "K" : "u";
  };
  const windowGrid = (wx, wy, ww, wh, cols, rowsN) => {
    g.rect(wx - 1, wy - 1, ww + 2, wh + 2, "K");
    const cw = (ww + 1) / cols;
    const rh = (wh + 1) / rowsN;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rowsN; r++) {
        const px0 = Math.round(wx + c * cw);
        const py0 = Math.round(wy + r * rh);
        const pw = Math.round(wx + (c + 1) * cw) - px0 - 1;
        const ph = Math.round(wy + (r + 1) * rh) - py0 - 1;
        const k = paneKey(px0, py0);
        g.rect(px0, py0, pw, ph, k);
        g.rect(px0, py0, pw, 1, k === "y" ? "l" : k === "u" ? "v" : "K");
      }
    }
    g.rect(wx - 1, wy + wh + 1, ww + 2, 1, "w");
  };
  for (let b = 0; b < bays; b++) {
    const bx = Math.round(x0 + b * bw);
    const bxe = Math.round(x0 + (b + 1) * bw);
    // Pilaster at the bay's left edge: lit left face, shade right face.
    if (b > 0) {
      g.rect(bx - 2, top + 4, 4, wallH - 8, shade);
      g.rect(bx - 2, top + 4, 1, wallH - 8, edge);
    }
    const inner = bxe - bx - 10;
    if (b === doorBay && era !== "2000s") {
      // Loading door, rolled up two thirds: warm light and machinery inside.
      const dw = Math.min(30, inner);
      const dx = bx + Math.round((bxe - bx - dw) / 2);
      const dh = Math.min(30, wallH - 14);
      const dy = y - 4 - dh;
      g.rect(dx - 2, dy - 2, dw + 4, dh + 2, "K");
      g.rect(dx, dy, dw, dh, "a");
      if (!damaged) {
        g.sparse(dx, dy + Math.round(dh * 0.5), dw, Math.round(dh * 0.5), "y");
        g.rect(dx, dy + dh - 2, dw, 2, "y");
      }
      const roll = Math.round(dh * 0.38);
      g.rect(dx, dy, dw, roll, "m");
      for (let ry = dy + 1; ry < dy + roll; ry += 2) g.rect(dx, ry, dw, 1, "c");
      g.rect(dx, dy + roll, dw, 1, "K");
      continue;
    }
    if (era === "1950s") {
      const wx = bx + 6;
      const wy = top + 10;
      const wh = Math.max(4, wallH - 20);
      windowGrid(wx, wy, inner - 2, wh, Math.max(2, Math.round((inner - 2) / 5)), Math.max(1, Math.min(Math.round(wh / 5), Math.floor(wh / 3))));
      // Arched head in brick.
      g.ellipse(wx + (inner - 2) / 2, wy, (inner - 2) / 2 + 1, 4, shade);
      g.rect(wx - 1, wy, inner, 1, "K");
    } else if (era === "2000s") {
      g.rect(bx + 2, top + 5, bxe - bx - 4, wallH - 10, "m");
      for (let rx = bx + 4; rx < bxe - 3; rx += 4) g.rect(rx, top + 5, 1, wallH - 10, "c");
      g.rect(bx + 2, top + 5, bxe - bx - 4, 1, "w");
      windowGrid(bx + 5, top + 9, inner, 6, Math.max(2, Math.round(inner / 6)), 1);
    } else {
      // Ribbon windows: two rows when the wall is tall enough, else one
      // (a low `height` must not hang windows below the plinth).
      const room = wallH - 14;
      const rowsN = Math.floor((room + 9) / 17); // 2 at the default height 66
      if (rowsN >= 1) {
        for (let i = 0; i < rowsN; i++) windowGrid(bx + 5, top + 8 + i * 17, inner, 8, Math.max(2, Math.round(inner / 6)), 2);
      } else if (room >= 5) {
        const wh = Math.min(8, room);
        windowGrid(bx + 5, top + 8, inner, wh, Math.max(2, Math.round(inner / 6)), wh >= 7 ? 2 : 1);
      }
    }
  }

  if (gate) {
    // Gate to the right of the hall: two piers, a sliding grille, a gatehouse with a sign.
    const gx = x0 + w + 6;
    const pier = (px) => {
      g.rect(px - 1, y - 28, 8, 28, "K");
      g.rect(px, y - 27, 6, 27, wall);
      g.rect(px + 4, y - 27, 2, 27, shade);
      g.px(px, y - 27, edge);
      g.rect(px - 2, y - 31, 10, 4, "K");
      g.rect(px - 1, y - 30, 8, 1, "w");
      g.rect(px - 1, y - 29, 8, 1, "m");
    };
    pier(gx);
    pier(gx + 42);
    g.rect(gx + 7, y - 20, 35, 1, "K");
    g.rect(gx + 7, y - 2, 35, 1, "K");
    for (let bx2 = gx + 8; bx2 < gx + 42; bx2 += 3) g.rect(bx2, y - 20, 1, 18, "m");
    g.rect(gx + 7, y - 11, 35, 1, "m");
    // Gatehouse.
    const hx = gx + 52;
    g.rect(hx - 1, y - 30, 26, 30, "K");
    g.rect(hx, y - 29, 24, 29, "W");
    g.rect(hx + 20, y - 29, 4, 29, "w");
    g.rect(hx - 3, y - 33, 30, 4, "K");
    g.rect(hx - 2, y - 32, 28, 2, roof);
    g.rect(hx - 2, y - 32, 28, 1, "w");
    g.rect(hx + 3, y - 24, 10, 8, "K");
    g.rect(hx + 4, y - 23, 8, 6, litP > 0 || quiet ? "y" : "u");
    g.rect(hx + 4, y - 23, 8, 1, litP > 0 || quiet ? "l" : "v");
    g.rect(hx + 15, y - 18, 5, 18, "K");
    g.rect(hx + 16, y - 17, 3, 17, "d");
    // Sign panel over the gate, on two posts.
    const sw = label ? Math.max(40, g.measure(label, { font: "pixelify" }).w + 10) : 40;
    const sx = gx + 24 - Math.round(sw / 2) + 3;
    g.rect(gx + 8, y - 44, 1, 14, "K");
    g.rect(gx + 40, y - 44, 1, 14, "K");
    g.rect(sx - 1, y - 52, sw + 2, 12, "K");
    g.rect(sx, y - 51, sw, 10, "q");
    g.rect(sx, y - 51, sw, 1, "h");
    if (label) g.text(label, sx, y - 51, { font: "pixelify", color: "W", align: "center", width: sw });
  }
}

// ---------------------------------------------------------------------------
// The hall, inside
// ---------------------------------------------------------------------------

/**
 * Interior back wall of a factory hall, for a far layer (parallax ~0.3).
 * (x, y) top-left, w x h. From the top: a dark roof with sawtooth skylights
 * (bright glazed slopes), steel trusses, steel windows in the upper wall, a
 * brick dado, steel columns every `bay` px, pendant lamps, a wall clock whose
 * hands follow t, and (if floorY is given) a concrete floor from floorY down.
 * light: "sun" (lamps off, bright skylights), "cold" (fluorescent tubes, one
 * flickering), "amber" (glowing pendant lamps that hum), "night" (dark
 * glazing, lamps on). state "damaged" breaks skylight panes (sky shows).
 */
export function hall(g, x, y, w, h, { t = 0, seed = 1, bay = 96, light = "sun", state = "working", floorY = null, clock = true, lamps = true } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const floor = floorY == null ? y + h : Math.round(floorY);
  const roofH = Math.round((floor - y) * 0.3);
  const trussY = y + roofH;
  const winTop = trussY + 14;
  const dado = Math.round(lerp(winTop, floor, 0.62));
  const damaged = state === "damaged";
  const glassLit = light === "night" ? "B" : "n";

  // Roof underside and skylights: a tooth every 40 px.
  g.rect(x, y, w, roofH, "N");
  const tooth = 56;
  for (let k = -1; k * tooth < w + tooth; k++) {
    const sx = x + k * tooth;
    // Underside of the roof slope, lit a step toward the glazing.
    g.poly([[sx + 6, trussY - 4], [sx + 20, y + 2], [sx + tooth, y + 2], [sx + tooth, trussY - 4]], "N");
    g.poly([[sx + 6, trussY - 4], [sx + 20, y + 2], [sx + 30, y + 2], [sx + 18, trussY - 4]], "B");
    const pts = [[sx, trussY - 4], [sx + 14, y + 2], [sx + 20, y + 2], [sx + 6, trussY - 4]];
    g.poly(pts, glassLit);
    // Glazing bars along the slope.
    for (let i = 1; i < 5; i++) {
      const u = i / 5;
      g.line(sx + 14 * u, lerp(trussY - 4, y + 2, u), sx + 14 * u + 6, lerp(trussY - 4, y + 2, u), "v");
    }
    g.line(sx, trussY - 4, sx + 14, y + 2, "K");
    g.line(sx + 6, trussY - 4, sx + 20, y + 2, "u");
    if (damaged && hash(seed, k, 1) < 0.6) {
      // Broken panes: jagged dark holes with sky beyond.
      for (let i = 0; i < 18; i++) {
        const u = hash(seed, k, i, 2);
        const px = sx + 2 + u * 14 + hash(seed, k, i, 3) * 6;
        const py = lerp(trussY - 5, y + 3, u);
        g.rect(px, py, 2, 2, hash(seed, k, i, 4) < 0.5 ? "K" : "B");
      }
    }
  }
  // Trusses: chords and a zig-zag web.
  g.rect(x, trussY - 12, w, 1, "a");
  g.rect(x, trussY, w, 2, "a");
  g.rect(x, trussY, w, 1, "u");
  for (let tx = x - mod(x, 12); tx < x + w; tx += 12) {
    g.line(tx, trussY, tx + 6, trussY - 12, "a");
    g.line(tx + 6, trussY - 12, tx + 12, trussY, "a");
  }

  // Upper wall: steel windows glowing with outside light.
  g.rect(x, trussY + 2, w, dado - trussY - 2, "u");
  for (let wx = x + 4; wx < x + w; wx += bay) {
    for (let i = 0; i < 2; i++) {
      const px0 = wx + 10 + i * Math.round(bay / 2 - 4);
      const pw = Math.round(bay / 2 - 16);
      const ph = dado - winTop - 6;
      g.rect(px0 - 1, winTop - 1, pw + 2, ph + 2, "a");
      const hi = light === "night" ? "B" : "n";
      const lo = light === "night" ? "N" : "v";
      const band = Math.round(ph * 0.35);
      g.rect(px0, winTop, pw, ph, lo);
      g.rect(px0, winTop, pw, band, hi);
      g.dither(px0, winTop + band, pw, 4, hi, lo);
      for (let mx = px0 + 5; mx < px0 + pw; mx += 6) g.rect(mx, winTop, 1, ph, "u");
      for (let my = winTop + 6; my < winTop + ph; my += 7) g.rect(px0, my, pw, 1, "u");
      g.rect(px0 - 1, winTop + ph + 1, pw + 2, 1, "v");
    }
  }
  // Brick dado.
  g.rect(x, dado, w, floor - dado, "Q");
  g.rect(x, dado, w, 1, "v");
  for (let by = dado + 3; by < floor; by += 4) {
    g.rect(x, by, w, 1, "a");
    const off = ((by - dado) / 4) % 2 ? 4 : 0;
    for (let bx = x - mod(x, 8) + off; bx < x + w; bx += 8) g.px(bx, by + 1, "a"), g.px(bx, by + 2, "a");
  }

  // Columns, lamps, clock.
  let ci = 0;
  for (let cx = x + 4; cx < x + w + 8; cx += bay, ci++) {
    g.rect(cx - 3, trussY - 12, 7, floor - trussY + 12, "a");
    g.rect(cx - 3, trussY - 12, 1, floor - trussY + 12, "v");
    g.rect(cx + 3, trussY - 12, 1, floor - trussY + 12, "K");
    g.rect(cx - 5, floor - 3, 11, 3, "K");
    g.line(cx + 4, trussY + 8, cx + 12, trussY + 1, "a");
    g.line(cx - 4, trussY + 8, cx - 12, trussY + 1, "a");
    if (lamps) {
      const lx = cx + Math.round(bay / 2);
      const ly = trussY + 18;
      if (light === "cold") {
        // Fluorescent tube on two wires; one tube in the hall buzzes.
        const bad = ci === Math.floor(hash(seed, 77) * 4);
        const off = bad && hash(seed, ci, step(t, 15)) < 0.35;
        g.line(lx - 8, trussY + 2, lx - 8, ly, "a");
        g.line(lx + 8, trussY + 2, lx + 8, ly, "a");
        g.rect(lx - 11, ly, 22, 3, "K");
        g.rect(lx - 10, ly + 1, 20, 1, off ? "m" : "W");
        if (!off) g.opacity(0.25).rect(lx - 14, ly + 3, 28, 6, "h");
      } else {
        const on = light === "amber" || light === "night";
        const hum = on && hash(seed, ci, step(t, 15)) < 0.05;
        g.line(lx, trussY + 2, lx, ly, "a");
        if (on && !hum) {
          g.ditherEllipse(lx, ly + 6, 14, 10, "y");
          g.ditherEllipse(lx, ly + 5, 7, 5, "l");
        }
        g.poly([[lx - 2, ly], [lx + 2, ly], [lx + 6, ly + 4], [lx - 6, ly + 4]], "K");
        g.rect(lx - 4, ly + 1, 7, 1, "m");
        g.rect(lx - 3, ly + 4, 6, 2, on ? (hum ? "y" : "Y") : "m");
        if (on && !hum) g.rect(lx - 1, ly + 5, 2, 1, "l");
      }
    }
    if (clock && ci === 1) {
      const kx = cx;
      const ky = dado - 12;
      g.ellipse(kx, ky, 6, 6, "K");
      g.ellipse(kx, ky, 5, 5, "W");
      for (let i = 0; i < 12; i += 3) {
        const a = (i / 12) * Math.PI * 2;
        g.px(kx + Math.round(Math.sin(a) * 4), ky - Math.round(Math.cos(a) * 4), "m");
      }
      const sec = step(t, 1);
      const minA = ((hash(seed, 3) * 60 + t / 60) / 60) * Math.PI * 2;
      const hrA = ((hash(seed, 4) * 12 + t / 3600) / 12) * Math.PI * 2;
      g.line(kx, ky, kx + Math.sin(hrA) * 2.5, ky - Math.cos(hrA) * 2.5, "K");
      g.line(kx, ky, kx + Math.sin(minA) * 4, ky - Math.cos(minA) * 4, "K");
      const sA = (sec / 60) * Math.PI * 2;
      g.px(kx + Math.round(Math.sin(sA) * 3), ky - Math.round(Math.cos(sA) * 3), "R");
    }
    if (ci === 2) {
      // A notice board with papers.
      const nx = cx + 12;
      const ny = dado + 5;
      g.rect(nx, ny, 18, 14, "K");
      g.rect(nx + 1, ny + 1, 16, 12, "d");
      g.rect(nx + 2, ny + 2, 6, 8, "W");
      g.rect(nx + 9, ny + 3, 7, 6, "b");
      g.rect(nx + 3, ny + 4, 4, 1, "m");
      g.rect(nx + 3, ny + 6, 3, 1, "m");
      g.px(nx + 4, ny + 2, "k");
      g.px(nx + 12, ny + 3, "P");
    }
  }

  // Floor.
  if (floor < y + h) {
    const fh = y + h - floor;
    g.rect(x, floor, w, fh, "c");
    g.rect(x, floor, w, 1, "a");
    g.dither(x, floor + 1, w, 2, "c", "a");
    g.rect(x, floor + Math.min(fh - 1, 8), w, 1, "y");
    for (let jx = x - mod(x, 48); jx < x + w; jx += 48) g.line(jx, floor + 3, jx - 10, y + h, "a");
  }
}

/**
 * Sun shafts through skylights over a region (x, y, w, h): `count` slanted
 * bands (`angle` deg from vertical, leaning right) of ordered-dither light in
 * `key`, strongest at the top and breathing slowly as clouds pass, with dust
 * motes drifting inside them (they only show in the light). Never alpha.
 */
export function skylightShafts(g, x, y, w, h, { t = 0, angle = 30, key = "n", count = 5, width = 22, motes = 20, seed = 1, strength = 0.42, mote = "l" } = {}) {
  const slope = Math.tan((angle * Math.PI) / 180);
  const pitch = w / count;
  const shaftX = (i) => x + i * pitch + (hash(seed, i, 1) - 0.5) * pitch * 0.4 - slope * h * 0.35;
  for (let i = 0; i < count; i++) {
    const sw = width * (0.7 + hash(seed, i, 2) * 0.6);
    const breathe = 0.8 + 0.2 * noise1(seed + i * 7, t * 0.18);
    const x0 = shaftX(i);
    for (let r = 0; r < h; r += 2) {
      const fall = 1 - 0.75 * (r / h);
      const op = strength * fall * breathe;
      const xl = x0 + r * slope;
      g.opacity(op * 0.55).rect(xl, y + r, sw, 2, key);
      g.opacity(op).rect(xl + sw * 0.25, y + r, sw * 0.5, 2, key);
    }
  }
  for (let m = 0; m < motes; m++) {
    const i = m % count;
    const sw = width * (0.7 + hash(seed, i, 2) * 0.6);
    const ry = mod(hash(seed, m, 3) * h + t * (1.2 + hash(seed, m, 4) * 2.2), h);
    const rx = shaftX(i) + ry * slope + 2 + hash(seed, m, 5) * (sw - 4) + noise1(seed * 13 + m, t * 0.25) * 3;
    if (hash(seed, m, step(t, 4)) < 0.8) g.px(rx, y + ry, mote);
  }
}

// ---------------------------------------------------------------------------
// Car bodies on the line
// ---------------------------------------------------------------------------

const STAGES = ["shell", "primer", "paint", "glass", "finished"];
const stageIndex = (s) => (s === "wheels" ? 4 : Math.max(0, STAGES.indexOf(s)));

/**
 * A small hatchback body as it moves down an assembly line, side view.
 * (x, y) is the ground point under the body's centre (where the tyres touch;
 * bodies without wheels float there on a skid). 38x15 px at 11 px/m; `scale`
 * (px/m) redraws the same proportions natively. facing 1 = nose right.
 * stage: "shell" (bare steel, no doors) | "primer" | "paint" (body/shade/
 * light keys, open window holes) | "glass" | "finished" (wheels, lamps,
 * bumpers). Drawn by vehicles.hatchback (its state/glass/wheels options), so
 * a body on the line is the same car, pixel for pixel, as the one that
 * drives off it. Generic: no badge, no grille logo.
 */
export function lineBody(g, x, y, { stage = "shell", body = "H", shade = "E", light = "e", facing = 1, scale = 11, model = "classic" } = {}) {
  const i = stageIndex(stage);
  const state = i === 0 ? "shell" : i === 1 ? "primer" : i === 2 ? "painted" : "new";
  vehicles.hatchback(g, x, y, { scale, facing, model, body, shade, light, state, glass: i >= 3, wheels: i >= 4, shadow: false });
}

// ---------------------------------------------------------------------------
// Machines
// ---------------------------------------------------------------------------

/**
 * Stamping press, front view, about 40x70 px at 11 px/m; (x, y) is the
 * bottom-centre. The ram runs a stroke cycle (`rate` strokes/s, stepped at
 * 10 fps): a hold at the top, a 2 px anticipation lift, a fast drop, a hit
 * frame with a dust puff from the die, a slow return. The flywheel turns, the
 * beacon lights on the drop and the panel lamps blink. Paint keys body/shade/
 * light (default the cool machine blue p/q/h).
 */
export function press(g, x, y, { t = 0, rate = 0.5, scale = 11, seed = 1, body = "p", shade = "q", light = "h" } = {}) {
  const k = scale / 11;
  x = Math.round(x);
  y = Math.round(y);
  const R = (dx, dy, w, h, key) => g.rect(x + Math.round(dx * k), y + Math.round(dy * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), key);
  const ph = mod(step(t, 10) / 10 * rate + hash(seed, 1), 1);
  let drop;
  if (ph < 0.42) drop = 0;
  else if (ph < 0.52) drop = -2 * smooth((ph - 0.42) / 0.1);
  else if (ph < 0.6) drop = lerp(-2, 18, ((ph - 0.52) / 0.08) ** 2);
  else if (ph < 0.7) drop = 18;
  else drop = 18 * (1 - smooth((ph - 0.7) / 0.3));
  const hit = ph >= 0.6 && ph < 0.7;
  const tf = mod(t * rate + hash(seed, 1), 1);

  // Flywheel behind the crown, spokes turning.
  const fx0 = x - Math.round(12 * k);
  const fy0 = y - Math.round(72 * k);
  g.ellipse(fx0, fy0, 7 * k, 7 * k, "K");
  g.ellipse(fx0, fy0, 6 * k, 6 * k, "m");
  g.ring(fx0, fy0, 4.5 * k, 4.5 * k, 1, "c");
  const sa = step(t, 10) * 0.5;
  for (let i = 0; i < 3; i++) {
    const a = sa + (i * Math.PI * 2) / 3;
    g.line(fx0, fy0, fx0 + Math.cos(a) * 5 * k, fy0 + Math.sin(a) * 5 * k, "a");
  }
  g.rect(fx0 - 1, fy0 - 1, 2, 2, "w");

  // Base and bed.
  R(-22, -10, 44, 10, "K");
  R(-21, -9, 42, 9, shade);
  R(-21, -9, 42, 1, light);
  // Columns.
  for (const cx of [-20, 13]) {
    R(cx - 1, -62, 9, 53, "K");
    R(cx, -61, 7, 52, body);
    R(cx, -61, 1, 52, light);
    R(cx + 5, -61, 2, 52, shade);
  }
  // Lower die with a sheet blank (or the stamped panel on the hit).
  R(-12, -14, 24, 5, "K");
  R(-11, -13, 22, 4, "m");
  R(-11, -13, 22, 1, "w");
  R(-10, -15, 20, 1, hit || drop > 9 ? "w" : "W");
  // Guide rods and ram.
  const ry = -50 + drop;
  R(-9, -56, 2, ry + 56, "w");
  R(7, -56, 2, ry + 56, "w");
  R(-12, ry, 24, 14, "K");
  R(-11, ry + 1, 22, 12, body);
  R(-11, ry + 1, 22, 1, light);
  R(-11, ry + 10, 22, 3, shade);
  R(-10, ry + 13, 20, 3, "K");
  R(-9, ry + 14, 18, 1, "m");
  // Hazard chevrons on the ram face.
  for (let i = 0; i < 5; i++) R(-9 + i * 4, ry + 4, 2, 4, i % 2 ? "K" : "Y");
  // Crown.
  R(-23, -71, 46, 13, "K");
  R(-22, -70, 44, 11, body);
  R(-22, -70, 44, 1, light);
  R(-22, -62, 44, 3, shade);
  R(-6, -68, 12, 5, "K");
  R(-5, -67, 10, 3, "a");
  // Beacon: lit through the drop and hit.
  const beacon = ph >= 0.42 && ph < 0.75;
  R(16, -75, 4, 4, "K");
  R(17, -74, 2, 2, beacon ? "Y" : "y");
  if (beacon && hash(seed, step(t, 10)) < 0.8) g.ditherEllipse(x + Math.round(18 * k), y - Math.round(73 * k), 4 * k, 3 * k, "Y");
  // Panel lamps on the right column.
  for (let i = 0; i < 3; i++) {
    const on = (step(t, 3) + i) % 3 !== 0;
    R(15, -50 + i * 4, 2, 2, on ? ["L", "Y", "W"][i] : "a");
  }
  // Dust puff from the die on the hit (particles at full rate).
  if (tf >= 0.6 && tf < 0.95) {
    const a = (tf - 0.6) / 0.35;
    const gg = g.opacity(0.8 * (1 - a));
    for (const s of [-1, 1]) {
      gg.ellipse(x + s * (11 + a * 10) * k, y - (12 + a * 4) * k, (2 + a * 3) * k, (1.5 + a * 2) * k, "w");
    }
  }
}

/** Pose of robotArm at time t: shoulder, elbow, wrist, gun tip and phase. */
export function robotPose(x, y, { t = 0, seed = 1, reach = 30, task = "weld", facing = 1, period = 3 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const f = facing < 0 ? -1 : 1;
  const L1 = reach * 0.58;
  const L2 = reach * 0.52;
  const sx = x;
  const sy = y - 12;
  const ts = step(t, 10) / 10;
  const ph = mod(ts / period + hash(seed, 2), 1);
  const keys =
    task === "lift"
      ? [[0, [0.55, -0.55]], [0.2, [0.85, 0.15]], [0.3, [0.85, 0.15]], [0.5, [0.2, -0.75]], [0.7, [-0.6, 0.15]], [0.8, [-0.6, 0.15]], [1, [0.55, -0.55]]]
      : [[0, [0.45, -0.7]], [0.22, [0.9, -0.15]], [0.3, [0.95, 0.05]], [0.55, [0.8, 0.12]], [0.7, [0.75, -0.25]], [1, [0.45, -0.7]]];
  let tip = keys[0][1];
  for (let i = 0; i + 1 < keys.length; i++) {
    if (ph >= keys[i][0] && ph <= keys[i + 1][0]) {
      const u = smooth((ph - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
      tip = [lerp(keys[i][1][0], keys[i + 1][1][0], u), lerp(keys[i][1][1], keys[i + 1][1][1], u)];
      break;
    }
  }
  const tx = tip[0] * reach * f;
  const ty = tip[1] * reach;
  let d = Math.hypot(tx, ty);
  d = Math.max(Math.abs(L1 - L2) + 0.5, Math.min(L1 + L2 - 0.5, d));
  const a0 = Math.atan2(ty, tx);
  const b = Math.acos(clamp01((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
  const sa = a0 - b * f; // elbow up
  const ex = sx + Math.cos(sa) * L1;
  const ey = sy + Math.sin(sa) * L1;
  const wx = sx + Math.cos(a0) * d;
  const wy = sy + Math.sin(a0) * d;
  const gx = wx + Math.cos(a0) * 3;
  const gy = wy + Math.sin(a0) * 3;
  return { f, sx, sy, ex, ey, wx, wy, gx, gy, a0, ph, welding: task !== "lift" && ph > 0.3 && ph < 0.55, holding: task === "lift" && ph > 0.3 && ph < 0.7 };
}

/**
 * Industrial robot arm on a pedestal, about 30x40 px for reach 30; (x, y) is
 * the bottom-centre of the base. Two links posed by inverse kinematics along
 * eased keyframes (stepped at 10 fps, period `period` s). task "weld": the
 * gun touches two points and throws sparks while it welds; "lift": the
 * gripper carries a panel from one side to the other. facing 1 reaches right.
 * Paint keys body/light/shade (default ochre y/l/D).
 */
export function robotArm(g, x, y, { t = 0, seed = 1, reach = 30, task = "weld", facing = 1, period = 3, body = "y", light = "l", shade = "D", sparks = true } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const { f, sx, sy, ex, ey, wx, wy, gx, gy, a0, welding, holding } = robotPose(x, y, { t, seed, reach, task, facing, period });
  // Cable loop from the base to the elbow.
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const cx = lerp(sx - 5 * f, ex, u);
    const cy = lerp(sy + 2, ey, u) + Math.sin(u * Math.PI) * 4;
    g.px(cx, cy, "K");
  }
  // Pedestal and turntable.
  g.rect(x - 8, y - 4, 16, 4, "K");
  g.rect(x - 7, y - 3, 14, 3, "a");
  g.rect(x - 7, y - 3, 14, 1, "m");
  g.rect(x - 6, y - 12, 12, 9, "K");
  g.rect(x - 5, y - 11, 10, 8, body);
  g.rect(x - 5, y - 11, 2, 8, light);
  g.rect(x + 2, y - 11, 3, 8, shade);
  // Links: ink first, then fill, then a lit top edge.
  bar(g, sx, sy, ex, ey, 3.1, "K");
  bar(g, ex, ey, wx, wy, 2.6, "K");
  bar(g, sx, sy, ex, ey, 2.1, body);
  bar(g, ex, ey, wx, wy, 1.6, body);
  g.line(sx - 1, sy - 1, ex - 1, ey - 1, light);
  g.line(ex, ey - 1, wx, wy - 1, light);
  // Joints.
  for (const [jx, jy, r] of [[sx, sy, 3.6], [ex, ey, 3.1]]) {
    g.ellipse(jx, jy, r, r, "K");
    g.ellipse(jx, jy, r - 1, r - 1, shade);
    g.px(jx - 1, jy - 1, light);
  }
  // Tool.
  if (task === "lift") {
    g.rect(wx - 2, wy - 1, 5, 3, "K");
    g.line(wx - 2, wy + 2, wx - 2, wy + 4, "K");
    g.line(wx + 2, wy + 2, wx + 2, wy + 4, "K");
    if (holding) {
      g.rect(wx - 7, wy + 4, 15, 2, "K");
      g.rect(wx - 6, wy + 4, 13, 1, "w");
    }
  } else {
    g.ellipse(wx, wy, 2.4, 2.4, "K");
    g.line(wx, wy, gx, gy, "K");
    g.line(gx, gy - 2, gx, gy + 2, "K");
    g.px(gx + f, gy - 2, "w");
    g.px(gx + f, gy + 2, "w");
    void a0;
    if (sparks && welding) sparkShower(g, gx + f * 2, gy, { t, seed: seed * 7 + 3, period: 0.5, burst: 0.4, count: 10, speed: 34, angle: f > 0 ? -60 : -120, spread: 130, floor: y });
  }
}

/**
 * Crate at street scale, (x, y) bottom-centre, 14x10 by default.
 * kind: "wood" (planks, battens, a brace) | "parts" (an open steel bin;
 * `contents` "wires" | "panels" | "wheels" | "glass" peeks out) | "export"
 * (a banded crate; `label` stencilled on the face when it fits, silkscreen,
 * needs w >= text + 4 and h >= 12). `region` tints the band with a region
 * key. With w <= 4 it is a 4x4 map token filled with `region` or `fill`.
 */
export function crate(g, x, y, { w = 14, h = 10, kind = "wood", label = null, fill = "D", band = "d", contents = null, region = null, seed = 1 } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  if (w <= 4) {
    g.rect(x - 2, y - 4, 4, 4, "K");
    g.rect(x - 1, y - 3, 2, 2, region || fill);
    return;
  }
  const x0 = x - Math.floor(w / 2);
  const y0 = y - h;
  const bandKey = region || band;
  if (kind === "parts") {
    // Contents first, so the bin's front lip overlaps them.
    if (contents === "panels" || contents === "glass") {
      const pk = contents === "glass" ? "h" : "w";
      for (let i = 0; i < 3; i++) {
        const px = x0 + 2 + i * Math.max(2, Math.floor((w - 6) / 3));
        g.poly([[px, y0 + 2], [px + 3, y0 - 5 - i], [px + 5, y0 - 5 - i], [px + 2, y0 + 2]], "K");
        g.line(px + 1, y0 + 1, px + 3, y0 - 4 - i, pk);
        if (contents === "glass") g.px(px + 3, y0 - 4 - i, "W");
      }
    } else if (contents === "wheels") {
      for (let i = 0; i < Math.max(1, Math.floor((w - 2) / 6)); i++) {
        const cx = x0 + 4 + i * 6;
        g.ellipse(cx, y0, 3, 3, "K");
        g.ellipse(cx, y0, 1.4, 1.4, "m");
        g.px(cx, y0, "w");
      }
    } else if (contents === "wires") {
      const cols = ["k", "P", "y", "C"];
      for (let i = 0; i < Math.max(2, Math.floor((w - 2) / 4)); i++) {
        const cx = x0 + 3 + i * 4;
        g.ring(cx, y0, 2, 2, 1, cols[Math.floor(hash(seed, i) * cols.length)]);
      }
    }
    g.rect(x0, y0, w, h, "K");
    g.rect(x0 + 1, y0 + 1, w - 2, h - 2, "m");
    g.rect(x0 + 1, y0 + 1, w - 2, 1, "w");
    g.rect(x0 + 1, y - 3, w - 2, 2, "c");
    for (let rx = x0 + 3; rx < x0 + w - 2; rx += 4) g.rect(rx, y0 + 3, 1, h - 6, "c");
    g.rect(x0 + 1, y0 + 2, w - 2, 1, bandKey === "d" ? "a" : bandKey);
    return;
  }
  g.rect(x0, y0, w, h, "K");
  g.rect(x0 + 1, y0 + 1, w - 2, h - 2, fill);
  for (let py = y0 + 3; py < y - 1; py += 3) g.rect(x0 + 1, py, w - 2, 1, "d");
  g.rect(x0 + 1, y0 + 1, w - 2, 1, "y");
  // Corner battens.
  g.rect(x0 + 1, y0 + 1, 2, h - 2, band);
  g.rect(x0 + w - 3, y0 + 1, 2, h - 2, band);
  g.px(x0 + 1, y0 + 1, "y");
  if (kind === "export") {
    const by = y0 + Math.floor(h / 2) - 1;
    g.rect(x0 + 1, by, w - 2, 2, bandKey);
    const fits = label && h >= 12 && g.measure(label, { font: "silkscreen" }).w + 4 <= w - 4;
    if (fits) {
      g.rect(x0 + 3, y0 + 2, w - 6, 7, fill);
      g.text(label, x0 + 2, y0 - 1, { font: "silkscreen", color: "K", align: "center", width: w - 4 });
    }
  } else {
    g.line(x0 + 3, y - 2, x0 + w - 4, y0 + 2, band);
  }
}

/**
 * Wall counter: an odometer panel of `digits` drums (vt323 digits, 10x16 px
 * each, about 66x22 px for 6), (x, y) its top-left. A fractional `value`
 * rolls the units drum and carries into the higher drums like an odometer.
 * The status lamp blinks while the counter rolls; `label` (pixelify) sits on
 * a plate under the drums.
 */
export function wallCounter(g, x, y, { value = 0, digits = 6, t = 0, rolling = true, label = null, digit = "W", drum = "a" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const cw = 10;
  const chH = 16;
  const W = digits * (cw + 1) + 5;
  const H = chH + 6;
  g.rect(x, y, W, H, "K");
  g.rect(x + 1, y + 1, W - 2, H - 2, "m");
  g.rect(x + 1, y + 1, W - 2, 1, "w");
  g.rect(x + 1, y + H - 2, W - 2, 1, "c");
  const v = Math.max(0, value);
  let carry = rolling ? v - Math.floor(v) : 0;
  for (let p = 0; p < digits; p++) {
    const d = Math.floor(v / 10 ** p) % 10;
    const frac = carry;
    if (!(d === 9)) carry = 0;
    const cx = x + 3 + (digits - 1 - p) * (cw + 1);
    const cy = y + 3;
    g.rect(cx - 1, cy - 1, cw + 1, chH + 2, "K");
    g.rect(cx, cy, cw, chH, drum);
    const off = Math.round(frac * chH);
    const cl = g.clip(cx, cy, cw, chH);
    cl.text(String(d), cx, cy - 1 - off, { font: "vt323", color: digit });
    if (off > 0) cl.text(String((d + 1) % 10), cx, cy - 1 - off + chH, { font: "vt323", color: digit });
    // Drum curvature: dark rims top and bottom.
    g.rect(cx, cy, cw, 1, "K");
    g.rect(cx, cy + chH - 1, cw, 1, "K");
  }
  const moving = rolling && v - Math.floor(v) > 0;
  const lamp = moving ? (step(t, 2) % 2 ? "Y" : "y") : "a";
  g.rect(x + W - 4, y - 3, 3, 3, "K");
  g.px(x + W - 3, y - 2, lamp);
  if (label) {
    const lw = Math.max(W - 8, g.measure(label, { font: "pixelify" }).w + 6);
    const lx = x + Math.round((W - lw) / 2);
    g.rect(lx, y + H, lw, 11, "K");
    g.rect(lx + 1, y + H, lw - 2, 10, "W");
    g.text(label, lx, y + H - 2, { font: "pixelify", color: "K", align: "center", width: lw });
  }
}

/**
 * Foundry pour at medium scale (about 22 px/m), about 120x90 px; (x, y) is
 * the bottom-centre on the foundry floor. A ladle hangs from a crane hook on
 * chains and tilts by `ladleTilt` (0-1); past 0.3 a molten stream (x/Y/l,
 * flickering every frame) falls into the mould, a glow pool lights the
 * floor and sparks arc off the splash. mould: "cannon" (a tall vertical
 * mould in a pit, bound with iron hoops) | "block" (a row of sand flasks).
 */
export function foundryPour(g, x, y, { t = 0, seed = 1, ladleTilt = 0.6, mould = "cannon" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const tilt = clamp01(ladleTilt);
  const pouring = tilt > 0.3;
  const flow = smooth((tilt - 0.3) / 0.3);
  // Floor.
  g.rect(x - 60, y - 6, 120, 6, "c");
  g.rect(x - 60, y - 6, 120, 1, "a");
  g.dither(x - 60, y - 5, 120, 2, "c", "a");
  // Ladle: it tips clockwise about its trunnion (pvx, pvy), spout to the right.
  const pvx = x - 22;
  const pvy = y - 58;
  const rotA = (ang) => (dx, dy) => [pvx + dx * Math.cos(ang) - dy * Math.sin(ang), pvy + dx * Math.sin(ang) + dy * Math.cos(ang)];
  const rot = rotA(tilt * 1.15);
  const lip = rot(17, -12);
  const mouthX = Math.round(rotA(0.75)(17, -12)[0] + 4);
  const mouthY = y - (mould === "cannon" ? 30 : 14);
  // Glow pool on the floor while pouring.
  if (pouring) {
    const fl = hash(seed, Math.floor(t * 30));
    g.ditherEllipse(mouthX, y - 4, 30 + fl * 3, 4, "x");
    g.ditherEllipse(mouthX, mouthY, 7 + fl * 2, 4, "Y");
  }
  // Mould.
  if (mould === "cannon") {
    // A tall loam mould standing in its pit, bound with iron hoops, a pouring cup on top.
    g.rect(mouthX - 12, y - 6, 24, 3, "K");
    g.rect(mouthX - 11, y - 5, 22, 1, "a");
    g.rect(mouthX - 8, mouthY, 16, y - 6 - mouthY, "K");
    g.rect(mouthX - 7, mouthY + 1, 14, y - 7 - mouthY, "c");
    g.rect(mouthX + 3, mouthY + 1, 4, y - 7 - mouthY, "a");
    g.rect(mouthX - 7, mouthY + 1, 2, y - 7 - mouthY, "m");
    for (let hy = mouthY + 4; hy < y - 7; hy += 5) {
      g.rect(mouthX - 8, hy, 16, 2, "K");
      g.rect(mouthX - 7, hy, 13, 1, "m");
    }
    g.poly([[mouthX - 5, mouthY - 4], [mouthX + 5, mouthY - 4], [mouthX + 3, mouthY + 1], [mouthX - 3, mouthY + 1]], "K");
    g.rect(mouthX - 3, mouthY - 3, 6, 1, pouring ? "Y" : "a");
  } else {
    for (let i = -1; i <= 1; i++) {
      const bx = mouthX + i * 22;
      g.rect(bx - 9, mouthY, 18, y - 6 - mouthY, "K");
      g.rect(bx - 8, mouthY + 1, 16, y - 7 - mouthY, "m");
      g.rect(bx - 8, mouthY + 1, 16, 1, "w");
      g.rect(bx - 8, mouthY + 4, 16, 1, "c");
      g.rect(bx - 2, mouthY - 1, 4, 2, "K");
      g.px(bx - 1, mouthY - 1, i === 0 && pouring ? "Y" : i < 0 ? "x" : "a");
    }
  }
  // Crane hook and bail down to the trunnion.
  g.rect(pvx - 1, y - 92, 3, 10, "K");
  g.rect(pvx - 4, y - 83, 9, 4, "K");
  g.rect(pvx - 3, y - 82, 7, 2, "m");
  g.rect(pvx - 1, y - 79, 3, 21, "K");
  g.rect(pvx, y - 79, 1, 21, "m");
  // Ladle bucket (rotated polygons): ink, steel shell, banding, molten top.
  const P = (pts) => pts.map(([a, b]) => rot(a, b));
  g.poly(P([[-15, -14], [19, -14], [19, -11], [15, -11], [13, 12], [9, 18], [-9, 18], [-13, 12]]), "K");
  g.poly(P([[-13, -12], [14, -12], [12, 11], [8, 16], [-8, 16], [-11, 11]]), "m");
  g.poly(P([[4, -12], [14, -12], [12, 11], [8, 16], [3, 16]]), "c");
  g.poly(P([[-13, -12], [-10, -12], [-9, 14], [-11, 11]]), "w");
  g.poly(P([[-12, 2], [13, 2], [13, 5], [-12, 5]]), "K");
  g.poly(P([[-14, -12], [18, -12], [18, -13], [-14, -13]]), "x");
  const fl = hash(seed, 5, step(t, 10));
  const [r1x, r1y] = rot(-8 + fl * 20, -13);
  g.px(r1x, r1y, "Y");
  g.px(lip[0], lip[1], "l");
  // Trunnion.
  g.ellipse(pvx, pvy, 3, 3, "K");
  g.ellipse(pvx, pvy, 1.5, 1.5, "a");
  g.px(pvx - 1, pvy - 1, "w");

  // The molten stream: wobbling per frame, hot core.
  if (pouring) {
    const f30 = Math.floor(t * 30);
    const wdt = 1 + flow * 2;
    for (let sy = Math.round(lip[1]); sy < mouthY; sy++) {
      const u = (sy - lip[1]) / Math.max(1, mouthY - lip[1]);
      const sx = lerp(lip[0] + 1, mouthX, Math.sqrt(u)) + (hash(seed, sy, f30) - 0.5) * 1.2;
      g.rect(sx - wdt / 2, sy, wdt, 1, "x");
      g.px(sx, sy, hash(seed, sy, f30, 2) < 0.5 ? "Y" : "l");
    }
    // Splash and sparks.
    g.ellipse(mouthX, mouthY, 3 + flow, 1.5, "Y");
    g.px(mouthX, mouthY - 1, "l");
    sparkShower(g, mouthX, mouthY - 1, { t, seed: seed * 11, period: 0.6, burst: 0.6, count: Math.round(6 + flow * 10), speed: 40, angle: -90, spread: 160, floor: y - 5, glow: false });
    // Fume rising off the mould.
    fx.steam(g, mouthX + 4, mouthY - 4, { t, seed: seed + 3, puffs: 5, period: 2.6, height: 34, drift: 14, key: "w", shade: "m" });
  }
}

// ---------------------------------------------------------------------------
// Overhead conveyor and the assembly line
// ---------------------------------------------------------------------------

/**
 * Overhead body conveyor: an I-beam rail at y (with hangers up to the roof),
 * trolleys on a moving chain, and car bodies hanging in C-hangers `drop` px
 * below, swaying a pixel or two like pendulums (10 fps step). (x, y) is the
 * rail's left end; it runs w px. Bodies advance at `speed` px/s in `dir`.
 * bodies(i, info) may return { state, body, shade, light } or null (empty
 * hanger). `still` stops the chain and the sway (the quiet hall).
 */
export function overheadLine(g, x, y, { w = 480, speed = 10, t = 0, seed = 1, pitch = 64, drop = 34, dir = -1, bodies = null, sway = 1, still = false, body = "H", shade = "E", light = "e" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const s = still ? 0 : Math.floor(t * speed);
  // Roof hangers and the rail.
  for (let hx = x + 20 - mod(x, 80); hx < x + w; hx += 80) g.rect(hx, y - 60, 1, 60, "a");
  g.rect(x, y, w, 5, "K");
  g.rect(x, y + 1, w, 1, "m");
  g.rect(x, y + 2, w, 1, "a");
  g.rect(x, y + 3, w, 1, "c");
  // Chain trolleys.
  const sd = dir < 0 ? -s : s;
  for (let tx = x + mod(sd, 16); tx < x + w; tx += 16) g.rect(tx, y + 5, 3, 2, "K");
  const cl = g.clip(x, y - 70, w, drop + 90);
  const kLo = Math.floor((s - w - pitch) / pitch);
  const kHi = Math.ceil((s + pitch) / pitch);
  for (let k = kLo; k <= kHi; k++) {
    const u = s - k * pitch;
    const cx = dir < 0 ? x + w - u : x + u;
    if (cx < x - 40 || cx > x + w + 40) continue;
    let o = { state: mod(k, 3) === 0 ? "shell" : "primer" };
    if (bodies) {
      const r = bodies(k, { u: u / w });
      if (r == null) continue;
      o = { ...o, ...r };
    }
    const sw = still ? 0 : Math.round(Math.sin((step(t, 10) / 10) * 2.1 + k * 1.3) * sway);
    const bx = Math.round(cx) + sw;
    const gy = y + drop;
    const tyY = y + 7;
    // C-hanger: a rod from the trolley down past the body's tail, and a cradle under the sills.
    const f = dir < 0 ? -1 : 1;
    const rx = bx - 22 * f;
    cl.rect(Math.round(cx) - 22 * f - 1, y + 5, 4, 2, "K");
    cl.line(Math.round(cx) - 22 * f, tyY, rx, gy - 18, "K");
    cl.rect(rx - 1, gy - 18, 2, 18, "K");
    cl.px(f > 0 ? rx - 1 : rx, gy - 17, "m");
    lineBody(cl, bx, gy - 1, { stage: o.state, body: o.body || body, shade: o.shade || shade, light: o.light || light, facing: f });
    cl.rect(Math.min(rx, bx + 18 * f) - 1, gy - 1, 41, 2, "K");
    cl.rect(Math.min(rx, bx + 18 * f), gy - 1, 39, 1, "m");
    cl.rect(bx + 18 * f - 1, gy - 4, 2, 3, "K");
  }
}

// Line workers wear workwear-blue overalls (z / Z), in every palette.
const LOOKS = [
  { skin: "1", hair: "K", coat: "z", coatShade: "Z", pants: "z", pantsShade: "Z" },
  { skin: "2", hair: "d", coat: "z", coatShade: "Z", pants: "z", pantsShade: "Z" },
  { skin: "3", hair: "a", coat: "z", coatShade: "Z", pants: "Z", pantsShade: "a" },
  { skin: "1", hair: "y", coat: "z", coatShade: "Z", pants: "z", pantsShade: "Z" },
  { skin: "2", hair: "w", coat: "Z", coatShade: "a", pants: "z", pantsShade: "Z" },
];

/** A line worker in overalls at (x, y), shifting weight on a slow seeded step. */
function lineWorker(g, x, y, { t, seed, facing = 1 }) {
  const look = LOOKS[Math.floor(hash(seed, 1) * LOOKS.length)];
  const shift = hash(seed, step(t, 1.5)) < 0.4;
  people.person(g, x, y, { pose: shift ? "walk" : "stand", travel: shift ? 4 : 0, facing, look });
}

const DEFAULT_STATIONS = [
  { at: 0.12, kind: "weld", robot: true },
  { at: 0.27, kind: "weld" },
  { at: 0.43, kind: "press" },
  { at: 0.6, kind: "paint" },
  { at: 0.77, kind: "glass" },
  { at: 0.91, kind: "wheels" },
];
const STAGE_AFTER = { primer: 1, paint: 2, glass: 3, wheels: 4 };

/**
 * The assembly line at street scale: a slatted conveyor running w px from
 * (x, y) (y is the floor), carrying car bodies on skids every `pitch` px at
 * `speed` px/s in `dir`. Bodies change stage as they pass stations (shell ->
 * paint -> glass -> finished on wheels), unless bodies(i, info) says
 * otherwise ({ state, body, shade, light } or null for an empty skid).
 * stations: [{ at (0-1 of w, or px), kind: "weld" | "press" | "paint" |
 * "primer" | "glass" | "wheels", robot }]. weld: a worker with a hung spot
 * gun (or a robot arm) throwing spark showers on a cycle while a body is in
 * the station; press: a stamping press behind the line; paint/primer: a
 * booth the bodies pass through, with mist and a steaming roof vent;
 * glass/wheels: a worker and a parts rack. Station lamps hang over each
 * station (`lamps`). Overhead, `hanging` adds an overheadLine of primer
 * bodies running the other way (pass false and draw overheadLine in its own
 * parallax layer to separate depths).
 * empty: the quiet hall. Bodies stand still (default: a few primer shells),
 * no sparks or workers, only the belt creeps (a fifth of speed) and the last
 * lamp burns.
 */
export function assemblyLine(g, x, y, { w = 480, speed = 12, t = 0, seed = 1, stations = DEFAULT_STATIONS, bodies = null, pitch = 58, hanging = true, sparks = 1, workers = true, empty = false, dir = 1, lamps = true, body = "H", shade = "E", light = "e" } = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const beltTop = y - 8;
  const sBelt = Math.floor(t * speed * (empty ? 0.2 : 1));
  const sBody = empty ? 0 : sBelt;
  const st = stations.map((s, i) => ({ ...s, i, px: s.at <= 1 ? Math.round(s.at * w) : Math.round(s.at) }));
  const toX = (d) => (dir > 0 ? x + d : x + w - d);
  const wk = workers && !empty;

  // Body positions (distance from the line's entry) and stages.
  const list = [];
  const kLo = Math.floor((sBody - w - pitch) / pitch);
  const kHi = Math.ceil((sBody + pitch) / pitch);
  for (let k = kLo; k <= kHi; k++) {
    const d = sBody - k * pitch + Math.round(pitch / 2);
    if (d < -30 || d > w + 30) continue;
    let si = 0;
    for (const s of st) if (STAGE_AFTER[s.kind] != null && d > s.px + 2) si = Math.max(si, STAGE_AFTER[s.kind]);
    let o = { state: STAGES[si] };
    if (empty && !bodies) o = hash(seed, k, 4) < 0.55 ? { state: hash(seed, k, 5) < 0.5 ? "primer" : "shell" } : null;
    if (bodies) {
      const r = bodies(k, { u: d / w, stage: STAGES[si] });
      o = r == null ? null : { ...o, ...r };
    }
    if (o) list.push({ k, d, cx: toX(d), o });
  }
  const occupied = (s) => list.some((b) => Math.abs(b.d - s.px) < 20);

  if (hanging) overheadLine(g, x, y - 132, { w, speed: speed * 0.8, t, seed: seed + 5, dir: -dir, still: empty });

  // Station lamps: a cone of dithered light onto the work.
  st.forEach((s) => {
    if (!lamps) return;
    const on = empty ? s.i === st.length - 1 : true;
    const lx = toX(s.px);
    const ly = y - 92;
    g.rect(lx, ly - 40, 1, 40, "a");
    if (on) {
      const hum = hash(seed, s.i, step(t, 15)) < 0.04;
      if (!hum) {
        // The house lamp rule (city.lamp, pixel-art bible): a dithered glow at
        // the shade, a pool of light on the floor, and between them only a
        // faint cool haze (at most one pixel in sixteen, in the lit-edge v,
        // thinning toward the floor). A warm dotted cone reads as a Christmas tree.
        g.ditherEllipse(lx, ly + 6, 8, 3, "y");
        for (let r = 0; r < 60; r += 2) {
          const half = 5 + r * 0.4;
          g.opacity(0.0625 * (1 - r / 64)).rect(lx - half, ly + 6 + r, half * 2, 2, "v");
        }
        g.ditherEllipse(lx, y + 3, 22, 2, "y");
      }
    }
  });

  // Back of the stations: presses, robots, booth interiors, racks, workers.
  for (const s of st) {
    const sx = toX(s.px);
    if (s.kind === "press") {
      press(g, sx, y - 4, { t: empty ? 0 : t, rate: empty ? 0 : 0.45, seed: seed + s.i });
      if (wk) lineWorker(g, sx - 26, beltTop - 1, { t, seed: seed * 13 + s.i, facing: 1 });
    } else if (s.kind === "weld" && s.robot) {
      robotArm(g, sx - 16 * dir, beltTop, { t: empty ? 0 : t, seed: seed + s.i, reach: 26, task: "weld", facing: dir, period: 2.2, sparks: false });
    } else if (s.kind === "glass") {
      g.rect(sx + 16, y - 36, 2, 30, "K");
      for (let i = 0; i < 4; i++) {
        const gx = sx + 19 + i * 3;
        g.line(gx, y - 8, gx + 4, y - 34, "K");
        g.line(gx + 1, y - 8, gx + 5, y - 34, "h");
        g.px(gx + 4, y - 30, "W");
      }
      if (wk) lineWorker(g, sx - 4, beltTop - 1, { t, seed: seed * 13 + s.i, facing: 1 });
    } else if (s.kind === "wheels") {
      for (let i = 0; i < 4; i++) {
        g.ellipse(sx + 20, y - 9 - i * 6, 5, 3, "K");
        g.ellipse(sx + 20, y - 10 - i * 6, 3, 1.5, "a");
        g.px(sx + 18, y - 11 - i * 6, "m");
      }
      if (wk) lineWorker(g, sx - 6, beltTop - 1, { t, seed: seed * 13 + s.i, facing: 1 });
    } else if (s.kind === "paint" || s.kind === "primer") {
      g.rect(sx - 34, beltTop - 36, 68, 36, "K");
      g.rect(sx - 33, beltTop - 35, 66, 35, "a");
    } else if (s.kind === "weld") {
      if (wk) lineWorker(g, sx - 12 * dir, beltTop - 1, { t, seed: seed * 13 + s.i, facing: dir });
    }
  }

  // Conveyor: a slatted belt over an apron with the return chain moving the other way.
  g.rect(x, beltTop, w, 8, "K");
  g.rect(x, beltTop + 3, w, 3, "m");
  g.rect(x, beltTop + 3, w, 1, "w");
  g.rect(x, beltTop + 5, w, 1, "c");
  const chain = dir > 0 ? -sBelt : sBelt;
  for (let cx = x + mod(chain, 6); cx < x + w; cx += 6) g.px(cx, beltTop + 4, "a");
  for (let lx = x + 6; lx < x + w; lx += 32) g.rect(lx, beltTop + 3, 2, 4, "c");
  const slat = dir > 0 ? sBelt : -sBelt;
  g.rect(x, beltTop, w, 3, "c");
  g.rect(x, beltTop, w, 1, "w");
  for (let cx = x + mod(slat, 6); cx < x + w; cx += 6) g.rect(cx, beltTop + 1, 1, 2, "a");
  g.rect(x, y - 1, w, 1, "a");

  // Bodies on skids.
  const cl = g.clip(x, y - 200, w, 210);
  for (const b of list) {
    const fin = stageIndex(b.o.state) >= 4;
    const gy = fin ? beltTop : beltTop - 2;
    if (!fin) {
      cl.rect(b.cx - 16, beltTop - 3, 32, 3, "K");
      cl.rect(b.cx - 15, beltTop - 2, 30, 1, "m");
      cl.rect(b.cx - 11, beltTop - 5, 2, 2, "K");
      cl.rect(b.cx + 10, beltTop - 5, 2, 2, "K");
    }
    lineBody(cl, b.cx, gy, { stage: b.o.state, body: b.o.body || body, shade: b.o.shade || shade, light: b.o.light || light, facing: dir });
  }

  // Front of the stations: booth fronts, weld guns and sparks.
  for (const s of st) {
    const sx = toX(s.px);
    if (s.kind === "paint" || s.kind === "primer") {
      const bx = sx - 34;
      const by = beltTop - 36;
      // Booth shell with a long window; the body inside shows through mist.
      g.rect(bx, by, 68, 4, "K");
      g.rect(bx + 1, by + 1, 66, 2, "p");
      g.rect(bx + 1, by + 1, 66, 1, "h");
      g.rect(bx, by + 4, 4, 32, "K");
      g.rect(bx + 1, by + 4, 2, 32, "p");
      g.rect(bx + 64, by + 4, 4, 32, "K");
      g.rect(bx + 65, by + 4, 2, 32, "q");
      g.rect(bx + 4, by + 28, 60, 8, "K");
      g.rect(bx + 4, by + 29, 60, 6, "q");
      g.rect(bx + 4, by + 29, 60, 1, "p");
      g.rect(bx + 4, by + 4, 60, 1, "l");
      if (!empty) {
        g.opacity(0.16).rect(bx + 4, by + 5, 60, 23, "w");
        const drift = Math.floor(t * 8);
        for (let i = 0; i < 14; i++) {
          const mx = bx + 4 + mod(Math.floor(hash(seed, s.i, i) * 60) + drift * (i % 2 ? 1 : -1), 60);
          const my = by + 6 + Math.floor(hash(seed, s.i, i, 2) * 20);
          g.px(mx, my, "W");
        }
      }
      // Strip curtains at both mouths, swaying on a 10 fps step.
      for (const ex of [bx + 4, bx + 61]) {
        for (let i = 0; i < 3; i++) {
          const swy = empty ? 0 : (step(t, 10) + i) % 4 === 0 ? 1 : 0;
          g.line(ex + i, by + 5, ex + i + swy, by + 27, i % 2 ? "h" : "q");
        }
      }
      // Roof duct and steam.
      g.rect(sx + 12, by - 10, 8, 10, "K");
      g.rect(sx + 13, by - 9, 6, 9, "m");
      g.rect(sx + 13, by - 9, 1, 9, "w");
      g.rect(sx + 11, by - 12, 10, 3, "K");
      if (!empty) fx.steam(g, sx + 16, by - 12, { t, seed: seed + s.i * 3, puffs: 6, period: 3.4, height: 40, drift: 12, key: "w", shade: "m" });
      const sign = s.kind === "paint" ? "Y" : "y";
      g.rect(sx - 4, by + 1, 8, 2, sign);
    } else if (s.kind === "weld") {
      const on = !empty && sparks > 0 && occupied(s);
      if (!s.robot) {
        // Spot-weld gun on a balancer cable from the roof.
        const gx = sx;
        const gy = beltTop - 12;
        const gx0 = gx - 4 * dir;
        g.line(gx0, y - 120, gx0, gy - 7, "a");
        g.rect(gx0 - 3, gy - 8, 7, 5, "K");
        g.rect(gx0 - 2, gy - 7, 5, 3, "m");
        g.rect(gx0 - 2, gy - 7, 5, 1, "w");
        g.line(gx0 + 2 * dir, gy - 3, gx, gy, "K");
        g.line(gx0 - 2 * dir, gy - 3, gx0 - 2 * dir, gy + 2, "K");
        sparkShower(g, gx + dir, gy, { t, seed: seed * 17 + s.i, on, count: Math.round(18 * sparks), floor: beltTop, period: 1.0, burst: 0.6 });
      } else {
        // The robot's gun meets the body; its sparks fly in front of it.
        const p = robotPose(sx - 16 * dir, beltTop, { t, seed: seed + s.i, reach: 26, task: "weld", facing: dir, period: 2.2 });
        sparkShower(g, p.gx + p.f, p.gy, { t, seed: seed * 17 + s.i, on: on && p.welding, count: Math.round(14 * sparks), floor: beltTop, period: 0.5, burst: 0.45, angle: dir > 0 ? -70 : -110 });
      }
    }
  }
  // Lamp shades last (they hang in front of the cones).
  st.forEach((s) => {
    if (!lamps) return;
    const on = empty ? s.i === st.length - 1 : true;
    const lx = toX(s.px);
    const ly = y - 92;
    g.poly([[lx - 3, ly], [lx + 3, ly], [lx + 7, ly + 5], [lx - 7, ly + 5]], "K");
    g.rect(lx - 4, ly + 1, 8, 1, "m");
    g.rect(lx - 4, ly + 5, 8, 1, on ? "Y" : "a");
    if (on) g.rect(lx - 2, ly + 5, 4, 1, "l");
  });
}

// ---------------------------------------------------------------------------
// Handling: an overhead chain hoist and a forklift
// ---------------------------------------------------------------------------

/**
 * A car door panel hanging flat, side view, top-centre at (cx, y0): the
 * classic hatchback door (seams 1.25-2.58 m, sill 0.24 m to the window frame
 * at 1.31 m) in `key` with its shade, an open window frame and ink edges.
 */
function doorPanel(g, cx, y0, S, key, facing) {
  const w = Math.round(1.33 * S);
  const hb = Math.round(0.7 * S); // sill to belt
  const hw = Math.max(4, Math.round(0.44 * S)); // the window frame above the belt
  const x0 = Math.round(cx - w / 2);
  const top = y0;
  const belt = top + hw;
  const ramp = vehicles.BODY_RAMPS[key];
  const rake = Math.round(hw * 0.9);
  const f = facing < 0 ? -1 : 1;
  // outline of the whole door (window frame included), the skin, then the opening
  const fr = f > 0 ? x0 + w - 1 - rake : x0 + rake;
  const pts = f > 0
    ? [[x0, top], [fr, top], [x0 + w, belt], [x0 + w, belt + hb], [x0, belt + hb]]
    : [[fr, top], [x0 + w, top], [x0 + w, belt + hb], [x0, belt + hb], [x0, belt]];
  g.poly(pts, "K");
  const inset = pts.map(([px, py]) => [px + (px <= cx ? 1 : -1), py + (py <= top ? 1 : -1)]);
  g.poly(inset, key);
  const o0 = f > 0 ? x0 + 2 : x0 + rake + 2;
  const o1 = f > 0 ? fr - 1 : x0 + w - 2;
  for (let j = top + 2; j < belt; j++) {
    const k = j - top;
    const a = f > 0 ? o0 : Math.round(o0 - (k * rake) / hw);
    const b = f > 0 ? Math.round(o1 + (k * rake) / hw) - 1 : o1;
    if (b > a) g.rect(a, j, b - a, 1, "a");
  }
  g.rect(x0 + 1, belt, w - 2, 1, "K"); // the belt line under the opening
  if (ramp) {
    g.rect(x0 + 1, belt + 1, w - 2, 1, ramp[1]);
    g.rect(x0 + 1, belt + Math.round(hb * 0.55), w - 2, Math.max(1, hb - Math.round(hb * 0.55) - 1), ramp[0]);
  } else g.rect(x0 + 2, belt + Math.round(hb * 0.5), w - 4, 1, "K"); // a pressed crease
  g.px(f > 0 ? x0 + 2 : x0 + w - 3, belt + Math.round(hb * 0.3), "K"); // handle
  return { x: x0, y: top, w, h: hw + hb, belt };
}

/**
 * Overhead electric chain hoist. (x, y) is the trolley wheel point on the
 * underside of its I-beam (a beam `span` px wide is drawn centred on it,
 * 0 for none). The chain pays out to `drop` px below the beam (its links
 * step as it runs, so lowering reads), the hook block swings a little with t
 * (`swing` px at full drop), and a control pendant hangs beside the chain.
 * load: "door" (a car door panel in `key`, on a two-leg sling) | "panel" (a
 * flat body panel) | "crate" (a banded crate, `key` its band) | null |
 * fn(g, hx, hy) (draw your own from the hook point). body / bodyShade keys
 * for the hoist (default y / D: safety ochre). scale px/m (11). Returns the
 * hook point { x, y } and the load's top-left.
 */
export function hoist(g, x, y, { drop = 30, span = 120, load = "door", key = "8", facing = 1, t = 0, seed = 1, swing = 1, scale = 11, body = "y", bodyShade = "D", pendant = true } = {}) {
  const S = Math.max(4, Math.round(scale));
  x = Math.round(x);
  y = Math.round(y);
  const bh = Math.max(3, Math.round(S * 0.3));
  if (span > 0) {
    // I-beam: two flanges and a web, rivet dots
    const bx = Math.round(x - span / 2);
    g.rect(bx, y - bh, span, bh, "K");
    g.rect(bx, y - bh + 1, span, bh - 2, "c");
    g.rect(bx, y - bh, span, 1, "m");
    g.rect(bx, y - 1, span, 1, "m");
    for (let i = bx + 4; i < bx + span; i += 10) g.px(i, y - bh + Math.floor(bh / 2), "a");
  }
  // trolley wheels on the bottom flange, the hoist body under them
  const tw = Math.max(6, Math.round(S * 0.7));
  g.rect(x - Math.floor(tw / 2), y - 1, tw, 2, "K");
  g.px(x - Math.floor(tw / 2) + 1, y - 1, "m");
  g.px(x + Math.floor(tw / 2) - 2, y - 1, "m");
  const hb = Math.max(5, Math.round(S * 0.55));
  const hw = Math.max(6, Math.round(S * 0.75));
  const hx0 = x - Math.floor(hw / 2);
  g.rect(hx0, y + 1, hw, hb, "K");
  g.rect(hx0 + 1, y + 2, hw - 2, hb - 2, body);
  g.rect(hx0 + 1, y + 2, hw - 2, 1, "l");
  g.rect(hx0 + hw - 3, y + 3, 2, hb - 3, bodyShade);
  g.rect(hx0 + 2, y + 3 + Math.floor((hb - 3) / 2), Math.max(1, hw - 6), 1, bodyShade); // motor fins
  // chain to the hook block, which swings a little (a pendulum, every frame)
  const top = y + 1 + hb;
  const len = Math.max(0, Math.round(drop) - (top - y));
  const sw = Math.sin(t * 1.7 + hash(seed, 3) * 6.28) * swing * Math.min(1, len / 40);
  const hookX = Math.round(x + sw);
  const hookY = top + len;
  const off = Math.floor(drop);
  for (let j = 0; j < len; j++) {
    const cx = Math.round(x + (sw * j) / Math.max(1, len));
    g.px(cx, top + j, (j + off) % 2 ? "w" : "m");
    if ((j + off) % 4 === 0) g.px(cx + 1, top + j, "a");
  }
  // hook block and hook
  const kb = Math.max(3, Math.round(S * 0.28));
  g.rect(hookX - Math.floor(kb / 2) - 1, hookY, kb + 2, kb, "K");
  g.rect(hookX - Math.floor(kb / 2), hookY + 1, kb, kb - 2, body);
  g.px(hookX, hookY + kb, "K");
  g.px(hookX, hookY + kb + 1, "K");
  g.px(hookX + 1, hookY + kb + 2, "K");
  g.px(hookX - 1, hookY + kb + 1, "K");
  const hy = hookY + kb + 1;
  // pendant: a slack cable and a little button box beside the chain
  if (pendant) {
    const px = hx0 + hw - 2;
    const pl = Math.max(6, Math.round(len * 0.7));
    for (let j = 0; j < pl; j++) g.px(px + Math.round(Math.sin(j * 0.15 + t * 1.3) * 0.6 + sw * j / Math.max(1, len) * 0.6), top + j, "a");
    const bxp = px + Math.round(sw * 0.6);
    g.rect(bxp - 1, top + pl, 3, 4, "K");
    g.px(bxp, top + pl + 1, "R");
    g.px(bxp, top + pl + 2, "G");
  }
  let box = null;
  if (typeof load === "function") load(g, hookX, hy);
  else if (load === "door" || load === "panel") {
    const ly = hy + Math.max(4, Math.round(S * 0.4));
    if (load === "door") {
      box = { ...doorPanel(g, hookX, ly, S, key, facing) };
    } else {
      const w = Math.round(1.4 * S);
      const h = Math.round(0.8 * S);
      const [sh, li] = vehicles.BODY_RAMPS[key] || ["a", "w"];
      g.rect(hookX - Math.floor(w / 2), ly, w, h, "K");
      g.rect(hookX - Math.floor(w / 2) + 1, ly + 1, w - 2, h - 2, key);
      g.rect(hookX - Math.floor(w / 2) + 1, ly + 1, w - 2, 1, li);
      g.rect(hookX - Math.floor(w / 2) + 1, ly + h - 3, w - 2, 2, sh);
      box = { x: hookX - Math.floor(w / 2), y: ly, w, h };
    }
    // the sling: two legs from the hook to the load's top corners
    g.line(hookX, hy, box.x + 2, ly, "K");
    g.line(hookX, hy, box.x + box.w - 3, ly, "K");
  } else if (load === "crate") {
    const w = Math.round(1.2 * S);
    const h = Math.round(1.0 * S);
    const ly = hy + Math.max(4, Math.round(S * 0.4));
    g.line(hookX, hy, hookX - Math.floor(w / 2) + 1, ly, "K");
    g.line(hookX, hy, hookX + Math.floor(w / 2) - 2, ly, "K");
    crate(g, hookX, ly + h, { w, h, kind: "export", region: key });
    box = { x: hookX - Math.floor(w / 2), y: ly, w, h };
  }
  return { hook: { x: hookX, y: hy }, load: box };
}

/**
 * A sit-down counterbalance forklift, side view at street scale (3.5 m with
 * its forks: about 38 px long, 24 px to the guard roof at 11 px/m); (x, y)
 * is the ground point under the middle of the truck body, forks toward
 * `facing`. lift (m, 0-1.9: fork height; the carriage slides up the mast);
 * load: null | a band key (an export crate, region keys 5-0) | "crate"
 * (plain); travel (px: wheels turn by distance), moving / idle (1 px bob);
 * t (s: the amber beacon flashes, the driver's idle); seed; driver (a seated
 * people.person, default true, street scale only: scale <= 14; look an outfit); body / shade / light keys
 * (default y D l: safety ochre); beacon (default true); reverse (white
 * reversing lamp). Returns { x, y, w, h, forks: { x0, x1, y } }.
 */
export function forklift(g, x, y, { facing = 1, lift = 0, load = null, travel = 0, moving = false, idle = false, t = 0, seed = 1, driver = true, look = null, body = "y", shade = "D", light = "l", beacon = true, reverse = false, scale = 11 } = {}) {
  const S = Math.max(4, Math.round(scale));
  const flip = facing < 0;
  const W = Math.round(3.5 * S);
  const x0 = Math.round(x - Math.round(1.15 * S));
  // metres from the counterweight's back; X maps them to screen
  const X = (mx) => (flip ? x0 + Math.round(2.3 * S) - Math.round(mx * S) : x0 + Math.round(mx * S));
  const bob = moving ? (hash(seed, Math.floor(Math.abs(travel) / (S * 0.6))) < 0.35 ? 1 : 0) : idle ? [0, 0, 1, 0, 0, 0, 0, 1][((step(t, 10) % 8) + 8) % 8] : 0;
  const Y = (my) => Math.round(y - my * S) - bob;
  const RR = (mx0, my0, mx1, my1, key, still = false) => {
    const a = flip ? X(mx1) : X(mx0);
    const b = flip ? X(mx0) : X(mx1);
    const yy0 = still ? Math.round(y - my1 * S) : Y(my1);
    const yy1 = still ? Math.round(y - my0 * S) : Y(my0);
    g.rect(a, yy0, Math.max(1, b - a), Math.max(1, yy1 - yy0), key);
  };
  g.ditherEllipse(x0 + (flip ? -1 : 1) * 0.6 * S + Math.round(1.15 * S), y, W * 0.48, Math.max(1, S * 0.1), "a");
  const L = Math.max(0, Math.min(1.9, lift));
  // mast (behind the carriage), two rails with a cross tie
  RR(2.28, 0.18, 2.44, 2.2, "K");
  RR(2.31, 0.2, 2.41, 2.18, "m");
  RR(2.28, 1.2, 2.44, 1.28, "K");
  // overhead guard posts and roof
  RR(0.62, 0.9, 0.7, 2.15, "K");
  RR(1.86, 1.0, 1.94, 2.15, "K");
  RR(0.55, 2.08, 1.98, 2.18, "K");
  RR(0.6, 2.1, 1.93, 2.14, "m");
  // driver on the seat (before the body front so the cowl overlaps his legs)
  if (driver && S <= 14) {
    const dx = X(1.05);
    people.person(g, dx, Y(0.72) + 7, { pose: "sit", chair: false, facing, look: look || people.outfit(seed + 11, { era: "1980s", role: "worker" }), seed: seed + 11, t });
  }
  // body: counterweight block rounded at the back, cowl and dash at the front
  RR(0.0, 0.25, 0.72, 1.12, "K");
  RR(0.04, 0.29, 0.68, 1.08, body);
  RR(0.04, 0.29, 0.68, 0.5, shade);
  RR(0.04, 1.02, 0.68, 1.08, light);
  RR(0.72, 0.25, 2.25, 0.72, "K");
  RR(0.74, 0.29, 2.22, 0.68, body);
  RR(0.74, 0.29, 2.22, 0.44, shade);
  RR(1.55, 0.68, 1.9, 1.1, "K"); // dash and steering column
  RR(1.58, 0.7, 1.86, 1.06, body);
  RR(1.45, 1.05, 1.62, 1.1, "K"); // wheel
  RR(0.86, 0.72, 1.3, 0.8, "K"); // seat base
  for (let mx = 0.12; mx < 0.6; mx += 0.16) RR(mx, 0.6, mx + 0.06, 0.92, shade); // counterweight grille
  // carriage and forks at the lift height (they bob with the truck)
  RR(2.44, 0.12 + L, 2.56, 1.05 + L, "K");
  RR(2.46, 0.14 + L, 2.54, 1.03 + L, "m");
  RR(2.5, 0.06 + L, 3.5, 0.14 + L, "K");
  RR(2.5, 0.12 + L, 3.48, 0.14 + L, "w");
  // load on the forks
  if (load) {
    const cw = Math.round(1.1 * S);
    const chh = Math.round(0.9 * S);
    const cx = flip ? X(3.02) : X(3.02);
    crate(g, cx, Y(0.14 + L), { w: cw, h: chh, kind: "export", region: load === "crate" ? null : load, seed });
  }
  // wheels (still: they carry the bob)
  const turn = ((Math.floor(travel / ((1.5 * S) / 11)) * ((1.5 * S) / 11)) / (0.3 * S)) * (flip ? -1 : 1);
  for (const [ax, r] of [[1.95, 0.34], [0.42, 0.27]]) {
    const cx = X(ax);
    const rr = r * S;
    g.ellipse(cx, y - rr, rr, rr, "K");
    g.ellipse(cx, y - rr, rr - 1, rr - 1, "a");
    g.ellipse(cx, y - rr, Math.max(1, rr * 0.45), Math.max(1, rr * 0.45), "m");
    g.px(Math.round(cx + Math.cos(turn) * rr * 0.5), Math.round(y - rr + Math.sin(turn) * rr * 0.5), "w");
  }
  // lamps: the amber beacon on the roof flashes twice a second; a work lamp on the mast
  const roofY = Y(2.18);
  if (beacon) {
    const on = step(t, 4) % 2 === 0;
    const bx = X(1.2);
    g.rect(bx - 1, roofY - 2, 3, 2, "K");
    g.px(bx, roofY - 2, on ? "Y" : "y");
    if (on) g.opacity(0.35).ditherEllipse(bx, roofY - 2, S * 0.2, S * 0.14, "Y");
  }
  if (reverse) g.px(X(0.02), Y(0.9), "W");
  const fx0 = flip ? X(3.5) : X(2.5);
  const fx1 = flip ? X(2.5) : X(3.5);
  return { x: Math.min(X(0), X(3.5)), y: roofY - 2, w: W, h: y - roofY + 2, forks: { x0: fx0, x1: fx1, y: Y(0.14 + L) } };
}

// ---------------------------------------------------------------------------
// meta: catalogue for the kit gallery (toolkits/pixel-space/tools/kitsheet.mjs); `demo` is
// one small cell showing the asset with its default params at time t.
// ---------------------------------------------------------------------------

export const meta = [
  { name: "industry.factory", tags: ["industry", "building", "factory", "smoke"],
    params: { w: "px", bays: "n", chimneys: "n", era: "1950s|1980s|2000s", wall: "key", shade: "key", roof: "key", t: "s", seed: "int", smoke: "0-1", lit: "0-1", gate: "bool", label: "string", state: "working|quiet|damaged", height: "px" },
    demo: { w: 380, h: 170, draw: (g, t) => (g.rect(0, 0, 380, 170, "n"), g.rect(0, 160, 380, 10, "f"), factory(g, 150, 162, { t, label: "WORKS" })) } },
  { name: "industry.hall", tags: ["industry", "interior", "background"],
    params: { w: "px", h: "px", t: "s", seed: "int", bay: "px", light: "sun|cold|amber|night", state: "working|damaged", floorY: "y", clock: "bool", lamps: "bool" },
    demo: { w: 240, h: 150, draw: (g, t) => hall(g, 0, 0, 240, 150, { t, light: "amber", floorY: 132 }) } },
  { name: "industry.skylightShafts", tags: ["industry", "light", "atmosphere", "dust"],
    params: { w: "px", h: "px", t: "s", angle: "deg", key: "palette key", count: "n", width: "px", motes: "n", seed: "int", strength: "0-1" },
    demo: { w: 200, h: 120, draw: (g, t) => (g.rect(0, 0, 200, 120, "u"), skylightShafts(g, 0, 0, 200, 120, { t, count: 4, motes: 30 })) } },
  { name: "industry.sparkShower", tags: ["industry", "fx", "sparks", "weld"],
    params: { t: "s", seed: "int", period: "s", burst: "s", count: "n", speed: "px/s", angle: "deg", spread: "deg", gravity: "px/s2", floor: "y", on: "bool" },
    demo: { w: 90, h: 70, draw: (g, t) => (g.rect(0, 0, 90, 70, "a"), sparkShower(g, 45, 40, { t, floor: 62 })) } },
  { name: "industry.plume", tags: ["industry", "fx", "smoke"],
    params: { t: "s", seed: "int", amount: "0-1", height: "px", drift: "px", period: "s" },
    demo: { w: 90, h: 110, draw: (g, t) => (g.rect(0, 0, 90, 110, "n"), plume(g, 24, 104, { t })) } },
  { name: "industry.lineBody", tags: ["industry", "vehicle", "car", "assembly"],
    params: { stage: "shell|primer|paint|glass|finished", body: "key", shade: "key", light: "key", facing: "1|-1", scale: "px/m", model: "classic|rival|modern" },
    demo: { w: 220, h: 22, draw: (g) => STAGES.forEach((s, i) => lineBody(g, 22 + i * 44, 19, { stage: s })) } },
  { name: "industry.press", tags: ["industry", "machine", "press"],
    params: { t: "s", rate: "strokes/s", scale: "px/m", seed: "int", body: "key", shade: "key", light: "key" },
    demo: { w: 70, h: 84, draw: (g, t) => (g.rect(0, 0, 70, 84, "u"), press(g, 35, 82, { t })) } },
  { name: "industry.robotArm", tags: ["industry", "machine", "robot", "weld"],
    params: { t: "s", seed: "int", reach: "px", task: "weld|lift", facing: "1|-1", period: "s" },
    demo: { w: 120, h: 56, draw: (g, t) => (g.rect(0, 0, 120, 56, "u"), robotArm(g, 26, 54, { t }), robotArm(g, 86, 54, { t, task: "lift", seed: 2 })) } },
  { name: "industry.crate", tags: ["industry", "prop", "crate", "map"],
    params: { w: "px", h: "px", kind: "wood|parts|export", label: "string", fill: "key", band: "key", contents: "wires|panels|wheels|glass", region: "key" },
    demo: { w: 170, h: 30, draw: (g) => {
      crate(g, 12, 26);
      crate(g, 32, 26, { kind: "parts", contents: "wires", w: 16 });
      crate(g, 54, 26, { kind: "parts", contents: "panels", w: 16 });
      crate(g, 76, 26, { kind: "parts", contents: "wheels", w: 16 });
      crate(g, 108, 26, { kind: "export", label: "BAR", w: 30, h: 14, region: "6" });
      ["5", "6", "7", "8", "9", "0"].forEach((r, i) => crate(g, 132 + i * 6, 26, { w: 4, region: r }));
    } } },
  { name: "industry.wallCounter", tags: ["industry", "info", "counter"],
    params: { value: "number", digits: "n", t: "s", rolling: "bool", label: "string" },
    demo: { w: 90, h: 44, draw: (g, t) => wallCounter(g, 8, 6, { value: 4199.6 + t * 0.35, t, label: "cars built" }) } },
  { name: "industry.foundryPour", tags: ["industry", "foundry", "molten", "fx"],
    params: { t: "s", seed: "int", ladleTilt: "0-1", mould: "cannon|block" },
    demo: { w: 130, h: 100, draw: (g, t) => (g.rect(0, 0, 130, 100, "a"), foundryPour(g, 65, 98, { t, ladleTilt: 0.65 })) } },
  { name: "industry.overheadLine", tags: ["industry", "assembly", "conveyor"],
    params: { w: "px", speed: "px/s", t: "s", seed: "int", pitch: "px", drop: "px", dir: "1|-1", bodies: "(i, info) => {state, body} | null", sway: "px", still: "bool" },
    demo: { w: 240, h: 60, draw: (g, t) => (g.rect(0, 0, 240, 60, "u"), overheadLine(g, 0, 8, { w: 240, t })) } },
  { name: "industry.assemblyLine", tags: ["industry", "assembly", "conveyor", "workers", "sparks"],
    params: { w: "px", speed: "px/s", t: "s", seed: "int", stations: "[{at, kind, robot}]", bodies: "(i, info) => {state, body} | null", pitch: "px", hanging: "bool", sparks: "0-1", workers: "bool", empty: "bool", dir: "1|-1", lamps: "bool" },
    demo: { w: 480, h: 200, draw: (g, t) => (hall(g, 0, 0, 480, 200, { t, floorY: 186 }), assemblyLine(g, 0, 192, { t })) } },
  { name: "industry.hoist", tags: ["industry", "machine", "hoist", "crane", "chain"],
    params: { drop: "px below the beam", span: "px (0 no beam)", load: "door|panel|crate|null|fn(g, hx, hy)", key: "key (panel colour / crate band)", facing: "1|-1", t: "s", seed: "int", swing: "px", scale: "px/m", body: "key", bodyShade: "key", pendant: "bool" },
    demo: { w: 140, h: 80, draw: (g, t) => {
      g.rect(0, 0, 140, 80, "u");
      g.rect(0, 68, 140, 12, "c");
      hoist(g, 40, 10, { drop: 18 + 22 * Math.min(1, t), span: 140, t, key: "8" });
      hoist(g, 105, 10, { drop: 30, span: 0, t, load: "crate", key: "9", seed: 2 });
    } } },
  { name: "industry.forklift", tags: ["industry", "vehicle", "forklift", "warehouse"],
    params: { facing: "1|-1", lift: "m 0-1.9", load: "band key|crate|null", travel: "px", moving: "bool", idle: "bool", t: "s", seed: "int", driver: "bool", look: "outfit", body: "key", shade: "key", light: "key", beacon: "bool", reverse: "bool", scale: "px/m" },
    demo: { w: 140, h: 44, draw: (g, t) => {
      g.rect(0, 0, 140, 44, "u");
      g.rect(0, 34, 140, 10, "c");
      g.rect(0, 40, 140, 1, "O");
      forklift(g, 34, 40, { t, travel: t * 30, moving: true, load: "8", lift: 0.2 });
      forklift(g, 104, 40, { t, facing: -1, idle: true, lift: Math.min(1.2, t), load: "9", seed: 2 });
    } } },
];
