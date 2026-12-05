// Shot group 5 (b5): the pushes add up. The shot (camera, poses, what the wall or board shows) is in story.js.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { draw } from "./draw.js";

export default sequence({ id: "s05-add", span: ["b5"], layers: [layer("add", draw)] });
