// "why do onions make you cry?": the beat sheet, the live meter and the sound plan (Why Arcade, eval-h05). 116 BPM.
// Full narration (D-049): Annika tells the minute, about 155 words; `*word*` marks the word the music hits. Words on screen are keys
// only (the question, the live number, a few labels). Every claim is in research/ledger.md (L-numbers in the scene notes).
// Constraint: the whole film is ONE knife stroke in slow motion, as if shot at 20,000 frames a second (the study's camera speed, L16).
// The blade never leaves the frame; every picture is at its edge or inside the cut. No hands, no chopping-board montage, no tips list.
// Route: frame one is a chef's knife resting on a whole yellow onion that has done nothing yet; the tear chemical doesn't exist (L4);
// inside the cell two rooms (ingredient, enzyme, L5); the blade breaks the wall and they meet; turn 1: it doesn't even make itself, a
// second enzyme does (L6, L7; the Ig Nobel, L8); the guess (walk, bike, car?); the skin bursts and the drops fly at up to 40 m/s (L1,
// the square hops); why it bursts (L9); the mist rises to an eye and the tears come (L10-L12); turn 2: two blade edges, 0.9 and 13 µm,
// the dull one throws up to forty times more drops (L14); the answer; who filmed it (L16); the follow line; the footage rewinds into
// frame one.
// Spine: an onion looks like it holds something that stings, but a whole onion holds no tear chemical, because cutting mixes an
// ingredient and an enzyme kept in separate rooms, a second enzyme makes the tear chemical, and the blade squeezes the juice under the
// tough skin until it bursts out at up to 40 m/s, a mist that rises to your eye; a dull blade throws up to forty times more of it.
// No voice has been generated: line lengths are estimated by the planner at the narrator's pace (wps), so beats may move a little
// when the real takes arrive (skills/voiceover writes audio/voice-durations.js; import it then, as in chili-feels-hot).
import { planShort } from "../../../toolkits/pixel-space/runtime/beatsheet.js";

const VOICE = { lead: 0.12, gap: 0.12, wps: 3.7 };

