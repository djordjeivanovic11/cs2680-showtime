// why did america's cheapest car vanish?  (Why Arcade short). Frames and code only.
import { shortFilm } from "../../../toolkits/pixel-space/kit/short.js";
import brand from "../../../channels/why-arcade/short-brand.mjs";
import short from "./short.js";
import s01 from "./scenes/s01-hook.js";
import s02 from "./scenes/s02-lot.js";
import s03 from "./scenes/s03-dock.js";
import s04 from "./scenes/s04-hall.js";
import s06 from "./scenes/s06-quay92.js";
import s07 from "./scenes/s07-drive.js";
import s08 from "./scenes/s08-home.js";
import art from "./scenes/art.js";
export default shortFilm(short, { brand, art, sequences: [s01, ...s02, ...s03, ...s04, s06, s07, s08] });
