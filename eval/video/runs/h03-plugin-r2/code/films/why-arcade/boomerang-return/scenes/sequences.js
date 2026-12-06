// The film's sequences (t = film seconds). Scenes bind to beat ids.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { frameOne, closeShot, stickShot, circleShot, uprightShot, wingShot, speedShot, liftShot, turnShot, neverStopsShot, sameCircleShot, recordShot, lastThrowShot } from "./shots.js";

const D = { kind: "dissolve", dur: 0.2 };
export const s01 = sequence({ id: "s01-return", span: ["b1"], layers: [layer("return", frameOne)] });
export const s02 = sequence({ id: "s02-stick", span: ["b2"], layers: [layer("stick", stickShot)] });
export const s03 = sequence({ id: "s03-circle", span: ["b3"], layers: [layer("circle", circleShot)] });
export const s04 = sequence({ id: "s04-upright", span: ["b4"], enter: D, layers: [layer("upright", uprightShot)] });
export const s05 = sequence({ id: "s05-wing", span: ["b5"], enter: D, layers: [layer("wing", wingShot)] });
export const s06 = sequence({ id: "s06-speed", span: ["b6"], enter: D, layers: [layer("speed", speedShot)] });
export const s07 = sequence({ id: "s07-lift", span: ["b7"], layers: [layer("lift", liftShot)] });
export const s08 = sequence({ id: "s08-turn", span: ["b8"], layers: [layer("turn", turnShot)] });
export const s09 = sequence({ id: "s09-never-stops", span: ["b9"], enter: D, layers: [layer("never", neverStopsShot)] });
export const s10 = sequence({ id: "s10-same-circle", span: ["b10"], layers: [layer("same", sameCircleShot)] });
export const s11 = sequence({ id: "s11-record", span: ["b11"], enter: D, layers: [layer("record", recordShot)] });
export const s13 = sequence({ id: "s13-last-throw", span: ["b13"], enter: D, layers: [layer("last", lastThrowShot)] });
export const s14 = sequence({ id: "s14-close", span: ["b14"], layers: [layer("close", (g) => closeShot(g))] });
export const ALL = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s13, s14];
