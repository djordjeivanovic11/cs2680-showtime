// "why do traffic jams come from nowhere?" (eval-h06, things around you). 112 BPM (a beat 0.536 s, a bar 2.143 s). Annika tells the
// whole minute (D-049); words on screen are keys only (the question, the live number, a few labels). `*word*` marks the word the music
// hits. Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our own reading or drawing.
// Constraint (brief): the camera rides the jam or looks straight down on the ring, never follows a car; no drivers, faces, hands or
// pedals; no night highway, no rain. The ring and its 22 cars are our seeded reconstruction drawn to S1's figures.
// Route: frame one, a jam of five stopped cars on a curving road with nothing ahead; the front car leaves at 0.5 s; the green hero joins
// at the back (b2) and leaves out the front (b3) while the jam stays centred and the road slides; the crane up reveals the circle (turn 1,
// "the road ahead is the road behind", her hello); rewind to the even start (does a jam need a cause?); one gap shortens, the slowdown
// grows car to car, the green car stops dead (everyone can blame the car in front); the guess (which way does the jam move?); the number,
// ~20 km/h backwards (the square hops); her reaction; the mechanism named (stop-and-go wave); the answer; turn 2, a 1967 highway seen
// from the air, same speed; bottlenecks are only a trigger; the leak; the follow line; back to frame one.
// Spine: a jam looks like it needs something in the road, but 22 cars on an empty circle jammed anyway, because packed close enough each
// driver's slowdown passes back and grows, and the jam it makes drives backwards at about 20 km/h, on a test track or a real highway.

