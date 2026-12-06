// why don't spiders stick to their webs?  (Why Arcade short, about 57 s, picture only). One command: node toolkits/pixel-space/tools/short.mjs films/why-arcade/spider-web-stick
import { shortFilm } from "../../../toolkits/pixel-space/kit/short.js";
import brand from "../../../channels/why-arcade/short-brand.mjs";
import short from "./short.js";
import { ALL } from "./scenes/sequences.js";
export default shortFilm(short, { brand, sequences: ALL });
