// "why don't spiders stick to their webs?": the beat sheet (eval-h04). 116 BPM (one music beat = 0.517 s), about 63 s.
// D-049: Annika tells the whole film; words on screen are keys only (the question, the number, a few labels drawn in scenes).
// `*word*` marks the word the music hits. Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks
// our framing or the drawing's own count.
// Constraint (brief): the camera lives at leg-tip scale. The whole spider is seen only in b2 and the b4 pull-back, and the
// web is never a pretty dewy wide shot.
// Route: frame one is a golden-brown leg tip pressing into a beaded glue line, the counter at "touches 1"; the usual answer
// (dry spokes, b2); turn 1, the build (b3-b4: the legs press on fresh glue lap after lap, the counter climbing); the guess
// (b5); the number (b6, the paper's own words, the square hops, the voice rests); her reaction (b7); trick one, the branched
// hairs, and their insider name (b8-b9); trick two, footwork (b10); turn 2, the lab wash: a clean leg sticks (b11); what that
// means (b12); the answer (b13); the follow line (b14); back to frame one (b15).
// Spine: a web looks like a trap she tiptoes around, but she handles her own glue barefoot hundreds to thousands of times a
// build. Hairy feet, careful steps and a non-stick coat let her, and a washed leg sticks.
// OPEN before lock (ledger L3): replace the range with P1's exact per-web count if its Results give one.

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why don't spiders stick", "to their own *webs*?"], say: "That's glue. And she's *standing* in it.", sayAt: 0.6,
    scene: "frame one: macro, low morning light through rainforest green; one golden-brown hairy leg tip (two curved claws, a brush of hairs) presses down onto a gold thread strung with glue beads; the beads bulge against the hairs, the thread dips; the foot lifts clean and the beads spring back round; counter 'touches 1' (L1, L3; the drawing's own count, ours)" },
  { id: "b2", beats: 10, plate: ["the spokes are", "*dry*"], say: "The usual answer: only the spiral's sticky, so she sticks to the *spokes*.", sayAt: 0.2, reveal: true,
    scene: "pull back to the whole spider, a Nephila clavipes female, long banded legs, at the hub of a gold orb; the spokes glow matte and dry, the spiral glints with beads; she takes one step out along a spoke, feet only on dry silk (L1, L2: the usual answer, our framing)" },
  { id: "b3", beats: 10, plate: [], say: "I'm Annika, and I'd have bet on that too. Then Briceño and Eberhard filmed one *building*.", sayAt: 0.1, turn: true,
    scene: "a small lens and a ring light slide in at the frame edge (the close-up camera, L4); cut to the outer web half-built: dry spokes in place, the sticky spiral only begun; she starts the next lap" },
  { id: "b4", beats: 10, plate: ["she *touches* the", "glue anyway"], say: "Lap after lap, her legs press right on the fresh *glue*.", sayAt: 0.1, reveal: true,
    scene: "at leg-tip scale, following one back leg round a lap: each time a new beaded line goes down, a leg tip presses on it, tap, tap, tap, one tick on the music per touch; the counter climbs with every touch; a quick pull-back shows the spiral growing (L3; the count is our drawing's)" },
  { id: "b5", beats: 8, plate: [], say: "So how many times does she touch her own glue, building one web? *Guess*.", sayAt: 0.1,
    scene: "the camera holds on one leg tip resting on a beaded line; the counter keeps ticking, slower; the music thins to one pulse" },
  // the number beat: no voice, so the brand sound plays alone and no line reads the plate
  { id: "b6", beats: 6, plate: ["*hundreds to thousands*", "of touches, one web"], src: "briceño & eberhard, 2012",
    scene: "the number: pull up off the leg to the finished orb, every touch point along the spiral lighting gold at once like a lit wire; the counter gives way to the paper's words; the square hops" },
  { id: "b7", beats: 6, plate: [], say: "Barefoot, every time. I'd be stuck at touch *one*.", sayAt: 0.25,
    scene: "back at leg-tip scale: the leg tip lifts clean off a bead once more, a small pop of glue springing back; the spider's front leg taps twice, unbothered (her reaction)" },
  { id: "b8", beats: 10, plate: ["*hairs* on", "the hairs"], say: "Trick one: her legs are covered in branched hairs, so the glue meets their tips, not the leg.", sayAt: 0.1, reveal: true,
    scene: "the camera dives into the leg tip: a forest of hairs, each branching near its end into fine side-twigs; a glue bead touches only a few twig tips and a gap of air stays between the bead and the leg's skin (L5)" },
  { id: "b9", beats: 8, plate: [], say: "The paper calls them drip-tip *setae*. Hairs. Fancy *hairs*.", sayAt: 0.2,
    scene: "one branched hair turns slowly in the light like a specimen on a pin; a tiny label 'drip-tip setae' writes itself beside it and then 'hairs' under it (L6)" },
  { id: "b10", beats: 8, plate: [], say: "Trick two is footwork: a careful tap in, a careful pull *out*.", sayAt: 0.1,
    scene: "slow motion at leg-tip scale: the leg tip comes straight down onto a line, presses, and lifts straight up without sliding; the bead stretches a hair-thin thread and lets go (L7)" },
  { id: "b11", beats: 10, plate: ["washed leg:", "it *sticks*"], src: "lab test, reconstruction", say: "Trick three turned up in the lab. Wash a leg in solvent and it *sticks*.", sayAt: 0.1, turn: true,
    scene: "a lab bench under a cool lamp: one leg held in forceps dips into a beaker labelled 'hexane + water', comes out, touches a sticky line; the line stretches and stretches and the leg does not come free; the music stops dead on 'sticks' (L8, labelled reconstruction)" },
  { id: "b12", beats: 8, plate: ["a non-stick", "*coat*"], say: "So the clean leg's the sticky one. That's backwards, and I *love* it.", sayAt: 0.2, reveal: true,
    scene: "split frame: left, the washed leg glued fast, the line taut; right, a living spider's leg tip with a faint sheen along its hairs, lifting clean off the same kind of line (L8)" },
  { id: "b13", beats: 10, plate: [], say: "That's the answer: hairs that barely touch, careful steps, and a coating the glue won't grab.", sayAt: 0.1, answer: true,
    scene: "the three at once, at leg-tip scale on the web: the branched hair tips, the straight-down tap, the sheen; the leg lifts clean and the counter's touch total pulses gold (L9)" },
  { id: "b14", beats: 6, plate: [], say: "I watch spiders build in slow motion. *Recreationally*.", sayAt: 0.1, follow: true,
    scene: "the spider at the hub, seen whole for a breath, turns her head toward the lens and resettles" },
  { id: "b15", beats: 2, plate: [], scene: "back to frame one exactly: the leg tip presses into the beaded line, the counter at 'touches 1' (the loop)" },
  { id: "b16", beats: 2, plate: [], scene: "close (overlay)" },
];

