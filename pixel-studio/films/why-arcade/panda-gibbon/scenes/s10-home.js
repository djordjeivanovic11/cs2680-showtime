// Shot group 10 (b10-b12): the room again, the panda and the machine look at each other, then the camera eases back to
// frame one (drawn at τ = t - END, so the film loops into "these two photos look the same to you"). The shot is in story.js.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { draw } from "./draw.js";

export default sequence({ id: "s10-home", span: ["b10", "b12"], layers: [layer("home", draw)] });
