// "why don't spiders stick to their own webs?": the beat sheet, the live number and the sound plan. 96 BPM (one music beat =
// 0.625 s, a bar 2.5 s). D-049: Annika tells the whole film; the words on screen are keys only (the question, the number and a
// few labels drawn in scenes). `*word*` marks the stressed word the music may hit. Every claim is in research/ledger.md
// (L-numbers in the scene notes); "reconstruction" marks a picture that is ours.
// Spine: a fly is stuck on the web and the spider walks across it. The usual answer, "she only walks on the dry spokes", is
// true but not enough: building one web, each back leg pushes on the glue about 1,500 times (Briceño & Eberhard 2012). So
// it's her legs: branched hairs that touch the glue at a few tips and let it drip off a pointed end, careful footwork, and
// a non-stick coat (wash it off with solvent and the leg sticks harder). Nobody has tested whether she puts the coat on herself.
// Constraint: one web, one night-into-dawn, never a lab bench or a microscope slide; the close-ups are her own leg, on her
// own web, with the camera turning as she turns. The hexane test is drawn as a single leg in a falling drop of solvent
// beside the web (the spider herself is never harmed on screen).

// The voice is not generated yet: line lengths are estimated at `wps` until audio/voice-durations.js exists (voiceover skill,
// after the owner's yes). Then import it here as gecko-ceiling does and set `durations`.
const VOICE = { lead: 0.2, gap: 0.2, wps: 3.4, speed: 1.05 };

export const TOUCHES = 1500;   // ledger L5: "on the order of 1,500" per leg IV, per N. clavipes orb, so always written "about 1,500"