// Alternative first beats (hook_check.py); BEATS[0] is the chosen one.
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["why don't spiders stick", "to their own *webs*?"], say: "That's glue. And she's standing in it.", sayAt: 0.6, scene: "macro: a leg tip pressing into a beaded glue line, lifting clean (chosen)" },
  { id: "o2", beats: 8, plate: ["a fly sticks here.", "*she* doesn't."], say: "Same thread, same glue, two very different mornings.", sayAt: 0.6, scene: "a fly's wing caught on a beaded line while a spider's foot steps onto the line beside it" },
  { id: "o3", beats: 8, plate: ["wash this leg and", "it *sticks*"], say: "Clean it, and the glue wins. Odd, right?", sayAt: 0.6, scene: "forceps dip one leg into a beaker, then touch it to a line that won't let go" },
  { id: "o4", beats: 8, plate: ["hundreds of *touches*,", "zero stuck"], say: "She's been in her own glue all morning.", sayAt: 0.6, scene: "a counter ticking as a leg taps along a fresh spiral, lap after lap" },
  { id: "o5", beats: 8, plate: ["the *spokes* are dry.", "so what?"], say: "That's everybody's answer, and it doesn't hold.", sayAt: 0.6, scene: "the orb from the hub, spokes matte, spiral glinting, the spider stepping onto the spiral" },
  { id: "o6", beats: 8, plate: ["her feet are", "*hairier* than this"], say: "Every leg ends in a brush. That matters.", sayAt: 0.6, scene: "a dive into a forest of branched hairs at a leg's tip" },
];

