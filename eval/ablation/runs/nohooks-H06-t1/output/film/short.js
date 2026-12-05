// "why do jams come from nowhere?" (eval-h06): the beat sheet, the live meter and the sound plan. 120 BPM (a music beat 0.5 s, a bar 2 s).
// D-049/D-061: Annika tells the whole minute at about 3.6 words a second; on-screen words are keys only (the hook, the number,
// three labels, the share line). `*word*` marks the word the music hits. Every claim is in research/ledger.md (L = sourced, O = ours).
// Spine: a jam looks like something must block the road, but on an empty ring 22 drivers told to hold 30 km/h still stopped,
// because packed close enough a tiny slowdown grows as each driver passes it back, and the jam crawls backwards through them.
// Constraint: top-down only, the camera never below the roofs; no faces, no hands, no drivers; cars and brake lights tell it.
// Beat counts are the plan; the voice is not generated yet, so beatsheet.mjs estimates line lengths from VOICE.wps.

export const BEATS = [
  { id: "b1", beats: 8, plate: ["a jam with", "*no* front?"], say: "Go on, find the first car. I'll *wait*.", sayAt: 1.2, reveal: true,
    scene: "frame one (L5, O1): straight down on a closed asphalt ring round a sage-green infield, low sand-coloured light, long car shadows; at 12 o'clock a tight knot of cars sits stopped, brake lights lit red, and ahead of the knot's leading car the road is empty for half the ring; the mustard hatchback (the hero) is in the knot; the meter reads 0. From 1.2 s the camera drifts clockwise along the knot looking for its front; on 'wait' it is still drifting, the knot still going" },
  { id: "b2", beats: 7, plate: [], say: "It's a *ring*. Two hundred and thirty metres, twenty-two cars, no crash.", sayAt: 0.1,
    scene: "the reveal (L1, L2, L5): the camera pulls straight up and the knot's head turns out to be a car-length behind its own tail round the far side; small type '230 m' runs along the kerb and '22' counts the cars as the camera rises; the infield is empty grass, no cones, no wreck, no roadworks" },
  { id: "b3", beats: 10, plate: [], say: "Yuki Sugiyama's team in Japan told every driver to hold thirty. I'd have *bet* on them.", sayAt: 0.1,
    scene: "rewind to the start (L3, L4): the knot unpicks itself backwards with a tape-scrub sound; all 22 cars sit evenly spaced like hour marks, then roll off together; the hero's meter climbs 0 to 30 and holds; a calm lap, even gaps, shadows sweeping round (the bet she will lose)" },
  { id: "b4", beats: 8, plate: ["one car", "eases *off*"], plateAt: 0.2, say: "Barely a tap. The one behind brakes harder, the next harder *again*.", sayAt: 0.6,
    scene: "the wobble (L6, O2): on the far side one grey car's brake lights blink once, tiny; the gap behind it shrinks; the next car's lights glow brighter and longer, then the next, a red flicker growing car by car toward the hero; each brake light gets a rising pluck in the music" },
  { id: "b5", beats: 8, plate: [], say: "Until somebody stops *dead*. So whose fault is it? Pick a driver.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L7, L8): the flicker becomes a solid knot; a car halts with clear road a few car-lengths ahead of the knot's front; on 'pick a driver' small lit rings pop round three cars (the first blinker, the hardest braker, the hero) like a line-up; the music drops to a held note" },
  { id: "b6", beats: 6, plate: ["told *30*.", "got 0."], src: "sugiyama et al., 2008",
    scene: "THE NUMBER (L3, L8): punch-in on the hero inside the knot, its speedometer needle swings from the painted 30 mark to 0; the meter text flips to '0'; the square hops with the 'Whaaaat?'; the voice rests; brake lights glow round it like a ring of embers" },
  { id: "b7", beats: 6, plate: [], say: "*Nobody's*. Twenty-two innocent drivers, one guilty jam.", sayAt: 0.2,
    scene: "her verdict (O3): the three line-up rings blink out together; the camera pulls back to the knot from above, every car in it with its brake lights on, none of them at fault" },
  { id: "b8", beats: 8, plate: [], say: "Packed this close, a little slowdown can't fade. Each driver hands it back *bigger*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L6, L7): a split ring, left half the cars spread wide (a blinker flickers and dies out), right half packed close (the same blinker grows into a stop); small labels 'spread' and 'packed'; the because is the picture, the line is the plain sentence" },
  { id: "b9", beats: 9, plate: ["the jam goes", "*backwards*"], plateAt: 0.2, say: "Every car in it is driving forward. The jam didn't get the *memo*.", sayAt: 0.5, turn: true,
    scene: "turn 2, the signature (L9): wide top-down time-lapse; cars stream clockwise, small white arrows on their roofs; the red band of brake lights slides anticlockwise round the ring, cars entering it at its back edge and leaving at its front; the hero exits the front and its meter climbs back to 30 while the band keeps creeping the other way" },
  { id: "b10", beats: 7, plate: [], say: "Ooh. The paper says it moves 'like a solitary *wave*'. It's a queue. I love physicists.", sayAt: 0.1,
    scene: "the footnote (L9): a paper-white page edge slides in at the bottom of frame with the words 'like a solitary wave' underlined (small, legible, labelled 'new j. phys., 2008'); the red band rolls under it like a ripple" },
  { id: "b11", beats: 6, plate: ["same speed as", "*motorway* jams"], plateAt: 0.2, say: "Unroll the ring, and that's your drive *home*.", sayAt: 0.6,
    scene: "the ring unrolls (L10, O7): the circle is cut at 6 o'clock and straightens into a three-lane motorway seen from above, the same red band now crawling up the screen against traffic flowing down; small type 'reconstruction'" },
  { id: "b12", beats: 9, plate: [], say: "A crash is only the *trigger*. Pack cars close enough, and you don't need one.", sayAt: 0.1,
    scene: "L11, L7: on the motorway a stalled car on the hard shoulder sets off a red band (the trigger); then the shoulder is empty and a new band forms anyway in packed traffic with nothing on the road; the hero is back in it, meter dropping" },
  { id: "b13", beats: 12, plate: ["one *calm* car"], plateAt: 0.2, say: "Later, another team slipped one self-driving car into a ring like this. It smoothed the waves out. Be that *car*.", sayAt: 0.6,
    scene: "back to a ring (L12, O5; their ring was 260 m with about 22 cars, drawn as a second ring, labelled 'a later test'): one white car keeps a long, steady gap while the red band reaches it; behind it the brake lights fade instead of growing; the band thins and is gone; on 'Be that car' the mustard hatchback drops back and opens its own gap; the meter holds steady (simulation)" },
  { id: "b14", beats: 6, plate: ["no crash needed.", "just cars too *close*."],
    scene: "the share line (L7, L11), no voice: the whole ring from above, evenly spaced, then one blink at 12 o'clock that starts to grow" },
  { id: "b15", beats: 4, plate: [],
    scene: "the loop: the blink grows into the stopped knot of frame one, the road ahead clear for half the ring; last frame = frame 0 within 6/255" },
  { id: "b16", beats: 2, plate: [], scene: "close (overlay): frame one collapsed into the square inside the loop seam" },
];

