// why do traffic jams appear out of nowhere?  (Why Arcade short, about 60 s). Beats on a 110 BPM grid.
// Every claim is in research/ledger.md (L1-L9). No voice is measured yet, so line lengths are estimated at voice.wps;
// when short-voice writes audio/voice-durations.js, import it and pass its durations as the eel film does.

export const BEATS = [
  // 0 s: hook. The jam is already there; the question is on frame one; the viewer's meter reads 0.
  { id: "b1", beats: 9, plate: ["why do", "traffic jams", "appear from *nowhere*?"],
    say: "No crash. No lights. No roadworks. And still, the cars stop.", sayAt: 0.35,
    scene: "frame one: deep indigo dusk over a flat circular test track, low drone angle; round pixel cars with faces circle it, and on the far side a knot of them glows brake-red, stopped; the camera drops to our yellow hero car stuck at the back of the knot, squinting past the queue at an empty road. Nothing on the track: no cones, no lights, no wreck (ledger L1, L4)" },

  // 4.9 s: the setup is a real experiment, and the viewer gets a seat.
  { id: "b2", beats: 11, plate: ["*22* cars", "*230 m* loop"], turn: true,
    say: "A real experiment in Japan. Every driver was told to cruise at thirty, nice and steady. You're car twenty-two.", sayAt: 0.35,
    scene: "the same track earlier, still dusk but calm: all the cars evenly spaced and rolling together, headlights on; a slow orbit round the whole ring, then down beside the yellow hero car as a small tag pops over it (label: you); the meter climbs to 30 (ledger L2)" },

  // 10.9 s: the turn. A tiny wobble.
  { id: "b3", beats: 8, plate: [], turn: true,
    say: "For a while, perfect. Then one driver up ahead eases off. Barely.", sayAt: 0.35,
    scene: "smooth flow seen from above; on the far side of the ring one car's brake lights blink once, softly, and its face flinches; cut to a close side view of that car dipping a hair and its gap behind shrinking (ledger L3)" },

  // 15.3 s: the wobble grows car by car, backward.
  { id: "b4", beats: 7, plate: [],
    say: "The car behind brakes a little more. The next, more again.", sayAt: 0.35,
    scene: "the camera runs backward down the line toward you: brake lights bloom car after car, each one redder and longer, the gaps closing up like an accordion, faces going from relaxed to wide-eyed (ledger L3, L4)" },

  // 19.1 s: the reveal from your seat.
  { id: "b5", beats: 9, plate: [], reveal: true,
    say: "By the time it reaches you, whoever started it is long gone. You stop anyway.", sayAt: 0.35,
    scene: "the hero car's face, close: the car ahead brakes hard and the hero stops nose to tail, meter falling to 0; cut wide and high: far ahead the first car that eased off is already cruising away at full speed, out of the knot (ledger L4; derived note in ledger)" },

  // 24.0 s: the answer, said and on screen.
  { id: "b6", beats: 10, plate: ["cause:", "*nobody*"], answer: true,
    say: "So there's no cause up front. The jam is the braking itself, passed back car to car.", sayAt: 0.35,
    scene: "rise high over the ring: one red band of stopped cars and empty open track all round it; a glowing pulse runs backward through the band from car to car; the camera skims the empty track ahead of the jam (label: nothing here) (ledger L1, L3, L4)" },

  // 29.5 s: the payoff number (about 49%). The voice waits while it lands.
  { id: "b7", beats: 13, plate: ["*20 km/h*", "backward"], src: "tadaki et al. 2013", reveal: true,
    say: "Every car moves forward. The jam rolls the other way, at about the speed real highway jams do.", sayAt: 1.6,
    scene: "straight down on the ring, sped up: the cars stream clockwise, each joining the back of the red knot and leaving its front, while the knot itself slides steadily anticlockwise, a ghost arrow under it; the hero car pops out of the front, relieved, as the jam crawls on behind it (ledger L5)" },

  // 36.6 s: Annika names herself; the re-hook into the fix.
  { id: "b8", beats: 7, plate: [], follow: true, turn: true,
    say: "I'm Annika, and I'm nerdy about this. Here's the fix.", sayAt: 0.35,
    scene: "the hero car's face as the red knot rolls round to meet it again; it braces; a new car glides into frame behind it with a calm, half-lidded face" },

  // 40.4 s: the second twist. One steady car.
  { id: "b9", beats: 11, plate: [], turn: true,
    say: "In a later test, one car in twenty-one just held a steady speed instead of copying every brake.", sayAt: 0.35,
    scene: "a second ring at the same dusk with 21 cars, one of them the calm car; when the car ahead of it brakes it doesn't slam, it rolls on evenly while the gap in front stretches and shrinks; behind it the brake lights stay dark (ledger L6, L7)" },

  // 46.4 s: what it did.
  { id: "b10", beats: 11, plate: [], reveal: true,
    say: "The waves faded. Hard braking nearly vanished. A trained human doing the same cut it by three quarters.", sayAt: 0.35,
    scene: "overhead: the bunching smooths out lap by lap until the whole ring flows evenly; a tally of red brake flashes empties out; on 'human', cut to the calm car's driver seat with a person-shaped silhouette at the wheel (no hands in close-up), the car still rolling smooth (ledger L8, L9)" },

  // 52.4 s: the loop line, flowing back into frame one.
  { id: "b11", beats: 9, plate: [],
    say: "Take that one car away, and twenty-two cars stop for nothing again.", sayAt: 0.35,
    scene: "back on the first loop: the calm car peels off the track into the dusk; one brake light blinks on the far side, the red wave runs back down the line, and the camera lifts to the low drone angle of frame one as the hero car stops at the back of the knot (ledger L2, L4)" },

  // 57.3 s: the close. The last frame is frame one.
  { id: "b12", beats: 7, plate: ["why do", "traffic jams", "appear from *nowhere*?"],
    scene: "frame one again: the hero car stuck, squinting at the empty road, brake-red knot on the far side" },
];

