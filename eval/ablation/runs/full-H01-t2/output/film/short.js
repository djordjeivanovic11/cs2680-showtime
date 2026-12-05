// "why do wet fingers wrinkle?": the share-first cut. 104 BPM (beat 0.577 s, bar 2.31 s), 14 beats (93 music beats), about 54 s.
// Annika tells the whole minute (D-049): 150 spoken words, resting at the number, the hop and the close; `*word*` marks the
// word the music hits. Plates are the question, the number and a few labels. Every claim is in research/ledger.md (L-numbers
// in the scene notes); the basin, the hands and the scar are a reconstruction (L14).
// Constraint: the camera never shows a whole hand. Fingertips only, every frame cut by the waterline or the cutaway (also
// keeps us off the kit's weak spot, hands).
// Route: frame one is five fingertips dipped in a white enamel clinic basin, four already pruned, one smooth; 'this one's
// nerve is cut' by 4 s (L1); turn 1 at 8 s, the bath is a surgeon's nerve test (L2, L3); the mechanism as a cutaway
// (L4); her bet, grip (L7); the 2013 marbles test and the guess (L8); the number, 12% faster (L9; the square hops); dry
// marbles, no help, she's smug (L10); the answer (L4 + L9); turn 2, Berlin's 40 people, no difference (L11); how known,
// why open (L12); the follow line; the smooth finger again, and the wrinkles come back when a nerve regrows (L13), into
// frame one.
// Spine: wrinkly fingertips look like skin soaked with water, but a finger with a cut nerve stays smooth, because your
// nerves do it by narrowing the fingertip's blood vessels so the pad shrinks and the skin folds; one test said the folds
// grip wet things 12% faster, a bigger one found no difference, so the how is known and the why is still open.
export const BEATS = [
  { id: "b1", beats: 7, plate: ["wet fingers *wrinkle*.", "this one won't?"], say: "Four fingers pruned in this bath. One *refused*.", sayAt: 0.8, reveal: true,
    scene: "frame one (L1, L14): camera locked at the waterline of a white enamel clinic basin, half above, half below the surface (the meniscus line across the frame); five fingertips dip in from above, cropped at the middle knuckle, never a whole hand; four are pale and ridged with deep pruned folds catching a warm lamp rim, the index finger smooth and pink; a thin healed scar on the index's side just above the water; steam curls; the meter 'minutes in warm water' already rolling beside the square. At 0.5 s the last fold forms on the ring finger with a soft squeak of skin (the change); the index stays smooth. No marbles, no tyre, no raisin" },
  { id: "b2", beats: 7, plate: ["this one's nerve", "is *cut*."], say: "Same water, same half hour. If water just soaked in, it'd *prune* too.", sayAt: 0.1, reveal: true,
    scene: "a slow push along the waterline to the index finger; under the skin a dithered see-through shows one thin nerve line running up the finger, broken at the scar, its far end dark (L1); the meter reaches 30 and stops (L14, S1's protocol)" },
  { id: "b3", beats: 7, plate: ["not the water.", "your *nerves*."], say: "Hand surgeons use this as a test: soak it, and see which stay *smooth*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L2, L3): the camera rises out of the water to look straight down into the basin; the five fingertips from above, four wrinkled, one smooth, read as a map; a printed journal page floats on the water beside them, 'BMJ, 1973' legible at its corner (O'Riain's page, the one real specific), a pencil circle drawing itself round the smooth fingertip on it" },
  { id: "b4", beats: 8, plate: ["vessels *narrow*.", "pad shrinks."], say: "Nerves tell the blood vessels in your fingertip to narrow, the pad shrinks, and the skin *folds*.", sayAt: 0.1, reveal: true,
    scene: "the mechanism (L4), SDF 3D cutaway: a dive below the waterline into a sliced fingertip of a wrinkled finger: a glowing nerve thread, a red vessel beside it narrowing in three pulses as the thread lights; the soft pad under the skin sinks; the skin above, anchored at points, is pulled down between them into folds. The literal mechanism, no metaphor in the plate or the line" },
  { id: "b5", beats: 8, plate: ["it's your body.", "but *why*?"], say: "So you're doing this, not the bath. My bet? Grip: folds give water somewhere to *go*.", sayAt: 0.1, reveal: true,
    scene: "her bet (L7, labelled as the hypothesis, S6): the camera pulls out of the cutaway to the underside of one wrinkled fingertip pressed on the basin floor; the folds open as channels and thin threads of water run out along them from under the pad; the smooth index beside it, pressed down too, holds a flat film of water" },
  { id: "b6", beats: 7, plate: ["wet marbles:", "wrinkled vs *smooth*"], say: "Newcastle, 2013: twenty people moved wet marbles, wrinkled and smooth. Guess the *gap*.", sayAt: 0.1, reveal: true,
    scene: "the guess (L8): the basin floor becomes a submerged tray of glass marbles beside an empty box; wrinkled fingertips pick them up one at a time and drop them in, a split frame with smooth fingertips doing the same on the right; two little stopwatches above the waterline; three tags float up for the viewer's guess: '2%?', '12%?', '40%?' (options drawn; the voice ends on 'gap' and leaves a beat of silence)" },
  { id: "b7", beats: 6, plate: ["*12%* faster"], src: "kareklas et al., biology letters 2013",
    scene: "THE NUMBER (L9): the wrinkled side's box fills first; its stopwatch stops while the smooth side's still runs; the '12%?' tag fills solid; the meter switches to 'faster, wet marbles' and rolls 0 to 12; the square hops with the 'Whaaaat?'; the voice rests" },
  { id: "b8", beats: 6, plate: ["dry marbles:", "no *help*"], say: "Only underwater. I'm feeling *smug*.", sayAt: 0.1, reveal: true,
    scene: "her reaction (L10): the tray drains to dry; both sides move dry marbles and their stopwatches stop together; on 'smug' the wrinkled fingertips tap the basin rim once, twice (the hero's own little gloat, fingertips only)" },
  { id: "b9", beats: 7, plate: ["folds grip", "*wet* things"], say: "So: nerves fold your skin, and folds hold wet things better. Textbook *answer*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L4, L9): one continuous shot: the cutaway nerve lights, the vessel narrows, the skin folds, the folds drain, a wet marble lifts cleanly in the wrinkled fingertips; the meter holds 12% under 'faster, wet marbles (2013)'" },
  { id: "b10", beats: 7, plate: ["*40* people later:", "no difference"], src: "haseleu et al., plos one 2014", say: "Then Berlin tried forty people. Wet or dry, wrinkles made no *difference*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L11): the split frame refills with forty small basins in a grid, tiny wrinkled and smooth fingertip pairs in each; all forty pairs of stopwatches stop together; the 12% on the meter gets one ruled strike-through (never shown as 0%; L11 is 'no significant difference')" },
  { id: "b11", beats: 7, plate: ["how: *known*.", "why: open."], say: "Less smug now. We know exactly how it happens, and not what it's *for*.", sayAt: 0.1, reveal: true,
    scene: "the grid collapses back to one basin (L12); the cutaway of the fingertip floats beside it, lit and labelled (the how), and above it an empty tag with only a '?' drawn in pencil (the why); the wrinkled fingertips sink a little lower in the water, sheepish" },
  { id: "b12", beats: 5, plate: [], src: "kareklas 2013 · haseleu 2014", say: "I read both papers. I'm keeping my *bet*.", sayAt: 0.1, follow: true, reveal: true,
    scene: "the follow line, her delight in having read both (L9, L11): the two papers' first pages drift on the water side by side and bump; one water thread runs out along a fold under a fingertip again (her bet, still standing)" },
  { id: "b13", beats: 9, plate: [], say: "And that smooth finger? When its nerve grows back, the wrinkles come back, and that's what surgeons *check*.", sayAt: 0.1, turn: true,
    scene: "the loop (L13, L1): the camera sinks back to the waterline on the index finger; inside it the see-through nerve line creeps a little way back up toward the scar; then the see-through dithers away and the frame settles exactly on frame one (the index smooth, four pruned, steam, the meter reset to 'minutes in warm water'); last frame = frame 0 within 6/255" },
  { id: "b14", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Ten alternative first beats (hook_check.py), each from a different angle; BEATS[0] is the chosen one (o1, the anomaly shown).
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["why do wet fingers", "*wrinkle*?"], say: "Four fingers pruned in this bath. One *refused*.", sayAt: 0.8,
    scene: "ANOMALY SHOWN (chosen): five fingertips at the waterline of a clinic basin, four pruned, one smooth with a healed scar" },
  { id: "o2", beats: 7, plate: ["a *doctor's* test:", "the bath"], say: "Soak your hand for half an hour, and a surgeon can read your *nerves*.", sayAt: 0.8,
    scene: "SURGEON'S VIEW: straight down into the basin, a pencil circle drawing itself round the one smooth fingertip on a floating 1973 journal page" },
  { id: "o3", beats: 7, plate: ["wrinkled, *dry*.", "no water?"], say: "Not a drop of water on this finger, and it's pruned *anyway*.", sayAt: 0.8,
    scene: "NUMBING CREAM (L6): a dry fingertip under a smear of white cream, folds rising in it on a bare enamel tray" },
  { id: "o4", beats: 7, plate: ["*12%*, then", "nothing?"], say: "One lab says your wrinkles are a grip. The next one says *nope*.", sayAt: 0.8,
    scene: "TWO PAPERS: two stopwatches over a wet marble tray, one stopping first, then both together" },
  { id: "o5", beats: 7, plate: ["your fingertip,", "*from inside*"], say: "There's a blood vessel in here, and it's about to *squeeze*.", sayAt: 0.8,
    scene: "CUTAWAY FIRST: SDF slice of a fingertip, the vessel narrowing, the skin pulling into folds from below" },
  { id: "o6", beats: 7, plate: ["watch the *water*", "leave"], say: "These folds aren't decoration. Look where the water *goes*.", sayAt: 0.8,
    scene: "UNDERSIDE: a wrinkled fingertip pressed on glass seen from below, water threads draining along the folds" },
  { id: "o7", beats: 7, plate: ["*40* hands.", "one question."], say: "Forty people soaked their hands in Berlin to settle a fight about *grip*.", sayAt: 0.8,
    scene: "THE GRID: forty small basins from above, wrinkled fingertips in each" },
  { id: "o8", beats: 7, plate: ["fingers *wrinkle*.", "elbows don't?"], say: "Same skin, same bath, and your elbow stays perfectly *smooth*.", sayAt: 0.8,
    scene: "BODY MAP: a bather's elbow and fingertips side by side at the waterline (needs a ledger line before use)" },
  { id: "o9", beats: 7, plate: ["half an hour", "*in the bath*"], say: "Minute one, smooth. Minute thirty, a whole new *fingerprint*.", sayAt: 0.8,
    scene: "TIME-LAPSE: one fingertip at the waterline wrinkling over 30 minutes, the meter racing" },
  { id: "o10", beats: 7, plate: ["the *marble* test"], say: "Twenty people, a tub of wet marbles, and a stopwatch. Guess who *won*.", sayAt: 0.8,
    scene: "LAB: fingertips moving submerged marbles to a box, a stopwatch above the waterline" },
];

