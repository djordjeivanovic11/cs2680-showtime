// Shot group 7 (b7): nothing changed for you. The shot (camera, poses, what the wall or board shows) is in story.js.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { draw } from "./draw.js";

export default sequence({ id: "s07-same", span: ["b7"], layers: [layer("same", draw)] });
