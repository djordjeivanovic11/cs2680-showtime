// The hand review sheet (skills/world-builder/references/anatomy-and-motion.md section 4).
//   node toolkits/pixel-space/tools/hand-sheet.mjs [--out dir] [--only open,fist]
// Writes hands-full.png (big cells) and hands-phone.png (hand at about 100 px, upscaled 3x like the film), rows = poses
// (open, relaxed, point, fist, pinch, cup, flick start/end, grip on a coin, grip on a card), columns = front, side,
// three-quarter, back. A grip row also prints the minimum fingertip-to-object clearance (negative = penetration).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { args } from "../render/load.mjs";
import { Framebuffer } from "../runtime/framebuffer.js";
import { encodePNG, upscale } from "../render/png.mjs";
import { render3d, orbit } from "../kit/sdf.js";
import { coin, axisAngle } from "../kit/sdf-coin.js";
import { handRig, HAND_POSES, fitGrip, contactOn, coinSdf, boxSdf } from "../kit/sdf-hands.js";
import { mul3 } from "../kit/sdf-assets.js";
import { card, cardSet } from "../kit/sdf-cards.js";
const require = createRequire(import.meta.url);
const { createCanvas } = require("@napi-rs/canvas");

const A = args();
const OUT = path.resolve(A.out || path.join(path.dirname(fileURLToPath(import.meta.url)), "out", "hands"));
fs.mkdirSync(OUT, { recursive: true });
const LIGHT = { dir: [-0.5, 0.7, 0.55], color: [1.25, 1.18, 1.05], ambSky: [0.5, 0.55, 0.66], ambGround: [0.34, 0.32, 0.32], rimDir: [0.7, 0.35, -0.6], rimColor: [0.7, 0.9, 1.1], spec: [1, 0.98, 0.94], shadowK: 7 };
const sky = () => [0.2, 0.22, 0.27];
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const VIEWS = [["front (palm)", 0, 0.12], ["side", Math.PI / 2, 0.1], ["three-quarter", 0.75, 0.35], ["back", Math.PI, 0.12]];

// --- grips (hand upright, palm to +z; the object stands in front of the palm; the hand slides to reach it: fitGrip)
const grip = (sdf, aims, obj) => {
  const base = { ...HAND_POSES.relaxed, pos: [0, 0, 0], R: I3, scale: 1, arm: 0.5, sleeve: false, watch: false };
  const contacts = Object.keys(aims).map((k) => ({ finger: +k, ...contactOn(sdf, aims[k]) }));
  const r = fitGrip(base, { contacts, sdf });
  return { pose: r.pose, report: r.report, obj, sdf };
};
const COIN = { pos: [0.05, 0.5, 0.2], R: mul3(axisAngle(1, 0, 0, Math.PI / 2), I3), radius: 0.15, thick: 0.014 }; // face towards +z
function coinGrip() {
  const by = COIN.pos[1] - 0.13;
  return grip(coinSdf(COIN), { 4: [0.06, by, 0.214], 0: [0.08, by, 0.186], 1: [0.03, by, 0.186] }, coin({ pos: COIN.pos, R: COIN.R, radius: COIN.radius, thick: COIN.thick, glow: 0.3 }));
}
const CARDP = { pos: [0.0, 0.5, 0.18], R: mul3(axisAngle(1, 0, 0, Math.PI / 2), I3), h: [0.175, 0.0035, 0.245] };
function cardGrip() {
  const by = CARDP.pos[1] - 0.22;
  return grip(boxSdf(CARDP), { 4: [0.02, by, 0.18 + 0.0035], 0: [0.1, by, 0.18 - 0.0035], 1: [0.02, by, 0.18 - 0.0035] }, cardSet([card({ c: 12, pos: CARDP.pos, R: CARDP.R })]));
}

const ROWS = [
  ["open", () => ({ pose: HAND_POSES.open })],
  ["relaxed", () => ({ pose: HAND_POSES.relaxed })],
  ["point", () => ({ pose: HAND_POSES.point })],
  ["fist", () => ({ pose: HAND_POSES.fist })],
  ["pinch", () => ({ pose: HAND_POSES.pinch })],
  ["cup", () => ({ pose: HAND_POSES.cup })],
  ["flick start", () => ({ pose: HAND_POSES.flickLoad })],
  ["flick end", () => ({ pose: HAND_POSES.flickFire })],
  ["grip: coin", coinGrip],
  ["grip: card", cardGrip],
];
const only = A.only ? String(A.only).split(",") : null;

function cell(row, view, W, H, dist) {
  const { pose, obj } = row;
  const fb = new Framebuffer(W, H);
  const P = { arm: 0.45, sleeve: false, watch: false, pos: [0, 0, 0], R: I3, scale: 1, ...pose };
  const objects = [handRig(P)];
  if (obj) objects.push(...[].concat(obj));
  const c = [0.0, 0.27, 0.1];
  render3d(fb, { camera: { pos: orbit(c, dist, view[1], view[2]), target: c, fov: 30 }, light: LIGHT, sky, objects, outline: { mul: 0.38, tint: [0.12, 0.1, 0.1] } });
  return fb;
}

function sheet(W, H, dist, scale, name) {
  const rows = ROWS.filter(([n]) => !only || only.some((o) => n.includes(o))).map(([n, f]) => ({ n, ...f() }));
  const lab = 14;
  const cw = W * scale, chh = H * scale;
  const cv = createCanvas(VIEWS.length * cw + 70, rows.length * (chh + 2) + lab);
  const x = cv.getContext("2d");
  x.fillStyle = "#16151f"; x.fillRect(0, 0, cv.width, cv.height);
  x.font = "11px sans-serif"; x.fillStyle = "#e9e6da";
  VIEWS.forEach((v, i) => x.fillText(v[0], 70 + i * cw + 4, 10));
  rows.forEach((row, r) => {
    x.fillStyle = "#e9e6da"; x.fillText(row.n, 4, lab + r * (chh + 2) + 14);
    if (row.report) { x.fillStyle = "#9fd"; x.fillText(`min ${(row.report.min ?? NaN).toFixed(4)}`, 4, lab + r * (chh + 2) + 28); }
    VIEWS.forEach((v, i) => {
      const fb = cell(row, v, W, H, dist);
      const buf = scale > 1 ? upscale(fb.w, fb.h, fb.bytes(), scale) : fb.bytes();
      const img = createCanvas(cw, chh); const id = img.getContext("2d").createImageData(cw, chh);
      id.data.set(buf); img.getContext("2d").putImageData(id, 0, 0);
      x.drawImage(img, 70 + i * cw, lab + r * (chh + 2));
    });
  });
  fs.writeFileSync(path.join(OUT, name), cv.toBuffer("image/png"));
  console.log(name, rows.filter((r) => r.report).map((r) => `${r.n}: min clearance ${r.report.min?.toFixed(4)}`).join("; "));
}
const FS = Number(A.scale || 2);
sheet(150, 190, 2.1, FS, A.name || "hands-full.png");                // the hand about 150 px tall at 2x
if (!A.name) sheet(100, 128, 3.0, 3, "hands-phone.png");               // the hand about 100 px tall, upscaled 3x like the film
