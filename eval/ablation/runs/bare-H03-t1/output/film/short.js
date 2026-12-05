// why does a boomerang come back?  (Why Arcade short, about 62 s). Beats on a 100 BPM grid (0.6 s a beat).
// Every claim in a plate, label or line is in research/ledger.md. audio/voice-durations.js is written by the free voice
// measuring step (tools/short.mjs step 0) before this file is imported; no voice has been generated for this film yet.
import VOICE_D from "./audio/voice-durations.js";

// The thrower is right-handed in every shot, so the circle turns left (ledger: Florek; Hunt).
export const BEATS = [
  { id: "b1", beats: 9, plate: ["why does a", "boomerang", "*come back*?"],
    say: "You throw it away, and about eight seconds later it's flying back at you.", sayAt: 0.35,
    scene: "frame one: golden-hour park, camera low in the grass; a vermilion two-armed boomerang whirls straight at the lens on its way home, a warm light trail drawing the curve behind it; the thrower (a teenager in a mustard jacket, right-handed) stands behind it, eyes wide, eyebrows going up; it passes close enough to blur; cut wide and high: the curve already bending round towards the thrower" },
  { id: "b2", beats: 9, plate: [], turn: true,
    say: "And watch the throw. It isn't skimmed flat. It leaves the hand almost upright.", sayAt: 0.35,
    scene: "the picture rewinds fast to the throw (a short tape-wind of the light trail sucking back into the hand); side-on: the arm comes over and the boomerang leaves the hand standing nearly vertical, tipped back a little, spinning; a flat ghost boomerang beside it, skimmed like a frisbee, is struck out (label: almost upright); hands small in frame, five fingers, wrist snap not in close-up" },
  { id: "b3", beats: 11, plate: [],
    say: "Each arm is a wing, curved on top and flat underneath. Turn a wing on its side and it pushes sideways.", sayAt: 0.35,
    scene: "macro: the camera rides beside one spinning arm in the dusk air, then the arm is sliced open in a clean cross-section, curved top and flat underside, air lines bending over it (label: a wing); cut to the whole boomerang upright in flight from behind: one big lift arrow grows out of it, pointing left, not up" },
  { id: "b4", beats: 10, plate: [], turn: true,
    say: "Slow the spin down. The top arm spins forward, with the flight, so it meets faster air.", sayAt: 0.35,
    scene: "time stretches: the background sun-dust freezes into slow streaks, the meter falls to 0.5 (slowed down); the boomerang turns lazily in front of the camera; long bright speed streaks pour off whichever arm is at the top, the hub's own path marked as a thin line (label: flight + spin)" },
  { id: "b5", beats: 10, plate: [],
    say: "The bottom arm spins backward, into slower air. Faster air pushes harder, so the top wins.", sayAt: 0.35,
    scene: "still slowed: the camera drops to the bottom arm, whose streaks are short and faint (label: flight - spin); cut back wide: a fat push arrow on the top arm, a thin one on the bottom, the two arrows trading places as the arms turn but the fat one always on top" },
  { id: "b6", beats: 10, plate: [], reveal: true,
    say: "That extra push on top should tip it over. Because it's spinning, it swivels left instead.", sayAt: 0.35,
    scene: "a pale ghost boomerang (no spin) takes the same push and flops flat and falls, struck out; the real one, spinning, swivels its nose left instead, a curved arrow round its middle (label: swivel); the slow motion starts to release, the meter climbing" },
  { id: "b7", beats: 13, plate: ["*10* spins", "a second"], src: "australian museum", reveal: true, answer: true,
    say: "So the top arm keeps swivelling it left, all the way round, back to you.", sayAt: 2.6,
    scene: "snap to real speed: the arms blur into a glowing disc, the sun flares behind it, the number lands and the voice rests for the hop; then straight overhead at sunset height: the light trail draws a full circle over the park, the boomerang always facing along it, and the thrower small at the start of the loop turning to follow it home" },
  { id: "b8", beats: 5, plate: [], follow: true,
    say: "I throw out a new why every day.", sayAt: 0.35,
    scene: "back at ground level: the boomerang settles towards the thrower, beginning to lie flat (the slight tilt taking over), a soft hover in the gold light" },
  { id: "b9", beats: 9, plate: [], turn: true,
    say: "Throw it harder and the circle hardly grows. The boomerang itself sets the size.", sayAt: 0.35,
    scene: "overhead again: three throws in a row, each a different trail colour, soft (meter 8), normal, hard (meter 11); the faster throws spin faster and fly faster but their three loops land almost on top of each other (labels: soft, hard; then: same circle); cut to the thrower's face, impressed" },
  { id: "b10", beats: 12, plate: [], reveal: true,
    say: "In 2008 an astronaut threw one on the space station, where everything floats. It still came back. It just needs air.", sayAt: 0.35,
    scene: "inside a space station cabin lit warm amber, cables and a floating pen drifting; an astronaut in a polo shirt flicks a small three-bladed indoor boomerang; it loops a couple of metres round the cabin and comes back to them (label: space station, 2008); cut close on their grin as it arrives; the air in the cabin shown as faint drifting dust in the light so the 'needs air' is a picture" },
  { id: "b11", beats: 6, plate: ["why does a", "boomerang", "*come back*?"],
    scene: "the cabin's window glows and the cut goes back to the park: the boomerang swings back out to its mark whirling at the lens, the thrower's face behind it, so the last frame is frame one" },
];

