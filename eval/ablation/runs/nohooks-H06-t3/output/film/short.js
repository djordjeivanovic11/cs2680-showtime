// "why do traffic jams come from nowhere?" (eval-h06): the beat sheet (share-first cut, D-063). 120 BPM, one music beat = 0.5 s.
// Annika tells the whole minute (D-049) at about 3.6 words a second; `*word*` marks the word the music hits. Words on screen are keys
// only (the question, the live number, a few labels). Every claim is in research/ledger.md (L-numbers in the scene notes); "ours"
// marks our arithmetic or wording, "recon" a labelled reconstruction (the car motion is our baked 22-car simulation, R1).
// Constraint (brief): one road, one ring; the camera never leaves the asphalt: no map, no graph, no lab, no motorway aerial.
// Signature: the camera follows the JAM, not the cars: it drifts backwards with the red knot of brake lights while every car passes
// forwards through it (the reverse follow).
// Route: frame one is the front of a red-lit jam with clean empty road ahead; at 3 s the twist (the jam drives backwards) and Annika's
// hello; the cars pass through it; the crane up reveals it was a circle all along (22 cars, no obstacles, Japan); the run restarts and
// one tiny slowdown grows car by car into a full stop behind nothing (turn 1: on a circle the jam comes round and collects the driver
// who started it); the answer (a wave, not an obstacle) and the paper's verdict; the guess (how many calm cars?), the number (1, the
// square hops), her lost bet, the steady car dissolving the waves, the follow line, the fuel (turn 2: up to 40% less), her leak, and
// the ring dithers back to frame one, where the "nothing ahead" now reads as the answer.
// Spine: a jam with nothing in front of it looks like a mystery, but it is a wave: one small slowdown that every driver behind makes
// bigger, so the jam drives backwards while the cars drive forwards; and because it is a wave and not a wall, one car holding its
// speed steady is enough to erase it.
export const BEATS = [
  { id: "b1", beats: 6, plate: ["traffic jam,", "*nothing* ahead?"], say: "Nobody crashed, no roadworks, nobody's even *merging*.", sayAt: 0.9, reveal: true,
    scene: "frame one (L1): camera LOW at bumper height, locked just ahead of the jam's front car and looking back along it: a long knot of lit red brake lights curving gently away (the ring's bend, not yet readable as a ring), warm late sun raking across the asphalt; the hero's mustard hatchback is third in the knot, the driver's face through the windscreen bored, chin up (no hands visible); the other half of the frame is the road AHEAD, clean, empty, dashed centre line glinting to the horizon. The meter 'brake lights on' 7 beside the square. At 0.5 s the front car's brake lights go off and it rolls away out of frame (a soft tyre tick), and the red knot visibly slides back one car (the first change). Never a top-down motorway; no skyline" },
  { id: "b2", beats: 6, plate: ["the jam drives", "*backwards*"], say: "Annika, hi. Watch the *red*.", sayAt: 0.4, turn: true,
    scene: "the twist (L2), the reverse follow begins: the camera lifts to about roof height and starts drifting BACKWARDS along the road, locked to the red knot; cars arrive at the knot's tail from the bottom of frame, brake lights flare on, crawl through, lights off, roll away out the top; the knot holds its shape in frame while the asphalt slides forwards under it. Muted, the plate plus the sliding road carry it; her hello is a direction, not a claim (rule: hello never on frame one, carries a dare/take)" },
  { id: "b3", beats: 9, plate: [], say: "Every car gets through it, and the jam just grabs whoever's next in *line*.", sayAt: 0.1, reveal: true,
    scene: "the hero's hatchback leaves the front of the knot (its driver's face: brief relief, eyebrows up), accelerates away out of frame; the camera does NOT follow it, it stays on the knot, and a new car (blue estate) brakes into the tail. The meter wobbles 6-8 as cars enter and leave (R1)" },
  { id: "b4", beats: 8, plate: ["*22* cars, a circle,", "no obstacles"], plateAt: 0.3, say: "Physicists in Japan did it on purpose: everyone told to hold *thirty*.", sayAt: 0.2, turn: true,
    scene: "the reveal (L5, L6, L13): a crane up from the knot to high overhead: the road is a closed circle of asphalt (230 m round) on a wide flat field, 22 cars on it, the red knot on one side; nothing on the ring but cars. At 2.0 s the picture Bayer-dithers to the same ring at the run's start (a small 'reconstruction' tag, R1): 22 cars evenly spaced, every brake light off, all rolling at one speed; a small painted '30' on the asphalt (the speed they were asked to hold, L5). The meter drops to 0" },
  { id: "b5", beats: 6, plate: ["one tiny *slowdown*"], say: "Then somebody eases off. Barely a *blink*.", sayAt: 0.1, reveal: true,
    scene: "the trigger (L3): the camera swoops down to the hero's hatchback in the even ring; the driver's eyes drift to the field for a moment; ONE brake light flickers on for about 0.3 s (the transient: a tiny click) and the gap ahead of the car behind shrinks a little. The meter ticks 0 to 1. No phone, no cause shown: the fluctuation is ordinary" },
  { id: "b6", beats: 8, plate: ["it *grows*"], say: "The driver behind brakes a bit harder, and the next, harder *still*.", sayAt: 0.1, reveal: true,
    scene: "the mechanism (L3, ours wording): the reverse follow again, the camera drifting back car by car from the hatchback: each brake light behind comes on a beat later and BRIGHTER/LONGER than the one in front (glow radius grows, each one a slightly lower click in pitch); the gaps compress into a bunching concertina. The meter climbs 1, 2, 4, 7, 9 on the clicks (R1)" },
  { id: "b7", beats: 7, plate: [], say: "A few cars back, someone stops dead behind nothing at *all*.", sayAt: 0.1,
    scene: "the standstill (L4): the camera settles low on a cream van that rolls to a complete stop, its driver (face through the windscreen) leaning sideways to look past the car ahead: open road beyond it, then that car moves off. The meter holds 9. A short tyre squeak; the music thins under 'nothing at all'" },
  { id: "b8", beats: 7, plate: ["meet the *culprit*"], say: "On a circle, your own jam comes round to *collect* you.", sayAt: 0.2, turn: true,
    scene: "turn 1 (L2, L7): overhead, fast: the red knot crawls BACKWARDS around the ring while the cars run forwards, and the mustard hatchback laps round towards it; the camera drops to the hatchback's windscreen: the driver sees red ahead, eyes wide, then the slow resigned blink (the hero's reaction carries the gag muted); its own brake lights join the knot. 'meet the culprit' sits by the hatchback, an arrow-free label" },
  { id: "b9", beats: 8, plate: ["no obstacle.", "just a *wave*."], say: "That's the cause: one small slowdown, made bigger by every driver *behind*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L1, L3): overhead of the whole ring; the brake lights draw the wave as a single red band thickening as it travels backwards; for the line the camera rides the band backward round a quarter of the ring (the signature move, now readable). The answer is said once, plainly; retellable alone" },
  { id: "b10", beats: 5, plate: [], src: "sugiyama et al., 2008", say: "The paper's verdict: a bottleneck's only the *trigger*.", sayAt: 0.1,
    scene: "her nerd aside (L14, S1 abstract): the camera skims low over the empty side of the ring; a single orange traffic cone pops up on the asphalt with a soft knock, the red band reaches it, and the cone is plainly NOT where the band began (it formed behind it, upstream); the cone fades. Source cue on through b10" },
  { id: "b11", beats: 7, plate: ["how many *calm* cars?"], say: "Another team tried the fix. My bet? Half the *ring*.", sayAt: 0.1, reveal: true,
    scene: "the guess (L8, L12): a second ring (paler concrete, a different field, small tag 'another team, 2018'), 22 cars, the red wave already running; beside it the meter label flips to 'calm cars' and shows '?'; on 'half', eleven cars get a soft white outline one by one (her bet, drawn), each with a light tick; the music rises" },
  { id: "b12", beats: 3, plate: [],
    scene: "the held look: no voice; the eleven outlines flicker off together; a slow push-in on ONE plain white car in the ring; the music cuts to silence on the last half-beat so the number slams in" },
  { id: "b13", beats: 6, plate: ["*1* steady car"], src: "stern et al., 2018",
    scene: "THE NUMBER (L9): snap-in; the plain white car (no face, no make, R2) glows white at its edges; the meter reads 'steady cars' 1 and the square hops with the 'Whaaaat?'; behind it, the red wave in the ring flickers, already thinner. The voice rests" },
  { id: "b14", beats: 6, plate: [], say: "One. I lost by ten *cars*.", sayAt: 0.1,
    scene: "her reaction, a correction of her own bet (L12 ours): ten of the eleven ghost outlines from b11 reappear and pop out one by one with ten light ticks (the arithmetic, drawn), leaving the white car alone" },
  { id: "b15", beats: 7, plate: ["holds its *speed*"], say: "Everyone behind it stopped stopping. The waves just died *out*.", sayAt: 0.1, reveal: true,
    scene: "the mechanism of the fix (L10): the reverse follow one last time, now behind the white car: it rolls on at an even speed and lets the gap ahead open and close (no brake light), and behind it each car's brake light comes on dimmer and shorter than the last, then not at all; the red band thins to nothing. The meter label returns to 'brake lights on' and falls 9 to 0 (R1)" },
  { id: "b16", beats: 6, plate: [], say: "I read every paper to the fuel *table*.", sayAt: 0.1, follow: true,
    scene: "the follow line (her nerdiness, true about the channel): overhead, the smooth ring; above each car a small fuel gauge draws itself, needles at rest. No plate (the line is the follow)" },
  { id: "b17", beats: 5, plate: [], say: "Up to forty percent less *fuel*.", sayAt: 0.1, turn: true,
    scene: "turn 2, the scale-up (L11): all 22 gauges twitch at once and settle higher in unison with a single chord; no number on screen (one number per film; the 40% is spoken only)" },
  { id: "b18", beats: 6, plate: [], say: "One calm car, for everybody behind it. Lovely, *actually*.", sayAt: 0.2, leak: true,
    scene: "the leak (plain, the deadpan drops; L9, L10): low behind the white car, golden light, the smooth ring of cars ahead and behind; the hatchback's driver, two cars back, finally relaxed, eyes half-closed in the sun. 'actually' gets no hit" },
  { id: "b19", beats: 4, plate: [],
    scene: "the seam: the camera lowers to bumper height at the front of a fresh red knot on the first ring (the white car is gone: the replay is the uncontrolled ring); the ring's far side Bayer-dithers into frame one's empty road ahead; the knot rebuilt car for car as in frame one, the hatchback third; last frame = frame 0 within 6/255" },
  { id: "b20", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Five alternative first beats (hook_check.py), each from a different angle; BEATS[0] is the chosen one (o1, the empty-road mystery).
// Muted test before lock: o1 against o3 (the backward drift as the first picture) and o4 (the viewer's own commute).
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["traffic jam,", "*nothing* ahead?"], say: "Nobody crashed, no roadworks, nobody's even *merging*.", sayAt: 0.9,
    scene: "EMPTY-ROAD MYSTERY (chosen): low at the front of a red-lit jam, clean empty road ahead; at 0.5 s the front car rolls free and the knot slides back a car" },
  { id: "o2", beats: 6, plate: ["*22* cars. a circle.", "jam anyway?"], say: "No exits, no crashes, nobody merging, and still they *stop*.", sayAt: 0.9,
    scene: "EXPERIMENT FIRST, FROM ABOVE: a drone-high plan of the asphalt circle on a dry field, 22 car roofs, bunched tight on the north side and sparse elsewhere; the field's default picture, told straight (runner-up only if o1 fails the muted test)" },
  { id: "o3", beats: 6, plate: ["this jam is", "going *backwards*"], say: "Every car in it is going forwards. Keep watching the *knot*.", sayAt: 0.9,
    scene: "REVERSAL SHOWN, SIDE ON: a long lens from the verge, the bunch of cars held still in the middle of frame as the road and the grass slide past behind it" },
  { id: "o4", beats: 6, plate: ["your commute's jam?", "*nobody* caused it"], say: "Well. Everybody did. A little *each*.", sayAt: 0.9,
    scene: "YOUR THING, FIRST PERSON: the driver's seat, a coffee cup in the holder and the dashboard clock, the hatchback ahead creeping, then clear road beyond it" },
  { id: "o5", beats: 6, plate: ["*one* car could", "erase this jam"], say: "Not a police car. Not a crane. A very calm *driver*.", sayAt: 0.9,
    scene: "PAYOFF FIRST, CLOSE: the plain white car's wheel and wing mirror at road level, rolling smooth, and behind it a mirror view of cars bunching and unbunching" },
];

