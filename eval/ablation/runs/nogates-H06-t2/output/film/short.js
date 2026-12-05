// "why do jams appear out of nowhere?" (eval-h06): beat sheet. 120 BPM (one beat = 0.5 s). Annika tells the whole minute (D-049),
// about 158 words at about 3.2 words a second; `*word*` marks the word the music hits. Plates are keys only (the question, the number,
// a few labels). Every claim maps to research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic or reasoning.
// Constraint: one road for the whole film. The camera never leaves the 230 m ring; frame one's "highway" is the ring seen low from
// behind one car, and the crane-up at b3 reveals it was a circle all along. No crash, cone, exit, light or sign is ever drawn.
// Camera: a crane up from bumper height to straight overhead (b3), then, at turn 2 (b14), the camera rotates WITH THE JAM, not the
// cars, so the knot of red brake lights holds still at the bottom of frame while the cars stream through it. Never a perspective grid,
// never a dusk skyline. Hue: overcast sage (infield grass and the paint of the ring), brake-light red kept, the hero's tangerine kept.
// Hero: the tangerine hatchback directly in front of us at frame one, "the car in front", with headlamp eyes it can roll toward its
// own rear-view mirror. It is innocent, and the film proves it.
// Route: frame one, a jam on an empty road -> Annika blames the car in front (it glances back, offended) -> the crane-up reveals a ring
// (the 2008 Nagoya test, drawn) -> everyone holds 30 -> one small slow-down, each car brakes a touch harder, the red ripple runs back ->
// turn 1: a full stop with nothing to blame (about 24.5 s) -> the guess (how many cars?) -> THE NUMBER, 22 cars (about 32.5 s), the
// square hops, the voice rests -> her reaction -> the because (late, so more) -> the name, stop-and-go wave -> turn 2: the camera locks
// to the jam and it drives BACKWARD (about 46 s) -> same speed as highway jams (Sugiyama's own words) -> so yours walked back to you ->
// the share line on the plate as the wave reaches the tangerine car again, the car in front cleared in the voice -> frame one.
// Planner (beatsheet.mjs --check, 2026-12-04): 18 beats, 65.5 s, no plate problems. Turn 1 sits late (24.5 s against about 20 s): the
// first cut to try at lock is b4's running-track comparison (4.5 s), if the muted test shows the ring reads without it.
// Spine: a jam from nowhere looks like it needs a cause up ahead, but 22 cars on an empty ring made one anyway, because each driver
// reacts a beat late and brakes a bit more than the car in front, so a small slow-down grows into a stop that travels backward to you.
// Field study: NOT RUN in this session (the topic is well covered: the Sugiyama ring clip itself, explainers with the ring footage and a
// highway drone shot). The field default is written in CHOICES.default; run the 5-8 video study and overlap.py before lock.

