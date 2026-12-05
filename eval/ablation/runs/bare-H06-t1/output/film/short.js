// why do traffic jams appear out of nowhere?  (Why Arcade short, about 60 s). Beats on a 120 BPM grid.
// Every claim: research/ledger.md (C1-C17). One number: the jam rolls backwards at about 20 km/h (S3, Tadaki et al. 2013).
// audio/voice-durations.js is written by the voice step (free, measures each line) before this file is imported.
// Planned by hand with planShort's rules (lines estimated at 3.5 words/s; re-check once the voice step has measured them):
// 14 beats, 127 music beats = 63.5 s; 155 spoken words. Twist b2 at 4.5 s; answer b7 at 27.0 s (43%);
// number b9 at 38.0 s (60%); follow b10 at 44.0 s; second twist b11 at 47.0 s; loop b14 at 61.5 s.
import VOICE_D from "./audio/voice-durations.js";

export const BEATS = [
  { id: "b1", beats: 9, plate: ["traffic jams", "out of *nowhere*?"], say: "You crawl, you stop, then it just clears. No crash. Nothing.", sayAt: 0.3,
    scene: "frame one (a drawn highway, not a real place): low angle at dusk, deep violet sky, a sea of glowing red brake lights; close on our driver behind the windscreen of a small orange hatchback, chin on fist, fed up; the cars ahead start to roll, the red lights go dark one by one, and the camera pulls up as the road opens to an empty lane with nothing on it (no wreck, no cones)" },
  { id: "b2", beats: 8, plate: [], say: "That jam was never parked there. It was rolling backwards, into you.", sayAt: 0.3, turn: true,
    scene: "straight down from high above the dusk highway: every car streams up the frame, and a band of red brake light slides down the frame against them, toward a lit orange hatchback; the driver's face, close, as the red band reaches her car (label: the jam, arrow pointing backwards)" },
  { id: "b3", beats: 13, plate: ["*22* cars", "230 m loop", "no bottleneck"], say: "In Japan, scientists sent cars round a little loop, every driver told to hold thirty.", sayAt: 0.35, turn: true,
    scene: "whip to a flat lit test ground at golden dusk: a one-lane ring, no junctions, no lights; 22 cars roll on, evenly spaced, the orange hatchback among them; low camera at the kerb as they pass, then crane up to see the whole ring turning like a clock (label: 30 km/h, everyone)" },
  { id: "b4", beats: 8, plate: [], say: "At first, perfect. Then someone eases off, just a touch.", sayAt: 0.3, turn: true,
    scene: "the ring from above, every gap equal, the cars circling smoothly; cut close on one car across the ring: its brake lights blink on, soft, for a moment (label: a touch of brake)" },
  { id: "b5", beats: 8, plate: [], say: "The driver behind brakes a bit harder. The next, harder again.", sayAt: 0.3, turn: true,
    scene: "the camera runs backwards along the line of cars at bumper height: each car's brake lights come on a little brighter and a little longer than the one in front, the gaps squeezing shut; ahead of the camera the orange hatchback, its driver's eyes widening in the mirror" },
  { id: "b6", beats: 8, plate: [], say: "A few cars back, someone's stopped dead. Nobody hit anything.", sayAt: 0.3, reveal: true,
    scene: "the hatchback stops nose to tail with the car ahead, a hand-width apart, red light filling the frame; cut to the driver throwing her head back against the seat; overhead, a tight knot of stopped cars on one side of the ring, open road everywhere else (label: standstill)" },
  { id: "b7", beats: 11, plate: ["too close", "+ one small *slowdown*"], say: "That's the whole jam. Pack cars close enough, and a tiny slowdown grows each time it's passed back.", sayAt: 0.35, answer: true,
    scene: "the ring from above with the knot glowing red; rewind the last ten seconds as a ribbon: the one soft brake light, then each car behind it lighting brighter, the red swelling car by car until it is a solid block (labels: too close · one small slowdown · grows)" },
  { id: "b8", beats: 11, plate: [], say: "And the jam itself? Cars leave the front, new ones join the back, so it slides backwards.", sayAt: 0.35, reveal: true,
    scene: "the ring from straight above, time running fast: cars pull away from the front of the red knot one by one and new cars brake into its back, so the knot itself creeps round the ring the opposite way to the cars (two arrows: cars one way, the jam the other); the orange hatchback leaves the front and its meter climbs" },
  { id: "b9", beats: 12, plate: ["*20* km/h", "backwards"], src: "tadaki et al. 2013", say: "About the speed real highway jams roll backwards.", sayAt: 2.6,
    scene: "the number lands and the voice rests: low angle on the ring as the red knot sweeps past the camera the wrong way, brake lights strobing, the biggest bloom of the film; then whip back to the dusk highway from above, the same red band sliding down the frame against the traffic, matched in speed to the ring, as the voice gives the highway comparison" },
  { id: "b10", beats: 6, plate: [], say: "I'm Annika. One everyday why, every day.", sayAt: 0.3, follow: true,
    scene: "the hatchback cruising out of the clear front of the highway jam into open road at dusk, its driver relaxed, one hand loose on the wheel, red lights receding in the mirror" },
  { id: "b11", beats: 10, plate: [], say: "Then US researchers put a computer on the pedals of one car in twenty-one.", sayAt: 0.35, turn: true,
    scene: "a second ring under a hard blue dusk, 21 cars, stop-and-go waves already rolling through them (brake lights pulsing in a band); one car glows with a soft cyan rim, its pedals shown in a cutaway pressing steadily (no robot, no face on the car); the human drivers' faces tense behind their wheels" },
  { id: "b12", beats: 9, plate: ["one *steady* car"], say: "It just held the average speed, and the waves nearly vanished.", sayAt: 0.3, reveal: true,
    scene: "the cyan car keeps one steady speed while the gap in front of it stretches and shrinks; behind it the red band fades car by car until the whole ring flows evenly, every brake light dark; from above the ring turns smoothly (label: holds the average speed)" },
  { id: "b13", beats: 10, plate: [], say: "Next time one melts away, you just drove out its front.", sayAt: 0.35,
    scene: "back on the dusk highway, behind the orange hatchback as it accelerates out of the front of the jam; the camera swings round to look back over the roof at the red band rolling away behind, toward other drivers, and keeps turning toward the road ahead" },
  { id: "b14", beats: 4, plate: ["traffic jams", "out of *nowhere*?"],
    scene: "the swing continues and settles on the opening shot: the driver stopped in the sea of red lights, chin on fist, so the last frame is frame one" },
];

