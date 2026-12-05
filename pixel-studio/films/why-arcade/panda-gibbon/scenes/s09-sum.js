// Shot group 9 (b9): it adds up numbers. The shot (camera, poses, what the wall or board shows) is in story.js.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { draw } from "./draw.js";

export default sequence({ id: "s09-sum", span: ["b9"], layers: [layer("sum", draw)] });
