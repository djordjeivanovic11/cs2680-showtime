// "why do onions make you cry?" (eval-h05): the beat sheet. 112 BPM, about 60 s. Annika tells it (D-049); `*word*` marks the word
// the music hits. On-screen words are keys only: the question from frame one, a few plates, the live number and small labels drawn
// in the scenes. Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our framing.
// Spine: a cut lets an enzyme reach its fuel (L5) and makes sulfenic acid; left alone it pairs up into flavour (L5b), but the onion
// keeps a second enzyme, lachrymatory factor synthase, that grabs it first (L1, Imai 2002) and makes a vapour (L2) that reaches the
// eye, where nerves read burning and the tear glands flush it (L6). Eady's team turned that enzyme down by up to 1,544 times (L3,
// L7); the onion stopped making tears and smelled sweeter and milder (L4, L4b). Tears and flavour come from one molecule.
// Constraint: one vertical axis. The camera only goes down (into the cut, into one cell) and up (with the vapour, to the eye),
// never sideways. No face, no hands: the cook is one eye; the blade enters from the top of frame alone.
// World: a night kitchen in sea-glass teal; kept: the onion's copper skin, the gold of its flesh, the square's vermilion.
export const BEATS = [
  { id: "b1", beats: 6, plate: ["what's the onion", "*doing* to you?"], reveal: true,
    say: "Nobody's sad here. This eye's been *gassed*.", sayAt: 1.0,
    scene: "frame one (L6): one human eye fills the frame, lit from below by a warm under-cabinet strip, iris teal, the wet cornea catching a specular highlight; a tear wells on the lower lid; in the eye's curved reflection, small and bright, a blade drops through a copper onion on a board (the promise on frame one: eye + onion + blade); the tear spills on 'gassed' (her flat contradiction: the tear looks like sadness, it's chemistry; the title and captions carry 'why do onions make you cry?' for search); no brow, no face beyond the lids" },
  { id: "b2", beats: 6, plate: [], reveal: true,
    say: "I'm Annika, and I'm on the onion's *side*.", sayAt: 0.2,
    scene: "the camera falls DOWN through the reflection into the real board below (the first move of the vertical axis): the onion, halved, its layers flinching apart for a frame at the cut (the hero's reaction), the blade lifting out of the top of frame; the camera keeps descending into the gold cut face, the layers rising past like terraces" },
  { id: "b3", beats: 8, plate: [], reveal: true,
    say: "Each cell keeps an enzyme and its fuel apart. The knife pops the *wall*.", sayAt: 0.2,
    scene: "inside one onion cell (L5; labelled 'model', a reconstruction): a big glassy vacuole bubble holds slow amber discs labelled 'alliinase'; outside it, in the cytoplasm, pale beads labelled 'isoalliin' drift; the blade's edge crashes down through the top of the frame and the vacuole membrane tears on 'wall' (a wet pop); amber discs spill out among the beads" },
  { id: "b4", beats: 5, plate: [], reveal: true,
    say: "Out comes sulfenic acid, which can't sit *still*.", sayAt: 0.1,
    scene: "a disc clamps a bead and snips it (L1, L5); out pops a small jittery molecule that will not hold its shape, vibrating in place, labelled 'sulfenic acid'; dozens more pop around it" },
  { id: "b5", beats: 5, plate: [], reveal: true,
    say: "Left alone, it pairs up into onion *flavour*.", sayAt: 0.1,
    scene: "the camera holds while two jittery molecules bump and lock into a calm pair that glows warm gold (L5b, L4), labelled 'thiosulfinates: flavour'; the cell's floor shows a fork: the left road (gold) where the pairs drift off" },
  { id: "b6", beats: 7, plate: ["a second *enzyme*"], turn: true,
    say: "But the onion keeps a second enzyme to grab it *first*.", sayAt: 0.2,
    scene: "turn 1 (L1): at the fork's right road a different enzyme, a teal clamp shape, snatches a jittery molecule before it can pair, on 'first' (a hard clack); it reshapes it into a pale wisp labelled 'propanethial S-oxide' (L2) that starts to rise; the gold pairs on the left road thin out" },
  { id: "b7", beats: 8, plate: [], reveal: true,
    say: "Shinsuke Imai's team found it in two thousand two: lachrymatory factor *synthase*.", sayAt: 0.1,
    scene: "the nerd beat (L1): the teal clamp freezes and a hand-lettered specimen tag swings onto it, 'lachrymatory factor synthase', with a small line 'imai et al., nature, 2002'; behind, ghosted in pencil-white, a lab column drips a single fraction (the 2002 separation, drawn as a schematic, no people); the clamp unfreezes and keeps making wisps" },
  { id: "b8", beats: 6, plate: [], reveal: true,
    say: "It makes a vapour that drifts straight into your *eye*.", sayAt: 0.1,
    scene: "the camera turns to go UP (L2): wisps rise out of the cell, out of the cut face, off the board; the camera climbs with one wisp through the dark kitchen air, the onion shrinking below, until the giant wet eye of frame one rises into view from above like a lit shore; the wisp touches the cornea on 'eye'" },
  { id: "b9", beats: 7, plate: [], reveal: true,
    say: "Nerves there call it burning, so your tear glands flush it *out*.", sayAt: 0.1,
    scene: "close on the cornea's surface (L6; a diagram, no receptor named): fine nerve endings under the clear surface light up orange where the wisp lands, a pulse runs off-frame, and from the corner of the eye a tide of tear rolls across and washes the wisp away on 'out'; label 'nerves'" },
  { id: "b10", beats: 7, plate: ["tear enzyme,", "turned *down*"], reveal: true,
    say: "Colin Eady's team turned the tear-maker down. I'd have settled for *ten times*.", sayAt: 0.1,
    scene: "back DOWN to the board (L3, L7): a new onion, labelled small 'new zealand, 2008'; inside its cut face (picture-in-picture circle, the cell model) the teal clamps are dimmed to faint outlines; the meter wakes at 1 and starts to count; her bet ('ten times') appears as a tiny pencil '10×?' beside the meter, the hero onion's layers loosening (it relaxes)" },
  { id: "b11", beats: 6, plate: ["up to *1,544*×", "less tear enzyme"], src: "eady et al., plant physiology, 2008",
    scene: "THE NUMBER (L3), no voice, the risk: the meter runs past the pencil '10×?' (which is struck out with one stroke) and lands on 1,544 as the square hops and the 'Whaaaat?' plays; the music drops out for the count; inside the cell the clamps fade almost to nothing and the jittery molecules pair up into gold on the left road instead" },
  { id: "b12", beats: 6, plate: [], reveal: true,
    say: "Fifteen hundred and forty-four. Not a tweak. A *grudge*.", sayAt: 0.2,
    scene: "her reaction (corrects her own bet): the struck '10×?' tag drops off the meter and spins away down to the board; the camera holds on the calm onion half; no new fact" },
  { id: "b13", beats: 10, plate: ["one enzyme", "makes the *gas*"], answer: true,
    say: "Onions make you cry because one enzyme turns a cut into a gas that stings your *eyes*.", sayAt: 0.2,
    scene: "THE ANSWER (L1, L2, L6), the whole chain in one rising tilt: knife, cell, clamp, wisp, eye, drawn as one lit column bottom to top (the vertical axis summed); each stage glows as the line passes it; the plate holds; the answer line is plain" },
  { id: "b14", beats: 6, plate: [], turn: true,
    say: "Turned down, the cut onions smelled sweeter and *milder*.", sayAt: 0.1,
    scene: "turn 2 (L4, L4b): down at the board the low-tear onion's cut face gives off gold pairs instead of pale wisps, a warm glow rising instead of a wisp; the eye at the top of frame stays dry, the lower lid level, no tear" },
  { id: "b15", beats: 6, plate: ["tears or *flavour*"], reveal: true, leak: true,
    say: "Tears and flavour, from one molecule. That's lovely, *actually*.", sayAt: 0.2,
    scene: "her leak, sincere (L1, L4): back at the fork, one jittery molecule sits exactly at the split, the gold road to the left and the teal road to the right both lit; it hangs there one beat longer than is comfortable" },
  { id: "b16", beats: 5, plate: [], follow: true,
    say: "I'm here for enzymes with one *job*.", sayAt: 0.1,
    scene: "the follow line, her nerd delight: the teal clamp from b7, specimen tag still hanging, clacks once by itself and goes still" },
  { id: "b17", beats: 6, plate: [], reveal: true,
    say: "So don't blame the knife. The onion *meant* it.", sayAt: 0.1,
    scene: "the share line and the seam: the camera rises one last time with a single wisp from the ordinary onion on the board up to the eye, the eye arrives in frame one's pose (lit from below, specular in place, the blade's reflection mid-drop) with the tear welling but not yet spilled, so the loop replays the spill on 'gassed'; last frame = frame 0 within 6/255" },
  { id: "b18", beats: 4, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Ten alternative first beats, each from a different angle (no two share a hero or a first picture); BEATS[0] is o1.
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["what's the onion", "*doing* to you?"], say: "Nobody's sad here. This eye's been *gassed*.", sayAt: 1.0,
    scene: "FLAT CONTRADICTION (chosen): one wet eye fills the frame, a tear welling; a blade dropping through an onion in its reflection" },
  { id: "o2", beats: 6, plate: ["an enzyme", "just for *this*"], say: "This bulb has an enzyme whose only known job is this.", sayAt: 1.0,
    scene: "THE OBJECT'S VIEW: from inside the onion looking up through translucent layers as the blade's shadow arrives" },
  { id: "o3", beats: 6, plate: ["*1,544*×", "fewer of these"], say: "Somebody turned the tear-maker down, and this is what was left.", sayAt: 1.0,
    scene: "THE NUMBER FIRST: a counter at 1,544 over a cut bulb with one faint wisp; (note: the claim is enzyme activity, so the plate must change to 'less tear enzyme' before use)" },
  { id: "o4", beats: 6, plate: ["tears or *taste*?", "pick one"], say: "Every cut onion makes this choice, molecule by molecule.", sayAt: 1.0,
    scene: "THE FORK: a single jittery molecule at a fork of a gold road and a teal road, close, macro-lit" },
  { id: "o5", beats: 6, plate: ["goggles,", "for *chopping*?"], say: "People sell goggles for chopping vegetables. There's a reason.", sayAt: 1.0,
    scene: "THE ABSURD CONSEQUENCE: a pair of swim goggles lying beside a whole bulb on a board, steam-like wisps curling around them" },
  { id: "o6", beats: 6, plate: ["a gas,", "made *to order*"], say: "This only starts the second the knife goes in.", sayAt: 1.0,
    scene: "THE TIMING: an intact plant cell, still and sealed, the blade's edge one frame from touching it" },
  { id: "o7", beats: 6, plate: ["found in *2002*", "by a food company"], say: "A food company's lab found the step everyone had skipped.", sayAt: 1.0,
    scene: "THE DISCOVERY: a lab column with one drop falling into a tube, a halved bulb beside it, no people" },
  { id: "o8", beats: 6, plate: ["your eye", "vs your *dinner*"], say: "One of these is sending chemicals at the other.", sayAt: 1.0,
    scene: "SCALE: a tiny bulb at the bottom of a tall frame, a giant eye at the top, one wisp climbing between them" },
  { id: "o9", beats: 6, plate: ["this one", "*won't* make you cry"], say: "It's the same species. One enzyme is turned way down.", sayAt: 1.0,
    scene: "THE COUNTERFACTUAL: two bulb halves side by side, the left giving off pale wisps, the right a warm gold glow" },
  { id: "o10", beats: 6, plate: ["you're not *sad*.", "you're defending."], say: "Your eye is washing out a chemical, not feeling anything.", sayAt: 1.0,
    scene: "THE VIEWER'S BODY: a cornea's surface in macro, nerve endings lighting up orange, a wave of tear rolling in" },
];

