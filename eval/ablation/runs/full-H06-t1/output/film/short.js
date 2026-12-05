// "traffic jam, no cause?" (eval-h06): why do traffic jams appear out of nowhere? 112 BPM. Annika tells the whole minute (D-049);
// `*word*` marks the word the music hits. Words on screen are keys only: the question, the live number, a few labels. Every claim
// is in research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic or inference, "reconstruction" our drawing
// of an event the sources describe only in general.
// Constraint (brief): the camera never travels with a car. At frame one it waits on one empty stretch of tarmac with '230 m'
// painted on it (L4); once the jam exists the camera moves only at the jam's speed, backward (L9). Brake-light red is the only
// event colour; the world is a pale concrete pad, a painted white circle and a spring-green grass infield; no hands.
// Route: brake lights flick on over an empty road (b1-b2); the whole circle, nothing in it (b3, the wrong idea: a crash up front);
// the one rule (b4); a tiny wobble (b5) copied harder (b6); a car stops dead on the painted patch where the camera was waiting (b7);
// turn 1: the jam drives backward and the camera rides with it (b8); the culprit, across the infield, innocent (b9); the literal
// mechanism (b10); the guess (b11-b12); 22 cars (b13, the square hops); her reaction while the culprit meets its own jam (b14);
// the answer, with the paper's title painted on the road (b15); turn 2: one calm car in a 260 m ring of 21 (b17) and the waves die out (b18); the close
// line while the first ring dithers back to its start (b19), frame one (b20).
// Spine: a jam out of nowhere looks like something blocked the road, but nothing did, because when cars are packed tight one
// driver's small slowdown is copied a bit harder by each driver behind until somebody stops, and that stop drives backward.
export const BEATS = [
  { id: "b1", beats: 4, plate: ["traffic jam,", "no *cause*?"], say: "Nothing's in the road. Watch the *red*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L1, L4, L6): camera low and still over an empty stretch of pale concrete with '230 m' painted in white beside the lane line; the painted circle's curve runs across the frame, grass infield behind; evenly spaced cars (white hatchback, blue estate, red saloon...) roll left to right through the frame at a steady pace; the meter reads 30 beside the square; the HUD 'obstacles: 0' drawn small on the tarmac. At 0.5 s the car crossing the patch flicks its brake lights on (the change), then off; nothing is in the road. Frame one and the loop frame have no brake light lit" },
  { id: "b2", beats: 4, plate: ["traffic jam,", "no *cause*?"],
    scene: "the hook's held line: the car behind it lights up a touch brighter and longer (L7, reconstruction), its nose dipping; the camera does not move; the meter dips 30 to 27 (reconstruction, labelled in the scene notes only)" },
  { id: "b3", beats: 6, plate: ["nothing *ahead*."], say: "I'm Annika, and I'd bet on a crash up front. Circles don't have *one*.", sayAt: 0.1, reveal: true,
    scene: "the wrong idea broken by the picture (L1): the camera cranes straight up, staying centred over the painted '230 m' patch (it never travels with a car), until the whole circle reads: 22 cars evenly spread round a painted ring on a bare concrete pad, the grass infield, no cone, no crash, no light, no junction; the lit brake lights have faded; on 'front' the circle turns slowly under the camera so there is visibly no front" },
  { id: "b4", beats: 6, plate: ["one rule: *30* km/h"], say: "Japan, 2008. Yuki Sugiyama's team paints a *circle*.", sayAt: 0.1, reveal: true,
    scene: "the set-up (L2, L5, L6): still high over the ring; small lit drivers visible through each windscreen (faces, no hands shown), all moving together; a thin white tally of '22' is NOT shown yet (the number waits); the line names who, the plate names the rule; the meter holds 30" },
  { id: "b5", beats: 6, plate: ["a tiny *wobble*"], say: "Then someone drifts a hair slow. Barely *braking*.", sayAt: 0.1, reveal: true,
    scene: "the trigger (L7, L8, reconstruction): the camera drops back down to the '230 m' patch; across the infield the hero, a small white hatchback with a driver in round glasses, eases off by a hair, its brake lights a faint glow; the gap in front of the car behind it shrinks a little; the music's pulse itself hesitates for half a beat (the sound gag)" },
  { id: "b6", beats: 6, plate: ["copied, and *bigger*"], say: "The car behind overdoes it. The next overdoes the *overdoing*.", sayAt: 0.1, reveal: true,
    scene: "the growth (L8, reconstruction): car after car coming round toward the camera's patch lights up, each glow brighter and longer than the last, noses dipping deeper; the music's hesitation repeats a little longer each time; the meter falls 27 to 12 as the cars reach the patch" },
  { id: "b7", beats: 4, plate: [],
    scene: "the jam arrives where the camera has been waiting since frame one (L7 'brief standstills'): a blue estate stops dead on the painted '230 m', brake lights full; the car behind stops behind it; a small tyre squeak, then quiet; the meter hits 0; 'obstacles: 0' on the tarmac pulses once beside it. No voice: the stop carries it" },
  { id: "b8", beats: 6, plate: ["the jam drives *backward*"], say: "My favourite bit: everyone drives forward, and look which way *it* goes.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L9): the camera starts to truck right to left at the jam's speed, holding the knot of red brake lights centre frame; cars leave the front of the knot (lights off, speeding up, exiting left to right) and new cars arrive at its back and light up; the painted '230 m' slides away to the right, so the viewer sees the jam travel against the traffic; the meter stays 0 (the cars in the knot)" },
  { id: "b9", beats: 5, plate: ["started it? long *gone*."], say: "Whoever started it is out the front, looking *innocent*.", sayAt: 0.1, reveal: true,
    scene: "the culprit (L12 ours, reconstruction): the camera keeps riding with the jam; across the grass infield, on the far side of the ring, the white hatchback cruises at full speed, its driver in round glasses nodding along, oblivious; a tiny drawn arrow from the hatchback back to the knot fades in and out (the only diagram)" },
  { id: "b10", beats: 5, plate: ["the gaps were too *small*"], say: "Packed this tight, nobody has room to soak up a wobble, so each driver passes it back *bigger*.", sayAt: 0.1, reveal: true,
    scene: "the literal mechanism, no metaphor (L8): still riding with the jam, a short lit bracket appears between two bumpers at the knot's back edge and shrinks as the rear car closes up and brakes; then one bracket further back shrinks faster; the plate names it; the bracket is the picture of 'too close'" },
  { id: "b11", beats: 5, plate: ["how many cars", "does that *take*?"], say: "I'd have said a whole motorway's worth. What's *yours*?", sayAt: 0.1, reveal: true,
    scene: "the guess: the camera cranes up again over the jam until the whole ring reads, the knot of red visible on one side; three option tags swing in over the grass infield: '22?', '200?', '2,000?'; the meter label changes to 'cars on the circle' and reads '?'" },
  { id: "b12", beats: 3, plate: [],
    scene: "a breath to guess: no words; the ring drifts closer; music cut on 'yours', so the count happens in quiet" },
  { id: "b13", beats: 6, plate: ["*22* cars."], src: "sugiyama et al., new j. phys., 2008",
    scene: "THE NUMBER (L3, L4): each car's roof flicks white in turn round the ring as the meter counts 1 to 22; the '22?' tag fills solid, the others fall away; '230 m' painted on the tarmac is legible beside the ring; brand hop and 'Whaaaat?' as fixed; Annika silent" },
  { id: "b14", beats: 5, plate: [], say: "A car park with *ambitions*.", sayAt: 0.1, reveal: true,
    scene: "her reaction, and the hero's (L12 ours): the camera drops to the jam's back edge; the white hatchback has come all the way round and rolls up behind the jam it started; its brake lights come on; through the windscreen the driver's eyebrows go up behind the round glasses. The stop lands on 'ambitions'" },
  { id: "b15", beats: 5, plate: ["no bottleneck *needed*."], say: "A jam from nowhere is one small slowdown, copied harder by every driver *behind*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L8, L11): the camera rides with the jam once more, a slow pull back so the knot and the cars streaming through it both read; as it passes, the paper's real title, 'traffic jams without bottlenecks' (S1), is painted on the concrete beside the ring like a road marking (the nerd footnote lives in the picture; the source cue stays on); the answer line is said plainly, no joke" },
  { id: "b17", beats: 5, plate: ["one *calm* car in 21"], plateAt: 0.4, say: "Later, a US team added one self-driving car that held a steady *gap*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L13, L17): Bayer dither to a NEW ring (new actor ids, a different pad, '260 m' painted beside the lane); 21 cars, a stop-and-go knot already rolling round; one car marked only by a small roof sensor dome (no make or model claimed); the camera rides with the knot as before; the gap in front of the sensor car stays open, its lights stay off" },
  { id: "b18", beats: 5, plate: ["the waves die *out*."], say: "A trained human? Most of the *way*.", sayAt: 0.1, reveal: true,
    scene: "the result (L14, L15, L16): the knot reaches the sensor car and does not pass it on; behind it the brake lights stop flashing, car by car, until the ring flows evenly; the camera, which only moves at the jam's speed, slows to a stop with it, a calm ring under a still camera; no figures on screen" },
  { id: "b19", beats: 4, plate: [], say: "So leave the gap. Be nobody's 'out of *nowhere*'.", sayAt: 0.1, reveal: true, leak: true,
    scene: "her sincere line over the return to the start (L6): Bayer dither back to the first ring at the start of its run, evenly spaced, all moving at 30 (L6); the camera settles low over the painted '230 m' patch exactly as in frame one; the meter returns to 30 with the label 'speed, km/h'; no brake light lit; last frame = frame 0 within 6/255" },
  { id: "b20", beats: 2, plate: [], scene: "the collapse (brand overlay): the empty '230 m' patch, traffic flowing, folds into the square; the next frame is b1's first" },
];

