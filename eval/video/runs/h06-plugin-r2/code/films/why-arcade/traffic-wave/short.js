// "why do traffic jams appear from nowhere?": the beat sheet and the live meter (Why Arcade; frames and code only).
// Picture only by the owner's brief: no narrator, no music. The words on screen carry the telling; every claim is in research/ledger.md.
// 120 BPM grid (one beat = 0.5 s) so cuts sit on an even clock.
// Spine: a jam looks like it must have a cause up ahead, but on a flat ring with no obstacle at all, 22 cars told to hold 30 km/h
// still jammed, because each driver brakes a little later and harder than the one ahead, until someone stops; the stop then rolls
// backward through the traffic at about 20 km/h, the same speed jams move on real highways. A jam is a wave, not a place.
export const CHOICES = {
  default: "a highway from above, a narrator says 'phantom jam', a cartoon of one braking car, the ring experiment shown as stock footage",
  collision: "a live counter reading 'obstacles ahead: 0' sitting over a road where every car has stopped",
  ours: "the meter itself is the joke and the evidence: zero obstacles from frame one; the ring is drawn as the real test, camera mast in the middle, and the brake lights become a red wave you can watch run backward",
  constraint: "the brake lamps carry the whole explanation: red means braking, and nothing else on screen is red",
  risk: "a silent film: no voice, no music, so the picture alone has to teach",
  cut: "a 'safe gap' fix beat (not in our source) and a merge-lane beat",
  signature: "a ring of 22 cars from above with a red smear of brake lights crawling backward while every car drives forward",
};
export const CHARACTER = {
  take: "the jam you sit in was started by a stranger's tiny brake tap, and it's still rolling toward you",
  delight: "the scientists' one instruction was 'drive at about 30', and they still couldn't do it",
  joke: "the meter insists there are zero obstacles while everybody sits still",
  after: "cars escape the front of the jam, and it doesn't care; it just takes the next car",
  bit: "the yellow car: stuck in frame one, and the last car the wave swallows",
};

export const BEATS = [
  { id: "b1", beats: 6, plate: ["why do traffic jams", "appear *from nowhere*?"],
    scene: "frame one: dusk highway, chase view behind and above a small yellow hatchback; a line of red brake lamps ahead stacks up toward it and it brakes, nose dipping, to a stop; the meter reads 'obstacles ahead 0'" },
  { id: "b2", beats: 6, plate: ["no crash.", "*nothing* up front."],
    scene: "the camera lifts and flies forward over the stopped cars to the jam's front: the lead cars pull away into open, empty road" },
  { id: "b3", beats: 7, plate: ["so scientists built", "an *empty* ring"],
    scene: "a flat ring road on grass in daylight from high up, a mast with a camera in the middle; cars evenly spaced, all moving" },
  { id: "b4", beats: 7, plate: ["*zero* obstacles.", "just cars."],
    scene: "orbiting the ring: each car flashes as it is counted, the meter counts to 22 and lands ('cars on a 230 m ring')" },
  { id: "b5", beats: 6, plate: ["one rule:", "hold *30 km/h*"],
    scene: "low beside the ring: cars pass the lens at an even pace and an even gap" },
  { id: "b6", beats: 6, plate: ["one driver", "*taps the brakes*"],
    scene: "close on one car: its brake lamps light for two seconds; the car behind closes in" },
  { id: "b7", beats: 7, plate: ["the next reacts late,", "brakes *harder*"],
    scene: "a tracking shot along three cars: the lamps light one after another, each one longer and brighter" },
  { id: "b8", beats: 8, plate: ["until someone", "*stops dead*"],
    scene: "the first car stops completely; others pile up behind it" },
  { id: "b9", beats: 8, plate: ["a jam,", "with *no cause* at all"],
    scene: "top-down on the whole ring: a tight red cluster of stopped cars on an otherwise flowing circle, meter back to 'obstacles ahead 0'" },
  { id: "b10", beats: 9, plate: ["and it rolls", "*backward*"],
    scene: "top-down: the red cluster drifts backward round the ring while every car goes forward; a marker trails the cluster; tag 'about 20 km/h'" },
  { id: "b11", beats: 9, plate: ["every car gets out.", "the jam *stays*"],
    scene: "follow the yellow car round the ring: it drives into the back of the jam, stops, waits, then pulls away from the front" },
  { id: "b12", beats: 9, plate: ["same speed on", "*real highways*"],
    scene: "the dusk highway from high above: red bands of brake lamps slide backward down the road as cars stream forward through them" },
  { id: "b13", beats: 8, plate: ["yours began as", "*one brake tap*"],
    scene: "down onto the yellow car in the highway jam again: far up the road, one tiny pair of lamps blinks" },
  { id: "b14", beats: 8, plate: ["a jam is that tap,", "*passed backward*"],
    scene: "the highway from above at dusk, the red wave passing under the camera" },
  { id: "b15", beats: 4, plate: [], scene: "back to frame one exactly (the loop)" },
  { id: "b16", beats: 8, plate: [], scene: "close (overlay)" },
];

export default {
  title: "why do traffic jams appear from nowhere?",
  bpm: 120,
  question: "why do traffic jams appear from nowhere?",
  // one dominant hue: dusk teal-blue; kept: the brake lamps' red and the hero's yellow, the grass's olive on the ring
  grade: { hue: 205, pull: 0.06, keep: [0, 48, 95], keepWidth: 26, ban: [262, 330], banTo: 215, satCap: 0.95, vibrance: 0.15, gamma: 0.97, shadow: 0.3, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    label: "obstacles ahead", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b4+0.4", over: 2.6, from: 0, to: 22, ease: "linear", label: "cars on a 230 m ring" },
      { at: "b9", over: 0.01, from: 0, to: 0, label: "obstacles ahead" },
    ],
    payoffAt: "b4+3.0",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Sugiyama et al., \"Traffic jams without bottlenecks\", New Journal of Physics 10, 033001 (2008). See research/ledger.md.",
  },
};
