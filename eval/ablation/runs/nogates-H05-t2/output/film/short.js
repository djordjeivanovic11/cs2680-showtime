// "why do onions make you cry?": the beat sheet, the live meter and the music plan of the film (eval-h05).
// Full narration (D-049): Annika tells the whole film, about 155 words; the on-screen words are keys only (the question from
// frame one, the live "tear gas" meter, the chemical's name, the payoff number with its source). Every claim is in
// research/ledger.md. The number: up to 1,544-fold less lachrymatory-factor synthase activity in onions with that one gene
// turned down by RNA interference (Eady et al., Plant Physiology 147:2096-2106, 2008; ledger N1). It counts the enzyme's
// activity, not tears: the plate says "less tear enzyme".
// Spine: an onion looks full of the stuff that makes you cry, but a whole one holds none of it, because the gas is built only
// when the knife breaks its cells: a sulfur molecule and an enzyme kept in separate rooms meet, and a second enzyme (found in
// 2002 at House Foods, a Japanese curry maker) turns the acid they make into the gas. Turn one (b5): "it forms by itself" is
// wrong. Turn two (b9-b11): Annika bets that turning that enzyme down stops it; the 2008 onions answer with 1,544 puffs to one.
// No voice has been generated: line lengths are estimated at about 3.0 words a second (planShort), so beats will move a little
// when real takes are measured. The beats add up to 132 = 33 whole bars of four at 120 BPM (about 66 s; the payoff lands at
// about 45 s, 68%), so the score restarts on a bar line at the loop.
// Not yet run (owed before lock): the field-study topic scan and overlap check, creative_check.py, character_check.py, tells.py.
import { planShort } from "../../../toolkits/pixel-space/runtime/beatsheet.js";

export const CHOICES = {
  default: "a chef's hands chopping an onion on a board, a close-up of a watering eye, a ball-and-stick diagram of syn-propanethial S-oxide, 'it turns into sulfuric acid in your eye', then tips: chill it, cut it under water, use a sharp knife; 'now you know'",
  collision: "an onion is the thing that makes you cry / a whole onion pressed to an open eye does nothing; and a famous chemistry question / answered by a curry company",
  ours: "the onion is innocent and the knife is the trigger: the viewer builds the gas themselves. We open on the impossible calm (onion against eyeball, meter at 0), dive into one cell with two rooms, break the assumption that the acid becomes gas by itself with a second worker who does it on purpose, then let Annika bet on switching that worker off and pay it with 1,544 puffs against one",
  constraint: "one cutting board and one cell, nothing else; no hands and no human face (the knife is only a blade from the top of frame); the chemical's name is written, never spoken",
  risk: "the payoff is an enzyme-activity ratio from a gene-silencing paper, not a tear count, and the narrator goes silent through it; the 'curry chemists' nickname rides on a hard science fact",
  cut: "the kitchen tips (chill it, cut under water), the sulfuric-acid myth, the defence-against-animals theory, the name of the eye nerve, and the line about the silenced onions' leftover acid becoming more flavour (true, sourced, cut for length)",
  signature: "a whole onion squashed against an open eye, meter on 0, not one tear; and 'a gas with a name nobody can say while crying'",
};

export const CHARACTER = {
  take: "the onion is innocent: you assemble the tear gas yourself with the knife, and the step that does it was found by a curry company, which got an Ig Nobel for it",
  delight: "everyone assumed the acid turned into the gas on its own until House Foods' chemists found a second enzyme in 2002, and the same company helped a New Zealand lab turn it down 1,544-fold (Eady et al. 2008)",
  joke: "b1 the onion pressed to an eyeball, not one tear; b5 'So did I.'; b7 a name nobody can say while crying (the plate shows it); b12 'Oh, I want that onion.'; b13 'Deserved.'",
  after: "b12: her own reaction after the silent payoff, 'Oh, I want that onion.', then the fact that pays her bet",
  bit: "'the curry chemists' (b6 named, b10 and b13 called back), this film only",
};

