// Why Arcade's brand object for kit/shortbrand.js: colours, fonts, the mark (identity.md).
// Nothing here draws pixels; it hands the generic short overlay the channel's identity.
import { drawMark, markBox, INK, PAPER, VERMILION } from "./brand/mark.mjs";

// Paths without node:path so the module also loads in the browser preview: a filesystem path under Node, a URL in a page.
const at = (rel) => { const u = new URL(rel, import.meta.url); return u.protocol === "file:" ? decodeURIComponent(u.pathname) : u.href; };

export const brand = {
  id: "why-arcade",
  ink: INK, paper: PAPER, accent: VERMILION,
  wordmark: "why arcade",
  fonts: {
    words: { family: "Instrument Sans", path: at("brand/fonts/InstrumentSans.ttf") },   // on-screen words, 500 + weight emphasis
    number: { family: "Geist Mono", path: at("brand/fonts/GeistMono.ttf") },            // the live number and its label
    display: { family: "Jost", path: at("brand/fonts/Jost.ttf") },                       // wordmark and covers
  },
  drawMark, markBox,
  sound: { whaaa: at("brand/sound/whaaa.mp3") },
};
export default brand;