// Alternative first beats (hook_check.py), each from a different lens; BEATS[0] is the chosen one (o1).
// Muted test still to run on the first 3 s: o1 against o2 (the count) and o5 (the jam's own view).
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["traffic jam,", "no *cause*?"], say: "Nothing's in the road. Watch the *red*.", sayAt: 1.0,
    scene: "REVERSAL SHOWN (chosen): a still camera over an empty patch of road with '230 m' painted on it; traffic passes evenly; at 0.5 s brake lights flick on over nothing" },
  { id: "o2", beats: 6, plate: ["*22* cars.", "a jam coming?"], say: "Nobody's in anybody's way. Give it a minute.", sayAt: 1.0,
    scene: "TEST: high over the ring, each roof ticks white as a counter climbs; the viewer guesses before anything goes wrong (gives the number away early: runner-up)" },
  { id: "o3", beats: 6, plate: ["you're braking.", "for *what*?"], say: "Empty road ahead, and your foot's on the brake anyway.", sayAt: 1.0,
    scene: "VIEWER'S SEAT: a windscreen view, the brake lights ahead glowing over a road that is visibly clear to the horizon of the curve" },
  { id: "o4", beats: 6, plate: ["this foot", "made a *jam*"], say: "A hair slow. That's all it took.", sayAt: 1.0,
    scene: "THE CULPRIT: the white hatchback's driver in round glasses, a tiny dip of its nose, the red spreading behind it in the mirror (no hands, no feet drawn: the plate's 'foot' is the nose dip)" },
  { id: "o5", beats: 6, plate: ["it's going *backward*"], say: "Everybody's going forward. This isn't.", sayAt: 1.0,
    scene: "THE JAM'S VIEW: a knot of red brake lights sliding right to left while all the traffic streams left to right through it" },
  { id: "o6", beats: 6, plate: ["one car", "*fixed* this?"], say: "Twenty drivers, and the only calm one is a robot.", sayAt: 1.0,
    scene: "THE CURE FIRST: a sensor dome on one roof, a clear gap ahead of it, the stop-and-go knot dying as it reaches it" },
];

