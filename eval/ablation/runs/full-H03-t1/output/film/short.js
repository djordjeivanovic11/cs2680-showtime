// "why does a boomerang come back?" (eval-h03): the beat sheet. 118 BPM. Annika tells the whole minute (D-049, about 140 words);
// `*word*` marks the word the music hits. Words on screen are keys only (the question, the number, a few labels). Every claim is in
// research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic.
// Constraint (brief): one throw, slowed, and the boomerang is in every frame. No thrower, no hands, no face: the camera is the thrower's
// eye, and it only ever leaves that spot by rising straight up over it. The hero is a four-arm cross boomerang (Hunt's model is for a
// cross shape, L9, L15) with a thin drawn streamer at each tip showing the air that tip meets (a diagram, not real ribbons, L10).
// World: a frosted football pitch at dawn, white lines, low sun, long shadows, breath-thin mist; one dominant hue, frost mint.
// Route: frame one is the boomerang already leaving the lens, spinning, its top streamer trailing back and its bottom streamer pointing
// forward (the mystery, unexplained until b12); the throw is nearly upright (b2); the arms are wings (b3); top fast, bottom slow (b4);
// the top pushes harder (b5); turn 1, it steers instead of tipping (b6) and the name (b7); the circle overhead, its shadow on the frost
// (b8); the guess (b9-b10); 1.41x (b11, the square hops, the voice rests); "Root two. Deeply untidy." and the backwards tip pays frame
// one (b12); the answer (b13); turn 2, throw it harder: same circle (b14-b16); Hunt's one page (b17); it comes home into the lens, and
// the return is the loop (b18-b19).
// Spine: a boomerang looks shaped to curve home, but it is a spinning pair of wings thrown upright, because the top arm meets throw plus
// spin and pushes harder, and the spin turns that push a quarter-turn later into a steady left turn; the tips spin at root two times the
// throw, so the bottom tip flies backwards, and a harder throw flies the same circle.
export const BEATS = [
  { id: "b1", beats: 7, plate: ["this *boomerang* comes back.", "who steers it?"], say: "Watch the ribbons. They disagree about the *wind*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L8, L10, L15): the camera at the thrower's eye height on a frosted football pitch at dawn, the halfway line running away from us; a four-arm cross boomerang already 2 m out and leaving the lens, spinning (separate arms stepped at 12 fps, no blur disc), nearly upright, its frost-mint paint catching the low sun as a rim; a thin paper-white streamer on each tip: the one passing the TOP trails straight back toward us, the one passing the BOTTOM points forward, away from us (they visibly disagree on frame one, nothing says why); its long shadow sweeps the frost; the flight clock '0.0' big beside the square; small type 'slowed' from 0.25 s (reconstruction label, L8). At 0.5 s the boomerang crosses the halfway line and the frost glitters along it (the first change; a sparkle tick); at about 2 s the camera tilts up 5 degrees to keep it framed against the pale sky (the second change). No hand, no arm, no thrower's shadow" },
  { id: "b2", beats: 7, plate: ["thrown nearly *upright*."], say: "I'd have thrown it flat, like a frisbee. Into a *hedge*.", sayAt: 0.1, reveal: true,
    scene: "L1: the camera holds at the thrower's spot; for 1 s a pencil-thin paper-white ghost of the same cross boomerang lies flat and skids away low to the left into the hedge at the pitch's edge (her bet, drawn; it vanishes in a puff of frost); the real one, upright, keeps climbing away to the right of the centre circle; a small angle tick draws itself against its tilt (no degrees written: the museum gives none, L1)" },
  { id: "b3", beats: 4, plate: ["each arm is a *wing*."],
    scene: "L2: a snap push-in; one arm passes the top and a dithered x-ray slice cuts through it: a convex top, a flatter underside (S2 'convex surface'); the cut-away holds for one spin, then closes; no voice (the picture and plate carry it)" },
  { id: "b4", beats: 6, plate: ["top: throw *+* spin", "bottom: throw *−* spin"],
    scene: "L3, the literal velocities: at the moment one arm is straight up and its opposite straight down, two paper-white speed arrows draw from the tips: the top arrow long (forward speed plus spin), the bottom arrow short (forward speed minus spin), with a middle arrow at the hub for the throw alone; the streamers agree with the arrows (top trailing hard); line 2 arrives 0.4 s before the bottom arrow shrinks; no voice" },
  { id: "b5", beats: 7, plate: ["top arm pushes *harder*."], say: "So the top keeps trying to tip it over *sideways*.", sayAt: 0.1, reveal: true,
    scene: "L4: the arrows fade into two push arrows sideways (perpendicular to the boomerang's face): a fat one at the top, a thin one at the bottom; a dotted ghost of the boomerang starts to roll over sideways, top-first (what an uneven push would do to a thing that isn't spinning), and is snapped back at 'sideways' with a frost puff; the real one never tips" },
  { id: "b6", beats: 6, plate: ["it *steers* instead."], say: "But spinning things answer a push a quarter-turn *late*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L5): the fat push arrow at the top rides round with the spin a quarter-turn (90 degrees, drawn as a short curved pencil arc from the top to the front), and where it lands the boomerang's nose swings left: its path bends; the camera pans left with it on the 'late' hit (the first camera move with a reason: follow); the white touchline swings through frame" },
  { id: "b7", beats: 8, plate: ["gyroscopic *precession*"], say: "The shove goes in at the top and comes out as a *turn*.", sayAt: 0.1, reveal: true,
    scene: "L6, L7, the name after the thing has been seen working: the boomerang curving left in a slow arc against the sky, the 90-degree arc mark redrawn once per spin at the top tip (a quiet repeated tick); the line says the literal mechanism with none of the plate's words; the streamers keep disagreeing (planted, still unexplained)" },
  { id: "b8", beats: 6, plate: ["turning left for *8* s"], say: "Nudge after nudge, until it's facing you *again*.", sayAt: 0.1, reveal: true,
    scene: "L8: the camera rises straight up from the thrower's spot (the one crane, a reveal) until the pitch is a map below: the boomerang's shadow on the frost has traced most of a circle, left-handed, from our spot round past the centre circle and back toward it, a thin melt-line in the frost behind the shadow; the thrower's spot is just an X scuffed in the frost (no person); the flight clock passes 4 s" },
  { id: "b9", beats: 8, plate: ["tips spin how *fast*?"], say: "My bet: exactly as fast as it flies. Very *tidy*.", sayAt: 0.1, reveal: true,
    scene: "the guess (basis: b4's arrows): overhead still; the hub arrow (the throw) and one tip's spin arrow draw side by side; three pencil tags hang off the spin arrow: 'slower?', 'the same?', 'faster?'; at 'tidy' the 'the same?' tag fills paper-white (her pick), the spin arrow snapping to exactly the hub arrow's length" },
  { id: "b10", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; the camera drops back to the thrower's eye on one downbeat; the boomerang, now coming back toward us, grows; the music cuts out under it so the number lands in silence" },
  { id: "b11", beats: 6, plate: ["*1.41*× the throw"], src: "hugh hunt, cambridge, 2001",
    scene: "THE NUMBER (L9): the spin arrow grows past the hub arrow to 1.41 times its length with a ruler-click; 'the same?' tag is struck through; the meter flips to 1.41 under the label '√2: tip spin ÷ throw' and the square hops ('Whaaaat?'); the boomerang keeps coming, the voice rests; the arrows are drawn on the real boomerang (never on a blank card)" },
  { id: "b12", beats: 7, plate: [], say: "Root two. Deeply untidy. So the bottom tip flies *backwards*.", sayAt: 0.1, reveal: true,
    scene: "her reaction and the payoff of frame one (L10, ours): at the bottom tip, its arrow (throw minus spin) shrinks through zero and flips to point BACKWARDS, short; the bottom streamer, pointing forward since frame one, is circled once in pencil; the meter rolls 1.41 to -0.41 under 'bottom tip ÷ throw (ours)' on 'backwards'; the top streamer still trails hard" },
  { id: "b13", beats: 10, plate: ["fast top arm,", "*turned* by the spin"], say: "Faster air up top pushes harder, and the spin bends that push into a circle *home*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L11): the camera at the thrower's eye; the boomerang, half a lap from home, lies a little flatter as it nears; the fat push arrow at the top rides its 90-degree arc once more and the pale melt-line in the frost (seen from above in b8) is visible on the ground now from eye level, curving round to our feet; line 2 of the plate lands with the arc; the flight clock resumes at about 5 s" },
  { id: "b14", beats: 7, plate: ["throw it *harder*?"], say: "So throw it harder and it goes *farther*, right?", sayAt: 0.1, turn: true,
    scene: "turn 2 (L12): a second, pencil-white ghost boomerang launches from the lens beside the real one, visibly faster (twice the speed lines, a higher whistle); the camera rises again straight up over the X (the same crane, so the circles compare); the real boomerang keeps its course" },
  { id: "b15", beats: 5, plate: ["same *circle*."], say: "Nope. Same circle, quicker *lap*.", sayAt: 0.1, reveal: true,
    scene: "L12: overhead, the fast ghost's shadow laps the frost on EXACTLY the melt-line circle, catching up with and passing the real boomerang's shadow (quicker lap: ours, eq. 3), then dissolves; the two traced circles lie one on the other, a single line" },
  { id: "b16", beats: 8, plate: ["the *boomerang* picks the size"], say: "Its own weight and wings set the circle. Your arm gets no *vote*.", sayAt: 0.1, reveal: true,
    scene: "L13: overhead still; the boomerang's shadow passes over the centre circle; a small pencil tag hangs from the hub 'weight + wings' (eq. 7: J and CL); at 'vote' a pencil arrow from the X (the thrower's spot) to the circle is drawn and crossed out with one stroke (the sound gag: a tiny buzzer-less pencil scratch)" },
  { id: "b17", beats: 8, plate: [], src: "hunt 2001, eq. 7", say: "That's Hugh Hunt's tidy model from Cambridge. The proof fits on one *page*.", sayAt: 0.1,
    scene: "her nerd footnote and the concession (L14): the camera descends back to the thrower's eye; all the pencil (arrows, tags, the ghost, the struck-out vote) gathers into one sheet of paper with seven tiny equations on it that flutters down onto the frost at our feet and is frozen in, 'eq. 7' circled; the real boomerang is a few metres out, coming home, upright again" },
  { id: "b18", beats: 5, plate: [],
    scene: "the return (no voice, no plate): the boomerang flies straight at the lens, spinning, streamers flapping (top back, bottom forward, as on frame one), the low sun flaring through the arms; the frost sheet blows away; the flight clock reaches 8.0 (L8) and on the seam resets to 0.0; at the lens the arms fill the frame and the camera's frame one is restored by a match cut on the spin phase: the boomerang LEAVING the lens at 2 m (last frame = frame 0 within 6/255)" },
  { id: "b19", beats: 2, plate: [], scene: "close (overlay): frame one exactly (the boomerang leaving at 2 m, streamers disagreeing, clock 0.0), collapsed into the square inside the loop seam" },
];

// Ten alternative first beats (hook_check.py), each from a different angle; BEATS[0] is the chosen one (o1, the mystery shown).
// Muted animatic test to run before lock: o1 against o4 (the sky full of returning boomerangs) and o6 (the X in the frost).
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["this *boomerang* comes back.", "who steers it?"], say: "Watch the ribbons. They disagree about the *wind*.", sayAt: 1.0,
    scene: "MYSTERY SHOWN (chosen): the cross boomerang leaving the lens over a frosted pitch at dawn, its top streamer trailing back and its bottom streamer pointing forward" },
  { id: "o2", beats: 7, plate: ["a *boomerang* tip", "flying backwards?"], say: "One tip of this thing is going the wrong way, the whole *flight*.", sayAt: 1.0,
    scene: "CLAIM UP FRONT: extreme close-up on one tip as it swings through the bottom of the spin, its streamer flipping forward, frost sky behind" },
  { id: "o3", beats: 7, plate: ["throw a *boomerang* harder.", "same circle?"], say: "Arm like a cannon, and it comes back on exactly the same *line*.", sayAt: 1.0,
    scene: "TURN 2 FIRST: overhead, two shadows on the frost, one fast, one slow, lapping one melt-line circle" },
  { id: "o4", beats: 7, plate: ["every *boomerang*", "turns left?"], say: "Right-handed throws, all of them, curling the same *way*.", sayAt: 1.0,
    scene: "SPECTACLE: a dawn sky over the pitch with a dozen cross boomerangs mid-flight, every one curving left like a flock (runner-up for the muted test)" },
  { id: "o5", beats: 7, plate: ["*boomerang* tips: 1.41×", "the throw. why?"], say: "The wrist flick has a number, and it's not a tidy *one*.", sayAt: 1.0,
    scene: "NUMBER FIRST: a spin arrow and a throw arrow drawn on a spinning boomerang, the spin arrow longer, '1.41' ticking beside it" },
  { id: "o6", beats: 7, plate: ["a *boomerang's* shadow.", "where's it going?"], say: "Nobody's here, but the frost remembers where it *went*.", sayAt: 1.0,
    scene: "OBJECT'S TRACE: straight down on a frosted pitch, a melt-line circle being drawn by a passing shadow toward a scuffed X (runner-up)" },
  { id: "o7", beats: 7, plate: ["a *boomerang*, thrown upright.", "why upright?"], say: "Everyone's first throw is flat. Everyone's first throw lands in a *hedge*.", sayAt: 1.0,
    scene: "SOMEONE'S MISTAKE: a pencil ghost boomerang skids flat into a hedge while the real one climbs upright beside it" },
  { id: "o8", beats: 7, plate: ["a *boomerang* is", "two wings?"], say: "Slice an arm open and there's a little aeroplane in *there*.", sayAt: 1.0,
    scene: "DETAIL NOBODY SHOWS: an x-ray slice through a spinning arm showing the wing section, the low sun through it" },
  { id: "o9", beats: 7, plate: ["push a spinning *boomerang*.", "where'd it go?"], say: "You shove the top, and the whole thing turns *left*.", sayAt: 1.0,
    scene: "THE MECHANISM AS A TRICK: a fat push arrow at the top of a spinning boomerang riding a quarter-turn round before the boomerang swerves" },
  { id: "o10", beats: 7, plate: ["*boomerang*: 8 seconds.", "how is it back?"], say: "Eight seconds out, round, and back to the exact same *spot*.", sayAt: 1.0,
    scene: "THE VIEWER'S SPOT: the camera at the thrower's eye as a boomerang comes straight at the lens, the flight clock at 7.6" },
];