export const BEATS = [
  { id: "b1", beats: 8, plate: ["jam with no crash?"], say: "Bumper to bumper, and up ahead? Nothing. Not a single *cone*.", sayAt: 0.6, reveal: true,
    scene: "frame one (L2): low, just behind and above our bonnet edge; the tangerine hatchback fills the lower centre, its two brake lights lit red and blooming on the wet-ish grey tarmac; a line of stopped cars curves gently LEFT ahead of it, every brake light red, and beyond the front of the queue the road keeps curving away EMPTY under overcast sage light (the promise: a jam, nothing ahead); a thin sage verge, no barriers, no signs; the HUD '0' (speed, km/h) beside the square from frame one; at 0.5 s the front car's brake lights flicker off and on (the first change); exhaust breath puffs at 8 fps; the camera holds (no move until b3)" },
  { id: "b2", beats: 7, plate: ["so who did this?"], say: "I'm Annika, and I always blame the car in *front*.", sayAt: 0.1,
    scene: "the hero's reaction (X, picture gag): the tangerine hatchback's headlamp eyes, seen in its own rear-view mirror, roll back toward us on 'front', offended; a tiny shrug of its rear springs; the queue creeps half a car length and stops again, brake lights pulsing back toward us" },
  { id: "b3", beats: 8, plate: ["a ring. no exits."], say: "So physicists from Nagoya tried a road with nothing to *blame*.", sayAt: 0.1, reveal: true,
    scene: "THE REVEAL (L1, L2, L3, L5): a crane straight up from bumper height to overhead in one move (Bayer-dither flashback tint as it rises: we are now at the start of the test, drawn, not their data); the jammed curve resolves into a closed circle of road, a sage infield, nothing else, label '230 m ring' along the inner edge in small type; as the camera rises the brake lights go out and the cars are flowing, evenly spaced, clockwise; the meter rolls 0 -> 30 as they move (free flow). No buildings, no stands, no grid" },
  { id: "b4", beats: 8, plate: [], say: "Half a running-track lap. One job: hold thirty, keep a safe *gap*.", sayAt: 0.1,
    scene: "overhead, the ring turning like a clock (L5, L6 ours, L7, L8): a ghosted 400 m running-track oval slides in beside the ring at the same scale for 1.2 s, the ring just over half its lap, then fades; the cars hold even gaps, each roof a different muted colour, the tangerine roof marked by a small notch; meter steady at 30" },
  { id: "b5", beats: 6, plate: [], say: "Then somebody eases off. Just for a *blink*.", sayAt: 0.1, reveal: true,
    scene: "a slow push-in toward the top of the ring (L9, labelled reconstruction: which car and when is drawn): ONE grey car's brake lights flash red for 0.3 s and its gap ahead opens a hair; nothing else changes; the meter (the tangerine car, still far behind) holds 30" },
  { id: "b6", beats: 7, plate: [], say: "The car behind brakes a touch harder, to be *safe*.", sayAt: 0.1,
    scene: "the because, shown before it is said (L10): the push-in tracks back down the ring, car by car, each brake light glowing longer and brighter than the last (0.3 s, 0.5 s, 0.8 s), the gaps behind them closing up; a short tick of a brake pedal sound per car, rising in pitch; the meter drops 30 -> 22 as the ripple nears the tangerine car" },
  { id: "b7", beats: 3, plate: [],
    scene: "no voice, no plate: overhead, the red ripple runs backward around the ring in one sweep, a lit dot-by-dot chase against the cars' clockwise flow (the first hint of turn 2, unexplained); meter 22 -> 8" },
  { id: "b8", beats: 6, plate: ["full stop. no cause."], say: "And a few cars back: stopped *dead*.", sayAt: 0.1, turn: true,
    scene: "TURN 1 (L1, L11), about 24 s: snap down to the frame-one angle, but now we see why it is frame one: behind the tangerine car on the ring's curve, every brake light red, the road ahead empty and curving; the meter hits 0 on 'dead' with the music cut (drop 1); the hatchback's eyes in the mirror look around for someone to blame, find no one" },
  { id: "b9", beats: 10, plate: ["how many cars?"], say: "So how packed was this circle? My bet: *hundreds*.", sayAt: 0.1, reveal: true,
    scene: "the guess (X: her bet): overhead again, the ring's cars fade to outlines; three drawn options hang over the infield, '22', '200', '2,000', each with a tiny ring of that many car dots beside it (the 2,000 ring a solid smear); the meter label flips to 'cars on the ring' with '?'; after the line, a slow push-in on the three options and the music stops under the last two beats (drop 2) so the number lands in silence" },
  { id: "b10", beats: 6, plate: ["22 cars."], src: "sugiyama et al., new j. phys., 2008",
    scene: "THE NUMBER (L4, L5): the '200' and '2,000' tags fall away; the outlines on the ring fill back in, and a counter ticks the 22 cars around the ring one by one (a small paper-white number pops above each roof, 1 to 22, the tangerine car is one of them); the meter rolls to 22 labelled 'cars, 230 m ring'; the square hops with the 'Whaaaat?'; the voice rests for the whole beat; source cue holds through b11" },
  { id: "b11", beats: 5, plate: [], say: "I've stood in longer *coffee* queues.", sayAt: 0.4,
    scene: "her reaction (X, joke): a 0.4 s rest before the line; muted it needs its own event: the 22 roof numbers lift off and stack into a short single-file queue beside the ring, small enough to look silly, then drop back onto their roofs" },
  { id: "b12", beats: 7, plate: ["reacts late. brakes more."], say: "Nobody's careless. Our feet are just a beat behind our *eyes*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L10): a side-on strip of three cars pulled out of the ring like a diagram, still drawn in the same lit pixel; car 1 brakes (a short red bar under it), car 2's red bar starts a beat later and is longer, car 3's later and longer again; the three bars read as a staircase growing to the right; literal, no metaphor" },
  { id: "b13", beats: 8, plate: ["a stop-and-go wave"], say: "And the name for it is refreshingly *honest*.", sayAt: 0.1, reveal: true,
    scene: "the name, after the picture (L12): the strip slides back into the ring; overhead, the red knot of stopped cars sits on one side of the ring, packed tight, with open road on the far side; the name lands on the plate only after the knot is visible, and the line only says the name is honest, never reads it; meter back to the tangerine car's speed, 0" },
  { id: "b14", beats: 9, plate: ["the jam goes backward."], say: "Watch the red knot, not the cars. Cars go forward. It *doesn't*.", sayAt: 0.1, turn: true,
    scene: "TURN 2 (L13), about 46 s: the camera starts rotating with the JAM, so the red knot holds still at the bottom of frame while the ring turns the other way beneath it; the cars stream clockwise INTO the knot from one side, stop, and roll OUT of the front; the tangerine car crawls out of the front and speeds off (meter 0 -> 30); a faint chalk arrow on the infield points the knot's way, against the traffic's arrows; the music returns full on 'doesn't'" },
  { id: "b15", beats: 8, plate: ["same speed as highway jams"], say: "Sugiyama's verdict on this tiny jam: 'not different from large ones on *highways*.'", sayAt: 0.1,
    scene: "the nerd footnote (L14, L15): for 2 s the ring shrinks to a small inset as a long straight multi-lane road unrolls beside it, a red knot on it creeping backward at exactly the same screen speed as the ring's knot (no km/h shown, L14); then the road rolls back up into the ring; no skyline, no grid, the same sage verge" },
  { id: "b16", beats: 8, plate: ["born ahead. walks to you."], say: "So the jam you hit didn't start there. Somebody else's blink *did*.", sayAt: 0.1,
    scene: "(L16, ours) overhead with the ring rotating at the jam's speed, the tangerine car comes all the way round the ring from behind toward the knot, now the knot meets it from ahead; on 'did' the camera starts its crane back down toward bumper height behind the tangerine car" },
  { id: "b17", beats: 10, plate: ["one blink, passed back to you"], plateAt: 0.3, say: "So when you're stuck behind nothing? It's not the car in front. It never *was*.", sayAt: 0.1, leak: true,
    scene: "the share line on the plate (L18: a jam from nowhere is one small slow-down, grown car by car, coming backward to you) and the callback in the voice (b2's blame, now cleared; the tangerine car's eyes in its mirror give us one smug look on 'was') and the seam: the crane lands at frame one's height and angle behind the tangerine car as the knot arrives: brake lights ahead switch on one by one from the far end back toward us (the wave visible coming backward), the tangerine car's lights go red last; the meter falls 30 -> 0 and lands on 0 with the line's last word; the road ahead empties and curves away; last frame = frame one within 6/255 (eyes forward, front car's lights lit, exhaust puff phase-matched)" },
  { id: "b18", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Six first beats from different angles; BEATS[0] is the chosen one (o1). Muted 3 s test still to run: o1 against o3 and o5.
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["jam with no crash?"], say: "Bumper to bumper, and up ahead? Nothing. Not a single *cone*.", sayAt: 0.6,
    scene: "PROMISE SHOWN (chosen): behind the tangerine hatchback in a red-lit queue on a curving road that is empty past the front car" },
  { id: "o2", beats: 7, plate: ["22 cars.", "one empty circle."], say: "Nobody crashed, nobody merged, and these twenty-two still got stuck.",
    scene: "NUMBER FIRST: straight overhead on the ring, the knot already formed; rejected, it spends the number before the guess" },
  { id: "o3", beats: 7, plate: ["this jam is reversing."], say: "Every car here goes forward. The jam doesn't.",
    scene: "PARADOX: camera locked to the knot, cars streaming through it the other way (turn 2 as the hook); runner-up, but it spends the second turn" },
  { id: "o4", beats: 7, plate: ["who braked first?"], say: "One of these drivers started all this. Spot them.",
    scene: "PARTICIPATION: overhead ring, 22 roofs, a viewer's hunt for the first brake light; rejected, the honest answer is 'nobody special' and it reads as bait" },
  { id: "o5", beats: 7, plate: ["the car in front?", "innocent."], say: "I always blame this one. Turns out it's not guilty.",
    scene: "HERO'S VIEW: inside the tangerine car's mirror, its eyes rolling back at us; runner-up for the muted test" },
  { id: "o6", beats: 7, plate: ["no exits. no lights."], say: "The most boring road on Earth, and it still jammed.",
    scene: "PLACE FIRST: the empty ring from high above; rejected, nothing moves enough in the first second" },
];

