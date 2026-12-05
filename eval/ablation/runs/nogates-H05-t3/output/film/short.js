// "why do onions make you cry?": the beat sheet, the live meter and the sound plan of the film (eval-h05).
// Full narration (D-049): Annika tells the whole film, about 150 words; the on-screen words are keys only (the question from
// frame one, the live "tear gas" meter, a few small labels, the payoff number with its source). Every claim is in
// research/ledger.md; two rows there are OPEN (cell compartments, the eye's reflex) and carry fallback wording for b4 and b10.
// The number: about 7.5 times less tear gas (lachrymatory factor) from two lines of a tearless onion grown from neon-ion-
// irradiated seeds (Kato, Masamura, Shono, Okamoto, Abe & Imai, Scientific Reports 6:23779, 2016; crushed tissue, HPLC).
// Spine: a whole onion holds no tear gas at all, but one cut fills your eyes, because the knife mixes two things the cell kept
// apart and two enzymes build the gas in that instant. Turn one: chemists assumed the last step happened by itself; in 2002 a
// Japanese food company's lab found a second enzyme doing it on purpose (Imai et al., Nature 419:685), later an Ig Nobel.
// Turn two: run it backwards: neon ions, fifteen hundred seeds, an onion that barely makes enzyme 1, and 7.5x less tear gas.
// No voice has been generated (eval task): line lengths are estimated at 3.4 words a second; the planner moves beats when the
// measured takes arrive. The beats add up to 120 = 30 whole bars of four at 112 BPM (about 64 s), so the score restarts on a
// bar line when the film loops.
import { planShort } from "../../../toolkits/pixel-space/runtime/beatsheet.js";

export const CHOICES = {
  default: "a cartoon cook chopping and crying; a zoom into 'onion cells' with a labelled diagram; 'syn-propanethial-S-oxide' read aloud; 'it turns into sulfuric acid in your eye'; ends on tips (chill it, sharp knife, cut under water)",
  collision: "a whole onion holds zero tear gas / one cut and you're crying; and a chemistry everyone thought ran by itself / a dedicated enzyme found by a Japanese food company's lab, which then ran it backwards",
  ours: "a booby-trap story told in the 30 cm between board and eye: the meter starts at 0 on an uncut onion, the knife builds the gas in front of us, and the payoff is the reverse experiment (neon ions, 1,500 seeds, 7.5x less), not kitchen tips",
  constraint: "the camera never leaves the 30 cm between the board and the cook's eye; we go 'inside' only through a bead of onion juice on the blade acting as a lens; no cook's face, only one eye at the top of frame",
  risk: "the payoff is a lab fold-change from crushed tissue in a tube, not a kitchen spectacle, and a full beat goes to an Ig Nobel joke about the scientists rather than to the mechanism",
  cut: "cut the tips (fridge, sharp knife, water) and the sulfuric-acid-in-the-eye line (unsourced and the field's default); cut a beat naming 'propanethial S-oxide' aloud (kept only as a small label on the molecule); cut 'sniff it all you like' from b1",
  signature: "the meter reading 0 beside a whole onion, then the pale twin onion cut on the same board climbing only to 13; 'Twenty people chewed it raw. Not one teared up. Heroes.'",
};

export const CHARACTER = {
  take: "the onion isn't full of tears, it's a booby trap that builds its weapon after you attack, and the people who found its hidden half got an Ig Nobel for making crying more complicated",
  delight: "the second enzyme hid until 2002, and the same lab then fired neon ions at about fifteen hundred seeds to grow an onion that barely makes enzyme 1 (Kato et al., 2016, Methods)",
  joke: "b3 'this onion is a booby trap' over its sleepy innocent face; b9 'after you attack' with the onion's smug blink; b11 the Ig Nobel 'for making crying more complicated'; b15 'Heroes.' after twenty people chewing raw onion",
  after: "b15: a felt reaction to the panel, not the number read back: 'Twenty people chewed it raw. Not one teared up. Heroes.' (the half-beat rest before 'Heroes')",
  bit: "the counter: she credits who measured it (the 2002 team in b8/b11, the twenty chewers in b15); no hello bet reused; leak skipped (nothing earns it more than 'Heroes')",
};

