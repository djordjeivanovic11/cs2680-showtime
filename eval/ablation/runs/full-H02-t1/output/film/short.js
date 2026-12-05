// "why do we hiccup?" (eval-h02): the beat sheet. 100 BPM. D-049: Annika tells the whole minute (about 150 words); words on screen are
// keys only (the question, the live millisecond clock, a few labels). `*word*` marks the word the music hits. Every claim is in
// research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic.
// Constraint (brief): the camera never leaves the pond-water jar on the windowsill; the body is only ever seen through its glass and
// water, magnified and bent. The tadpole (the hero) hiccups in sync with the person behind the jar. No hands, no human face in frame.
// Spine: a hiccup looks like a broken breath, but it's two exact moves, a hard gulp and the vocal cords slamming shut 35 ms later,
// because (best bet, Straus et al. 2003) it's the move a tadpole uses to pump water over its gills with its lungs shut, a move you ran
// in the womb before your first breath; not settled (Howes 2012: a burp reflex for nursing babies).
// No measured voice yet: timing is estimated from VOICE.wps until the voice stage writes audio/voice-durations.js (then import it here).
export const BEATS = [
  { id: "b1", beats: 8, plate: ["you and this tadpole:", "same *hic*"], say: "Hic. And the tadpole in the jar did it too.", sayAt: 0.6, reveal: true,
    scene: "frame one (L1, L2): a lit pond-water jar on a morning windowsill fills the frame, one tadpole hanging mid-water, gold-flecked; behind the curved glass, magnified and bent by the water, a person's throat in profile against the window (no face, no hands); the live clock '0 ms' beside the square. At 0.4 s both jolt on the same frame: the person's throat jumps and the tadpole's throat floor pumps; rings spread across the water's surface and the tadpole bobs. The camera creeps in toward the glass. 'Hic' in the line is the second jolt (about 1.6 s), the tadpole's blink after it the first sign of character" },
  { id: "b2", plate: ["diaphragm", "*yanks* down"], say: "Slow it down.", sayAt: 0.1, reveal: true,
    scene: "slow motion (the clock starts at 1/200 speed): the jar's glass acts as a lens and the view pushes through the water into a lit SDF cutaway of the chest behind it, still refracted at the edges; the diaphragm, a warm dome under the lungs, yanks down; a stream of air particles rushes down the windpipe (L1); clock '0' to '18 ms', running slowly" },
  { id: "b3", plate: ["vocal cords", "*slam* shut"], say: "Then your vocal cords slam shut. That slam is the *hic*.", sayAt: 0.1, reveal: true,
    scene: "up the windpipe to the larynx: two pale vocal folds swing together and close; the air particles pile into them and bounce (L2, L3); at the instant of closing the clock's digits shake in a ripple of the jar's water and blur, unreadable (the number is held back for the guess); the slam is the transient" },
  { id: "b4", plate: ["how long", "*between*?"], say: "Guess the gap. I'd have said a blink.", sayAt: 0.1, reveal: true,
    scene: "the guess (her bet she'll lose): the cutaway freezes, the dome down, the folds shut; two lit tags float up through the water on either side: the gulp and the slam, a thin thread between them; the clock reads '-- ms'" },
  { id: "b5", beats: 3, plate: [],
    scene: "the held look: no voice; three bubble-tags rise in the jar as options, '0.3 s?', '0.1 s?', '0.03 s?' (drawn); slow push-in on the thread; the music drops out under it so the number lands in silence" },
  { id: "b6", beats: 6, plate: ["*35* milliseconds"], src: "newsom davis, brain, 1970",
    scene: "THE NUMBER (L4): the thread snaps taut and the clock rolls '18' to '35 ms, gulp to slam'; the '0.03 s?' bubble swells and pops (closest, said nowhere); the square hops; the voice rests; the frozen cutaway holds, dome down, folds shut" },
  { id: "b7", plate: ["= *2* frames", "of this video"], say: "So much for my blink. Real speed:", sayAt: 0.1, reveal: true,
    scene: "the felt ratio (L5, ours): the cutaway pulls back out through the glass to the windowsill; the meter flips to '2.1 frames at 60 fps'; then the whole hiccup replays at real speed: on '*speed*' the throat jumps and the tadpole pumps across exactly two frames, gone; a small frame counter in the corner ticks 1, 2 (the risk: the payoff is almost too fast to see)" },
  { id: "b8", plate: [], say: "John Newsom Davis timed that in 1970. My hero.", sayAt: 0.1,
    scene: "the nerd footnote (L6): reflected faintly in the jar's glass, an oscilloscope trace from a 1970 lab draws itself: two spikes, 35 ms apart, labelled 'diaphragm' and 'vocal cords'; the tadpole swims across the reflection and looks at it" },
  { id: "b9", plate: ["why block", "your *own* breath?"], say: "Gulp, then block it. Looks like a *glitch*.", sayAt: 0.1, turn: true,
    scene: "the wrong idea named: the person hiccups again behind the glass; a jagged error-glitch (a few pixels of tear) flickers across the bent throat; the tadpole hiccups too, unbothered; the question is open again" },
  { id: "b10", plate: ["a tadpole does it", "*on purpose*"], say: "Tadpoles do the same two moves, and for them it's *breathing*.", sayAt: 0.1, turn: true,
    scene: "TURN 1 (L7): a hard snap-focus from the person to the tadpole; the camera swings into the water beside it, close and lit: its throat floor pumps down (water in through the mouth), then a tiny door at the top of its windpipe shuts; the same two moves, the same rhythm as b2-b3 (match the cut to the cutaway's pose)" },
  { id: "b11", plate: ["water to *gills*", "lungs shut"], say: "Gills and lungs at once, so that door keeps the pond out.", sayAt: 0.1, reveal: true,
    scene: "the literal mechanism, no metaphor nouns (L7): a lit SDF section through the tadpole: water streams over the feathery gills and out; the shut glottis holds two tiny air-filled lungs dry; one stray water particle bumps the shut door and turns away" },
  { id: "b12", plate: ["a leftover", "*gill* breath"], src: "straus et al., bioessays, 2003", say: "In 2003, physiologists proposed you kept that move. My money's on *them*.", sayAt: 0.1, reveal: true,
    scene: "the hypothesis (L8, L13): the camera pulls back through the glass so the tadpole's section and the person's cutaway line up, one in front of the other, the two lit doors side by side; they close on the same frame" },
  { id: "b13", plate: ["more CO2,", "*fewer* hics"], say: "Raise the carbon dioxide in the air, and both of them calm down together, the tadpole's pumping and your hiccups.", sayAt: 0.1, reveal: true,
    scene: "the evidence (L9, L10: if S3's text does not confirm the tadpole half, the line becomes 'and the hiccups calm down' and the tadpole only watches): fine CO2 bubbles fizz up through the jar; the tadpole's pumping slows; behind the glass the hiccups space out; a hic counter beside the clock ticks slower" },
  { id: "b14", plate: ["hiccuping", "*before* breathing"], say: "You did it in the womb, before your first breath of *air*.", sayAt: 0.1, turn: true,
    scene: "TURN 2 (L11, no week number): the jar's water warms to dim amber and a lit SDF fetus, curled, floats where the person's throat was, seen through the same glass; it jolts with a hic, small rings in the fluid; the tadpole turns to look at it, side by side through the glass" },
  { id: "b15", plate: ["or a *burp*", "for babies?"], src: "howes, bioessays, 2012", say: "Not settled, though. Rival idea: it helps nursing babies *burp*.", sayAt: 0.1, reveal: true,
    scene: "the honest hedge (L12): the amber cools back to teal; a single bubble of swallowed air rises from a baby's stomach drawn simply in the glass's reflection (no face) and pops at the surface; the tadpole bats at the bubble" },
  { id: "b16", plate: ["a gill move", "you *kept*"], say: "Best bet: a hiccup is a tadpole's breathing move you never threw out.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L8, L13): the tadpole and the person's throat hiccup together through the glass, both doors shutting on the same frame; the clock rolls 0 to 35 once more in slow motion; the sendable line" },
  { id: "b17", plate: [], say: "So every hic, you're a tadpole, for two *frames*.", sayAt: 0.1, leak: true,
    scene: "her line (the signature, L5): real speed again; the person hiccups, and for exactly two frames the bent throat behind the glass and the tadpole are the same lit shape; then back; the tadpole blinks" },
  { id: "b18", beats: 4, plate: [],
    scene: "the seam, no voice: the camera eases back out to the windowsill, glass, water still; the morning light returns to frame one's angle; the tadpole drifts back to mid-water, its pose and the water's rings phase-matched to frame 0; last frame = frame 0 within 6/255 (the next hic, at 0.4 s, plays as new)" },
  { id: "b19", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats (hook_check.py); BEATS[0] is o1. Each from a different lens; muted 3 s test before lock: o1 against o3 and o5.
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["you and this tadpole:", "same *hic*"], say: "Hic. And the tadpole in the jar did it too.", sayAt: 0.6,
    scene: "SYNC (chosen): the jar on the sill, a person's throat bent behind the water; both hiccup on the same frame" },
  { id: "o2", beats: 6, plate: ["*2* frames.", "that's a hiccup."], say: "Blink and you'd miss it. Honestly, you would.", sayAt: 0.6,
    scene: "NUMBER FIRST: a real-speed hiccup in a frame counter, two frames lit, then the slow-motion replay begins" },
  { id: "o3", beats: 6, plate: ["a breath that", "*blocks* itself?"], say: "Something in this kitchen keeps doing that. Not the glass.", sayAt: 0.6,
    scene: "OBJECT CLUE, NOBODY IN FRAME: a full water glass on an empty breakfast table, its surface jumping into rings every few seconds; the cause stays off screen until 3 s" },
  { id: "o4", beats: 6, plate: ["hiccuping", "*before* birth?"], say: "This one's been hiccuping since before it had air.", sayAt: 0.6,
    scene: "WOMB: an amber glow, a curled fetus jolting with a hic, rings in the fluid; a tadpole floats into frame beside it" },
  { id: "o5", beats: 6, plate: ["two spikes,", "one *hic*"], say: "Somebody wired up a hiccup in 1970, and this is it.", sayAt: 0.6,
    scene: "THE PERSON WHO MEASURED: a dim 1970 hospital lab, an oscilloscope screen drawing a green-white trace, two spikes a hair apart labelled 'diaphragm' and 'vocal cords'; no people in frame" },
];

