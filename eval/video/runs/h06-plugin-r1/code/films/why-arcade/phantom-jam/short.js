// "why do jams come from nowhere?" (Why Arcade short, ~57 s, picture only: no narrator, a code-composed bed). 120 BPM (one beat = 0.5 s).
// Spine: a traffic jam looks like it needs a cause up ahead (a crash, roadworks), but one appeared on an empty 230 m ring with
// nothing in it, because on a crowded road each driver brakes a bit harder than the one in front, so one light tap grows into a
// stop, and that stop rolls backward through the traffic. Source: Sugiyama et al., New J. Phys. 10, 033001 (2008); research/ledger.md.
// Route: frame one is the jam from inside it (the yellow car braking into red lamps, km/h falling), the camera rises and finds no
// cause, then the reveal: it's a circle with nothing in it. Rewind to the start of the test (same speed, same gaps), the yellow
// car taps its brakes once, the tap grows car by car, and it comes all the way round and stops the yellow car itself (the joke).
// The jam drawn on the road as a red patch that rolls backward; the number (22 cars, counted one by one); the highway (turn 2);
// the because; back into the yellow car's seat, which is frame one (the loop).

export const CHOICES = {
  default: "a highway at rush hour, a sped-up drone shot of stop-and-go, a narrator explaining 'shockwaves', then a tip to leave a bigger gap",
  collision: "every car on the ring drives forward, yet the jam drives backward; and the driver who tapped the brakes gets stuck in their own jam a lap later",
  ours: "the jam from inside one yellow car, then the crane-up that finds nothing ahead at all: an empty circle in a field",
  constraint: "one world only: the ring at dusk, every jam shown by brake lamps and a red patch painted on the asphalt; no chart, no arrows",
  risk: "frame one shows a jam with no cause and no explanation for ten seconds",
  cut: "the highway tip ('leave a gap') and the self-driving-car follow-up; the film ends on the because",
  signature: "the red patch on the road crawling backward while every car on it drives forward",
};

export const CHARACTER = {
  take: "nobody caused this jam except the cars in it, and the yellow car gets caught in the one it started",
  delight: "the paper's own setup: a 360-degree camera on a pole in the middle of a circle in a field",
  joke: "the tapper is jammed by its own tap one lap later",
  after: "the yellow car crawls away from the stop, then brakes again: no lesson learned",
  bit: "the yellow car",
};

export const BEATS = [
  { id: "b1", beats: 7, plate: ["why do jams come", "from *nowhere*?"], reveal: true,
    scene: "frame one: behind the yellow car on a dusk road as it brakes into a wall of red brake lamps; km/h falls" },
  { id: "b2", beats: 7, plate: ["no crash.", "no *roadworks*."], turn: true,
    scene: "the camera rises over the stopped yellow car: the road ahead curves away, empty, nothing blocking it" },
  { id: "b3", beats: 8, plate: ["it's a *circle*.", "nothing in it."], reveal: true,
    scene: "crane up to the whole ring of asphalt in a flat field at dusk, cars in a loop, a stopped red clump on one side" },
  { id: "b4", beats: 7, plate: ["tested for real:", "*japan*, 2008"], src: "Sugiyama et al. 2008",
    scene: "down by the 360-degree camera on its pole at the centre, its tally lamp on; the ring of cars turns behind it" },
  { id: "b5", beats: 8, plate: ["same speed.", "same *gaps*."], src: "a model of that test",
    scene: "rewind (dither): the test's start from above; 22 cars evenly spaced, all moving, no brake lamps" },
  { id: "b6", beats: 8, plate: ["one driver brakes", "a *little*"], turn: true,
    scene: "low beside the yellow car: its brake lamps blink once, briefly; the car behind closes in" },
  { id: "b7", beats: 8, plate: ["the next brakes", "a bit *more*"],
    scene: "looking back down the queue: brake lamps light car after car, each brighter and longer" },
  { id: "b8", beats: 8, plate: ["then it comes", "back for *you*"], reveal: true,
    scene: "the wave runs all the way round the ring and the yellow car itself brakes to a full stop" },
  { id: "b9", beats: 10, plate: ["the jam rolls", "*backward*"], turn: true,
    scene: "above the ring: a red patch on the asphalt marks the stopped cars; every car drives forward, the patch crawls backward" },
  { id: "b10", beats: 10, plate: ["*22* cars,", "a 230 m ring,", "nothing else"], src: "Sugiyama et al. 2008", reveal: true,
    scene: "the number: each car blinks as it is counted to 22; the square hops" },
  { id: "b11", beats: 10, plate: ["highways make the", "*same* wave"], turn: true,
    scene: "a dusk highway, three lanes of tail lamps; red patches on the road crawl backward toward the camera" },
  { id: "b12", beats: 10, plate: ["packed tight, every", "brake *grows*"], answer: true, reveal: true,
    scene: "side-on along the ring: close gaps, a brake lamp passes back car to car, each one longer" },
  { id: "b13", beats: 10, plate: ["a jam is a", "*wave* of brakes"],
    scene: "back behind the yellow car as it pulls away from a stop and speeds up toward the next red clump" },
  { id: "b14", beats: 4, plate: [], scene: "close (overlay): frame one again, collapsed into the square" },
];