export default {
  title: "why does a boomerang come back?",
  bpm: 100,
  voice: { durations: VOICE_D.durations, lead: 0.35, gap: 0.12, wps: 3.0 },
  question: "why does a boomerang come back?",
  // dusk amber dominant; vermilion (the boomerang and the square) and the cool upper sky are kept
  grade: { hue: 32, pull: 0.06, keep: [8, 210], keepWidth: 30, satCap: 1, vibrance: 0.22, gamma: 0.95, shadow: 0.34, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "spins a second", unit: "", start: 10, decimals: 0,
    segments: [
      // the slowed-down picture: labelled, never shown as a real spin rate (ledger notes)
      { at: "b4+0.2", over: 0.8, from: 10, to: 0.5, decimals: 1, ease: "inOut", label: "slowed down" },
      // the slow motion releases into the payoff: about 10 a second (ledger: Florek, "usually 8-11")
      { at: "b6+4.4", over: 1.4, to: 10, decimals: 0, ease: "in", label: "SPINS A SECOND" },
      { at: "b7", over: 0.01, to: 10, label: "real speed" },
      // three throws: soft 8, hard 11, both inside the source's 8-11; the circle stays the same (ledger: Hunt)
      { at: "b9+0.6", over: 0.5, to: 8, ease: "out", label: "soft throw" },
      { at: "b9+2.4", over: 0.5, to: 11, ease: "out", label: "hard throw" },
      { at: "b9+4.4", over: 0.5, to: 10, ease: "inOut", label: "SPINS A SECOND" },
      // the station boomerang's spin was never published: the meter keeps the typical Earth throw, said so
      { at: "b10+0.2", over: 0.01, to: 10, label: "typical throw" },
      { at: "b11", over: 0.01, to: 10, label: "SPINS A SECOND" },
    ],
    payoffAt: "b7",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Hugh Hunt, \"Unspinning the boomerang,\" Plus Magazine 1999 (lift, precession, circle size); Stan Florek, Australian Museum (spin 8-11 a second, upright throw, 8 s flight); AFP and Universe Today 2008 (Takao Doi, ISS). See research/ledger.md.",
    instagram: {
      caption: "why does a boomerang come back? each arm is a wing, the top arm meets faster air, and the spin turns that extra push into a steady left turn. it even came back on the space station. sources: hugh hunt, plus magazine; australian museum",
      hashtags: ["boomerang", "physics", "science", "howitworks"],
    },
    tiktok: {
      caption: "why does a boomerang come back? a spinning wing that keeps swivelling left. sources: hunt (cambridge), australian museum",
      hashtags: ["boomerang", "physics", "science", "learnontiktok"],
    },
    youtube: {
      title: "why does a boomerang come back?",
      description: "why does a boomerang come back? it's thrown almost upright, and each arm is a wing. the top arm spins forward into faster air and pushes harder than the bottom arm; because the boomerang is spinning, that uneven push swivels it left instead of tipping it over, at the same rate it curves, so it flies a circle back to you. a typical boomerang spins about 8-11 times a second. in Hugh Hunt's model the circle's size is set by the boomerang, not by how hard you throw. in March 2008 astronaut Takao Doi threw one on the International Space Station and it came back.\nsources: Hugh Hunt, \"Unspinning the boomerang,\" Plus Magazine, 1999; Stan Florek, Australian Museum; AFP, 21 March 2008.",
    },
  },
  sound: {
    music: {
      style: "pluck", key: "D", mode: "major", seed: 103, level: -1, drums: "full",
      progression: ["I", "V", "vi", "IV"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 2 }, { from: "b4", energy: 1 }, { from: "b6", energy: 2 },
        { from: "b7", energy: 4 }, { from: "b8", energy: 2 }, { from: "b9", energy: 3 }, { from: "b10", energy: 2 }, { from: "b11", energy: 3 },
      ],
    },
    // library effects only, each on a picture event; the overlay adds the click, the thunk and the "Whaaaat?"
    sfx: [
      // b1: the pass at the lens, the wide cut
      { at: "b1+0.4", file: "transitions/whip-swish-air-t1", level: -6 }, { at: "b1+2.9", file: "transitions/whip-swish-air-t2", level: -10 },
      // b2: the rewind, the release, the struck-out ghost
      { at: "b2", file: "ui/lamp-column-fall-t1", level: -9 }, { at: "b2+1.4", file: "transitions/whip-swish-air-t3", level: -8 }, { at: "b2+3.2", file: "ui/soft-blip", level: -10 },
      // b3: the slice, the lift arrow
      { at: "b3+1.6", file: "ui/heavy-toggle-click-lock-t1", level: -9 }, { at: "b3+2.2", file: "ui/soft-blip", level: -10 }, { at: "b3+4.0", file: "transitions/soft-push-swell", level: -9 },
      // b4: time stretches (the music drops to energy 1)
      { at: "b4+0.2", file: "transitions/dive-whoosh", level: -7 },
      ...[1.6, 2.8, 4.0, 5.2].map((o) => ({ at: "b4+" + o, file: "ui/pulse-tick-soft-t1", level: -10 })),
      // b5: the bottom arm, the two arrows
      { at: "b5+0.3", file: "ui/soft-blip", level: -10 }, { at: "b5+3.0", file: "transitions/whip-swish-air-t1", level: -11 }, { at: "b5+3.4", file: "ui/heavy-toggle-click-lock-t1", level: -9 },
      // b6: the ghost flops, the swivel, the climb back to real speed
      { at: "b6+0.8", file: "impacts/wow-whomp-hit-t2", level: -10 }, { at: "b6+2.2", file: "transitions/soft-push-swell", level: -9 }, { at: "b6+4.4", file: "ui/lamp-column-rise-t1", level: -8 },
      // b7: real speed, then the overhead circle
      { at: "b7", file: "transitions/whip-swish-air-t2", level: -5 }, { at: "b7+3.0", file: "transitions/surface-whoosh-up-t1", level: -10 },
      // b9: three throws
      ...[0.5, 1.9, 3.3].map((o, i) => ({ at: "b9+" + o, file: "transitions/whip-swish-air-t" + (1 + i), level: -9 })),
      // b10: the cabin, the flick, the catch
      { at: "b10", file: "transitions/dive-whoosh", level: -8 }, { at: "b10+1.6", file: "transitions/whip-swish-air-t3", level: -10 }, { at: "b10+4.2", file: "ui/soft-blip", level: -9 },
      // b11: home
      { at: "b11", file: "transitions/whip-swish-air-t1", level: -7 },
    ],
  },
};