export const BEATS = [
  { id: "b1", beats: 7, plate: ["why do onions", "make you *cry*?"], say: "Whole, this onion couldn't make anyone *cry*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L4): extreme low macro along a chef's knife, its steel edge resting on the glossy copper skin of a whole yellow onion that fills the lower half; the onion has a face and looks cross-eyed up at the blade, calm; cool blue kitchen-window light on the steel, a warm rim on the copper; a small drawn tag '20,000 frames a second' in a corner (L16, style, not their footage); the live number '0' beside the square. At 0.5 s the edge dents the skin a hair (slow motion: the transient is a low steel creak) and the onion's eyes widen; the camera begins one slow dolly along the edge toward the dent" },
  { id: "b2", beats: 6, plate: ["whole onion:", "*harmless*"], say: "I'm Annika, and the tear chemical doesn't exist *yet*.", sayAt: 0.1, reveal: true,
    scene: "the dolly reaches the dent; the skin's surface turns see-through under the edge (a dithered x-ray window), showing rows of glassy cells beneath, all intact; the onion looks at us, unbothered (L4)" },
  { id: "b3", beats: 8, plate: [], say: "Each cell keeps a sulfur ingredient here, and an enzyme locked in *there*.", sayAt: 0.1, reveal: true,
    scene: "push through the window into ONE cell (the blade's edge still crosses the top of frame, huge): two rooms; amber beads of ingredient drift in the open cell body ('here'), small blue enzyme shapes sit sealed inside a round inner sac ('there'); drawn labels 'ingredient' and 'enzyme' (L5); the edge presses down, the cell wall bowing" },
  { id: "b4", beats: 7, plate: ["cut =", "*mix*"], say: "Break the wall, they meet, and the chemistry starts right *there*.", sayAt: 0.1, reveal: true,
    scene: "the edge splits the cell wall and the sac in one slow tear (a wet pop); blue enzyme shapes spill into the amber beads; where they touch, small sparks (drawn, not chemistry you could see, ledger 'Drawn'); the meter stays 0: nothing has left the onion yet" },
  { id: "b5", beats: 7, plate: [], say: "Everyone assumed the tear chemical then just formed on its *own*.", sayAt: 0.1, turn: true,
    scene: "turn 1 set-up (L6): the sparks leave a cloud of half-made pale-green specks hanging still; one speck tries to fold itself into a finished shape and fails, wobbling; the camera holds close, a beat of music drops out" },
  { id: "b6", beats: 8, plate: [], src: "imai et al., nature 2002", say: "Nope. A second enzyme makes it, and that won an Ig Nobel, *deservedly*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L7, L8): a second, smaller enzyme shape (a different silhouette and colour: steel blue with a notch) bustles in and snaps each half-made speck into a finished pale-green droplet of tear chemical, one after another like a stamp; a tiny trophy-shaped glint flashes over it at 'Ig Nobel' (drawn, no logo, no real trophy design); the finished specks crowd up against the blade's underside" },
  { id: "b7", beats: 8, plate: ["how *fast*?"], say: "It still has to reach your face. I'd have bet *bike*.", sayAt: 0.1, reveal: true,
    scene: "the guess: pull back out of the cell to the cut line under the blade; the copper skin bulges around the edge, glowing with pressure, the juicy layer under it straining (L9, not yet named); beside the meter three small tags hang: 'walk', 'bike', 'car' (options, ledger 'Drawn'); the 'bike' tag swings as she says it; the meter ticks at 0; the music thins to a held note" },
  { id: "b8", beats: 6, plate: ["up to *40 m/s*"], src: "wu et al., pnas 2025 · high-speed video",
    scene: "THE NUMBER (L1, L2): the skin gives; a jet of juice drops fires out from both sides of the blade straight past the lens in slow motion, the first ones fastest; the meter slams 0 to 40 in step with the burst; the 'car' tag lights and the 'bike' tag falls off its string; the square hops with 'Whaaaat?'; the voice rests; the onion's face stays calm, a single drop on its cheek" },
  { id: "b9", beats: 5, plate: [], say: "Faster than highway traffic. Off a *vegetable*.", sayAt: 0.2,
    scene: "her reaction (L3, ours): the camera tracks one fast drop outward as it streaks over the board's edge; a tiny drawn car icon is overtaken by it; the meter starts to fall as the drops slow (L2)" },
  { id: "b10", beats: 9, plate: [], say: "The tough skin holds, so the juicy layer underneath gets squeezed until it *bursts*.", sayAt: 0.1, reveal: true,
    scene: "the because (L9), a cutaway INSIDE the cut, replaying the last instant slower: a cross-section at the edge; a thin, tough, paper-coloured skin on top (drawn label 'tough skin') bends but holds while the plump layer under it (label 'juicy layer') swells and glows with pressure; then the skin snaps and the pressure vents as the jet of drops; the meter replays the climb to 40 and falls again" },
  { id: "b11", beats: 10, plate: [], say: "The mist drifts up, hits the nerves in your eye, and they set off the *tears*.", sayAt: 0.1, reveal: true,
    scene: "(L10, L11, L12) the jet's trailing juice stretches into threads that snap into a fine floating mist, rising slowly; the camera tilts up with it to a huge drawn human eye at the top of the frame (no face, no person); the mist reaches the eye's surface, thin nerve lines under it light up one after another (label 'nerves'), and a tear wells and falls in slow motion past the blade; the meter falls toward 1 (L1 low end, label 'mist')" },
  { id: "b12", beats: 8, plate: ["sharp vs *dull*"], src: "wu et al. 2025", say: "The blunt one threw up to forty times more drops. Forty, *again*.", sayAt: 0.2, turn: true,
    scene: "turn 2 (L14, L15): the frame splits down the middle along the blade: two edges seen end-on at micrometre scale, a fine sharp one labelled '0.9 µm' and a rounded dull one labelled '13 µm'; both press into the same onion skin; the sharp one parts it with a few slow drops, the dull one bursts a dense, faster spray; on 'again' the meter flashes 40 once (the coincidence, said as a gag, no new figure on screen)" },
  { id: "b13", beats: 10, plate: ["no cut,", "*no tears*"], say: "Onions don't hold tears. Cutting makes the chemical, and a dull knife fires it at *you*.", sayAt: 0.2, answer: true,
    scene: "THE ANSWER (L4, L7, L12, L14): back to one frame, the dull blade's spray rising toward the eye at the top and the calm onion at the bottom, everything in one picture: blade, burst, mist, eye; a slow push in on the onion's calm face" },
  { id: "b14", beats: 6, plate: [], say: "Zixuan Wu filmed this at twenty thousand frames a *second*.", sayAt: 0.1, reveal: true,
    scene: "the counter (L16): the corner tag '20,000 frames a second' grows and a film-strip of frames peels out of it along the blade, each frame the burst a hair further on (our drawing of the method, not their footage); the drops in the strip hang still" },
  { id: "b15", beats: 5, plate: [], say: "Every answer here comes with its *paper*.", sayAt: 0.1, follow: true,
    scene: "the follow line: the film-strip curls into a single page with 'pnas 2025' at its corner, which slides under the blade and lies flat on the board" },
  { id: "b16", beats: 8, plate: [],
    scene: "the loop (no voice): the footage rewinds, fast then slowing: the tear climbs back into the eye, the mist folds into threads and back into the cut, the drops fly back into the skin, the cell sac reseals, the skin un-dents; the meter rolls 40, then down to 0; the blade lifts a hair and settles on the whole onion, which looks cross-eyed up at it again (frame one, within 6/255)" },
  { id: "b17", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats, each from a different angle; BEATS[0] is the chosen one (o1). Muted first-3-s test still to run.
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["why do onions", "make you *cry*?"], say: "Whole, this onion couldn't make anyone *cry*.", sayAt: 1.0,
    scene: "IMPENDING EVENT (chosen): the knife resting on a whole onion with a face, slow motion, '20,000 frames a second'; the edge dents the skin at 0.5 s" },
  { id: "o2", beats: 7, plate: ["onion spray:", "*40 m/s*?"], say: "This juice is outrunning traffic, and it's heading for your *eye*.", sayAt: 1.0,
    scene: "SPECTACLE FIRST: the burst already mid-flight, drops streaking past the lens toward a huge eye at the top of frame" },
  { id: "o3", beats: 7, plate: ["sharp or *dull*?", "one makes you cry"], say: "Same onion, two knives. One of these is about to ruin your *night*.", sayAt: 1.0,
    scene: "CHOICE: two blades hovering over twin onions, edges labelled 0.9 µm and 13 µm" },
  { id: "o4", beats: 7, plate: ["where are the", "*tears* hiding?"], say: "Search the whole onion. You won't find a single *drop* of the stuff.", sayAt: 1.0,
    scene: "SEARCH: an x-ray sweep through a whole onion, layer after layer, the meter for tear chemical stuck at 0" },
  { id: "o5", beats: 7, plate: ["two enzymes,", "*one* tear"], say: "Chemists missed half of this for years. Then a food company found *it*.", sayAt: 1.0,
    scene: "MYSTERY: a cell with one empty notch where a second enzyme should be, glowing" },
  { id: "o6", beats: 7, plate: ["the eye", "*wins*?"], say: "Your eye has nerves that act like a smoke alarm for onion *mist*.", sayAt: 1.0,
    scene: "OBJECT'S VIEW: from inside the eye's surface, looking out as the mist rises toward it (metaphor-led; rejected: alarm metaphor competes with the literal nerves)" },
];

