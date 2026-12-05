// "why do we hiccup?" (eval-h02): the beat sheet, the live meter and the sound plan. 88 BPM (beat 0.682 s, bar 2.73 s), 92 beats
// written; beatsheet.mjs --check holds them to about 64.1 s on the estimated voice (trim at the dry run if the measured lines run long). Annika tells the whole film (13 spoken lines, about 150 words); the on-screen words are keys only: the question, the
// number and a few labels drawn by the vector layer. `*word*` marks the stressed word the music hits. Every claim is in
// research/ledger.md (C-numbers in the scene notes); "ours" marks our arithmetic.
// Constraint: one kitchen windowsill. A kid with his chin on the sill and a jam jar with a tadpole in it; every inside view is an
// x-ray opened through the kid's neck, the jar's glass or (once) a womb silhouette drawn on the misted window. No floating diagrams,
// no cutaway to a lab, no hands (his arms are folded under his chin, out of frame).
// Spine: a hiccup is a sharp breath in with the door shut: the diaphragm yanks, and 35 ms later the vocal cords slam closed, which is
// the "hic" and a terrible way to breathe. Babies do it in the womb before they ever breathe, and a tadpole breathes exactly this way
// through its gills, so the best guess is that the hiccup is a leftover gill breath. Not proven; a rival says it burps air out of
// nursing babies. Extra CO2 calms it.
// Route: frame one, the kid hics and the tadpole gulps in sync (the staged conceit, C12); inside his neck: the yank (b2), the slam
// (b3); her wrong guess, a quarter second (b4); a held filmstrip (b5); 35 ms, the hop (b6); "two frames of this video" (b7);
// turn 1, why keep a breath that doesn't breathe (b8); the womb (b9); turn 2, the tadpole does it on purpose (b10); the answer (b11);
// the honest shrug (b12); the follow line (b13); the CO2 leak (b14); back to the sill, frame one (b15).

const VOICE = { lead: 0.15, gap: 0.15, wps: 3.4 };

