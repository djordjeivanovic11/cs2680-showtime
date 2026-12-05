// "why do we hiccup?": the beat sheet, the live meter and the sound plan (eval-h02). 100 BPM. Annika tells the whole film (13 spoken
// lines, about 150 words, D-049); `*word*` marks the word the music hits. Words on screen are keys only: the question from frame one, the
// number, one claim plate near the end and a few 1-3 word labels drawn by the scenes. Every claim is in research/ledger.md (C-numbers in
// the scene notes).
// Spine: a hiccup looks like your stomach misbehaving, but it's a breath your body grabs and slams shut 35 milliseconds later (the "hic"
// is the slam), probably because it's an old gill-pumping move you share with tadpoles; you did it in the womb, nowhere near air.
// Constraint: the first half (b1-b7) happens inside ONE hiccup, slowed about 700 times; the meter is that hiccup's stopwatch and the "hic"
// sound is withheld until it reads 35. One continuous camera: down through her chest, up her windpipe, out of her mouth, down through the
// pond's surface to the tadpole, back up to frame one. No hands on screen (her arms are folded under her chin).
// Route: frame one, the girl frozen mid-hiccup on the dock, the tadpole under her face, the clock already ticking; the dive to the
// diaphragm (b2); hello with a bet on the fizzy drink (b3); turn 1, it's a breath (b4); air at the vocal cords (b5); the guess (b6, options
// drawn); the slam and the number (b7, voice rests, the square hops, the hic finally plays); her reaction (b8); the real question (b9);
// turn 2, the tadpole does the same move (b10); CO2 calms both (b11); the womb at nine weeks (b12); the answer (b13); her opinion (b14);
// the close into frame one (b15).
// Timings are estimates (no voice measured yet): wps 3.0; the meter's `over` values assume 100 BPM and are re-tuned after the voice pass.

