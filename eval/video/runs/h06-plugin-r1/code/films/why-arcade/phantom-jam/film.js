// why do jams come from nowhere? (Why Arcade short, ~57 s). One command: node toolkits/pixel-space/tools/short.mjs films/why-arcade/phantom-jam
import { shortFilm } from "../../../toolkits/pixel-space/kit/short.js";
import brand from "../../../channels/why-arcade/short-brand.mjs";
import short from "./short.js";
import { SEQUENCES } from "./scenes/sequences.js";
export default shortFilm(short, { brand, sequences: SEQUENCES });