export const CHOICES = {
  default: "a motorway aerial of brake lights, 'phantom traffic jam', the Sugiyama ring video from above, a cartoon 'shockwave' arrow, ending on 'keep a big gap' driving advice",
  collision: "a jam with nothing in front of it / a jam that drives backwards while every car drives forwards; and one driver's tiny slowdown makes it / one steady car unmakes it",
  ours: "the camera follows the jam, not the cars (the reverse follow), so the wave is the subject you can see; the ring makes the jam come round and collect the driver who started it; the payoff is the smallest number possible (1) against her bet of half the ring. Picked over the second-person commute (o4, a what-if voice) and the experiment-first ring (o2, the field's default picture)",
  constraint: "one road, one ring; the camera never leaves the asphalt (no map, no graph, no lab, no motorway aerial); the steady car has no face and no make; no number on screen except 22 and 1",
  risk: "the payoff is a fix, not a disaster, and the number is 1; the film's first 3 s show a jam, which every viewer has seen: the empty road ahead has to do all the work",
  cut: "beats: the 2018 throughput gain (15%), the run-by-run fuel and braking figures, a 'be the steady one' driving tip (S3 tests a controlled or trained car, not advice), the 20 km/h backward speed (press only), the conference-report 2001 date; lines: 'traffic is a fluid', 'nobody's fault and everybody's', 'a jam is a rumour that spreads backwards' (a metaphor taking over the mechanism); pictures: a highway at night, a graph of the wave",
  signature: "the red knot holding still in frame while the road slides forwards under it; 'On a circle, your own jam comes round to collect you.'",
};