const VOICE = { lead: 0.15, gap: 0.15, wps: 3.0 };

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why do we *hiccup*?"], say: "I've slowed this hiccup down. A *lot*.", sayAt: 1.0, reveal: true,
    scene: "frame one (C1, reconstruction: slowed about 700x): late afternoon, a weathered wooden dock over a duckweed pond, yellow-green light; a girl of about ten in a red cap lies on her front, arms folded under her chin, face over the edge, caught mid-hiccup: shoulders lifted a few pixels, eyes wide, cheeks a little puffed, frozen; a fat tadpole hangs in the water right under her face, tail curling slowly (the only thing moving at normal speed besides the light on the water and the clock); the meter ticks from 0.0 ms; at 0.5 s a single drop falls from her chin and hangs in the air, crawling down" },
  { id: "b2", beats: 6, plate: [], say: "Under her lungs, a dome of muscle yanks *down*.", sayAt: 0.15,
    scene: "the plunge (C2): the camera tips over and dives through her back into a simple lit cutaway of the chest (ledger: reconstruction): two pale lungs, and under them a taut dome of muscle that jerks down hard on the music hit; the lungs stretch; label 'diaphragm' arrives 0.3 s before the jerk" },
  { id: "b3", beats: 7, plate: [], say: "I'm Annika, and I bet you've blamed the fizzy *drink*.", sayAt: 0.15,
    scene: "the camera drops one floor below the dome (C5): her stomach, round and full, lemonade bubbles rising in it and popping against the dome's underside; a can of lemonade lies on the dock planks seen through the cutaway's edge; label 'trigger'" },
  { id: "b4", beats: 7, plate: [], say: "Fair, it can start there. But a hiccup is a *breath*.", sayAt: 0.15, turn: true,
    scene: "turn 1 (C3, C5): the camera swings away from the stomach and up past the dropping dome; the stomach dims; the lungs fill like a bellows; on 'breath' a wide whoosh of pale air motes starts upward from the lungs, the first big change of direction in the film; label 'a breath in'" },
  { id: "b5", beats: 7, plate: [], say: "Air rushes up toward two little folds, your vocal *cords*.", sayAt: 0.15,
    scene: "the camera rides the air up the windpipe (a straight lit tube, rings as rim-lit ribs) to the top, where it looks down from above at two pale folds, wide open, the air streaming between them; label 'vocal cords' arrives as the folds come into view; the meter passes 20 ms" },
  { id: "b6", beats: 7, plate: [], say: "So how long does that breath get before they slam *shut*?", sayAt: 0.15, reveal: true,
    scene: "the guess (C1): the folds begin to swing toward each other, slowly; three tags float into the open gap as options, '1 s?', '0.1 s?', 'less?' (drawn, never voiced); the music thins to a ticking hi-hat; the meter crawls past 30 ms; under the end of the question the music drops out" },
  { id: "b7", beats: 5, plate: ["*35* milliseconds", "breath in to slam"], src: "kahrilas & shi, gut, 1997",
    scene: "THE NUMBER (C1, C4): on the downbeat the folds slam shut, the air motes pile up against them and burst sideways; THE HIC finally plays (the sound withheld for the whole first half); the meter stops on 35 and the square hops; the 'less?' tag fills solid; label 'vocal cords shut'; the voice rests" },
  { id: "b8", beats: 8, plate: [], say: "All that waiting, for *that*. And the hic? That's the slam.", sayAt: 0.2, reveal: true,
    scene: "her reaction (C4): the camera shoots back out of her mouth in one fast pull; real time resumes; the girl jolts, 'hic', her cap bumps up, she glares down at the water; a ripple rings out from her chin; no new label" },
  { id: "b9", beats: 6, plate: [], say: "But why grab a breath and then *refuse* it?", sayAt: 0.15, turn: true,
    scene: "turn 2 begins: the ripple reaches the tadpole; the camera follows the ripple down through the pond's surface (Bayer dither at the waterline), the girl's face wobbling above, the tadpole turning to look up at us" },
  { id: "b10", beats: 11, plate: [], say: "Ask the tadpole: it gulps water over its gills with its windpipe shut, so its lungs don't *flood*.", sayAt: 0.15, reveal: true,
    scene: "the tadpole's cutaway (C6, reconstruction): its mouth gulps, green water streams over feathery gills and out of a side opening; at the top of its tiny windpipe a slit snaps shut on each gulp, the same snap and the same order as her folds (pull, then shut); the camera holds the tadpole and a ghost of her folds side by side for one gulp; labels 'gills' and 'windpipe shut'" },
  { id: "b11", beats: 7, plate: [], say: "More carbon dioxide calms both. Maybe that's why holding your breath *helps*.", sayAt: 0.15,
    scene: "(C7, C8) a haze of grey CO2 dots drifts into the water and the tadpole's gulping slows; cut up through the surface: the girl, cheeks puffed, holding her breath, eyes squeezed; her next hiccup comes late and small; label 'more co2'" },
  { id: "b12", beats: 8, plate: [], say: "You did it in the womb, about nine weeks in, nowhere near *air*.", sayAt: 0.15, reveal: true,
    scene: "(C9, reconstruction) the pond's surface becomes a soft drawn ultrasound fan, warm grey on umber: a tiny curled shape jolts once, twice, in rhythm with the hiccup sound at low level; label 'in the womb'; no anatomy, no clinic, no medical frame" },
  { id: "b13", beats: 10, plate: ["older than", "your first *breath*"], say: "So a hiccup is a breath grabbed and slammed shut, probably left over from ancestors who breathed *water*.", sayAt: 0.4, answer: true,
    scene: "the answer (C3, C6, C10): the fan dissolves back into the pond; the camera rises through the waterline with the tadpole in the lower half and the girl above, both jolting on the same beat, a ripple and a 'hic' together; the plate sits in the waterline gap between them" },
  { id: "b14", beats: 7, plate: [], say: "Nobody's proven it. I still say she's doing a tadpole *impression*.", sayAt: 0.15, leak: true,
    scene: "(C10) the camera settles back on the dock at frame one's framing; the girl hiccups once more and freezes mid-hiccup, exactly frame one's pose; the tadpole swims back under her face" },
  { id: "b15", beats: 3, plate: [], scene: "close (overlay): frame one exactly (the frozen hiccup, the hanging drop, the tadpole under her face, the meter at 0.0), collapsed into the square inside the loop seam" },
];

