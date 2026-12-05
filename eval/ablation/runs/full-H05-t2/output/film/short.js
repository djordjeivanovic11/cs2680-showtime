// "why do onions make you cry?": the beat sheet, the live meter and the sound sketch of the film (Why Arcade, eval-h05).
// Full narration (D-049): Annika tells the whole film, about 150 words; the on-screen words are keys only (the question from
// frame one, a few labels, the formula, the payoff number with its source). Every claim is in research/ledger.md (L1-L14).
// The number: up to 1,544-fold less lachrymatory factor synthase activity in onions with the LFS gene silenced
// (Eady et al., Plant Physiology 147, 2008; lab plants, the best line; L11, to be checked against the full text before lock).
// Spine: an onion looks like it leaks tears at you, but a whole onion holds none; it makes the tear gas fresh when the knife
// mixes two things each cell keeps apart, because a second enzyme (found in 2002 by a curry company's chemists) folds a shaky
// acid into a vapour that floats up to your eyes. Turn two: take that enzyme away and the tear chemistry nearly vanishes.
// One vertical picture: the onion at the bottom of the 9:16 frame, a huge human eye at the top, the knife moving on its own
// between them (no hands). The film's one big camera move is the crane up the vapour column (b8).
// No voice has been generated: line lengths are planned at about 2.7 words a second; the beats move when real takes arrive.
import { planShort } from "../../../toolkits/pixel-space/runtime/beatsheet.js";

const VOICE = { lead: 0.2, gap: 0.2, wps: 2.7 };

export const BEATS = [
  { id: "b1", beats: 8, plate: ["a whole onion:", "*0* tear gas"], say: "Then why do I always cry over these?", sayAt: 0.5,
    scene: "frame one: a big golden onion with a deadpan face sits on a pale wooden board at the bottom of the frame; at the very top, filling the sky, one huge human eye looks down at it; a knife hangs between them, already sliding down; the live number beside the square reads 0 ('tear gas'); at 0.5 s the knife's shadow crosses the onion's face and it doesn't blink" },
  { id: "b2", beats: 6, plate: [], say: "I'm Annika, and I took that personally.", sayAt: 0.2,
    scene: "the eye squints at the onion; the onion stares back, dry; cut close on the knife edge glinting as it drops" },
  { id: "b3", beats: 9, plate: ["sulfur · enzyme"], say: "Each cell keeps two things apart. Your knife smashes them together.", sayAt: 0.3,
    scene: "the knife bites in; cut inside the onion's skin: a wall of glassy pixel cells, each with a gold speck (sulfur) and a blue speck (enzyme) in separate pockets, labelled once; the blade comes down through the row and the pockets burst into each other" },
  { id: "b4", beats: 6, plate: [], say: "The enzyme turns the sulfur into a shaky new acid.", sayAt: 0.3,
    scene: "close: a blue enzyme clamps a gold sulfur speck and snips it; out wobbles a small jittery shape (the acid), trembling in place; the meter ticks off 0 for the first time" },
  { id: "b5", beats: 6, plate: [], say: "Everyone thought that acid did the rest alone.", sayAt: 0.3,
    scene: "TURN 1 SET-UP: the jittery acid sits alone on a cell floor; a faded old-textbook arrow draws itself from it straight up toward the eye, then stalls; the acid just shakes" },
  { id: "b6", beats: 9, plate: ["*enzyme #2*", "2002"], say: "Then a Japanese curry company caught a second enzyme. Curry people. Motive.", sayAt: 0.3,
    scene: "TURN 1: a second, rose-coloured enzyme slides in from the dark and grabs the acid; a curry-yellow beam of lab light sweeps across it like a torch finding a culprit; tiny steam curls (curry) at the frame edge" },
  { id: "b7", beats: 10, plate: ["c3h6os"], say: "It folds that acid into the tear molecule: syn-propanethial S-oxide. I practised that.", sayAt: 0.3,
    scene: "close: the rose enzyme folds the jittery acid into a neat small molecule with a bright yellow tail; it pops free and glows; the meter climbs 0 to 100 ('tear gas %', drawn) as molecules start popping out across the cut face" },
  { id: "b8", beats: 12, plate: [], say: "It evaporates up into your eyes, nerves there flag it, and tears rush in to rinse it off.", sayAt: 0.3,
    scene: "SIGNATURE: the camera rides one tear molecule straight up the frame, a long crane from the board through the warm kitchen air to the huge eye at the top; molecules land on the glossy surface, a fine nerve flickers under it, and the lower lid wells and spills one fat tear; below, the onion watches, dry-eyed" },
  { id: "b9", beats: 5, plate: [], say: "Now take that enzyme away.", sayAt: 0.3,
    scene: "TURN 2: back down at the board: beside our onion, a second golden onion rolls in, identical except for a small lab tag on its root; the rose enzyme flickers out inside it" },
  { id: "b10", beats: 9, plate: [], say: "A New Zealand lab turned its gene down. My bet: ten times less.", sayAt: 0.3,
    scene: "the meter relabels to 'tear enzyme' and reads 1,544 as a tall stack of tiny rose pixels beside the lab onion; on 'ten times' a pencil line marks one tenth of the stack; the stack starts to fall" },
  { id: "b11", beats: 6, plate: ["up to *1,544×* less", "tear enzyme"], src: "eady et al., 2008 · lab onions", say: "", sayAt: 0.3,
    scene: "the number lands: the stack collapses past the pencil line all the way to one rose pixel; the meter hits 1; the square hops with 'Whaaaat?'; the eye above opens wide, dry" },
  { id: "b12", beats: 9, plate: [], say: "Oh, come on. Off by a little. Somebody counted right down to the four.", sayAt: 0.4,
    scene: "close on the meter's last digit as the 1,544 flashes once on the plate; the single rose pixel hums alone in the lab onion" },
  { id: "b13", beats: 9, plate: [], say: "Cut those, and barely any tear gas comes off. Lab onions only, sadly.", sayAt: 0.3,
    scene: "the knife slices the lab onion: a thin wisp, a few molecules, drifts up and fizzles halfway; the eye stays dry; the lab onion is wheeled off on a little lab tray behind glass" },
  { id: "b14", beats: 12, plate: [], say: "An onion isn't storing tears for you. It builds the tear gas fresh, every single cut.", sayAt: 0.4,
    scene: "our onion alone again, half cut, deadpan, a steady column of yellow-tailed molecules rising from it to the eye at the top, which wells up again; slow push in on the onion's dry face" },
  { id: "b15", beats: 4, plate: [], scene: "close (overlay): the cut halves pull back together into the whole onion, the meter falls to 0, the knife rises back to its frame-one place: the opening frame" },
];

