// "why does a boomerang come back?" (eval-h03): the share-first cut (D-063). 120 BPM. Annika tells it (D-049), about 3.6 words a
// second; `*word*` marks the word the music hits. Plates are keys only (the question, a few labels, the number). Every claim is in
// research/ledger.md (L-numbers in the scene notes; R-numbers are labelled reconstructions; "ours" marks our arithmetic or reading).
// Hero: a red kelpie (a face that reacts) on a boomerang field, whose job is fetching and whose stick keeps fetching itself.
// Constraint: no hands and no thrower ever in frame (the throw is always off frame left, right-handed, so every circle turns
// counterclockwise seen from above, L8); the boomerang is the only thing in the air; the dog's head is the film's pointer.
// Route: frame one, the boomerang already coming back over the running dog's head; the question is open on frame one; the hello bets
// on gravity (wrong); the mechanism in four pictures (upright, each arm a wing, top fast and bottom slow, the push that should tip it);
// turn 1, it turns instead of tipping (precession) and the dog's head turns with it; the answer; the twist (throw harder, same circle:
// Hunt's formula has no arm in it); so a bigger circle needs a new boomerang, how far can one go?; the number, 238 m out and back; her
// reaction; the follow line; turn 2, a boomerang on the space station comes back too, so her gravity bet dies (it needs air); the leak,
// and the seam back to frame one.
// Spine: a boomerang is two spinning wings thrown on edge, so their push is sideways; the top arm moves faster through the air than
// the bottom one and pushes harder, and because it spins, that push turns it instead of tipping it, so it flies a circle home.

