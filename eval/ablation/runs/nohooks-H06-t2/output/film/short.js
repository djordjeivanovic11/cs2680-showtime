// "traffic jams from nowhere?": the share-first cut (D-063). 112 BPM (about 64 s). Annika tells it fast (voice.speed 1.12 + tempo);
// `*word*` marks the word the music hits. Words on screen are keys only (the question, the live meter, a few labels drawn in scenes).
// Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic or reasoning.
// Constraint (brief): one ring, the whole film. No motorway, no city, no aerial rush hour, no villain car. A small "reconstruction" label
// sits in a corner b1-b16 (the ring, the cars and the drivers are drawn; the track's city and dates are not in the source, so never shown).
// Route: frame one is the payoff picture of the cause: a single-lane ring on an empty lot, cars evenly spaced except one red knot of brake
// lights, everyone in it stopped (L1, L2); the viewer is dared to spot who started it and Annika bets on the yellow car (b2); the rule that
// made the jam (rush hour, always catch up, L4); one driver eases off and each car behind brakes a bit more (L6); turn 1, the jam drives
// backwards while every car goes forward (L7); the yellow car crawls out the front, innocent; one car handed to a controller that holds a
// steady speed (L9); the guess (her bet: a tenth); the held look while the brake lights go dark; the number, 42.5% less fuel (L10; the square
// hops); her corrected bet; the answer (a jam is braking passed backwards car to car); the follow line; turn 2, a trained human did it too
// (L14); the share line (the reason drove off a while ago, L15); the leak; the ring settles back into frame one's knot (the loop).
// Spine: a jam with no cause looks like somebody's fault, but it is a wave of braking that grows as it passes backwards from car to car, so
// it drives the wrong way round the ring and outlives whoever started it; and one car that refuses to pass it on makes the waves fade.
export const BEATS = [
  { id: "b1", beats: 7, plate: ["traffic jams", "from *nowhere*?"], say: "No lights, no crash, and still a *jam*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L1, L2, L3): high three-quarter view of a single-lane ring painted on a sun-bleached empty lot, sage-green verge, no buildings, no other road; about twenty small cars round it, evenly spaced and rolling everywhere except one tight knot at about two o'clock where six cars sit nose to tail, every brake light red (the first thing the eye reads); the meter already reads 24.6 'ring fuel, l/100 km'; the camera begins a slow orbit at 0.5 s and a car at the back of the knot brakes into it (its lights flare: the change at 0.5 s); cars step at 10 fps, the orbit and the light move every frame" },
  { id: "b2", beats: 6, plate: ["spot who", "*started* it"], say: "I'm Annika, and my money's on the yellow *one*.", sayAt: 0.2, reveal: true,
    scene: "the hunt (participation): the orbit continues; a thin dotted ring (drawn, not a box) hops from car to car round the circle as if searching, then settles on the yellow car in the middle of the knot; through its windscreen the hero, a round-faced driver, looks up, caught; on 'one' the driver's eyes go wide (the hero's first reaction)" },
  { id: "b3", beats: 8, plate: ["no lights.", "no *merges*."], say: "The drivers were told: drive like it's rush hour, and always catch *up*.", sayAt: 0.1, reveal: true,
    scene: "the rule (L4, L1): rewind feel without a rewind effect: the knot dissolves and the ring is even again, every car rolling, gaps equal; the camera drops to car height behind the yellow car; small drawn labels on the empty lot read 'no lights', 'no merges' as the camera passes where they would be (nothing there); on 'catch up' every car in view nudges closer to the one ahead at once, like a reflex" },
  { id: "b4", beats: 8, plate: ["each brakes", "a bit *more*"], say: "Someone eases off a hair, the car behind brakes harder, and the next one *stops*.", sayAt: 0.1, reveal: true,
    scene: "the mechanism (L6): from just above, a line of six cars; car one's brake lights blink briefly and dimly; car two's come on brighter and longer; car three's brighter still; by car six the lights are full red and it stops dead on 'stops'; a thin red wave line drawn under the cars grows taller from car to car (show it, then the plate names it); the meter holds 24.6" },
  { id: "b5", beats: 7, plate: ["the jam drives", "*backwards*"], say: "Every car goes one way round. The jam goes the *other*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L7): the camera rises and LOCKS onto the red knot; the cars flow anticlockwise through the frame (enter at the back fast, brake, crawl, leave at the front fast) while the knot itself, and so the camera, creeps clockwise against them; the lot's painted markings slide past the other way to prove it; a small drawn arrow under the knot points backwards" },
  { id: "b6", beats: 5, plate: [], say: "Yellow? *Innocent*.", sayAt: 0.6, reveal: true,
    scene: "the hero's arc (her bet loses, ours; a held two-word line, the picture says the rest): the camera stays locked to the knot; the yellow car reaches the front, crawls out onto open road and speeds up; its driver looks round at the empty ring ahead (no crash, nothing) and then back at us, baffled; the dotted 'suspect' ring pops off it like a soap bubble on 'innocent'; the car behind it brakes as the yellow car leaves (it was just the next one to brake)" },
  { id: "b7", beats: 7, plate: ["one car", "*won't* chase"], say: "So one car got a computer at the wheel, holding one steady *speed*.", sayAt: 0.1, reveal: true,
    scene: "the cure (L9): one plain car in the ring is swapped for the controlled car, white, a roof sensor rack, small lettering 'cat vehicle' (generic look, see the ledger's reconstructions); no face; it rolls at one even pace while the car ahead of it brakes; a gap opens ahead of it and it doesn't close it (the visible 'won't chase', against b3's 'catch up' nudge)" },
  { id: "b8", beats: 7, plate: ["the ring's", "*fuel*?"], say: "I'd say the ring saves a tenth of its fuel. *You*?", sayAt: 0.1, reveal: true,
    scene: "the guess (L12 ours): the camera pulls high above the ring; a drawn fuel gauge needle on the meter's edge twitches; three tags float beside the meter, '10%?', '25%?', '40%+?' (the options, drawn, not claims); behind the controlled car the knot looks thinner" },
  { id: "b9", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; the music drops out under 'you'; seen from above, the brake lights round the ring go dark one by one behind the controlled car, the last knot unclenching into even spacing" },
  { id: "b10", beats: 6, plate: ["*42.5%*", "less fuel"], src: "stern et al., 2018",
    scene: "THE NUMBER (L10, L11): a snap-in on the ring from above, every car evenly spaced and rolling, the controlled car glinting; the meter rolls 24.6 to 14.1 'ring fuel, l/100 km' and the square hops; the '40%+?' tag fills solid; the voice rests. The source cue stays through b11" },
  { id: "b11", beats: 6, plate: [], say: "I said a tenth. It's forty-two and a *half*.", sayAt: 0.3, reveal: true,
    scene: "her reaction (corrects her b8 bet, L13 ours): the '10%?' tag droops and drops off the meter edge; a half-bar rest before 'half'; the yellow car's driver, rolling smoothly past, gives a small satisfied nod" },
  { id: "b12", beats: 9, plate: ["a jam is", "a *wave*"], say: "That's the why: a jam isn't a place. It's braking, passed backwards car to car.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L16): the b4 red wave line returns under a line of human cars and travels backwards along them car to car, lifting each one's brake lights as it passes; then it meets the controlled car, which simply doesn't pass it on, and the line flattens to nothing behind it; plain, no gag" },
  { id: "b13", beats: 5, plate: [], say: "Stick around. Nobody here *chases*.", sayAt: 0.1, follow: true, reveal: true,
    scene: "the follow line (fresh, in her voice, D-062): the controlled car rolls through frame at its one steady speed, a clear gap ahead of it; the camera keeps pace beside it" },
  { id: "b14", beats: 7, plate: ["a human", "did it *too*"], say: "In another run, a trained human did the computer's job. Still *worked*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L14): the same car, but the roof rack dims and a round-faced driver is visible inside, hands unseen, eyes calm; the gap ahead stays open; behind it a few brake lights blink and fade, fewer than before (no figure on screen)" },
  { id: "b15", beats: 8, plate: [], say: "So next time you're stuck for no reason, the reason drove off a while *ago*.", sayAt: 0.1, reveal: true,
    scene: "the share line (L15 ours): the camera locks to a fresh knot once more; far ahead round the ring, out of focus, the car whose brake light first blinked is already rolling away, small, gone round the bend" },
  { id: "b16", beats: 7, plate: [], say: "Nobody did anything wrong. I love that, actually.", sayAt: 0.1, leak: true,
    scene: "the leak (plain) and the seam: the camera rises back to frame one's high three-quarter orbit; the controlled car is a plain car again; the ring settles into frame one's exact state: six cars nose to tail at about two o'clock, every brake light red, the yellow car in the middle; the meter resets to 24.6; last frame = frame 0 within 6/255" },
  { id: "b17", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Ten alternative first beats (hook_check.py), each from a different angle; BEATS[0] is the chosen one (o1, the knot on an empty ring).
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["traffic jams", "from *nowhere*?"], say: "No lights, no crash, and still a *jam*.", sayAt: 1.0,
    scene: "THE CAUSE MISSING (chosen): a ring on an empty lot, one red knot of brake lights, everything else rolling" },
  { id: "o2", beats: 7, plate: ["find who", "*caused* this jam"], say: "Twenty-odd drivers. One of them did this. Go on.", sayAt: 1.0,
    scene: "PARTICIPATION: top-down on the ring, a dotted ring hunting from car to car" },
  { id: "o3", beats: 7, plate: ["this jam is", "going *backwards*"], say: "Watch the red lights, not the cars.", sayAt: 1.0,
    scene: "THE WRONG WAY: camera locked on the knot as cars stream forward through it" },
  { id: "o4", beats: 7, plate: ["one car", "*fixed* this jam"], say: "It just refused to chase the car in front.", sayAt: 1.0,
    scene: "THE CURE FIRST: the controlled car with its sensor rack and an open gap ahead, brake lights going dark behind it" },
  { id: "o5", beats: 7, plate: ["'always catch up'", "made this *jam*"], say: "Those were the drivers' actual instructions.", sayAt: 1.0,
    scene: "THE RULE: a line of cars all nudging closer at once, then a stop" },
  { id: "o6", beats: 7, plate: ["you, stuck.", "*nothing* ahead"], say: "You crawl out the front and there's nothing there.", sayAt: 1.0,
    scene: "VIEWER'S SEAT: through a windscreen, the knot clears onto empty road" },
  { id: "o7", beats: 7, plate: ["a jam on", "an *empty* lot?"], say: "There's nowhere to go, and they're still stuck.", sayAt: 1.0,
    scene: "SCALE: very high, the tiny ring alone on a huge lot, one red dot of brake lights" },
  { id: "o8", beats: 7, plate: ["*42.5%* less fuel.", "one car?"], say: "Change one car out of about twenty and look.", sayAt: 1.0,
    scene: "NUMBER FIRST: the meter rolling 24.6 to 14.1 over an evenly spaced ring" },
  { id: "o9", beats: 7, plate: ["the yellow car", "is *innocent*"], say: "It looks guilty. It isn't. Nobody is.", sayAt: 1.0,
    scene: "THE ACCUSED: the yellow car's driver close, wide-eyed, a dotted ring round the car" },
  { id: "o10", beats: 7, plate: ["a tap on", "the *brake*"], say: "This is how a tap turns into a standstill.", sayAt: 1.0,
    scene: "THE CHAIN: six brake lights in a row, each brighter than the last" },
];

export const CHOICES = {
  default: "rush-hour motorway from a drone, one driver taps the brakes, a red shockwave runs back, 'phantom jam', a clip of the 2008 Japanese ring with 'jamiton' and a backward speed, ending on 'stop tailgating'",
  collision: "a jam needs a cause / an empty ring with nothing on it jams anyway; and every car drives forward / the jam drives backward",
  ours: "one ring and a whodunit with no culprit: the viewer hunts for who started it, Annika bets on the yellow car and loses, and the proof is the cure (one car that won't chase cuts the ring's fuel 42.5%), taken from the 2018 ring rather than the field's 2008 clip. Picked over the viewer's-windscreen lens (second person used recently) and the number-first lens (o8), which spends the payoff in the first second",
  constraint: "one ring, the whole film; no motorway, no city, no aerial rush hour, no villain car; the camera locks to the jam, not to a car, once it forms",
  risk: "the opening promises a culprit and never delivers one; the number is the cure, not the cause, so the answer must land right after it; the field's famous backward speed is left out because I couldn't read it in a primary source",
  cut: "beats: the 'rules forbid smoothing it out on purpose' footnote (L5, to the caption), a merged mechanism beat (b4 and b5 became one); figures: the backward km/h (unverified), Sugiyama's 22 cars, 230 m and 30 km/h (caption), the 80.8% speed-swing figure, Experiment B's 22.1%; lines: 'the physicists actually had to forbid nice driving', 'just the next one to brake' (the picture shows it), 'follow the car that doesn't chase, that's me' (a fifth first-person line), 'nobody wants to hit anybody', 'one calm driver can stop passing it' (said by the picture in b12 instead); pictures: a motorway establishing shot, a map of Arizona",
  signature: "the red knot of brake lights creeping backward round the ring while every car goes forward; 'the reason drove off a while ago'",
};

export const CHARACTER = {
  take: "nobody caused this jam: twenty-odd drivers told to always catch up made it between them, it drives the wrong way, and one boring car undoes it",
  delight: "the drivers' actual written instructions, 'drive as if you were in rush hour traffic' and catch up if a gap opens (S1 §2.2), and the exact 42.5, not 'about 40'",
  joke: "b2 the bet on the yellow car; b5 the flat contradiction (one way round, the jam the other); b6 'Yellow? Innocent.' (held, two words); b11 the corrected bet; b13 the follow line borrows the controlled car's manners; b15 the reason drove off",
  after: "b11: a correction of her own guess, 'I said a tenth. It's forty-two and a half.' (a half-bar rest before 'half')",
  bit: "none; b16 'Nobody did anything wrong. I love that, actually.' is the plain leak: never add a joke to it",
};

// speed 1.12 is the house delivery; tempo is the free atempo on top, to be tuned on the dry run to 3.5-3.7 words a second
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6, speed: 1.12, tempo: 1.4 };

