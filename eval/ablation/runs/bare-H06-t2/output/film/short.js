// why do traffic jams appear out of nowhere?  (Why Arcade short, about 60 s). Beats on a 100 BPM grid.
// Every line and plate is carried by research/ledger.md. The voice step (short.mjs step 0, free: it only measures)
// writes ./audio/voice-durations.js before this file is imported.
import VOICE_D from "./audio/voice-durations.js";

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why do jams", "come from *nowhere*?"], say: "Twenty-two cars on an empty ring, and they still ended up in a jam.", sayAt: 0.35,
    scene: "frame one (a drawn reconstruction, label: drawn · after sugiyama et al. 2008): dusk, low angle at road level on a ring road, a knot of red brake lights packed bumper to bumper, the rest of the loop empty and glowing blue; the hero driver of the red car fills the windshield close-up, slumped low in her seat, eyes rolling up at the stuck car ahead (hands kept out of frame); cut up and out to the whole ring from above: 22 cars, one tight red knot, open road everywhere else" },
  { id: "b2", beats: 7, turn: true, plate: ["a real", "*experiment*"], src: "sugiyama et al. 2008", say: "No crash, no roadwork. Researchers built this jam on purpose.", sayAt: 0.35,
    scene: "the camera sweeps round the ring at bumper height looking for a cause and finds none: clean tarmac, no cones, no wreck, the painted lane line running on unbroken; cut to the knot from the front, the first car in it already pulling away" },
  { id: "b3", beats: 7, turn: true, plate: ["*230 m*", "around"], say: "Every driver had one job: hold thirty kilometres an hour.", sayAt: 0.35,
    scene: "earlier (label: earlier): the ring from a high angle, 22 cars evenly spaced, all rolling together, headlights tracing a smooth circle; the 230 m label rides round the rim; cut to the red car's driver relaxed, eyebrows level" },
  { id: "b4", beats: 9, turn: true, plate: [], say: "Then one of them eases off a little, and the car behind reacts a moment late.", sayAt: 0.35,
    scene: "a few cars ahead of the red car, one brake light blinks soft; cut close behind it: the next driver's eyes widen half a beat after the light, and the gap ahead of their car shrinks before they brake" },
  { id: "b5", beats: 8, turn: true, plate: [], say: "So it brakes a bit harder. The next one, harder still, until somebody stops.", sayAt: 0.35,
    scene: "the glow passes back down the line car to car, each brake light brighter and longer than the one before, the spacing bunching up; the red car's driver leans back as her car stops nose to tail, the meter hitting 0 (label: stopped)" },
  { id: "b6", beats: 8, reveal: true, plate: [], say: "Now watch the jam, not the cars. They creep forward, it slides backward.", sayAt: 0.35,
    scene: "straight down on the ring: cars leave the front of the red knot and new ones join at its back, so the knot itself crawls the wrong way round the loop; two arrows drawn on the tarmac (labels: cars, going forward; jam, going backward); cut to the red car rolling out of the front of the knot" },
  { id: "b7", beats: 8, answer: true, plate: ["one small brake,", "*amplified*"], say: "That's the whole cause: one tiny slowdown, made bigger by every driver behind it.", sayAt: 0.35,
    scene: "one long shot down the line from the first car that braked: its single soft brake light at the front, the red glow growing car by car behind it into a wall of brake lights; cut to the red car's driver nodding slowly, eyes half shut, as if to say \"of course\"" },
  { id: "b8", beats: 9, turn: true, plate: [], say: "Then a later team put one self-driving car in a ring like this, holding one steady speed.", sayAt: 0.35,
    scene: "a white car with a roof sensor slides into the ring (label: 1 self-driving car); stop-and-go starts again ahead of it, but it rolls on at an even pace, the gap in front of it opening and closing; low angle from beside its wheel as the lights ahead blink red and it keeps rolling" },
  { id: "b9", beats: 11, reveal: true, plate: ["*-98.6%*", "hard braking"], src: "stern et al. 2018 · ring test", say: "Hard braking across the whole ring fell by ninety-eight point six percent.", sayAt: 2.0,
    scene: "the number lands and the voice rests for the hop: from above, the red knot behind the white car thins and melts away until all the cars roll round evenly with no brake lights, the biggest moment of the film; cut low behind the red car cruising, its driver grinning (label: one test, one ring)" },
  { id: "b10", beats: 5, follow: true, plate: [], say: "I'm Annika. Follow me, at a safe distance.", sayAt: 0.35,
    scene: "the red car falls back a polite car length from the white one, the gap between them glowing blue; the driver gives a small satisfied nod (hands kept out of frame)" },
  { id: "b11", beats: 8, turn: true, plate: [], say: "And they say this little jam works just like the big ones on highways.", sayAt: 0.35,
    scene: "the ring stretches out into a dusk highway seen from a bridge, three lanes, cars to the horizon; a knot of brake lights drifts backward along it toward the camera while every car keeps moving forward" },
  { id: "b12", beats: 8, reveal: true, plate: [], say: "So when traffic stops for no reason, the reason's already gone, up ahead.", sayAt: 0.35,
    scene: "far up the road, the car that first braked, its lights clear, disappearing over the crest; whip back along the line to the jam and on round onto the ring, landing low on the red knot with the hero driver's face in the windshield" },
  { id: "b13", beats: 5, plate: ["why do jams", "come from *nowhere*?"],
    scene: "the opening shot again: the red car eases into its place in the knot and the driver's eyes roll up, so the last frame is frame one" },
];