export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["a whole onion:", "*0* tear gas"], say: "Then why do I always cry over these?", sayAt: 0.5,
    scene: "CHOSEN (flat contradiction): the deadpan onion at the bottom, the huge eye at the top, the knife sliding down between them, the meter on 0" },
  { id: "o2", beats: 8, plate: ["one onion.", "how many *enzymes*?"], say: "Cutting an onion runs a chemistry set with no lid.", sayAt: 0.4,
    scene: "INSIDE FIRST: a cross-section of onion cells, the blade's shadow sweeping down across them" },
  { id: "o3", beats: 8, plate: ["the onion's *dry*.", "why aren't *you*?"], say: "Notice who's not crying here.", sayAt: 0.4,
    scene: "REACTION: the eye at the top already streaming, the onion below perfectly dry-eyed, knife resting" },
];

export const CHOICES = {
  default: "a hand chopping an onion on a counter, a sulfur molecule diagram, 'the gas meets the water in your eye and makes sulfuric acid', then three kitchen tips (chill it, cut under water, sharp knife)",
  collision: "an onion that holds no tear gas at all / an onion that makes you cry every time; and a step that was assumed to happen by itself / a whole dedicated enzyme that does it, found by a curry company",
  ours: "one vertical 9:16 picture, the deadpan onion at the bottom and a huge human eye at the top, joined by the camera's crane up the vapour; the meter starts at a true 0 on frame one; the second turn takes the found enzyme away and counts 1,544 down to 1",
  constraint: "no hands and no cook's face: only the onion, the knife moving alone, and one eye; the eye is always at the top, the onion always at the bottom",
  risk: "the payoff is an enzyme ratio from a lab plant nobody can buy, not a kitchen trick; and the hero never cries, it only watches",
  cut: "beats: the kitchen tips, a garlic comparison, the Ig Nobel 2013 at Harvard (to the caption), the changed sulfur profile (to the caption), a separate beat naming alliinase; lines: 'There's a whole paper on this', 'the gene has a name too', the sulfuric-acid myth (unsourced, never said)",
  signature: "the camera rides one tear molecule up from the onion to the giant eye at the top of the frame; 'Curry people. Motive.'",
};

export const CHARACTER = {
  take: "the onion isn't leaking anything at you: a whole one holds none of the stuff, and it builds the tear gas fresh, with a whole enzyme for the job that nobody spotted until a curry company's chemists did in 2002",
  delight: "the decimal-level precision of 1,544-fold, and that the chemists who solved it work for a company whose curry starts with chopped onions; the molecule's full name, said once",
  joke: "b1 the plate says 0 while she asks why she always cries; b2 took that personally; b6 'Curry people. Motive.'; b7 'I practised that.' (the long name); b10 her losing bet of ten times; b12 counted down to the four; b13 'Lab onions only, sadly.'",
  after: "b12: 'Oh, come on. Off by a little. Somebody counted all the way down to the four.' (concedes her bet, delights in the exact count, never reads the number back)",
  bit: "the insider word, once: 'syn-propanethial S-oxide' with 'I practised that.'; the plain leak is b14's answer line, no joke added",
};

