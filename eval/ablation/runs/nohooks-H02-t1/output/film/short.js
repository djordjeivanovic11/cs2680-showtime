// "why do we hiccup?": the beat sheet, the live meter and the sound plan (Why Arcade, eval-h02).
// 96 BPM (one music beat = 0.625 s, a bar = 2.5 s). About 67 s, twelve spoken lines, about 150 words (D-049: Annika tells the
// whole film; plates are the question, the number and the answer; a few labels live in the vector layer). `*word*` marks the
// word the music hits. Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic.
// No voice takes exist yet: lines are timed by the planner's estimate (voice.wps) until short-voice.mjs measures them.
// Constraint: the pond's waterline is in every frame. Above it, a person kneeling on a jetty with the hiccups, shown in a lit
// side cutaway (diaphragm, windpipe, glottis); below it, a frog tadpole right under their chin. No textbook body diagram, no
// floating organs: the two heroes explain it. No hands in frame (arms folded behind the jetty post).
// Spine: the hic is the glottis slamming shut on a breath the diaphragm just yanked in, 35 ms after it starts (Davis 1970, in
// Kahrilas and Shi 1997): in this 60 fps film, 2.1 frames. Why have it? Probably a leftover of tadpole gill pumping, which pairs
// the same pull with a shut glottis so the water misses the lungs (Straus et al. 2003, a hypothesis). Proof she loves: CO2 shuts
// off both. Turn 2: you hiccupped in the womb, in fluid, before your first breath of air.

export const BPM = 96, BEAT = 60 / BPM;
const N = { b1: 8, b2: 8, b3: 9, b4: 8, b5: 11, b6: 7, b7: 10, b8: 9, b9: 9, b10: 10, b11: 10, b12: 6, b13: 3 };
export const L = Object.fromEntries(Object.entries(N).map(([k, v]) => [k, v * BEAT]));   // each beat's length in seconds

// When each hiccup fires, in seconds into its beat: one list for the picture (scenes) and the effects (below).
// Each "hic" is two events 35 ms apart (L4): the pull (diaphragm, tadpole's throat pump) and the slam (glottis, both bodies).
export const HIC = { b1: 0.9, b2: 1.6, b3: 2.4, b5: 0.6, b6: 1.2, b7: 1.0, b9: 0.8, b12: 1.4 };
export const SLAM = 0.035;