export const BEATS = [
  { id: "b1", beats: 8, plate: ["same web.", "*she* doesn't stick?"], say: "Same web. The fly's stuck for good, and she's out for a *stroll*.", sayAt: 0.5,
    scene: "frame one (L12 reconstruction, L13): dawn in a leaf-green forest edge; a big orb web fills the frame, glue beads on the spiral catching low gold light; lower left a blowfly is stuck in the spiral, buzzing, its wings snagged (the only fast motion); upper right the golden silk orb-weaver (long banded legs, silver-and-yellow body, eight dark eyes) steps toward it across the web, leg after leg, easy; the square sits beside the meter at 0; one place to look: the fly struggles, she walks" },
  { id: "b2", beats: 10, plate: [], say: "Everyone's answer: she only walks on the dry spokes. I'd have bet my lunch on *it*.", sayAt: 0.2,
    scene: "the default answer (L2, L3): the camera turns with her as she walks; under her feet the spokes light up dull and dry, labelled 'dry', the spiral's beads glisten, labelled 'glue'; each of her steps lands on a spoke, ticked softly; she pauses at the hub, palps twitching, looking smug" },
  { id: "b3", beats: 10, plate: ["building it?"], say: "Then Briceño and Eberhard filmed her building. Her back leg holds the glue line, every *loop*.", sayAt: 0.2, turn: true,
    scene: "turn 1 (L1, L4, L6): dither to the night before, the same frame, only spokes and frame threads, no spiral; she circles from the rim inward and the camera rolls with her (the film's camera move: a turning follow); her fourth leg draws the fresh glue line out of her spinnerets and presses it onto each spoke she crosses; every press lights a small spark on the leg and the meter counts it, slowly at first" },
  { id: "b4", beats: 4, plate: ["how many *touches*?"], say: "Guess how many times. Per web. Per *leg*.", sayAt: 0.1, reveal: true,
    scene: "the guess (participation, L4): the spiral fills in fast, loop after loop, the meter racing through the hundreds; the leg a blur of presses; the music builds and cuts out under the last word" },
  // the number beat: no voice, so the brand sound plays alone and no line reads the plate
  { id: "b5", beats: 6, plate: ["about *1,500*", "per back leg, per web"], src: "briceño & eberhard, naturwissenschaften, 2012",
    scene: "THE NUMBER (L5): the last loop goes on; the whole finished spiral glows once, every glue bead she touched lit at once along the back leg's path; the meter lands on 'about 1,500' and the square hops; she hangs at the hub, the web complete behind her, the first dawn light coming in" },
  { id: "b6", beats: 4, plate: [], say: "Oh, fifteen hundred. There goes my *lunch*.", sayAt: 0.15,
    scene: "her reaction (corrects her b2 bet): back to the dawn web of frame one; the 'dry' label from b2 slides off a spoke and drops out of frame; the fly is still buzzing in the corner" },
  { id: "b7", beats: 8, plate: [], say: "Look at her leg: branched hairs, so a glue drop only meets a few *tips*.", sayAt: 0.2,
    scene: "mechanism 1 (L7): the camera turns in close along her back leg as it touches a glue bead; the leg is a thicket of hairs, each splitting into branches; the bead touches only three or four branch tips (they light where they touch); label 'branched hairs'" },
  { id: "b8", beats: 9, plate: [], say: "Each hair ends in a point, and the glue slides off the *end*.", sayAt: 0.2,
    scene: "the literal truth after the picture (L7): one hair close; the bead slides down it toward the pointed end and drops off, falling past the spiral below; label 'drip tip'; the leg lifts clean; no comparison: the hair itself is the picture" },
  { id: "b9", beats: 6, plate: [], say: "And she steps carefully, so the glue barely gets a *grip*.", sayAt: 0.2,
    scene: "mechanism 2 (L8): wider again, she walks a few steps along the spiral to the fly; each foot sets down at the tip and lifts off at a steep angle, the glue thread stretching for a moment and letting go; no timing figure" },
  { id: "b10", beats: 10, plate: ["coat washed off:", "sticks *harder*"], say: "Now the sneaky part: wash her leg in solvent and it sticks harder. She wears a non-stick *coat*.", sayAt: 0.2, turn: true,
    scene: "turn 2 (L9): beside the web, one leg (drawn alone, the test as the scientists did it, not the spider herself) passes through a falling drop of clear solvent, and a faint sheen washes off it like a film; pressed onto a glue line, it now pulls the line out long before it tears free; then the unwashed leg on the next line lets go at once; labels 'washed' and 'normal'" },
  { id: "b11", beats: 8, plate: [], say: "Does she put it on herself? Nobody's tested that. I love an honest *gap*.", sayAt: 0.2, follow: true,
    scene: "her nerd delight (L10): back on the web; she grooms one leg through her mouthparts, and a small hand-drawn '?' in paper-white hangs over the leg (the open question: the picture shows grooming as a guess, labelled 'not tested'); never shows the coat coming from anywhere" },
  { id: "b12", beats: 7, plate: ["hairs, footwork,", "*non-stick* coat"], say: "Fuzzy legs, careful steps, a non-stick coat, every *web*.", sayAt: 0.2, answer: true,
    scene: "THE ANSWER (L11): three quick cut-ins, one per idea, each from b7-b10's picture (branched hairs, a lifting foot, the sheen), then wide: she reaches the fly" },
  { id: "b13", beats: 4, plate: [], say: "The fly came with none of *these*.", sayAt: 0.15,
    scene: "the wit after the answer (L12 reconstruction): she stands over the stuck fly; the fly's smooth legs sit flat in the glue; she starts to wrap it, back legs turning it on a silk line; no gore" },
  { id: "b14", beats: 4, plate: [],
    scene: "the loop: the camera turns back with her as she walks off along a spoke toward the upper right; the web settles to frame one's light; the fly behind her (re-dithered to frame one's fly, buzzing again) so the last frame matches frame 0 within 6/255" },
  { id: "b15", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Four alternative first beats, each a different hook type; BEATS[0] is o1.
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["same web.", "*she* doesn't stick?"], say: "Same web. The fly's stuck for good, and she's out for a *stroll*.", sayAt: 0.5,
    scene: "CONTRAST SHOWN (chosen): the stuck fly and the strolling spider on one dawn web" },
  { id: "o2", beats: 8, plate: ["*1,500* times", "on her own trap"], say: "She presses on the sticky part of her web all night. Watch her back leg.", sayAt: 0.5,
    scene: "NUMBER FIRST, AT NIGHT: rim to hub, the camera rolling with her as the spiral goes down, the meter already running" },
  { id: "o3", beats: 8, plate: ["washed leg.", "now it *sticks*?"], say: "One wash, and the spider's best trick stops working.", sayAt: 0.5,
    scene: "EXPERIMENT FIRST: a single leg through a falling drop of solvent, then dragging a thread out long before it tears free" },
  { id: "o4", beats: 8, plate: ["a *drip tip*.", "on a leg?"], say: "This hair is the reason she can walk where the fly can't.", sayAt: 0.5,
    scene: "DETAIL NOBODY SHOWS: one branched hair close, a bead sliding to its point and falling past the web" },
];

export const CHOICES = {
  default: "a macro spider on a dewy web; 'she only walks on the non-sticky threads' and 'her feet are oily'; a list of three facts over stock-style close-ups; ends on the spider eating the fly",
  collision: "a trap built of glue / its builder pressing that glue about 1,500 times per leg while building it; and the obvious answer (avoid the glue) / the count that rules it out",
  ours: "the field's answer is our turn 1, broken by the paper's own count; the whole film is one web on one night into dawn, with the camera turning as she turns, so the mechanism is always on her own leg on her own web",
  constraint: "one web, one night into dawn; no lab bench, no slides, no microscope frame; the washed-leg test is one leg in a falling drop beside the web; the meter only ever counts glue touches",
  risk: "the number is an estimate ('on the order of 1,500') from finished webs, so it is always 'about'; and the film ends on an honest 'nobody's tested that' instead of a neat answer",
  cut: "beats: the silk chemistry (glycoprotein glue), the second species (Gasteracantha's spiny body), the claws; figures: any force or percentage; lines: 'oily feet', 'like walking on fly paper', the genus rename (Trichonephila) as a nerd aside; facts: web recycling (not checked for this species)",
  signature: "the finished spiral lighting up at once along every bead her back leg touched, 'about 1,500'; 'Oh, fifteen hundred. There goes my lunch.'",
};

