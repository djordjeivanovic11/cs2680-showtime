// why does a boomerang come back?  (Why Arcade short, about 58 s). One command: node toolkits/pixel-space/tools/short.mjs films/why-arcade/boomerang-return
import { shortFilm } from "../../../toolkits/pixel-space/kit/short.js";
import brand from "../../../channels/why-arcade/short-brand.mjs";
import short from "./short.js";
import { ALL } from "./scenes/sequences.js";
export default shortFilm(short, { brand, sequences: ALL });