export const BEATS = [
  { id: "b1", beats: N.b1, plate: ["why do we *hiccup?*"], say: "That hic is your throat slamming a door on your own *breath*.", sayAt: 0.3, reveal: true,
    scene: "frame one (L1, L2, L13): a still green pond at morning, split by the waterline across the middle of the frame; above it a person kneels at the end of a wooden jetty, side-on, chin over the water, mid-jolt (shoulders up, eyes wide); ripple rings spread from under the chin; below the waterline, a fat frog tadpole hangs right under those rings, looking up, its throat pulsing. At 0.9 s both jolt on the same frame: the person's chest snaps, the tadpole's throat snaps. Question plate from frame one; meter '??' ms" },
  { id: "b2", beats: N.b2, plate: [], say: "First your diaphragm yanks down, hard, like the start of a *gasp*.", sayAt: 0.2, reveal: true,
    scene: "the camera pushes in on the person's chest; the skin and shirt fade to a lit cutaway (warm, not clinical): the dome of the diaphragm under the lungs; on the hiccup (1.6 s) the dome snaps down in one hard step and air rushes in the windpipe as bright dither streaks; label 'diaphragm' (L1)" },
  { id: "b3", beats: N.b3, plate: [], say: "Then the gap between your vocal cords, the glottis, lovely word, snaps *shut*.", sayAt: 0.2, reveal: true,
    scene: "the camera tilts up the windpipe to the throat; the two vocal folds seen from above like a small pair of doors; on the hiccup (2.4 s) the rushing air hits them as they slam together, a ring of light bursts off the shut glottis (the 'hic'); label 'glottis' (L2, L3)" },
  { id: "b4", beats: N.b4, plate: [], say: "How long before the slam? I'd have guessed half a *second*.", sayAt: 0.1, reveal: true,
    scene: "her bet (L6): the cutaway holds on the open glottis; the meter label reads 'ms, breath to slam' and shows her guess '500?' in pencil-grey; a slow pendulum-like breath in and out of the open doors; no hiccup this beat (the wait is the gag)" },
  { id: "b5", beats: N.b5, plate: ["*35* milliseconds"], src: "davis, 1970, via kahrilas and shi, 1997",
    say: "In this video, that's two frames. Two point one, *actually*.", sayAt: 2.3,
    scene: "THE NUMBER (L4, L5): the hiccup fires at 0.6 s and the whole film steps one frame at a time: frame A, the diaphragm mid-yank, the doors open; frame B, the doors shut; a small frame counter in the corner ticks 'frame 1', 'frame 2'; the meter counts 0 to 35; the square hops; the voice rests through the hop; then normal speed; label '= 2.1 frames at 60 fps (ours)'" },
  { id: "b6", beats: N.b6, plate: [], say: "But a tadpole does the same move on *purpose*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L7, L13): the camera tilts straight down through the waterline (the house move for this film), surface shimmer sliding up the frame, into green water; the tadpole fills the frame side-on, internal gills glowing faintly under the skin, the spiracle on its left side; it gulps on the beat (1.2 s), the same snap as the person's hiccup" },
  { id: "b7", beats: N.b7, plate: [], say: "It pumps water past its gills and shuts its glottis to keep its lungs *dry*.", sayAt: 0.1, reveal: true,
    scene: "inside the tadpole, a lit cutaway in the same style as b2-b3 (the rhyme): water pulled in at the mouth, streaming over red gill filaments and out of the spiracle; above, two tiny lungs stay dry because a small glottis door shuts on each pull (1.0 s); label 'glottis' again, same type, same place on screen as b3 (L7)" },
  { id: "b8", beats: N.b8, plate: ["a leftover *gill* pump"], say: "So a hiccup is probably that old gill pump, firing with no *gills*.", sayAt: 0.2, answer: true,
    scene: "THE ANSWER (L8), plain: split screen at the waterline again, both cutaways side by side in one frame: the person's diaphragm and glottis above, the tadpole's pump and glottis below; they fire together, and the person's chest has no gills where the tadpole's glow (a faint dashed outline where gills would be, 'probably' carried by the line)" },
  { id: "b9", beats: N.b9, plate: [], say: "Hiccups hate carbon dioxide; so does that gill pump. Breath-holding is tadpole first *aid*.", sayAt: 0.1, reveal: true,
    scene: "the nerd proof (L9, L10): above the water the person holds their breath, cheeks puffed, eyes squeezed (no hands); a slow haze of CO2 dither builds in their cutaway lungs; below, the same haze thickens the water round the tadpole; both pumps slow, then stop on the same beat; label 'more CO2: both stop'" },
  { id: "b10", beats: N.b10, plate: [], say: "Christian Straus's team called it a hypothesis in two thousand three. I'd bet on the *tadpole*.", sayAt: 0.1, reveal: true,
    scene: "the concession and her bet (L11): the person breathes out, relieved; the tadpole turns and wriggles off; on the jetty boards a paper journal page lies in the sun, its corner flapping, 'bioessays, 2003' legible at phone size; label 'straus et al., 2003: a hypothesis'" },
  { id: "b11", beats: N.b11, plate: [], say: "And the kicker: you hiccupped in the womb, underwater, before your first breath of *air*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L12): the pond's green dithers to a warm amber fluid: a curled fetus in silhouette (reference photos, simple shape, no facial detail), floating; its chest jolts on the beat, the same snap as the tadpole and the person; label 'in the womb'" },
  { id: "b12", beats: N.b12, plate: [], say: "Every hic, you're a tadpole for two *frames*.", sayAt: 0.2, follow: true,
    scene: "the sendable line (L5): the amber dithers back to the pond; the camera rises through the waterline; the person, recovered, hiccups once more (1.4 s) and the tadpole, back under the chin, jolts with them; meter 35" },
  { id: "b13", beats: N.b13, plate: [], scene: "close (overlay): frame one exactly (the person mid-jolt, rings spreading, the tadpole under them), collapsed into the square; meter back to '??'; loops" },
];

