// "why do fingers wrinkle in water?" (eval-h01): the beat sheet. 108 BPM. Annika tells the whole minute (about 200 words,
// voice.speed 1.12, tempo to be tuned on the free dry run to 3.5-3.7 words a second); `*word*` marks the word the music hits.
// Words on screen are keys only: the question, the number, a few labels. Every claim is in research/ledger.md (L-numbers
// in the scene notes); "ours" marks our arithmetic.
// Constraint (brief): only fingertips, never a whole hand; the lab's pinch (thumb and index pads) fills the frame.
// Hero: the experiment's one 50 mm glass marble (L11), with a face, on the tub floor from frame one; it reacts to the number.
// Route: frame one, five pads at a teal waterline, the clock races to 30 min and four crinkle while one stays smooth (b1-b2);
// the twist, its nerve is cut, so it was never water soaking in (b3); the mechanism in a cutaway, vessels clench, the pad
// shrinks, the skin folds (b4-b5); the doctors' wrinkle test (b6); turn 1, why bother? (b7); the Newcastle test (b8-b9);
// the guess (b11), the held look (b12), THE NUMBER (b13), her reaction with the dry result (b14); the answer (b16); turn 2,
// Berlin found no real edge (b17); the shrug (b18); the follow line with her hello (b19); the share plate while the pads
// relax and dip back into frame one (b20); the close in the seam (b21). Ids b10 and b15 were rest beats, cut to land the
// answer by 70%; the other ids are kept so the ledger's beat references stay true.
// Spine: pruney fingers look like water soaking in, but a finger with a cut nerve stays smooth in the same bath, because your
// nerves clench the pad's blood vessels so the pad shrinks and the skin folds; wrinkled fingers moved wet objects in 12% less
// time (Newcastle, 2013), and a Berlin lab with twice the people found no real edge (2014).
export const BEATS = [
  { id: "b1", beats: 4, plate: ["wet fingers *wrinkle*.", "except this one."], say: "Same bath, same half hour, same *water*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L1, L11): camera at the waterline of a deep teal bath, steam catching warm rim light; five fingertip pads break the surface in a row like small islands (only pads and the last knuckle, never a hand), fingerprint ridges lit as contour lines; on the tub floor below, the hero, one big 50 mm glass marble with a face, looks up at them, worried; the meter already reads 0 'minutes in warm water'. From 0.4 s the clock races to 30 while four pads buckle into ridges (time-lapse, the water's caustics flickering faster); the fourth pad stays glassy smooth, a thin pale scar ring at its base. The camera begins a slow track right along the waterline" },
  { id: "b2", beats: 4, plate: ["so why is it *smooth*?"],
    scene: "the anomaly (L2): the track settles on the smooth pad, centred; it shines where the others crinkle; the marble swims its eyes from the wrinkled pads to the smooth one; a single water drip lands on the smooth pad and slides straight off (the transient)" },
  { id: "b3", beats: 5, plate: ["its nerve is *cut*."], say: "So it was never the water *soaking* in.", sayAt: 0.2, turn: true,
    scene: "the twist (L2, L3; reconstruction, no real patient): an x-ray glow runs up inside each finger, a lit nerve thread in every one; in the smooth finger the thread stops dead at the scar ring, a dark gap; the four wrinkled pads' threads pulse warm. Same water, same 30 minutes on the meter: only the wiring differs" },
  { id: "b4", beats: 7, plate: ["*vasoconstriction*"], say: "Soak long enough and your nerves make the tiny vessels in the pad *clench*.", sayAt: 0.2, reveal: true,
    scene: "the mechanism, part 1 (L4): the camera holds as a wrinkled pad turns to a cutaway slice, like a cake cut in half: skin on top, the soft pulp under it threaded with tiny red vessels; the nerve thread flashes and the vessels squeeze thin in a ripple from the tip back; the plate word stretches across the slice (show it, then name it). No diagram arrows: the pulp itself moves" },
  { id: "b5", beats: 6, plate: ["*smaller* pad"], say: "Same skin, less cushion under it, so it folds like a rug against a *wall*.", sayAt: 0.2, reveal: true,
    scene: "the mechanism, part 2 (L5): in the slice the pulp visibly loses volume, the lit vessels thin; the skin on top, the same length, buckles down into the ridges we saw from outside; a pale outline of the pad's old fuller shape stays drawn for comparison; then pull back out of the slice to the row of pads" },
  { id: "b6", beats: 7, plate: ["the *wrinkle test*", "bmj, 1973"], say: "A doctor named O'Riain turned that into a nerve check. *Lovely*.", sayAt: 0.2, reveal: true, leak: true,
    scene: "the nerd aside and her leak (L6): the row of pads rises and dips back into the bath like a check-up; a small white examiner's card slides along the waterline under the pads and stops under the smooth one with a soft tick (no hands, no faces, no clipboard figure); the plate's second line is the citation, small" },
  { id: "b7", beats: 7, plate: ["so why *bother*?"], say: "A body doesn't run plumbing like that for fun. My money's on *grip*.", sayAt: 0.2, turn: true,
    scene: "turn 1 (L7): the camera sinks below the surface to the hero: the 50 mm marble slides on the wet tub floor, wobbling, then looks up as two wrinkled pads, thumb and index, close in above it like a crane; the music thins to a question" },
  { id: "b8", beats: 6, plate: ["newcastle, *2013*"], say: "Twenty people, half an hour at forty degrees, then a *chore*.", sayAt: 0.2, reveal: true,
    scene: "the test (L8, L9): a lit lab basin replaces the bath with a Bayer-dither transition (the only place change in the first half); a thermometer bead on the rim reads 40; the meter label flips to 'minutes at 40°c', still 30 (the lab's soak, matching the bath clock); twenty small pairs of fingertips rise from the water in a grid, a tiny crowd, no faces" },
  { id: "b9", beats: 8, plate: ["45 wet things,", "one *5 cm* hole"], say: "Marbles and lead fishing weights, hand to hand, through that hole. Good luck, big *guy*.", sayAt: 0.2, reveal: true,
    scene: "the task (L10, L11): a tray under 20 cm of water holds 39 marbles of five sizes and six dull lead fishing weights; a wall with one square 5 cm hole; a wrinkled thumb-and-index pinch lifts a marble, passes it through the hole to a second pinch on the other side, drops it in a box; the run speeds up; the hero, the one 50 mm marble, is next and gulps at 'big guy' (a word to the hero; it reacts on screen), then squeezes through the hole in the pinch, just fitting, and pops out the other side" },
  { id: "b11", beats: 6, plate: ["wrinkled vs smooth:", "how much *faster*?"], say: "I'd say wrinkles win by a mile. Half the *time*?", sayAt: 0.2, reveal: true,
    scene: "the guess (L12 setup): split frame along the waterline: two pinch lanes race the same tray, wrinkled pads left, smooth pads right; two lane timers run; the meter switches to '% less time, wet' at 0 and pulses; her bet ('half the time') is drawn as a faint ghost tick at 50 on the meter's track" },
  { id: "b12", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; the two lanes reach their last object; slow push-in on the finish boxes; the music drops out under the end of her question so the number lands into silence" },
  { id: "b13", beats: 6, plate: ["*12%* less time"], src: "kareklas et al., 2013", plateAt: 0.1,
    scene: "THE NUMBER (L12): the wrinkled lane's box fills first; the meter snaps to 12 and freezes, her ghost tick at 50 fades out; the square hops with the 'Whaaaat?'; the voice rests; the hero, safe in the finish box, beams, its glass flaring with light" },
  { id: "b14", beats: 5, plate: ["dry ones:", "*no* difference"], say: "Okay, not a mile. He still looks *relieved*.", sayAt: 0.2, reveal: true,
    scene: "her reaction, the correction of her own bet (L13): the same race replays with dry marbles on a dry tray; the two lanes finish together, a flat tie line drawn across them; the hero in close-up, still glowing, exhales a tiny bubble" },
  { id: "b16", beats: 7, plate: ["*treads*, maybe"], say: "So your nerves shrink your fingertips on purpose, and the best guess is it's so you can hang on to wet *things*.", sayAt: 0.2, answer: true,
    scene: "THE ANSWER (L14): a Bayer dither from the lab basin back to the bath's waterline, then the cutaway slice once more, quick, vessels clenching and the skin folding; then the wrinkled pad pinches the hero cleanly out of the water, water draining along the ridges (picture only: no drainage claim in words); the 'maybe' on the plate keeps the hedge muted" },
  { id: "b17", beats: 7, plate: ["berlin, 2014:", "*40* people"], say: "Then a Berlin lab doubled the people and found no real *edge*.", sayAt: 0.2, turn: true,
    scene: "turn 2 (L15, L16 ours): the basin again, now forty small fingertip pairs in a bigger grid; the lane race reruns and the two timers stop on the same frame; the meter label changes to '2013 result, contested' and holds 12; the hero's glow dims a little, it looks from one lane to the other" },
  { id: "b18", beats: 4, plate: [], say: "Nerves: settled. Grip: depends whose lab you *ask*.", sayAt: 0.1, reveal: true,
    scene: "the shrug (L17): two lab basins side by side, one tagged 'newcastle', one 'berlin', the hero balanced on the rim between them, rocking one way, then the other, on 'settled' and 'ask'" },
  { id: "b19", beats: 5, plate: [], say: "I'm Annika, and I'll tell you when a study *wobbles*.", sayAt: 0.1, follow: true,
    scene: "the follow line, her hello fused with it (late shape): the hero wobbles on the rim on 'wobbles' and rolls down into the bath water; the camera follows it down and back to the waterline" },
  { id: "b20", beats: 7, plate: ["wrinkles need", "working *nerves*"], say: "Which makes the smooth one, in this bath, the one I'd *worry* about.", sayAt: 0.2, reveal: true,
    scene: "the share plate and the seam (L18, L19 picture only): the waterline again; the five pads lift out, drip, and the four wrinkled ones relax smooth (the meter rewinds 30 to 0, label back to 'minutes in warm water'); 'the smooth one' points the eye at the scarred pad; the pads dip back in and the hero settles on the tub floor in frame one's pose, worried again; last frame = frame 0 within 6/255" },
  { id: "b21", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Ten alternative first beats (hook_check.py), each from a different angle; BEATS[0] is the chosen one (o1, the anomaly shown).
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["wet fingers *wrinkle*.", "except this one."], say: "Same bath, same half hour, same *water*.", sayAt: 1.0,
    scene: "ANOMALY SHOWN (chosen): five pads at a teal waterline, the clock racing to 30, four crinkle and one stays smooth; the 50 mm marble watching from the tub floor" },
  { id: "o2", beats: 6, plate: ["*45* wet things.", "one hole."], say: "Twenty people did this with pruney fingers, on purpose, for science.", sayAt: 1.0,
    scene: "THE CHORE: a pinch passing a wet marble through a 5 cm hole, the tray of 39 marbles and six lead weights behind it" },
  { id: "o3", beats: 6, plate: ["wrinkled or smooth:", "who's *faster*?"], say: "Pick a lane. The marbles are already wet.", sayAt: 1.0,
    scene: "RACE CHOICE: two pinch lanes side by side on the same wet tray, timers running from frame one" },
  { id: "o4", beats: 6, plate: ["this finger", "won't *prune*"], say: "Same bath, same half hour, and it's smooth as glass.", sayAt: 1.0,
    scene: "SINGLE FINGER CLOSE: one scarred, glassy pad alone in steam, ripples around it" },
  { id: "o5", beats: 6, plate: ["your skin", "*shrinks* in the bath"], say: "Everyone says it swells. It does the opposite, underneath.", sayAt: 1.0,
    scene: "CUTAWAY FIRST: a fingertip sliced like a cake, the pulp losing volume and the skin folding on top" },
  { id: "o6", beats: 6, plate: ["a doctor's *bath*", "test"], say: "Doctors have dunked hands in warm water to check the wiring since 1973.", sayAt: 1.0,
    scene: "THE TEST: a row of pads dipping in a clinic basin, a white card stopping under the one that stays smooth" },
  { id: "o7", beats: 6, plate: ["*vasoconstriction*", "in your bath"], say: "Biggest word in the bathroom, and it's happening to your thumbs.", sayAt: 1.0,
    scene: "WORD-FIRST: the long word lit across a steaming tub, tiny vessels clenching inside a pad below it" },
  { id: "o8", beats: 6, plate: ["the *50 mm*", "marble's big day"], say: "One marble in this experiment was fifty millimetres across. This is him.", sayAt: 1.0,
    scene: "HERO FIRST: the big glass marble with a face, under 20 cm of water, a wrinkled pinch descending" },
  { id: "o9", beats: 6, plate: ["2013: *yes*.", "2014: no."], say: "Two labs, the same question about your fingers, opposite answers.", sayAt: 1.0,
    scene: "DISAGREEMENT FIRST: two lab basins, two lane timers, one stopping early and one tied" },
  { id: "o10", beats: 6, plate: ["prune fingers", "on *purpose*?"], say: "Your body spends nerve signals on making your fingers ugly in the bath.", sayAt: 1.0,
    scene: "SECOND PERSON: the viewer's own POV looking down at pads in bathwater, the ridges forming live" },
];

export const CHOICES = {
  default: "a hand in a bubble bath, 'it's not water soaking in, it's your nervous system!', tyre treads on a wet road, 'evolution gave you rain treads', the grip benefit told as settled",
  collision: "water makes skin swell / the wrinkles come from the pad shrinking, and a finger with a cut nerve stays smooth in the same bath; and a 12% grip advantage / a bigger lab that found none",
  ours: "the smooth finger as the hook (the wiring, not the water, is the cause) and the lab's own odd chore (39 marbles, six lead fishing weights, one 5 cm hole) as the world, with its one 50 mm marble as the hero; the number is told and then honestly contested. Picked over the race-choice lens (o3, a participation hook, but the field's 'grip' framing up front) and the second-person POV (o10, two films after ant-sized-you's shape)",
  constraint: "only fingertips, never a whole hand: pads at the waterline and the lab's thumb-and-index pinch fill the frame",
  risk: "the film's own number is contested on screen right after the square hops (Berlin, 40 people, no real edge); Annika's bet loses twice",
  cut: "beats: the rain-tread origin paper (not read), toes, primates, a 'how does skin sense water' beat (debated), the 50 mm marble's own line ('exactly one fifty-millimetre marble'), the dry-result line ('what you'd want from wet-weather gear'); figures: the 17% wet-vs-dry slowdown, the 72-198 s range, the fishing weights' grams, the ±2.3% (to the caption); lines: a tyre-tread comparison, 'evolution', any health advice to the viewer",
  signature: "the one finger that stays smooth in the bath is the one with the problem; a 50 mm marble squeezing through a 5 cm hole",
};

export const CHARACTER = {
  take: "your body runs real plumbing, nerves and all, just to crinkle your fingers, and the reason it bothers is still being argued between two labs",
  delight: "the wrinkle test: a doctor named O'Riain turned bath fingers into a nerve check (BMJ, 1973); and the lab's chore down to its one 50 mm marble",
  joke: "b5 the rug against a wall; b7 no plumbing for fun; b9 good luck, big guy (a word to the hero); b14 he still looks relieved; b18 nerves settled, grip depends whose lab you ask",
  after: "b14: a correction of her own bet ('Okay, not a mile.') turned to the hero's relief",
  bit: "the honest shrug (b18): two labs, opposite answers, enjoyed",
};

// Lines are estimated until the voice dry run measures them (audio/voice-durations.js is written by the voiceover step).
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6, speed: 1.12, tempo: 1.0 };