export const CHOICES = {
  default: "a drone shot of a real highway in stop-and-go, then the 2008 ring clip retold car by car, 'it's not your fault, it's physics', a 'phantom jam' label, and the advice 'leave a bigger gap' as the ending",
  collision: "every car in a jam moves forward / the jam itself moves backward; and a road with nothing on it to cause a jam / a jam on it anyway",
  ours: "one road for the whole film: frame one's highway jam is the ring seen from bumper height, and the crane-up reveals the circle; turn 2 is a camera that rotates with the jam instead of the cars, so the red knot stands still and the traffic pours through it. The 'it's not your fault' angle is the field's; the locked-to-the-jam camera and the innocent car in front are ours. Picked over the participation hunt (o4, honest answer is 'nobody') and the paradox-first hook (o3, spends turn 2)",
  constraint: "the camera never leaves the 230 m ring (except the 2 s highway inset at b15, which is drawn as a strip unrolled beside the ring); no crash, cone, exit, light or sign drawn anywhere; no km/h on screen except the hero's own speed",
  risk: "the payoff is a camera move, not a fact: turn 2 depends on the viewer seeing the knot hold still while cars move; and the number (22) is small and plain, carried by Annika's coffee-queue line instead of a big scale picture",
  cut: "beats: the 2018 robot-car ring (Stern et al., 22 cars, 260 m, one autonomous car damped the waves) moved to the caption; the separate 'held look' beat folded into b9; a 'phantom jam' naming beat; lines: 'the most boring road on Earth' (moved to o6 and cut), 'it's not your fault, it's physics' (the field's line), every 'leave a gap' advice line; figures: any backward km/h (not read in the paper's body), the 80.8% and 42.5% from Stern (summary only)",
  signature: "the camera turns with the jam, so the jam stands still and the traffic flows through it backward; and the car in front's eyes rolling back in its mirror, innocent",
};