export const CHOICES = {
  default: "'it's not water, it's your nervous system': a raisin-finger close-up or a cartoon brain sending a signal, tyre treads beside a fingertip, wrinkled hands moving marbles 12% faster, 'evolution gave you rain treads', the end",
  collision: "a bath that soaks every finger equally / one finger that stays smooth; and a study that says the folds grip 12% better / a bigger one that finds no difference",
  ours: "the bath as a surgeon's nerve test: the hook is the one finger that won't prune because its nerve is cut, the mechanism is a cutaway of a vessel narrowing, and the film lets the 2014 replication strike through its own number, ending on 'how known, why open'. Picked over the numbing-cream angle (strong but a second surprise on top of the first) and the time-lapse (the field's look)",
  constraint: "the camera never shows a whole hand: fingertips only, every frame cut by the waterline or the cutaway",
  risk: "our own number is struck through 15 seconds after it lands, and the close admits nobody knows what wrinkles are for; a cautious film would end on the tyre-tread answer",
  cut: "beats: the numbing cream that wrinkles a dry finger (L6, to the caption), the sweat-duct trigger (L5, a proposal), a toes-wrinkle-too beat, a primate/evolution beat; lines: 'Which is rude, it never says why', 'that's the textbook answer you'll hear everywhere', every tyre-tread line said as fact; figures: 25 volunteers (S4), 30 min as a plate",
  signature: "the one smooth finger with the scar among four pruned ones; 'I'm feeling smug' undone by 'Less smug now'",
};