export const BEATS = [
  { id: "b1", beats: 7, plate: ["a traffic *jam*.", "nothing ahead?"], say: "No crash, no roadworks, and these five are stuck *anyway*.", sayAt: 0.9, reveal: true,
    scene: "frame one (L2, L10, L20): low three-quarter SDF view beside a knot of five stopped cars on one lane of grey asphalt that curves gently away (the curve hints the ring, nobody can tell yet); brake lights lit crimson, a faint exhaust breath; ahead of the front car the road is EMPTY to the top of the frame; overcast slate-blue light, headlights on; the HUD '?' and the square beside 'the jam, km/h ?'. Camera LOCKED to the jam's middle. At 0.5 s the front car's brake lights go off and it pulls away (tyre chirp), the only change; at 2.4 s a sedan rolls in from the bottom edge and stops at the tail, so the knot's centre shifts back and the camera drifts back with it (the ride begins). Sound: idling engines, one chirp, a low music pulse from frame one" },
  { id: "b2", beats: 5, plate: [], say: "This green one joins at the *back*.", sayAt: 0.15,
    scene: "the hero (ours): a small mint-green hatchback, no face, enters from the bottom edge fast (about 40 km/h, L14), brakes; its nose dips and its tail lifts (the reaction), brake lights on; it stops a short gap behind the tail. The camera keeps riding the jam backwards: the lane dashes slide UP the screen. Sound: a brake squeak on the dip (L13)" },
  { id: "b3", beats: 5, plate: [], say: "Out the front, and the jam's still *here*.", sayAt: 0.15,
    scene: "time compresses (the dashes stream faster, a soft whoosh): the green car creeps forward through the knot as cars ahead peel off, reaches the front, squats and pulls away up the screen and out of frame (L13, L14); the knot is still centred, still five cars, new ones arriving at the back (L15). A small chalk mark on the asphalt slides from top to bottom: the road moved, the jam held" },
  { id: "b4", beats: 6, plate: ["*22* cars.", "no bottleneck."], say: "Annika, hi. The road ahead is the road *behind*.", sayAt: 0.3, turn: true,
    scene: "TURN 1 (L1, L2, L20): the camera cranes straight up and tilts to top-down: the curving road closes into a 230 m circle painted on a wide test-track lot, 22 cars around it, the five-car knot at one side, and the empty road ahead of its front car runs all the way round to its own tail. At the centre, a 360-degree camera on a thin pole (the real specific). Small labels: 'nakanihon automotive college track', 'reconstruction'. The green hero is visible just ahead of the knot. A rising whoosh into a soft cymbal on 'behind'" },
  { id: "b5", beats: 6, plate: [], say: "Physicists in Japan asked: does a jam need a *cause*?", sayAt: 0.15,
    scene: "REWIND (L3, L4, L5): a tape-rewind sound; the cars run backwards round the ring and settle evenly spaced, all moving at the same speed; a small scene label 'about 30 km/h each' and a second one 'rule: follow safely' (L4) fade in by the track. Top-down, the camera slowly turns with the ring (one quarter turn over the beat). Meter: 'each car, km/h' 30" },
  { id: "b6", beats: 6, plate: [], say: "It holds. Then one gap gets a little *short*.", sayAt: 0.15,
    scene: "even flow, calm music (L6): the ring turns smoothly for 1.5 s; then one gap, between two cars just ahead of the green hero, visibly shrinks; the car behind it flashes its brake lights once, small. The camera pushes in on that gap from top-down (the punch-in has a reason: the only thing that changes). A single soft tick on 'short'" },
  { id: "b7", beats: 7, plate: ["the slowdown *grows*"], say: "Each driver slows for the car ahead, and so on down the *line*.", sayAt: 0.15,
    scene: "the wobble passes back (L7, L8): brake lights light car by car BACKWARDS round the ring, each a little brighter and longer than the last (the growth, drawn as light; our simulation), the gaps behind bunching; a rising chain of plucked notes, one per car, each a step higher. The camera stays top-down, trucking backwards along the ring with the brake-light front. Meter: 'green car, km/h' falls 30 toward 0 as the front reaches the hero" },
  { id: "b8", beats: 6, plate: ["*stopped*.", "nobody crashed."], say: "Everyone here can honestly blame the car in *front*.", sayAt: 0.3,
    scene: "the green hero stops dead (L9): low SDF view again at its bumper, nose dipped, rocking back once on its springs (the reaction), brake lights full; around it four more stopped cars: the jam is born (five, L10). A deep thud as the meter hits 0. Then on 'front' each of the five cars' brake lights blink once in sequence from back to front (the gag: every car pointing at the next)" },
  { id: "b9", beats: 8, plate: ["which way does", "the jam *move*?"], say: "Everyone's going this way, so I'd guess the jam is *too*.", sayAt: 0.15, reveal: true,
    scene: "the guess: top-down on the whole ring, every car's direction shown by a small pale arrow; the jam knot glows crimson; three drawn options fan out beside the knot as labelled arrows: 'with the cars', 'stays put', 'backwards'. Hold 1 s after the line with the music thinned to a ticking hi-hat (the guess pause). The road under the knot keeps creeping (the clue, there for anyone watching). Meter: 'the jam, km/h ?'" },
  { id: "b10", beats: 6, plate: ["~*20* km/h", "backwards."], src: "sugiyama et al., njp 2008",
    scene: "THE NUMBER (L11, L12): the 'backwards' arrow fills solid; time speeds up 4x top-down: every car keeps going forward while the crimson knot slides the OTHER way round the ring, steadily, keeping its size (L15). Music drops to one low held chord; the square hops with the thunk and 'Whaaaat?'; Annika silent. Meter snaps to -20, label 'the jam, km/h (roughly)'" },
  { id: "b11", beats: 5, plate: [], say: "So the jam's the one going the wrong *way*.", sayAt: 0.2,
    scene: "her reaction (understatement): the camera drops back to the low ride with the jam; the cars stream through it top to bottom on screen; the knot's slide against them reads plainly. Music back in, light" },
  { id: "b12", beats: 6, plate: ["a *stop-and-go* wave"], plateAt: 1.2, say: "The front car escapes, and a new one stops at the *back*.", sayAt: 0.15,
    scene: "the mechanism named (L11, L13): riding the jam, low; small labels 'leaves' at the front car as it squats away and 'joins' at a new arrival as it dips to a stop; the two happen on the line's two halves; then the plate names it in S1's own term. Brake squeak at the back, tyre chirp at the front, a beat apart" },
  { id: "b13", beats: 7, plate: ["packed close, jams", "need no *cause*."], say: "Pack cars close enough, and one tiny wobble grows into a *jam*.", sayAt: 0.15, answer: true,
    scene: "THE ANSWER (L8, L16): top-down, the whole ring; a quick replay at 8x: even ring, one gap shortens, brake lights pass back and grow, the knot forms and slides backwards; a thin pale ring of gaps drawn along the road shows them closing behind the wobble. Plain, full music" },
  { id: "b14", beats: 7, plate: ["real highway, 1967:", "the *same* speed."], say: "Treiterer and Myers caught one from the air, and it *matches*.", sayAt: 0.15, turn: true,
    scene: "TURN 2 (L18): Bayer-dither to a straight multi-lane highway seen from high above (a drawn aerial, never a photo; the shape of S1 Fig. 5's traces: a jam band sliding back over 1-3 km); a faint grid of film-frame edges suggests the 1967 photograph; the same crimson knot, many cars long now, slides backwards along it at the same rate as the ring's. Meter: 'highway jam, 1967, km/h' -20. A camera-shutter click on '1967' lands with the plate" },
  { id: "b15", beats: 7, plate: [], say: "On-ramps just pack cars closer. The paper calls that only a *trigger*.", sayAt: 0.15,
    scene: "the bottleneck, demoted (L17): the camera trucks back along the highway to an on-ramp; merging cars close the gaps (pale gap marks shrinking), and a wobble starts just behind the merge, then slides back the way the ring's did. Small label 'on-ramp'. A light trigger-click sound on 'trigger'" },
  { id: "b16", beats: 6, plate: [], say: "Five cars on a little circle, acting just like a *highway*.", sayAt: 0.15,
    scene: "the leak (L19), plain and quieter: dither back to the ring from above at the slow true speed; the five-car knot slides backwards under the 360-degree camera's pole; the green hero rounds the circle and is about to reach the knot's tail again. Music thins to the pulse" },
  { id: "b17", beats: 4, plate: [], say: "I blame the physics, never the *driver*.", sayAt: 0.1, follow: true,
    scene: "the follow line: the camera descends from top-down toward the low ride beside the knot (the move into the loop starts here)" },
  { id: "b18", beats: 3, plate: [],
    scene: "the loop: the camera settles to frame one's exact pose (low three-quarter, locked to the jam's middle); five stopped cars, the road ahead empty to the top of the frame; the front car's brake lights still on (the 0.5 s pull-away replays as new)" },
  { id: "b19", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats for the hook test (o1 is BEATS[0]).
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["a traffic *jam*.", "nothing ahead?"], say: "No crash, no roadworks, and these five are stuck *anyway*.", sayAt: 0.9,
    scene: "IMPOSSIBLE PICTURE (chosen): riding a five-car jam on a curving road, nothing ahead; the front car pulls away at 0.5 s" },
  { id: "o2", beats: 7, plate: ["*22* cars, one circle.", "jam?"], say: "Nothing on this track but twenty-two cars, and they still *jam*.", sayAt: 0.9,
    scene: "TOP-DOWN RING: the whole 230 m circle, even spacing; at 0.5 s one brake light flickers" },
  { id: "o3", beats: 7, plate: ["the cars go *this* way.", "the jam?"], say: "Every car here is moving forward. Keep your eye on the *red*.", sayAt: 0.9,
    scene: "DIRECTION FIRST: top-down ring at 4x, cars forward, the crimson knot sliding the other way from frame one" },
  { id: "o4", beats: 7, plate: ["this car will", "*stop*. why?"], say: "Nobody ahead of it has crashed, and it's about to stop *anyway*.", sayAt: 0.9,
    scene: "HERO FIRST: the mint hatchback cruising on an empty-looking curve, brake lights ahead starting to glow" },
  { id: "o5", beats: 7, plate: ["a jam, seen", "from *1967*"], say: "Somebody photographed this traffic jam from the air, and it's driving *backwards*.", sayAt: 0.9,
    scene: "AERIAL PAST: a drawn 1967 aerial frame of a highway, the jam band sliding back (needs L18 framing on screen)" },
];