export const CHOICES = {
  default: "a cartoon diaphragm spasming in a torso with a 'hic!' bubble, the phrenic and vagus nerves, 'caused by eating too fast or fizzy drinks', a list of cures (sugar, scare, hold your breath) with 'which actually work?', the 68-year Guinness record, maybe 'leftover from fish' as a last-second fun fact",
  collision: "a breath that blocks itself (useless in us) / the exact move a tadpole breathes with (essential to it)",
  ours: "the tadpole and the person hiccup in sync through one jar's glass; the 35 ms gap as a slow-motion clock, then replayed at real speed in two frames of the video itself; the gill hypothesis as the answer, with its rival said out loud. Picked over the womb-first lens (o4, a fetus as frame one is a harder sell muted) and the number-first lens (o2, abstract before the viewer cares)",
  constraint: "the camera never leaves the pond-water jar; the body is only ever seen through its glass and water; no hands, no human face",
  risk: "the payoff number is a span too short to see and we show it at full speed: two frames, gone, on purpose; and the answer is a bet, with the rival idea given screen time",
  cut: "beats: the nerves (phrenic, vagus), the cures list, the Guinness record, baclofen (health, and its tadpole half unconfirmed), Newsom Davis's tracheostomy patient (to the caption), a separate 'hiccups have no use' beat; lines: 'Hic. Pardon.', 'there's a pond in you somewhere', 'the body's worst-designed breath'; numbers: fetal weeks (ranges overlap), 4-60 hics a minute",
  signature: "the tadpole hiccuping in sync with you through the jar; 'So every hic, you're a tadpole, for two frames.'",
};

