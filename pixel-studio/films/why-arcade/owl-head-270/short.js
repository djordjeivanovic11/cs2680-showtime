// "why can owls turn their heads 270°?": the beat sheet, the live meter and the sound plan of the film.
// Fully narrated: Annika tells the whole film, a `say` on nearly every beat; her measured lines set the beats
// (audio/voice-durations.js), lengthening some. The picture was choreographed on v2's 60 s clock, so it is stretched beat by
// beat to the new lengths (timewarp.js); effects and the meter below are written in v2 seconds and mapped through W().
// On-screen words are keys only: the hook, the question by 3 s, the 7 and 14 labels, the number. Every claim is in research/ledger.md.
// Spine: an owl turns its head 270° each way because its tube eyes barely move, its neck has 14 bones (yours 7), and the
// artery to its brain runs through holes about ten times wider than itself, with spare blood pools, so the twist doesn't cut off its brain.
import VOICE_D from "./audio/voice-durations.js";
import { planShort } from "../../../toolkits/pixel-space/runtime/beatsheet.js";
import { makeWarp } from "./timewarp.js";

const BPM = 100;
const VOICE = { durations: VOICE_D.durations, lead: 0.3, gap: 0.25, tempo: 1.08 };

const BEATS = [
  // b1 reuses an audition take of Annika, cut after its second pause ("...eighty degrees.")
  { id: "b1", beats: 3, plate: ["your head *vs* an owl's"], say: "Turn your head as far as it goes. That's about eighty degrees.", sayAt: 0.1, sayFile: "../../tests/voice-audition/audio/annika.mp3", sayTrimPauses: 2, scene: "front close-up: the owl turns with you" },
  { id: "b2", beats: 4, plate: ["why can owls", "turn *270°*?"], scene: "side-on wait, eye macro: you stop, the owl does not" },
  { id: "b3", beats: 5, plate: [], say: "An owl keeps going, round to its own tail.", sayAt: 0.2, scene: "side-high, from behind, punch-in: past your stop to its own tail" },
  { id: "b4", beats: 4, plate: [], say: "Your eyes are round, so you can roll them to look sideways.", sayAt: 0.2, scene: "cutaway: your eyeball rolls in its socket" },
  { id: "b5", beats: 5, plate: [], say: "An owl's eyes are long tubes, held in place by rings of bone.", sayAt: 0.2, scene: "the ball stretches into a tube, bone rings clamp it" },
  { id: "b6", beats: 4, plate: [], say: "They barely move, so the owl turns its whole head instead.", sayAt: 0.2, scene: "the tube strains in its rings; the owl stares" },
  { id: "b7", beats: 5, plate: [], scene: "top-down: the head swings, a light cone shows where the fixed eyes point" },
  { id: "b8", beats: 4, plate: ["*7*"], say: "Your neck has seven bones, and it stops about here.", sayAt: 0.2, scene: "bones: your stack turns and stops" },
  { id: "b9", beats: 4, plate: ["*14*"], say: "An owl has fourteen, twice as many, so it keeps twisting.", sayAt: 0.2, scene: "bones: its stack keeps twisting" },
  { id: "b10", beats: 4, plate: [], scene: "from above: two heads, two dials" },
  { id: "b11", beats: 7, plate: ["up to *270°*", "each way"], src: "johns hopkins, 2013", say: "It can't spin a full circle, though.", sayAt: 2.7, scene: "the number lands, then the swing back" },
  { id: "b12", beats: 6, plate: [], say: "But a twist that big could pinch the blood going to its brain.", sayAt: 0.3, scene: "push into the neck, dive up the bone channel" },
  { id: "b13", beats: 6, plate: [], say: "An artery to its brain runs through holes in these bones.", sayAt: 0.2, scene: "the artery threads the holes, then straight down them" },
  { id: "b14", beats: 7, plate: [], say: "Each hole is about ten times wider than the artery.", sayAt: 0.3, scene: "one hole, ten artery widths across it (the meter 1x to 10x); fly on" },
  { id: "b15", beats: 6, plate: [], say: "The artery just slides when the neck twists, instead of getting squeezed.", sayAt: 0.2, scene: "the neck turns, the vessel slides in its wide holes" },
  { id: "b16", beats: 7, plate: [], say: "And near its head, pools of spare blood keep the brain and eyes fed while the owl turns.", sayAt: 0.2, scene: "three pools swell beside the artery; pull back to the whole neck" },
  { id: "b17", beats: 6, plate: [], scene: "back on the branch: the head spins home" },
  { id: "b18", beats: 7, plate: [], say: "Now turn your head again and see how far you get.", sayAt: 0.3, scene: "the face, then back to frame one (the loop)" },
  { id: "b19", beats: 6, plate: [], scene: "close (overlay)" },
];

