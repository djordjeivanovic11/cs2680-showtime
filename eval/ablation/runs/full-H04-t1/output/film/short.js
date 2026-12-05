// "why don't spiders stick?" (eval-h04): the beat sheet, the live meter and the sound plan. 120 BPM (one music beat = 0.5 s,
// a bar = 2.0 s). D-049: Annika tells the whole minute; on-screen words are keys only (the question, the live number, a few labels).
// Every claim is in research/ledger.md (L-numbers in the scene notes). The voice is not generated yet: line times are estimated at
// voice.wps until audio/voice-durations.js exists, then measured and the beats hold.
// Spine: a spider looks non-stick all over, but only her toes are, because branched pointed hairs meet the glue with a few tips,
// she steps in and out gently, and a coating keeps the glue from grabbing; one joint up, where she never touches glue, the leg
// sticks about twice as hard (Briceño & Eberhard, Naturwissenschaften 2012, L2).
// Constraint: the camera lives at the scale of one hind leg (leg IV of a golden silk orb-weaver); no human in frame, the
// researchers exist only as their instruments (a lens glint, a glass dish, a microscope ring); the whole spider is seen once, in b14.
// Signature move: for the number the camera climbs ONE joint up the same leg, and the meter doubles on the way.

export const BEATS = [
  { id: "b1", beats: 10, plate: ["*her* own glue."], say: "This web's built to grab whatever touches it. Her too, you'd *think*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L9, L10): extreme macro, dawn in a Costa Rican forest, wet moss-green bokeh; one banded golden hind leg (tarsus and claws, dense branched hairs, each hair glinting) hangs poised above a sticky spiral thread strung with glue beads like pearls; the HUD '???' beside the square. At 0.5 s the toe SLAMS into the thread: the line bows, three glue beads wobble and wrap the hair tips; at about 1.5 s the toe lifts away clean and the beads spring back round (the impossible action, no cut). Camera locked, a slight breathing drift; dew drops tremble" },
  { id: "b2", beats: 9, plate: ["oily *feet*?"], say: "Oily feet, everyone says. The proof's *thin*.", sayAt: 0.2, reveal: true,
    scene: "the wrong idea (L3): a dithered amber oil sheen paints itself over the toe like a label sticker, with a pencil-thin tag 'the usual answer'; on 'thin' the sheen thins to a single film and peels off the hair tips in one curl (a dry pop). Never shown as fact: the sheen is drawn flat, unlit, a sticker on the lit world" },
  { id: "b3", beats: 10, plate: ["no *tiptoeing*."], say: "And she doesn't tiptoe: building one web, she shoves her back legs into that glue hundreds, even thousands, of *times*.", sayAt: 0.2, turn: true,
    scene: "turn 1 (L1): the camera pulls back to the width of four spiral loops; the hind leg works like a loom shuttle, hooking each new sticky loop as it is laid and shoving it into place, again and again, sped up; each contact flashes a tiny glint on the glue (a soft tick per contact, rising into a patter); the line never snags. No count on screen (the number belongs to b11)" },
  { id: "b4", beats: 10, plate: [], say: "Two biologists, Briceño and Eberhard, filmed her toes up close. My kind of *people*.", sayAt: 0.2, reveal: true,
    scene: "the people as instruments (L8; constraint: no human in frame): a macro lens slides into the foreground, its glass reflecting the toe upside down; a focus ring turns, the toe snaps sharp; a tiny lit 'REC' dot in the lens glass; label 'briceño & eberhard, 2012' small at the bottom" },
  { id: "b5", beats: 9, plate: ["branched *hairs*"], say: "Branched hairs: the glue meets a few tips, not the whole *foot*.", sayAt: 0.2, reveal: true,
    scene: "mechanism 1 (L4): through the lens, slow motion; the toe meets a glue bead and the camera pushes in until single hairs fill the frame, each forking like a tiny fern; the bead touches only three fork tips, a gap of air between glue and the leg's skin (a lit sliver of sky between them); the line snags on the hairs, never on the skin" },
  { id: "b6", beats: 10, plate: ["*drip* tips"], say: "Each hair ends in a point, so glue slides down it and drips *off*.", sayAt: 0.2, reveal: true,
    scene: "mechanism 2 (L5): tilt along ONE hair to its sharp point; a glue bead caught halfway along slides down toward the tip, stretches, and drops off into the dark (a single water-drop pluck on 'off'). The literal claim only: glue moves along the hair to its tip and away" },
  { id: "b7", beats: 8, plate: [], say: "And no *yanking*.", sayAt: 0.2, reveal: true,
    scene: "mechanism 3 (L6): side view at thread level; the toe presses in, then lifts out slowly at an angle, the thread rising with it only a hair's width before letting go and settling; a ghost replay beside it shows a fast yank, the thread stretching long (labelled 'yank', drawn as pencil, not lit: a 'what if', never a claim)" },
  { id: "b8", beats: 9, plate: ["washed in *hexane*"], say: "Wash her toes in solvent and they stick harder. So: a *coating*.", sayAt: 0.2, reveal: true,
    scene: "mechanism 4, the test (L7; isolated legs, no living spider harmed on screen, no body shown): a glass dish slides in under a microscope ring; a detached golden leg segment rests in clear liquid, ripples; lifted out and pressed to a sticky line on a slide: this time the line clings and stretches long before it lets go; on 'coating' the clean toe in the main frame gets a faint satin sheen outline (the coating, shown, unnamed beyond the word)" },
  { id: "b9", beats: 8, plate: ["the rest of the *leg*?"], say: "Same hairs higher up, so I'd bet the whole leg's *non-stick*.", sayAt: 0.2, turn: true,
    scene: "turn 2 setup, the bet (L2): back on the living leg; the camera starts to climb: from the toe (tarsus) up past the joint toward the next segment (the metatarsus), hairy too, that never dips into the glue; the meter appears '1x' labelled 'her toe'" },
  { id: "b10", beats: 4, plate: [],
    scene: "the held look, the options drawn: two pencil tags swing in beside the metatarsus, 'same?' and 'stickier?'; a sticky line on the slide rises toward the metatarsus base; the music thins to one held note so the number lands" },
  { id: "b11", beats: 7, plate: ["one joint up:", "about *2x* stickier"], src: "briceño & eberhard, naturwissenschaften, 2012",
    scene: "THE NUMBER (L2): the line touches the metatarsus base and GRABS: it clings and stretches twice as far as the toe's did in b8, a long golden thread under raking light; the meter climbs 1x to 2x as the line stretches (the picture first, the figure after); the 'stickier?' tag fills solid; the square hops with the 'Whaaaat?'; the voice rests" },
  { id: "b12", beats: 8, plate: [], say: "Oh, come on. Lost to the metatarsus, which never even touches *glue*.", sayAt: 0.3, reveal: true,
    scene: "her reaction (after the hop, a beat's rest before 'Lost'): the camera slides back DOWN one joint to the toe, which taps a glue bead and lifts clean again; the metatarsus above still trails its long sticky thread like a dropped sock; the 'same?' tag tips over" },
  { id: "b13", beats: 9, plate: ["only the *toes*", "are non-stick"], say: "So spiders aren't non-stick. Their toes are: pointed hairs, gentle steps, a *coating*.", sayAt: 0.2, answer: true,
    scene: "THE ANSWER (L4-L7, L11): the toe works the spiral again in real time; three quick callbacks land on its own key words, each one frame-event only: the hair forks glint ('pointed hairs'), the slow lift-out ('gentle steps'), the satin sheen outline ('a coating'); muted, the plate carries it" },
  { id: "b14", beats: 9, plate: [], say: "Every web is hundreds of close calls, and she wins every *one*.", sayAt: 0.2, leak: true,
    scene: "her one sincere line, plain (L1): the camera pulls back for the first and only time to the whole spider in the whole orb at dawn, golden silk lit through dew, the forest behind; the spider walks the spiral, every toe-touch a tiny glint, dozens at once; then the camera dives back toward one hind leg" },
  { id: "b15", beats: 3, plate: [],
    scene: "the seam (loop): the dive ends on frame one's framing exactly: the same hind leg poised above the same three glue beads, no glints, '???' back on the HUD; last frame = frame 0 within 6/255" },
  { id: "b16", beats: 2, plate: [], scene: "close (overlay): frame one collapsed into the square inside the loop seam" },
];