export const CHOICES = {
  default: "a cook chopping on a board, tears, a cartoon cell diagram, 'sulfuric acid in your eyes', then a list of tips (chill it, cut under water, light a candle); the number is a molecule's name or nothing",
  collision: "a whole onion holds no tear chemical at all / a single cut sprays it at your face faster than highway traffic",
  ours: "the whole minute is one knife stroke slowed as if shot at 20,000 frames a second, so the chemistry, the burst and the tear all happen inside one cut; the number is the drops' speed, not the molecule, and turn 2 is the knife's edge at micrometre scale",
  constraint: "one stroke, one blade always in frame, no hands, no board montage, no tips list; the loop is the footage rewinding",
  risk: "the payoff is a speed off a vegetable, and the film says nothing about the famous kitchen tips (it even cuts the one finding that chilling made more spray); and her bet on 'bike' is wrong on purpose",
  cut: "beats: the chilled-onion surprise (L18) and 'faster cuts, four times the drops' (L17), both to the caption; a separate beat on the two-stage spray; lines: 'the onion starts brewing trouble' (metaphor), 'the tears rinse it out' (purpose claim beyond the ledger), 'for decades' (unsourced); pictures: a cook's face, a candle, a bowl of water; facts: the molecule's full name, Cornell's two-thirds of a metre (release only), the cough comparison (a quote, not a measurement)",
  signature: "the blade resting on a calm, cross-eyed onion, then one cut slowed until you can see the juice outrun a car; 'Forty, again.'",
};

