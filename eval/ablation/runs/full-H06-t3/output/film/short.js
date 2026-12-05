// "a jam out of nowhere?" (eval-h06): why do traffic jams appear out of nowhere? 112 BPM, about 60.5 s. Annika tells it (D-049);
// `*word*` marks the word the music hits. Words on screen are keys only (the question, the live number, a few labels). Every claim is in
// research/ledger.md (L-numbers in the scene notes); the hero car, its face and colours are ours (a reconstruction, labelled small).
// Constraint (brief): only the ring. No highway skyline, no city, no cones, no crash; the jam is a red knot of brake lights the cars pass
// through. One brief straight-road insert (b15), and it is the same knot.
// Route: frame one is the knot on the ring with the hero inside it, the meter falling from 30; the plate's second line says nothing is up
// front (b2); the pull-back shows why: a circle has no front (b3, Annika's wrong bet); the one job, 30 km/h (b4); the wobble (b5); each
// brakes a bit harder (b6, the literal mechanism); turn 1, no bad driver (b7); the guess (b8, b9); THE NUMBER, 22 cars (b10, the square
// hops, voice rests); her reaction (b11); the answer (b12); the nerd footnote, a phase transition (b13); turn 2, the jam drives backwards
// while every car drives forward (b14); the same knot on a real road (b15); the share line (b16); the seam back to frame one (b17, b18).
// Spine: a jam with no crash looks like someone's fault, but 22 cars on a 230 m ring, told to hold 30 km/h, made one by themselves,
// because packed that tight no gap can soak up one small brake, so each driver brakes a bit harder than the one ahead, and the jam
// rolls backwards while every car drives forward.
export const BEATS = [
  { id: "b1", beats: 5, plate: ["a jam out of *nowhere*?"], say: "Nobody crashed, nobody merged, and still, *this*.", sayAt: 0.4, reveal: true,
    scene: "frame one (L3, L4): high oblique overhead on a lone ring of grey tarmac on a flat, empty, overcast field; cars nose to tail all the way round, moving anticlockwise; on the near side a tight red knot of brake lights, five cars bunched and crawling; the hero (a small sea-glass hatchback with headlight eyes, ours) is in the knot, eyes squinting at the bumper ahead; the camera is LOCKED to the knot, not to a car; the HUD meter 'my speed, km/h' beside the square starts at 30 and falls from 0.3 s; the cars outside the knot keep flowing. No skyline, no signs, no cones" },
  { id: "b2", beats: 3, plate: ["a jam out of *nowhere*?", "nothing ahead."],
    scene: "line 2 joins (line 1 holds steady): the camera tilts forward over the hero's roof along the knot's front edge: the car ahead pulls away into empty tarmac; nothing there, no obstacle, no crash (L3); the hero's eyes widen" },
  { id: "b3", beats: 8, plate: ["a test ring, *2008*"], say: "I'm Annika, and I'd blame whoever's up front. Except there's no *front*.", sayAt: 0.1, reveal: true,
    scene: "the pull-back (L1, L9): the camera rises fast until the whole ring reads as a circle, 22 cars spaced round it; the empty road ahead of the knot curves round and ends at the knot's own tail; small type 'reconstruction' bottom-left; '230 m around' traced once round the rim in thin paper-white line (L1), no other number" },
  { id: "b4", beats: 8, plate: ["told: hold *30* km/h"], say: "Physicists in Japan gave the drivers one job. Honestly, the easiest exam *ever*.", sayAt: 0.1, reveal: true,
    scene: "rewind to the start of the test (L2, L9): a quick Bayer dither to the same ring with the cars evenly spaced and no red at all; the knot is gone; the meter reads 30 and holds; the camera drops to the hero's side and rides along at its speed for a calm lap segment (the only move that follows a car)" },
  { id: "b5", beats: 6, plate: ["one tiny *wobble*"], say: "Then one driver eases off the gas, just a *touch*.", sayAt: 0.1, reveal: true,
    scene: "the wobble (L4): two cars ahead of the hero, one car's brake lights blink once, small; a tag on it reads '30 to 26' in pencil-thin type (ours, illustrative); the gap behind it closes a little; nothing else changes" },
  { id: "b6", beats: 10, plate: ["each brakes a bit *harder*"], say: "The one behind sees it late and brakes harder, the next one later and harder still, and round it *goes*.", sayAt: 0.1, reveal: true,
    scene: "the literal mechanism (L6): the next car's brake lights blink brighter and longer, then the hero's: the hero's meter drops 30 to 12; a lag shown plainly: each car's lights come on a beat after the one ahead's, each a bit redder; the knot is born round the hero" },
  { id: "b7", beats: 4, plate: ["no bad driver."], say: "The villain? *Everyone*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L4, L7): the hero stops, meter 0 for about a second (brief standstill, L4); the camera pulls up to the circle: every car in the ring keeps its distance-to-rule, no one swerves; the knot glows on the ring like one thing, then the hero rolls out of its front and the meter climbs back to 30" },
  { id: "b8", beats: 5, plate: ["how few cars", "can do *this*?"], say: "My bet: you'd need a whole motorway's *worth*.", sayAt: 0.1, reveal: true,
    scene: "the guess: high overhead, the ring's cars blur into a count-in; three pencil tags swing in off the rim: '1,000?', '200?', '22?' (options, ours; only 22 is a claim); the meter label flips to 'cars on the ring' with '?' in place of the number" },
  { id: "b9", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; slow push-in on the ring; the music drops out at the end so the number lands in silence" },
  { id: "b10", beats: 6, plate: ["*22* cars."], src: "sugiyama et al., new j. phys., 2008",
    scene: "THE NUMBER (L1): the '22?' tag fills solid paper-white, the other two tags fall away; each car on the ring ticks lit in turn as the meter counts 0 to 22 in under a second, then holds 22 under 'cars on the ring'; the square hops with the 'Whaaaat?'; the voice rests" },
  { id: "b11", beats: 5, plate: [], say: "Oh, come on. Twenty-two? That's not traffic, that's a car *park*.", sayAt: 0.2,
    scene: "her reaction (ours, a joke on L1's size): the camera settles low at the rim; the hero, out of the knot now, gives a small blink at the camera; the 22 holds" },
  { id: "b12", beats: 8, plate: ["too close to *absorb* a brake"], say: "Packed this tight, no gap is big enough to soak up one little *brake*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L6): side by side for one beat, a pencil split: left, a short road with wide gaps, a brake blink fades out within two cars; right, our tight ring, the blink grows car by car into the knot; then the split closes back to the ring" },
  { id: "b13", beats: 8, plate: [], src: "sugiyama et al., new j. phys., 2008", say: "Physicists file this right next to water freezing: a phase *transition*.", sayAt: 0.1, follow: true,
    scene: "the nerd footnote (L7, the paper's own framing): beside the ring a small pencil beaker of water, its surface clouding into ice the moment the knot forms on the ring (the same instant, matched cut, no claim beyond 'like'); the source cue stays on" },
  { id: "b14", beats: 8, plate: ["the jam drives *backwards*"], plateAt: 0.3, say: "Now watch the red: every car goes forward, and the jam slides the other *way*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L5): the signature move: the camera rides the KNOT, orbiting clockwise with it, while every car runs anticlockwise into its tail and out of its front; one car (the hero) is tracked through it in a thin pencil trail to prove it; no km/h for the knot (do-not-say)" },
  { id: "b15", beats: 8, plate: ["same jam, real *road*"], say: "That's the stop you hit on the highway, long after the wobble's *gone*.", sayAt: 0.1, reveal: true,
    scene: "the scale (L8): the ring unrolls into a straight multi-lane road seen from above, same overcast light, same red knot drifting backward through the traffic; far ahead, no crash, no lane closure, just open road" },
  { id: "b16", beats: 6, plate: ["22 cars. no cause."], say: "No crash up there. You're just inside one of *these*.", sayAt: 0.1, reveal: true,
    scene: "the share line: the road rolls back up into the ring; the camera falls toward the knot on the near side, the hero sliding back into it" },
  { id: "b17", beats: 4, plate: [], leak: true,
    scene: "the seam: the camera locks to the knot at frame one's angle and height, the hero inside it squinting, the meter back at 30 under 'my speed, km/h'; last frame = frame 0 within 6/255" },
  { id: "b18", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Three alternative first beats (hook_check.py); BEATS[0] is the chosen one (o1).
export const OPENINGS = [
  { id: "o1", beats: 5, plate: ["a jam out of *nowhere*?"], say: "Nobody crashed, nobody merged, and still, *this*.", sayAt: 0.4,
    scene: "MYSTERY SHOWN (chosen): the red knot on the ring, the hero inside it, nothing ahead, meter falling from 30" },
  { id: "o2", beats: 5, plate: ["every car forward.", "the jam? *backwards*."], say: "Watch the red bit. It's going the wrong *way*.", sayAt: 0.4,
    scene: "PARADOX FIRST: the camera rides the knot clockwise while cars flow anticlockwise through it (turn 2 used up front; runner-up)" },
  { id: "o3", beats: 5, plate: ["you, on a ring", "told: hold 30"], say: "Thirty, steady, a full circle. What could possibly *happen*?", sayAt: 0.4,
    scene: "SECOND PERSON: the hero's dashboard view on the calm ring, a speedometer at 30 (rejected: second person was ant-sized-you's lens)" },
];

export const CHOICES = {
  default: "a CGI or drone shot of a highway at rush hour, red tail lights, 'ever wondered why traffic stops for no reason?', the Sugiyama ring clip, a 'leave a gap' tip at the end",
  collision: "a jam with nothing in front of it / a road with no front at all (a circle); and every car drives forward / the jam drives backward",
  ours: "the camera rides the jam, not a car: a red knot of brake lights is the film's real subject, and the cars pass through it; the ring is the whole world, drawn by us, never the experiment's footage",
  constraint: "only the ring, plus one straight-road insert that is the same knot; no skyline, no cones, no crash, no driver faces",
  risk: "the villain is nobody; Annika's hello bets on 'whoever's up front', and the next picture shows there is no front",
  cut: "beat: 'the dullest race on earth' (a calm lap with nothing new); figures: any backward wave speed (not yet read in the paper), the 2013 follow-up's bigger test, the autonomous-car ring fix; line: a 'leave a gap' tip (advice the paper doesn't test)",
  signature: "the camera riding a red knot of brake lights clockwise while every car drives through it the other way; 'Oh, come on. Twenty-two? That's not traffic, that's a car park.'",
};

export const CHARACTER = {
  take: "nobody caused this jam: 22 ordinary drivers doing the easiest job there is made it together, and it's honestly a bit beautiful",
  delight: "the physicists' own framing: a jam forming is the same kind of thing as water freezing, a phase transition (b13)",
  joke: "b3 blame whoever's up front, on a circle; b4 the easiest exam ever; b7 the villain? everyone; b11 that's a car park",
  after: "b11: 'Oh, come on. Twenty-two? That's not traffic, that's a car park.' (her reaction after the hop, never the number read back)",
  bit: "her hello bet is wrong on purpose and the pull-back proves it (b3); b16's share line stays plain",
};

// No voice recorded yet: the planner estimates line times from wps until audio/voice-durations.js exists.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.4 };

export default {
  title: "why do traffic jams appear out of nowhere?",
  bpm: 112,
  voice: VOICE,
  question: "a jam out of nowhere?",
  follow: { arm: "line", line: "Physicists file this right next to water freezing: a phase transition." },
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: overcast sea-glass green; warm umber ink shadows; kept accent: brake-light red
  grade: { hue: 160, pull: 0.1, keep: [4], keepWidth: 22, satCap: 0.9, vibrance: 0.3, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // the hero's speed (the experiment's 30 km/h, L2; the dips are ours, illustrative, labelled reconstruction), then the count, 22 (L1)
    label: "my speed, km/h", unit: "", start: 30, decimals: 0,
    segments: [
      { at: "b1+0.3", over: 1.6, from: 30, to: 4, ease: "out" },
      { at: "b4+0.0", over: 0.3, from: 4, to: 30, ease: "inOut" },
      { at: "b6+1.2", over: 1.2, from: 30, to: 12, ease: "out" },
      { at: "b7+0.2", over: 0.4, from: 12, to: 0, ease: "out" },
      { at: "b7+1.3", over: 0.8, from: 0, to: 30, ease: "inOut" },
      { at: "b8+0.4", over: 0.01, from: 0, to: 0, label: "cars on the ring", text: "?" },
      { at: "b10+0.1", over: 0.8, from: 0, to: 22, ease: "out", label: "cars on the ring" },
      { at: "b16+0.2", over: 1.2, from: 30, to: 4, ease: "out", label: "my speed, km/h" },
      { at: "b17+0.6", over: 0.01, from: 30, to: 30, label: "my speed, km/h" },
    ],
    payoffAt: "b10+0.9",
  },
  cover: { at: 1.2 },
};