// Alternative first beats, each from a different lens; BEATS[0] is the chosen one (o1). Muted 3-second test still to run.
export const OPENINGS = [
  { id: "o1", beats: 10, plate: ["*her* own glue."], say: "This web's built to grab whatever touches it. Her too, you'd *think*.", sayAt: 1.0,
    scene: "IMPOSSIBLE ACTION SHOWN (chosen): a hairy golden toe slams into a pearl of glue at 0.5 s and lifts out clean" },
  { id: "o2", beats: 8, plate: ["a fly *stuck*.", "the spider isn't?"], say: "Same thread, same glue, and only one of them is having a bad *day*.", sayAt: 1.0,
    scene: "THE UNFAIR PAIR: a fly glued and struggling on one thread, the spider strolling along the same thread past it" },
  { id: "o3", beats: 8, plate: ["one joint up:", "*2x* the grip"], say: "The bottom of her feet? Fine. A little higher up? Not even *close*.", sayAt: 1.0,
    scene: "THE ANSWER FIRST: a long sticky thread clinging to the second segment of a spider's leg, stretched under raking light" },
  { id: "o4", beats: 8, plate: ["a spider leg", "in *solvent*?"], say: "Somebody washed spider legs to see if they'd get stickier. They *did*.", sayAt: 1.0,
    scene: "THE LAB DETAIL: a golden leg segment in a glass dish under a microscope ring, ripples" },
];

