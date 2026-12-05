// "why does a boomerang come back?" (eval-h03). 112 BPM, about 59 s. Annika tells the whole minute (D-049); `*word*` marks the
// word the music hits. Words on screen are keys only (the question, the live number, a few labels). Every claim is in
// research/ledger.md (L-numbers in the scene notes); "our sum" marks our arithmetic (L10).
// Constraint (brief): from b6 to b17 the camera rides the boomerang's elbow (its hub), so the lab wheels around it; the top arm is
// always screen-up. No hands, no thrower's body, no outback, no beach. The hero is a 6-gram, palm-sized yellow boomerang (L2) thrown
// by an EPFL robot arm (L1); its rival is the ice-age mammoth-tusk boomerang from a Polish cave, which never comes back (L4, L5).
// Route: frame one is the robot's gripper snapping open and the boomerang whirling away on its edge, a timer running; by about 2 s
// it has curved back to the bench (L3); four repeat flights land in the same spot (1.85 s); turn 1: the ice-age boomerang flies
// off and stays gone (coming back is built in, not given); the camera mounts the hub: each arm a wing, thrown on edge, the top arm's
// speed is throw plus spin and the bottom's throw minus spin; the guess (her bet: twice); the number (6.7x, the square hops); her
// reaction; more lift on top tries to tip it; turn 2: it spins, so the tip becomes a turn (gyroscopic precession); the answer (the
// fast arm steers it all the way home); it lies flat and floats in; the follow line; the gripper takes it back, = frame one.
// Spine: a boomerang looks like it comes back because of its bent shape, but coming back is built in (the oldest ones stay gone),
// because thrown on its edge and spinning, its top arm moves about 6.7 times faster than its bottom arm, and a spinning thing
// pushed to tip over turns instead, all the way round.
export const BEATS = [
  { id: "b1", beats: 4, plate: ["*6* grams.", "robot-thrown."], say: "A robot arm in Lausanne, and it's flinging a *boomerang*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L1, L2): a white-tile lab bench in cool mint light, an industrial robot arm (no face) at the end of its swing, its two-finger gripper already open; the yellow 85 mm boomerang leaving it on its edge, nearly upright (L7), spinning hard (separate arm frames at 12 fps, no blur smear), throwing a hard rim of light; camera low at bench height, locked; the HUD timer '0.00' beside the square starts on frame 0 and runs; at 0.5 s the boomerang crosses the frame edge and the timer is the only thing still moving (the change at 0.5 s)" },
  { id: "b2", beats: 4, plate: ["why does it come *back*?"],
    scene: "the promise paid as a picture (L3): a slow pan right follows the sound of the whirr; the boomerang re-enters from the far right already curving left and lying over, and drops onto the bench 30 cm from the arm's base; the timer stops at 1.85 on the touchdown tick" },
  { id: "b3", beats: 7, plate: ["1.85 s.", "four *times*."], say: "Annika here. Mine land in hedges; this one's home in under two *seconds*.", sayAt: 0.1,
    scene: "four repeats (L3: 1.85 ± 0.04 s over four throws): three faint ghost flights trace the same curl and land on the same scuffed tile, each with its own touchdown tick; the timer flashes 1.85 each time; on 'hedges' a tiny pencil hedge doodle appears and is wiped off (her bit, planted)" },
  { id: "b4", beats: 6, plate: ["ice age.", "*40,000* years."], say: "Carved from a mammoth tusk, found in a Polish *cave*.", sayAt: 0.1, reveal: true,
    scene: "Bayer dither from the bench to a cave mouth in cold blue-grey (L4): the ivory boomerang, a long shallow arc, lies on cave earth beside a single thumb-sized bone; raking torchlight finds the tusk grain; the meter's label swaps to 'years old' and rolls to 40,000 (round, inside 42,290-39,280 cal BP); 'one of Europe's oldest' is the ledger's strength, never 'the oldest'" },
  { id: "b5", beats: 7, plate: ["it *doesn't* come back."], say: "In test flights it flies fine. It just never comes *back*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L5, L6): a lit replica of the ivory boomerang spins out of the cave mouth into a pale sky and flies straight, dropping away to the horizon; the camera holds on the empty sky for a full second (the wait that pays nothing); a long falling whistle, no return thump" },
  { id: "b6", beats: 6, plate: ["coming back", "is *built* in."], say: "So coming back is built: each arm's a little *wing*.", sayAt: 0.1, reveal: true,
    scene: "dither back to the lab; the camera MOUNTS the yellow boomerang's elbow (the constraint starts): the boomerang fills the lower third, spinning around the lens, the lab wheeling past; one arm is sliced in a clean cross-section that shows its wing profile, flat underneath and domed on top, with thin airflow lines splitting over it (L8; the picture shows the wing, the line names it)" },
  { id: "b7", beats: 6, plate: ["thrown on its *edge*."], say: "Standing up like a wheel, never flat like a *frisbee*.", sayAt: 0.1, reveal: true,
    scene: "(L7) a quick orbit out to the side so the boomerang reads upright, like a wheel rolling through air; a ghost frisbee, flat, drifts through frame and is wiped out by the dither on 'frisbee'; the camera returns to the hub" },
  { id: "b8", beats: 7, plate: ["top: throw *+* spin.", "bottom: throw *−* spin."], say: "Up top, spin adds to your throw. Down low, it *subtracts*.", sayAt: 0.1, reveal: true,
    scene: "(L9) the hub view, the top arm screen-up at the moment it points straight up: two thin arrows draw on the top arm, a long one (the throw) and a second (the spin) laid end to end in the same direction, adding to one long bright bar; on the bottom arm the spin arrow points backwards and eats most of the throw arrow, leaving a stub; the arrows ride with the arms, re-drawn each time an arm passes the top and the bottom" },
  { id: "b9", beats: 5, plate: ["how much *faster*?"], say: "I'd bet the top's going twice as *fast*.", sayAt: 0.1, reveal: true,
    scene: "the guess: the two bars (top long, bottom stub) freeze beside the hub as two lit rods on the bench, side by side for comparison; the spin keeps going behind them" },
  { id: "b10", beats: 4, plate: [],
    scene: "the held look: no plate; three tags swing onto the rods, '2×?', '4×?', '7×?' (the options, drawn); slow push-in on the rods; the music drops out so the number lands in silence" },
  { id: "b11", beats: 6, plate: ["top arm: *6.7×* faster"], src: "fastest hand throw · epfl 2026 · our sum",
    scene: "THE NUMBER (L10): the top rod stretches to 10.4 m/s and the bottom shrinks to 1.5 m/s, both labelled in Geist Mono; the meter flips to 'top ÷ bottom, airspeed' and lands on 6.7; the square hops with the 'Whaaaat?'; the '7×?' tag fills solid, '2×?' falls off; the voice rests" },
  { id: "b12", beats: 6, plate: [], say: "Twice, I said. The top's in a whole different *wind*.", sayAt: 0.1, reveal: true,
    scene: "her reaction (corrects her b9 bet): the '2×?' tag lies on the bench; the boomerang whips past it at the hub's speed and the tag flutters over in its wake (muted, the wind gag carries it)" },
  { id: "b13", beats: 6, plate: ["faster air,", "more *lift*."], say: "So the top pushes harder, trying to tip it *over*.", sayAt: 0.1, reveal: true,
    scene: "(L11) back on the hub: the top arm's airflow lines thicken and a fat push arrow grows on it; the bottom arm's arrow stays thin; the whole boomerang starts to lean, its top falling toward the lens; the lab tilts" },
  { id: "b14", beats: 7, plate: ["but it's *spinning*."], say: "And push a spinning thing over, it swings round *instead*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L12): the lean stops halfway; on 'instead' the whole lab yaws past the lens (the boomerang's nose swings left), the bench edge sliding sideways across frame; a curved ghost line on the floor shows the path bending; the tilt became a turn" },
  { id: "b15", beats: 7, plate: ["gyroscopic *precession*"], say: "Section three of the paper. I'll be saying it at *parties*.", sayAt: 0.1, reveal: true,
    scene: "the name, after the picture (L12, L13): the camera pulls off the hub to a wide top-down view; the boomerang's spin axis drawn as a thin rod through the hub, swinging slowly round like a clock hand while the boomerang flies the start of a circle; a paper page edge with 'III-A' in its corner flutters past" },
  { id: "b16", beats: 7, plate: ["fast top arm,", "it steers *home*."], say: "Each shove to tip it just turns it a bit more, round and *home*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L14): top-down, the full flight drawn as it happens: a left-curving circle from the robot's gripper round the lab and back; the fast top arm glints on the outside of the curve every turn; the meter holds 6.7" },
  { id: "b17", beats: 7, plate: ["last metres:", "it lies *flat*."], say: "Near the end, that same push turns into lift and holds it *up*.", sayAt: 0.1, reveal: true,
    scene: "(L15) the hub view one last time: the boomerang rolls from upright to flat, the lab horizon levels out; it hangs, spinning like a rotor, sinking slowly to the bench by the robot's base; touchdown tick, the timer reads 1.85 (L3); the constraint ends as the camera lifts off the hub" },
  { id: "b18", beats: 6, plate: [], say: "Right. Off to find a field with fewer *hedges*.", sayAt: 0.1, follow: true,
    scene: "the follow line (her b3 bit paid): the robot gripper lowers and closes on the boomerang, lifts it, and swings back into the throw pose; the pencil hedge doodle from b3 pops up for one beat at frame edge and is wiped off; the camera drifts back to frame one's low, locked bench framing; the meter returns to the timer at 0.00" },
  { id: "b19", beats: 2, plate: [],
    scene: "close (overlay): frame one exactly (gripper at the end of its swing, boomerang leaving on its edge, timer at 0.00), collapsed into the square inside the loop seam; last frame = frame 0 within 6/255" },
];