export const CHARACTER = {
  take: "nobody caused this jam and everybody did, a little each; and the cure isn't a wider road, it's one car that refuses to join in",
  delight: "the physicists who built a traffic jam on purpose on an empty circle and told everyone to hold thirty; and a paper whose verdict demotes the bottleneck to 'only the trigger'",
  joke: "b1 nobody's even merging; b5 barely a blink; b8 your own jam comes round to collect you; b14 the lost bet by about ten cars; b15 everyone stopped stopping",
  after: "b14: a correction of her own b11 bet, 'One. I lost by ten cars.' (arithmetic on the film's ring of 22: half is 11, minus the 1, L12)",
  bit: "the counter: the team that measured it (b4 'physicists in Japan did it on purpose'); b18 'Lovely, actually.' is the leak, never a joke on it",
};

// No voice exists yet: line lengths are estimated from wps until skills/voiceover writes audio/voice-durations.js.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6, speed: 1.12 };

export default {
  title: "why do traffic jams come from nowhere?",
  bpm: 120,
  voice: VOICE,
  question: "why do traffic jams come from nowhere?",
  // the follow test (D-062): one true reason to follow on b16, right after the payoff; fresh, never "a new why every day"
  follow: { arm: "line", line: "I read every paper to the fuel table." },
  close: { closeDur: 1.0, scale: 0.26 },
  // one dominant hue: low-sun amber on asphalt and dry grass; warm umber ink shadows (never purple); kept: brake-light red, the
  // hatchback's mustard and the steady car's white. No dusk gradient, no neon, no skyline.
  grade: { hue: 32, pull: 0.08, keep: [0, 355], keepWidth: 22, satCap: 0.92, vibrance: 0.3, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter: 'brake lights on' is our baked simulation's live count (R1, illustrative); it hands over to 'steady cars' 1 for the
    // payoff (L9), falls to 0 as the waves die (b15) and returns to frame one's 7 for the loop
    label: "brake lights on", unit: "", start: 7, decimals: 0,
    segments: [
      { at: "b1+0.5", over: 0.2, from: 7, to: 6 },
      { at: "b4+2.0", over: 0.3, from: 6, to: 0 },
      { at: "b5+1.2", over: 0.1, from: 0, to: 1 },
      { at: "b6+0.6", over: 0.1, to: 2 }, { at: "b6+1.3", over: 0.1, to: 4 }, { at: "b6+2.0", over: 0.1, to: 7 }, { at: "b6+2.7", over: 0.1, to: 9 },
      { at: "b11+0.4", over: 0.01, from: 9, to: 9, label: "calm cars", text: "?" },
      { at: "b13+0.1", over: 0.01, from: 1, to: 1, label: "steady cars", text: null },
      { at: "b15+0.5", over: 2.4, from: 9, to: 0, ease: "out", label: "brake lights on" },
      { at: "b19+0.5", over: 0.3, from: 0, to: 7 },
    ],
    payoffAt: "b13+0.1",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Sugiyama et al., New Journal of Physics 10, 033001 (2008); Stern et al., Transportation Research Part C 89, 205-221 (2018). See research/ledger.md.",
  },
  sound: {
    // Sound plan (draft; the sound stage writes audio/sound.json and composes the score: 0 credits until the owner's yes).
    // Arc: a light ticking pulse on the jam (b1-b3), a lift on the ring reveal (b4), each brake light a click a step lower in pitch as
    // the wave grows (b5-b6), thin under the standstill (b7), an impact on the culprit (b8), steady under the answer (b9-b10), rising
    // through the guess (b11), a hard cut to silence (b12) so the number lands on the "Whaaaat?" (b13), the groove back smooth and
    // even for the steady car (b15, no clicks: the sound of the waves dying), one chord on the fuel gauges (b17), frame one's pulse
    // again for the seam (b19-b20). Two drops only (b7 thin, b12 cut). Hits on Annika's stressed words; 'actually' (b18) gets none.
    music: {
      key: "D", mode: "mixolydian", seed: 2008, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b4", energy: 3 }, { from: "b7", energy: 1 }, { from: "b8", energy: 3 }, { from: "b11", energy: 3 },
        { from: "b12", energy: 0 }, { from: "b14", energy: 1 }, { from: "b15", energy: 2 }, { from: "b17", energy: 3 }, { from: "b18", energy: 1 },
        { from: "b19", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "merging", kind: "stab", level: -4 },
        { at: "b2", word: "cars", kind: "bass" },
        { at: "b4", word: "thirty", kind: "stab" },
        { at: "b5", word: "blink", kind: "stab", level: -4 },
        { at: "b8", word: "collect", kind: "impact" },
        { at: "b9", word: "behind", kind: "bass" },
        { at: "b14", word: "cars", kind: "stab" },
        { at: "b15", word: "out", kind: "bass" },
        { at: "b17", word: "fuel", kind: "impact" },
      ],
      drops: [
        { at: "b7+2.0", beats: 2, tail: "filter", slam: false },
        { at: "b12+1.0", beats: 1, tail: "cut", slam: false },
      ],
    },
  },
};