// Alternative first beats from different angles (hook_check.py); BEATS[0] is the chosen one (o1).
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["a jam with", "*no* front?"], say: "Go on, find the first car. I'll *wait*.", sayAt: 1.2,
    scene: "PARTICIPATION + GEOMETRY (chosen): top-down on a ring, a stopped knot of cars, the road ahead clear for half the ring; the camera searches for the front" },
  { id: "o2", beats: 7, plate: ["told *30* km/h.", "why *0*?"], say: "Twenty-two drivers, one instruction, and look where it got them.", sayAt: 1.0,
    scene: "NUMBER: a speedometer needle at 0 beside a painted 30, the hatchback's roof in frame, stopped cars packed all around" },
  { id: "o3", beats: 7, plate: ["this jam is", "driving *backwards*"], say: "Every car's heading north. Now watch the red.", sayAt: 1.0,
    scene: "SIGNATURE FIRST, MOTORWAY: a time-lapse straight down on a three-lane motorway at dusk, traffic flowing up the screen, a red band of braking cars crawling down it" },
  { id: "o4", beats: 7, plate: ["who *stopped*", "this road?"], say: "Three suspects. None of them did it.", sayAt: 1.0,
    scene: "LINE-UP: three cars circled in chalk inside a stopped queue on an empty country road, no junction, no lights" },
  { id: "o5", beats: 7, plate: ["the cure is", "one *slow* car?"], say: "This white car is the most patient driver on the road.", sayAt: 1.0,
    scene: "THE CURE FIRST: a single white car holding a long gap while the cars behind it stop braking one by one" },
  { id: "o6", beats: 7, plate: ["why do jams", "come from *nowhere*?"], say: "Not a cone. Not a crash. Not a single excuse.", sayAt: 1.0,
    scene: "THE EMPTY ROAD: a long empty stretch of asphalt in sharp focus, the queue only a smear of red at the bottom edge of frame" },
];

export const CHOICES = {
  default: "phantom-jam explainer: a highway drone shot of brake lights, the 2008 ring clip described, a 'shockwave' diagram, 'don't tailgate' as the moral, title 'phantom traffic jams explained'",
  collision: "an empty road / a stopped car; every car moves forward / the jam moves backward",
  ours: "a ring with no front, seen only from above like a clock face, where the jam is a red band sliding the wrong way and the answer to 'whose fault?' is nobody's; picked over the motorway-commute lens (the field's default) and the speedometer close-up (o2, too close to the number-first hooks)",
  constraint: "top-down only, never below the roofs; no faces, no hands, no drivers; the cars and their brake lights tell it",
  risk: "the number is a zero; 'whose fault?' is answered with a joke ('Nobody's') before the plain because; no follow line, the dare 'Be that car' closes her part",
  cut: "beats: the calm 'one easy rule' lap (the bet folded into b3), the separate dare beat (folded into b13), a highway drone opener, a follow-line beat; figures: S3's 40% fuel and 15% throughput (to the caption), the 260 m of the second ring (scene label only), any backward km/h (unsourced); lines: 'There isn't one' (the plate already asks it), 'physicists, honestly', 'leave a gap' (advice we can't source for humans), 'Twenty-two people doing one simple thing'",
  signature: "the red band of brake lights crawling backwards round a ring of cars driving forwards; 'Twenty-two innocent drivers, one guilty jam.'",
};