// Six openings, each from a different angle; BEATS[0] is the chosen one (o1).
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["why do we *hiccup?*"], say: "That hic is your throat slamming a door on your own *breath*.", sayAt: 0.3,
    scene: "COLLISION SHOWN (chosen): the person on the jetty and the tadpole under their chin jolt on the same frame, split by the waterline" },
  { id: "o2", beats: 8, plate: ["*35* ms.", "that's a hiccup."], say: "Your throat shuts so fast this video barely catches it.", sayAt: 0.5,
    scene: "THE NUMBER FIRST: a lit throat cutaway stepping frame by frame, a millisecond clock beside it stopping at 35" },
  { id: "o3", beats: 8, plate: ["hiccups", "before *birth?*"], say: "You were doing this before you'd ever breathed a single *breath*.", sayAt: 0.5,
    scene: "THE WOMB: a curled silhouette in warm amber fluid, its chest jolting in a steady rhythm" },
  { id: "o4", beats: 8, plate: ["why do we *hiccup?*"], say: "From in here, every hic sounds like two doors slamming.", sayAt: 0.5,
    scene: "THE OBJECT'S VIEW: inside the throat looking up at the vocal folds, a gust of air rushing at them as they snap shut" },
  { id: "o5", beats: 8, plate: ["this tadpole", "has *hiccups?*"], say: "Sort of. Actually, it's more that you have *its*.", sayAt: 0.5,
    scene: "THE ANIMAL ALONE: a tadpole in green water, its throat snapping in rhythm, no human in frame" },
  { id: "o6", beats: 8, plate: ["why does a paper bag", "stop *hiccups?*"], say: "Carbon dioxide, and a trick your body learned in a *pond*.", sayAt: 0.5,
    scene: "THE CURE ANGLE: a brown paper bag over a pond inflating and deflating on its own, a ripple on each breath (no person, no hands)" },
];

export const CHOICES = {
  default: "a cartoon person goes 'hic', a textbook diaphragm diagram, 'an involuntary spasm', a list of cures (sugar, a scare, water upside down), the 68-year record, and 'scientists still don't know'",
  collision: "a breath going in / a door slamming on it; a mammal's reflex / a tadpole's gill pump",
  ours: "the waterline frame: the person above, the tadpole below, both firing the same snap on the same frame, and the 35 ms number shown as the film itself stepping two frames. Picked over the womb-first and the paper-bag angles (both less pictureable in the first second) and over the throat-interior opening (one more anatomy close-up in a row of body films)",
  constraint: "the pond's waterline is in every frame except the womb beat; the two heroes are the diagram; no floating organs, no hands",
  risk: "the number is shown by the film breaking its own frame rate for a second, and the payoff is a hypothesis Annika openly bets on rather than a settled fact",
  cut: "beats: the cures list, the 68-year record, the newborn-brain study (Whitehead 2019), the premature-baby 2.5% (two sources disagree), baclofen; lines: 'nobody knows why' (lazy and untrue: there is a leading idea), 'your body's oldest glitch', a second paper-bag joke; label: 'singultus' (one insider word, glottis, is enough)",
  signature: "the person on the jetty and the tadpole under their chin hiccup together; 'Every hic, you're a tadpole for two frames.'",
};

export const CHARACTER = {
  take: "your body kept a tadpole's breathing trick and runs it at the worst moments, and the best part is the door slams in 35 milliseconds",
  delight: "the 35 ms counted out in this film's own frames: two point one; and the word glottis, said once with relish",
  joke: "b1 slamming a door on your own breath; b4 the bet she'd lose (half a second); b5 the decimal of a frame; b6 'on purpose'; b9 tadpole first aid; b12 a tadpole for two frames",
  after: "b5: her own reaction after the hop, the units as a toy (two frames, then the decimal)",
  bit: "none",
};

const VOICE = { lead: 0.15, gap: 0.2, wps: 2.7 };

