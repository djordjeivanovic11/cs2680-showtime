// One draw function for every sequence: the shot comes from story.js, the places from common.js.
import { room, boardShot, roadShot } from "./common.js";
import { shot } from "./story.js";

export function draw(g, t) {
  const s = shot(t);
  if (s.place === "room") room(g, t, { camera: s.camera, pose: s.pose, mach: s.mach, wallS: s.wallS, plate: s.plate || 0 });
  else if (s.place === "board") boardShot(g, t, { camera: s.camera, rise: s.rise, nudge: s.nudgeAt || s.nudge, chips: s.chips, mach: s.mach, spheres: s.spheres || [], plate: s.plate || 0 });
  else roadShot(g, t, { camera: s.camera, mach: s.mach, stick: s.stick, plate: s.plate || 0 });
}
