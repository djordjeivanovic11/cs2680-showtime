// The brand layer of a short, drawn at OUTPUT resolution (1080x1920) after the pixel picture is upscaled.
// The world is pixel art; the words, the live number and the mark are crisp vector type over it.
// It is generic: a channel hands in a `brand` object (colours, font families, its mark) and the film's plan
// (runtime/shortplan.js); the hallmarks live here, as behaviour, never as pixels in the scenes:
//   - the small mark top left; on-screen words (weight emphasis, margin 72 px, soft ink fade, no box);
//   - the live number (mono, tracked label) with the accent square beside it as a cursor;
//   - the square's pop-in at 0.3-0.6 s with a one-beat camera recoil of the picture;
//   - the square's hop (with squash) when the number lands;
//   - the close: the picture shrinks into an accent-rimmed square window on ink, collapses into the dot of the
//     mark, the mark holds with the wordmark, then returns to frame one (a seamless loop).
//
// Pure function of (plan, t). Canvas 2D only (the same code runs in Node with @napi-rs/canvas and in the
// browser preview, where fonts are the page's FontFace copies: an approximation, not byte-exact).
//
// brand = { ink, paper, accent, wordmark: "why arcade",
//   fonts: { words: {family, path}, number: {...}, display: {...} },
//   drawMark(ctx, cx, cy, height, { fg, acc, dotLift, squash }) -> { R, box }, markBox() -> { x0, x1, y0, y1 } (R units),
//   markSquare(R) -> { dx, dy, size } optional (the dot's centre offset from the mark centre and its side, px) }

import { beatAt, meterAt, formatMeter, HALLMARK } from "../runtime/shortplan.js";
import { plateAtProblem } from "../runtime/beatsheet.js";

export const OUT = { w: 1080, h: 1920 };
/** Safe zones (px at 1080x1920) common to Instagram Reels, TikTok and YouTube Shorts: nothing important
 *  outside. Platform detail in skills/virality/*: top ~8% tabs and search, bottom ~22-26% caption and sound,
 *  right 14% from mid-height down (buttons). */
export const SAFE = { x0: 72, x1: 1008 - 4, top: 160, bottom: 1480, rightButtonsFrom: 940, rightButtonsTopY: 880 };
export const LAYOUT = {
  margin: 72,
  words: { size: 84, line: 100, maxW: 770, bottom: 1410, weight: 500, strong: 800 },
  mark: { h: 112, cx: 72 + 33, cy: 222 },
  meter: { right: 1008, numY: 336, size: 128, labelSize: 40, labelY: 214, sq: 68 },
};

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const E = {
  out: (u) => 1 - (1 - u) ** 3,
  inOut: (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2),
  back: (u) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; },
};
const lerp = (a, b, u) => a + (b - a) * u;
const seg = (t, a, b) => clamp01((t - a) / (b - a));

/** Split a plate line with *emphasis* into runs. */
export function runsOf(line) {
  const out = [];
  line.split(/(\*[^*]+\*)/).forEach((p) => { if (p) out.push(p.startsWith("*") ? { text: p.slice(1, -1), strong: true } : { text: p, strong: false }); });
  return out;
}

/** Word-wrap a plate (array of lines, each already short) into display lines of runs, within maxW px. */
export function layoutWords(ctx, plate, brand, L = LAYOUT.words) {
  const fam = brand.fonts.words.family;
  const lines = [];
  for (const src of plate) {
    let cur = [], w = 0;
    const toks = runsOf(src).flatMap((r) => r.text.split(/(\s+)/).filter((x) => x !== "").map((text) => ({ text, strong: r.strong })));
    const flush = () => { while (cur.length && /^\s+$/.test(cur[cur.length - 1].text)) cur.pop(); if (cur.length) lines.push(cur); cur = []; w = 0; };
    for (const tk of toks) {
      ctx.font = `${tk.strong ? L.strong : L.weight} ${L.size}px "${fam}"`;
      const tw = ctx.measureText(tk.text).width;
      if (!/^\s+$/.test(tk.text) && w + tw > L.maxW && cur.length) flush();
      if (/^\s+$/.test(tk.text) && !cur.length) continue;
      cur.push(tk); w += tw;
    }
    flush();
  }
  // measure each line
  return lines.map((runs) => {
    let w = 0;
    const ms = runs.map((r) => { ctx.font = `${r.strong ? L.strong : L.weight} ${L.size}px "${fam}"`; const m = ctx.measureText(r.text).width; w += m; return { ...r, w: m }; });
    return { runs: ms, w };
  });
}