export default {
  title: "why do we hiccup?",
  bpm: BPM,
  voice: VOICE,
  question: "why do we hiccup?",
  follow: { arm: "line", line: "Every hic, you're a tadpole for two frames." },
  // one dominant hue: duckweed green (the pond); kept: warm skin and the tadpole's red gills; shadows warm ink, never purple
  grade: { hue: 95, pull: 0.08, keep: [12, 352], keepWidth: 24, satCap: 0.95, vibrance: 0.25, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // a millisecond clock, breath-in to glottis shut. '??' on frame one; her guess 500 in b4 (labelled as a guess); 0 to 35 on the
    // number (b5); held at 35 through the tadpole (same move); 35 again on the last line; '??' after the close collapses.
    label: "ms, breath to slam", unit: "", start: 0, decimals: 0, text: "??",
    segments: [
      { at: "b4+1.8", over: 0.01, from: 500, to: 500, text: "500?", label: "annika's guess" },
      { at: `b5+${HIC.b5.toFixed(2)}`, over: 0.6, from: 0, to: 35, label: "ms, breath to slam" },
      { at: "b8", over: 0.01, from: 35, to: 35, text: "35", label: "ms, both of them" },
      { at: "b11", over: 0.01, from: 0, to: 0, text: "??", label: "ms, in the womb" },
      { at: "b12", over: 0.01, from: 35, to: 35, text: "35", label: "ms, breath to slam" },
      { at: "b13+1.2", over: 0.01, from: 0, to: 0, text: "??", label: "ms" },
    ],
    payoffAt: `b5+${(HIC.b5 + 0.6).toFixed(2)}`,
  },
  cover: { at: 0.9 },
  publish: {
    source: "Davis JN. An experimental study of hiccup. Brain 93:851-872, 1970. Kahrilas PJ, Shi G. Why do we hiccup? Gut 41:712-713, 1997. Straus C, et al. A phylogenetic hypothesis for the origin of hiccough. BioEssays 25:182-188, 2003. See research/ledger.md.",
  },
  sound: {
    music: {
      // code-composed (nothing generated): a plucky marimba in D, dropping out under the number so the two-frame step is heard
      style: "marimba", key: "D", mode: "major", seed: 202, level: -1,
      sections: [{ from: "b1", energy: 2 }, { from: "b2", energy: 2 }, { from: "b4", energy: 1 }, { from: "b5", energy: 0 }, { from: "b6", energy: 3 }, { from: "b8", energy: 2 }, { from: "b9", energy: 1 }, { from: "b10", energy: 2 }, { from: "b11", energy: 1 }, { from: "b12", energy: 3 }, { from: "b13", energy: 1 }],
    },
    // library effects only (assets/sfx), each on a picture event; level in dB against the music. Each "hic" is the pull (a soft
    // puff) then the slam 35 ms later (a dry click plus a pop). Underwater beats get the whoosh on the way through the waterline.
    // The scene pass finalizes this list against the library.
    sfx: [
      ...Object.entries(HIC).flatMap(([beat, s]) => [
        { at: `${beat}+${s.toFixed(3)}`, file: "foley/cloud-shrug-puff-t1", level: -12 },
        { at: `${beat}+${(s + SLAM).toFixed(3)}`, file: "foley/desk-lamp-dry-click-t1", level: -7 },
        { at: `${beat}+${(s + SLAM).toFixed(3)}`, file: "ui/bubble-pop", level: -10 },
      ]),
      ...["b1", "b2", "b9", "b10", "b12"].map((at) => ({ at, file: "nature/dawn-birds-mountain", level: -26 })),
      { at: "b4+1.8", file: "ui/soft-blip", level: -12 },
      { at: "b5+0.6", file: "machines/chip-flap-tick-t1", level: -9 }, { at: "b5+0.95", file: "machines/chip-flap-tick-t2", level: -9 },
      { at: "b6+0.0", file: "transitions/dive-whoosh", level: -11 },
      { at: "b11+0.0", file: "transitions/soft-push-swell", level: -13 },
      { at: "b12+0.0", file: "transitions/whip-swish-air-t1", level: -13 },
    ],
  },
};
