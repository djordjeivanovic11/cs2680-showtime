// Spot effects of the rubber-ducks share-first cut: library items (assets/sfx) on picture events, by beat cue. The overlay's hallmark
// sounds (the click at the square's pop, the thunk and "Whaaaat?" at the number, the close) come from the overlay.
const whip = (at, k = 0, level = -9) => ({ at, file: ["transitions/whip-swish-air-t1", "transitions/whip-swish-air-t2", "transitions/whip-swish-air-t3", "transitions/whip-pan"][k % 4], level });
const squeak = (at, k = 0, level = -8) => ({ at, file: "foley/rubber-toy-squeak-t" + (1 + (k % 2)), level });
const tink = (at, k = 0, level = -14) => ({ at, file: "ui/tick-lamp-tink-t" + (1 + (k % 3)), level });
const pinTap = (at, level = -9) => ({ at, file: "foley/pin-tap", level });
const sea = (at, level = -15) => ({ at, file: "ambience/open-sea", level });
const swash = (at, k = 0, level = -13) => ({ at, file: "nature/wave-flats-swash-t" + (1 + (k % 3)), level });
const thunder = (at, k = 0, level = -6) => ({ at, file: "weather/toy-thunder-clap-t" + (1 + (k % 3)), level });

const monthTicks = [];
for (let m = 1; m <= 9; m++) monthTicks.push(tink(`b4+${(m * 0.42).toFixed(2)}`, m));
for (let k = 0; k < 8; k++) monthTicks.push(tink(`b9+${(0.7 + k * 0.5).toFixed(2)}`, k, -16));

export default [
  // b1: frame one on the open sea
  squeak(0.0, 0, -7), sea(0.0), squeak(0.9, 1, -11), squeak(2.1, 0, -12),
  // b2: the storm, the container falls
  whip("b2", 0), thunder("b2+0.2", 0, -6), { at: "b2+0.8", file: "foley/metal-clamp-snap", level: -6 }, { at: "b2+1.2", file: "foley/ceiling-hatch-creak-t1", level: -8 },
  { at: "b2+2.4", file: "impacts/container-sea-splash-t1", level: -3 }, squeak("b2+3.0", 1, -10),
  // b3: the four toys pop up
  { at: "b3", file: "transitions/surface-whoosh-up-t1", level: -10 }, swash("b3+0.2", 0, -15),
  { at: "b3+1.65", file: "ui/bubble-pop", level: -9 }, squeak("b3+1.7", 1, -8),
  { at: "b3+2.35", file: "ui/bubble-pop", level: -9 }, squeak("b3+2.4", 0, -9),
  { at: "b3+2.95", file: "ui/bubble-pop", level: -9 }, squeak("b3+3.0", 1, -8),
  // b4: the drift, the months tick
  whip("b4", 1, -11), swash("b4+0.3", 1, -15), sea("b4", -17), ...monthTicks.slice(0, 9),
  // b5: the beach
  whip("b5", 2, -11), swash("b5+0.2", 2, -13), { at: "b5+1.8", file: "foley/rubber-toy-squeak-t1", level: -8 },
  // b6: the chart: paper slide, X stamp, pins
  { at: "b6", file: "foley/paper-slide", level: -9 }, { at: "b6+0.4", file: "foley/rubber-stamp", level: -8 }, pinTap("b6+2.7"), pinTap("b6+2.95"), pinTap("b6+3.2"),
  // b7: the model's paths reach the pins
  { at: "b7+0.2", file: "foley/pencil-scribble-t1", level: -12 }, pinTap("b7+2.6", -10), pinTap("b7+2.8", -10), pinTap("b7+3.0", -10),
  // b8: the number, then the dots rattle in
  { at: "b8+0.2", file: "foley/wooden-toy-rattle", level: -9 },
  // b9: round the loop
  { at: "b9", file: "foley/tin-toy-roll-t1", level: -11 }, ...monthTicks.slice(9),
  // b11: the beach again; b12: the crack and the flecks
  swash("b11", 0, -14), squeak("b11+1.8", 0, -9),
  { at: "b12+1.9", file: "foley/ice-freeze-crackle-t1", level: -9 }, { at: "b12+2.3", file: "foley/ice-freeze-crackle-t2", level: -9 }, { at: "b12+2.6", file: "foley/cloud-shrug-puff-t1", level: -9 },
];
