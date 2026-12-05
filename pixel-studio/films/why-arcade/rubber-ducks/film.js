// why did 28,800 ducks cross the ocean?  (Why Arcade short, about 73 s). One command: node toolkits/pixel-space/tools/short.mjs films/why-arcade/rubber-ducks --jobs 3
import { shortFilm } from "../../../toolkits/pixel-space/kit/short.js";
import brand from "../../../channels/why-arcade/short-brand.mjs";
import short from "./short.js";
import { s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12 } from "./scenes/sequences.js";
export default shortFilm(short, { brand, sequences: [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12] });