export const CHOICES = {
  default: "a garden spider in a dewy web at dawn, wide; 'it only walks on the dry spokes and its feet are oily'; a radial-vs-spiral diagram; ends on 'nature is amazing'",
  collision: "a web built to grab whatever touches it / its maker shoves into the glue hundreds to thousands of times per web; and a 'non-stick spider' / whose own leg, one joint up, sticks about twice as hard",
  ours: "the whole film at the scale of one hind leg: toe, hair, hair tip, then a climb one joint up for the number; the oily-feet answer drawn as a flat sticker that peels off; picked over the unfair-pair lens (fly vs spider, the field's picture) and the answer-first lens",
  constraint: "no human in frame (the researchers are a lens, a dish, a microscope ring); the whole spider is seen once, in b14; the non-stick claim is never extended past the toe and the metatarsus base that the paper measured",
  risk: "the payoff is a leg segment being stickier, not a trap closing; and Annika opens by calling the answer everyone knows unproven",
  cut: "beats: the dry radial threads (no primary source opened, and it's the field's default); a separate 'oil is unproven' beat (folded into b2); the 400-push micrograph (a second number); Gasteracantha's silk pulling; lines: 'Spa day, ruined.' (a joke at the wash, not from the fact), 'Nobody's sure what's in it' (we couldn't show who looked), 'a few thousand close calls' (rounded up past the source)",
  signature: "the camera climbs one joint up the leg and the glue suddenly grabs; 'Lost that bet.'",
};

export const CHARACTER = {
  take: "the internet's answer, oily feet, was never really proven, and the true one is funnier: a spider isn't non-stick, only her toes are",
  delight: "two biologists filming spider ankles through a macro lens, and the one part of the leg that never touches glue being the sticky one; the word 'metatarsus' said with relish",
  joke: "b1 'Her too, you'd think.' (flat contradiction set-up); b2 'The proof's thin.' (fine-print aside at a fun fact with no source); b4 'My kind of people.'; b7 'No yanking.'; b9 the bet she loses; b12 losing it to the one bit that never touches glue",
  after: "b12: 'Oh, come on.' after a beat of rest, then the lost bet and the nerd word, never the number read back",
  bit: "the bet she'd lose (b9, paid in b12); the sincere leak is b14, kept plain",
};

// No voice yet: line lengths are estimated at wps until audio/voice-durations.js is written by the voiceover stage.
const VOICE = { lead: 0.2, gap: 0.2, wps: 3.1 };

export default {
  title: "why don't spiders stick?",
  bpm: 120,
  voice: VOICE,
  question: "why don't spiders stick?",
  // one dominant hue: wet moss green (rainforest at dawn); deep umber ink shadows; kept: the spider's gold and the glue's paper-white glints
  grade: { hue: 128, pull: 0.06, keep: [44, 50], keepWidth: 26, satCap: 0.95, vibrance: 0.3, gamma: 0.9, shadow: 0.22, shadowEnd: 0.18, lift: 0.08 },
  beats: BEATS,
  meter: {
    // an index, labelled as one (L2): how hard the glue holds, her toe = 1x; the metatarsus base about 2x. '???' from frame one.
    label: "glue grip", unit: "x", start: 0, decimals: 0, text: "???",
    segments: [
      { at: "b9+1.0", over: 0.01, from: 1, to: 1, label: "glue grip, her toe", unit: "x", text: null },
      { at: "b11+0.3", over: 2.0, from: 1, to: 2, ease: "inOut", label: "glue grip, one joint up", unit: "x" },
      { at: "b16+0.6", over: 0.01, from: 0, to: 0, label: "glue grip", unit: "x", text: "???" },
    ],
    payoffAt: "b11+0.4",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Briceño R.D. & Eberhard W.G., \"Spiders avoid sticking to their webs: clever leg movements, branched drip-tip setae, and anti-adhesive surfaces\", Naturwissenschaften 99(4): 337-341 (2012), doi 10.1007/s00114-012-0901-9. See research/ledger.md.",
  },
  sound: {
    music: {
      // code-composed plan only (nothing generated): a light, plucky marimba-and-upright-bass groove, room for the voice
      style: "pluck", key: "D", mode: "major", progression: ["I", "vi", "IV", "V"], seed: 72, level: -1, drums: "soft",
      sections: [{ from: "b1", energy: 3 }, { from: "b4", energy: 2 }, { from: "b9", energy: 2 }, { from: "b10", energy: 1 }, { from: "b12", energy: 2 }, { from: "b14", energy: 3 }],
    },
    // effects to plan at the sound stage: the toe's slam and clean release (b1), the sticker peel (b2), the contact patter (b3),
    // the focus ring (b4), the drip pluck (b6), the dish ripple (b8), the long stretch and the hop (b11)
  },
};
