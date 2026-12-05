// Short-film HUD for no-narration lit-pixel shorts: the on-screen plate and the live meter.
// Neutral and parametric: every visual choice is a `style` param, so a channel's brand is one style object
// (short.style), never code. No brand marks, badges or endings live here.
//
//   import { hud } from ".../kit/index.js";
//   const seqs = hud.withHud([s01, s02, ...], short);   // HUD layer + beat sfx on every sequence
//
// From the short's beat sheet (short.js): each beat's `plate` lines (*key* words in the accent), `meter`
// value (eased count; `payoff: true` lands with a flash), `instant: true` (plate shown whole on its first
// frame: the hook, so frame one carries the promise), `loop: true` on the last beat (no plate until its
// final `loopAt` fraction, then beat 1's plate, so the last frames match frame one and the film loops).
//
// Layout keeps out of the platform overlays: Instagram/TikTok/Shorts cover roughly the bottom 22% (caption,
// sound), the right 15% from mid-height down (buttons) and the top 8% (tabs, search). SAFE below (360x640).

import { measureText } from "../runtime/text.js";
import { parallax } from "../runtime/scene.js";
import { planShort } from "../runtime/beatsheet.js";
import * as L from "./lit.js";

export const SAFE = { top: 56, bottom: 496, left: 16, right: 344 };

/** Every look decision of the HUD. A brand overrides any of these through short.style. */
export const STYLE = {
  font: "pixelify",          // plate font (bitmap atlas id)
  scale: 2,                  // plate text scale
  maxW: 300,                 // plate text width before wrapping (px)
  maxWords: 7,               // words per plate line before wrapping
  text: "#f4f1ea",           // plate text colour
  accent: "#ffd23f",         // *key* word colour
  shadow: "#05030c",         // text shadow / outline ink
  shape: "plate",            // "plate" (backed box) | "bare" (text only, outlined)
  fill: "#120c26",           // plate backing colour
  fillAmt: 0.84,             // backing opacity, quantised (0-1)
  edge: "left",              // accent bar: "left" | "top" | "none"
  edgeColor: null,           // bar colour (null = accent)
  edgeW: 3,                  // bar thickness (px)
  dropShadow: 0.5,           // offset shadow strength (0 = none)
  cps: 48,                   // typing speed (characters a second); Infinity = no typing
  grow: 0.12,                // plate open time (s)
  plateX: 16, plateY: 84,    // plate top-left
  meterFont: "vt323",        // meter number font
  meterScale: 2,
  meterColor: "#5cf2c2",
  labelFont: "silkscreen",
  labelColor: "#d9ccff",
  meterGlow: 0.28,           // meter glow strength (0 = none); flash adds to it
  meterAlign: "right",       // "right" (x is the right edge) | "left"
  meterX: 344, meterY: 60,
};