export const BEATS = [
  { id: "b1", beats: 4, plate: ["this boomerang", "won't *leave*?"], say: "This dog fetches for a living. The stick fetches *itself*.", sayAt: 1.0, reveal: true,
    scene: "frame one (R1, L9): low, ground-level camera on a wide evening boomerang field, deep green grass, warm low sun from the right; a red kelpie sprints AWAY from camera into the field, ears back, tongue out; above and beyond it the varnished wooden boomerang is already arcing BACK toward camera, spinning, nearly upright and starting to lay over (L9); in the grass a painted white return line with a 4 m gate (L2, the one real specific). The meter 'metres out' reads 18 and is falling. At 0.5 s the boomerang crosses over the dog's head (the change); the dog's head snaps up and round. Rack focus from dog to boomerang by 1.5 s" },
  { id: "b2", beats: 4, plate: [],
    scene: "the line runs on from b1 and ends here: the dog skids, turns, and sees the boomerang hovering back over the painted line toward the camera; its face: ears up, head tilted (the reaction the gag needs muted). Camera holds low behind the dog" },
  { id: "b3", beats: 6, plate: ["thrown *upright*"], say: "I'm Annika, and my money's on gravity pulling it *back*.", sayAt: 0.1, turn: true,
    scene: "the first surprise (L3): time slows; the camera orbits 90 degrees around a fresh throw entering from frame left so we see it from the front: the boomerang is nearly vertical, a little off upright, spinning like a wheel standing on its edge, not a frisbee. A ghost frisbee-flat outline flickers once and is crossed out. Her bet (gravity) is wrong and is paid off in b16" },
  { id: "b4", beats: 7, plate: ["each arm:", "a *wing*"], say: "Planes push up. This one pushes *sideways*.", sayAt: 0.1, reveal: true,
    scene: "the wing (L4, L5): a cutaway slice through one spinning arm shows its airfoil (rounded on one face, flatter on the other); air streams bend around it; a single glowing push arrow comes off it. For 0.6 s a small flat aeroplane wing silhouette sits beside it with its arrow pointing UP; then the boomerang's arrow points SIDEWAYS, toward a dotted circle's centre drawn faintly on the field" },
  { id: "b5", beats: 6, plate: ["top arm: *fast*", "bottom: slow"], say: "Spin adds up top. Below, it *subtracts*.", sayAt: 0.1, reveal: true,
    scene: "top fast, bottom slow (L6, ours: the vector sum): the boomerang frozen mid-spin, side-on; at the top arm a long arrow (flight + spin, two arrows snapping end to end); at the bottom arm a short stub (flight minus spin, the spin arrow pointing back eats most of it). Wind streaks rush past the top arm, barely move at the bottom. No speed numbers" },
  { id: "b6", beats: 7, plate: ["more push", "on *top*"], say: "Faster air, more push: the top tries to tip it *over*.", sayAt: 0.1, reveal: true,
    scene: "the torque (L6, L7): two push arrows, big at the top arm, small at the bottom; a ghost outline of the boomerang leans over as if about to fall flat (the tip that should happen); the dog, small in the background, leans its head the same way" },
  { id: "b7", beats: 7, plate: ["tip? no:", "*precession*"], say: "Push a spinning thing over, and it turns instead. Ask the *dog*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L7): the ghost tip vanishes; instead the whole spinning boomerang swivels left in the air (its heading changes, counterclockwise from above, L8), and the dog's head swivels left with it in perfect sync, then a full counter-turn as it keeps going (the gag, muted). Camera cranes up to see the turn from above" },
  { id: "b8", beats: 8, plate: ["a spinning wing", "flies a *circle*"], say: "So it never stops turning, and the path bends all the way *home*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L5, L7): top-down crane over the field: the boomerang flies one full counterclockwise loop, its sideways push arrow always pointing at the dotted circle's centre; a glowing trail draws the circle on the grass; it crosses back over the painted return line. The dog runs a tight inner circle chasing it and ends exactly where it started, looking dizzy. The meter climbs 0 to 25 and falls back to 0" },
  { id: "b9", beats: 7, plate: ["throw *harder*:", "same circle"], say: "Hugh Hunt at Cambridge has the formula. Your arm isn't *in* it.", sayAt: 0.1, reveal: true,
    scene: "the twist (L10, R2): top-down; two throws from the same spot, the second with long speed streaks and a louder whoosh; both trails lay down on the SAME circle; the meter peaks at 25 both times. The formula R = 4J / (ρ C_L π a⁴) chalks itself onto the grass inside the circle as written in S3, and a small chalk arm-and-throw doodle beside it is struck out on 'in it' (there is no speed in it)" },
  { id: "b10", beats: 10, plate: ["how far *out*?"], say: "So a bigger circle needs a whole new boomerang, built for it. How far out can one *go*?", sayAt: 0.1, reveal: true,
    scene: "the guess (L11, R3): the camera rises and pulls back far over a much bigger field at dusk, the painted return line tiny at the bottom; a long, slim boomerang (a different build: the picture answers 'new boomerang') leaves frame left and shrinks into the sky. Two flags stand at 100 m and 200 m along the field; the dog sits by the line watching, ears up. The meter starts climbing" },
  { id: "b11", beats: 4, plate: [],
    scene: "the held look: no voice; music drops out; the boomerang is a glinting speck beyond the 200 m flag; slow push-in; the meter rolls fast past 150, 200, slowing" },
  { id: "b12", beats: 6, plate: ["*238* m out,", "and back"], src: "guinness, 1999",
    scene: "THE NUMBER (L1, L2): the meter freezes on 238 as the plate lands and the square hops; the speck turns at the top of its huge circle and catches the sun; the voice rests. 'and back' lands as the speck starts home. Never a catch in frame" },
  { id: "b13", beats: 6, plate: [], say: "Oh, that's not a throw. That's a *commute*.", sayAt: 0.3, reveal: true,
    scene: "her reaction (L1, L2): the long trip home: the speck grows as it comes back down the field; the dog, sitting by the painted return line, lies down with its chin on its paws to wait (the commute gag, muted); on 'commute' the boomerang crosses back over the line (the meter rolls 238 to 0) and the dog's head whips round to follow it" },
  { id: "b14", beats: 5, plate: [], say: "I'll never throw one. I read the *rulebook*.", sayAt: 0.1, follow: true,
    scene: "the follow line (L2): a small paper rulebook page flutters down onto the grass by the return line, the words 'must return over the line' legible at phone size, then the wind flips it away; the dog sniffs it" },
  { id: "b15", beats: 7, plate: ["space station,", "*2008*"], say: "Then one flew on the space station, and still came *back*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L12): Bayer-dither cut to a lit space-station module interior, Earth's limb glowing through a window; a small three-bladed boomerang enters from frame left, loops a tight circle of about two metres past floating cables and a drifting pen, and returns to where it entered. No astronaut face or hands (a sleeve edge at most). The meter, labelled 'metres out', climbs to 1.5 and back to 0" },
  { id: "b16", beats: 7, plate: ["it needs *air*"], say: "So much for my gravity bet. No air, though: just a *stick*.", sayAt: 0.1, reveal: true,
    scene: "her bet dies (L13, pays b3): the module's air is shown as faint drifting dust motes lit by the window; a small chalk 'gravity?' (her b3 bet) floats by and is struck through; for 0.8 s an inset shows the same boomerang in black empty space, spinning on in a straight line and never turning (the literal truth: no air, no lift, no turn). Back to the module loop" },
  { id: "b17", beats: 6, plate: [], say: "Same circle, every time. I find that *calming*.", sayAt: 0.1, leak: true,
    scene: "the leak (L10) and the seam: Bayer-dither back to the evening field; top-down, a faint glowing circle on the grass; the camera tilts down to ground level behind the dog as a new throw comes back; the kelpie sprints out again, and the last frame matches frame one (dog running away, boomerang arcing back overhead, meter at 18) within 6/255" },
  { id: "b18", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats (hook_check.py), each a different angle; BEATS[0] is the chosen one (o1).
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["this boomerang", "won't *leave*?"], say: "This dog fetches for a living. The stick fetches *itself*.", sayAt: 1.0,
    scene: "HERO REACTION (chosen): the kelpie sprinting out while the boomerang arcs back over its head" },
  { id: "o2", beats: 6, plate: ["*238* m away.", "coming back?"], say: "That speck over the far flag is on its way *home*.", sayAt: 1.0,
    scene: "NUMBER FIRST: a glinting speck beyond a 200 m flag at dusk, the painted return line in the foreground" },
  { id: "o3", beats: 6, plate: ["thrown in *orbit*.", "it returned?"], say: "Nothing up here falls the usual way, and it came back *anyway*.", sayAt: 1.0,
    scene: "SPACE: a three-armed toy looping a two-metre circle inside a space-station module, Earth in the window" },
  { id: "o4", beats: 6, plate: ["throw it *harder*.", "same circle?"], say: "Two throws, one much harder, and they land on one *ring*.", sayAt: 1.0,
    scene: "TEST: top-down, two glowing trails drawing the same circle on grass" },
  { id: "o5", beats: 6, plate: ["top arm *fast*,", "bottom slow"], say: "One stick, two speeds, at the very same *moment*.", sayAt: 1.0,
    scene: "DETAIL NOBODY SHOWS: a frozen spinning wooden V, a long arrow at its top arm and a stub at the bottom" },
  { id: "o6", beats: 6, plate: ["flat like a frisbee?", "*never*"], say: "Throw it flat and you'll be fetching it *yourself*.", sayAt: 1.0,
    scene: "WRONG WAY: a curved stick thrown flat climbs and crashes into the grass; the dog looks at the camera" },
];

