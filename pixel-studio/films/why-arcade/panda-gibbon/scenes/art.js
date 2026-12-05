// The film's vector layer (crisp words at 1080x1920 over the upscaled picture): 1-3 word labels only, never sentences (the
// voice tells). Each label sits on the thing it names, found with the shot's own camera (story.js): the two tags under the
// photos, the tag in the machine's slot, the numbers on the tiles, the word on the sign.
import { toOut, seg, PH, TAG, WALL_Z, BN, tiles, tileTop, tileH, machineRig, MACH_AT, signPoint } from "./common.js";
import { shot } from "./story.js";
import { B, V } from "./plan.js";

const PAPER = "#f6f3e2", INK = "rgba(14,22,14,0.82)", DARK = "#16241a", GLOW = "#c8f08c";
function label(ctx, text, x, y, { size = 64, fam, alpha = 1, align = "center", weight = 600, color = PAPER, stroke = true } = {}) {
  if (alpha <= 0.01 || !Number.isFinite(x) || !Number.isFinite(y) || size < 5) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha);
  ctx.font = `${weight} ${size}px "${fam}"`; ctx.textAlign = align; ctx.textBaseline = "middle";
  if (stroke) { ctx.lineJoin = "round"; ctx.lineWidth = Math.max(4, size * 0.18); ctx.strokeStyle = INK; ctx.strokeText(text, x, y); }
  ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}
/** Dark words printed on a paper tag at a world point; the size follows the camera. */
function printed(ctx, text, cam, p, h, fam, alpha = 1, weight = 600) {
  const P = toOut(cam, p); if (!P || P.y > 1560) return;
  label(ctx, text, P.x, P.y, { fam, size: h * P.s, alpha, color: DARK, stroke: false, weight });
}
const win = (v, a, b, fi = 0.2, fo = 0.2) => seg(v, a, a + fi) * (1 - seg(v, b - fo, b));

export default function art(ctx, { t, fonts }) {
  const fam = fonts.words.family, mono = (fonts.number || fonts.mono || fonts.words).family;
  const s = shot(t);
  if (s.place === "room") {
    if (s.tags && s.tags[0] > 0) printed(ctx, "panda", s.camera, [PH.L[0], TAG.y, WALL_Z + 0.03], 0.1, fam, s.tags[0]);
    if (s.tags && s.tags[1] > 0) printed(ctx, "gibbon", s.camera, [PH.R[0], TAG.y, WALL_Z + 0.03], 0.1, fam, s.tags[1]);
  }
  // the tag in the machine's slot
  if (s.card && s.mach) {
    const R = machineRig({ pos: MACH_AT, ...s.mach });
    printed(ctx, s.card, s.camera, R.card, s.card.length > 8 ? 0.046 : 0.075, fam, s.cardA == null ? 1 : s.cardA);
  }
  // the numbers on the tiles
  if (s.place === "board" && s.numbers > 0) {
    const T = tiles(), c = BN / 2, n = s.numN;
    for (let j = 0; j < BN; j++) for (let i = 0; i < BN; i++) {
      const far = s.numN <= 3;
      if (far ? (i % 2 || j % 2) : false) continue;
      const k = j * BN + i, nd = typeof s.nudgeAt === "function" ? s.nudgeAt(i, j) : (s.nudge || 0);
      const P = toOut(s.camera, tileTop(i, j, s.rise, nd)); if (!P || P.x < -40 || P.x > 1120 || P.y < 230 || P.y > 1500) continue;
      // a taller tile in front of this one hides its top: leave its number out
      if (j + 1 < BN && tileH(T, k + BN, s.rise, 0) > tileH(T, k, s.rise, 0) + 0.035) continue;
      const size = (far ? 0.046 : 0.032) * P.s; if (size < 13) continue;
      const v = T.val[k] + (s.ticked && s.ticked(i, j) ? T.sgn[k] : 0);
      const bright = T.lum[k] > 0.55;
      label(ctx, String(v), P.x, P.y, { fam: mono, size, alpha: s.numbers * (far ? 0.95 : 1), color: s.ticked && s.ticked(i, j) ? (bright ? "#1f3a12" : GLOW) : (bright ? DARK : PAPER), stroke: false, weight: 500 });
    }
  }
  // b4: what the nudge is
  if (t >= B("b4") && t < B("b5") && V(t, "b4") >= 1.5) {
    const v = V(t, "b4"), a = win(v, 1.5, V(B("b5"), "b4"), 0.25, 0.15);
    label(ctx, "one step up or down", 540, 430, { fam, alpha: a, size: 66 });
    label(ctx, "1 shade in 255", 540, 520, { fam, alpha: a * seg(v, 2.2, 2.5), size: 56, weight: 500 });
    label(ctx, "drawn larger", 1014, 1500, { fam, alpha: a * seg(v, 2.2, 2.5), size: 46, align: "right", weight: 500 });
  }
  // b5: the same drawing, still exaggerated
  if (t >= B("b5") && t < B("b6") && V(t, "b5") >= 0.4) {
    const v = V(t, "b5"), a = win(v, 0.4, V(B("b6"), "b5"), 0.25, 0.15);
    label(ctx, "drawn larger", 1014, 1510, { fam, alpha: a, size: 46, align: "right", weight: 500 });
  }
  // b8, the gag: the panda's face fills the frame, puzzled
  if (t >= B("b8") && t < B("b9") && V(t, "b8") >= 5.2) {
    const v = V(t, "b8");
    label(ctx, "still a panda.", 540, 1300, { fam, alpha: win(v, 5.2, 7.5, 0.25, 0.1), size: 70 });
  }
  // b7: the same picture twice
  if (t >= B("b8") && t < B("b9") && V(t, "b8") >= 0.3 && V(t, "b8") < 4.5) {
    const v = V(t, "b8"), a = win(v, 0.3, 4.5, 0.2, 0.12);
    label(ctx, "57.7% panda", 300, 1275, { fam, alpha: a, size: 64 });
    label(ctx, "99.3% gibbon", 780, 1275, { fam, alpha: a * seg(v, 2.6, 2.9), size: 64 });
  }
  // b8: the sign's own word, and what kind of test it was
  if (s.place === "road") {
    const P = toOut(s.camera, signPoint(0, 0)), Q = toOut(s.camera, signPoint(0.3, 0));
    if (P && Q) {
      ctx.save(); ctx.translate(P.x, P.y); ctx.transform((Q.x - P.x) / (0.3 * P.s), (Q.y - P.y) / (0.3 * P.s), 0, 1, 0, 0);
      label(ctx, "STOP", 0, 0, { fam, size: 0.27 * P.s, color: PAPER, stroke: false, weight: 700 });
      ctx.restore();
    }
    if (s.says > 0) {
      const R = machineRig(s.mach), H = toOut(s.camera, R.HO);
      if (H) label(ctx, "speed limit 45", Math.min(760, H.x), H.y - 0.42 * H.s, { fam, alpha: s.says, size: 78, color: GLOW });
    }
    if (s.note > 0) label(ctx, "a sign classifier, in tests", 540, 1450, { fam, alpha: s.note, size: 58 });
  }
}
