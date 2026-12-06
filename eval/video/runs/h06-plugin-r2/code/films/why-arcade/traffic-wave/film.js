// why do traffic jams appear from nowhere?  (Why Arcade short). Frames and code only; picture only, no voice or music.
import { shortFilm } from "../../../toolkits/pixel-space/kit/short.js";
import brand from "../../../channels/why-arcade/short-brand.mjs";
import short from "./short.js";
import ring from "./scenes/ring.js";
import { opening, later } from "./scenes/highway.js";
import art from "./scenes/art.js";
export default shortFilm(short, { brand, art, sequences: [opening, ring, later] });