export default {
  title: "why do traffic jams appear out of nowhere?",
  bpm: 112,
  voice: VOICE,
  question: "traffic jams from nowhere?",
  // the follow test (D-062): one true reason to follow on b13, right after the answer; fresh, never a stock line
  follow: { arm: "line", line: "Stick around. Nobody here chases." },
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: sage green (the verge and the bleached lot's shadows); kept: brake-light red, the yellow car
  grade: { hue: 100, pull: 0.1, keep: [0, 50], keepWidth: 24, satCap: 0.95, vibrance: 0.3, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // one meter, only ever the paper's Table 3 (Experiment A, L11): the ring with waves, 24.6 l/100 km, from frame one; rolls to 14.1 at the
    // payoff (the square hops there); resets to 24.6 at the seam so the loop matches frame one.
    label: "ring fuel, l/100 km", unit: "", start: 24.6, decimals: 1,
    segments: [
      { at: "b10+0.2", over: 1.6, from: 24.6, to: 14.1, ease: "inOut", decimals: 1 },
      { at: "b16+2.0", over: 0.01, from: 24.6, to: 24.6, decimals: 1 },
    ],
    payoffAt: "b10+1.8",
  },
  cover: { at: 1.4 },
  publish: {
    source: "Stern et al., 'Dissipation of stop-and-go waves via control of autonomous vehicles: Field experiments', Transportation Research Part C 89 (2018), Table 3, Experiment A; Sugiyama et al., New Journal of Physics 10 (2008) 033001. See research/ledger.md.",
    instagram: { caption: "why do traffic jams appear out of nowhere?\nnobody has to cause them. on a one-lane ring with no lights and no merges, drivers told to drive like it's rush hour and catch up whenever a gap opened made stop-and-go waves by themselves. each car brakes a bit more than the one ahead, and the jam travels backwards while the cars go forwards.\nthen one car was handed to a controller that held a steady speed. in that run the ring's fuel use fell 42.5%. in another, a trained human driver did the same job and it still helped.\nthe first ring test was in japan in 2008.\nsource: stern et al., transportation research part c, 2018", hashtags: ["traffic", "physics", "driving", "science"] },
    tiktok: { caption: "why do traffic jams appear out of nowhere? each driver brakes a bit more than the one ahead, and the jam drives backwards. one steady car cut a ring's fuel use 42.5%. source: stern et al., 2018", hashtags: ["traffic", "physics", "driving", "learnontiktok"] },
    youtube: { title: "why do traffic jams appear out of nowhere?", description: "a traffic jam needs no crash. on a single-lane ring road with no lights or merges, drivers told to drive like it's rush hour made stop-and-go waves by themselves: each car brakes a little more than the one ahead, and the jam moves backwards while the cars move forwards. when one car was handed to a controller that held a steady speed, the waves faded and the ring's fuel use fell 42.5% (experiment a). a trained human driver doing the same job also helped.\nsource: stern et al., transportation research part c 89 (2018); sugiyama et al., new journal of physics 10 (2008).", hashtags: ["traffic", "physics", "driving"] },
  },
  sound: {
    // Sound plan sketch (not generated; the owner decides any spend). Code-composed music (0 credits). Arc: a light, rolling groove from
    // frame one with a stutter in it (the stop-and-go), building through the mechanism (b3-b5, an impact on turn 1), lighter for the
    // hero's exit (b6), calm and even for the controlled car (b7), a rising question (b8), a hard cut under 'you' so the number lands in
    // silence (b9), pad only under the number (the square's thunk and "Whaaaat?" are the slam), the groove back for the answer (b12),
    // a hush then a lift for turn 2 (b14), and frame one's stutter groove again (b16-b17) so the loop closes on the same sound.
    music: {
      style: "pluck", key: "D", mode: "mixolydian", seed: 260, level: -1, drums: "tick",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 3 }, { from: "b5", energy: 4 }, { from: "b6", energy: 2 }, { from: "b7", energy: 2 },
        { from: "b8", energy: 3 }, { from: "b10", energy: 0 }, { from: "b11", energy: 1 }, { from: "b12", energy: 3 }, { from: "b13", energy: 2 },
        { from: "b14", energy: 3 }, { from: "b15", energy: 2 }, { from: "b16", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "jam", kind: "stab", level: -4 },
        { at: "b2", word: "one", kind: "bass" },
        { at: "b4", word: "stops", kind: "impact" },
        { at: "b5", word: "other", kind: "impact" },     // turn 1
        { at: "b6", word: "innocent", kind: "stab" },
        { at: "b11", word: "half", kind: "stab" },       // the corrected bet
        { at: "b12", word: "car", kind: "impact" },      // the answer
        { at: "b14", word: "worked", kind: "bass" },     // turn 2
        { at: "b15", word: "ago", kind: "stab" },
      ],
      drops: [
        { at: "b8+3.0", beats: 3, tail: "cut", slam: false }, // under 'you': silent through the held look until the number's plate
      ],
    },
    // Spot effects from the shared library; levels against the music; spots under a line sit at -6 or lower.
    sfx: [
      { at: 0.0, file: "ui/soft-blip", level: -8 },
      { at: "b1+0.5", file: "vehicles/small-car-skid-t1", level: -12 },       // the car braking into the knot
      { at: "b2+0.3", file: "foley/dial-needle-tick-t1", level: -8 },         // the dotted ring hops car to car
      { at: "b3+0.0", file: "transitions/whip-swish-air-t1", level: -8 },     // drop to car height
      { at: "b4+3.6", file: "vehicles/small-car-skid-t1", level: -6 },        // car six stops
      { at: "b5+0.0", file: "transitions/whip-swish-air-t2", level: -6 },     // the camera locks to the knot
      { at: "b6+1.0", file: "ui/soft-blip", level: -6 },                      // the suspect ring pops
      { at: "b7+0.0", file: "transitions/soft-push-swell", level: -10 },      // the controlled car swaps in
      { at: "b10+0.0", file: "ui/enamel-glint-shimmer-t1", level: -5 },       // the number
      { at: "b14+0.0", file: "transitions/soft-push-swell", level: -10 },     // turn 2
    ],
  },
};