// ---------- the film's clock: which sim time each beat shows (the scenes and the live km/h both read it) ----------
import { kmh } from "./scenes/sim.js";
export const START = {}; { let t = 0; for (const b of BEATS) { START[b.id] = t; t += b.beats * 0.5; } START.end = t; }
/** Ring-sim seconds for film time t, per beat: [beat, sim time at its start, sim seconds per film second]. */
const CLOCK = [["b1", 36, 1], ["b2", 39.5, 1], ["b3", 43, 1], ["b4", 47, 1], ["b5", 0, 0.7], ["b6", 2.6, 0.6], ["b7", 5, 1.75],
  ["b8", 12, 2], ["b9", 20, 2.6], ["b10", 33, 1], ["b11", 100, 1.4], ["b12", 52, 1], ["b13", 31, 1], ["b14", 36, 0]];
export function simTime(t) {
  let k = 0; for (let i = 0; i < CLOCK.length; i++) if (t >= START[CLOCK[i][0]] - 1e-9) k = i;
  const [id, s0, rate] = CLOCK[k];
  return s0 + (t - START[id]) * rate;
}
/** When each car blinks as it is counted (b10), and so when the meter steps. */
export const COUNT_AT = (k) => START.b10 + 0.35 + k * 0.1;
const METER = (() => {
  const segs = [];
  const live = (a, b) => { for (let t = a; t < b - 1e-6; t += 0.25) segs.push({ at: +t.toFixed(3), over: 0.25, to: Math.round(kmh(simTime(Math.min(b, t + 0.25)) ) * 10) / 10, ease: "linear" }); };
  live(0, START.b10);
  segs.push({ at: START.b10, over: 0.01, from: 0, to: 0, label: "cars on the ring", unit: "" });
  for (let k = 0; k < 22; k++) segs.push({ at: +COUNT_AT(k).toFixed(3), over: 0.01, to: k + 1 });
  segs.push({ at: START.b13, over: 0.01, from: kmh(simTime(START.b13)), to: kmh(simTime(START.b13)), label: "yellow car", unit: " km/h" });
  live(START.b13, START.b14);
  segs.push({ at: START.b14, over: 0.01, to: kmh(36) });
  return segs;
})();

export default {
  title: "why do jams come from nowhere?",
  bpm: 120,
  question: "why do jams come from nowhere?",
  close: { closeDur: 2.0, scale: 0.55 },
  // one dominant hue: dusk violet; kept: brake red, the cones' orange, the yellow car, headlamp cream
  grade: { hue: 262, pull: 0.06, keep: [2, 25, 45], keepWidth: 30, satCap: 0.95, vibrance: 0.25, gamma: 0.98, shadow: 0.3, shadowEnd: 0.22, lift: 0.05 },
  beats: BEATS,
  meter: {
    label: "yellow car", unit: " km/h", start: Math.round(kmh(36)), decimals: 0,
    // the yellow car's live km/h, sampled from the sim every 0.25 s; on b10 the count of the cars, 1 to 22
    segments: METER,
    payoffAt: +(COUNT_AT(21) + 0.05).toFixed(3),
  },
  cover: { at: 0.2 },
  publish: {
    source: "Sugiyama, Fukui, Kikuchi, Hasebe, Nakayama, Nishinari, Tadaki & Yukawa, 'Traffic jams without bottlenecks: experimental evidence for the physical mechanism of the formation of a jam', New Journal of Physics 10, 033001 (2008).",
    instagram: { caption: "why do traffic jams come from nowhere?\nin 2008, physicists in japan put 22 cars on a 230 m ring with nothing in the way and asked the drivers to hold about 30 km/h. a jam formed anyway, then rolled backward round the ring.\nsource: sugiyama et al., new journal of physics 10, 033001 (2008)", hashtags: ["traffic", "trafficjam", "physics"] },
    tiktok: { caption: "why do traffic jams come from nowhere? 22 cars, a 230 m ring, no obstacle, and a jam still formed. source: sugiyama et al., new journal of physics (2008)", hashtags: ["traffic", "trafficjam", "physics"] },
    youtube: { title: "why do jams come from nowhere?", description: "in 2008 physicists in japan put 22 cars on a 230 m circle and asked the drivers to hold about 30 km/h. with nothing in the way, a jam formed anyway and rolled backward round the ring. source: sugiyama et al., new journal of physics 10, 033001 (2008).", hashtags: ["traffic", "physics"] },
  },
  sound: {
    music: {
      style: "glass", drums: "light", key: "E", mode: "minor", progression: ["i", "VI", "III", "VII"], seed: 2008, level: -4,
      sections: [{ from: "b1", energy: 3 }, { from: "b5", energy: 2 }, { from: "b8", energy: 4 }, { from: "b11", energy: 3 }, { from: "b13", energy: 3 }],
      hits: [{ at: "b3", kind: "impact" }, { at: "b8+1.0", kind: "bass" }, { at: "b11", kind: "impact" }],
      drops: [{ at: "b10-1.0", beats: 2, tail: "cut" }],
    },
    sfx: [],
  },
};
