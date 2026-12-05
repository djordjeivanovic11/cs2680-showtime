// Shot group 6 (b6): the answer flips: gibbon, 99.3%. The shot (camera, poses, what the wall or board shows) is in story.js.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { draw } from "./draw.js";

export default sequence({ id: "s06-flip", span: ["b6"], layers: [layer("flip", draw)] });