export const CHARACTER = {
  take: "the most pointless-looking thing your body does is a precisely timed tadpole breath, and the whole thing fits in two frames of the video you're watching",
  delight: "the 35 ms gap, timed by John Newsom Davis in 1970 ('My hero.'), and that it is two frames of this very film",
  joke: "b1 the tadpole did it too; b4/b7 her blink bet, lost ('So much for my blink'); b9 'looks like a glitch' turned by b10; b17 you're a tadpole for two frames",
  after: "b7: 'So much for my blink. Real speed:' then she shows it rather than repeats the number",
  bit: "the lost bet (b4 'a blink', paid in b7) and the two-frames callback (b7, paid in b17); b16 the answer stays plain",
};

// estimated pace until the voice is measured; lead/gap per D-049 films
const VOICE = { lead: 0.15, gap: 0.15, wps: 3.0 };

export default {
  title: "why do we hiccup?",
  bpm: 100,
  voice: VOICE,
  question: "why do we hiccup?",
  follow: { arm: "line", line: "John Newsom Davis timed that in 1970. My hero." },
  close: { closeDur: 1.2, scale: 0.26 },
  // one dominant hue: pond-glass teal (the jar's water and glass); warm umber ink shadows; kept warm: skin, the tadpole's gold flecks,
  // the window light, the b14 amber
  grade: { hue: 178, pull: 0.08, keep: [30, 45], keepWidth: 28, satCap: 0.9, vibrance: 0.3, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.08 },
  beats: BEATS,
  meter: {
    // one meter: a millisecond clock run in slow motion from the gulp (L4); held back unreadable at the slam until the number; then the
    // same gap as frames of this 60 fps video (L5, ours: 35 / 16.67 = 2.1); back to 0 ms for the answer's replay and the loop.
    label: "ms since the gulp", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b2+0.3", over: 2.4, from: 0, to: 18, ease: "linear", label: "ms since the gulp", decimals: 0 },
      { at: "b6+0.3", over: 0.6, from: 18, to: 35, ease: "out", label: "ms, gulp to slam", decimals: 0 },
      { at: "b7+0.2", over: 0.01, from: 2.1, to: 2.1, label: "frames at 60 fps", decimals: 1 },
      { at: "b16+0.2", over: 2.0, from: 0, to: 35, ease: "linear", label: "ms, gulp to slam", decimals: 0 },
      { at: "b18+0", over: 0.01, from: 0, to: 0, label: "ms since the gulp", decimals: 0 },
    ],
    payoffAt: "b6+0.9",
  },
  cover: { at: 0.5 },
  // sound plan (score-and-sfx) is the next stage: music from frame one; one drop under b5 into the number (silence, the voice rests at
  // b6); hits on the starred words; the slam (b3) and every hic get a short dry transient; the loop closes on the same bar.
};