export const CHOICES = {
  default: "a person chopping and crying in a kitchen, a ball-and-stick 'syn-propanethial-S-oxide' floating to the eye, 'it makes sulfuric acid in your eye', then tips: chill it, sharp knife, cut under water, wear goggles",
  collision: "tears are what you get when a cut onion falls apart / the onion keeps a separate enzyme just to make the tear gas, and the same molecule would otherwise have been its flavour",
  ours: "the fork: one jittery molecule that can become flavour or tear gas, with the second enzyme grabbing it first; and the 2002 correction that the step needed its own enzyme. Picked over the goggles gag (o5, a joke with no mechanism behind it) and the number-first open (o3, which invites the wrong reading 'fewer tears')",
  constraint: "one vertical axis: the camera only goes down (into the cut, into one cell) and up (with the vapour to the eye), never sideways; no face, no hands",
  risk: "Annika's hello sides with the onion against the viewer's eyes, and the number lands with no voice and no music, only the count and the hop",
  cut: "beats: the tips (chill, knife, water, goggles), why onions make it at all (defence: no primary source), the Ig Nobel 2013 (to the caption), the curry-company detail; lines: 'Why bother? Probably to make anything that bites it regret it', 'They got an Ig Nobel for it, and deserved it', the 'sulfuric acid' claim (not sourced); figures: the 30-second peak and five-minute tail (secondary sources only), the 7.5-times figure from a 2015 study (not read)",
  signature: "the molecule at the fork, gold road for flavour, teal road for tears; 'Not a tweak. A grudge.'",
};