export default {
  title: "why traffic jams appear from nowhere",
  bpm: 120,
  voice: { durations: VOICE_D.durations, lead: 0.3, gap: 0.12, wps: 3.5, speed: 1.12 },
  question: "why do traffic jams appear out of nowhere?",
  // deep violet dusk; keep the brake-light reds and the headlight ambers
  grade: { hue: 262, pull: 0.06, keep: [0, 18, 38], keepWidth: 30, satCap: 1, vibrance: 0.24, gamma: 0.95, shadow: 0.32, shadowEnd: 0.24, lift: 0.07 },
  beats: BEATS,
  meter: {
    // your car's speed in km/h; the opening highway is drawn and mirrors the ring's 30 km/h (ledger, notes); then the jam itself
    label: "your car", unit: " km/h", start: 0, decimals: 0,
    segments: [
      // b1: the jam clears for no visible reason
      { at: "b1+2.4", over: 1.6, from: 0, to: 30, ease: "out", label: "your car" },
      // b3: the ring, everyone told to hold 30 (ledger C5)
      { at: "b3+0.4", over: 0.6, to: 0, ease: "inOut", label: "your car" },
      { at: "b3+1.6", over: 1.8, to: 30, ease: "out", label: "everyone at" },
      // b4: one driver eases off (not your car: the label names whose speed it is)
      { at: "b4+2.2", over: 0.5, to: 27, ease: "out", label: "car ahead" },
      // b5: the wave reaches you car by car, each braking harder (C8); the steps are drawn, not measured
      { at: "b5+0.4", over: 0.01, to: 30, label: "your car" },
      { at: "b5+1.2", over: 0.6, to: 24, ease: "out", label: "your car" },
      { at: "b5+2.4", over: 0.6, to: 15, ease: "out", label: "your car" },
      // b6: standstill (C9)
      { at: "b6+0.3", over: 0.8, to: 0, ease: "out", label: "stopped" },
      // b8: you leave the front of the jam
      { at: "b8+3.2", over: 1.6, to: 30, ease: "out", label: "your car" },
      // b9: the meter turns to the jam itself: about 20 km/h, backwards (S3; C12)
      { at: "b9", over: 0.6, to: 20, ease: "out", label: "the jam" },
      { at: "b9+0.7", over: 0.01, to: 20, label: "backwards" },
      // b10: open road again
      { at: "b10+0.4", over: 1.0, to: 30, ease: "out", label: "your car" },
      // b11-b12: the computer-driven car's one steady speed (C16); no number from S4 is shown
      { at: "b11+0.6", over: 0.01, to: 30, label: "steady car" },
      // b14: back into the opening jam, so the meter loops at 0
      { at: "b13+3.6", over: 1.4, to: 30, ease: "out", label: "your car" },
      { at: "b14", over: 1.4, to: 0, ease: "inOut", label: "your car" },
    ],
    payoffAt: "b9",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Sugiyama et al., New Journal of Physics 2008 (jam without a bottleneck, 22 cars on a 230 m ring); Tadaki et al., New Journal of Physics 2013 (jam moves backwards at about 20 km/h, as on real expressways); Stern et al., Transportation Research Part C 2018 (one speed-controlled car damps the waves). See research/ledger.md.",
    instagram: {
      caption: "why do traffic jams appear out of nowhere? pack cars close enough and one small slowdown grows as it's passed back, until someone stops. then the jam itself rolls backwards at about 20 km/h. sources: sugiyama et al. 2008; tadaki et al. 2013; stern et al. 2018",
      hashtags: ["trafficjam", "physics", "science", "driving"],
    },
    tiktok: {
      caption: "why do traffic jams appear out of nowhere? the jam rolls backwards at about 20 km/h. source: tadaki et al., new journal of physics 2013",
      hashtags: ["trafficjam", "physics", "science", "learnontiktok"],
    },
    youtube: {
      title: "why traffic jams appear from nowhere",
      description: "why do traffic jams appear out of nowhere? in a 2008 experiment in Japan, 22 cars on a 230 m ring with no bottleneck, all told to hold 30 km/h, still made a jam: a tiny slowdown grew as it was passed back until cars stopped. the jam then moved backwards at about 20 km/h, about the speed of jams on real expressways. in a later US experiment, one car whose speed was held steady by a computer nearly erased the waves.\nsources: Sugiyama et al., New Journal of Physics 10, 033001 (2008); Tadaki et al., New Journal of Physics 15, 103034 (2013); Stern et al., Transportation Research Part C 89, 205-221 (2018).",
      hashtags: ["trafficjam", "physics", "science"],
    },
  },
  sound: {
    music: {
      style: "pluck", key: "A", mode: "minor", seed: 61, level: -1, drums: "full",
      progression: ["i", "VII", "VI", "VII"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 1 }, { from: "b5", energy: 2 }, { from: "b6", energy: 3 },
        { from: "b8", energy: 2 }, { from: "b9", energy: 4 }, { from: "b10", energy: 2 }, { from: "b11", energy: 3 },
        { from: "b12", energy: 2 }, { from: "b13", energy: 3 }, { from: "b14", energy: 2 },
      ],
    },
    // library effects, each on a picture event (assets/sfx); the overlay adds the click, the thunk and the "Whaaaat?"
    sfx: [
      // highway bed under the opening and the closing; the ring is quieter (tyres on concrete)
      { at: 0, file: "ambience/highway-traffic", level: -16 }, { at: "b9+3.2", file: "ambience/highway-traffic", level: -17 },
      { at: "b13", file: "ambience/highway-traffic", level: -16 },
      ...["b3", "b5", "b8", "b11"].map((at) => ({ at, file: "vehicles/tyre-roll-concrete", level: -15 })),
      // b1: the jam clears; the road opens
      { at: "b1+0.3", file: "foley/handbrake", level: -10 }, { at: "b1+2.4", file: "vehicles/small-car-start-drive", level: -9 },
      { at: "b1+3.6", file: "transitions/whip-swish-air-t1", level: -11 },
      // b2: the red band slides down into you
      { at: "b2", file: "transitions/dive-whoosh", level: -8 }, { at: "b2+2.6", file: "ui/lamp-column-fall-t1", level: -9 },
      // b3: whip to the ring; the cars roll on
      { at: "b3", file: "transitions/whip-swish-air-t2", level: -9 }, { at: "b3+2.0", file: "vehicles/learner-car-zoom-by-t1", level: -10 },
      { at: "b3+4.4", file: "ui/soft-blip", level: -10 },
      // b4: one soft brake light
      { at: "b4+2.2", file: "ui/pulse-tick-soft-t1", level: -7 },
      // b5: each car brakes a bit harder: ticks get louder and closer
      ...[0.9, 1.5, 2.0, 2.4, 2.75, 3.05].map((o, i) => ({ at: "b5+" + o, file: "ui/tick-lamp-tink-t" + (1 + (i % 3)), level: -12 + i })),
      // b6: standstill
      { at: "b6+0.3", file: "foley/brake-disc-clink", level: -7 }, { at: "b6+1.4", file: "foley/handbrake", level: -9 },
      // b7: the rewind ribbon, the red swelling
      { at: "b7", file: "transitions/soft-push-swell", level: -9 }, { at: "b7+2.6", file: "ui/lamp-column-rise-t1", level: -9 },
      // b8: cars leave the front; you pull away
      { at: "b8+1.0", file: "vehicles/learner-car-zoom-by-t2", level: -11 }, { at: "b8+3.2", file: "vehicles/small-car-start-drive", level: -9 },
      // b9: the number; the red knot sweeps past the wrong way; whip to the highway
      { at: "b9", file: "impacts/wow-whomp-hit-t1", level: -6 }, { at: "b9+0.8", file: "vehicles/learner-car-zoom-by-t3", level: -8 },
      { at: "b9+3.0", file: "transitions/whip-swish-air-t1", level: -11 },
      // b11: second ring; the computer car glows
      { at: "b11", file: "transitions/whip-swish-air-t2", level: -10 }, { at: "b11+1.6", file: "ui/soft-blip", level: -9 },
      // b12: the waves fade, brake lights going dark
      ...[1.2, 2.0, 2.8, 3.6].map((o) => ({ at: "b12+" + o, file: "ui/pulse-tick-soft-t1", level: -12 })),
      { at: "b12+3.8", file: "transitions/soft-push-swell", level: -10 },
      // b13-b14: out the front; swing back into frame one
      { at: "b13+0.4", file: "vehicles/small-car-start-drive", level: -10 }, { at: "b13+3.0", file: "transitions/whip-swish-air-t1", level: -11 },
      { at: "b14", file: "foley/handbrake", level: -10 },
    ],
  },
};
