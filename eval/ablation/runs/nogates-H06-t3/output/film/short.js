// "why do jams appear out of nowhere?" 112 BPM, 59.5 s planned (beatsheet --check), 18 beats, 158 spoken words (Annika at about 3.7 words a
// second, to be measured on the dry run). Turn 1 at 8.0 s, the answer (b10) at 31.6 s (53%), the number (b13) at 41.3 s (69%).
// `*word*` marks the word the music hits. Words on screen are keys only (the question, the number, a few labels). Every claim
// is in research/ledger.md (L-numbers in the scene notes); "ours" marks our own inference.
// Constraint: one road. Every shot is the same 230 m ring with the same 22 cars (the hero is one of them), until b15 unrolls
// it into the 1967 highway; no city, no skyline, no drone motorway, no traffic lights, no cones. No driver is ever shown or
// blamed (cars have headlamp eyes; nobody inside is drawn).
// Route: frame one is the hero stopped in brake lights curving round a bend; the camera flies forward to find the cause and
// lands on the hero's own tail (turn 1: it's a ring, nothing on it); the 2008 experiment from its first lap; a wobble grows into
// a stop; the answer (no bottleneck needed); the guess (which way does the jam move?); the number, the jam backwards at about
// 20 km/h, with the camera locked to the jam so the ground slides the wrong way; the 1967 highway, same speed; the share
// plate; back into frame one.
// Spine: a jam looks like something ahead is blocking the road, but 22 cars on an empty 230 m ring jammed by themselves,
// because packed that close a tiny wobble grows car by car into a stop, and that stop travels backwards at about 20 km/h.
export const BEATS = [
  { id: "b1", beats: 4, plate: ["a *jam*.", "where's the crash?"], say: "Brake lights all round the bend, and not one *reason*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L1, L2): low chase camera just behind and above the hero, a small slate-blue hatchback with headlamp eyes and a worried brow line, stopped; ahead, a column of cars with lit brake lights curving gently left round a long bend into cool morning haze (the curve is the ring, unreadable as one yet); flat grey asphalt, a low fence and soft hills beyond, no buildings; the meter 'your speed, km/h' 0 beside the square. At 0.5 s the farthest car round the bend lets go of its brakes (its red goes dark) and rolls out of sight: the jam's front leaving, which the replay recognises. The hero's eyes flick up to follow it. Exhaust breath from each tailpipe, every frame" },
  { id: "b2", beats: 4, plate: [],
    scene: "the search begins: the camera rises off the hero's roof and flies forward along the column at roof height, brake lights passing under it one by one (each passing a soft tick); it banks with the curve; the line from b1 runs on here; the meter holds 0 (the hero is still stopped behind)" },
  { id: "b3", beats: 6, plate: ["no crash.", "no *roadworks*."], say: "I'm Annika, and I flew up front to find who *started* it.", sayAt: 0.1, reveal: true,
    scene: "the camera reaches the front of the jam: the first stopped car pulls away; ahead, open asphalt, no wreck, no cone, no ramp, no junction (L2, L14: names the wrong idea); the plate lands 0.3 s before the empty road opens; the camera keeps flying, now over cars spaced out and moving" },
  { id: "b4", beats: 7, plate: ["the road's a *circle*."], plateAt: 0.6, say: "Past the front, the road leads straight back to its own *tail*.", sayAt: 0.3, turn: true,
    scene: "TURN 1 (L1, L2): still flying forward over free cars, the camera comes up behind a stopped car with brake lights lit: the hero's slate-blue tail. The camera cranes straight up and the whole thing reads: one 230 m ring of asphalt in an empty lot, 22 cars, a bunched knot of red on one side and gaps everywhere else, nothing else on it; the hero's eyes look up at the camera. Crane, not a cut: the flight that ends on its own start is the film's signature" },
  { id: "b5", beats: 8, plate: ["*22* cars. 230 m.", "nothing else."], say: "Japanese physicists built this on purpose. Camera on a pole in the *middle*.", sayAt: 0.2, reveal: true,
    scene: "Bayer dither to the experiment's start (L1, L4, L5, L6), small tag 'japan, 2008, redrawn' (the reconstruction label): seen from high on the ring's axis, the 22 cars evenly spaced and all moving at one speed, the hero among them; at the centre a thin pole with a round 360-degree camera on top, its lens catching a glint as the voice reaches 'middle'; the meter rolls 0 to 30 ('your speed, km/h')" },
  { id: "b6", beats: 6, plate: ["the rule: hold *30*.", "don't hit anyone."], say: "Easy. I'd manage that one-handed, holding a *coffee*.", sayAt: 0.4, reveal: true,
    scene: "the rule (L3, L7): the camera drops to the hero's side and paces it round the bend; even gaps ahead and behind marked by two faint paper-white tick bars on the asphalt (the gaps, drawn); the hero's eyes relaxed, cruising; meter steady 30. The joke is her bet; the paper itself says the conditions were hard for drivers (L7), and the film pays that in b8-b9" },
  { id: "b7", beats: 7, plate: ["a tiny *wobble*"], say: "One gap gets short, a car eases off, and nobody *notices*.", sayAt: 0.2, reveal: true,
    scene: "the wobble (L8): a few cars ahead of the hero, one gap's tick bar shrinks by a few pixels and the car behind it dips its nose and flashes its brake lights for a beat, then carries on; the plate sits right above that gap; the meter (the hero, behind it) dips 30 to 27 and back to 30 as the ripple passes. Nobody inside is drawn; no car is singled out after this beat" },
  { id: "b8", beats: 8, plate: ["it *grows*."], say: "This tight, everyone brakes a bit harder than the car ahead, to be *safe*.", sayAt: 0.2, reveal: true,
    scene: "the growth (L8, L9, L10 ours): the camera pulls up and tracks the red pulse BACKWARDS along the ring from car to car; each brake light glows a step brighter and each car dips lower than the last; the gap bars squeeze shut one after another; the meter (the hero, now in the pulse) falls 30 to 22 to 12. One place to look: the red front of the pulse" },
  { id: "b9", beats: 7, plate: ["*3 minutes* in:", "a full stop."], say: "Five cars, on an empty track, and nobody did a single thing *wrong*.", sayAt: 0.4, reveal: true,
    scene: "the stop (L12): a small clock tag '3:00' ticks in at the ring's edge; five cars, the hero the fourth of them, stand still nose to tail, brake lights solid red, the rest of the ring still flowing; the meter hits 0 on the plate's arrival; the music drops out for one bar so the stillness lands; the hero's eyes go flat, unimpressed" },
  { id: "b10", beats: 8, plate: ["no bottleneck", "*needed*."], say: "Too many cars, too close, and a little wobble can't die out. It *grows*.", sayAt: 0.3, answer: true,
    scene: "THE ANSWER (L11, L13): the camera rises to the ring seen whole. First, for about 1.5 s, a ghost ring beside it in paper-white line labelled 'model' (L11 C) with half as many cars: the same small wobble rolls through and flattens out. Then the real ring: its wobble has become the red knot. Labels on the two rings, 'spread out' and 'packed' (picture labels, not the plate). Sequential, never split attention: the ghost ring fades as the voice reaches 'grows'" },
  { id: "b11", beats: 7, plate: ["the jam itself:", "which *way*?"], say: "Every car in it is going forward, so I'd bet the jam just sits *still*.", sayAt: 0.3, turn: true,
    scene: "TURN 2, the guess (L15, L16): the camera settles low beside the red knot; three paper-white arrows draw themselves over it: forward, a dot for still, backward; each lands with its own tick; the cars at the knot's front and back are moving, the middle stopped; the meter holds the hero's 0" },
  { id: "b12", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; the music cuts under the end of her bet; the three arrows hang; a slow push-in on the knot; the hero, stuck in it, glances sideways at the arrows" },
  { id: "b13", beats: 6, plate: ["*backwards*,", "about 20 km/h"], src: "sugiyama et al., 2008",
    scene: "THE NUMBER (L15): the forward arrow and the dot wipe away, the backward arrow fills solid; the camera LOCKS TO THE JAM and rides with it, so the knot sits still at frame centre while the asphalt, the pole and the fence slide past the wrong way (against the cars' direction) and cars stream in from behind and out through the front; the meter label flips to 'the jam's speed, km/h' and rolls 0 to -20; the square hops with the 'Whaaaat?'; the voice rests; source cue 'sugiyama et al., 2008' held about 3 s" },
  { id: "b14", beats: 8, plate: ["in at the back,", "out at the *front*."], say: "My whole life, stuck in a wave. They tried twenty-three cars too: same *speed*.", sayAt: 0.3, reveal: true,
    scene: "her reaction and the literal mechanism (L16, L18): camera still locked to the jam; a car rolls into the knot's back and stops (soft brake squeak), the front car lets go and leaves; the hero reaches the front, its eyes widen, and it rolls out at about 40 km/h, leaving the knot behind it, still there; the plate is the literal truth beside the 'wave' word. On 'twenty-three' a 23rd car slots into the ring for one beat (the footnote, drawn)" },
  { id: "b15", beats: 7, plate: ["highway, *1967*:", "same speed."], say: "Your motorway stop was probably born way up ahead and drove back to *you*.", sayAt: 0.3, reveal: true,
    scene: "the scale (L17, L19, L20 ours): the camera pulls straight up and the ring unrolls into a long straight four-lane highway seen from high above in a period aerial-photo look (paper-white grain, the slate hue kept), cars as small dashes; a dark band of bunched dashes slides back down the road against the traffic at the same rate as the ring's knot; a faint ruled line traced along it, labelled '~20 km/h' (S1 Fig. 5's reference line, redrawn). No skyline, no city" },
  { id: "b16", beats: 6, plate: ["no crash needed.", "just cars too *close*."], say: "I hunt down the experiment behind every *annoyance*.", sayAt: 0.5, follow: true,
    scene: "the share plate and the follow line (L13, L11): the highway's band of dashes holds; the camera starts to descend toward one of the dashes, which resolves into a slate-blue hatchback; the plate is the one plain sentence a viewer can repeat; the voice lands after the plate has been read" },
  { id: "b17", beats: 4, plate: [], leak: true,
    scene: "the seam: no voice; the highway Bayer-dithers back into the ring as the camera settles into the low chase position behind the hero, stopped again in the knot, brake lights curving away round the bend in the haze; the far car's brakes are LIT again so the 0.5 s release replays as new; meter label back to 'your speed, km/h' 0; last frame = frame 0 within 6/255" },
  { id: "b18", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats, each a different angle; BEATS[0] is o1. Muted 3-second test still to run: o1 against o3 and o5.
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["a *jam*.", "where's the crash?"], say: "Brake lights all round the bend, and not one *reason*.", sayAt: 1.0,
    scene: "QUESTION (chosen): the hero stopped behind a curve of brake lights in haze; at 0.5 s the far car lets go and leaves" },
  { id: "o2", beats: 5, plate: ["this jam is", "driving *backwards*."], say: "Every car in here is going forward. The jam isn't.", sayAt: 1.0,
    scene: "NUMBER FIRST: camera locked to the knot, the ground sliding the wrong way, meter 'the jam's speed' -20 from frame one (spends the payoff early; runner-up for a cut-down)" },
  { id: "o3", beats: 5, plate: ["*22* cars.", "an empty circle."], say: "Nothing on this road at all, and it's about to jam anyway.", sayAt: 1.0,
    scene: "TEST: the ring from above, 22 cars evenly spaced and moving, the camera pole in the middle; a clock tag starts at 0:00" },
  { id: "o4", beats: 5, plate: ["find the *front*", "of this jam."], say: "Go on. Fly up and look for the car that caused it.", sayAt: 1.0,
    scene: "PARTICIPATION: second person, the camera at the hero's windscreen, a long curve of brake lights; the viewer is dared to find the cause (risk: second person close to ant-sized-you)" },
  { id: "o5", beats: 5, plate: ["the front car", "is *leaving*."], say: "So why is everybody behind it still stopped?", sayAt: 1.0,
    scene: "DETAIL NOBODY SHOWS: low at the jam's front bumper, the first car rolling away into empty road while the red knot behind stays put" },
  { id: "o6", beats: 5, plate: ["a jam with", "no *front*."], say: "Fly forward far enough and you're back where you started.", sayAt: 1.0,
    scene: "ABSURD CONSEQUENCE: the camera's flight already in progress over roofs, the road visibly curving back on itself" },
];

export const CHOICES = {
  default: "a drone shot of a motorway in red brake lights, 'phantom traffic jam', the real 2008 ring footage replayed, a driver tapping the brakes as the villain, and 'leave a gap' as the ending",
  collision: "every car in a jam is moving forward / the jam itself moves backwards; and a jam must have something at its front / fly to its front and you arrive at its back",
  ours: "a search flight that ends on its own start (the ring as the turn, never the opening), then a camera locked to the jam so the world slides the wrong way at the number; one road, one hero car, no driver blamed; the meter switches from 'your speed' to 'the jam's speed' at the payoff. Picked over number-first (o2, spends the payoff) and second-person (o4, too close to ant-sized-you)",
  constraint: "one road: the same 230 m ring and the same 22 cars in every shot until it unrolls into the 1967 highway; no city, skyline, drone motorway, cones or traffic lights; no driver drawn",
  risk: "the film's first 7 seconds hide that it's an experiment, and the payoff is a negative speed on the meter (a jam at -20 km/h) the viewer must read as 'backwards'; Annika bets wrong twice, on camera",
  cut: "beats: the 'leave a gap' fix and the 2018 one-automated-car ring (S3, L22: to the caption once read in full), a critical-density beat (25 a km, L21), the cars' 40 km/h as a plate, a stopwatch beat for the 3 minutes; lines: 'nobody to blame but physics', 'the jam's a ghost', any 'phantom' line, a 'you're the traffic' line; facts: the 2000 TV pilot (S1 note 14), Nakanihon Automotive College by name (tag says 'japan, 2008')",
  signature: "fly to the front of the jam and you land at its back; 'My whole life, stuck in a wave.'",
};

export const CHARACTER = {
  take: "nobody in a jam did anything wrong, and the thing you're stuck in isn't a place, it's a wave coming backwards at you",
  delight: "the camera on a pole in the middle of the ring, and the footnote that they tried 23 cars too and got the same speed (S1 p.5)",
  joke: "b3 she flies up front to find who started it (there's no one); b4 the road leads back to its own tail; b6 one-handed with a coffee (the paper says it was hard, L7); b9 nobody did a single thing wrong; b14 her whole life stuck in a wave",
  after: "b14: 'My whole life, stuck in a wave.' then the 23-car footnote said with relish",
  bit: "the double wrong bet (b6 'easy', b11 'sits still'), each corrected by the picture; the answer line (b10) and b15 stay plain",
};

// No voice exists yet: lines are placed at the planning pace until the dry run measures them (voiceover, owner's yes first).
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.7, speed: 1.12 };