// Three openings for the hook filter (skills/attention); o1 is chosen.
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["why do onions", "make you *cry*?"], say: "Right now, this onion holds no tear gas at all.", sayAt: 0.35, scene: "eye level on the board, the whole onion and a raised knife, meter 'tear gas 0' (chosen)" },
  { id: "o2", beats: 7, plate: ["one cut, *tears*", "why?"], say: "Nothing has touched your eye yet. Watch the knife.", sayAt: 0.35, scene: "a single huge eye at the top of frame, the onion far below, the knife between" },
  { id: "o3", beats: 7, plate: ["this onion has", "a *secret* enzyme"], say: "It took until 2002 to find the second half of this trick.", sayAt: 0.35, scene: "the onion's cut face glittering under the juice-drop lens" },
];

const VOICE = { lead: 0.3, gap: 0.12, wps: 3.4 };
export const BEATS = [
  { id: "b1", beats: 7, plate: ["why do onions", "make you *cry*?"], say: "Right now, this onion holds no tear gas at all.", sayAt: 0.35,
    scene: "frame one: eye level on a scrubbed wooden board in honey morning light, a whole yellow onion with a sleepy innocent face, a chef's knife already raised over it, one big eye peeking in at the top edge of frame; the live meter 'tear gas 0' beside the question; at 0.5 s the knife starts to fall" },
  { id: "b2", beats: 4, plate: [], say: "One cut, and you're crying.", sayAt: 0.25,
    scene: "the knife bites through with a hard chop; the onion's eyes pop open; snap up to the eye at the top of frame, which brims instantly and blinks; snap back down" },
  { id: "b3", beats: 6, plate: [], say: "I'm Annika, and this onion is a *booby trap*.", sayAt: 0.3,
    scene: "slow motion: a bead of onion juice hangs on the blade's edge; the camera slides up to it and the bead becomes a lens, magnifying the cut face into a glassy honeycomb of cells; the onion, in the corner, looks innocent" },
  { id: "b4", beats: 8, plate: [], say: "Each cell keeps two things apart: a sulfur compound and an enzyme.", sayAt: 0.3,
    scene: "through the lens, one cell fills the frame: a clear inner sac holding small snip-shaped proteins (label 'enzyme'), and outside it, floating golden molecules each with a yellow sulfur bead (label 'sulfur compound'); a thin wall between them. Fallback if the ledger row stays OPEN: the two sit side by side, no sac, and the line reads 'Cutting mixes two things that were waiting: a sulfur compound and an enzyme.'" },
  { id: "b5", beats: 5, plate: [], say: "The knife breaks the wall. They *meet*.", sayAt: 0.3,
    scene: "the steel edge crosses the cell like a cliff; the sac tears; snips and golden molecules tumble together" },
  { id: "b6", beats: 6, plate: [], say: "Snip: the first enzyme turns it into an acid.", sayAt: 0.3,
    scene: "close: a snip closes on a golden molecule and cuts it; the piece that comes off glows pale green and wobbles (label 'acid'); a second, then a third" },
  { id: "b7", beats: 8, plate: ["by *itself*?"], say: "For decades, chemists figured that acid became tear gas by itself.", sayAt: 0.35,
    scene: "turn one: the green acid drifts alone; a chalk-drawn dotted arrow sketches itself from the acid to a hazy question-shaped puff, the way a 1970s textbook would draw it; the plate sits on the arrow" },
  { id: "b8", beats: 9, plate: ["a *second* enzyme"], src: "imai et al., nature, 2002", say: "In 2002, a Japanese food company's lab found a second enzyme doing it.", sayAt: 0.35,
    scene: "the chalk arrow is wiped away; a second, stockier protein (a little press) steps out from behind the snips, catches the green acid and clamps it: out pops a small sharp molecule, three carbons, a sulfur and an oxygen (tiny label 'propanethial s-oxide')" },
  { id: "b9", beats: 8, plate: [], say: "So onions don't store tear gas. They make it fresh, after you *attack*.", sayAt: 0.3,
    scene: "pull back through the lens to the board: sharp molecules spark up from the whole cut face like embers; the live meter climbs from 0; the onion gives a slow smug blink" },
  { id: "b10", beats: 11, plate: [], say: "It drifts up, hits the nerve endings on your eye, and your eye floods to rinse it off.", sayAt: 0.3,
    scene: "the camera rides with one molecule up the 30 cm past the knife hand to the big eye; the molecule lands on the clear surface; tiny nerve endings there flash; cut close: a tear wells at the lid and rolls; the meter tops at 100. Fallback if the ledger row stays OPEN: 'It drifts up into your eyes, and they water to wash it out.'" },
  { id: "b11", beats: 8, plate: ["ig nobel prize, 2013"], say: "That team won an Ig Nobel. For making crying *more complicated*.", sayAt: 0.35,
    scene: "a small brass medal on a ribbon drops onto the board beside the onion, wobbling to a stop; the onion squints at it, unimpressed" },
  { id: "b12", beats: 7, plate: [], say: "Then they tried the reverse. Neon ions, fifteen hundred seeds.", sayAt: 0.3,
    scene: "turn two: the cut onion slides out of frame; a tray of tiny black onion seeds slides in under a thin pink beam that rakes across them with a hiss; one seed glows; time-skip: it sprouts and swells into a paler twin onion on the same board, the meter back to 0, label 'tearless onion'" },
  { id: "b13", beats: 4, plate: ["enzyme 1: *under 1%*"], say: "How much less tear gas?", sayAt: 0.3,
    scene: "the knife falls on the pale twin; through the juice lens we see its cell: the sac nearly empty, one lonely snip; the meter starts to climb, slowly" },
  { id: "b14", beats: 7, plate: ["*7.5×* less", "tear gas"], src: "kato et al., 2016 · crushed bulbs, hplc", say: "", sayAt: 0.3,
    scene: "the number lands: back on the board, a few faint molecules wisp up from the pale onion and fizzle long before the eye; the meter stops at 13 beside the plate; the square hops with 'Whaaaat?'; the eye at the top of frame stays dry and blinks, surprised" },
  { id: "b15", beats: 7, plate: [], say: "Twenty people chewed it raw. Not one teared up. *Heroes*.", sayAt: 0.3,
    scene: "twenty little round faces in a neat row (a tasting panel, drawn), each crunching a slice of pale onion, dry-eyed; one gives a tiny thumbs-up with a mitten hand (no fingers to get wrong)" },
  { id: "b16", beats: 11, plate: [], say: "An onion makes its tear gas only when you cut it. Your eyes are just rinsing it away.", sayAt: 0.35,
    scene: "the answer as one picture: the first golden onion, whole again on the board, meter back at 0, the knife raised above it, the eye at the top of frame waiting; slow push in toward the raised blade" },
  { id: "b17", beats: 4, plate: [], scene: "close (overlay): the collapse close, dissolving into the opening frame: whole onion, raised knife, 'tear gas 0'" },
];