export const CHOICES = {
  default: "a hand throws a boomerang across an outback sunset and catches it; a diagram with arrows and 'gyroscopic precession'; Bernoulli; a didgeridoo sting; 'it's all physics!'",
  collision: "a dog whose job is fetching / a stick that fetches itself; and a throw 238 m away that only counts if it comes back",
  ours: "the dog's head as the pointer for every turn (its head swivels with the precession, its body runs the circle); the twist that the arm isn't in the formula, chalked on the grass; and the space station killing the gravity guess. Picked over a number-first opening (o2: a speck past the 200 m flag) and the space-first opening (o3), which spends turn 2 in the hook",
  constraint: "no hands and no thrower in frame, ever; every circle counterclockwise from above; the boomerang is the only thing in the air",
  risk: "the number is a sports record, not the mechanism, so it has to arrive as the payoff of 'your arm isn't in it' (a bigger circle needs a new boomerang); and her hello is a bet she loses",
  cut: "the 427.2 m no-tail throw (Guinness does not say it came back), Hess and his thesis, hunting throwsticks that don't return, the oldest boomerangs, Bernoulli, laying over said aloud (kept in the picture only), the 15-degree tilt figure, any speed or spin figures (unsourced), the football-pitch comparison (stock), the names Schütz, Doi and Togai on screen (the caption may name Schütz and Doi)",
  signature: "the kelpie's head turning with the boomerang on 'Ask the dog'; 'Hugh Hunt at Cambridge has the formula. Your arm isn't in it.'",
};

export const CHARACTER = {
  take: "a boomerang is a pair of spinning wings that steer themselves home, and the circle belongs to the boomerang, not to the arm that threw it",
  delight: "Hunt's formula with no speed in it: you can throw as hard as you like and the circle doesn't care",
  joke: "b1 the stick fetches itself; b7 ask the dog (word to the hero, who reacts on screen); b9 your arm isn't in it; b14 she'll never throw one, she reads the rulebook; b16 no air, just a stick",
  after: "b13: a reaction, not a fact: 'Oh, that's not a throw. That's a commute.' (the dog lies down to wait); the fine print (it only counts if it comes back) is the follow line's rulebook page",
  bit: "the counter: she names who did the maths (Hugh Hunt at Cambridge, b9), once",
  wrong: "b3 bets on gravity pulling it back; b16 drops the bet on the space station's evidence",
};