export default {
  title: "why do fingers wrinkle in water?",
  bpm: 108,
  voice: VOICE,
  question: "why do fingers wrinkle in water?",
  // the follow test (D-062): one true reason to follow, fresh from this film, right after the turn it describes
  follow: { arm: "line", line: "I'll tell you when a study wobbles." },
  close: { closeDur: 1.11, scale: 0.26 },
  // one dominant hue: bath teal (water, tiles, the lab basin), umber ink shadows, paper-warm steam; kept: skin, the marble's glints
  grade: { hue: 182, pull: 0.08, keep: [20, 35], keepWidth: 28, ban: [250, 300], banTo: 182, satCap: 0.95, vibrance: 0.3, gamma: 0.95, shadow: 0.32, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // one meter: the bath clock (minutes in warm water, 0 to 30 in the first 2 s), matched by the lab's 30 min at 40°C (L1, L9);
    // then the result, % less time with wet objects, frozen on 12 (L12); held as contested through turn 2 (L15); rewound to 0 for the loop.
    label: "minutes in warm water", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1+0.4", over: 1.6, from: 0, to: 30, ease: "out" },
      { at: "b8+0.3", over: 0.01, from: 30, to: 30, label: "minutes at 40°c", decimals: 0 },
      { at: "b11+0.3", over: 0.01, from: 0, to: 0, label: "% less time, wet", decimals: 0 },
      { at: "b13+0.1", over: 0.3, from: 0, to: 12, ease: "out", label: "% less time, wet", decimals: 0 },
      { at: "b17+0.6", over: 0.01, from: 12, to: 12, label: "2013 result, contested", decimals: 0 },
      { at: "b20+0.6", over: 1.5, from: 30, to: 0, ease: "inOut", label: "minutes in warm water", decimals: 0 },
    ],
    payoffAt: "b13+0.1",
  },
  cover: { at: 1.8 },
  publish: {
    source: "Kareklas K, Nettle D, Smulders TV, \"Water-induced finger wrinkles improve handling of wet objects\", Biology Letters 9: 20120999 (2013), doi 10.1098/rsbl.2012.0999; Haseleu J et al., \"Water-induced finger wrinkles do not affect touch acuity or dexterity in handling wet objects\", PLoS ONE 9(1): e84949 (2014). See research/ledger.md.",
  },
  sound: {
    // Plan only; nothing generated. Code-composed score: a bright, wet, plucky glass groove in E minor; the bath clock as a fast
    // ticking riser on frame one; a thin question at turn 1 (b7); a hard cut under the guess (b12) so the number lands in silence;
    // the groove back for the answer; a deflating low note on turn 2 (b17); frame one's bed on the seam.
    music: {
      style: "glass", key: "E", mode: "minor", progression: ["i", "VI", "III", "VII"], seed: 2680, level: -2, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 2 }, { from: "b4", energy: 3 }, { from: "b7", energy: 1 }, { from: "b8", energy: 3 },
        { from: "b11", energy: 3 }, { from: "b12", energy: 0 }, { from: "b14", energy: 2 }, { from: "b16", energy: 3 }, { from: "b17", energy: 1 },
        { from: "b18", energy: 2 }, { from: "b20", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "crinkly", kind: "stab", level: -4 },
        { at: "b3", word: "reason", kind: "bass" },
        { at: "b7", word: "grip", kind: "stab" },
        { at: "b9", word: "guy", kind: "stab" },
        { at: "b16", word: "things", kind: "impact" },
        { at: "b17", word: "edge", kind: "bass" },
      ],
      drops: [
        { at: "b12", beats: 3, tail: "cut", slam: false },
      ],
    },
  },
};
