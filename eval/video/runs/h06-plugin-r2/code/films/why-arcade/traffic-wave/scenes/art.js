// The film's vector layer (crisp at 1080x1920): small tags and leaders only; the plates come from short.js. Every word maps to
// research/ledger.md. Red is kept for brake lamps, so the marks here are paper-white.
import { seg, toOut, ringPoint, RR, ringCar } from "./common.js";
import { ringCam, countAt } from "./ring.js";
import { jamCentre } from "./sim.js";
import { B, simOf, TAPPER } from "./plan.js";

const PAPER = "#f3f1ea";
const win = (t, a, b, f = 0.22) => seg(t, a, a + f) * (1 - seg(t, b - f, b));

function text(ctx, s, x, y, { fam, size = 44, weight = 500, align = "left", color = PAPER, alpha = 1, track = 0 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha);
  ctx.font = `${weight} ${size}px "${fam}"`; ctx.textAlign = align; ctx.textBaseline = "middle";
  if (track && "letterSpacing" in ctx) ctx.letterSpacing = `${track}px`;
  ctx.strokeStyle = "rgba(8,14,26,0.75)"; ctx.lineWidth = 9; ctx.lineJoin = "round"; ctx.strokeText(s, x, y);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
  ctx.restore();
}
function width(ctx, s, fam, size, weight = 500, track = 0) {
  ctx.save(); ctx.font = `${weight} ${size}px "${fam}"`; if (track && "letterSpacing" in ctx) ctx.letterSpacing = `${track}px`;
  const w = ctx.measureText(s).width; ctx.restore(); return w;
}
function tag(ctx, s, fam, alpha, { y = 1490, right = false, size = 40, weight = 500, track = 2 } = {}) {
  if (alpha <= 0.01) return;
  const w = width(ctx, s, fam, size, weight, track);
  text(ctx, s, right ? 1008 - w : 72, y, { fam, size, weight, alpha, track });
}
function leader(ctx, label, lx, ly, px, py, { fam, alpha = 1, align = "left", size = 44 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha = alpha;
  for (const [col, wd] of [["rgba(8,14,26,0.65)", 8], [PAPER, 3.5]]) {
    ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(lx, ly + size * 0.7); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, wd * 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  text(ctx, label, lx, ly, { fam, size, weight: 600, align, alpha });
}
/** An arc along the ring (world distances d0..d1 at radius r), drawn through the camera; arrow head at d1. */
function ringArc(ctx, camera, d0, d1, r, alpha, { lw = 7, head = true } = {}) {
  if (alpha <= 0.01) return;
  const pts = [];
  for (let k = 0; k <= 24; k++) { const p = toOut(camera, ringPoint(d0 + (d1 - d0) * (k / 24), r, 0.3)); if (p) pts.push(p); }
  if (pts.length < 2) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const [col, wd] of [["rgba(8,14,26,0.6)", lw + 6], [PAPER, lw]]) {
    ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
    if (head) {
      const a = pts[pts.length - 1], b = pts[pts.length - 2], ang = Math.atan2(a.y - b.y, a.x - b.x), L = 28 + wd;
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a.x + Math.cos(ang) * L * 0.5, a.y + Math.sin(ang) * L * 0.5);
      ctx.lineTo(a.x + Math.cos(ang + 2.5) * L, a.y + Math.sin(ang + 2.5) * L); ctx.lineTo(a.x + Math.cos(ang - 2.5) * L, a.y + Math.sin(ang - 2.5) * L); ctx.fill();
    }
  }
  ctx.restore();
}

export default function art(ctx, { t, fonts }) {
  const fam = fonts.words.family, mono = fonts.number.family;
  // what is drawn: the ring is a model of the 2008 test; the highway is an illustration of the same model
  tag(ctx, "reconstruction: traffic model", mono, win(t, B("b3") + 0.3, B("b12") - 0.05), { right: true, y: 1550, size: 30 });
  tag(ctx, "illustration: same model", mono, win(t, B("b12") + 0.3, B("b15") - 0.05), { right: true, y: 1550, size: 30 });
  // b3: who, and the camera on the mast
  tag(ctx, "sugiyama et al., japan", mono, win(t, B("b3") + 0.4, B("b4") + 0.3));
  tag(ctx, "new journal of physics, 2008", mono, win(t, B("b4") + 0.5, B("b5") - 0.05));
  if (t >= B("b3") + 0.9 && t < B("b4") + 1.6) {
    const c = ringCam(t), p = toOut(c, [0, 9.6, 0]);
    if (p) leader(ctx, "360° camera", p.x + 150, p.y - 230, p.x + 12, p.y - 10, { fam, alpha: win(t, B("b3") + 0.9, B("b4") + 1.6) });
  }
  // b5: the instruction is theirs
  tag(ctx, "drivers' only instruction", mono, win(t, B("b5") + 0.3, B("b6") - 0.05));
  // b6: the one who eases off
  if (t >= B("b6") && t < B("b7")) {
    const c = ringCam(t), rc = ringCar(TAPPER, simOf(t)), p = toOut(c, [rc.pos[0], 1.6, rc.pos[2]]);
    if (p) leader(ctx, "this driver", p.x - 60, p.y - 260, p.x, p.y - 20, { fam, alpha: win(t, B("b6") + 0.15, B("b7") - 0.05) });
  }
  // b11: the jam's drift, marked as an arrow trailing it backward round the ring
  if (t >= B("b10") && t < B("b11")) {
    const c = ringCam(t), j = jamCentre(simOf(t));
    if (j != null) ringArc(ctx, c, j + 14, j - 22, RR + 8.5, win(t, B("b10") + 0.5, B("b11") - 0.05));
    tag(ctx, "backward, about 20 km/h", mono, win(t, B("b10") + 0.9, B("b11") - 0.05), { size: 40, weight: 700 });
  }
  // b13: what the paper compares with
  tag(ctx, "jams on real highways: about 20 km/h too", mono, win(t, B("b12") + 0.5, B("b13") - 0.05), { size: 32 });
  // b4: the count's source cue under the meter
}
