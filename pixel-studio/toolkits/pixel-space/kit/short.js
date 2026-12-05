// shortFilm(): the film definition of a Why Arcade-style short (60 s, 360x640 x3 at 60 fps, no narration).
//   // films/<channel>/<slug>/film.js
//   import { shortFilm } from "<root>/toolkits/pixel-space/kit/short.js";
//   import short from "./short.js";            // beat sheet + meter + sound (see runtime/shortplan.js)
//   import brand from "<root>/channels/<id>/short-brand.mjs";
//   export default shortFilm(short, { brand, sequences: [s01, s02, ...] });
// It wires the house grade (post, on the logical picture) and the brand overlay (output resolution).
import { film, definePalette } from "../runtime/index.js";
import { planOf } from "../runtime/shortplan.js";
import { makeGrade } from "./grade.js";
import { makeOverlay } from "./shortbrand.js";

export function shortFilm(short, { brand, sequences, size = [360, 640], scale = 3, fps = 60, art }) {
  const plan = planOf(short);
  const palette = definePalette({ K: brand.ink, W: brand.paper, Y: brand.accent }, `${brand.id}-short`);
  const post = short.grade ? makeGrade({ ink: brand.ink, paper: brand.paper, ...short.grade }) : undefined;
  return film({ title: short.title, size, scale, fps, palette, sequences, post, overlay: makeOverlay(plan, brand, { art }) });   // art: optional film vector layer (kit/shortbrand.js)
}
export const meta = [{ id: "short", note: "film definition for a short with the house grade and the brand overlay" }];