export const CHARACTER = {
  take: "the obvious answer is half right; the spider touches her own glue on purpose, about 1,500 times per back leg per web, and gets away with it because her legs are built and coated not to hold it",
  delight: "the hair's 'drip tip' (the glue just drips off the end), and the paper's honest 'not tested': 'I love an honest gap.'",
  joke: "b1 out for a stroll; b2 the lunch bet; b6 there goes my lunch; b10 a non-stick coat; b13 the fly came with none of these",
  after: "b6: 'Oh, fifteen hundred. There goes my lunch.' (pays off her b2 bet)",
  bit: "the insider word: 'drip tip' (b8, labelled), once; b12 the answer stays plain",
};

export default {
  title: "why don't spiders stick to their own webs?",
  bpm: 96,
  voice: VOICE,
  question: "why don't spiders stick to their own webs?",
  // the follow test (D-062): one true reason to follow, right after the number's mechanism: her love of the honest gap
  follow: { arm: "line", line: "I love an honest gap." },
  // one dominant hue: dawn leaf green (forest edge), warm umber shadows; kept: the gold of the silk and low sun, and the vermilion square
  grade: { hue: 105, pull: 0.08, keep: [46, 12], keepWidth: 28, satCap: 0.95, vibrance: 0.3, gamma: 0.96, shadow: 0.28, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter: glue touches by one back leg while one web is built (L5). It counts only in b3-b5 (the build), lands on
    // "about 1,500" as text (an estimate, never a precise count), holds, and returns to 0 for the loop.
    label: "glue touches, one back leg", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b3+1.6", over: 4.4, from: 0, to: 120, ease: "in", label: "glue touches, one back leg" },
      { at: "b4+0.0", over: 2.4, from: 120, to: 1400, ease: "in", label: "glue touches, one back leg" },
      { at: "b5+0.2", over: 0.05, from: TOUCHES, to: TOUCHES, label: "glue touches, one back leg, one web", text: "about 1,500" },
      { at: "b14+0.0", over: 0.05, from: 0, to: 0, label: "glue touches, one back leg", text: null },
    ],
    payoffAt: "b5+0.2",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Briceño, R. D. and Eberhard, W. G., \"Spiders avoid sticking to their webs: clever leg movements, branched drip-tip setae, and anti-adhesive surfaces\", Naturwissenschaften 99:337-341 (2012). The 1,500 figure is the paper's estimate for each fourth leg during one Nephila clavipes orb. See research/ledger.md.",
  },
  sound: {
    // Composed in code (0 credits). Arc: a quiet pluck pattern with the fly's buzz on top (b1-b2), a ticking build that speeds
    // with the meter (b3-b4), a hard cut under "leg" so the number lands on the brand sound alone (b5), the groove back for
    // the mechanism (b7-b9), a hush and a hit for the coat (b10), light for the honest gap and the answer, frame one's bed
    // again for the loop.
    music: {
      style: "pluck", key: "A", mode: "dorian", progression: ["i", "IV", "i", "VII"], seed: 1500, level: -2,
      sections: [
        { from: "b1", energy: 1 }, { from: "b3", energy: 2 }, { from: "b4", energy: 3 }, { from: "b5", energy: 0 }, { from: "b6", energy: 1 },
        { from: "b7", energy: 2 }, { from: "b10", energy: 3 }, { from: "b11", energy: 1 }, { from: "b12", energy: 2 }, { from: "b14", energy: 1 },
      ],
      hits: [
        { at: "b1", word: "stroll", kind: "stab", level: -4 },
        { at: "b6", word: "lunch", kind: "stab" },
        { at: "b10", word: "coat", kind: "impact" },
        { at: "b12", word: "web", kind: "bass" },
      ],
      drops: [
        { at: "b4+1.9", beats: 3, tail: "cut", slam: false },   // under "...per leg": silent until b5's number
      ],
    },
    // Spot effects from the shared library (assets/sfx). The fly's buzz and the glue presses are to be code-made at the sound stage.
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -8 },
      { at: "b2+0.0", file: "transitions/soft-push-swell", level: -8 },
      { at: "b3+0.0", file: "transitions/whip-swish-air-t1", level: -7 },
      { at: "b3+1.6", file: "foley/dial-needle-tick-t1", level: -8 },
      { at: "b4+0.0", file: "machines/chip-flap-tick-t1", level: -9 },
      { at: "b5+0.1", file: "transitions/stage-reverb-bloom-t1", level: -4 },
      { at: "b6+0.0", file: "transitions/soft-push-swell", level: -8 },
      { at: "b7+0.0", file: "transitions/whip-swish-air-t2", level: -7 },
      { at: "b8+2.4", file: "ui/soft-blip", level: -6 },
      { at: "b9+0.0", file: "foley/crab-skitter-t1", level: -7 },
      { at: "b10+0.0", file: "transitions/whip-pan", level: -6 },
      { at: "b10+2.6", file: "impacts/block-rim-clunk", level: -4 },
      { at: "b12+0.0", file: "transitions/whip-swish-air-t3", level: -7 },
      { at: "b13+0.4", file: "foley/crab-skitter-t2", level: -8 },
      { at: "b14+0.0", file: "transitions/soft-push-swell", level: -8 },
    ],
  },
};