// three openings for the hook check; o1 is the chosen one (b1)
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["why do we *hiccup*?"], say: "I've slowed this hiccup down. A *lot*.", sayAt: 1.0,
    scene: "the girl frozen mid-hiccup on the dock, the tadpole under her face, a drop hanging off her chin, the millisecond clock ticking from 0.0" },
  { id: "o2", beats: 8, plate: ["why do we *hiccup*?"], say: "This tadpole and that girl are doing the same *thing*.", sayAt: 1.0,
    scene: "from under the water looking up: the tadpole in front, the girl's face wobbling above the surface; both jolt on the same beat, a ripple and a bubble" },
  { id: "o3", beats: 8, plate: ["why do we *hiccup*?"], say: "Someone in here is hiccupping, and they've never breathed *air*.", sayAt: 1.0,
    scene: "a soft drawn ultrasound fan on umber, a tiny curled shape jolting in rhythm; the fan's edge is a pond's waterline" },
];

export const CHOICES = {
  default: "a cartoon diaphragm spasming in a cutaway torso, a 'HIC!' speech bubble, 'it's your diaphragm', a list of cures (sugar, scare, upside-down water), 'scientists don't know', maybe a fish ancestor at the end",
  collision: "a breath your body takes and isn't allowed to finish / a breathing reflex you were doing before you ever breathed air, the same snap a tadpole uses so water doesn't flood its lungs",
  ours: "the first half of the film is one hiccup slowed about 700 times: the meter is its stopwatch, the camera travels inside it, and the 'hic' the viewer has been waiting for only plays when the clock hits 35 ms; then a ripple from her chin carries us under the dock to the tadpole doing the same move",
  constraint: "the first 25 seconds happen inside one 35 ms hiccup; one continuous camera (chest, windpipe, out, into the pond, back); the hic sound is withheld until the number; no hands on screen",
  risk: "the payoff is withheld sound: the film's only 'hic' lands on the number, so the first half has no hiccup noise at all; and the answer is a hypothesis said as 'probably', with 'nobody's proven it' left in",
  cut: "beats: the cures list, the tracheostomy case (hiccups that really breathe), the burp hypothesis (Howes 2012), newborn brain responses (Whitehead 2019), the 68-year record; lines: 'your diaphragm has a mind of its own', 'scientists are stumped'; pictures: the speech bubble, a fish crawling onto land",
  signature: "a hiccup slowed until the 'hic' takes twenty seconds to arrive, and a tadpole under the dock doing it too",
};

export const CHARACTER = {
  take: "a hiccup is your body slamming the door on a breath it grabbed without asking you, and it's probably a tadpole move you were already doing before you were born",
  delight: "the 35 milliseconds, and that the 'hic' isn't your stomach at all but your vocal cords slamming (Kahrilas and Shi, Gut 1997, from Davis's 1970 recordings)",
  joke: "b1 'I've slowed this hiccup down. A lot.'; b8 'All that waiting, for that.' (the withheld hic paid as a sound gag); b10 'Ask the tadpole'; b14 the tadpole impression",
  after: "b8: an understatement about the wait, then the because (the hic is the slam); never the number read back",
  bit: "the honest shrug (b14 'Nobody's proven it.'), said with relish, once; b3 carries the hello as a bet",
};