export const BEATS = [
  { id: "b1", beats: 7, plate: ["hiccups:", "what are they *for*?"], say: "Watch the jar. Every time he hics, the tadpole *gulps*.", sayAt: 1.0, reveal: true,
    scene: "frame one (C12, staged): a kitchen windowsill in cool morning light through pond-green glass; in the left two-thirds a jam jar of greenish water with one fat tadpole hanging mid-water, side-on, big round eye; behind it, slightly soft, a boy of about nine with his chin on his folded arms on the sill (no hands visible), mid-hiccup: shoulders jolt up, eyes pop; on the SAME frame the tadpole's throat pumps and a bubble line shivers. The promise reads muted in 1 s: a hiccup and a tadpole, linked. At 0.5 s the square pops; the camera holds locked (the jolts are the motion); at 1.6 s and 2.9 s the pair hics again in sync, each with a 'hic' transient and a ripple in the jar" },
  { id: "b2", beats: 7, plate: [], say: "It starts as a sharp breath in, yanked by the muscle under your *lungs*.", sayAt: 0.15, reveal: true,
    scene: "push-in past the jar to the boy's neck and chest; a Bayer dither opens an x-ray through his pyjama top: two lungs, and under them the dome of the diaphragm; on the next hic the dome jerks DOWN hard and air streaks in through the throat; label 'diaphragm' (C1)" },
  { id: "b3", beats: 6, plate: ["breathe in,", "door *shut*."], say: "Then, mid-gulp, your vocal cords slam shut. That slam is the *hic*.", sayAt: 0.15, reveal: true,
    scene: "tilt up the x-ray to the throat: the two vocal cords seen from above as a pale V; the in-rushing air streaks reach them and the V snaps shut on 'slam' with a hard 'hic' transient; the air streaks pile up against the closed cords; label 'vocal cords' (C2)" },
  { id: "b4", beats: 7, plate: ["gulp to slam:", "how *long*?"], say: "Annika, by the way. Gulp to slam, I'd guess a quarter of a *second*.", sayAt: 0.15,
    scene: "the guess (her hello, 'by the way' shape, at about 12 s; her wrong guess is the uncited figure on popular pages, ledger S-note): the x-ray holds; a pocket-watch-style dial appears beside the throat (vector) with a pencil wedge sketched at a quarter turn labelled '0.25 s?'; the meter shows '???'" },
  { id: "b5", beats: 2, plate: [],
    scene: "the held look, no voice: the x-ray becomes a strip of film frames sliding up the screen in slow motion, one frame per diaphragm position: the dome dropping, dropping, the cords still open; the music drops out" },
  { id: "b6", beats: 5, plate: ["*35* ms", "gulp to slam"], src: "newsom davis, brain, 1970",
    scene: "THE NUMBER (C3): the film strip stops; the cords close on the strip's third frame; the meter rolls 0 to 35 in slow motion and the square hops; the '0.25 s?' wedge on the dial is struck through; the voice rests" },
  { id: "b7", beats: 4, plate: [], say: "Oh. That's two frames of this *video*.", sayAt: 0.1, reveal: true,
    scene: "her reaction, arithmetic shape (C4, ours: 0.035 s x 60 fps = 2.1 frames): the strip pulls back to show its sprocket edge; exactly two frames light up between 'gulp' and 'slam'; label '2 frames'" },
  { id: "b8", beats: 6, plate: ["air in.", "door shut. *why*?"], say: "Terrible way to breathe, *honestly*.", sayAt: 0.15, turn: true,
    scene: "turn 1 (C5): back in the throat x-ray, the air streaks bunch against the shut cords and fizzle; almost none reach the lungs, which barely inflate; camera eases out of the neck to the boy, who hics again, unimpressed" },
  { id: "b9", beats: 6, plate: ["hiccups", "in the *womb*"], say: "Babies hiccup in the womb, months before they take a single *breath*.", sayAt: 0.15, reveal: true,
    scene: "(C6) the condensation on the window pane draws itself into a soft womb silhouette with a curled baby inside (simple, no face detail), lit from behind by the morning sun; the little body jolts, a hiccup; no air, only fluid around it; label 'no air yet'" },
  { id: "b10", beats: 8, plate: ["a tadpole", "breathes like *this*"], say: "And a tadpole breathes this way: gulp water, shut the door, push it out the *gills*.", sayAt: 0.15, turn: true,
    scene: "turn 2 (C7): the camera slides along the sill into the jar; an x-ray through the glass: the tadpole gulps water, a tiny glottis snaps shut ahead of its lung buds, and the water streams out over the gill slits in a fan of bubbles; label 'gills'; the tadpole looks at camera, pleased with itself" },
  { id: "b11", beats: 7, plate: ["an old", "gill *breath*"], say: "Best guess: your hiccup is an old gill breath your brainstem never *deleted*.", sayAt: 0.15, answer: true,
    scene: "THE ANSWER (C8): the signature match cut: split by the jar's glass edge, the tadpole's glottis and the boy's vocal cords close on the SAME frame, one 'hic'; label 'best guess' small and clear" },
  { id: "b12", beats: 7, plate: [], say: "Not proven. Another camp says it burps air out of nursing babies' *stomachs*.", sayAt: 0.15, reveal: true,
    scene: "the honest shrug (C9): the window's womb drawing re-forms as a nursing baby's silhouette with a little bubble rising out of its tummy; label 'or: a burp for milk?'; the tadpole, in the jar below, gives the bubble a look" },
  { id: "b13", beats: 4, plate: [], say: "I'll always tell you when nobody *knows*.", sayAt: 0.15, follow: true,
    scene: "the follow line (true of the channel: unproven ideas are labelled as guesses): the two labels 'best guess' and 'or: a burp for milk?' hang side by side on the pane like two notes; the square sits between them, level" },
  { id: "b14", beats: 8, plate: [], say: "Breathe in extra carbon dioxide and hiccups calm down, which may be why holding your breath for a while sometimes *helps*.", sayAt: 0.15, reveal: true,
    scene: "the leak (C10 sourced; C11 ours, 'may'): the boy fills his cheeks and holds his breath, eyes crossed with effort; label 'more CO2: fewer hics'; the tadpole hangs still; no hic comes... for a beat" },
  { id: "b15", beats: 6, plate: [], say: "Next time you hic, say hi to the *jar*.", sayAt: 0.15,
    scene: "the boy lets the breath out, and HICS; the tadpole gulps on the same frame; the camera settles back to the frame-one framing (jar left two-thirds, boy soft behind), so the last frame matches frame one within 6/255 and the loop replays the sync as new" },
  { id: "b16", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats for hook_check.py; BEATS[0] is o1.
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["hiccups:", "what are they *for*?"], say: "Watch the jar. Every time he hics, the tadpole *gulps*.", sayAt: 1.0,
    scene: "SYNC GAG (chosen): a boy's hiccup and a tadpole's gulp on one frame across a windowsill" },
  { id: "o2", beats: 5, plate: ["*35* ms.", "that's a hiccup."], say: "Slow it right down and you can hear the door *slam*.", sayAt: 1.0,
    scene: "NUMBER FIRST: a slow-motion strip of vocal cords closing, the meter frozen at 35" },
  { id: "o3", beats: 5, plate: ["hiccuping", "before *breathing*?"], say: "This baby has never taken a breath, and it's *hiccuping*.", sayAt: 1.0,
    scene: "WOMB: a curled silhouette jolting in amber light" },
  { id: "o4", beats: 5, plate: ["a breath that", "*doesn't* breathe"], say: "Your body does this thousands of times and gets no air at *all*.", sayAt: 1.0,
    scene: "PARADOX: x-ray lungs that barely move as the cords slam" },
  { id: "o5", beats: 5, plate: ["your hiccup", "is a *gill*?"], say: "Half of you is still a little bit *pond*.", sayAt: 1.0,
    scene: "CLAIM: a tadpole's gill fan of bubbles over a human throat x-ray" },
  { id: "o6", beats: 5, plate: ["hold your breath.", "*why* does it work?"], say: "Everyone's gran says it. The reason is a *gas*.", sayAt: 1.0,
    scene: "CURE REVERSAL: a kid with puffed cheeks, eyes crossed, waiting for the next hic" },
];