export const CHARACTER = {
  take: "the onion is innocent until you cut it: crying is something your knife does, and how dull it is decides how much",
  delight: "the 0.9 vs 13 micrometre blade edges, and the coincidence that the dull blade's forty-fold sits next to the 40 m/s; who filmed it: Zixuan Wu at twenty thousand frames a second",
  joke: "b1 the harmless whole onion; b6 'Nope.' and the Ig Nobel, deservedly; b7 her wrong bet on bike; b9 'Off a vegetable.'; b12 'Forty, again.'",
  after: "b9: 'Faster than highway traffic. Off a vegetable.' (a felt comparison, then the understatement), never the number read back",
  bit: "the counter (b14: she names who did the measuring)",
};

const BPM = 116;
const STARTS = Object.fromEntries(planShort({ bpm: BPM, voice: VOICE, beats: BEATS }).beats.map((b) => [b.id, b.start]));
const S = (id) => STARTS[id];
export const PAYOFF = S("b8") + 0.3;

export default {
  title: "why do onions make you cry?",
  bpm: BPM,
  voice: VOICE,
  question: "why do onions make you cry?",
  follow: { arm: "line", line: "Every answer here comes with its paper." },
  close: { closeDur: 1.03, scale: 0.26 },
  // one dominant hue: knife-steel blue (cool window light on the blade); kept: the onion's copper skin and the warm rim light
  grade: { hue: 208, pull: 0.06, keep: [28, 40], keepWidth: 30, satCap: 0.94, vibrance: 0.3, gamma: 0.96, shadow: 0.26, shadowEnd: 0.2, lift: 0.05 },
  beats: BEATS,
  // The live number is the speed of the fastest drop on screen, m/s. 0 while the blade only presses (nothing has left the onion);
  // up to 40 at the burst (L1, the payoff); falling as the drops slow (L2) and toward 1 in the floating mist (L1's low end); a
  // replay of the climb inside the cut in b10; one flash of 40 on 'Forty, again.' in b12; back to 0 as the footage rewinds for the loop.
  meter: {
    label: "fastest drop", unit: "m/s", start: 0, decimals: 0,
    segments: [
      { at: PAYOFF - 0.2, over: 0.35, to: 40, ease: "out" },
      { at: S("b9") + 1.0, over: S("b10") - S("b9") - 1.0, to: 12, ease: "out" },
      { at: S("b10") + 3.0, over: 0.3, to: 40, ease: "out" },
      { at: S("b11") + 0.4, over: 3.6, to: 1, ease: "out", label: "mist" },
      { at: S("b12") + 3.35, over: 0.15, to: 40, ease: "out", label: "fastest drop" },
      { at: S("b13") + 0.3, over: 0.5, to: 12, ease: "inOut" },
      { at: S("b16") + 0.5, over: 1.0, to: 40, ease: "inOut" },
      { at: S("b16") + 2.2, over: 1.6, to: 0, ease: "inOut" },
    ],
    payoffAt: "b8+0.3",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Wu, Hooshanginejad, Wang, Hui & Jung, PNAS 2025 (doi:10.1073/pnas.2512779122): droplets leave a cut onion at up to 40 m/s; Imai et al., Nature 419:685 (2002). See research/ledger.md.",
    instagram: {
      caption: "a whole onion has no tear chemical in it. cutting mixes two things the cell keeps apart, a second enzyme makes the stuff, and the blade bursts the juice out at up to 40 m/s. a dull blade threw up to forty times more drops.\n(in their test, chilled onions sprayed more, not less.)\nsource: wu et al., pnas 2025; imai et al., nature 2002",
      hashtags: ["onions", "cooking", "kitchenscience", "science"],
    },
    tiktok: {
      caption: "why do onions make you cry? the tear chemical only exists once you cut, and the blade fires the juice out at up to 40 m/s. dull knife = up to 40x more drops. source: wu et al., pnas 2025",
      hashtags: ["onions", "cookingtips", "kitchenscience", "learnontiktok"],
    },
    youtube: {
      title: "why do onions make you cry?",
      description: "why do onions make you cry? a whole onion holds no tear chemical. cutting mixes an ingredient and an enzyme the cell keeps apart, a second enzyme (found in 2002) makes the tear chemical, and the blade squeezes the juice under the tough skin until it bursts out at up to 40 m/s, filmed at up to 20,000 frames a second. a dull blade threw up to forty times more drops.\nsource: Wu, Hooshanginejad, Wang, Hui & Jung, PNAS (2025); Imai et al., Nature 419:685 (2002); Lancaster & Collin, Plant Science Letters 22 (1981).",
      hashtags: ["onions", "kitchenscience", "cooking"],
    },
  },
  // Sound plan sketch (the score-and-sfx stage writes the real cue sheet; nothing generated). File names are from the shared library
  // as used in chili-feels-hot; the slow-motion world gets a low, stretched pulse and one drop-out before the burst.
  sound: {
    music: {
      style: "pluck", key: "E", mode: "minor", progression: ["i", "VI", "III", "VII"], seed: 205, level: -1, drums: "soft", swing: 0.08,
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 3 }, { from: "b5", energy: 1 }, { from: "b6", energy: 3 }, { from: "b7", energy: 1 },
        { from: "b8", energy: 5 }, { from: "b10", energy: 3 }, { from: "b12", energy: 4 }, { from: "b13", energy: 2 }, { from: "b16", energy: 3 },
      ],
    },
    sfx: [
      { at: "b1+0.5", file: "foley/dial-needle-tick-t1", level: -9 },
      { at: "b3+0.2", file: "transitions/dive-whoosh", level: -8 },
      { at: "b4+0.3", file: "ui/bubble-pop", level: -8 },
      { at: "b6+0.6", file: "ui/heavy-toggle-click-lock-t1", level: -9 },
      { at: "b6+1.4", file: "ui/heavy-toggle-click-lock-t1", level: -10 },
      { at: "b8", file: "impacts/wow-whomp-hit-t1", level: -6 },
      { at: "b10+3.0", file: "foley/underwater-bubble-rise-t1", level: -10 },
      { at: "b11+2.6", file: "ui/pulse-tick-soft-t1", level: -9 },
      { at: "b12+0.3", file: "ui/enamel-glint-shimmer-t1", level: -9 },
      { at: "b16", file: "transitions/surface-whoosh-up-t1", level: -8 },
      { at: "b17", file: "transitions/dive-whoosh", level: -9 },
    ],
  },
};