export const CHOICES = {
  default: "a garden spider on a dewy web at dawn, wide and pretty; 'she only walks on the dry spokes, and her feet are oily'; the hero is the web; a slow push-in on dew drops; the end is 'nature is amazing'",
  collision: "a glue trap whose builder handles the glue barefoot hundreds to thousands of times while making it; and a clean leg is the sticky one",
  ours: "the camera lives at one leg tip's scale, so the 'dry spokes' answer is broken by watching her build, and the payoff is a lab wash where cleaning the leg makes it stick. Picked over the fly's-eye lens (a victim, and the field's default framing) and the 'hairy feet' zoom (too close to our gecko film's dive into hairs, so the hair dive here is one beat, not the film)",
  constraint: "leg-tip scale throughout; the whole spider only in b2 and the b4 pull-back; no dewy wide shot, ever",
  risk: "the number is the authors' own range, not one count, and the second turn says 'clean equals sticky', which sounds wrong until the picture shows it",
  cut: "beats: the fly getting caught (victim, and the field's first picture), the spider eating its old web, the third claw, the 'oily feet' myth as its own beat, a Gasteracantha cameo; lines: 'nature's non-stick pan', 'she isn't magic, she's well-groomed', a hello on frame one; facts: what the coating is made of (not settled, L10), the second camera's adhesion estimates (no figure read)",
  signature: "the counter ticking on every touch as she pats down her own glue barefoot; 'Hairs. Fancy hairs.'",
};

export const CHARACTER = {
  take: "the usual answer is the one the spider breaks most: she's in the glue constantly, and the cleanest leg is the stickiest one",
  delight: "the paper's own name for the hairs, 'drip-tip setae', said once with relish, then 'Hairs. Fancy hairs.'; and naming Briceño and Eberhard, who filmed it up close",
  joke: "b2 'she sticks to the spokes' (the answer that's a pun on the question); b7 'I'd be stuck at touch one'; b9 'Hairs. Fancy hairs.'; b11 the music stops dead on 'sticks' (a sound gag); b14 'Recreationally.'",
  after: "b7: 'Barefoot, every time. I'd be stuck at touch one.' (a callback to b1's 'standing in it', never the number read back)",
  bit: "the hello is a lost bet (b3, about 9-14 s, after the usual answer); the leak is b12, 'That's backwards, and I love it.' The answer line (b13) stays plain",
};

// Voice pace as in the recent fast cuts; durations are measured after the owner's yes (voiceover), not here.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.7, speed: 1.1, tempo: 1.0 };