export default {
  title: "why do traffic jams appear out of nowhere?",
  bpm: 100,
  voice: { durations: VOICE_D.durations, lead: 0.35, gap: 0.12, wps: 3.4 },
  question: "why do jams come from nowhere?",
  // dusk blue with brake-light red, tail-light orange and headlight amber kept
  grade: { hue: 222, pull: 0.06, keep: [2, 18, 42], keepWidth: 30, satCap: 1, vibrance: 0.24, gamma: 0.95, shadow: 0.34, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "red car", unit: " km/h", start: 0, decimals: 0,
    segments: [
      // earlier: everyone holds 30 km/h (ledger: IOP release on Sugiyama et al. 2008)
      { at: "b3+0.2", over: 0.6, to: 30, ease: "out", label: "red car" },
      // the late reaction ahead reaches the red car: 24 km/h is drawn, not measured (ledger notes)
      { at: "b4+3.2", over: 1.0, to: 24, ease: "inOut", label: "red car" },
      // harder and harder until a full stop (ledger: "brief standstills")
      { at: "b5+0.6", over: 2.4, to: 0, ease: "in", label: "red car" },
      { at: "b5+3.1", over: 0.01, to: 0, label: "stopped" },
      // creeping out of the front of the jam: 12 km/h is drawn (ledger notes)
      { at: "b6+2.6", over: 2.0, to: 12, ease: "out", label: "red car" },
      { at: "b7+0.6", over: 2.0, to: 30, ease: "out", label: "red car" },
      // the later ring test: hard (excessive) braking events per vehicle per km (ledger: Stern et al. 2018, Table 3, experiment A)
      { at: "b8+2.0", over: 0.4, to: 8.58, decimals: 2, unit: "/car/km", label: "hard brakes" },
      { at: "b9", over: 0.6, to: 0.12, decimals: 2, unit: "/car/km", ease: "out", label: "hard brakes" },
      // 8.58 -> 0.12 is the paper's -98.6%; the hold names it
      { at: "b9+0.6", over: 0.01, to: 0.12, decimals: 2, unit: "/car/km", label: "-98.6%" },
      // back on the ring for the loop: the red car stuck in the knot, as in frame one
      { at: "b12+3.4", over: 0.5, to: 0, decimals: 0, unit: " km/h", ease: "inOut", label: "red car" },
    ],
    payoffAt: "b9",
  },
  cover: { at: 1.0 },
};