export const CHARACTER = {
  take: "she's on the onion's side: it isn't falling apart at you, it keeps an enzyme just to do this, and the tears and the flavour are the same molecule taking different roads",
  delight: "the insider name said once with relish, lachrymatory factor synthase, and the people by name: Shinsuke Imai's team (2002) and Colin Eady's (2008)",
  joke: "b1 flat contradiction (nobody's sad, the eye's been gassed); b4 the molecule that can't sit still; b10 her bet she'd lose (ten times); b12 understatement turned on itself (not a tweak, a grudge); b17 the onion meant it (pays her b2 side-taking)",
  after: "b12: a correction of her own bet, said as a two-beat understatement after reading the number back once in words",
  bit: "none",
};

const VOICE = { speed: 1.12, tempo: 1.18, gap: 0.12, wps: 3.6 };

export default {
  title: "why do onions make you cry?",
  bpm: 112,
  voice: VOICE,
  question: "why do onions make you cry?",
  follow: { arm: "line", line: "I'm here for enzymes with one job." },
  close: { closeDur: 2.1, scale: 0.26 },
  // one dominant hue: sea-glass teal (night kitchen, the second enzyme); warm ink shadows; kept: onion copper and gold, the square's vermilion
  grade: { hue: 172, pull: 0.08, keep: [28, 44, 8], keepWidth: 30, satCap: 0.95, vibrance: 0.35, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  // the corner number: one meter, the film's exact figure (L3), counting only when the onion is turned down; "up to" lives in its label
  meter: {
    label: "times less tear enzyme (up to)", unit: "×", start: 1, decimals: 0, text: "?",
    segments: [
      { at: "b10+0.4", over: 0.1, from: 1, to: 1, text: null, label: "times less tear enzyme (up to)" },
      { at: "b10+2.0", over: 1.8, from: 1, to: 10, ease: "out", label: "times less tear enzyme (up to)" },
      { at: "b11+0.2", over: 1.9, from: 10, to: 1544, ease: "inOut", label: "times less tear enzyme (up to)" },
    ],
    payoffAt: "b11+2.1",
  },
  cover: { at: 1.6 },
  publish: {
    source: "Imai et al., Nature 419:685 (2002), doi 10.1038/419685a; Eady et al., Plant Physiology 147:2096 (2008). See research/ledger.md.",
    instagram: {
      caption: "why do onions make you cry? a cut lets an enzyme reach its fuel and makes a molecule that can go two ways: flavour, or a vapour that stings your eyes. onions keep a second enzyme just for the vapour (found in 2002). turn it down by up to 1,544 times and the onion stops making people cry.\nsources: imai, nature, 2002; eady, plant physiology, 2008",
      hashtags: ["onions", "foodscience", "chemistry", "cooking"],
    },
    tiktok: {
      caption: "why do onions make you cry? one enzyme, found in 2002. turned down up to 1,544 times, no tears. sources: imai 2002, eady 2008",
      hashtags: ["onions", "foodscience", "chemistry", "learnontiktok"],
    },
    youtube: {
      title: "why do onions make you cry?",
      description: "why do onions make you cry? cutting an onion lets the enzyme alliinase reach its sulfur fuel and makes 1-propenyl sulfenic acid. left alone it pairs up into flavour compounds, but a second enzyme, lachrymatory factor synthase (Imai et al., 2002), turns it into propanethial S-oxide, a vapour that stings the nerves of your eye so your tear glands wash it out. Eady and colleagues turned that enzyme down by up to 1,544 times, and the onions stopped making tears.\nsources: Imai et al., Nature 419:685 (2002); Eady et al., Plant Physiology 147:2096 (2008).",
      hashtags: ["onions", "chemistry"],
    },
  },
  sound: {
    // composed in code (0 credits): a dry wooden marimba in the kitchen, low under the voice; a hit on each stressed word; the one
    // drop is the number (b11), which lands with only the count, the square's hop and the "Whaaaat?"
    music: {
      style: "marimba", key: "E", mode: "minor", progression: ["i", "VI", "III", "VII"], seed: 1544, level: -2, drums: "soft", hits: true,
      drops: [{ at: "b11", beats: 6 }],
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 2 }, { from: "b6", energy: 3 }, { from: "b8", energy: 3 }, { from: "b10", energy: 2 },
        { from: "b11", energy: 0 }, { from: "b12", energy: 2 }, { from: "b13", energy: 3 }, { from: "b15", energy: 1 }, { from: "b16", energy: 2 },
        { from: "b17", energy: 2 }, { from: "b18", energy: 1 },
      ],
    },
    sfx: [
      { at: 1.9, file: "transitions/whip-swish-air-t1", level: -9 },
      { at: "b2+0.3", file: "transitions/dive-whoosh", level: -8 },
      { at: "b3+3.6", file: "ui/bubble-pop", level: -5 },
      { at: "b4+0.6", file: "ui/soft-blip", level: -8 },
      { at: "b5+1.2", file: "ui/enamel-glint-shimmer-t1", level: -8 },
      { at: "b6+2.6", file: "machines/split-flap-whirr-land-t1", level: -7 },
      { at: "b8+0.3", file: "transitions/surface-whoosh-up-t1", level: -8 },
      { at: "b9+2.6", file: "foley/underwater-bubble-rise-t1", level: -9 },
      { at: "b10+2.0", file: "ui/lamp-column-rise-t1", level: -7 },
      { at: "b12+0.3", file: "transitions/whip-swish-air-t2", level: -9 },
      { at: "b14+0.4", file: "ui/enamel-glint-ripple-t1", level: -7 },
      { at: "b16+0.6", file: "ui/soft-blip", level: -6 },
      { at: "b17+0.3", file: "transitions/surface-whoosh-up-t1", level: -9 },
    ],
  },
};
