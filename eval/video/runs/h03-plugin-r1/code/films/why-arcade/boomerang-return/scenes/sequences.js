// The film's sequences: one per beat (t = film seconds), bound to beat ids.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { frameOne, shotB2, shotB3, shotB4, shotB5, shotB6, shotB7, shotB8, shotB9, shotB10, shotB11, shotB12, shotB13, shotB14, shotB15, shotB16, shotB17 } from "./shots.js";

const one = (id, beat, fn) => sequence({ id, span: [beat], layers: [layer(id, (g, t) => fn(g, t))] });

export const SEQUENCES = [
  one("s01-chase", "b1", frameOne),
  one("s02-home", "b2", shotB2),
  one("s03-bend", "b3", shotB3),
  one("s04-cross", "b4", shotB4),
  one("s05-wing", "b5", shotB5),
  one("s06-throw", "b6", shotB6),
  one("s07-speed", "b7", shotB7),
  one("s08-lift", "b8", shotB8),
  one("s09-tip", "b9", shotB9),
  one("s10-turn", "b10", shotB10),
  one("s11-circle", "b11", shotB11),
  one("s12-harder", "b12", shotB12),
  one("s13-same", "b13", shotB13),
  one("s14-record", "b14", shotB14),
  one("s15-catch", "b15", shotB15),
  one("s16-pitches", "b16", shotB16),
  one("s17-home", "b17", shotB17),
  // the close: frame one held, which the brand overlay collapses into the square and unrolls back (the loop)
  one("s18-close", "b18", (g) => frameOne(g, 0)),
];
