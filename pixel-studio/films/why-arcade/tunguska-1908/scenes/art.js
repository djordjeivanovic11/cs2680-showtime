// The film's vector layer (crisp at 1080x1920 over the upscaled picture): the "reconstruction" labels on everything nobody
// photographed, "no crater" and "no rock", the arrows along the fallen trunks, and a few short labels. Never sentences: the voice tells.
// Every figure is in research/ledger.md (L4 no crater, no fragment; L5 radial fall; L6 standing middle; L9 5 to 10 km; L10 most likely).
import { seg, lerp, ease, toOut, PIT, HERO_HOME, BURST_Y, BLAST_MID } from "./common.js";
import { B } from "./plan.js";
import { CUT, at, campCam, craneCam, aerialCam, airCam, blastCam, BURST, jarCam } from "./cuts.js";
import { SKY_BURST, burstAt } from "./s08-up.js";
import { waveAt } from "./s09-blast.js";

const INK = "#2a1606", PAPER = "#fff6dc", HOT = "#ffd24a";
const EDGE = "rgba(42,22,6,0.9)";
function label(ctx, text, x, y, { size = 56, fam, alpha = 1, align = "center", weight = 600, color = PAPER, edge = EDGE } = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.font = `${weight} ${size}px "${fam}"`;
  ctx.textAlign = align; ctx.textBaseline = "middle";
  ctx.lineJoin = "round"; ctx.lineWidth = Math.max(7, size * 0.13); ctx.strokeStyle = edge; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
  ctx.restore();
}
const win = (t, a, b, fi = 0.25, fo = 0.25) => seg(t, a, a + fi) * (1 - seg(t, b - fo, b));
/** An arrow from screen point a to b, drawn on to fraction u, with a dark edge. */
function arrow(ctx, a, b, u, { color = HOT, width = 10, alpha = 1, head = 30 } = {}) {
  if (!a || !b || u <= 0 || alpha <= 0.01) return;
  const x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u), an = Math.atan2(b.y - a.y, b.x - a.x);
  for (const [w, c] of [[width + 9, EDGE], [width, color]]) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = w; ctx.strokeStyle = c;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(x, y);
    ctx.moveTo(x - head * Math.cos(an - 0.5), y - head * Math.sin(an - 0.5)); ctx.lineTo(x, y); ctx.lineTo(x - head * Math.cos(an + 0.5), y - head * Math.sin(an + 0.5));
    ctx.stroke(); ctx.restore();
  }
}

