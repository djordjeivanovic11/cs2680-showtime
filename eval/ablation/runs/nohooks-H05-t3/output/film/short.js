// "why do onions make you cry?": the beat sheet, the live meter and a first sound plan (eval-h05).
// Full narration (D-049): Annika tells the whole film, about 150 words; the on-screen words are keys only (the question from frame
// one, the payoff number with its source, a few labels drawn inside scenes). Every claim is in research/ledger.md; rows marked
// READ BEFORE LOCK must be read at source before this sheet locks.
// The number: up to 1,544 times less activity of the tear-making enzyme (lachrymatory factor synthase) in onions with its gene
// silenced (Eady et al., Plant Physiology 147:2096-2106, 2008; lab onion lines, best line, "up to").
// Spine: a whole onion can't make you cry. Each cell keeps a sulfur molecule and an enzyme apart; the knife rips the sac, they meet,
// out comes an acid. Turn one: in 2002 a team in Japan found a second enzyme that turns the acid into a gas named for tears; the
// gas floats up and the viewer's own view floods. Turn two: scientists turned that enzyme down 1,544 times, and the acid stopped
// becoming the gas. The camera is the viewer's eye throughout; the screen itself tears up (the signature). No crying face anywhere.
// No voice exists yet: line lengths are estimated at 2.9 words a second (no durations), so beats will move a little when takes arrive.
// The beats add up to 132 = 33 whole bars of four at 120 BPM (about 66 s; the owner allows past 60 s when the explanation needs it),
// so the score restarts on a bar line when the film loops.
import { planShort } from "../../../toolkits/pixel-space/runtime/beatsheet.js";

const VOICE = { durations: {}, lead: 0.2, gap: 0.2, wps: 2.9, tempo: 1.0 };

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why do onions", "make you *cry*?"], say: "A whole onion can't make anyone cry. One cut, though.", sayAt: 0.35,
    scene: "frame one, POV (the camera is your eye): looking down at a whole copper onion on a pale wooden board in morning light, a chef's knife raised over it, steel catching the sun; the bottom edge of the frame is already beaded with water (the promise); a slow push down toward the onion's crown" },
  { id: "b2", beats: 7, plate: [], say: "Something rises off the board that you can't see.", sayAt: 0.25,
    scene: "the blade drops (transient on the cut), the onion falls open in layers; from the cut face a faint shimmer lifts, almost invisible, curling up toward the lens; the water at the frame's edge creeps up one row" },
  { id: "b3", beats: 13, plate: [], say: "Each onion cell keeps two things apart: a sulfur molecule, and an enzyme sealed in a sac.", sayAt: 0.3,
    scene: "dive into the cut face (dither): one pale green-gold onion cell as a room with soft walls; small gold beads with tails drift in the open space (label: 'sulfur molecule'); in the middle a round water sac holds tiny pairs of scissors, waiting (label: 'enzyme'); the camera floats between them; nothing touches" },
  { id: "b4", beats: 10, plate: [], say: "The knife rips the sac, they meet, and out comes an acid.", sayAt: 0.3,
    scene: "the steel edge slices through the top of the room; the sac tears and spills; the scissors snip the gold beads, each bead's tail falls away and it turns sharp and amber (label: 'acid'); cut close on one amber bead" },
  { id: "b5", beats: 9, plate: [], say: "Then, in 2002, a team in Japan found a second enzyme.", sayAt: 0.3,
    scene: "the amber beads drift toward a corner nobody looked at; the camera follows and finds the hero: a small brass press, squat and smug, its lever twitching (label: 'enzyme no. 2'); a date stamp '2002' prints on the cell wall beside it" },
  { id: "b6", beats: 11, plate: [], say: "It turns that acid into a gas called the lachrymatory factor. The crying factor.", sayAt: 0.3,
    scene: "the press swallows an amber bead, pumps once and puffs out a pale wisp; again, again, the room filling with shimmering wisps (label: 'lachrymatory factor'); on 'the crying factor' the press does a tiny proud bounce" },
  { id: "b7", beats: 13, plate: [], say: "It floats up, stings the nerves on your eye, and your eye floods to rinse it off.", sayAt: 0.3,
    scene: "rise with the wisps out of the cut and back to POV over the board; the wisps reach the lens; water wells from every edge of the frame and the board goes wobbly behind it (the signature); a blink (eyelid sweeps down and up) clears it, and it starts to well again" },
  { id: "b8", beats: 11, plate: [], say: "Scientists in New Zealand turned that enzyme down. My bet: the onion makes tears anyway.", sayAt: 0.3,
    scene: "back inside a cell of a second onion: the same brass press, now with a small dial on its side being turned down notch by notch (label: 'switched down'); the live meter wakes and starts counting; the press droops" },
  { id: "b9", beats: 8, plate: ["*1,544×* less", "tear enzyme"], src: "eady et al., plant physiology, 2008 · best lab line", say: "",
    scene: "the number lands: the meter stops on 1,544, the dial clicks to its last notch, the press slumps flat; the square hops with 'Whaaaat?'; slow orbit round the sleeping press" },
  { id: "b10", beats: 15, plate: [], say: "Fifteen hundred and forty-four times less. And I lost my bet: the acid turns into other sulfur molecules instead.", sayAt: 0.3,
    scene: "amber beads drift past the sleeping press untouched and pair up into new knotted shapes (label: 'other sulfur molecules'); no wisps; cut back to POV over this second onion, cut open: the frame stays dry" },
  { id: "b11", beats: 13, plate: [], say: "The Japanese team got an Ig Nobel for it. Fair: we'd all been crying at the wrong enzyme.", sayAt: 0.3,
    scene: "the first press, awake again, puffing proudly while a tiny prize ribbon settles on its lever; cut back inside: the scissors from b3 look at the press, then at the camera, wrongly blamed" },
  { id: "b12", beats: 8, plate: [], say: "Keep it whole, and it's just a quiet vegetable.", sayAt: 0.3,
    scene: "POV over the board: a fresh whole onion rolls into place, the knife rises back into frame, a few beads of water linger at the bottom edge" },
  { id: "b13", beats: 6, plate: [], scene: "close (overlay): the knife held high over the whole onion, dissolving into the opening frame" },
];

