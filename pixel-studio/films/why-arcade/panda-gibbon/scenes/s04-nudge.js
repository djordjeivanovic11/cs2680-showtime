// Shot group 4 (b4): every number one step up or down. The shot (camera, poses, what the wall or board shows) is in story.js.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { draw } from "./draw.js";

export default sequence({ id: "s04-nudge", span: ["b4"], layers: [layer("nudge", draw)] });
