// why does a boomerang come back?  (Why Arcade short, about 65 s). Beats on a 100 BPM grid.
// Hand-planned with the rules of runtime/beatsheet.js (voice estimated at 3.0 words a second, as Annika measured on
// eel-volts): 11 beats, 108 music beats = 64.8 s; 10 lines, 150 spoken words; every line ends before the next starts,
// the b10 line starts 2.6 s after the number lands (55.4 s) and ends at about 58.9 s, before the close (b11, 61.2 s).
// Re-plan with tools/beatsheet.mjs once the voice is measured; a longer real take lengthens the beat before it.
// Claims and their sources: research/ledger.md (L1-L9). No voice measured yet: the planner estimates each line at
// voice.wps until skills/voiceover/scripts/short-voice.mjs writes audio/voice-durations.js; then import it here
// (import VOICE_D from "./audio/voice-durations.js") and set voice.durations = VOICE_D.durations.
// Handedness: every throw in the film is a right-handed throw of a right-handed boomerang, so it curves to the
// thrower's left (anticlockwise seen from above). The picture never mixes in a left-handed throw.

export const BEATS = [
  { id: "b1", beats: 11, plate: ["why does a", "*boomerang*", "come back?"],
    say: "In nineteen ninety-nine, a boomerang flew two hundred and thirty-eight metres out. Then it came back.", sayAt: 0.35,
    scene: "frame one: low behind a thrower's shoulder on a wide mown competition field at golden hour, a spinning boomerang already small against the sky, far out over the grass, the live number at 238 m; it banks left and grows, whirring back down the field toward camera; cut low on the grass as it sweeps in over the thrower's head, no catch shown (the record sources say it returned, not that it was caught) (label: drawn · record distance)" },
  { id: "b2", beats: 7, plate: [],
    say: "You throw it almost upright, not flat, with a hard spin.", sayAt: 0.3,
    scene: "side view of the thrower at release: the boomerang leaves the hand nearly vertical, tipped a little off upright, a ghost frisbee drawn flat beside it and crossed out; cut behind the throw as the boomerang spins away, arms a blur (label: almost upright)" },
  { id: "b3", beats: 10, plate: [],
    say: "Each arm is shaped like a small wing, so it makes lift, and upright, lift pushes sideways.", sayAt: 0.3,
    scene: "freeze in mid air, the spin stopped: the camera slides along one arm and the arm is sliced open to show its cross-section, a wing section like the airplane wing drawn beside it (exact profile to match a reference photo of a real returning boomerang, ledger L3); cut to the whole boomerang upright in the air, one sideways arrow from its face pointing to the thrower's left (labels: wing shape, lift)" },
  { id: "b4", beats: 13, plate: [],
    say: "The top arm spins forward, the way it's flying, so it meets the air faster. The bottom arm spins backward, slower.", sayAt: 0.3,
    scene: "side-on, the boomerang flies left to right and spins: a long arrow on the top tip (labels: throw + spin), a short arrow on the bottom tip (throw - spin), the arrows redrawn every quarter turn so whichever arm is on top always carries the long one; wind streaks rush past the top, barely move past the bottom" },
  { id: "b5", beats: 8, plate: [],
    say: "More speed, more lift. The top pushes harder, which should tip it over.", sayAt: 0.3,
    scene: "edge-on view from in front, the boomerang a thin upright bar: a big lift arrow at the top, a small one at the bottom; a ghost copy of the boomerang begins to roll over to the left, the top falling first (label: should tip over)" },
  { id: "b6", beats: 10, plate: [],
    say: "But it's spinning, and a spinning thing you try to tip turns instead. That's gyroscopic precession.", sayAt: 0.3,
    scene: "the ghost vanishes; the spin axis is drawn as a rod through the hub, and instead of tipping, the rod swings round to the left, nose of the flight turning with it; cut from above, the path bending left as the rod swings (label: precession)" },
  { id: "b7", beats: 10, plate: [],
    say: "So it keeps turning left, all the way round, back to your hand, in about eight seconds.", sayAt: 0.3,
    scene: "high above the field: the whole flight from overhead, the boomerang drawing a closed loop that starts and ends at the thrower, the flight clock running; it slowly lies flatter as it comes home; cut low as it floats into the thrower's clapping palms (label: about 8 s, typical)" },
  { id: "b8", beats: 10, plate: [],
    say: "And throwing harder doesn't make the circle bigger. It flies faster, but it turns faster too.", sayAt: 0.3,
    scene: "overhead again: three throws side by side, a soft one, a medium one, a hard one, each trail a different colour and speed; the slow trail creeps, the fast trail whips, and all three close on the same-size circle, outlined together at the end (labels: soft, medium, hard, same circle)" },
  { id: "b9", beats: 9, plate: [],
    say: "The circle is set by the boomerang itself: its weight, its size, its wings.", sayAt: 0.3,
    scene: "two boomerangs of the same span and shape laid side by side on the grass, one plain wood, one with lead weights taped near its tips, then thrown: the light one flies a small circle, the weighted one a much larger circle (labels: light, heavy); cut to the long-distance boomerang leaving the hand, the meter starting to climb as it heads out over the far end of the field" },
  { id: "b10", beats: 14, plate: ["*238* metres", "out and back"], src: "usba world records · manuel schütz, 1999",
    say: "That's more than two football pitches out, and back again.", sayAt: 2.6,
    scene: "the number lands and the voice rests: from high above, two football pitches drawn end to end on the grass and the boomerang's loop running past the far goal line before turning back; then low behind the thrower as it comes in over the grass, spinning, flatter now (labels: 238 m, 2 pitches)" },
  { id: "b11", beats: 6, plate: ["why does a", "*boomerang*", "come back?"],
    scene: "the opening shot again: the boomerang far out over the field, banking left, so the last frame is frame one" },
];