export const CHOICES = {
  default: "a cartoon person hiccuping at dinner, an anatomy diagram of the diaphragm 'spasm', the phrenic and vagus nerves named, then a list of cures (sugar, fright, water upside down) and the man who hiccuped for 68 years",
  collision: "a kid's hiccup / a tadpole's ordinary breath; a breath in / a door slammed on it; a reflex in babies who have never breathed",
  ours: "one windowsill where a boy and a tadpole hic in sync, every inside view an x-ray through his neck or the jar's glass; the number is the gap between the gulp and the slam, felt as two frames of the film itself. Picked over the number-first slow-motion opening (o2, a lab look) and the womb opening (o3, too soft for frame one)",
  constraint: "one kitchen windowsill: the jar, the kid, the window pane; every inside view is an x-ray through something already in frame; no lab, no diagram board, no hands; no cures list",
  risk: "the answer is a hypothesis, said as 'best guess' with a rival beside it, so the payoff is an honest shrug instead of a clean fact; and the exact number (35 ms) lands early (about 31%) because it belongs to the mechanism, not the why",
  cut: "facts: Charles Osborne's 68 years, the cures list, baclofen, premature babies' 2.5%, the gestational weeks, the phrenic and vagus nerves, the tracheostomy patient (kept in the ledger behind 'terrible way to breathe'); pictures: a dinner table, a scare-jump gag, a nerve map; lines: 'your inner tadpole', 'hiccups are a mystery', any cure promise",
  signature: "the match cut where the tadpole's glottis and the boy's vocal cords shut on the same frame; 'That's two frames of this video.'",
};

