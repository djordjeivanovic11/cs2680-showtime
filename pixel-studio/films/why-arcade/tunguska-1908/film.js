// "what blew up over siberia in 1908?": Why Arcade film 98. Beat sheet, meter and sound plan: short.js; world and hero: scenes/.
import { shortFilm } from "../../../toolkits/pixel-space/kit/short.js";
import brand from "../../../channels/why-arcade/short-brand.mjs";
import short from "./short.js";
import s01 from "./scenes/s02-1908.js";
import s02 from "./scenes/s01-fallen.js";
import s03 from "./scenes/s03-camp.js";
import s04 from "./scenes/s04-nohole.js";
import s05 from "./scenes/s05-centre.js";
import s06 from "./scenes/s06-number.js";
import s07 from "./scenes/s07-aerial.js";
import s08 from "./scenes/s08-up.js";
import s09 from "./scenes/s09-blast.js";
import s10 from "./scenes/s10-home.js";
import s11 from "./scenes/s11-loop.js";
import art from "./scenes/art.js";
export default shortFilm(short, { brand, art, sequences: [s01, s02, s03, s04, s05, s07, s06, s08, s09, s10, s11] });