export default {
  title: "why do we hiccup?",
  bpm: 100,
  voice: VOICE,
  question: "why do we hiccup?",
  // one dominant hue: duckweed yellow-green (pond, light, the inside of the cutaway warmed to it); warm umber shadows; kept: her red cap,
  // skin; the womb fan stays warm grey on umber
  grade: { hue: 88, pull: 0.08, keep: [5, 25], keepWidth: 26, ban: [250, 300], banTo: 88, satCap: 0.92, vibrance: 0.3, gamma: 0.95, shadow: 0.32, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // the stopwatch of one hiccup, slowed about 700x: from the diaphragm's pull to the glottis shutting (C1); it never reads 35 before b7
    label: "ms, slowed down", unit: "", start: 0, decimals: 1,
    segments: [
      { at: "b1+0.3", over: 24.9, from: 0, to: 34.9, ease: "linear" },
      { at: "b7+0", over: 0.01, from: 35, to: 35, decimals: 0, label: "ms, breath in to slam" },
      { at: "b15+0", over: 0.01, from: 0, to: 0, decimals: 1, label: "ms, slowed down" },
    ],
    payoffAt: "b7",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Kahrilas PJ, Shi G, \"Why do we hiccup?\", Gut 41(5): 712-713 (1997); Straus C et al., \"A phylogenetic hypothesis for the origin of hiccough\", BioEssays 25: 182-188 (2003); de Vries JIP, Visser GHA, Prechtl HFR, Early Human Development 7: 301-322 (1982). See research/ledger.md.",
    instagram: {
      caption: "why do we hiccup? a hiccup is a breath your body grabs and then slams shut.\nyour diaphragm yanks down, air rushes in, and about 35 milliseconds later your vocal cords snap shut: that's the 'hic'. one leading idea says it's left over from gill breathing, the move a tadpole makes to keep water out of its lungs. nobody has proven it.\nsource: kahrilas & shi, gut, 1997; straus et al., bioessays, 2003",
      hashtags: ["hiccups", "humanbody", "biology", "science"],
    },
    tiktok: {
      caption: "why do we hiccup? your vocal cords slam shut about 35 milliseconds into a breath. source: kahrilas & shi, gut 1997",
      hashtags: ["hiccups", "humanbody", "biology", "learnontiktok"],
    },
    youtube: {
      title: "why do we hiccup?",
      description: "why do we hiccup? a hiccup starts as a sudden pull of the diaphragm and rib muscles, a breath in, and about 35 milliseconds later the glottis (the gap between the vocal cords) snaps shut, which makes the 'hic'. why the body does it isn't settled. one hypothesis traces it to gill ventilation in amphibians like tadpoles, which keep the glottis shut while pumping water over their gills; another says it helps young mammals bring up swallowed air. fetuses hiccup from about nine weeks of pregnancy.\nsources: Kahrilas & Shi, Gut 41: 712-713 (1997); Straus et al., BioEssays 25: 182-188 (2003); Howes, BioEssays 34: 451-453 (2012); de Vries, Visser & Prechtl, Early Human Development 7: 301-322 (1982).",
      hashtags: ["hiccups", "humanbody"],
    },
  },
  sound: {
    // code-composed score (0 credits). Arc: a slow, suspended marimba bed under the frozen hiccup (b1-b3), a lift on the turn (b4), a
    // ticking thin-out into the guess (b6) and a full drop before the number; the slam and the first 'hic' are the hit (b7); a bouncier
    // pond groove for the tadpole (b9-b11), soft and low for the womb (b12), full for the answer, then back to the suspended bed for the loop.
    // The one gag: no hiccup sound at all until b7.
    music: {
      style: "marimba", key: "G", mode: "major", progression: ["I", "iii", "IV", "V"], seed: 82, level: -2, drums: "soft",
      sections: [
        { from: "b1", energy: 1 }, { from: "b2", energy: 2 }, { from: "b4", energy: 3 }, { from: "b6", energy: 1 }, { from: "b7", energy: 4 },
        { from: "b8", energy: 2 }, { from: "b9", energy: 3 }, { from: "b12", energy: 1 }, { from: "b13", energy: 3 }, { from: "b14", energy: 2 }, { from: "b15", energy: 1 },
      ],
      drops: [{ at: "b6+3.6", beats: 1, tail: "cut" }],
    },
    // spot effects to pick from assets/sfx at the sound stage (sound.mjs writes audio/sfx.js): a slowed water drip (b1, 0.5 s); a deep
    // muscle thump on the dome (b2); fizzy pops (b3); an air whoosh rising (b4-b5); a soft clock tick under the guess (b6); THE HIC, a dry
    // glottal click with a body jolt, plus the brand thunk and "Whaaaat?" (b7); a cap bump and a water ripple (b8); an underwater muffle at
    // the waterline (b9); a small wet gulp and click per tadpole gulp (b10); a held-breath hum (b11); a muffled heartbeat-free low pulse
    // under the fan (b12); a hic and a plip in unison (b13).
    sfx: [],
  },
};
