// Shot group 8 (b8): stickers on a stop sign. The shot (camera, poses, what the wall or board shows) is in story.js.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { draw } from "./draw.js";

export default sequence({ id: "s08-sign", span: ["b8"], layers: [layer("sign", draw)] });
