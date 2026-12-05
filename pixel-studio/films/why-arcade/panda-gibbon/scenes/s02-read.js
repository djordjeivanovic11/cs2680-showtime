// Shot group 2 (b2): the machine reads the first photo: panda, 57.7%. The shot (camera, poses, what the wall or board shows) is in story.js.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { draw } from "./draw.js";

export default sequence({ id: "s02-read", span: ["b2"], layers: [layer("read", draw)] });
