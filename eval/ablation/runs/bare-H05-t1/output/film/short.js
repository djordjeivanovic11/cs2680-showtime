// why do onions make you cry?  (Why Arcade short, about 64 s). Beats on a 100 BPM grid. Every claim: research/ledger.md (L1-L11).
// No voice measured yet: once skills/voiceover/scripts/short-voice.mjs has written audio/voice-durations.js, import it here
// (import VOICE_D from "./audio/voice-durations.js") and set voice.durations to VOICE_D.durations. Until then lines are estimated at voice.wps.
// Pronunciation, flagged for the voice stage: alliinase = AL-ee-in-ayz; lachrymatory = LAK-rih-muh-tor-ee;
// syn-propanethial-S-oxide = SIN pro-pan-THIGH-al ESS OX-ide; Ig Nobel = IG no-BELL.

export const BEATS = [
  { id: "b1", beats: 9, plate: ["why do onions", "make you *cry*?"], say: "A whole onion can't make you cry. There's no tear gas in it yet.", sayAt: 0.35,
    scene: "frame one: a warm kitchen board at dusk light, a purple onion with a calm face, the knife already coming down; in the foreground a big cartoon eye with a tear welling on the lower lid; the knife bites and the onion's face snaps to furious; cut to the onion from above, whole half and cut half side by side (ledger L1)" },
  { id: "b2", beats: 12, plate: [], say: "Each cell keeps two things apart: a sulfur molecule, and an enzyme locked in a sac called the vacuole.", sayAt: 0.35,
    scene: "one continuous dive into the cut face of the onion, through the translucent layers into a single cell drawn like a lit glass room: small yellow sulfur molecules drifting in the cell's fluid, and inside a big clear sac the enzyme, shut away behind its wall (labels: sulfur molecule · alliinase · vacuole; drawn · not to scale) (L2, L3)" },
  { id: "b3", beats: 7, plate: [], say: "The knife tears the cells open, and the two finally meet.", sayAt: 0.35,
    scene: "the steel edge slices through the cell wall like a wall of glass going down; the vacuole bursts and the enzyme pours out into the fluid; cut to a close where the first enzyme grabs a sulfur molecule (L3, L4)" },
  { id: "b4", beats: 7, plate: [], say: "The enzyme, alliinase, snaps the sulfur molecule into a sulfenic acid.", sayAt: 0.35,
    scene: "macro: the enzyme clamps the sulfur molecule and splits it; a smaller, twitchy molecule springs free (label: sulfenic acid); cut wider as dozens of splits pop across the broken cell like popcorn (L4)" },
  { id: "b5", beats: 13, plate: ["*2002*", "a second enzyme"], plateAt: 3.4, say: "Chemists thought the tear gas formed from that by itself. In 2002, a team in Japan found a second enzyme making it.", sayAt: 0.35,
    scene: "the turn: the sulfenic acids drift and nothing else happens; a chalkboard-style 'by itself?' arrow flickers on beside them; at the plate, the camera swings round to reveal a second enzyme already working, a different shape and colour, catching each acid as it comes (label: lachrymatory factor synthase) (L5)" },
  { id: "b6", beats: 10, plate: [], say: "They named it lachrymatory factor synthase: the tear maker. It later won them an Ig Nobel Prize.", sayAt: 0.35,
    scene: "the second enzyme gets a tiny name tag that unrolls far too long ('lachrymatory factor synthase'), then folds down to 'tear maker'; cut to the enzyme on a little podium holding a lopsided trophy, the onion's face smug behind it (labels: Ig Nobel 2013) (L6, L11)" },
  { id: "b7", beats: 7, plate: [], say: "It makes syn-propanethial-S-oxide, a vapour that floats up off the board.", sayAt: 0.35,
    scene: "each caught acid comes out as a pale green-gold molecule that lifts off; the camera follows one out of the cell, up through the cut face and into the kitchen air as a thin rising haze above the board (label: propanethial S-oxide) (L7)" },
  { id: "b8", beats: 6, plate: [], say: "Nerve endings in your cornea read it as burning.", sayAt: 0.35,
    scene: "the haze reaches the big eye; macro on the clear surface of the cornea, fine nerve endings under it light up red where the molecules land; the eye's face winces (label: cornea) (L8)" },
  { id: "b9", beats: 7, plate: [], say: "So your brain opens the tear glands to wash it out.", sayAt: 0.35,
    scene: "a quick pull back: the signal runs from the eye to the brain and back to the tear gland above the eye (label: tear gland), which floods; tears roll and sweep the green molecules off the eye; cut to the whole face crying over the board (L8)" },
  { id: "b10", beats: 15, plate: ["*1,544×* less", "tear enzyme"], src: "eady et al. 2008 · lab onions", say: "In 2008, New Zealand scientists silenced its gene. Enzyme activity dropped up to fifteen hundred and forty-four times.", sayAt: 2.6,
    scene: "the number lands and the voice waits: a lab bench, one onion with a small sprout label, the second enzyme inside it fading to a ghost while the meter falls to 0.06%; then, as the voice says it, the knife cuts this onion and almost nothing rises from the board (label: enzyme activity · up to) (L9)" },
  { id: "b11", beats: 8, plate: [], say: "Crushing those onions made nobody cry. They were lab plants, never sold.", sayAt: 0.35,
    scene: "the onion is crushed under a flat blade, the eye stares at it, dry, and blinks; cut to the lab onion behind glass on the bench, a 'not for sale' tag on its pot, its face deflated (L10)" },
  { id: "b12", beats: 6, plate: ["why do onions", "make you *cry*?"],
    scene: "the opening shot again: the board, the purple onion calm and whole, the knife lifted, the tear welling in the eye, so the last frame is frame one" },
];

