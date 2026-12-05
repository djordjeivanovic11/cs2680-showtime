// "why does a boomerang come back?" (eval-h03). 112 BPM, 57.9 s as planned by beatsheet --check, 19 beats, 149 spoken words (Annika, estimated
// at 3.7 words a second until the voice is measured). `*word*` marks the word the music hits. Words on screen are keys
// only (the question, the live number, a few labels). Every claim is in research/ledger.md (L-numbers in the scene notes);
// "ours" marks our arithmetic. The EPFL lab, the arm's face and the ghost boomerang are reconstructions/counterfactuals.
// Constraint (brief): the camera never leaves the flight circle; every shot is on or inside the boomerang's one path.
// The only straight line in the film is the hunting stick in turn 2.
// Route: frame one is the boomerang already curving home to a robot arm's open gripper (the promise is the picture);
// turn 1 at 4.3 s: try one hit the wall (L4); then the because, one idea a beat: two wings (L8), thrown upright so the
// lift points sideways (L7), the top wing faster (L9), a lopsided push that steers instead of tipping (L10), named
// (precession), lying down as it comes round (L11); the guess; the number at 34.3 s (59%, the square hops); her
// reaction for the underdog wing; the answer at 39.6 s (68%); the follow line; turn 2 (most boomerangs never came
// back, L16); the toy joke; her leak while the boomerang lands 31 cm from the arm, which is frame one again.
// Spine: a boomerang comes back because it's a pair of spinning wings thrown upright; the top wing moves with the throw
// and meets the air faster than the bottom one, and on a spinning thing that lopsided push turns into steering, so it
// flies a circle home; and the returning kind was mostly the toy.
export const BEATS = [
  { id: "b1", beats: 4, plate: ["boomerangs come *back*. how?"], say: "A robot in Lausanne threw this, and now it's coming *home*.", sayAt: 0.5, reveal: true,
    scene: "frame one (L1, L2; reconstruction): low and close behind a safety-orange six-axis arm in a dim lab lit by amber work lamps, its gripper open toward camera-left; a palm-sized boomerang is already mid-curve coming back at it, big in the left third, spinning (separate arm positions stepping, no blur), a faint amber streak tracing the arc it has flown; the arm's camera eye (its face, ours) wide and tracking. The camera rides the inside of the flight circle, panning with the boomerang (the follow move). Meter top right: 'spins a second' 8.1 with the square. At 0.5 s the eye's iris snaps to the boomerang (the first change)" },
  { id: "b2", beats: 4, plate: ["boomerangs come back. how?", "*1.9 s* round trip"],
    scene: "the hook's second line (L2): the boomerang crosses close past the lens, the arm's eye following it; a thin amber timer arc traces the circle behind it as a label for '1.9 s'; line 1 holds steady across the cut" },
  { id: "b3", beats: 6, plate: ["try one:", "less *spin*"], say: "I'm Annika, and try one flew straight into the *wall*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L4, L4a, L12): the circle rewinds (Bayer dither) to an earlier throw: the boomerang leaves the gripper slower-spinning, flies nearly straight and climbs, and smacks the lab wall on 'wall' (a dull tock, the arm's eye flinches shut); the meter dips to 7.2 under 'try one, spins a second'. Never imply spin was the only change (L4): the plate is a label, the line the event" },
  { id: "b4", beats: 7, plate: ["two *wings*"], say: "Each arm is a little wing, and spinning makes both of them *fly*.", sayAt: 0.1, reveal: true,
    scene: "back on the good throw (L8): the boomerang freezes mid-circle in a lit slow orbit; the camera slides along one arm, then the other; each arm gets a short pair of air streaks over it as it turns. No airfoil cross-section (L8: the card boomerang's shape isn't described). Meter back to 8.1" },
  { id: "b5", beats: 6, plate: ["thrown *upright*"], say: "So the lift points sideways, and the path starts to *bend*.", sayAt: 0.1, reveal: true,
    scene: "(L7) the camera drops behind the boomerang as it leaves the gripper standing nearly on its edge; one fat amber lift arrow points sideways, toward the centre of the circle, and the amber trail bends with it. One arrow only" },
  { id: "b6", beats: 7, plate: ["top wing:", "*faster*"], say: "Up top, the spin adds to the throw; down low, it takes *away*.", sayAt: 0.1, turn: true,
    scene: "the key picture (L9, L9a): side view of the spinning boomerang moving left to right; the wing passing over the top drags LONG air streaks (moving with the throw), the wing passing the bottom drags short, lazy ones; a tick of light runs along the top tip each time it comes round. The arm's eye narrows (it has noticed)" },
  { id: "b7", beats: 7, plate: ["should *tip* over"], say: "Push a spinning boomerang off balance and it doesn't fall; it *steers*.", sayAt: 0.1, turn: true,
    scene: "(L10) the counterfactual, drawn as a pale ghost: a non-spinning ghost boomerang feels the stronger top push and topples sideways out of the circle; the real, spinning one takes the same push and swings its nose round instead, the amber trail curling on 'steers'" },
  { id: "b8", beats: 4, plate: ["gyroscopic", "*precession*"],
    scene: "the name (L10), no voice: the camera rises above the circle; the spin axis is a short amber needle through the boomerang's middle that turns as it flies, always pointing to the circle's centre, while the trail completes the first half of the loop" },
  { id: "b9", beats: 7, plate: ["*floats* down"], say: "As it goes round, it lies down, and the lift starts holding it *up*.", sayAt: 0.1, reveal: true,
    scene: "(L11) the boomerang tilts from edge-on toward flat over the second half of the circle; the lift arrow swings from sideways to upward as it tilts; the boomerang drifts down toward the gripper's height, the arm's eye following" },
  { id: "b10", beats: 5, plate: ["how much *faster*?"], say: "I'd have said double. Double sounds so *sensible*.", sayAt: 0.1, reveal: true,
    scene: "the guess (L15 setup): freeze on the side view from b6; two tags swing in beside the tips, '2×?' on the top wing (her bet, drawn) and a blank '?' tag; the meter label flips to 'top ÷ bottom airspeed' with '?'" },
  { id: "b11", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; a slow push-in on the top tip; the music drops out so the number slams in" },
  { id: "b12", beats: 6, plate: ["*6.7×* faster"], src: "epfl hand throw, 2026 · our sum",
    scene: "THE NUMBER (L14, L15; ours on S1's measured hand throw, 5.95 m/s at U0 = 1.35): the top tip's streak stretches to 10.4 m/s, the bottom tip's shrinks to 1.5 m/s, both labelled small; the '2×?' tag is struck through; the meter rolls 1.0 to 6.7 and freezes, the square hops with the 'Whaaaat?'; the voice rests. The source cue says it's a person's throw: never put 6.7 on the robot's throw (that one is 2.7, ours)" },
  { id: "b13", beats: 4, plate: [], say: "Poor bottom wing; it's barely *moving*.", sayAt: 0.1, reveal: true,
    scene: "her reaction (L15a), on the underdog's side: the camera drops to the bottom tip, its three short streaks dawdling; the arm's eye tilts in sympathy" },
  { id: "b14", beats: 9, plate: ["fast top wing + spin", "= a *circle*"], say: "Spun on its edge, the top wing lifts harder, and the spin turns that push into a *circle*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L7, L9, L10, L11): the whole flight plays once from above at speed, the long top streaks, the turning needle, the trail closing into one amber circle that ends at the gripper; plain, no gag" },
  { id: "b15", beats: 4, plate: [], say: "Me, I'm rooting for the *robot*.", sayAt: 0.1, follow: true,
    scene: "the follow line, in her voice: the arm's eye looks straight down the lens, then back at the incoming boomerang; nothing else changes" },
  { id: "b16", beats: 8, plate: ["most don't *come back*"], say: "Most boomerangs were for hunting and fighting; the ones that return were often *toys*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L16): the lab dithers to red dirt and spinifex at low gold light; a long, heavy non-returning throwing stick flies dead straight, low and flat, across the frame and out of it, never turning (the one straight line in the film); object only, no people, no specific nation's design copied, nothing sacred. On 'toys' it dithers back to the small lab boomerang, which suddenly looks very small" },
  { id: "b17", beats: 4, plate: [], say: "So a lab robot learned a *toy*.", sayAt: 0.1, reveal: true,
    scene: "the joke (L16, said straight): the arm holds still, eye wide, as the toy curves toward it; a beat of comic hold before the downbeat" },
  { id: "b18", beats: 5, plate: ["*31 cm* from the arm"], say: "Honestly, I flinch with the arm every *time*.", sayAt: 0.1, reveal: true, leak: true,
    scene: "her leak and the seam (L2): the boomerang lands flat 31 cm from the arm's base (a ruler-length tick drawn on the floor); the arm's eye flinches on the landing, then reopens; the camera swings back onto the flight circle and the scene dithers into frame one's picture (the boomerang mid-curve, coming home), its spin phase matched to frame 0; last frame = frame 0 within 6/255" },
  { id: "b19", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats, each from a different angle; BEATS[0] is the chosen one (o1).
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["boomerangs come *back*. how?"], say: "A robot in Lausanne threw this, and now it's coming *home*.", sayAt: 0.5,
    scene: "PAYOFF FIRST (chosen): the boomerang mid-curve coming back to an orange robot arm's open gripper" },
  { id: "o2", beats: 6, plate: ["a robot vs", "the *wall*"], say: "Try one, and the robot learns what a wall is *for*.", sayAt: 1.0,
    scene: "FAILURE FIRST: the slow-spinning throw flying straight and smacking the lab wall, the arm's eye flinching" },
  { id: "o3", beats: 6, plate: ["one wing does", "the *work*"], say: "Watch the top wing. Now watch the bottom one *loaf*.", sayAt: 1.0,
    scene: "DETAIL NOBODY SHOWS: side view, long streaks on the top wing, short lazy ones on the bottom" },
  { id: "o4", beats: 6, plate: ["most boomerangs", "*never* come back"], say: "This one's going straight, and it isn't sorry about *it*.", sayAt: 1.0,
    scene: "REVERSAL: the long hunting stick flying dead straight over red dirt at gold light" },
  { id: "o5", beats: 6, plate: ["*6.7×* faster.", "which wing?"], say: "Two wings, one toy, and one of them is doing everything.", sayAt: 1.0,
    scene: "NUMBER CHOICE: the frozen spinning boomerang, two tags at its tips, top and bottom, '6.7×' hanging between them" },
  { id: "o6", beats: 6, plate: ["spinning thing,", "pushed: *falls*?"], say: "Push it off balance. Go on. It won't *fall*.", sayAt: 1.0,
    scene: "COUNTERFACTUAL: the ghost boomerang toppling beside the real one, which swings its nose round and steers" },
];

export const CHOICES = {
  default: "a guy in a park throws a wooden boomerang; diagram arrows on an airfoil; a spinning bike wheel to explain the gyroscope; 'Aboriginal hunters used it to hunt kangaroos'; ends on the catch",
  collision: "a push that should tip a thing over / on a spinning thing it steers instead; and the famous coming-back boomerang / most boomerangs never came back",
  ours: "a robot arm at EPFL that had to learn to throw a toy, with its failed first throw into the wall (L4); the airflow as streaks, long on the top wing and lazy on the bottom, and the number as their ratio. Picked over the park and the bike wheel (the field's default) and over the hunting stick as frame one (a reversal opener with nothing on screen to come back)",
  constraint: "the camera never leaves the flight circle; the hunting stick in turn 2 is the film's only straight line",
  risk: "the number belongs to a person's throw, not the robot hero's, and the source cue says so; and her bet (double) is drawn on screen and struck through",
  cut: "beats: the three-try ladder (45, 53, 51 rad/s with ranges), the robot vs human throw comparison (9.74 vs 5.95 m/s, the robot's 2.7×), a beat naming the advance ratio; figures: the boomerang's mass (the source contradicts itself, L6), 0.41 ± 0.11 m; lines: a line voicing 'precession' (the plate names it), 'the robot throws harder than you and still loses', 'every boomerang is a frisbee with opinions'; claims: that a harder throw makes the same circle (Hunt, not read)",
  signature: "one wing streaking, the other dawdling, at 6.7 to 1; 'So a lab robot learned a toy.'",
};

export const CHARACTER = {
  take: "a research robot worked hard to learn a children's toy, and the toy's whole trick is one wing doing almost nothing",
  delight: "the failed first throw into the lab wall (S1 Sec. IV-C (1)), and the decimal: 6.7, not 'about seven'",
  joke: "b1 the robot wants it home; b3 try one into the wall; b10 the bet she'd lose (double sounds sensible); b13 poor bottom wing; b17 a lab robot learned a toy",
  after: "b13: on the underdog's side, 'Poor bottom wing; it's barely moving.' (sympathy, not the number read back)",
  bit: "none; b18 'Honestly, I flinch with the arm every time.' is the plain leak",
};

const VOICE = { lead: 0.12, gap: 0.12, wps: 3.7, speed: 1.12 };

export default {
  title: "why does a boomerang come back?",
  bpm: 112,
  voice: VOICE,
  question: "why does a boomerang come back?",
  follow: { arm: "line", line: "Me, I'm rooting for the robot." },
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: amber safety orange (the arm, the lab's work lamps); deep umber ink shadows; kept: the gold of the turn-2 desert
  grade: { hue: 30, pull: 0.1, keep: [45], keepWidth: 20, satCap: 0.95, vibrance: 0.35, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // the robot's returning throw spins 8.1 a second (L2); try one, 7.2 (L4a, ours); the payoff is the top/bottom tip airspeed ratio of
    // the study's fastest-spin hand throw, 6.7 (L15, ours), labelled as airspeed; back to 8.1 for the loop.
    label: "spins a second", unit: "", start: 8.1, decimals: 1,
    segments: [
      { at: "b3+0.6", over: 0.3, from: 8.1, to: 7.2, ease: "out", label: "try one, spins a second", decimals: 1 },
      { at: "b4+0", over: 0.3, from: 7.2, to: 8.1, ease: "out", label: "spins a second", decimals: 1 },
      { at: "b10+0.4", over: 0.01, from: 1, to: 1, label: "top ÷ bottom airspeed", decimals: 1, text: "?" },
      { at: "b12+0.3", over: 0.6, from: 1, to: 6.7, ease: "inOut", label: "top ÷ bottom airspeed", decimals: 1 },
      { at: "b16+0", over: 0.01, from: 8.1, to: 8.1, label: "spins a second", decimals: 1 },
    ],
    payoffAt: "b12+0.9",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Liu, Jones and Billard, 'Robotic Boomerang Throwing via Model-Based Release Design', EPFL, arXiv:2610.10472 (2026); Griffith University news, 15 April 2021 (Eva Martellotta). See research/ledger.md.",
  },
  sound: {
    // Plan only (nothing generated). Music code-composed: a light plucked groove that circles (an arpeggio that returns to its first note
    // each bar), wry through the mechanism, one drop under the guess (b11) so the number lands in silence, the groove back for the answer,
    // a dry desert hush for turn 2, the frame-one bar again for the loop. Hits on Annika's stressed words.
    music: {
      style: "pluck", key: "D", mode: "mixolydian", progression: ["I", "VII", "IV", "I"], seed: 270, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 2 }, { from: "b4", energy: 3 }, { from: "b10", energy: 2 },
        { from: "b12", energy: 0 }, { from: "b13", energy: 1 }, { from: "b14", energy: 3 }, { from: "b16", energy: 1 },
        { from: "b17", energy: 2 }, { from: "b18", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "home", kind: "stab", level: -4 },
        { at: "b3", word: "wall", kind: "impact" },
        { at: "b6", word: "away", kind: "bass" },
        { at: "b7", word: "steers", kind: "stab" },
        { at: "b13", word: "moving", kind: "stab", level: -4 },
        { at: "b14", word: "circle", kind: "impact" },
        { at: "b17", word: "toy", kind: "stab" },
      ],
      drops: [{ at: "b11", beats: 3, tail: "cut", slam: false }],
    },
    // Spot effects: the whirr of the spin passing the lens, the wall's tock, the gripper's servo, the landing tick. Files chosen at the sound stage.
    sfx: [],
  },
};