export const CHOICES = {
  default: "'phantom traffic jam': the famous overhead shot of the Japanese circle, a red brake light rippling round, a wave graph, 'leave space' advice, a motorway at rush hour as the first picture",
  collision: "a jam needs something in the way / nothing is in the way; and every car drives forward / the jam drives backward",
  ours: "the camera never follows a car: it waits on an empty patch of road with '230 m' painted on it, the jam arrives into that spot from nowhere, and then the camera rides backward with the jam while the cars pass forward through it; the culprit is across the infield, innocent, and on a circle comes round to meet its own jam (ours). Picked over the windscreen lens (second person) and the count-first test (it spends the number in the hook)",
  constraint: "the camera moves only at the jam's speed, never a car's; brake-light red is the only event colour; no hands",
  risk: "Annika's first line after her hello is a bet that is wrong in the same breath ('Circles don't have a front'), and the stop in b7 plays with no voice and no plate, only a squeak and a meter hitting 0",
  cut: "beats: the follow beat b16 ('I read the methods section for fun.': furniture that pushed turn 2 to 55 s; the paper's title moved into b15's picture), a motorway at rush hour, the wave graph, the backward wave's speed (not in the sources read), a separate 'critical density' beat; figures: 98.6% less hard braking, 42.5% less fuel, 76.2% for the human driver (picture only or caption); lines: 'it's called a phantom jam', 'you've been the culprit too', 'robots will fix traffic' (S3 is one ring), the Sugiyama quote about highways",
  signature: "the camera waiting on an empty patch of road and the jam arriving there from nowhere; 'Circles don't have a front.'",
};