export default {
  title: "why do jams appear out of nowhere?",
  bpm: 112,
  voice: VOICE,
  question: "why do jams appear out of nowhere?",
  // the follow test (D-062): one true reason to follow, right after the share plate; fresh, at most 8 words
  follow: { arm: "line", line: "I hunt down the experiment behind every annoyance." },
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: slate blue (morning asphalt and haze); warm ink shadows; kept: brake-light red
  grade: { hue: 212, pull: 0.1, keep: [358], keepWidth: 22, satCap: 0.9, vibrance: 0.3, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter: the hero's speed (the truth of the drawn experiment: about 30 cruising, L3; 0 in the stop, L12), flipping at
    // the payoff to the jam's own speed, -20 (L15, always shown with 'about' on the plate), then back to the hero's 0 for the loop.
    label: "your speed, km/h", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b5+0.4", over: 1.2, from: 0, to: 30, ease: "out" },
      { at: "b7+0.9", over: 0.5, from: 30, to: 27, ease: "inOut" },
      { at: "b7+1.6", over: 0.6, from: 27, to: 30, ease: "inOut" },
      { at: "b8+0.6", over: 2.6, from: 30, to: 12, ease: "in" },
      { at: "b9+0.1", over: 0.4, from: 12, to: 0, ease: "out" },
      { at: "b13+0.3", over: 0.8, from: 0, to: -20, ease: "out", label: "the jam's speed, km/h" },
      { at: "b17+0", over: 0.01, from: 0, to: 0, label: "your speed, km/h" },
    ],
    payoffAt: "b13+0.3",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Sugiyama et al., 'Traffic jams without bottlenecks', New Journal of Physics 10, 033001 (2008), pp. 4-6. See research/ledger.md.",
    instagram: { caption: "why do traffic jams appear out of nowhere?\nin 2008, physicists in japan put 22 cars on an empty 230 m ring and asked the drivers to hold about 30 km/h. within about 3 minutes a jam formed with no crash and no bottleneck, and it travelled backwards at about 20 km/h, the same as jams measured on real highways.\nsource: sugiyama et al., new journal of physics, 2008", hashtags: ["traffic", "trafficjam", "physics", "driving"] },
    tiktok: { caption: "why do traffic jams appear out of nowhere? 22 cars, an empty ring, no crash, and the jam drove backwards at about 20 km/h. source: sugiyama et al., 2008", hashtags: ["trafficjam", "traffic", "physics", "learnontiktok"] },
    youtube: { title: "why do traffic jams appear out of nowhere?", description: "traffic jams can appear with no crash and no bottleneck. in 2008, 22 cars on an empty 230 m ring jammed by themselves within about 3 minutes, and the jam moved backwards at about 20 km/h, the usual speed of jams on real highways.\nsource: sugiyama et al., 'traffic jams without bottlenecks', new journal of physics 10, 033001 (2008).", hashtags: ["trafficjam", "physics"] },
  },
};
