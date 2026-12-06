// The film's sequences: one per beat, bound to beat ids (scenes read film time t and the plan).
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { S } from "./plan.js";
import { frameOne, flyHit, wideWeb, spokeWalk, kickClose, timeLapse, numberWeb, hubClose, flyApproach } from "./shots.js";
import { microNormal, microBald, microWashed } from "./micro.js";

// the micro shots are drawn at 30 fps (each drawn frame is held for two video frames): a pure function of the quantised time,
// memoised per worker so the held frame is copied, not redrawn
function at30(fn) {
  let key = null, buf = null;
  return (g, t) => {
    const q = Math.floor(t * 30 + 1e-6) / 30;
    if (q === key && buf && buf.length === g.fb.data.length) { g.fb.data.set(buf); return; }
    fn(g, q);
    key = q; buf = g.fb.data.slice();
  };
}
const dither = { kind: "dissolve", dur: "0.25s", align: "center" };
const L = (id, fn) => [layer(id, (g, t) => fn(g, t))];

export const s01 = sequence({ id: "s01-kick", span: ["b1"], layers: L("kick", frameOne) });
export const s02 = sequence({ id: "s02-fly", span: ["b2"], layers: L("fly", flyHit), enter: { kind: "cut" } });
export const s03 = sequence({ id: "s03-wide", span: ["b3"], layers: L("wide", wideWeb), enter: dither });
export const s04 = sequence({ id: "s04-spokes", span: ["b4"], layers: L("spokes", spokeWalk), enter: { kind: "cut" } });
export const s05 = sequence({ id: "s05-kickclose", span: ["b5"], layers: L("kickclose", kickClose), enter: { kind: "cut" } });
export const s06 = sequence({ id: "s06-timelapse", span: ["b6"], layers: L("timelapse", timeLapse), enter: dither });
export const s07 = sequence({ id: "s07-micro", span: ["b7"], layers: L("micro", at30(microNormal)), enter: dither });
export const s10 = sequence({ id: "s10-number", span: ["b10"], layers: L("number", numberWeb), enter: dither });
export const s11 = sequence({ id: "s11-bald", span: ["b11"], layers: L("bald", at30(microBald)), enter: { kind: "cut" } });
export const s12 = sequence({ id: "s12-washed", span: ["b12"], layers: L("washed", at30(microWashed)), enter: dither });
export const s13 = sequence({ id: "s13-hub", span: ["b13"], layers: L("hub", hubClose), enter: dither });
export const s14 = sequence({ id: "s14-fly", span: ["b14"], layers: L("flyagain", flyApproach), enter: { kind: "cut" } });
// the close: frame one, held, which the brand close collapses into the square (the loop)
export const s15 = sequence({ id: "s15-close", span: ["b15"], layers: L("close", (g) => frameOne(g, 0)), enter: { kind: "cut" } });
export const ALL = [s01, s02, s03, s04, s05, s06, s07, s10, s11, s12, s13, s14, s15];