// Alternative first beats, each from a different angle; BEATS[0] is the chosen one (o1). Muted first-3-s test still to run.
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["*6* grams.", "robot-thrown."], say: "A robot arm in Lausanne, and it's flinging a *boomerang*.", sayAt: 1.0,
    scene: "PROMISE PAID (chosen): the gripper opens, the boomerang whirls off on its edge and curls back to the bench inside 2 s, a timer running" },
  { id: "o2", beats: 6, plate: ["40,000 years.", "still *gone*."], say: "This one was thrown in the ice age, and it never came *back*.", sayAt: 1.0,
    scene: "RIVAL FIRST: the ivory boomerang spinning out of a cave mouth into a pale sky, flying straight away; no return" },
  { id: "o3", beats: 6, plate: ["top arm or bottom?", "which is *faster*?"], say: "Same stick, same throw, and one end is way *ahead*.", sayAt: 1.0,
    scene: "TEST: riding the hub of a spinning yellow boomerang, both arms tagged with '?' as they flash past the top and the bottom" },
  { id: "o4", beats: 6, plate: ["*6* grams.", "comes back."], say: "Lighter than a sheet of paper and a half, and it still finds its way *home*.", sayAt: 1.0,
    scene: "DETAIL: macro on the 0.6 mm-thick yellow boomerang balanced on a gripper finger before release, spinning up" },
];

