// Shot group 1 (b1): two photos, two tags. The shot (camera, poses, what the wall or board shows) is in story.js.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { draw } from "./draw.js";

export default sequence({ id: "s01-wall", span: ["b1"], layers: [layer("wall", draw)] });