export const CHOICES = {
  default: "an outback sunset, a thrower's arm and a banana-shaped boomerang; a lift diagram with red arrows; 'it's a spinning wing' and 'gyroscopic precession' as the payoff word; a caught boomerang; no number, or the 427 m record as trivia",
  collision: "a boomerang flies forward / one tip of it is flying backwards; and you throw it / your arm doesn't decide where it goes",
  ours: "the flight seen from the thrower's eye with nobody there: a four-arm cross boomerang (the shape Hunt's √2 is worked out for) with a drawn streamer on each tip that disagree from frame one, paid only at 35 s by root two; turn 2 drawn as a faster ghost lapping the same melt-line circle in the frost. Picked over the record-throw lens (427.2 m is trivia, not the why) and the flock-of-boomerangs spectacle (o4, kept as the muted-test runner-up)",
  constraint: "one throw, slowed, and the boomerang in every frame; no thrower, no hands, no face; the camera leaves the thrower's spot only by rising straight up over it",
  risk: "the payoff is a square root; the strangest fact (a tip flying backwards) is on screen from frame one with no word about it until b12; and the narrator's bet is wrong on screen ('Very tidy.' then 'Deeply untidy.')",
  cut: "beats: the 1838 Dublin magazine author, the 427.2 m Guinness throw, hunting boomerangs that don't return, the lie-down-and-climb at the end of the flight, a catch; figures: 15 m height, Maughmer's 15 degrees, the 0.41 written as a plate (meter only), 2.41 for the top tip; lines: a b3 line about the wing shape ('curved on top, flat underneath'), a rolling-coin comparison (no source), every follow line (this film runs the 'none' arm)",
  signature: "the two tip streamers pointing opposite ways; 'Root two. Deeply untidy.'; 'your arm gets no vote'",
};