export const CHOICES = {
  default: "an aerial night highway with brake lights rippling back, 'phantom traffic jam', the real ring-experiment footage replayed, one driver tapping the brakes, ending on 'be the driver who leaves a gap'",
  collision: "every car in the jam is moving forward / the jam itself drives backwards at about 20 km/h; and a road with nothing on it / a jam on it anyway",
  ours: "the camera rides the jam, never a car: cars enter at the back, stop, crawl and leave out the front while the road slides past; frame one looks like a real road with nothing ahead, and the crane up reveals a circle where the road ahead is the road behind; the payoff is a speed with a minus sign. Picked over the hero-first lens (o4, a car's story, the field's framing) and the aerial-past lens (o5, needs too much setup)",
  constraint: "the camera locks to the jam or looks straight down on the ring; it never follows a car; no drivers, faces, hands or pedals; no night highway, no rain",
  risk: "the number is a minus sign (-20 while every car reads positive), and the picture leaks the answer before the guess; we let attentive viewers win",
  cut: "beats: a driver's-eye brake-pedal shot, a separate 'free flow holds for a while' beat (merged into b6), a Stern 2018 'one smooth car melts the jam' beat (parked as the next why); figures: the critical density of about 25 cars per km (S1 Fig. 1), the 23-car run, 40 km/h outside the jam as a meter reading, the '3 min later' snapshot; lines: 'phantom jam', any driving advice, 'it's nobody's fault' said straight",
  signature: "the camera riding a jam that slides backwards through cars that all drive forwards; 'So the jam's the one going the wrong way.'",
};