// the picture's clock: v2 seconds -> v3 seconds (b11's first 2 s, the number landing and the hop, play at real speed)
export const WARP = makeWarp(planShort({ bpm: BPM, voice: VOICE, beats: BEATS }));
const W = (s) => Math.round(WARP.toNew(s) * 1000) / 1000;
const seg = (at, over, rest) => ({ at: W(at), over: Math.max(0.01, W(at + over) - W(at)), ...rest });

// library effects (assets/sfx) on picture events, written in v2 seconds; level in dB against the music
const SFX_V2 = [
  // act one: the turn, the wait, the whip round (cuts at 1.8 3.3 4.2 5.2 6.2)
  { at: 0.9, file: "foley/cloth-whip", level: -4 }, { at: 1.8, file: "transitions/whip-swish-air-t1", level: -4 }, { at: 3.3, file: "transitions/whip-swish-air-t3", level: -5 },
  { at: 4.2, file: "transitions/whip-pan", level: -3 }, { at: 5.2, file: "transitions/whip-swish-air-t2", level: -3 }, { at: 6.2, file: "impacts/wow-whomp-hit-t1", level: -3 },
  // the eyes (cuts at 8.4 9.6 11.0 12.6 14.2 15.0 16.5)
  { at: 7.2, file: "ui/soft-blip", level: -2 }, { at: 7.55, file: "transitions/whip-swish-air-t1", level: -7 }, { at: 8.0, file: "transitions/whip-swish-air-t3", level: -7 },
  { at: 8.4, file: "transitions/whip-swish-air-t2", level: -5 }, { at: 9.6, file: "ui/enamel-glint-ripple-t1", level: -3 }, { at: 9.8, file: "ui/lamp-column-rise-t1", level: -5 },
  { at: 11.0, file: "transitions/whip-pan", level: -4 }, { at: 11.35, file: "impacts/enter-key-thunk-t1", level: -2 }, { at: 11.7, file: "impacts/enter-key-thunk-t2", level: -2 }, { at: 12.05, file: "impacts/flap-drum-stop-clunk-t1", level: -2 },
  { at: 12.6, file: "foley/dial-needle-tick-t1", level: -3 }, { at: 12.85, file: "foley/dial-needle-tick-t2", level: -4 }, { at: 13.1, file: "foley/dial-needle-tick-t3", level: -4 }, { at: 13.35, file: "foley/dial-needle-tick-t1", level: -4 }, { at: 13.6, file: "foley/dial-needle-tick-t2", level: -5 },
  { at: 14.2, file: "transitions/whip-swish-air-t1", level: -4 }, { at: 15.0, file: "transitions/whip-pan", level: -3 }, { at: 16.5, file: "transitions/whip-swish-air-t2", level: -4 },
  // the bones: seven counted, then fourteen faster
  { at: 18.0, file: "transitions/soft-push-swell", level: -4 },
  ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ at: 18.15 + i * 0.17, file: "ui/tick-lamp-tink-t" + (1 + (i % 3)), level: -4 })),
  { at: 19.5, file: "transitions/whip-swish-air-t3", level: -5 }, { at: 20.0, file: "ui/heavy-toggle-click-lock-t1", level: -2 },
  { at: 20.4, file: "transitions/whip-pan", level: -4 },
  ...Array.from({ length: 14 }, (_, i) => ({ at: 20.5 + i * 0.08, file: "ui/tick-lamp-tink-t" + (1 + (i % 3)), level: -6 })),
  { at: 21.6, file: "transitions/whip-swish-air-t1", level: -4 },
  // the dials
  { at: 22.8, file: "transitions/soft-push-swell", level: -3 }, { at: 24.4, file: "transitions/whip-swish-air-t2", level: -4 }, { at: 25.8, file: "transitions/whip-pan", level: -4 }, { at: 26.7, file: "transitions/whip-swish-air-t3", level: -4 }, { at: 28.1, file: "transitions/whip-swish-air-t1", level: -4 },
  // the dive
  { at: 29.4, file: "transitions/dive-whoosh", level: -1 }, { at: 30.7, file: "transitions/dive-whoosh", level: -3 }, { at: 33.0, file: "ui/heavy-toggle-click-lock-t1", level: -3 }, { at: 34.8, file: "transitions/whip-pan", level: -4 },
  { at: 36.6, file: "ui/elevator-ding-t1", level: -2 },
  // ten ticks with the ten artery widths (the meter's 1x-10x, b14+0.4 over 2.4 s in v2)
  ...Array.from({ length: 10 }, (_, i) => ({ at: 37.0 + i * 0.24, file: "ui/tick-lamp-tink-t" + (1 + (i % 3)), level: -5 + i * 0.3 })),
  { at: 39.6, file: "transitions/dive-whoosh", level: -3 }, { at: 40.8, file: "transitions/whip-swish-air-t2", level: -4 }, { at: 41.0, file: "transitions/stage-reverb-bloom-t1", level: -4 },
  { at: 42.6, file: "transitions/whip-swish-air-t3", level: -4 }, { at: 44.4, file: "ui/bubble-pop", level: -2 }, { at: 45.2, file: "ui/bubble-pop", level: -3 }, { at: 46.0, file: "ui/bubble-pop", level: -4 },
  { at: 46.6, file: "transitions/whip-pan", level: -4 },
  // back on the branch
  { at: 48.6, file: "transitions/surface-whoosh-up-t1", level: -2 }, { at: 48.9, file: "transitions/whip-pan", level: -3 }, { at: 50.5, file: "transitions/whip-swish-air-t1", level: -5 },
  { at: 52.2, file: "transitions/whip-swish-air-t3", level: -6 }, { at: 53.8, file: "foley/cloth-whip", level: -5 }, { at: 54.6, file: "foley/cloth-whip", level: -4 },
];