export default {
  title: "why don't spiders stick to their webs?",
  bpm: 116,
  voice: VOICE,
  question: "why don't spiders stick to their webs?",
  // the follow test (D-062): one true reason to follow, right after the answer; fresh wording
  follow: { arm: "line", line: "I watch spiders build in slow motion. Recreationally." },
  close: { closeDur: 1.03, scale: 0.26 },
  // one dominant hue: rainforest green at morning, umber ink shadows; kept: the silk's gold and the vermilion square
  grade: { hue: 135, pull: 0.1, keep: [46, 12], keepWidth: 26, satCap: 0.95, vibrance: 0.3, gamma: 0.96, shadow: 0.28, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // touches on sticky silk in OUR drawing (ours, never presented as data) from frame one; at the payoff it gives way to the
    // paper's own words (L3), held as text; reset to 1 for the loop.
    label: "touches", unit: "", start: 1, decimals: 0, maxWidth: 740,
    segments: [
      { at: "b4+0.3", from: 1, to: 38, over: 4.6, ease: "linear", label: "touches" },
      { at: "b5+0.0", from: 38, to: 47, over: 3.6, ease: "out", label: "touches" },
      { at: "b6+0.1", from: 47, to: 47, over: 0.05, label: "touches, one web", text: "hundreds to thousands" },
      { at: "b15+0.0", from: 1, to: 1, over: 0.05, label: "touches", text: null },
    ],
    payoffAt: "b6+0.2",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Briceño and Eberhard, \"Spiders avoid sticking to their webs: clever leg movements, branched drip-tip setae, and anti-adhesive surfaces\", Naturwissenschaften 99:337-341 (2012).",
    instagram: { caption: "why don't spiders stick to their own webs?\nwhile building one web, a spider presses on its own sticky lines hundreds to thousands of times. branched hairs, careful steps and a non-stick coat on the legs get it out every time. wash the coat off and the leg sticks.\nsource: briceño & eberhard, naturwissenschaften, 2012", hashtags: ["spiders", "spiderweb", "animalfacts", "science", "whyarcade"] },
    tiktok: { caption: "why don't spiders stick to their own webs? they touch the glue hundreds to thousands of times per web. briceño & eberhard, 2012", hashtags: ["spiders", "spiderweb", "animalfacts", "learnontiktok"] },
    youtube: { title: "why don't spiders stick to their webs?", description: "orb-weaving spiders press on their own sticky silk hundreds to thousands of times while building each web. filming golden orb-weavers up close, briceño and eberhard found three things working together: dense branched hairs that cut the contact with the glue, careful movements in and out, and a surface layer on the legs that resists it. legs washed with hexane and water stuck more.\n\nsource: briceño & eberhard, \"spiders avoid sticking to their webs\", naturwissenschaften 99:337-341 (2012)." },
  },
  sound: {
    music: {
      // composed in code: a dry plucked pattern in A minor; one pulse under the guess, a full stop on 'sticks' in b11
      style: "pluck", key: "A", mode: "minor", progression: ["i", "VII", "VI", "VII"], seed: 204, level: -2,
      sections: [{ from: "b1", energy: 2 }, { from: "b3", energy: 2 }, { from: "b4", energy: 3 }, { from: "b5", energy: 1 }, { from: "b6", energy: 1 }, { from: "b7", energy: 2 }, { from: "b8", energy: 2 }, { from: "b11", energy: 3 }, { from: "b12", energy: 1 }, { from: "b13", energy: 2 }, { from: "b14", energy: 1 }],
    },
    sfx: [
      { at: "b1+0.3", file: "ui/soft-blip", level: -6 },
      { at: "b2+0.0", file: "transitions/soft-push-swell", level: -5 },
      { at: "b3+0.0", file: "transitions/whip-pan", level: -6 },
      { at: "b4+0.3", file: "ui/pulse-tick-soft-t1", level: -5 },
      { at: "b6+0.1", file: "transitions/stage-reverb-bloom-t1", level: -4 },
      { at: "b7+0.4", file: "ui/soft-blip", level: -6 },
      { at: "b8+0.0", file: "transitions/whip-swish-air-t1", level: -7 },
      { at: "b9+0.0", file: "transitions/whip-swish-air-t2", level: -7 },
      { at: "b10+0.0", file: "transitions/soft-push-swell", level: -6 },
      { at: "b11+0.0", file: "transitions/whip-pan", level: -6 },
      { at: "b11+3.2", file: "impacts/block-rim-clunk", level: -3 },
      { at: "b12+0.0", file: "transitions/whip-swish-air-t3", level: -7 },
      { at: "b13+0.0", file: "transitions/soft-push-swell", level: -6 },
      { at: "b15+0.0", file: "ui/soft-blip", level: -6 },
    ],
  },
};