// No measured takes yet: line lengths are estimated (words / wps) until the voice step writes audio/voice-durations.js.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6 };

export default {
  title: "why does a boomerang come back?",
  bpm: 120,
  voice: VOICE,
  question: "why does a boomerang come back?",
  follow: { arm: "line", line: "I'll never throw one. I read the rulebook." },
  close: { closeDur: 1.0, scale: 0.26 },
  // one dominant hue: deep evening grass green; warm low sun as the key; the varnished boomerang and the red kelpie are the warm accents
  grade: { hue: 115, pull: 0.1, keep: [18, 30], keepWidth: 24, satCap: 0.95, vibrance: 0.35, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // "metres out": the boomerang's distance from the throwing spot, always tracking the drawn boomerang. Field throws are
    // illustrative (R1, R2); the record is the ledger's 238 (L1); the station loop about 1.5 m (L12, ours from 5-8 ft).
    label: "metres out", unit: "m", start: 18, decimals: 0,
    segments: [
      { at: "b1+0", over: 3.8, from: 18, to: 3, ease: "inOut" },
      { at: "b8+0.4", over: 1.7, from: 0, to: 25, ease: "out" },
      { at: "b8+2.1", over: 1.7, from: 25, to: 0, ease: "in" },
      { at: "b9+0.2", over: 1.2, from: 0, to: 25, ease: "out" },
      { at: "b9+1.8", over: 0.9, from: 0, to: 25, ease: "out" },
      { at: "b10+1.0", over: 4.5, from: 0, to: 238, ease: "out", label: "metres out, record" },
      { at: "b13+1.5", over: 2.0, from: 238, to: 0, ease: "in" },
      { at: "b15+0.6", over: 1.2, from: 0, to: 1.5, ease: "inOut", label: "metres out, station", decimals: 1 },
      { at: "b15+1.8", over: 1.2, from: 1.5, to: 0, ease: "inOut", decimals: 1 },
      { at: "b17+1.0", over: 0.01, from: 18, to: 18, label: "metres out", decimals: 0 },
    ],
    payoffAt: "b12+0",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Guinness World Records, farthest long-distance boomerang throw (IFBA-recognised), 1999; Hugh Hunt, University of Cambridge (Plus, 1999; Naked Scientists, 2008). See research/ledger.md.",
  },
  sound: {
    // Sketch for the sound stage (the cue sheet and mix are not written yet). Code-composed music, 0 credits. A bright, bouncy bed on
    // the field; builds through the mechanism; a hit on turn 1 ("dog"); one drop under the held look so the number lands in near-silence;
    // a hush and a glassier colour on the space station; back to the field bed for the seam. Hits on Annika's stressed words.
    music: {
      style: "bounce", key: "G", mode: "major", progression: ["I", "V", "vi", "IV"], seed: 238, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 1 }, { from: "b4", energy: 2 }, { from: "b7", energy: 3 }, { from: "b9", energy: 3 },
        { from: "b10", energy: 2 }, { from: "b12", energy: 0 }, { from: "b13", energy: 3 }, { from: "b15", energy: 1 }, { from: "b17", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "itself", kind: "stab", level: -4 },
        { at: "b3", word: "back", kind: "bass" },
        { at: "b7", word: "dog", kind: "impact" },
        { at: "b8", word: "home", kind: "bass" },
        { at: "b9", word: "in", kind: "stab" },
        { at: "b13", word: "commute", kind: "impact" },
        { at: "b16", word: "stick", kind: "stab" },
      ],
      drops: [
        { at: "b11", beats: 4, tail: "cut", slam: false },
      ],
    },
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -8 },
      { at: "b1+0.5", file: "transitions/whip-swish-air-t2", level: -8 },
      { at: "b3+0.0", file: "transitions/soft-push-swell", level: -10 },
      { at: "b7+0.0", file: "transitions/whip-pan", level: -8 },
      { at: "b9+1.8", file: "transitions/whip-swish-air-t2", level: -6 },
      { at: "b11+0.0", file: "transitions/soft-push-swell", level: -12 },
      { at: "b14+0.2", file: "foley/paper-flutter", level: -8 },
      { at: "b15+0.0", file: "transitions/dive-whoosh", level: -10 },
    ],
  },
};
