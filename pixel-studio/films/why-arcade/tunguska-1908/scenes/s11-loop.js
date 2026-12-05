// b12 and the close: back to the 1908 forest; the fireball streaks in and arrives exactly as frame one. The last frame is frame one.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { B } from "./plan.js";
import { drawBlast } from "./s02-1908.js";

export default sequence({ id: "s11-loop", span: ["b12"], layers: [layer("loop", (g, t) => drawBlast(g, Math.min(0, t - B("b13"))))] });