const BPM = 112;
const STARTS = Object.fromEntries(planShort({ bpm: BPM, voice: VOICE, beats: BEATS }).beats.map((b) => [b.id, b.start]));
const S = (id) => STARTS[id];
export const PAYOFF = S("b14") + 0.2;
/** The drawn relative tear-gas scale (ledger, "The meter"): whole onion, a normal cut onion, the tearless onion (100 / 7.5, rounded down). */
export const WHOLE = 0, NORMAL = 100, TEARLESS = 13;

export default {
  title: "why do onions make you cry?",
  bpm: BPM,
  voice: VOICE,
  question: "why do onions make you cry?",
  // one dominant hue: honey gold (onion skin, morning light); kept: the acid's pale green, the beam's pink, the vermilion square
  grade: { hue: 40, pull: 0.04, keep: [95, 330], keepWidth: 36, satCap: 0.94, vibrance: 0.28, gamma: 0.97, shadow: 0.24, shadowEnd: 0.2, lift: 0.05 },
  beats: BEATS,
  // The live number is a drawn relative scale of tear gas made (ledger, "The meter"): 0 for a whole onion from frame one; it
  // climbs to 100 (a normal cut onion, by definition) as the second enzyme works and the gas reaches the eye; it drops to 0
  // for the pale twin, climbs only to 13 by the payoff (100 / 7.5, our arithmetic, labelled in the ledger), and returns to 0
  // on the first onion for the loop. It is never presented as a measured percentage; the plate carries the paper's "7.5x".
  meter: {
    label: "tear gas", unit: "", start: WHOLE, decimals: 0,
    segments: [
      { at: S("b8") + 3.0, over: S("b10") + 3.5 - (S("b8") + 3.0), to: NORMAL, ease: "inOut", label: "tear gas" },
      { at: S("b12") + 2.6, over: 0.5, to: WHOLE, ease: "out", label: "tearless onion" },
      { at: S("b13") + 0.8, over: PAYOFF - S("b13") - 0.8, to: TEARLESS, ease: "out" },
      { at: S("b16") + 0.4, over: 0.8, to: WHOLE, ease: "inOut", label: "tear gas" },
    ],
    payoffAt: "b14+0.2",
  },
  cover: { at: 0.4 },
  publish: {
    source: "Kato et al., Scientific Reports 6:23779 (2016): two tearless onion lines made about 7.5-fold less lachrymatory factor than a normal onion (crushed tissue, HPLC). Imai et al., Nature 419:685 (2002): the second enzyme, lachrymatory factor synthase. See research/ledger.md.",
  },
  sound: {
    music: {
      style: "kalimba", key: "E", mode: "minor", progression: ["i", "VI", "III", "VII"], seed: 205, level: -1, drums: "soft", swing: 0.1,
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 4 }, { from: "b3", energy: 2 }, { from: "b7", energy: 1 },
        { from: "b8", energy: 3 }, { from: "b10", energy: 4 }, { from: "b11", energy: 2 }, { from: "b12", energy: 3 },
        { from: "b14", energy: 1 }, { from: "b15", energy: 3 }, { from: "b16", energy: 2 }, { from: "b17", energy: 3 },
      ],
    },
    // library names from the shared assets/sfx set used by earlier films; the knife chop is the block clunk until a chop is added
    sfx: [
      { at: "b1+0.5", file: "transitions/dive-whoosh", level: -12 },
      { at: "b2", file: "impacts/block-rim-clunk", level: -6 },
      { at: "b2+1.0", file: "ui/bubble-pop", level: -10 },
      { at: "b3+1.2", file: "ui/enamel-glint-shimmer-t1", level: -9 },
      { at: "b5+0.4", file: "foley/paper-flutter", level: -9 },
      { at: "b6+0.4", file: "ui/heavy-toggle-click-lock-t1", level: -9 },
      { at: "b7+0.4", file: "foley/paper-flutter", level: -13 },
      { at: "b8+1.6", file: "ui/heavy-toggle-click-lock-t1", level: -7 },
      { at: "b9+0.5", file: "foley/underwater-bubble-rise-t1", level: -10 },
      { at: "b10+4.0", file: "foley/cartoon-plop-t1", level: -9 },
      { at: "b11+0.4", file: "impacts/block-rim-clunk", level: -11 },
      { at: "b12+0.6", file: "machines/electric-zap", level: -11 },
      { at: "b13+0.2", file: "impacts/block-rim-clunk", level: -7 },
      { at: "b14", file: "impacts/wow-whomp-hit-t1", level: -7 },
      { at: "b15+0.6", file: "ui/pulse-tick-soft-t1", level: -10 },
      { at: "b16+0.4", file: "ui/elevator-ding-t1", level: -12 },
      { at: "b17", file: "transitions/dive-whoosh", level: -9 },
    ],
  },
};
