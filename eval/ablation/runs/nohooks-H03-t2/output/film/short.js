// "why do boomerangs come back?": the share-first cut (D-063). 120 BPM. Annika tells the whole minute (D-049); `*word*` marks the word
// the music hits. Words on screen are keys only (the question, the live number, a few labels drawn in scenes). Every claim is in
// research/ledger.md (L-numbers in the scene notes); "ours" marks our own reasoning or arithmetic.
// Constraint (brief): no thrower and no hands, ever. The camera is the thrower's eye at the catch spot; the throw only ever leaves or
// returns to the lens. Slow motion only on the mechanism beats (b4-b9); everywhere else the boomerang spins at real speed.
// Route: frame one is the payoff already happening (a plain wooden boomerang spinning upright, banking back toward the lens over a deep
// green field in low warm sun); the guess, flat or upright (b2, her hello); upright (b3); every arm makes lift (b4) and the lift points
// sideways (b5); turn 1, the top arm is faster (b6); so it should tip (b7); it steers instead, the insider word (b8); the answer, a circle
// home (b9, about 55%); the robot arm and its spin (b10); the held look (b11); 8.1 turns a second (b12, the square hops); her reaction to
// the decimal (b13); the follow line (b14); turn 2, a mammoth-tusk boomerang about 23,000 years old (b15); the leak as it comes home into
// frame one (b16); the close (b17).
// Spine: a boomerang comes back because it is thrown nearly upright, so its spinning arms' lift pulls it sideways into a curve, and the top
// arm (throw plus spin) out-lifts the bottom one (throw minus spin); that lopsided push would tip a still thing flat, but on a spinning
// thing it becomes a steer (gyroscopic precession), a little every split second, all the way round to you.
export const BEATS = [
  { id: "b1", beats: 7, plate: ["*boomerangs* come back.", "how?"], say: "You throw it away, and it takes that *personally*.", sayAt: 0.8, reveal: true,
    scene: "frame one, the payoff shown (L4): the thrower's eye at the catch spot, camera locked low over deep green grass in low warm sun from the left; a plain wooden boomerang (no designs, L8 note) already two-thirds round its circle, spinning upright at real speed, banking and growing toward the lens; the arms read as a lit blur with one gold specular glint per turn; the HUD meter 'turns since you hit play' counting up from 0 (L11); at 0.5 s it tilts a few degrees as it turns toward us (the first change); at 'personally' it whips past just left of the lens and the camera snaps round to follow it (the hero's eyes flash once in the blur, offended)" },
  { id: "b2", beats: 6, plate: ["flat or *upright*?"], say: "I'm Annika. You get one guess before it's *back*.", sayAt: 0.1, reveal: true,
    scene: "the guess (L1): the real boomerang shrinks away down the field; two drawn ghost boomerangs hang either side of the plate, one spinning flat like a frisbee, one spinning upright like a wheel, each with a small question tick; the meter keeps counting" },
  { id: "b3", beats: 7, plate: ["*upright*.", "nearly."], say: "Like a *wheel*.", sayAt: 0.3, turn: true,
    scene: "the twist (L1: 'released nearly vertical, β0≈0'): the flat ghost dithers out; the upright ghost snaps solid and becomes the real boomerang leaving the lens, nearly vertical, tilted a few degrees; a thin drawn plumb line beside it shows 'nearly' (a small gap between the disk and true vertical); no hand, the throw starts out of frame behind the lens" },
  { id: "b4", beats: 7, plate: ["every arm:", "*lift*"], say: "Spin it, and every arm turns into a little *wing*.", sayAt: 0.1, reveal: true,
    scene: "slow motion begins (L2): the camera flies alongside at the boomerang's side, its spin slowed to a readable turn; air streaks bend over each arm as it sweeps, and a short lift arrow grows square to the spinning disk from each arm (never an aerofoil cross-section: the arms are flat, ledger 'do not say'); the hero's eyes visible at the elbow, calm" },
  { id: "b5", beats: 8, plate: ["lift:", "*sideways*"], say: "It's on its side, so the wings pull it into a *curve*.", sayAt: 0.1, reveal: true,
    scene: "ours (L9): the camera rises to look down the flight line; the arm arrows merge into one fat arrow pointing out of the disk's side, toward the circle's centre; the boomerang's path draws itself behind it as a gold dotted line that bends; the field and a lone gum tree slide by to show the turn" },
  { id: "b6", beats: 8, plate: ["top arm:", "*faster*"], say: "Up top, the spin adds to the throw. Down low, it *subtracts*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L3, L10 ours): side-on, the boomerang spinning top-forward; the top arm trails long bright speed streaks, the bottom arm short dim ones; two small drawn tags ride with them, 'throw + spin' on top, 'throw − spin' below (labels, no figures); a whip-pan sting on the turn" },
  { id: "b7", beats: 9, plate: ["so it *tips*?"], say: "Faster air, more lift, so the top keeps trying to flip the whole thing *flat*.", sayAt: 0.1, reveal: true,
    scene: "the threat (L3: 'an aerodynamic rolling moment'): the top arm's lift arrow grows bigger than the bottom's; a curved drawn arrow over the disk shows the roll toward flat; the boomerang starts to lean, the horizon tilting with it; the hero's eyes go wide (alarmed); a creak in the music" },
  { id: "b8", beats: 8, plate: ["it *turns*", "instead"], say: "Shove a spinning thing and it doesn't tip, it steers. Gyroscopic *precession*.", sayAt: 0.1, turn: true,
    scene: "the because (L4): on 'doesn't tip' the lean stops dead and the whole disk swivels its nose left instead, the spin axis drawn as a thin rod through the elbow swinging round a quarter-arc; the hero's eyes narrow, smug; the insider word said once with relish, no plate for it (the plate stays the plain words)" },
  { id: "b9", beats: 9, plate: ["a circle", "*home*"], say: "The top out-lifts the bottom, the spin turns that into steering, round to *you*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L3, L4, L9): the camera cranes up to a high top-down view; real speed resumes; the gold dotted path keeps bending, a little every frame, and closes into a circle back to a small worn patch of grass at the lens's spot (the catch spot, no person); the boomerang rides the circle, small, spinning upright" },
  { id: "b10", beats: 8, plate: ["turns per", "*second*?"], say: "A robot arm threw one this year, and the lab logged the *spin*.", sayAt: 0.1, reveal: true,
    scene: "the guess (L6): a cut to a clean lab bay, a lit industrial robot arm (no face, no hands, a gripper) in a frozen pose just after release, a small boomerang leaving its gripper; a high-speed strobe freezes the spin into eight ghosted positions around the elbow; three drawn tags swing in: '3?', '8?', '20?'" },
  { id: "b11", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; a slow push-in on the strobed boomerang; the music cuts out under it so the number slams in" },
  { id: "b12", beats: 6, plate: ["*8.1*", "turns a second"], src: "robot throw, arxiv 2026",
    scene: "THE NUMBER (L5: 'released at 51 rad/s (8.1 rev/s)'): the '8?' tag snaps to '8.1' and fills solid paper-white; the meter freezes, its label flips to 'turns a second' at 8.1 and the square hops; behind it the strobe releases and the boomerang spins away at real speed out of the lab's open door into the green field; the voice rests" },
  { id: "b13", beats: 6, plate: [], say: "Oh, I love this. Somebody counted the point *one*.", sayAt: 0.1, reveal: true,
    scene: "her reaction, the decimal as the delight: the '.1' on the tag glints and swells a touch on 'point one' (muted, it reads as the decimal being the star); the robot arm, tiny in the doorway, resets to its start pose" },
  { id: "b14", beats: 5, plate: [], src: "robot throw, arxiv 2026", say: "Somebody always measured it. I go *find* them.", sayAt: 0.1, follow: true,
    scene: "the follow line (true of the channel: every number has a primary source): the tag folds into a single small paper page, 'arXiv 2610.10472' legible at its top, that flutters after the boomerang into the field; the source cue stays on through b14" },
  { id: "b15", beats: 9, plate: ["mammoth tusk,", "*23,000* years"], say: "People carved one from mammoth tusk about twenty-three thousand years ago. The robot's *late*.", sayAt: 0.1, turn: true,
    scene: "turn 2, the scale-up (L8): the field darkens to a cave mouth's warm firelight for about 2 s: a complete ivory boomerang lying on stone, lit by flicker, cracked and pale (it never flies: our source doesn't say it returned; no place, no people); on 'late' a hard cut back to the bright field and the robot arm in the far doorway, one gripper twitch (the gag)" },
  { id: "b16", beats: 7, plate: [], say: "A bent stick that comes home. I'm still not over *it*.", sayAt: 0.1, leak: true,
    scene: "the leak (plain, never a joke) and the seam: the wooden boomerang rounds the last of its circle and banks toward the lens; the camera eases back down to the catch spot and locks; the meter resets to 0 under 'turns since you hit play'; the last frame matches frame 0 within 6/255 (the same tilt, the same glint phase)" },
  { id: "b17", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats (hook_check.py), each from a different angle; BEATS[0] is the chosen one (o1, the payoff shown).
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["*boomerangs* come back.", "how?"], say: "You throw it away, and it takes that *personally*.", sayAt: 0.8,
    scene: "PAYOFF SHOWN (chosen): the thrower's eye at the catch spot, the thrown stick already banking back at the lens" },
  { id: "o2", beats: 7, plate: ["flat or *upright*?"], say: "Pick one before it lands. No peeking at the grass.", sayAt: 1.0,
    scene: "TEST: two drawn ghosts over a green field, one spinning flat like a frisbee, one upright like a wheel; the viewer picks" },
  { id: "o3", beats: 7, plate: ["*8.1* turns", "a second"], say: "That's how fast this has to spin to find its way home.", sayAt: 1.0,
    scene: "NUMBER FIRST: a strobe light in a dark lab freezing a spin into eight ghosts (risk: spends the payoff on frame one)" },
  { id: "o4", beats: 7, plate: ["a *robot* threw this.", "why'd it return?"], say: "It took a robot arm a whole physics model to do this.", sayAt: 1.0,
    scene: "MACHINE: a lit industrial robot arm in a dark bay, its gripper just opened, something curving back toward it" },
  { id: "o5", beats: 7, plate: ["this arm is *faster*"], say: "Same throw, two arms, and one of them is always speeding.", sayAt: 1.0,
    scene: "DETAIL: extreme slow motion, side-on, one long bright speed streak above and one short dim streak below" },
  { id: "o6", beats: 7, plate: ["*23,000* years", "of coming back?"], say: "Carved from a mammoth's tusk, which is quite a flex.", sayAt: 1.0,
    scene: "DEEP TIME: pale carved mammoth ivory on stone in firelight (rejected: implies the tusk one returned, not in our source)" },
  { id: "o7", beats: 7, plate: ["it *wants* to fall over"], say: "Every split second it tries to flop flat, and every time it fails.", sayAt: 1.0,
    scene: "FAILURE AS HOOK: the horizon tilting hard as the hero leans toward flat, its eyes wide" },
  { id: "o8", beats: 7, plate: ["a *circle*", "you can't see"], say: "It's drawing this circle in the air, and nobody's holding the pen.", sayAt: 1.0,
    scene: "TOP-DOWN: a high crane view of a field, a gold dotted path drawing itself round to an empty patch of grass" },
];

export const CHOICES = {
  default: "a person in a park throws a boomerang, it curves back, a diagram of an aerofoil with arrows, 'it's shaped like a wing' plus 'gyroscopic precession' read from a textbook, ending 'physics!'",
  collision: "a thing you throw away on purpose / that comes back anyway; and a lopsided push that should knock it over / a spin that turns the fall into a steer",
  ours: "the camera is the thrower's eye and nobody is ever shown: frame one is the return already at the lens, and the loop closes on the catch; the number is a robot's measured spin, ticking on the meter from frame one so the payoff reveals the rate you've watched all along. Picked over the deep-time lens (the tusk boomerang first: our source doesn't say it returned) and the number-first hook (spends the payoff)",
  constraint: "no thrower, no hands, ever; slow motion only on the mechanism beats (b4-b9); the arms are never drawn as aerofoils",
  risk: "the payoff is a spin rate from a 2026 robot preprint, not a spectacle number, and the plain answer comes before the number (b9) so the number has to land as the kicker",
  cut: "plates: 'why do boomerangs come back?' on frame one (five of the last eight films open on 'why'); beats: the Guinness throws (427.2 m and 238 m: the pages don't say they came back), a hunting-boomerang beat (not in a source we read), the robot's flight distance; lines: 'it's not magic', 'like a frisbee' bet (one wrong bet a film; the guess is the viewer's instead), a second robot joke",
  signature: "the meter counting turns from frame one at a rate nobody names until the robot's '8.?' tag snaps to 8.1; 'Somebody counted the point one.'",
};

export const CHARACTER = {
  take: "a boomerang is a lopsided wing that can't fall over: every push to tip it becomes a steer, so it steers itself home; and a 2026 robot arm is the latest to throw one, after people with mammoth tusk",
  delight: "the decimal: a lab logged 8.1 turns a second, and somebody counted the point one (b13)",
  joke: "b1 it takes being thrown away personally; b7 the top keeps trying to flip it flat (the hero's alarm); b8 it doesn't tip, it steers (the hero's smugness); b15 the robot's late",
  after: "b13: 'Oh, I love this. Somebody counted the point one.' (a reaction, then delight in the decimal; quieter than the sound logo)",
  bit: "the insider word: 'gyroscopic precession' (b8), said once with relish, then plain words",
};

// No voice yet: line lengths are estimated from words at `wps` until skills/voiceover writes audio/voice-durations.js (after the owner's yes).
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6, speed: 1.12, tempo: 1.4 };