export default {
  title: "why do traffic jams appear out of nowhere?",
  bpm: 110,
  // no measured durations yet: estimated at 3.5 words a second (format.md, D-063)
  voice: { lead: 0.35, gap: 0.12, wps: 3.5 },
  question: "why do traffic jams appear out of nowhere?",
  // one rich hue: deep indigo dusk; keep the warm brake-red and amber headlights
  grade: { hue: 250, pull: 0.06, keep: [4, 38, 52], keepWidth: 30, satCap: 1, vibrance: 0.24, gamma: 0.95, shadow: 0.32, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "your speed", unit: " km/h", start: 0, decimals: 0,
    segments: [
      // frame one: stopped in the jam (ledger L4). The 2008 drivers were told to hold 30 km/h (ledger L2)
      { at: "b2+0.6", over: 2.4, from: 0, to: 30, ease: "out", label: "your speed" },
      // the wave reaches you: down to a stop (ledger L4)
      { at: "b5+0.4", over: 2.0, to: 0, ease: "in", label: "your speed" },
      { at: "b5+2.6", over: 0.01, to: 0, label: "stopped" },
      // the payoff: the jam itself rolls backward at about 20 km/h (ledger L5); the minus sign means backward
      { at: "b7-0.9", over: 0.9, to: -20, ease: "out", label: "the jam" },
      // behind the steady car you cruise again; 30 here is the drawn loop's speed, not a figure from Stern et al. (ledger notes)
      { at: "b9+1.2", over: 2.0, to: 30, ease: "out", label: "your speed" },
      { at: "b9+3.4", over: 0.01, to: 30, label: "steady" },
      // the steady car leaves; the wave comes back; stopped again, matching frame one
      { at: "b11+1.6", over: 2.0, to: 0, ease: "in", label: "your speed" },
    ],
    payoffAt: "b7",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Sugiyama et al., New Journal of Physics 2008 (jam with no bottleneck, 22 cars on a 230 m circuit); Tadaki et al., New Journal of Physics 2013 (jam cluster moves backward at about 20 km/h); Stern et al., Transportation Research Part C 2018 (one controlled car damps the waves). See research/ledger.md.",
    instagram: {
      caption: "why do traffic jams appear out of nowhere? 22 cars, one loop, nothing on the road, and they still stopped. the jam is the braking itself, rolling backward. source: sugiyama et al. 2008; tadaki et al. 2013; stern et al. 2018",
      hashtags: ["traffic", "physics", "science", "driving"],
    },
    tiktok: {
      caption: "why do traffic jams appear out of nowhere? the jam drives backward while every car goes forward. source: tadaki et al. 2013",
      hashtags: ["traffic", "physics", "science", "learnontiktok"],
    },
    youtube: {
      title: "why do traffic jams come from nowhere?",
      description: "why do traffic jams appear out of nowhere? in a 2008 experiment in Japan, 22 cars drove round a 230 m circuit at a steady 30 km/h with nothing on the road, and a jam still formed: a tiny slowdown grew as each car behind braked more, and the braking rolled backward until cars stopped. the same team measured jam clusters moving backward at about 20 km/h, about the speed of jams on real expressways. in a later ring test, one car holding a steady speed among 21 nearly removed the hard braking.\nsources: Sugiyama et al., New Journal of Physics 10, 033001 (2008); Tadaki et al., New Journal of Physics 15, 103034 (2013); Stern et al., Transportation Research Part C 89 (2018).",
      hashtags: ["traffic", "physics", "science"],
    },
  },
  sound: {
    // the music plan only; effects are chosen at the sound stage, each on a picture event (nothing generated yet)
    music: {
      style: "bright", key: "A", mode: "minor", seed: 61, level: -1, drums: "full",
      progression: ["i", "VII", "VI", "VII"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 1 }, { from: "b3", energy: 2 }, { from: "b5", energy: 3 },
        { from: "b6", energy: 2 }, { from: "b7", energy: 4 }, { from: "b8", energy: 2 }, { from: "b9", energy: 3 },
        { from: "b11", energy: 3 }, { from: "b12", energy: 2 },
      ],
    },
  },
};