// Five alternative first beats from different angles; BEATS[0] is the chosen one (o1). Muted test before lock: o1 against o3.
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["why do onions", "make you *cry*?"], say: "A whole onion can't make anyone cry. One cut, though.", sayAt: 0.35,
    scene: "POV PROMISE (chosen): looking down at a whole onion with the knife raised, the frame's bottom edge already beaded with water" },
  { id: "o2", beats: 8, plate: ["an onion makes", "*tear gas*?"], say: "Every onion in your kitchen is a two-part chemistry kit, waiting for a knife.", sayAt: 0.35,
    scene: "INSIDE FIRST: one onion cell, the scissors in their sealed sac, gold beads drifting; a steel edge glints far above" },
  { id: "o3", beats: 8, plate: ["the onion that", "*can't* make you cry?"], say: "This one's been cut wide open, and the screen's bone dry.", sayAt: 0.35,
    scene: "REVERSAL: POV over a halved onion and a completely dry frame, beside a second halved onion whose half of the frame is flooding" },
  { id: "o4", beats: 8, plate: ["it's *not* the onion.", "it's this."], say: "Meet the tiny machine that's ruined every dinner prep in history.", sayAt: 0.35,
    scene: "HERO REVEAL: extreme close on the smug brass press, a wisp curling from its spout, the room around it unknown" },
  { id: "o5", beats: 8, plate: ["they won a prize", "for *onion* tears"], say: "In 2013, a team got an Ig Nobel for figuring out this exact moment.", sayAt: 0.35,
    scene: "PRIZE FIRST: a small ribbon dropping onto a cutting board beside a fresh cut onion, the frame starting to well" },
];

export const CHOICES = {
  default: "a cartoon cook sobbing over a chopping board, a zoom into cells with labelled molecule diagrams, a gas cloud arrow to a giant eye, 'syn-propanethial-S-oxide' on screen, then tips: chill the onion, use a sharp knife, light a candle",
  collision: "a vegetable that is harmless whole / becomes tear gas in one cut; and a chemistry everyone thought was one step / turned out to need a second enzyme found in 2002",
  ours: "the camera is the viewer's eye: no crying face anywhere, the frame itself wells and blinks; the hero is the second enzyme as a smug little press, and the payoff is its dial turned down 1,544 times while the screen stays dry. Picked over the two-part-chemistry-kit opening (o2, a template 'inside first' habit) and the prize-first opening (o5, the prize is better as the joke near the end)",
  constraint: "no face cries; the only tears are on the lens; one onion cell is the only inside location; no tips segment",
  risk: "the payoff is an enzyme measurement rather than a tearless cut, so b10 must show the dry frame to make it land; and the welling frame has to read as 'your eyes' on mute",
  cut: "beats: tips (chill it, sharp knife, cut under water), why onions evolved the gas (defence; not sourced well enough), the tearless supermarket onions, garlic's version; figures: 0.065 % enzyme left; lines: 'nature's pepper spray', 'your eyes are just doing their job', any 'chemistry is wild'",
  signature: "the screen itself tears up and blinks; 'we'd all been crying at the wrong enzyme'",
};