export default {
  title: "why do onions make you cry?",
  bpm: 100,
  voice: { durations: {}, lead: 0.35, gap: 0.12, wps: 3.0 },
  question: "why do onions make you cry?",
  grade: { hue: 32, pull: 0.06, keep: [285, 50, 95], keepWidth: 34, satCap: 1, vibrance: 0.24, gamma: 0.95, shadow: 0.32, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "tear enzyme", unit: "%", start: 100, decimals: 0,
    segments: [
      // b5: "chemists thought" it formed by itself, so the meter shows no tear enzyme at all (ledger L5)
      { at: "b5+0.4", over: 0.8, from: 100, to: 0, ease: "inOut", label: "what chemists thought" },
      // the second enzyme found in 2002: back to the onion's real 100%
      { at: "b5+3.4", over: 0.6, to: 100, ease: "out", label: "found 2002" },
      { at: "b6", over: 0.01, to: 100, label: "tear enzyme" },
      // the payoff: up to 1,544-fold less activity (ledger L9); 100 / 1,544 = 0.065%, shown 0.06%
      { at: "b10+0.1", over: 1.4, to: 0.06, decimals: 2, ease: "out", label: "TEAR ENZYME" },
      { at: "b10+1.6", over: 0.01, to: 0.06, label: "1,544× less" },
      // back to the opening reading for the loop
      { at: "b12", over: 0.6, to: 100, decimals: 0, ease: "inOut", label: "tear enzyme" },
    ],
    payoffAt: "b10",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Imai et al., Nature 2002 (lachrymatory factor synthase); Lancaster & Collin, Plant Science Letters 1981 (enzyme in the vacuole); Eady et al., Plant Physiology 2008 (up to 1,544-fold less enzyme activity). See research/ledger.md.",
    instagram: {
      caption: "why do onions make you cry? a whole onion holds no tear gas. cutting it mixes a sulfur molecule with an enzyme, a second enzyme turns the result into a vapour, and your eyes flush it out. silence that second enzyme and its activity drops up to 1,544 times. source: imai et al., nature 2002; eady et al., plant physiology 2008",
      hashtags: ["onions", "cooking", "science", "foodscience"],
    },
    tiktok: {
      caption: "why do onions make you cry? two enzymes and one vapour. turn one enzyme off and it drops up to 1,544x. source: eady et al. 2008",
      hashtags: ["onions", "foodscience", "science", "learnontiktok"],
    },
    youtube: {
      title: "why do onions make you cry?",
      description: "why do onions make you cry? cutting an onion breaks its cells and lets the enzyme alliinase reach a sulfur molecule it is normally kept apart from. a second enzyme, lachrymatory factor synthase (found in 2002), turns the result into syn-propanethial-S-oxide, a vapour that the nerves in your cornea feel as burning, and your tear glands wash it out. in 2008 researchers silenced that enzyme's gene in lab onions and its activity fell by up to 1,544 times.\nsources: Imai et al., Nature 2002; Lancaster & Collin, Plant Science Letters 1981; Eady et al., Plant Physiology 2008.",
      hashtags: ["onions", "science", "foodscience"],
    },
  },
  sound: {
    // music plan only; effects are placed at the sound stage, on picture events from the scenes
    music: {
      style: "pluck", key: "D", mode: "major", seed: 61, level: -1, drums: "full",
      progression: ["I", "V", "vi", "IV"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 1 }, { from: "b3", energy: 3 }, { from: "b5", energy: 1 },
        { from: "b6", energy: 2 }, { from: "b8", energy: 3 }, { from: "b10", energy: 4 }, { from: "b11", energy: 2 }, { from: "b12", energy: 2 },
      ],
    },
  },
};
