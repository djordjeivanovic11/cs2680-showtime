// Shot group 3 (b3): into the photo, a grid of numbers. The shot (camera, poses, what the wall or board shows) is in story.js.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { draw } from "./draw.js";

export default sequence({ id: "s03-grid", span: ["b3"], layers: [layer("grid", draw)] });