export const CHARACTER = {
  take: "a hiccup is a breath with the door slammed on it, useless as breathing, and the best guess is that it's a tadpole's gill breath we never threw away",
  delight: "the slam takes 35 ms, two frames of the very video you're watching; and the uncited 'quarter of a second' she guesses is the one most people would guess too",
  joke: "b7 two frames of this video; b8 terrible way to breathe, honestly; b10 the tadpole does on purpose what we do by accident; b15 say hi to the jar",
  after: "b7: arithmetic, 'Oh. That's two frames of this video.', which also corrects her own quarter-second bet",
  bit: "the honest shrug (b12-b13): nobody has proven it, a rival idea sits beside it, and she enjoys saying so",
};

export default {
  title: "why do we hiccup?",
  bpm: 88,
  voice: VOICE,
  question: "why do we hiccup?",
  // the follow test (D-062): one true reason to follow, right after the honest shrug; fresh wording
  follow: { arm: "line", line: "I'll always tell you when nobody knows." },
  // one dominant hue: pond green (the jar water, the window glass, the x-ray glow); warm umber shadows, paper highlights;
  // kept: skin and the boy's oatmeal pyjamas; vermilion belongs to the square only
  grade: { hue: 140, pull: 0.08, keep: [24, 36], keepWidth: 26, ban: [270, 320], banTo: 140, satCap: 0.95, vibrance: 0.3, gamma: 0.95, shadow: 0.32, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // one meter, a slow-motion stopwatch: '???' from frame one through her guess, rolls 0 to 35 ms at the hop (C3), holds as the
    // reference through the why, then back to '???' before the seam so the last frame matches frame one
    label: "ms, gulp to slam", unit: "", start: 0, decimals: 0, text: "???",
    segments: [
      { at: "b6+0.2", over: 1.2, from: 0, to: 35, ease: "out", text: null },
      { at: "b15+2.0", over: 0.01, from: 35, to: 35, text: "???" },
    ],
    payoffAt: "b6+0.2",
  },
  cover: { at: 1.6 },
  publish: {
    source: "Newsom Davis J, \"An experimental study of hiccup\", Brain 93(4): 851-872 (1970); Straus C et al., \"A phylogenetic hypothesis for the origin of hiccough\", BioEssays 25(2): 182-188 (2003). See research/ledger.md.",
  },
  sound: {
    // code-composed score (no generated music). A bright, bouncy glass-and-pluck groove in E major that hiccups itself: a syncopated
    // stop on the off-beat of every bar early on (the sync gag in the music). Drop out under b5 so the number lands in silence (brand
    // thunk and "Whaaaat?"), lift through the tadpole and the answer, hush for the held breath (b14), the groove back for the seam.
    music: {
      style: "glass", key: "E", mode: "major", progression: ["I", "vi", "IV", "V"], seed: 2680, level: -2, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 2 }, { from: "b4", energy: 3 }, { from: "b5", energy: 0 }, { from: "b6", energy: 1 },
        { from: "b7", energy: 2 }, { from: "b8", energy: 2 }, { from: "b10", energy: 3 }, { from: "b11", energy: 4 }, { from: "b12", energy: 2 },
        { from: "b14", energy: 0 }, { from: "b15", energy: 2 },
      ],
      hits: [
        { at: "b3", word: "hic", kind: "stab" },
        { at: "b4", word: "second", kind: "bass" },
        { at: "b7", word: "video", kind: "stab", level: -4 },
        { at: "b10", word: "gills", kind: "bass" },
        { at: "b11", word: "deleted", kind: "impact" },
        { at: "b15", word: "jar", kind: "stab" },
      ],
    },
    // sfx: every hic gets one short glottal 'hic' transient plus a jar ripple (b1, b3, b8, b11, b15); the cords' snap in b3 and b6;
    // film-strip sprocket ticks under b5-b7; bubbles in b10; a held-breath hum in b14. Cue sheet to be written at the sound stage.
  },
};