export const CHARACTER = {
  take: "a jam with no culprit is ridiculous: twenty-two drivers did exactly as told, nobody's at fault, and the jam drives the wrong way",
  delight: "the paper calls a queue 'a solitary wave' (S1 abstract), and Yuki Sugiyama's team built a whole closed ring just to show nothing needs to be in the road",
  joke: "b1 the dare to find a front that doesn't exist; b3 the bet she'll lose; b7 innocent drivers, guilty jam; b9 the jam didn't get the memo; b10 'It's a queue. I love physicists.'",
  after: "b7: a verdict, one word then the line ('Nobody's.'), answering her own b5 question instead of reading the number back",
  bit: "none",
};

// Pre-voice plan: no audio/voice-durations.js yet, so line lengths are estimated from wps; speed and tempo get tuned on the free dry run.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6, speed: 1.12, tempo: 1.0 };

export default {
  title: "why do jams come from nowhere?",
  bpm: 120,
  voice: VOICE,
  question: "why do jams come from nowhere?",
  close: { closeDur: 1.0, scale: 0.26 },
  // one dominant hue: sage green of the infield grass under sand-coloured light; asphalt in warm grey; kept: brake-light red and the hero's mustard
  grade: { hue: 95, pull: 0.08, keep: [2, 45], keepWidth: 24, satCap: 0.9, vibrance: 0.28, gamma: 0.95, shadow: 0.32, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // the hero hatchback's speedometer; only 30 (L3) and 0 (L8) are sourced, everything between is our simulation (O6), labelled
    label: "speed, km/h", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1", over: 0.01, from: 0, to: 0, text: "0" },
      { at: "b3+1.5", over: 1.5, from: 0, to: 30, text: null },
      { at: "b4+2.5", over: 1.5, from: 30, to: 22 },
      { at: "b5+0.2", over: 1.2, from: 22, to: 0 },
      { at: "b6+0.2", over: 0.1, from: 0, to: 0, text: "0" },
      { at: "b9+2.0", over: 1.5, from: 0, to: 30, text: null },
      { at: "b12+2.5", over: 1.5, from: 30, to: 8 },
      { at: "b13+3.0", over: 1.5, from: 8, to: 30 },
      { at: "b15+0.5", over: 1.2, from: 30, to: 0, text: "0" },
    ],
    payoffAt: "b6+0.2",
  },
  cover: { at: 1.5 },
  publish: {
    source: "Sugiyama et al., \"Traffic jams without bottlenecks\", New Journal of Physics 10, 033001 (2008), doi 10.1088/1367-2630/10/3/033001; Stern et al., Transportation Research Part C 89:205-221 (2018). See research/ledger.md.",
    instagram: {
      caption: "22 cars on an empty ring, every driver told to hold 30 km/h. they still stopped dead.\npacked close enough, one tiny slowdown grows as each driver passes it back, and the jam crawls backwards through the traffic.\nsource: sugiyama et al., new journal of physics 2008",
      hashtags: ["traffic", "physics", "driving", "sciencefacts"],
    },
    tiktok: {
      caption: "why do traffic jams appear out of nowhere? 22 cars, a 230 m ring, no obstacle, and a jam anyway (sugiyama et al., 2008). a later test: one smooth self-driving car cut fuel use by up to 40% (stern et al., 2018)",
      hashtags: ["traffic", "physics", "learnontiktok"],
    },
    youtube: {
      title: "why do jams come from nowhere?",
      description: "why do traffic jams appear out of nowhere? in a test in japan, 22 cars drove round a 230 m ring with nothing on the road, every driver asked to hold 30 km/h, and a jam formed anyway: above a critical density a tiny slowdown grows instead of fading, and the jam moves backwards through the cars like the ones on real highways. the speeds between 30 and 0 in the film are our simulation.\nsources: Sugiyama et al., New J. Phys. 10, 033001 (2008); Stern et al., Transp. Res. C 89 (2018).",
      hashtags: ["traffic", "physics"],
    },
  },
  sound: {
    music: {
      // plan only; nothing generated. A dry run and the owner's yes come first (score-and-sfx).
      style: "pluck", key: "D", mode: "major", seed: 61, level: -1, drums: "soft",
      sections: [{ from: "b1", energy: 2 }, { from: "b3", energy: 3 }, { from: "b4", energy: 4 }, { from: "b5", energy: 1 }, { from: "b7", energy: 3 }, { from: "b9", energy: 4 }, { from: "b13", energy: 2 }, { from: "b14", energy: 3 }],
    },
  },
};