function tracked(ctx, text, x, y, track, align = "left") {
  // manual letter-spacing (deterministic everywhere)
  let w = 0;
  const ws = [...text].map((c) => { const m = ctx.measureText(c).width; w += m + track; return m; });
  w -= track;
  let cx = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
  [...text].forEach((c, i) => { ctx.fillText(c, cx, y); cx += ws[i] + track; });
  return w;
}

/** Where the mark's square sits for a mark drawn at (cx, cy) with this height. */
export function markSquare(brand, cx, cy, height, stroke = 0.52) {
  const b = brand.markBox(stroke);
  const R = height / (b.y1 - b.y0);
  const oy = cy - ((b.y0 + b.y1) / 2) * R;
  const bottom = 1.9 + stroke / 2 + 0.34 + stroke;
  const size = stroke * R;
  return { x: cx - size / 2, y: oy + (bottom - stroke) * R, size, R };
}

export function makeOverlay(plan, brand, opts = {}) {
  const { events: ev } = plan;
  // opts.art (optional, 2026-11-12, say-the-color): a film's own vector layer, art(ctx, { t, W, H, fonts, brand }), drawn in
  // 1080x1920 picture space right over the upscaled picture (under the fade, words and meter), and carried with the picture
  // through the recoil and the close; it must be a pure function of t. Films without it are unchanged.
  const art = opts.art;
  // a beat's optional `plateAt` (runtime/beatsheet.js): its plate comes on that many seconds into the beat instead of on its first frame
  for (const b of plan.beats) { const p = plateAtProblem(b); if (p) throw new Error(p); }
  function drawArt(ctx, t, x, y, w, h) {
    if (!art) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(w / OUT.w, h / OUT.h);
    art(ctx, { t, W: OUT.w, H: OUT.h, fonts: brand.fonts, brand });
    ctx.restore();
  }
  const F = brand.fonts;
  const accent = brand.accent, ink = brand.ink, paper = brand.paper;
  const fontList = Object.values(F);

  function drawPicture(ctx, pic, s, cx, cy, smooth) {
    // picture of logical size (pw, ph) scaled so that it covers a 1080x1920 frame when s = 1
    const w = OUT.w * s, h = OUT.h * s;
    ctx.imageSmoothingEnabled = !!smooth;
    ctx.drawImage(pic, cx - w / 2, cy - h / 2, w, h);
  }

  // a plate that continues into the next beat's plate (the next one starts with all of its lines, on its first frame) holds
  // still across the cut: never fading, rising or moving; the next beat's added lines fade in below it (2026-11-19, gimli-glider: line 1 must not dim and jump when line 2 arrives)
  const samePrefix = (a, b) => !!(a && b && a.plate && b.plate && a.plate.length && b.plate.length > a.plate.length && !(b.plateAt > 0) && a.plate.every((l, i) => b.plate[i] === l));
  const beatIdx = (b) => plan.beats.findIndex((x) => x.id === b.id);
  function words(ctx, t) {
    const b = beatAt(plan, t);
    if (!b || !b.plate || !b.plate.length) return;
    const bi = beatIdx(b), nb = plan.beats[bi + 1], pb = plan.beats[bi - 1];
    const cont = samePrefix(b, nb), carried = samePrefix(pb, b);
    const late = b.plateAt > 0;                       // the plate waits for its picture
    const t0 = late ? b.start + b.plateAt : b.start;
    const first = b.id === plan.beats[0].id && !late;
    const aIn = first ? 1 : E.out(seg(t, t0 + 0.04, t0 + 0.2));
    const aOut = cont ? 1 : 1 - seg(t, b.end - 0.14, b.end);
    const a = Math.min(aIn, aOut);
    if (a <= 0 && !carried) return;
    const L = LAYOUT.words;
    const lines = layoutWords(ctx, b.plate, brand, L);
    const nCarried = carried ? layoutWords(ctx, pb.plate, brand, L).length : 0;
    // a chain is anchored on its first plate's lines: they keep their place, the added lines go below them
    const nTop = carried ? nCarried : lines.length;
    const rise = (1 - (first ? 1 : E.out(seg(t, t0 + 0.04, t0 + 0.28)))) * 26;
    const yBottom = L.bottom;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textBaseline = "alphabetic";
    lines.forEach((ln, i) => {
      const held = i < nCarried;
      ctx.globalAlpha = held ? aOut : a;
      const y = yBottom - (nTop - 1 - i) * L.line + (held ? 0 : rise + i * 3 * (1 - a));
      let x = LAYOUT.margin;
      for (const r of ln.runs) {
        ctx.font = `${r.strong ? L.strong : L.weight} ${L.size}px "${F.words.family}"`;
        ctx.fillStyle = paper;
        ctx.fillText(r.text, x, y);
        x += r.w;
      }
    });
    // the source cue under the words (a few words, in the number's face)
    if (b.src) {
      ctx.globalAlpha = a * 0.85; ctx.fillStyle = paper; ctx.font = `500 34px "${F.number.family}"`;
      tracked(ctx, b.src, LAYOUT.margin, yBottom + 64 + rise, 3);
    }
    ctx.restore();
  }

  function fade(ctx, t, a) {
    // the soft ink fade under the words (a gradient, never a box)
    const g = ctx.createLinearGradient(0, 1000, 0, 1560);
    g.addColorStop(0, "rgba(18,17,16,0)");
    g.addColorStop(0.55, "rgba(18,17,16,0.38)");
    g.addColorStop(1, "rgba(18,17,16,0.62)");
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(0, 1000, OUT.w, 920); ctx.restore();
    ctx.save(); ctx.globalAlpha = a * 0.62; ctx.fillStyle = ink; ctx.fillRect(0, 1560, OUT.w, 360); ctx.restore();
    const g2 = ctx.createLinearGradient(0, 0, 0, 380);
    g2.addColorStop(0, "rgba(18,17,16,0.5)");
    g2.addColorStop(1, "rgba(18,17,16,0)");
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g2; ctx.fillRect(0, 0, OUT.w, 380); ctx.restore();
  }

  function meter(ctx, t, a) {
    const M = LAYOUT.meter;
    const { value, label, unit, decimals, sci, text } = meterAt(plan, t);
    const sqSize = M.sq;
    // pop-in: before popAt the square is half size, blinking like a cursor; then it pops with overshoot
    const pu = seg(t, HALLMARK.popAt, HALLMARK.popAt + HALLMARK.popDur);
    let sc = t < HALLMARK.popAt ? 0.5 : lerp(0.5, 1, E.back(pu));
    let alpha = t < HALLMARK.popAt ? (Math.floor(t * 3.4) % 2 === 0 ? 1 : 0.4) : 1;
    // hop and squash
    let lift = 0, squash = 0;
    if (ev.hop != null && t >= ev.hop) {
      const u = (t - ev.hop) / HALLMARK.hopDur;
      if (u < 1) lift = 150 * Math.sin(Math.PI * u) ** 0.85;
      else { const k = seg(t, ev.hop + HALLMARK.hopDur, ev.hop + HALLMARK.hopDur + 0.28); squash = Math.sin(Math.PI * k) * (1 - k * 0.3); }
    }
    ctx.save();
    ctx.globalAlpha = a;
    // label (tracked), number (mono)
    ctx.fillStyle = paper;
    ctx.textBaseline = "alphabetic";
    const numStr = text != null ? text + (unit || "") : formatMeter(plan, value, unit, decimals, sci); // `text`: an opt-in placeholder such as "???"
    ctx.font = `500 ${M.size}px "${F.number.family}"`;
    let nw = ctx.measureText(numStr).width;
    // opt-in (short.meter.maxWidth, px at 1080 wide): a long number shrinks to fit instead of running into the mark
    if (plan.meter.maxWidth && nw > plan.meter.maxWidth) { ctx.font = `500 ${Math.floor(M.size * plan.meter.maxWidth / nw)}px "${F.number.family}"`; nw = ctx.measureText(numStr).width; }
    const sqX = M.right - sqSize;
    const numRight = sqX - 22;
    ctx.fillText(numStr, numRight - nw, M.numY);
    ctx.font = `500 ${M.labelSize}px "${F.number.family}"`;
    ctx.globalAlpha = a * 0.88;
    tracked(ctx, label, M.right, M.labelY, 6, "right");
    ctx.globalAlpha = a * alpha;
    // the square: baseline-aligned with the digits (cap height ~0.7 em)
    const base = M.numY, capH = M.size * 0.7;
    const w = sqSize * sc * (1 + 0.3 * squash), h = sqSize * sc * (1 - 0.34 * squash);
    const sx = sqX + sqSize / 2 - w / 2;
    const sy = base - capH * 0.02 - lift - h;
    ctx.fillStyle = accent;
    ctx.fillRect(sx, sy, w, h);
    ctx.restore();
    return { sx, sy, w, h };
  }

  function mark(ctx, a, cx, cy, h) {
    ctx.save(); ctx.globalAlpha = a;
    brand.drawMark(ctx, cx, cy, h, { fg: paper, acc: accent });
    ctx.restore();
  }

  function recoil(t) {
    const u = (t - HALLMARK.popAt) / HALLMARK.recoilDur;
    if (u <= 0 || u >= 1) return 0;
    return Math.sin(Math.PI * Math.min(1, u * 1.35)) ** 1.5 * (1 - u * 0.35);
  }

  /** draw(ctx, { t, pic, pic0 }): pic is the graded logical frame as a drawable; pic0 yields frame one's. */
  function draw(ctx, o) {
    const { t } = o;
    ctx.clearRect(0, 0, OUT.w, OUT.h);
    ctx.fillStyle = ink; ctx.fillRect(0, 0, OUT.w, OUT.h);
    const cs = ev.closeScale ?? 1;                     // close.scale: 1 = the full 3.35 s collapse
    const c = (t - ev.closeStart) / cs;
    const MK = LAYOUT.mark;
    const big = { cx: OUT.w / 2, cy: 800, h: 560 };
    if (c < 0 || c >= 2.15 + 1.2) {
      // the ordinary frame (and the last moments of the loop-back, which equal frame one)
      const k = c >= 0 ? seg(t, ev.closeStart + 3.35 * cs, ev.duration - 0.02) : 1;
      const s = 1 + 0.055 * recoil(t);
      ctx.save();
      if (c >= 0) { ctx.imageSmoothingEnabled = false; ctx.drawImage(o.pic0(), 0, 0, OUT.w, OUT.h); }
      else drawPicture(ctx, o.pic, s, OUT.w / 2, OUT.h / 2, false);
      ctx.restore();
      if (c >= 0) drawArt(ctx, 0, 0, 0, OUT.w, OUT.h);
      else drawArt(ctx, t, OUT.w / 2 - OUT.w * s / 2, OUT.h / 2 - OUT.h * s / 2, OUT.w * s, OUT.h * s);
      const a = c >= 0 ? E.out(k) : 1;
      fade(ctx, t, a);
      words(ctx, c >= 0 ? 0 : t);
      meter(ctx, c >= 0 ? 0 : t, a);
      mark(ctx, 1, MK.cx, MK.cy, MK.h);
      return;
    }
    // ----- the close -----
    const S = 380, win = { cx: OUT.w / 2, cy: 800 };
    const sqT = markSquare(brand, big.cx, big.cy, big.h);
    const rim = 12;
    const uiA = 1 - seg(c, 0, 0.25);
    const vermAt = (u) => lerp(S, sqT.size, u);
    if (c < 0.55) {
      const u = E.inOut(seg(c, 0, 0.55));
      const ww = lerp(OUT.w, S, u), hh = lerp(OUT.h, S, u), cy = lerp(OUT.h / 2, win.cy, u);
      const r = rim * u;
      ctx.save();
      ctx.fillStyle = accent; ctx.fillRect(win.cx - ww / 2 - r, cy - hh / 2 - r, ww + 2 * r, hh + 2 * r);
      ctx.beginPath(); ctx.rect(win.cx - ww / 2, cy - hh / 2, ww, hh); ctx.clip();
      const sc = Math.max(ww / OUT.w, hh / OUT.h) * 1.0;
      ctx.imageSmoothingEnabled = sc < 0.97;
      ctx.drawImage(o.pic, win.cx - OUT.w * sc / 2, cy - OUT.h * sc / 2, OUT.w * sc, OUT.h * sc);
      drawArt(ctx, t, win.cx - OUT.w * sc / 2, cy - OUT.h * sc / 2, OUT.w * sc, OUT.h * sc);
      ctx.restore();
      if (uiA > 0) { fade(ctx, t, uiA); meter(ctx, t, uiA); }
      mark(ctx, uiA, MK.cx, MK.cy, MK.h);
    } else if (c < 1.05) {
      const u = E.inOut(seg(c, 0.55, 1.05));
      // window collapses into the dot position
      const size = lerp(S, sqT.size, u);
      const cx = lerp(win.cx, sqT.x + sqT.size / 2, u), cy = lerp(win.cy, sqT.y + sqT.size / 2, u);
      mark(ctx, E.out(seg(c, 0.62, 1.0)), big.cx, big.cy, big.h * lerp(0.82, 1, u));
      const sqNow = markSquare(brand, big.cx, big.cy, big.h * lerp(0.82, 1, u));
      const cx2 = lerp(win.cx, sqNow.x + sqNow.size / 2, u), cy2 = lerp(win.cy, sqNow.y + sqNow.size / 2, u);
      const pa = 1 - seg(u, 0, 0.55);
      ctx.save();
      const sz = lerp(S, sqNow.size, u), r = rim * (1 - u);
      ctx.fillStyle = accent; ctx.fillRect(cx2 - sz / 2 - r, cy2 - sz / 2 - r, sz + 2 * r, sz + 2 * r);
      if (pa > 0) {
        ctx.beginPath(); ctx.rect(cx2 - sz / 2, cy2 - sz / 2, sz, sz); ctx.clip();
        const sc = sz / OUT.w * (OUT.w / OUT.h > 1 ? 1 : 1) * Math.max(1, OUT.h / OUT.w) * 1.0;
        ctx.globalAlpha = pa; ctx.imageSmoothingEnabled = true;
        const scp = Math.max(sz / OUT.w, sz / OUT.h);
        ctx.drawImage(o.pic, cx2 - OUT.w * scp / 2, cy2 - OUT.h * scp / 2, OUT.w * scp, OUT.h * scp);
        void sc; void cx; void cy; void size;
      }
      ctx.restore();
    } else if (c < 2.15) {
      // hold: the mark with the square as its dot; the square squashes on arrival ("Whaaaat?")
      const k = seg(c, 1.05, 1.5);
      const squash = Math.sin(Math.PI * k) * 0.8 * (1 - k * 0.2);
      const lift = Math.sin(Math.PI * seg(c, 1.1, 1.55)) * 40;
      ctx.save();
      brand.drawMark(ctx, big.cx, big.cy, big.h, { fg: paper, acc: accent, dotLift: lift / big.h * 4.28 * 1.0, squash });
      ctx.restore();
      const wa = E.out(seg(c, 1.2, 1.6));
      ctx.save(); ctx.globalAlpha = wa; ctx.fillStyle = paper; ctx.textBaseline = "alphabetic";
      ctx.font = `600 104px "${F.display.family}"`;
      const w = ctx.measureText(brand.wordmark).width;
      ctx.fillText(brand.wordmark, OUT.w / 2 - w / 2, big.cy + big.h / 2 + 170 - (1 - wa) * 16);
      ctx.restore();
    } else {
      // return to frame one: the mark flies to its corner, the picture grows back out of the square
      const u = E.inOut(seg(c, 2.15, 3.35));
      const mh = lerp(big.h, MK.h, u), mx = lerp(big.cx, MK.cx, u), my = lerp(big.cy, MK.cy, u);
      const ww = lerp(S, OUT.w, u), hh = lerp(S, OUT.h, u), cy = lerp(win.cy, OUT.h / 2, u);
      const r = rim * (1 - u);
      ctx.save();
      ctx.fillStyle = accent; ctx.fillRect(win.cx - ww / 2 - r, cy - hh / 2 - r, ww + 2 * r, hh + 2 * r);
      ctx.beginPath(); ctx.rect(win.cx - ww / 2, cy - hh / 2, ww, hh); ctx.clip();
      const sc = Math.max(ww / OUT.w, hh / OUT.h);
      ctx.imageSmoothingEnabled = sc < 0.97;
      ctx.drawImage(o.pic0(), win.cx - OUT.w * sc / 2, cy - OUT.h * sc / 2, OUT.w * sc, OUT.h * sc);
      drawArt(ctx, 0, win.cx - OUT.w * sc / 2, cy - OUT.h * sc / 2, OUT.w * sc, OUT.h * sc);
      ctx.restore();
      mark(ctx, 1, mx, my, mh);
      const wa = 1 - seg(c, 2.15, 2.5);
      if (wa > 0) {
        ctx.save(); ctx.globalAlpha = wa; ctx.fillStyle = paper; ctx.font = `600 104px "${F.display.family}"`;
        const w = ctx.measureText(brand.wordmark).width;
        ctx.fillText(brand.wordmark, OUT.w / 2 - w / 2, big.cy + big.h / 2 + 170);
        ctx.restore();
      }
    }
  }

  return { size: [OUT.w, OUT.h], fonts: fontList, draw, brand, art };
}

export const meta = [{ id: "shortbrand", note: "output-resolution brand layer for shorts: words, live number + square, mark, recoil, hop, close" }];