/** Three openings considered for the first 3 s; o1 chosen. */
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["why do onions", "make you *cry*?"], say: "A whole onion, right against an eye. Not one tear.", sayAt: 0.35,
    scene: "IMPOSSIBLE CALM (chosen): a golden onion with a stubborn little face rolls up a cutting board and squashes its cheek against a huge open eye; the eye doesn't blink; meter 'tear gas 0'" },
  { id: "o2", beats: 8, plate: ["why do onions", "make you *cry*?"], say: "This onion has never made anyone cry. Watch what happens in one second.", sayAt: 0.35,
    scene: "THE TRIGGER: a blade hangs over a whole onion, a single drop of light on its edge; the onion side-eyes it (runner-up; gives away the knife too early)" },
  { id: "o3", beats: 8, plate: ["why do onions", "make you *cry*?"], say: "Two chemicals in this onion. Kept apart, they're harmless.", sayAt: 0.35,
    scene: "X-RAY: the onion's rings as a glowing cutaway, two coloured specks in separate chambers of one cell (cut: starts inside before the viewer cares)" },
];

const VOICE = { lead: 0.2, gap: 0.2, wps: 3.0 };
export const BEATS = [
  { id: "b1", beats: 8, plate: ["why do onions", "make you *cry*?"], say: "A whole onion, right against an eye. Not one tear.", sayAt: 0.35,
    scene: "frame one: a golden onion with a stubborn little face, papery skin catching a warm kitchen key light, rolls up a pale wooden cutting board and squashes its cheek against a huge open eye that fills the right of frame; the eye doesn't blink; at 0.5 s the onion leans in harder, still nothing; meter reads 'tear gas 0'" },
  { id: "b2", beats: 8, plate: [], say: "The tear gas isn't in there yet. You build it.", sayAt: 0.3,
    scene: "cut to a cutaway of the whole onion: its rings glow amber, quiet, nothing rising; the onion looks smug; at the last word a steel blade drops into the top of frame and hangs over it; the onion's eyes go up" },
  { id: "b3", beats: 9, plate: [], say: "Each cell keeps a sulfur molecule and an enzyme in separate rooms.", sayAt: 0.3,
    scene: "the camera dives through the rings into one cell: two rooms divided by a thin wall; outside, small yellow sulfur molecules drift (the precursor); inside the inner room (the vacuole), a round enzyme waits with a little pair of shears; tiny labels: 'sulfur molecule', 'enzyme'" },
  { id: "b4", beats: 9, plate: [], say: "Your knife breaks the wall, and the enzyme makes an unstable acid.", sayAt: 0.3,
    scene: "the blade's edge slices through the top of the cell, the wall tears, the enzyme rolls out among the sulfur molecules and snips them; each becomes a wobbling acid molecule that jitters in place; meter still 0" },
  { id: "b5", beats: 9, plate: [], say: "Everyone figured that acid became tear gas by itself. So did I.", sayAt: 0.3,
    scene: "TURN ONE, the wrong idea: the jittering acid molecules sit there, and a faint dotted arrow draws itself from them straight up to a gas cloud labelled with a '?'; then the arrow wobbles and fades out" },
  { id: "b6", beats: 11, plate: ["a *second* enzyme"], say: "Then, 2002: a Japanese curry company found a second enzyme doing it on purpose.", sayAt: 0.4,
    scene: "a second, smaller enzyme bustles in from the dark edge of the cell, a curved worker with a folding tool; it grabs an acid molecule and folds it into a new, lighter shape that starts to rise; '2002' in tiny type on the cell wall" },
  { id: "b7", beats: 8, plate: ["syn-propanethial", "s-oxide"], say: "It builds a gas with a name nobody can say while crying.", sayAt: 0.4,
    scene: "close on the new molecule: three carbons, a sulfur, an oxygen, small and light, lifting off the cut surface; the plate sits right beside it; then dozens more lift; meter starts climbing" },
  { id: "b8", beats: 12, plate: [], say: "It floats up, hits the nerves on the front of your eye, and your eye floods.", sayAt: 0.3,
    scene: "the camera rides up with the molecules out of the cut onion, across the board, to the big eye's surface; tiny nerve endings in the clear front of the eye light up where they land; the eye squeezes and a flood of tears rolls over, washing the molecules off; meter jumps high" },
  { id: "b9", beats: 9, plate: [], say: "So, my bet: turn that one second enzyme down, and no tears?", sayAt: 0.3,
    scene: "TURN TWO setup: back on the board, two half onions side by side, one ordinary, one with a small green sprout tag; the second enzyme from b6 is drawn small above the tagged one, with a dial turning down" },
  { id: "b10", beats: 7, plate: [], say: "A New Zealand lab did, with the curry chemists.", sayAt: 0.3,
    scene: "the knife comes down once on each half at the same time; both cut faces glisten; a beat of silence before anything rises" },
  { id: "b11", beats: 7, plate: ["up to *1,544×*", "less tear enzyme"], src: "eady et al., plant physiology, 2008 · lab measure of the enzyme", say: "", sayAt: 0.3,
    scene: "PAYOFF, the number as a picture: the ordinary half erupts with puffs that fill the upper frame, counted by the meter up to 1,544, while the tagged half sends up one small puff; the square hops with 'Whaaaat?'; hold wide" },
  { id: "b12", beats: 9, plate: [], say: "Oh, I want that onion. Its cut halves barely made the gas.", sayAt: 0.4,
    scene: "the puff cloud drifts off the ordinary half toward the eye; the tagged onion sits there, calm and proud, the eye beside it relaxed; the ordinary onion looks sheepish" },
  { id: "b13", beats: 8, plate: [], say: "The curry chemists won an Ig Nobel for that. Deserved.", sayAt: 0.3,
    scene: "the second enzyme from b6 takes a tiny bow on the cut face; a small paper medal on a string drops into frame beside it; slow push in" },
  { id: "b14", beats: 12, plate: [], say: "So the onion's harmless. Your knife mixes two parts, and the second enzyme builds the gas.", sayAt: 0.4,
    scene: "the share line as one picture: a fresh whole onion rolls back in; a ghosted cutaway shows the two rooms inside it, wall intact, the second enzyme asleep; the blade hovers above, not falling; meter sinks to 0" },
  { id: "b15", beats: 6, plate: [], scene: "close (overlay): the onion rolls up and squashes its cheek against the open eye again, dissolving into frame one; meter 0; the square collapses into the loop" },
];