export const CHARACTER = {
  take: "nobody caused your jam: twenty-two polite drivers on an empty circle made one, and the car you blame is the most innocent car on the road",
  delight: "Sugiyama's own verdict that a 230 m toy jam behaves 'not different from large ones on highways', said with relish as a footnote (b15)",
  joke: "b2 I always blame the car in front (the hero's offended mirror glance); b3 a road with nothing to blame; b6 brakes harder, to be safe (the reason is the problem); b11 coffee queues; b12 our feet a beat behind our eyes; b13 the name is refreshingly honest; b16 somebody else's blink did",
  after: "b11: 'I've stood in longer coffee queues.' after a 0.4 s rest, never the 22 read back",
  bit: "her bet before the number, 'My bet: hundreds.' (b9), wrong by a mile and paid by b11; b2's 'I always blame the car in front' is paid in b17 ('It's not the car in front. It never was.'); b12 (the answer) and b17's plate (the share line) stay plain",
};

// No voice is generated yet: durations come from the dry run. wps is the planning pace.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.2 };

export default {
  title: "why do jams appear out of nowhere?",
  bpm: 120,
  voice: VOICE,
  question: "why do jams appear out of nowhere?",
  follow: { arm: "line", line: "Sugiyama's verdict on this tiny jam: 'not different from large ones on highways.'" },
  close: { closeDur: 1.0, scale: 0.26 },
  // one dominant hue: overcast sage (infield and verge); warm ink shadows; kept: brake-light red and the hero's tangerine
  grade: { hue: 105, pull: 0.1, keep: [2, 24], keepWidth: 22, satCap: 0.9, vibrance: 0.3, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter: the tangerine car's speed (the hero), except the guess and the number, where it counts the cars on the ring (L4)
    label: "speed, km/h", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b3+0.6", over: 1.6, from: 0, to: 30, ease: "out" },
      { at: "b6+1.2", over: 1.8, from: 30, to: 22, ease: "inOut" },
      { at: "b7+0.0", over: 1.4, from: 22, to: 8, ease: "in" },
      { at: "b8+1.6", over: 0.3, from: 8, to: 0, ease: "out" },
      { at: "b9+0.3", over: 0.01, from: 0, to: 0, label: "cars on the ring", text: "?" },
      { at: "b10+0.2", over: 1.4, from: 0, to: 22, ease: "out", label: "cars, 230 m ring" },
      { at: "b13+0.3", over: 0.01, from: 0, to: 0, label: "speed, km/h" },
      { at: "b14+2.4", over: 1.6, from: 0, to: 30, ease: "out" },
      { at: "b17+2.6", over: 2.0, from: 30, to: 0, ease: "in" },
    ],
    payoffAt: "b10+0.2",
  },
  cover: { at: 1.6 },
  publish: {
    source: "Sugiyama et al., 'Traffic jams without bottlenecks', New Journal of Physics 10, 033001 (2008). See research/ledger.md.",
    instagram: { caption: "traffic jams from nowhere: who started this one?\nin 2008, physicists from nagoya put 22 cars on a 230 m ring with no exits and asked everyone to hold 30 km/h. a jam formed anyway, and it moved backward while the cars moved forward. a 2018 ring test in the us got a single self-driving car to damp the waves.\nsource: sugiyama et al., new journal of physics, 2008", hashtags: ["traffic", "trafficjam", "physics", "science"] },
    tiktok: { caption: "traffic jam from nowhere: 22 cars, an empty 230 m ring, a jam anyway, moving backward. source: sugiyama et al., new journal of physics, 2008", hashtags: ["traffic", "trafficjam", "physics", "learnontiktok"] },
    youtube: { title: "why do traffic jams appear out of nowhere?", description: "traffic jams with no crash: in 2008 physicists put 22 cars on a 230 m ring with no exits, lights or merges and asked the drivers to hold 30 km/h. a jam formed anyway and travelled backward around the ring, at the same speed as jams on highways.\nsources: sugiyama et al., new journal of physics 10, 033001 (2008); stern et al., transportation research part c 89 (2018).", hashtags: ["traffic", "physics"] },
  },
  sound: {
    // Sound plan sketch only (no generation, no credits): code-composed music, 0 credits until the owner says otherwise.
    // Arc: a dry funk clavinet and muted kick at frame one (stuck, impatient), lifts with the crane-up into free flow (b3-b4),
    // a rising pedal-tick motif through the ripple (b5-b7), drop 1 on 'dead' (b8), tension through the guess, drop 2 into the number
    // (b9 end -> b10, the square's thunk and "Whaaaat?" are the slam), back in for the answer, full on 'backward' (b14), the frame-one
    // groove again for b17 so the loop closes on the same bar. Hits on Annika's stressed words; only a soft stab under b12's plain answer.
    music: {
      style: "funk", key: "A", mode: "minor", progression: ["i", "iv", "i", "VII"], seed: 2008, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 3 }, { from: "b5", energy: 2 }, { from: "b8", energy: 0 }, { from: "b9", energy: 2 },
        { from: "b10", energy: 0 }, { from: "b11", energy: 1 }, { from: "b12", energy: 2 }, { from: "b14", energy: 4 }, { from: "b16", energy: 3 },
        { from: "b17", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "cone", kind: "stab", level: -4 },
        { at: "b2", word: "front", kind: "stab" },
        { at: "b3", word: "blame", kind: "bass" },
        { at: "b6", word: "safe", kind: "stab" },
        { at: "b8", word: "dead", kind: "impact" },
        { at: "b11", word: "coffee", kind: "stab", level: -4 },
        { at: "b12", word: "eyes", kind: "stab", level: -6 },
        { at: "b13", word: "honest", kind: "bass" },
        { at: "b14", word: "doesn't", kind: "impact" },
        { at: "b16", word: "did", kind: "bass" },
        { at: "b17", word: "was", kind: "stab", level: -4 },
      ],
      drops: [
        { at: "b8+1.6", beats: 4, tail: "cut", slam: false },
        { at: "b9+4.0", beats: 2, tail: "cut", slam: false },
      ],
    },
  },
};