export const CHARACTER = {
  take: "nobody caused this jam, every driver did exactly what they were told, and the jam they made is the one going the wrong way",
  delight: "a five-car jam on a 230 m circle at a car college moves backwards at the same speed as a highway jam photographed from the air in 1967",
  joke: "b1 stuck anyway; b4 the road ahead is the road behind; b8 everyone can honestly blame the car in front; b11 the jam's the one going the wrong way; b17 I blame the physics",
  after: "b11: an understatement, 'So the jam's the one going the wrong way.' (not a bet correction, which gimli-glider used)",
  bit: "the counter: she names Treiterer and Myers, who measured it from the air (b14)",
};

const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6, speed: 1.08 };

export default {
  title: "why do traffic jams come from nowhere?",
  bpm: 112,
  voice: VOICE,
  question: "why do traffic jams come from nowhere?",
  follow: { arm: "line", line: "I blame the physics, never the driver." },
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: overcast slate blue (dry asphalt, cool sky); kept: brake-light crimson (350, never the square's vermilion) and the hero's mint (160)
  grade: { hue: 212, pull: 0.08, keep: [350, 160], keepWidth: 24, satCap: 0.9, vibrance: 0.25, gamma: 0.96, shadow: 0.32, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // the jam's speed is the film's meter; it lends its slot to the cars while the jam forms, then flips negative at the payoff (L12, "roughly")
    label: "the jam, km/h", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1", over: 0.01, from: 0, to: 0, text: "?" },
      { at: "b5+0.4", over: 0.6, from: 0, to: 30, text: null, label: "each car, km/h" },
      { at: "b7+1.0", over: 2.6, from: 30, to: 0, ease: "in", label: "green car, km/h" },
      { at: "b9+0", over: 0.01, from: 0, to: 0, text: "?", label: "the jam, km/h" },
      { at: "b10+0.3", over: 0.01, from: -20, to: -20, text: null, label: "the jam, km/h (roughly)" },
      { at: "b14+0.3", over: 0.01, from: -20, to: -20, label: "highway jam, 1967, km/h" },
      { at: "b16+0", over: 0.01, from: -20, to: -20, label: "the jam, km/h (roughly)" },
      { at: "b18+0.5", over: 0.01, from: 0, to: 0, text: "?", label: "the jam, km/h" },
    ],
    payoffAt: "b10+0.3",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Sugiyama et al., \"Traffic jams without bottlenecks - experimental evidence for the physical mechanism of the formation of a jam\", New Journal of Physics 10, 033001 (2008), doi 10.1088/1367-2630/10/3/033001. See research/ledger.md.",
    instagram: {
      caption: "why do traffic jams come from nowhere?\nphysicists in japan put 22 cars on a 230 m circle with nothing in the way and asked the drivers to hold about 30 km/h. a jam formed anyway: one small slowdown grew car to car until cars stopped. then the jam drove backwards at about 20 km/h, the same speed as jams on real highways.\nsource: sugiyama et al., new journal of physics, 2008",
      hashtags: ["trafficjam", "traffic", "physics", "science"],
    },
    tiktok: {
      caption: "traffic jam from nowhere: 22 cars, an empty 230 m circle, and a jam that drives backwards at about 20 km/h. (sugiyama et al., new journal of physics 2008)",
      hashtags: ["trafficjam", "traffic", "physics", "learnontiktok"],
    },
    youtube: {
      title: "why do traffic jams come from nowhere?",
      description: "why do traffic jams come from nowhere? in an experiment published in 2008, physicists in japan drove 22 cars round a 230 m circle with no bottleneck, asking drivers to hold about 30 km/h and follow safely. small changes in the gaps grew until several cars stopped: a stop-and-go wave that travelled backwards at roughly 20 km/h, the common speed of jams on real highways (compared with a 1967 aerial photo by treiterer and myers). the paper calls a bottleneck only a trigger. the ring and cars in the film are our reconstruction drawn to the paper's figures.\nsource: Sugiyama et al., New Journal of Physics 10, 033001 (2008).",
      hashtags: ["trafficjam", "physics"],
    },
  },
  sound: {
    // plan only (nothing generated): code-composed fallback, 0 credits. A tight, ticking pluck groove with a car-indicator-like tick
    // (cool, mechanical, playful); drops: b9's guess pause (hi-hat only), b10 the number (one low held chord), b16 thins for the leak.
    music: {
      style: "pluck", key: "E", mode: "minor", seed: 112, level: -1, drums: "soft",
      sections: [{ from: "b1", energy: 2 }, { from: "b4", energy: 3 }, { from: "b6", energy: 2 }, { from: "b7", energy: 3 }, { from: "b9", energy: 1 },
        { from: "b10", energy: 0 }, { from: "b11", energy: 3 }, { from: "b14", energy: 4 }, { from: "b16", energy: 1 }, { from: "b17", energy: 2 }],
    },
  },
};