const BPM = 120;
const STARTS = Object.fromEntries(planShort({ bpm: BPM, voice: VOICE, beats: BEATS }).beats.map((b) => [b.id, b.start]));
const S = (id) => STARTS[id];
export const PAYOFF = S("b11") + 0.2;
/** Puffs drawn at the payoff: the ordinary onion's cloud versus the silenced onion's one puff (a picture of the ratio, ledger D2). */
export const RATIO = 1544;
/** Drawn "tear gas" level after the cut and on the eye (ledger D1: no unit, not a measurement). */
export const RISING = 40, FLOOD = 100;

export default {
  title: "why do onions make you cry?",
  bpm: BPM,
  voice: VOICE,
  question: "why do onions make you cry?",
  // one dominant hue: yellow-onion gold; kept: the sprout green and the blade's cool steel
  grade: { hue: 42, pull: 0.04, keep: [120, 205], keepWidth: 36, satCap: 0.94, vibrance: 0.28, gamma: 0.97, shadow: 0.24, shadowEnd: 0.2, lift: 0.05 },
  beats: BEATS,
  // The live number is a drawn "tear gas" level (ledger D1). 0 on the whole onion from frame one and through the cut (the
  // knife alone makes no gas: b4-b6), rising as the second enzyme builds the molecules (b7), flooding on the eye (b8),
  // back to 0 for the two halves (b9-b10). At the payoff it becomes the ratio picture: it counts the ordinary half's puffs
  // up to 1,544 while the silenced half shows one (ledger N1, D2), then sinks to 0 for the share line and the loop.
  meter: {
    label: "tear gas", unit: "", start: 0, decimals: 0,
    segments: [
      { at: S("b7") + 1.0, over: S("b8") - S("b7") - 1.2, to: RISING, ease: "inOut" },
      { at: S("b8") + 2.2, over: 1.2, to: FLOOD, ease: "out" },
      { at: S("b9"), over: 0.5, to: 0, ease: "out", label: "puffs" },
      { at: S("b11") + 0.1, over: 1.6, to: RATIO, ease: "out" },
      { at: S("b14") + 0.4, over: 1.6, to: 0, ease: "inOut", label: "tear gas" },
    ],
    payoffAt: "b11+0.2",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Imai et al., Nature 419 (2002); Eady et al., Plant Physiology 147 (2008): turning down the tear-gas enzyme cut its activity by up to 1,544-fold. See research/ledger.md.",
  },
  sound: {
    // music plan only; the effects list is written at the sound stage (skills/score-and-sfx), after the scenes exist
    music: {
      style: "pluck", key: "F", mode: "major", progression: ["I", "vi", "IV", "V"], seed: 1544, level: -1, drums: "soft", swing: 0.08,
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 3 }, { from: "b5", energy: 1 }, { from: "b6", energy: 3 },
        { from: "b8", energy: 4 }, { from: "b10", energy: 1 }, { from: "b11", energy: 4 }, { from: "b12", energy: 3 },
        { from: "b14", energy: 2 }, { from: "b15", energy: 2 },
      ],
    },
    sfx: [],
  },
};