export const CHOICES = {
  default: "a man (or kid) on a beach or in the outback throws a wooden boomerang, arrows show lift on a curved wing, 'gyroscopic precession' over a spinning top, the boomerang caught in the hand at the end; the bent shape credited with the return",
  collision: "an ice-age boomerang carved from mammoth tusk that flies fine and never comes back / a 6-gram cut-out a robot throws that is home in 1.85 s four times running: returning is built in, not what boomerangs do",
  ours: "the robot-lab boomerang as hero with the ice-age one as the rival (turn 1), and the camera riding the boomerang's hub so the viewer sees the top arm and the bottom arm pass the same spot at different speeds; the number is the two arm speeds as rods on the bench. Picked over the viewer's-arm lens (hands are our weak spot) and the cave-only history lens (no mechanism)",
  constraint: "the camera rides the boomerang's elbow from b6 to b17, top arm always screen-up; no hands, no thrower, no outback, no beach",
  risk: "the hero is a robot and a 6-gram cut-out, not the wooden boomerang everyone pictures, and the number is our sum from one hand throw (it would be about 2.7× on the robot's fastest throw), said on screen as 'fastest hand throw · our sum'",
  cut: "beats: Hess's 1968 field tests, the circle's size not depending on how hard you throw (unread source), a hunting-boomerang beat (no source for 'most'), a bike-wheel demo for precession; figures: 42,290-39,280 (to the ledger), 51.9 rad/s and 5.95 m/s (to the caption), the 1.22 m curvature; lines: 'boomerangs always come back, right?' (a straw man the picture already breaks), 'I'm Annika' as a cold open, 'spinning things are stubborn'",
  signature: "riding the hub as the top arm whips past and the bottom arm crawls, then the two rods on the bench: 10.4 against 1.5",
};