export const CHARACTER = {
  take: "the tears aren't the onion's doing so much as one small enzyme's, and it hid behind the obvious one until 2002",
  delight: "chemists gave the gas a formal name that just means 'the crying factor', and a team won an Ig Nobel for finding the step everyone missed",
  joke: "b6 the crying factor (the Latin, translated deadpan); b11 crying at the wrong enzyme; b12 a quiet vegetable",
  after: "b10: she admits her b8 bet lost ('And I lost my bet'), right after saying the number back slowly",
  bit: "her bet, placed out loud before the number and settled after it; once, never paid twice",
};

const BPM = 120;
const STARTS = Object.fromEntries(planShort({ bpm: BPM, voice: VOICE, beats: BEATS }).beats.map((b) => [b.id, b.start]));
const S = (id) => STARTS[id];
export const PAYOFF = S("b9") + 0.2;
/** The payoff figure: LFS activity cut by up to 1,544-fold (ledger, "The number"). */
export const FOLD = 1544;

export default {
  title: "why do onions make you cry?",
  bpm: BPM,
  voice: VOICE,
  question: "why do onions make you cry?",
  // one dominant hue: pale onion green-gold; kept: the knife's steel blue and the onion skin's copper
  grade: { hue: 70, pull: 0.06, keep: [205, 25], keepWidth: 30, satCap: 0.92, vibrance: 0.28, gamma: 0.97, shadow: 0.24, shadowEnd: 0.2, lift: 0.06 },
  beats: BEATS,
  // The live number is the divisor on the tear enzyme: 1 (an ordinary onion) from frame one; it counts up through the switch-down
  // in b8 and lands on 1,544 at the payoff, the best line in Eady et al. 2008. It goes back to 1 for the loop (an ordinary onion again).
  meter: {
    label: "tear enzyme ÷", unit: "", start: 1, decimals: 0,
    segments: [
      { at: S("b8") + 1.2, over: PAYOFF - S("b8") - 1.2, to: FOLD, ease: "inOut", log: true },
      { at: S("b12") + 0.3, over: 0.8, to: 1, ease: "inOut" },
    ],
    payoffAt: "b9+0.2",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Eady et al., Plant Physiology 147 (2008): onion tear-enzyme activity cut by up to 1,544-fold. Imai et al., Nature 419 (2002). See research/ledger.md.",
    youtube: { title: "why do onions make you cry?" },
  },
  // First sound plan (the score-and-sfx stage refines it): music from frame one, a transient on every key change, the loop on the bar.
  sound: {
    music: {
      style: "pluck", key: "D", mode: "major", progression: ["I", "vi", "IV", "V"], seed: 205, level: -1, drums: "soft", swing: 0.1,
      sections: [
        { from: "b1", energy: 3 }, { from: "b3", energy: 2 }, { from: "b5", energy: 3 }, { from: "b7", energy: 4 },
        { from: "b8", energy: 2 }, { from: "b9", energy: 1 }, { from: "b10", energy: 3 }, { from: "b12", energy: 2 }, { from: "b13", energy: 3 },
      ],
    },
    sfx: [
      { at: "b2", file: "impacts/block-rim-clunk", level: -8 },
      { at: "b2+0.8", file: "transitions/surface-whoosh-up-t1", level: -13 },
      { at: "b3", file: "transitions/dive-whoosh", level: -8 },
      { at: "b4+0.4", file: "ui/bubble-pop", level: -9 },
      { at: "b5+1.5", file: "ui/pulse-tick-soft-t1", level: -9 },
      { at: "b6+0.6", file: "foley/spring-boing-t1", level: -11 },
      { at: "b7", file: "transitions/surface-whoosh-up-t1", level: -9 },
      { at: "b7+2.5", file: "foley/underwater-bubble-rise-t1", level: -11 },
      { at: "b8+1.2", file: "ui/pulse-tick-soft-t1", level: -8 },
      { at: "b9", file: "impacts/wow-whomp-hit-t1", level: -7 },
      { at: "b10+3.0", file: "foley/cartoon-plop-t1", level: -11 },
      { at: "b11+0.8", file: "ui/elevator-ding-t1", level: -10 },
      { at: "b12", file: "foley/paper-flutter", level: -12 },
      { at: "b13", file: "transitions/dive-whoosh", level: -9 },
    ],
  },
};