const BPM = 104;
const STARTS = Object.fromEntries(planShort({ bpm: BPM, voice: VOICE, beats: BEATS }).beats.map((b) => [b.id, b.start]));
const S = (id) => STARTS[id];
export const PAYOFF = S("b11") + 0.2;
/** The live number's values: no tear gas in the whole onion (L1), a cut onion's full release drawn as 100 (an index, not a measurement), and the enzyme ratio (L11). */
export const NONE = 0, FULL = 100, RATIO = 1544;

export default {
  title: "why do onions make you cry?",
  bpm: BPM,
  voice: VOICE,
  question: "why do onions make you cry?",
  // one dominant hue: onion-skin gold; kept: the enzyme rose and the cell blue as small accents
  grade: { hue: 42, pull: 0.04, keep: [345, 210], keepWidth: 36, satCap: 0.95, vibrance: 0.28, gamma: 0.97, shadow: 0.24, shadowEnd: 0.2, lift: 0.05 },
  beats: BEATS,
  // The live number. On the board it is a drawn index of tear gas released: 0 for the whole onion (L1, true from frame one),
  // up to 100 once the second enzyme is working (b7). At turn 2 it relabels to 'tear enzyme' and shows the normal onion's
  // activity relative to the best silenced lab line: 1,544 falling to 1 at the payoff (L11). For the loop it returns to the
  // whole onion's 0. The index is a drawing, labelled in the ledger under "Drawn, not measured".
  meter: {
    label: "tear gas", unit: "%", start: NONE, decimals: 0,
    segments: [
      { at: S("b4") + 1.5, over: 0.6, to: 3, ease: "out" },
      { at: S("b7") + 1.0, over: S("b8") - S("b7"), to: FULL, ease: "inOut" },
      { at: S("b10"), over: 0.4, to: RATIO, ease: "out", label: "tear enzyme", unit: "×" },
      { at: S("b10") + 3.0, over: PAYOFF - S("b10") - 3.0, to: 1, ease: "in" },
      { at: S("b14"), over: 0.5, to: FULL, ease: "out", label: "tear gas", unit: "%" },
      { at: S("b15") + 0.3, over: 1.2, to: NONE, ease: "inOut" },
    ],
    payoffAt: "b11+0.2",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Imai et al., Nature 419 (2002); Eady et al., Plant Physiology 147 (2008): silencing the onion's lachrymatory factor synthase cut its activity up to 1,544-fold. See research/ledger.md.",
  },
  sound: {
    music: {
      style: "pluck", key: "D", mode: "major", progression: ["I", "vi", "IV", "V"], seed: 205, level: -1, drums: "soft", swing: 0.1,
      sections: [
        { from: "b1", energy: 3 }, { from: "b3", energy: 2 }, { from: "b6", energy: 4 }, { from: "b8", energy: 3 },
        { from: "b9", energy: 2 }, { from: "b11", energy: 1 }, { from: "b12", energy: 3 }, { from: "b14", energy: 2 }, { from: "b15", energy: 3 },
      ],
    },
    sfx: [
      { at: "b1+0.5", file: "ui/enamel-glint-shimmer-t1", level: -10 },
      { at: "b3+0.6", file: "impacts/block-rim-clunk", level: -9 },
      { at: "b3+2.2", file: "ui/bubble-pop", level: -10 },
      { at: "b4+1.0", file: "ui/heavy-toggle-click-lock-t1", level: -10 },
      { at: "b6+0.3", file: "transitions/dive-whoosh", level: -9 },
      { at: "b7+1.0", file: "ui/bubble-pop", level: -9 },
      { at: "b8+0.2", file: "transitions/surface-whoosh-up-t1", level: -8 },
      { at: "b8+3.5", file: "foley/underwater-bubble-rise-t1", level: -11 },
      { at: "b9+0.3", file: "foley/cartoon-plop-t1", level: -10 },
      { at: "b10+3.0", file: "machines/filament-warm-up-t1", level: -11 },
      { at: "b11", file: "impacts/wow-whomp-hit-t1", level: -7 },
      { at: "b13+0.5", file: "impacts/block-rim-clunk", level: -10 },
      { at: "b14+1.0", file: "foley/underwater-bubble-rise-t1", level: -12 },
      { at: "b15", file: "transitions/dive-whoosh", level: -9 },
    ],
  },
};
