// why can owls turn their heads 270°?  (Why Arcade short, 60 s). One command: node toolkits/pixel-space/tools/short.mjs films/why-arcade/owl-head-270
import { shortFilm } from "../../../toolkits/pixel-space/kit/short.js";
import brand from "../../../channels/why-arcade/short-brand.mjs";
import short from "./short.js";
import s01 from "./scenes/s01-perch.js";
import s02 from "./scenes/s02-eyes.js";
import s03 from "./scenes/s03-bones.js";
import s04 from "./scenes/s04-dials.js";
import s05 from "./scenes/s05-artery.js";
import s06 from "./scenes/s06-room.js";
export default shortFilm(short, { brand, sequences: [s01, s02, s03, s04, s05, s06] });
