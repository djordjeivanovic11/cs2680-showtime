// The film's vector layer (crisp at 1080x1920, over the upscaled picture): keys only, never sentences (the voice tells).
// Small tags (a place, a date, a source, "reconstruction"), the laughter marks round the car in b3, and the three part labels of b7
// with a leader to each part. Every word here maps to research/ledger.md.
import { seg, toOut } from "./common.js";
import { headCam, T_HEAD } from "./s02-lot.js";
import { hallCam, heroPose } from "./s04-hall.js";
import { T_BAR, T_CAR } from "./s06-quay92.js";
import { carPoint } from "./yugo.js";
import { B, LEN } from "./plan.js";

const PAPER = "#f6f1e6";
const win = (t, a, b, f = 0.22) => seg(t, a, a + f) * (1 - seg(t, b - f, b));
const pop = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + 0.35 * Math.sin(u * Math.PI) * (1 - u));

function text(ctx, s, x, y, { fam, size = 44, weight = 500, align = "left", color = PAPER, alpha = 1, track = 0, rot = 0, scale = 1, outline = false } = {}) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha);
  ctx.translate(x, y); if (rot) ctx.rotate(rot); if (scale !== 1) ctx.scale(scale, scale);
  ctx.font = `${weight} ${size}px "${fam}"`; ctx.textAlign = align; ctx.textBaseline = "middle";
  if (track && "letterSpacing" in ctx) ctx.letterSpacing = `${track}px`;
  if (outline) { ctx.strokeStyle = "rgba(28,10,12,0.72)"; ctx.lineWidth = 9; ctx.lineJoin = "round"; ctx.strokeText(s, 0, 0); }
  ctx.fillStyle = "rgba(28,10,12,0.6)"; ctx.fillText(s, 3, 3);
  ctx.fillStyle = color; ctx.fillText(s, 0, 0);
  ctx.restore();
}
function width(ctx, s, fam, size, weight = 500, track = 0) {
  ctx.save(); ctx.font = `${weight} ${size}px "${fam}"`; if (track && "letterSpacing" in ctx) ctx.letterSpacing = `${track}px`;
  const w = ctx.measureText(s).width; ctx.restore(); return w;
}
/** A small tag, no box: left (x = 72) or right (x = 1008) of the frame, above the brand's band. */
function tag(ctx, s, fam, alpha, { y = 1474, right = false, size = 42, weight = 500, track = 2 } = {}) {
  if (alpha <= 0.01) return;
  const w = width(ctx, s, fam, size, weight, track), x = right ? 1008 - w : 72;
  text(ctx, s, x, y, { fam, size, weight, alpha, track, outline: true });
}
/** A label with a thin leader to a point of the picture. */
function leader(ctx, lines, lx, ly, px, py, { fam, alpha = 1, align = "left", size = 52 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha = alpha;
  const ex = align === "center" ? lx : align === "right" ? lx - 8 : lx + 8, ey = ly + (py > ly ? (lines.length - 0.5) * size * 1.1 + 6 : -size * 0.6);
  for (const [col, wd] of [["rgba(28,10,12,0.6)", 8], [PAPER, 4]]) {
    ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, wd * 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  lines.forEach(([s, weight], i) => text(ctx, s, lx, ly + i * size * 1.1, { fam, size, weight, align, alpha, outline: true }));
}

/** Two short lines of on-screen words above the tags: Instrument Sans 500, the *key* in 700 (emphasis by weight). */
function words(ctx, lines, fam, alpha, y = 1300) {
  if (alpha <= 0.01) return;
  lines.forEach((ln, i) => {
    const key = ln.startsWith("*");
    text(ctx, ln.replace(/\*/g, ""), 72, y + i * 66, { fam, size: 58, weight: key ? 700 : 500, alpha, outline: true });
  });
}

// b3: the laughter round the car (where, how big, how tilted, when)
const HA = [[-300, -330, 96, -0.22, 0.25], [270, -400, 120, 0.16, 0.6], [-120, -520, 84, 0.06, 0.95], [330, -150, 80, 0.3, 1.3], [-390, -90, 72, -0.34, 1.6], [90, -640, 104, -0.1, 1.9]];

export default function art(ctx, { t, fonts }) {
  const fam = fonts.words.family, mono = fonts.number.family;
  // every drawn scene of the past is a reconstruction, and says so (off for frame one and for the loop back to it)
  tag(ctx, "reconstruction", mono, win(t, B("b1") + 1.2, B("b5") - 0.05) + win(t, B("b6") + 0.1, B("b11") - 0.05), { right: true, size: 34 }); // b5 keeps its corner for the number's source
  // b2: what it is
  tag(ctx, "yugo gv, 1985", mono, win(t, B("b2") + 0.3, B("b2") + 2.55));
  // b3: the reputation, quoted
  if (t >= B("b3") && t < B("b4")) {
    const τ = t - B("b3");
    tag(ctx, "the joke people told", mono, win(t, B("b3") + 0.3, B("b4") - 0.05));
    if (τ >= T_HEAD) {
      const c = toOut(headCam(τ), [0, 1.0, 0.8]);
      if (c) for (const [dx, dy, size, rot, at] of HA) {
        const u = seg(τ - T_HEAD, at, at + 0.3), out = 1 - seg(τ, LEN("b3") - 0.3, LEN("b3"));
        const wob = Math.sin((τ - at) * 9) * 0.05;
        text(ctx, "ha", c.x + dx, c.y + dy - 14 * seg(τ - T_HEAD, at, at + 3), { fam, size, weight: 700, align: "center", alpha: Math.min(1, u * 3) * out, rot: rot + wob, scale: pop(u) });
      }
    }
  }
  // b6-b8: b7's three labels; b8's date and the historian
  if (t >= B("b6") && t < B("b9")) {
    if (t >= B("b7") && t < B("b8") + 0.4) {
      const τ = t - B("b7"), pose = heroPose(t), camera = hallCam(t), end = B("b8") + 0.4;
      const at = (part, c) => toOut(camera, carPoint(pose, [pose.parts[part][0] + c[0], pose.parts[part][1] + c[1], pose.parts[part][2] + c[2]]));
      const seats = at("seats", [0, 0.75, -0.25]), plastic = at("plastic", [0.2, 0.55, 1.2]), engine = at("engine", [0, 0.6, 1.1]);
      if (seats) leader(ctx, [["seats:", 500], ["kosovo", 700]], 72, seats.y - 40, seats.x - 90, seats.y, { fam, alpha: win(t, B("b7") + 1.1, end) * seg(τ, 1.1, 1.4) });
      if (plastic) leader(ctx, [["plastic:", 500], ["croatia", 700]], 1008, plastic.y - 400, plastic.x, plastic.y - 100, { fam, align: "right", alpha: win(t, B("b7") + 2.5, end) });
      if (engine) leader(ctx, [["other parts:", 500], ["slovenia, serbia", 700]], 72, engine.y + 135, engine.x - 20, engine.y + 40, { fam, alpha: win(t, B("b7") + 3.9, end) });
      tag(ctx, "jason vuic, via npr, 2010", mono, win(t, B("b7") + 1.1, B("b8") - 0.05), { size: 34 });
    }
    words(ctx, ["yugoslavia", "*breaks apart*"], fam, win(t, B("b8") + 0.6, B("b8") + 4.5), 1240);
    tag(ctx, "1991–92", mono, win(t, B("b8") + 0.5, B("b8") + 4.5), { size: 44 });
    words(ctx, ["the parts", "*stop coming*"], fam, win(t, B("b8") + 4.9, B("b9") - 0.05), 1240);
    tag(ctx, "jason vuic, historian", mono, win(t, B("b8") + 4.7, B("b9") - 0.05));
  }
  // b9: the two dates, in their order
  if (t >= B("b9") && t < B("b10")) {
    words(ctx, ["no steady supply:", "*the maker leaves*"], fam, win(t, B("b9") + T_CAR + 0.1, B("b9") + T_BAR - 0.05), 560);   // in the sky over the close shot: clear of the barrier pole and the car
    tag(ctx, "april 1992", mono, win(t, B("b9") + 0.3, B("b9") + T_BAR - 0.05), { size: 44 });
    words(ctx, ["then the", "*import ban*"], fam, win(t, B("b9") + T_BAR + 0.5, B("b10") - 0.05), 560);
    tag(ctx, "un resolution 757", mono, win(t, B("b9") + T_BAR + 0.5, B("b10") - 0.05), { y: 1398, size: 44 });
    tag(ctx, "30 may 1992", mono, win(t, B("b9") + T_BAR + 0.8, B("b10") - 0.05), { size: 44, weight: 700 });
  }
  // b10: where and when
  tag(ctx, "washington, 2010", mono, win(t, B("b10") + 0.3, B("b11") - 0.05), { size: 44 });
}