export const CHARACTER = {
  take: "the most annoying thing on any road needs no villain, just 22 people obeying one simple rule, and whoever starts it never even sees it",
  delight: "a physics team in Japan, Yuki Sugiyama's, painted a 230 m circle and got a real jam out of 22 polite drivers; the paper's title, 'traffic jams without bottlenecks', is painted on the road in b15; her nerd line is the b3 bet she loses on geometry",
  joke: "b3 the lost bet, circles don't have a front; b6 overdoes the overdoing; b9 the innocent culprit; b14 a car park with ambitions, while the culprit meets its own jam; b18 the human gets most of the way",
  after: "b14: an understatement about the number, never read back, in five words ('A car park with ambitions.')",
  bit: "none; b19 'So leave the gap. Be nobody's \"out of nowhere\".' is the plain leak: never add a second joke to it",
};

// No voice is generated yet: durations come from the free dry run (voiceover), then the beats hold to the measured lines.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.3 };

export default {
  title: "traffic jam, no cause?",
  bpm: 112,
  voice: VOICE,
  question: "traffic jam, no cause?",
  // the follow test (D-062): no follow beat. It was cut (b16, "I read the methods section for fun.") to bring turn 2 forward;
  // the close line (b19) is the reason to send, and a follow arm can be retested on a trial reel. Beat ids keep their numbers.
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: spring green (the grass infield) over pale concrete; warm umber ink shadows; kept: brake-light red
  grade: { hue: 100, pull: 0.1, keep: [2], keepWidth: 22, satCap: 0.95, vibrance: 0.3, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // The speed of the car crossing the painted patch: 30 is the instruction (L5), 0 the standstill (L7); the dip between is
    // our drawing. Then the count of cars on the circle, rolled to 22 (L3); 21 in the second ring (L13); back to 30 for the loop.
    label: "speed, km/h", unit: "", start: 30, decimals: 0,
    segments: [
      { at: "b2+0.2", over: 0.6, from: 30, to: 27, ease: "inOut", label: "speed, km/h", decimals: 0 },
      { at: "b6+0.4", over: 2.0, from: 27, to: 12, ease: "in", label: "speed, km/h", decimals: 0 },
      { at: "b7+0.0", over: 0.4, from: 12, to: 0, ease: "out", label: "speed, km/h", decimals: 0 },
      { at: "b11+0.4", over: 0.01, from: 0, to: 0, label: "cars on the circle", decimals: 0, text: "?" },
      { at: "b13+0.1", over: 1.6, from: 1, to: 22, ease: "out", label: "cars on the circle", decimals: 0 },
      { at: "b17+0.4", over: 0.01, from: 21, to: 21, label: "cars, second ring", decimals: 0 },
      { at: "b19+1.0", over: 0.01, from: 30, to: 30, label: "speed, km/h", decimals: 0 },
    ],
    payoffAt: "b13+1.7",
  },
  cover: { at: 1.2 },
  sound: {
    // Sound plan (2026-12-03), code-composed music (0 credits); spot effects are written at the sound stage (score-and-sfx).
    // The gag: the music's own pulse hesitates when the driver drifts (b5) and each repeat of the hesitation is longer (b6),
    // until the stop (b7) leaves only a squeak. Two drops: under the stop (b7) and under the end of the guess (b12).
    music: {
      style: "pluck", key: "D", mode: "mixolydian", progression: ["I", "VII", "IV", "I"], seed: 230, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b5", energy: 2 }, { from: "b7", energy: 0 }, { from: "b8", energy: 3 }, { from: "b11", energy: 2 },
        { from: "b13", energy: 0 }, { from: "b14", energy: 2 }, { from: "b15", energy: 3 }, { from: "b17", energy: 2 }, { from: "b18", energy: 3 },
        { from: "b19", energy: 2 },
      ],
      hits: [
        { at: "b3", word: "front", kind: "stab" },
        { at: "b6", word: "overdoing", kind: "stab", level: -3 },
        { at: "b8", word: "it", kind: "impact" },          // turn 1
        { at: "b9", word: "innocent", kind: "stab", level: -4 },
        { at: "b14", word: "ambitions", kind: "bass" },    // the culprit's brake lights on the same frame
        { at: "b15", word: "behind", kind: "impact" },     // the answer
        { at: "b17", word: "gap", kind: "stab" },          // turn 2
      ],
      drops: [
        { at: "b7", beats: 4, tail: "cut", slam: false },        // the stop: a squeak in silence
        { at: "b12", beats: 4, tail: "cut", slam: false },       // under the guess, so the number lands in silence
      ],
    },
    sfx: [],
  },
};