export const CHARACTER = {
  take: "coming back isn't something boomerangs do; it's a trick somebody builds in, and the trick is that one arm is always late",
  delight: "a 6-gram boomerang thrown by a robot arm at EPFL, back in 1.85 s give or take four hundredths, and the paper's Section III-A naming the precession (she'll say it at parties)",
  joke: "b3 her throws land in hedges; b7 never flat like a frisbee; b12 'twice, I said' and the different wind; b15 parties; b18 a field with fewer hedges",
  after: "b12: 'Twice, I said. The top's in a whole different wind.' (she owns the wrong bet, then the image)",
  bit: "the hedge: planted b3, paid b18 (once, this film only)",
};

// No voice generated yet: line lengths are estimated from wps until the voiceover dry run writes audio/voice-durations.js.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.4 };

export default {
  title: "why does a boomerang come back?",
  bpm: 112,
  voice: VOICE,
  question: "why does a boomerang come back?",
  follow: { arm: "line", line: "Right. Off to find a field with fewer hedges." },
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: lab mint (cool, clean); warm umber ink shadows (never purple); kept: the boomerang's yellow and the cave's torchlight
  grade: { hue: 162, pull: 0.1, keep: [48, 30], keepWidth: 24, satCap: 0.95, vibrance: 0.35, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // the timer for the flights (L3), the age for the rival (L4), then the airspeed ratio (L10, our sum), back to the timer for the loop
    label: "in the air, s", unit: "", start: 0, decimals: 2,
    segments: [
      { at: "b1+0", over: 3.95, from: 0, to: 1.85, ease: "linear", label: "in the air, s", decimals: 2 },
      { at: "b4+0.3", over: 1.2, from: 0, to: 40000, ease: "out", label: "years old", decimals: 0 },
      { at: "b8+0.4", over: 0.01, from: 1, to: 1, label: "top ÷ bottom, airspeed", decimals: 1 },
      { at: "b11+0.2", over: 1.0, from: 1, to: 6.7, ease: "out", label: "top ÷ bottom, airspeed", decimals: 1 },
      { at: "b18+2.0", over: 0.01, from: 0, to: 0, label: "in the air, s", decimals: 2 },
    ],
    payoffAt: "b11+1.2",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Liu, Jones & Billard (EPFL), Robotic Boomerang Throwing via Model-Based Release Design, arXiv:2610.10472 (2026), Sec. III-A, IV-A, IV-C, Table I; Talamo et al., PLoS One 20(6): e0324911 (2025); Australian Museum, The returning boomerang: how it flies. See research/ledger.md.",
    instagram: { caption: "why does a boomerang come back?\nthrown on its edge and spinning, its top arm moves through the air about 6.7 times faster than its bottom arm (epfl's fastest hand throw: 5.95 m/s and 51.9 rad/s, our sum). that arm pushes harder and tries to tip it over, but a spinning thing turns instead, so it curves all the way home. the ice-age mammoth-tusk boomerang from a polish cave? it flies fine and stays gone.\nsources: liu, jones & billard, epfl 2026; talamo et al., plos one 2025", hashtags: ["boomerang", "physics", "science", "howthingswork"] },
    tiktok: { caption: "why does a boomerang come back? the top arm moves about 6.7x faster than the bottom one (our sum from epfl's 2026 throws), and a spinning thing pushed to tip turns instead. sources: epfl 2026, plos one 2025", hashtags: ["boomerang", "physics", "learnontiktok", "science"] },
    youtube: { title: "why does a boomerang come back?", description: "why does a boomerang come back? thrown on its edge and spinning, its top arm moves through the air faster than its bottom arm: about 6.7 times faster on epfl's fastest hand throw (5.95 m/s, 51.9 rad/s, 85 mm radius; our sum). more lift on top tries to tip it over; because it spins, the tip becomes a turn (gyroscopic precession), and it curves home. not every boomerang returns: a mammoth-tusk one from obłazowa cave, about 40,000 years old, flies as a non-returning boomerang.\nsources: liu, jones & billard, arXiv:2610.10472 (2026); talamo et al., plos one 20(6) e0324911 (2025); australian museum.", hashtags: ["boomerang", "physics", "science"] },
  },
  sound: {
    // Sound plan (draft, nothing generated). Music is code-composed (0 credits): a light plucked groove with a whirring shaker that
    // follows the spin; two drops only: b5 (the rival flies off, the bed thins to wind and a falling whistle) and b10 (silence under
    // the options so the number lands); hits on Annika's stressed words; the loop closes on the frame-one bar.
    music: {
      style: "pluck", key: "E", mode: "mixolydian", progression: ["I", "VII", "IV", "I"], seed: 2680, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b4", energy: 1 }, { from: "b6", energy: 2 }, { from: "b8", energy: 3 }, { from: "b9", energy: 2 },
        { from: "b11", energy: 0 }, { from: "b12", energy: 2 }, { from: "b14", energy: 3 }, { from: "b16", energy: 4 }, { from: "b17", energy: 2 },
        { from: "b18", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "boomerang", kind: "stab", level: -4 },
        { at: "b3", word: "seconds", kind: "bass" },
        { at: "b5", word: "back", kind: "impact" },       // turn 1, into the empty sky
        { at: "b6", word: "wing", kind: "stab" },
        { at: "b8", word: "subtracts", kind: "bass" },
        { at: "b12", word: "wind", kind: "stab" },
        { at: "b14", word: "instead", kind: "impact" },   // turn 2: the lab yaws
        { at: "b15", word: "parties", kind: "stab", level: -4 },
        { at: "b16", word: "home", kind: "impact" },      // the answer
      ],
      drops: [
        { at: "b5+0.3", beats: 5, tail: "filter", slam: false },
        { at: "b10+0.2", beats: 4, tail: "cut", slam: false },
      ],
    },
    sfx: [
      { at: 0.0, file: "ui/soft-blip", level: -8 },                       // frame one
      { at: "b1+0.0", file: "foley/tin-pointer-ruler-click-t1", level: -6 }, // the gripper snaps open
      { at: "b2+1.9", file: "foley/dial-needle-tick-t1", level: -3 },      // touchdown, timer stops
      ...[0.9, 1.9, 2.9].map((d) => ({ at: `b3+${d}`, file: "foley/dial-needle-tick-t1", level: -8 })), // the ghost landings
      { at: "b4+0.0", file: "transitions/soft-push-swell", level: -12 },   // dither to the cave
      { at: "b5+0.2", file: "transitions/whip-swish-air-t2", level: -6 },  // the ivory one leaves
      { at: "b6+0.0", file: "transitions/whip-pan", level: -10 },          // camera mounts the hub
      { at: "b8+0.4", file: "foley/nib-underline-stroke-t1", level: -7 },  // the arrows draw
      { at: "b9+0.3", file: "foley/weight-pan-clink-t1", level: -9 },      // the rods set down
      { at: "b10+0.1", file: "foley/tin-seesaw-creak-t1", level: -10 },    // the option tags swing in
      { at: "b11+0.0", file: "ui/tick-lamp-tink-t1", level: -10 },         // the number's plate
      { at: "b12+0.8", file: "foley/paper-flutter", level: -6 },           // the 2x? tag flips over
      { at: "b14+1.2", file: "transitions/whip-swish-air-t2", level: -6 }, // the yaw
      { at: "b15+1.5", file: "foley/paper-flutter", level: -8 },           // the III-A page
      { at: "b17+2.6", file: "foley/dial-needle-tick-t1", level: -3 },     // the soft landing
      { at: "b18+0.3", file: "foley/tin-pointer-ruler-click-t2", level: -6 }, // the gripper closes
    ],
  },
};
