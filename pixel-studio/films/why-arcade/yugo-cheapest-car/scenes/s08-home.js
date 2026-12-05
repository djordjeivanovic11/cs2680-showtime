// Shot groups 11-12 (b11 to the end): home. The dealer's lot of frame one, in frame one's own view: the car rolls up to the kerb and
// lifts into frame one's hop, arriving in its pose exactly as the close begins (the loop); the close holds that frame.
import { sequence, layer } from "../../../../toolkits/pixel-space/runtime/index.js";
import { drawOpening } from "./s01-hook.js";
import { B } from "./plan.js";

export function drawHome(g, t) { drawOpening(g, Math.min(0, t - B("b12"))); }
export default sequence({ id: "s08-home", span: ["b11"], layers: [layer("home", drawHome)] });