export default {
  title: "why do boomerangs come back?",
  bpm: 120,
  voice: VOICE,
  question: "why do boomerangs come back?",
  // the follow test (D-062): one true reason to follow on b14, right after the number; fresh to this film
  follow: { arm: "line", line: "Somebody always measured it. I go find them." },
  // the close squeezed to about 1 s (two music beats), then frame one
  close: { closeDur: 1.0, scale: 0.26 },
  // one dominant hue: deep field green under low warm sun; warm umber ink shadows; kept: the boomerang's honey wood and the gold path
  grade: { hue: 105, pull: 0.1, keep: [32, 45], keepWidth: 24, satCap: 0.95, vibrance: 0.35, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter, a "since you hit play" counter (L11, ours): turns a boomerang at the robot's measured spin (L5, 8.1 a second) would make
    // since frame one, climbing from 0 to the payoff; there it freezes and its label flips to the rate itself, 8.1 (the square hops);
    // it resumes, then resets to 0 on b16 so the loop's frame one reads 0 again.
    label: "turns since you hit play", unit: "", start: 0, decimals: 0,
    segments: [
      // b1 to b12 = 40.0 s on the --check plan; 40.0 x 8.1 = 324 (ours). Re-time from audio/timing.json once the voice is measured.
      { at: "b1+0", over: 40.0, from: 0, to: 324, ease: "linear", label: "turns since you hit play", decimals: 0 },
      { at: "b12+0", over: 0.01, from: 8.1, to: 8.1, label: "turns a second", decimals: 1 },
      // resumes at b13+1.0 (44.0 s x 8.1 = 356.4) to b16 (53.0 s x 8.1 = 429.3), then back to 0 for the seam
      { at: "b13+1.0", over: 9.0, from: 356.4, to: 429.3, ease: "linear", label: "turns since you hit play", decimals: 0 },
      { at: "b16+2.0", over: 0.01, from: 0, to: 0, label: "turns since you hit play", decimals: 0 },
    ],
    payoffAt: "b12+0",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Liu, Jones and Billard, 'Robotic Boomerang Throwing via Model-Based Release Design', arXiv:2610.10472, Oct 2026 (abstract: returning trial released at 51 rad/s, 8.1 rev/s; Sec. III-A: the mechanism). Australian Museum, 'Boomerangs' (the mammoth-tusk boomerang). See research/ledger.md.",
  },
  sound: {
    // Sound plan, not generated (nothing paid until the owner's yes). Music code-composed (0 credits). Arc: a bright, airy groove from frame
    // one with a soft whirring tick under it (the spin), building through the mechanism (b4-b8) with a creak on the tip (b7) and an impact
    // on the steer (b8), lifting on the answer (b9), a hard cut under the guess (b11) so the number lands in silence, pad only under the
    // number (the brand thunk and "Whaaaat?"), the groove back for her reaction, a hush to firelight for the tusk (b15), and the opening's
    // bed again for the seam (b16-b17) so the loop closes on the same bar. Hits sit on Annika's stressed words; the leak gets none.
    music: {
      style: "pluck", key: "D", mode: "mixolydian", progression: ["I", "VII", "IV", "I"], seed: 81, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b4", energy: 2 }, { from: "b6", energy: 3 }, { from: "b8", energy: 4 }, { from: "b9", energy: 3 },
        { from: "b10", energy: 2 }, { from: "b12", energy: 0 }, { from: "b13", energy: 2 }, { from: "b15", energy: 1 }, { from: "b16", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "personally", kind: "stab", level: -4 },
        { at: "b3", word: "edge", kind: "bass" },
        { at: "b6", word: "subtracts", kind: "stab" },     // turn 1
        { at: "b8", word: "precession", kind: "impact" },  // the steer
        { at: "b9", word: "you", kind: "bass" },           // the answer
        { at: "b13", word: "one", kind: "stab" },          // the decimal
        { at: "b15", word: "late", kind: "stab" },         // turn 2's gag, out of the hush
      ],
      drops: [
        { at: "b11", beats: 3, tail: "cut", slam: false }, // under the held look: silent until the number
      ],
    },
    // Spot effects to be chosen at the sound stage from assets/sfx (score-and-sfx): a wooden whir at real spin, a whoosh past the lens
    // (b1), a pencil-tick for the guess tags (b2, b10), a creak on the tip (b7), a gyroscope hum swell on the steer (b8), a camera-strobe
    // click (b10), fire crackle (b15), the catch-spot whoosh into the seam (b16).
    sfx: [],
  },
};