export default function art(ctx, { t, fonts }) {
  const fam = fonts.words.family;
  // a soft resin-brown fade down from the top (a gradient, never a box), so the white live number holds on the pale sky
  const fade = ctx.createLinearGradient(0, 0, 0, 720);
  fade.addColorStop(0, "rgba(42,22,6,0.62)"); fade.addColorStop(0.5, "rgba(42,22,6,0.34)"); fade.addColorStop(1, "rgba(42,22,6,0)");
  ctx.save(); ctx.fillStyle = fade; ctx.fillRect(0, 0, 1080, 720); ctx.restore();

  // b1: the blast of 1908 is a reconstruction; b2: what is not there
  if (t < B("b2")) label(ctx, "reconstruction", 70, 330, { fam, size: 38, align: "left", alpha: win(t, 0, B("b2"), 0.01, 0.15) });
  if (t >= B("b2") && t < B("b3")) label(ctx, "no crater", 540, 540, { fam, size: 110, alpha: win(t, B("b2") + 0.1, B("b3"), 0.15, 0.2) });
  // b3: the year the searchers came
  if (t >= B("b3") && t < B("b4")) label(ctx, "1927", 250, 560, { fam, size: 120, alpha: win(t, B("b3") + 0.15, B("b4"), 0.25, 0.15) });
  // b4: what is not there, then the arrows along the trunks
  const c4 = at("b4", CUT.b4);
  if (t >= c4 + 0.6 && t < B("b5")) {
    const camera = craneCam(t), a = win(t, c4 + 0.6, B("b5"), 0.3, 0.2);
    const spots = [[-5, 40], [6, 42], [-2, 47], [9, 50], [-7, 52], [4, 56], [-4, 60], [10, 62], [-8, 66], [5, 70]];
    spots.forEach(([x, z], i) => {
      const r = Math.hypot(x, z), ux = x / r, uz = z / r, p0 = toOut(camera, [x - ux * 2.6, 0.9, z - uz * 2.6]), p1 = toOut(camera, [x + ux * 2.6, 0.9, z + uz * 2.6]);
      arrow(ctx, p0, p1, ease.out(seg(t, c4 + 0.7 + i * 0.09, c4 + 1.2 + i * 0.09)), { alpha: a });
    });
    label(ctx, "all pointing away", 540, 470, { fam, size: 100, alpha: a * seg(t, c4 + 1.6, c4 + 1.9) });
  }
  // b5: the middle
  const c5 = at("b5", CUT.b5);
  if (t >= c5 + 0.8 && t < B("b6")) label(ctx, "still standing", 540, 560, { fam, size: 80, alpha: win(t, c5 + 0.8, B("b6"), 0.25, 0.15) });
  // b6: the survey's shape
  const c7 = at("b6", CUT.b6);
  if (t >= B("b6") && t < c7) {
    const a = win(t, B("b6") + 1.4, c7, 0.3, 0.15), P = toOut(aerialCam(t), [0, 0, 0]);
    if (P) label(ctx, "the middle", P.x, P.y - 74, { fam, size: 58, alpha: a });
    label(ctx, "butterfly", 540, 620, { fam, size: 88, alpha: a });   // review 2026-11-14: one number per film; the miles stay in the b7 source cue
    label(ctx, "outline simplified", 540, 790, { fam, size: 44, alpha: a });
  }
  // b9: what came from above, as a reconstruction
  const c8 = at("b9", CUT.b9);
  if (t >= c8 && t < B("b10")) {
    const a = win(t, c8 + 0.1, B("b10"), 0.2, 0.2), P = toOut(airCam(t), SKY_BURST), tb = burstAt();
    label(ctx, "reconstruction", 70, 330, { fam, size: 38, align: "left", alpha: a });
    if (P && t > tb + 0.2) label(ctx, "about 5 to 10 km up", 540, Math.max(470, P.y - 130), { fam, size: 84, alpha: a * seg(t, tb + 0.2, tb + 0.5) });
  }
  // b10: the blast from above
  const c9 = at("b10", CUT.b10);
  if (t >= B("b10") && t < c9) {
    const camera = blastCam(t), a = win(t, B("b10") + 0.2, c9, 0.25, 0.15), w = waveAt(t), P = toOut(camera, BURST);
    label(ctx, "reconstruction · not to scale", 540, 1450, { fam, size: 52, alpha: a });   // clear of the ring and the number (review 2026-11-14)
    if (P && w > 4) {                                   // the front: a circle round the burst, seen side on
      const E = toOut(camera, [w, BURST_Y, BURST[2]]), rr = E ? Math.abs(E.x - P.x) : 0, G = toOut(camera, [0, 0, BURST[2]]);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 380, 1080, (G ? G.y : 1920) - 380); ctx.clip();   // the ring never crosses the live number
      ctx.globalAlpha = 0.85 * a * (1 - 0.5 * seg(w, BURST_Y, BURST_Y + 60)); ctx.lineWidth = 16; ctx.strokeStyle = EDGE; ctx.beginPath(); ctx.arc(P.x, P.y, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 8; ctx.strokeStyle = PAPER; ctx.beginPath(); ctx.arc(P.x, P.y, rr, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      if (G && w > BURST_Y) {
        const k = seg(w, BURST_Y, BURST_Y + 8), k2 = seg(w, BURST_Y + 14, BURST_Y + 30);
        arrow(ctx, { x: G.x, y: G.y - 420 }, { x: G.x, y: G.y - 150 }, ease.out(k), { alpha: a });
        label(ctx, "straight down", G.x, G.y - 480, { fam, size: 70, alpha: a * k });
        const L = toOut(camera, [-BLAST_MID - 6, 5, BURST[2]]), L2 = toOut(camera, [-BLAST_MID - 34, 5, BURST[2]]), Rr = toOut(camera, [BLAST_MID + 6, 5, BURST[2]]), R2 = toOut(camera, [BLAST_MID + 34, 5, BURST[2]]);
        arrow(ctx, L, L2, ease.out(k2), { alpha: a }); arrow(ctx, Rr, R2, ease.out(k2), { alpha: a });
        label(ctx, "pushed outward", 540, G.y + 110, { fam, size: 70, alpha: a * k2 });
      }
    }
  }
  // b10: as far as anyone can say
  const c10 = B("b12");
  if (t >= B("b11") + 0.5 && t < c10) {
    const a = win(t, B("b11") + 0.5, c10, 0.25, 0.2);
    label(ctx, "most likely an asteroid", 540, 520, { fam, size: 80, alpha: a });
    label(ctx, "not proven: no piece found", 540, 615, { fam, size: 56, alpha: a * seg(t, B("b11") + 1.5, B("b11") + 1.8) });
  }
}