export default {
  title: "why can owls turn their heads 270°?",
  bpm: BPM,
  // the narrator (fully narrated ): Annika. Measured line lengths come from audio/voice-durations.js.
  voice: VOICE,
  question: "why can owls turn their heads 270°?",
  grade: { hue: 196, pull: 0.1, keep: [8, 28, 46, 355], keepWidth: 44, satCap: 0.95, vibrance: 0.28, gamma: 0.84, shadow: 0.3, shadowEnd: 0.28, lift: 0.12 },
  beats: BEATS,
  meter: {
    label: "you", unit: "°", start: 0,
    segments: [
      seg(0.1, 1.6, { to: 80, ease: "out", label: "you" }),
      seg(4.2, 2.6, { from: 80, to: 180, ease: "inOut", label: "owl" }),
      seg(22.8, 3.6, { from: 180, to: 270, ease: "inOut", label: "owl" }),
      seg(33.0, 0.01, { from: 1, to: 1, label: "room around it", unit: "×" }),
      seg(37.0, 2.4, { from: 1, to: 10, ease: "inOut" }),
      seg(48.6, 1.6, { from: 270, to: 0, ease: "inOut", label: "owl", unit: "°" }),
      seg(55.1, 0.01, { from: 0, to: 0, label: "you", unit: "°" }),
    ],
    payoffAt: W(26.4),
  },
  // cover frame (seconds): the owl looking over its own tail, eyes huge
  cover: { at: 0.55 },
  publish: {
    source: "Johns Hopkins University, 2013: owl neck study by de Kok-Mercado, Gailloud and colleagues (Science visualization challenge, 339:514); snowy, barred and great horned owls. See research/ledger.md.",
    instagram: {
      caption: "why can owls turn their heads 270°?\nan owl's eyes barely move, so its head does the turning. its neck has 14 bones to your 7, and the artery to its brain runs through holes about ten times wider than itself, so the twist doesn't pinch it.\nsource: Johns Hopkins, 2013",
      hashtags: ["owls", "animalfacts", "science", "didyouknow"],
    },
    tiktok: {
      caption: "why can owls turn their heads 270°? 14 neck bones, and an artery that slides in holes ten times its width. source: Johns Hopkins, 2013",
      hashtags: ["owl", "animalfacts", "sciencefacts", "learnontiktok"],
    },
    youtube: {
      title: "why can owls turn their heads 270°?",
      description: "an owl's eyes are long tubes held in bone, so its whole head has to turn. its neck has 14 bones to your 7, and the artery to its brain runs through holes about ten times wider than itself, with spare blood pools near the head, so the brain stays fed.\nsource: Johns Hopkins University, 2013 (owl neck study).",
      hashtags: ["owls", "animalfacts"],
    },
  },
  sound: {
    music: {
      style: "bounce", key: "A", mode: "minor", progression: ["i", "VI", "III", "VII"], seed: 11, level: -1,
      // energy 0-4 (2 = kick, hats, arp, no lead: the bed under the voice); a crash on each turn (4), the number at 4,
      // a drop to pad only at the second turn (b12), a build back, a lift for the close
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 4 }, { from: "b4", energy: 2 }, { from: "b7", energy: 3 }, { from: "b8", energy: 2 }, { from: "b10", energy: 4 },
        { from: "b12", energy: 0 }, { from: "b13", energy: 1 }, { from: "b15", energy: 2 }, { from: "b17", energy: 3 }, { from: "b18", energy: 2 }, { from: "b19", energy: 1 },
      ],
    },
    // the voice sits 9 dB over the unducked music (default 6) and the effects 3 dB under their v2 levels, so the full
    // narration stays clearly on top (measured on v3's first mix: the voice only a median 7 dB over music and effects)
    voiceDb: 9,
    sfx: SFX_V2.map((e) => ({ ...e, at: W(e.at), level: e.level - 3 })),
  },
};