export default {
  title: "why does a boomerang come back?",
  bpm: 100,
  voice: { lead: 0.3, gap: 0.12, wps: 3.0 },
  question: "why does a boomerang come back?",
  grade: { hue: 96, pull: 0.05, keep: [22, 48, 205], keepWidth: 34, satCap: 1, vibrance: 0.24, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "out and back", unit: " m", start: 238, decimals: 0,
    segments: [
      // b2: the record number clears for the explanation
      { at: "b2+0.1", over: 0.5, from: 238, to: 0, ease: "inOut", label: "METRES" },
      // b7: a typical flight, about 8 s (ledger L6, Australian Museum); the clock runs faster than real time and the
      // label says it is typical
      { at: "b7+0.2", over: 0.01, to: 0, unit: " s", label: "flight time" },
      { at: "b7+0.4", over: 4.6, to: 8, ease: "linear", label: "flight time" },
      { at: "b7+5.1", over: 0.01, to: 8, label: "about 8 s, typical" },
      // b9: the long-distance throw leaves; the number climbs to the record (ledger L8, USBA and Guinness/IFBA)
      { at: "b9+3.2", over: 0.01, to: 0, unit: " m", label: "METRES" },
      { at: "b9+3.4", over: 2.0, to: 238, ease: "out", label: "out" },
      { at: "b10", over: 0.01, to: 238, label: "out and back" },
    ],
    payoffAt: "b10",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Hugh Hunt, \"Boomerang Theory\", University of Cambridge Engineering, 2001; Australian Museum, \"The returning boomerang: how it flies\"; Penn State, Mark Maughmer interview, 2008; USBA world records and Guinness World Records (238 m long distance, Manuel Schütz, 1999); IFAB Laws of the Game, Law 1. See research/ledger.md.",
    instagram: {
      caption: "why does a boomerang come back? the top arm meets the air faster than the bottom arm, so it gets more lift. that should tip it over, but it's spinning, so it turns instead, all the way round. source: hugh hunt, cambridge; australian museum",
      hashtags: ["boomerang", "physics", "science", "howitworks"],
    },
    tiktok: {
      caption: "why does a boomerang come back? uneven lift + a spin = a circle. throwing harder doesn't make it bigger. source: hugh hunt, cambridge",
      hashtags: ["boomerang", "physics", "science", "learnontiktok"],
    },
    youtube: {
      title: "why does a boomerang come back?",
      description: "why does a boomerang come back? it is thrown almost upright with a hard spin. each arm is shaped like a wing, so its lift points sideways. the top arm moves forward through the air while the bottom arm moves backward, so the top gets more lift. that uneven lift should tip the boomerang over, but because it is spinning it turns instead (gyroscopic precession), and it keeps turning until it comes back. in the simple model the circle's size depends on the boomerang and the air, not on how hard you throw. the long-distance record for a returning throw is 238 metres, by Manuel Schütz in 1999.\nsources: Hugh Hunt, Boomerang Theory, University of Cambridge; Australian Museum, The returning boomerang: how it flies; USBA world records; Guinness World Records.",
      hashtags: ["boomerang", "physics", "science"],
    },
  },
  sound: {
    music: {
      style: "pluck", key: "D", mode: "major", seed: 61, level: -1, drums: "full",
      progression: ["I", "V", "vi", "IV"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 1 }, { from: "b4", energy: 2 }, { from: "b6", energy: 3 },
        { from: "b8", energy: 2 }, { from: "b9", energy: 3 }, { from: "b10", energy: 4 }, { from: "b11", energy: 2 },
      ],
    },
    // library effects only, each on a picture event; the overlay adds the click, the thunk and the "Whaaaat?".
    // There is no boomerang whirr in assets/sfx: hummingbird-wing-hum-t1 stands in for the spin, low, until the sound
    // stage makes a proper one.
    sfx: [
      // the field: summer air and wind under the whole film
      ...[0, 20, 40].map((at) => ({ at, file: "ambience/town-summer", level: -18 })),
      ...["b1", "b7", "b10"].map((at) => ({ at, file: "ambience/flag-wind", level: -20 })),
      // b1: the far boomerang banks and whirrs back; it sweeps in overhead
      { at: "b1+0.6", file: "nature/hummingbird-wing-hum-t1", level: -14 }, { at: "b1+3.6", file: "transitions/whip-swish-air-t1", level: -9 },
      { at: "b1+5.6", file: "transitions/whip-swish-air-t3", level: -8 },
      // b2: the throw; the crossed-out frisbee
      { at: "b2+0.4", file: "transitions/whip-pan", level: -8 }, { at: "b2+1.5", file: "ui/soft-blip", level: -11 },
      { at: "b2+2.6", file: "nature/hummingbird-wing-hum-t1", level: -15 },
      // b3: the freeze and the slice through the arm; the lift arrow
      { at: "b3", file: "transitions/soft-push-swell", level: -9 }, { at: "b3+0.8", file: "foley/wood-snap", level: -12 },
      { at: "b3+3.6", file: "ui/soft-blip", level: -10 },
      // b4: the long and short arrows, one tick each quarter turn
      ...[0.5, 1.4, 2.3, 3.2, 4.1, 5.0, 5.9, 6.8].map((o, i) => ({ at: "b4+" + o, file: "ui/tick-lamp-tink-t" + (1 + (i % 3)), level: -12 })),
      // b5: the big and small arrows; the ghost starts to roll
      { at: "b5+0.3", file: "impacts/wow-whomp-hit-t2", level: -12 }, { at: "b5+2.4", file: "transitions/whip-swish-air-t2", level: -12 },
      // b6: the rod swings round instead
      { at: "b6+0.4", file: "transitions/surface-whoosh-up-t1", level: -10 }, { at: "b6+3.2", file: "ui/soft-blip", level: -10 },
      // b7: overhead, the loop; the catch
      { at: "b7", file: "transitions/dive-whoosh", level: -10 }, { at: "b7+0.4", file: "nature/hummingbird-wing-hum-t1", level: -16 },
      { at: "b7+5.4", file: "foley/palm-slap-glass", level: -10 },
      // b8: soft, medium, hard
      { at: "b8+0.6", file: "transitions/whip-swish-air-t3", level: -14 }, { at: "b8+1.0", file: "transitions/whip-swish-air-t2", level: -12 },
      { at: "b8+1.3", file: "transitions/whip-swish-air-t1", level: -10 }, { at: "b8+4.6", file: "ui/heavy-toggle-click-lock-t1", level: -10 },
      // b9: the small circle and the big one; the long-distance throw leaves
      { at: "b9+0.8", file: "transitions/whip-swish-air-t1", level: -12 }, { at: "b9+1.8", file: "transitions/whip-swish-air-t3", level: -12 },
      { at: "b9+3.2", file: "transitions/whip-pan", level: -7 }, { at: "b9+3.4", file: "ui/lamp-column-rise-t1", level: -9 },
      // b10: the record; it comes in low over the grass
      { at: "b10", file: "impacts/wow-whomp-hit-t1", level: -6 }, { at: "b10+5.0", file: "nature/hummingbird-wing-hum-t1", level: -13 },
      { at: "b10+7.2", file: "transitions/whip-swish-air-t2", level: -8 },
      // b11: home
      { at: "b11", file: "transitions/dive-whoosh", level: -8 },
    ],
  },
};