export const CHARACTER = {
  take: "the wrinkles are something your body does to you on purpose, a surgeon can read your nerves off a bath, and the reason it does it is still up for grabs; I bet grip and I'm keeping the bet",
  delight: "a 1973 BMJ page that turned a bath into a nerve test; and two labs with stopwatches over tubs of wet marbles, Newcastle with 20 people and Berlin with 40",
  joke: "b1 one finger refused; b5 my bet, grip; b8 I'm feeling smug (the fingertips tap the rim); b11 less smug now; b12 I'm keeping my bet",
  after: "b8: 'Only underwater. I'm feeling smug.' (her own bet paid, never the number read back; the plate carries the dry marbles)",
  bit: "her bet and its rise and fall: placed in b5, smug in b8, less smug in b11, kept anyway in b12; b9's answer and b13's nerve line stay plain",
};

// Voice not generated (no durations file yet). Pace about 3.7 words a second as placed; tune tempo on the free dry run.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.7, speed: 1.12, tempo: 1.4 };

export default {
  title: "why do wet fingers wrinkle?",
  bpm: 104,
  voice: VOICE,
  question: "why do wet fingers wrinkle?",
  // the follow test (D-062): one true reason to follow, right after the turn; fresh, never "a new why every day" (retired, D-066)
  follow: { arm: "line", line: "I read both papers. I'm keeping my bet." },
  close: { closeDur: 1.1, scale: 0.27 },
  // one dominant hue: bath-water aqua; warm ink shadows; kept: warm skin and the lamp, the red vessel, the vermilion square
  grade: { hue: 182, pull: 0.1, keep: [18, 358], keepWidth: 28, satCap: 0.92, vibrance: 0.3, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // minutes in warm water rolling from frame one to S1's 30 (L14); then the number, % faster with wet marbles (L9), struck
    // through in b10 by the scene, never set to 0 (L11); back to the minutes for the loop.
    label: "minutes in warm water", unit: "", start: 24, decimals: 0,
    segments: [
      { at: "b1+0.1", over: 7.5, from: 24, to: 30, ease: "linear", decimals: 0 },
      { at: "b7+0.2", over: 1.2, from: 0, to: 12, ease: "out", label: "faster, wet marbles", unit: "%", decimals: 0 },
      { at: "b9+0.2", over: 0.01, from: 12, to: 12, label: "faster, wet marbles (2013)", unit: "%", decimals: 0 },
      { at: "b13+1.5", over: 0.01, from: 24, to: 24, label: "minutes in warm water", unit: "", decimals: 0 },
    ],
    payoffAt: "b7+1.4",
  },
  cover: { at: 1.4 },
  publish: {
    source: "O'Riain, BMJ 1973; Wilder-Smith & Chow, Microvascular Research 2003; Kareklas, Nettle & Smulders, Biology Letters 2013; Haseleu et al., PLoS ONE 2014. See research/ledger.md.",
    instagram: { caption: "why do wet fingers wrinkle? not because water soaks in. your nerves narrow the blood vessels in your fingertips, the pads shrink and the skin folds, which is why a finger with a cut nerve stays smooth (surgeons use it as a test). a 2013 study found wrinkled fingers moved wet marbles 12% faster; a 2014 study of 40 people found no difference. the how is known, the why is still open. the basin in the film is a reconstruction.\nsource: o'riain, bmj 1973; kareklas et al. 2013; haseleu et al. 2014", hashtags: ["wrinklyfingers", "humanbody", "science"] },
    tiktok: { caption: "why do wet fingers wrinkle? your nerves do it, not the water: a finger with a cut nerve stays smooth. grip? 12% faster in one study, no difference in a bigger one. source: kareklas 2013, haseleu 2014", hashtags: ["wrinklyfingers", "humanbody", "science", "learnontiktok"] },
    youtube: { title: "why do wet fingers wrinkle?", description: "wrinkly fingers in the bath aren't water soaking in: your nerves narrow the blood vessels in the fingertips, the pads lose volume and the skin folds. a finger with a cut nerve stays smooth, so surgeons use a warm soak as a nerve test (o'riain, bmj 1973). in 2013 wrinkled fingers moved wet marbles 12% faster (kareklas et al., biology letters); in 2014 a study of 40 people found no difference (haseleu et al., plos one). the basin is a reconstruction.", hashtags: ["wrinklyfingers", "humanbody", "science"] },
  },
  sound: {
    // Sound plan (not generated; code-composed music, 0 credits). A warm, watery pluck bed from frame one; a drop under the
    // guess so the number lands in near-silence; a deflating low note on turn 2; the frame-one bed again into the seam.
    music: {
      style: "pluck", key: "G", mode: "major", seed: 1973, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 3 }, { from: "b6", energy: 2 }, { from: "b7", energy: 0 }, { from: "b8", energy: 3 },
        { from: "b10", energy: 1 }, { from: "b11", energy: 2 }, { from: "b13", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "refused", kind: "stab" },
        { at: "b3", word: "smooth", kind: "impact" },
        { at: "b4", word: "folds", kind: "bass" },
        { at: "b6", word: "gap", kind: "stab" },
        { at: "b8", word: "smug", kind: "stab" },
        { at: "b10", word: "difference", kind: "bass" },
      ],
      drops: [{ at: "b6+2.9", beats: 3, tail: "cut", slam: false }],
    },
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -8 },
      { at: "b3+0.0", file: "transitions/whip-swish-air-t2", level: -8 },
      { at: "b4+0.0", file: "transitions/dive-whoosh", level: -6 },
      { at: "b7+1.4", file: "ui/enamel-glint-shimmer-t1", level: -5 },
      { at: "b10+0.3", file: "foley/dial-needle-tick-t1", level: -4 },
      { at: "b12+0.2", file: "foley/paper-flutter", level: -8 },
      { at: "b13+0.0", file: "transitions/soft-push-swell", level: -10 },
    ],
  },
};
