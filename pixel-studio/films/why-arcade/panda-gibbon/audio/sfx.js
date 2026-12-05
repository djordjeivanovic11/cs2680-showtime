// Spot effects of the panda-gibbon film (share-first cut, 2026-11-17): library items (assets/sfx), each on a picture event, by beat cue.
// The overlay's hallmark sounds (the click at the square's pop, the thunk and "Whaaaat?" at the number, the close) come from the overlay.
const w = (at, k = 0, level = -10) => ({ at, file: ["transitions/whip-swish-air-t1", "transitions/whip-swish-air-t2", "transitions/whip-swish-air-t3"][k % 3], level });
const tick = (at, level = -10) => ({ at, file: "machines/chip-flap-tick-t1", level });
const E = [
  // frame one: the lens swings between the two photos
  { at: 0.05, file: "ui/soft-blip", level: -9 }, { at: 1.3, file: "machines/pilot-lamp-tick-t1", level: -10 }, { at: 2.6, file: "machines/pilot-lamp-tick-t1", level: -10 },
  w(3.55, 0, -9), { at: 5.0, file: "ui/enamel-glint-shimmer-t1", level: -10 },
  // b2: scan, the bar climbs, the tag reads panda
  w("b2", 1, -10), { at: "b2+0.5", file: "machines/photocopier-roll-scan-t1", level: -9 }, { at: "b2+3.2", file: "ui/lamp-column-rise-t1", level: -8 }, { at: "b2+3.3", file: "machines/split-flap-whirr-land-t1", level: -8 },
  // b3: dive into the numbers
  { at: "b3", file: "transitions/dive-whoosh", level: -8 }, { at: "b3+1.3", file: "transitions/flap-cascade-wipe-t1", level: -9 }, { at: "b3+2.2", file: "ui/soft-blip", level: -9 },
  // b4: every tile ticks one step
  w("b4", 2, -10), ...[0.4, 0.62, 0.8, 1.0, 1.22, 1.45, 1.7].map((d) => tick("b4+" + d, -9)), { at: "b4+2.3", file: "ui/enamel-glint-shimmer-t1", level: -9 },
  // b5: beads stream, the bar empties, then fills grey, rising
  { at: "b5", file: "transitions/soft-push-swell", level: -9 }, { at: "b5+0.9", file: "machines/meter-lamps-drain-t1", level: -9 },
  ...[1.5, 2.0, 2.5, 3.0, 3.4, 3.8, 4.2].map((d) => ({ at: "b5+" + d, file: "ui/pulse-tick-soft-t1", level: -11 })), { at: "b5+2.7", file: "ui/lamp-column-rise-t1", level: -7 },
  // b6: the tag flips to gibbon
  { at: "b6+0.5", file: "machines/sign-panel-flip", level: -6 },
  // b8: the two photos, then the panda's tilt
  w("b8", 0, -10), { at: "b8+3.1", file: "foley/cloud-shrug-puff-t1", level: -10 },
  // b9: stickers, the sign reader's answer
  w("b9", 1, -9), { at: "b9+1.0", file: "machines/sprung-latch-snap-t1", level: -8 }, { at: "b9+1.35", file: "machines/sprung-latch-snap-t1", level: -8 }, { at: "b9+1.7", file: "machines/sprung-latch-snap-t1", level: -8 }, { at: "b9+2.05", file: "machines/sprung-latch-snap-t1", level: -8 },
  { at: "b9+4.0", file: "machines/split-flap-whirr-land-t1", level: -8 },
  // b10: the tiles sink flat and rise again
  { at: "b10", file: "transitions/flap-cascade-wipe-t2", level: -9 }, { at: "b10+2.3", file: "transitions/flap-cascade-wipe-t1", level: -9 },
  // b11: back to the wall
  { at: "b11", file: "transitions/surface-whoosh-up-t1", level: -10 },
];
export default E;
