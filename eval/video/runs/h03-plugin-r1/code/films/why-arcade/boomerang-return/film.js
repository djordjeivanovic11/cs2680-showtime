// why does a boomerang come back? (Why Arcade short, 59.5 s, picture only)
// node toolkits/pixel-space/render/render.mjs films/why-arcade/boomerang-return --allow-silent
import { shortFilm } from "../../../toolkits/pixel-space/kit/short.js";
import brand from "../../../channels/why-arcade/short-brand.mjs";
import short from "./short.js";
import { SEQUENCES } from "./scenes/sequences.js";
export default shortFilm(short, { brand, sequences: SEQUENCES });