export const CHARACTER = {
  take: "the thing that comes back has one tip flying backwards the whole way, and the arm that throws it gets no say in where it goes",
  delight: "the wrist flick has an exact number, root two, and Hugh Hunt fits the whole proof on one page (L14)",
  joke: "b1 the ribbons disagree about the wind; b2 the frisbee bet into a hedge; b12 'Deeply untidy.' after her 'Very tidy.' bet; b16 your arm gets no vote; b17 the proof fits on one page",
  after: "b12: a correction of her own b9 bet, said as a verdict on the number's manners ('Root two. Deeply untidy.'), then the consequence, never the number read back",
  bit: "none (no recurring bit; the tidy/untidy pair is this film's own setup and payoff); b13 is the plain answer line",
};

// No measured voice yet (no audio generated): the planner estimates line lengths from wps. Annika's default voice, normal speed.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.2, speed: 1.0 };

export default {
  title: "why does a boomerang come back?",
  bpm: 118,
  voice: VOICE,
  question: "why does a boomerang come back?",
  // the follow test (D-062): this film runs the 'none' arm (gimli-glider, the last film, ran 'line')
  follow: { arm: "none" },
  close: { closeDur: 1.02, scale: 0.26 },
  // one dominant hue: frost mint (dawn frost on grass under a pale sky); warm umber ink shadows; kept: the low sun's small amber flare
  grade: { hue: 160, pull: 0.1, keep: [36], keepWidth: 20, satCap: 0.9, vibrance: 0.3, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // a flight clock for one typical ~8 s flight, slowed (L8), interrupted by the ratio (L9) and its consequence (L10, ours), then
    // resumed to 8.0 at the return; it resets to 0.0 on the loop seam. The 'over' values are estimates at 118 BPM (0.508 s a beat)
    // until the voice is measured; re-time them from audio/timing.json.
    label: "flight time, s (slowed)", unit: "", start: 0, decimals: 1,
    segments: [
      { at: "b1+0", over: 33.0, from: 0, to: 4.2, label: "flight time, s (slowed)", decimals: 1 },
      { at: "b11+0.4", over: 0.01, from: 1.41, to: 1.41, label: "√2: tip spin ÷ throw", decimals: 2 },
      { at: "b12+2.4", over: 0.6, from: 1.41, to: -0.41, ease: "inOut", label: "bottom tip ÷ throw (ours)", decimals: 2 },
      { at: "b13+0", over: 22.9, from: 5.1, to: 8.0, label: "flight time, s (slowed)", decimals: 1 },
      { at: "b19+0", over: 0.01, from: 0, to: 0, label: "flight time, s (slowed)", decimals: 1 },
    ],
    payoffAt: "b11+0.4",
  },
  cover: { at: 1.4 },
  publish: {
    source: "Hugh Hunt, 'Boomerang Theory', University of Cambridge, 2001 (eq. 7, eq. 8); Australian Museum (Stan Florek, 2023); Penn State News, 2008 (Mark Maughmer). See research/ledger.md.",
  },
  sound: {
    // Sound plan only (nothing generated; no credits). Music code-composed. Arc: a crisp, airy dawn bed with a soft pulse from frame one
    // (b1-b2), building through the mechanism (b3-b7, an impact on turn 1 at 'late'), a lift for the crane (b8), ticking tension under
    // the guess (b9), a hard cut so the number lands in silence (b10-b11, the brand thunk and 'Whaaaat?' are the slam), back with a wry
    // pluck on 'untidy' (b12), confident for the answer (b13), a hush then a hit for turn 2 (b14-b15), and the frame-one bed again for
    // the return (b18-b19) so the loop closes on the same sound. One deliberate drop (b10). Hits on Annika's stressed words.
    music: {
      style: "pluck", key: "E", mode: "lydian", progression: ["I", "II", "vii", "I"], seed: 2680, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 1 }, { from: "b3", energy: 2 }, { from: "b6", energy: 3 }, { from: "b8", energy: 2 }, { from: "b9", energy: 2 },
        { from: "b11", energy: 0 }, { from: "b12", energy: 1 }, { from: "b13", energy: 3 }, { from: "b14", energy: 1 }, { from: "b15", energy: 3 },
        { from: "b17", energy: 2 }, { from: "b18", energy: 1 },
      ],
      hits: [
        { at: "b1", word: "wind", kind: "stab", level: -4 },
        { at: "b2", word: "hedge", kind: "stab" },
        { at: "b6", word: "late", kind: "impact" },     // turn 1
        { at: "b7", word: "turn", kind: "bass" },
        { at: "b12", word: "backwards", kind: "stab" },
        { at: "b13", word: "home", kind: "impact" },     // the answer
        { at: "b15", word: "lap", kind: "impact" },      // turn 2 lands
        { at: "b16", word: "vote", kind: "stab" },
      ],
      drops: [
        { at: "b10", beats: 3, tail: "cut", slam: false }, // silent until b11, the number's plate
      ],
    },
    // Spot cues to source at the sound stage (library names to be matched then; none chosen or generated now).
    sfx: [],
  },
};
