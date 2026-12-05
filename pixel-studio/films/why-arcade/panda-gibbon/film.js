// why did an ai call a panda a gibbon?  (Why Arcade short, film 94). node toolkits/pixel-space/render/render.mjs films/why-arcade/panda-gibbon
import { shortFilm } from "../../../toolkits/pixel-space/kit/short.js";
import brand from "../../../channels/why-arcade/short-brand.mjs";
import short from "./short.js";
import s01 from "./scenes/s01-wall.js";
import s02 from "./scenes/s02-read.js";
import s03 from "./scenes/s03-grid.js";
import s04 from "./scenes/s04-nudge.js";
import s05 from "./scenes/s05-add.js";
import s06 from "./scenes/s06-flip.js";
import s07 from "./scenes/s07-same.js";
import s08 from "./scenes/s08-sign.js";
import s09 from "./scenes/s09-sum.js";
import s10 from "./scenes/s10-home.js";
import art from "./scenes/art.js";
export default shortFilm(short, { brand, art, sequences: [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10] });