const easeOut = (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
const styled = (s) => ({ ...STYLE, ...(s || {}) });

/** Split plate lines further so no line is wider than maxW px or longer than maxWords. */
export function wrapPlate(lines, style) {
  const S = styled(style);
  const out = [];
  for (const line of lines) {
    let cur = [];
    for (const w of line.split(/\s+/).filter(Boolean)) {
      const next = [...cur, w];
      const width = measureText(next.join(" ").replace(/\*/g, ""), { font: S.font, scale: S.scale }).w;
      if (cur.length && (width > S.maxW || next.length > S.maxWords)) {
        out.push(cur.join(" "));
        cur = [w];
      } else cur = next;
    }
    if (cur.length) out.push(cur.join(" "));
  }
  // keep *markup* balanced across wrapped lines
  let open = false;
  return out.map((l) => {
    let s = (open ? "*" : "") + l;
    if ((l.match(/\*/g) || []).length % 2) open = !open;
    return open ? s + "*" : s;
  });
}

/** The plate at (x, y) top-left, typed on from `age` 0 (instant: all at once). Returns { w, h }. */
export function plate(g, lines, x, y, { age = 99, instant = false, style } = {}) {
  const S = styled(style);
  const wrapped = wrapPlate(lines, S);
  const lh = 13 * S.scale;
  const pad = 5 * S.scale;
  const widths = wrapped.map((l) => measureText(l.replace(/\*/g, ""), { font: S.font, scale: S.scale }).w);
  const bar = S.edge === "left" ? S.edgeW + 1 : 0;
  const w = Math.max(...widths, 10) + pad * 2 + bar;
  const h = wrapped.length * lh + pad * 2 - 3 * S.scale;
  const open = instant || !S.grow ? 1 : easeOut(age / S.grow);
  if (S.shape === "plate") {
    const hh = Math.max(2, Math.round(h * open));
    const yy = y + Math.round((h - hh) / 2);
    if (S.dropShadow) L.tint(g, x + 3, yy + 3, w, hh, "#000000", S.dropShadow);
    L.tint(g, x, yy, w, hh, S.fill, S.fillAmt);
    const ec = S.edgeColor || S.accent;
    if (S.edge === "left") g.rect(x, yy, S.edgeW, hh, ec);
    else if (S.edge === "top") g.rect(x, yy, w, S.edgeW, ec);
  }
  if (open < 1) return { w, h };
  let budget = instant || !Number.isFinite(S.cps) ? Infinity : Math.max(0, Math.floor((age - S.grow * 0.7) * S.cps));
  const ink = S.shape === "bare" ? { outline: S.shadow } : { shadow: S.shadow };
  wrapped.forEach((line, i) => {
    let pen = x + pad + bar;
    for (const part of line.split(/(\*[^*]+\*)/).filter(Boolean)) {
      if (budget <= 0) return;
      const hot = part.startsWith("*");
      let s = part.replace(/\*/g, "");
      if (s.length > budget) s = s.slice(0, budget);
      budget -= s.length;
      pen += g.text(s, pen, y + pad + i * lh - 2 * S.scale, { font: S.font, scale: S.scale, color: hot ? S.accent : S.text, ...ink }).w;
    }
  });
  return { w, h };
}

/** Thousands separators without locale tables (identical in Node and every browser). */
export function commas(n) {
  const s = String(Math.round(Math.abs(n)));
  return (n < 0 ? "-" : "") + s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** The meter: a small label over a big number with an optional glow; `flash` 0-1 is a landing. */
export function meter(g, label, text, x, y, { flash = 0, style } = {}) {
  const S = styled(style);
  const big = measureText(text, { font: S.meterFont, scale: S.meterScale });
  const lab = measureText(label, { font: S.labelFont });
  const right = S.meterAlign === "right";
  const bx = right ? x - big.w : x;
  if (S.meterGlow || flash) L.glow(g, bx + big.w / 2, y + big.h / 2, 26 + big.w * 0.5 + flash * 30, S.meterColor, S.meterGlow + flash * 0.5, { sy: 0.5 });
  g.text(label, right ? x - lab.w : x, y - 10, { font: S.labelFont, color: S.labelColor, shadow: S.shadow });
  g.text(text, bx, y, { font: S.meterFont, scale: S.meterScale, color: flash > 0.5 ? "#ffffff" : S.meterColor, outline: S.shadow });
  return { w: big.w, h: big.h };
}

/** Meter value at t: eased count from the last value to this beat's; null before the first value. */
export function meterAt(beats, starts, i, t) {
  let prev = null;
  for (let k = 0; k < i; k++) if (beats[k].meter != null) prev = beats[k].meter;
  const b = beats[i];
  if (b.meter == null) return { v: prev, flash: 0 };
  const dur = (starts[i + 1] ?? Infinity) - starts[i];
  const count = Math.min(0.9, dur * 0.6);
  const u = (t - starts[i]) / count;
  const from = prev ?? b.meter;
  const v = from + (b.meter - from) * easeOut(u);
  const since = t - starts[i] - count;
  const flash = b.payoff && since >= 0 ? Math.max(0, 1 - since / 0.7) : 0;
  return { v, flash };
}

/** The HUD layer: plate and meter from the beat sheet, on top of every scene, unmoved by the camera. */
export function layer(short) {
  const beats = short.beats;
  const S = styled(short.style);
  const m = short.meter || null;
  return parallax("short-hud", 0, (g, t, ctx) => {
    const starts = beats.map((b) => ctx.cue(b.id));
    let i = 0;
    while (i + 1 < beats.length && t >= starts[i + 1]) i++;
    const b = beats[i];
    const age = t - starts[i];
    if (b.loop) {
      // the loop beat: the picture returns to frame one; beat 1's plate comes back for the last frames
      const span = (starts[i + 1] ?? ctx.end) - starts[i];
      if (age / span >= (b.loopAt ?? 0.8) && beats[0].plate) plate(g, beats[0].plate, beats[0].plateX ?? S.plateX, beats[0].plateY ?? S.plateY, { instant: true, style: S });
      return;
    }
    if (m && !b.hideMeter) {
      const { v, flash } = meterAt(beats, starts, i, t);
      if (v != null) meter(g, m.label, m.format ? m.format(v) : commas(v), S.meterX, S.meterY, { flash, style: S });
    }
    if (b.plate && b.plate.length) plate(g, b.plate, b.plateX ?? S.plateX, b.plateY ?? S.plateY, { age, instant: !!b.instant, style: S });
  }, { screen: true, z: 1000 });
}

/** Add the HUD to every sequence and place each beat's `sfx` (name or list) on the sequence holding it;
 *  short.sfx.payoff sounds when a payoff meter lands. */
export function withHud(sequences, short) {
  const plan = planShort(short);
  const startOf = (cue) => plan.beats.find((x) => x.id === String(cue).match(/^b\d+/)?.[0])?.start ?? 0;
  const seqStarts = sequences.map((s) => startOf(s.span[0]));
  const owner = (t) => {
    let k = 0;
    while (k + 1 < sequences.length && t >= seqStarts[k + 1] - 1e-6) k++;
    return k;
  };
  const extra = sequences.map(() => []);
  for (const b of plan.beats) {
    for (const n of [].concat(b.sfx || [])) extra[owner(b.start)].push({ at: b.id, sfx: n });
    if (b.payoff && short.sfx?.payoff) extra[owner(b.start)].push({ at: `${b.id}+${Math.min(0.9, b.dur * 0.6).toFixed(2)}s`, sfx: short.sfx.payoff });
  }
  const hudLayer = layer(short);
  return sequences.map((s, k) => ({ ...s, layers: [...s.layers, hudLayer], events: [...(s.events || []), ...extra[k]] }));
}

// ---------- the gallery ----------

const demoBg = (g) => L.gradient(g, 0, 0, g.width, g.height, L.ramp([[0, "#2a0f5a"], [1, "#0e1648"]]));
export const meta = [
  { name: "hud.plate", tags: ["hud", "text", "short"], params: { lines: "string[] (*key*)", x: "px", y: "px", age: "s", instant: "bool", style: "STYLE overrides" },
    demo: { w: 200, h: 120, draw: (g, t) => {
      demoBg(g);
      plate(g, ["Why isn't this", "fish *frozen*?"], 8, 8, { age: t * 2, style: { scale: 1, maxW: 180 } });
      plate(g, ["Bare style,", "*no* backing"], 8, 64, { age: t * 2, style: { scale: 1, maxW: 180, shape: "bare", accent: "#7af0ff" } });
    } } },
  { name: "hud.meter", tags: ["hud", "number", "short"], params: { label: "string", text: "string", x: "px", y: "px", flash: "0-1", style: "STYLE overrides" },
    demo: { w: 160, h: 70, draw: (g, t) => { demoBg(g); meter(g, "VOLUME", `${Math.round(100 + 9 * Math.min(1, t))}%`, 150, 26, { flash: t > 0.9 ? 1 : 0 }); } } },
];
