// "why do jams appear out of nowhere?": 112 BPM (a beat is 0.536 s). Annika tells the whole minute (D-049); `*word*` marks the word the
// music hits. Words on screen are keys only (the question, the live number, a few labels). Every claim is in research/ledger.md (L-numbers in
// the scene notes); "ours" marks our arithmetic or drawing.
// Constraint: one place, the 230 m ring at evening, for the whole film; no road, no city, no drivers' faces, no hands. The past (the 1967
// highway) is only ever a line drawing laid over the ring's asphalt.
// Route: frame one is low behind a white van whose brake lights flare, a knot bunching ahead, the question and the van's speed on screen; the
// empty ring (no crash, no roadwork); the rule (hold thirty, follow); turn 1 (three minutes, five cars standing, no bottleneck); the cause
// (too many, too close); the mechanism (each brake a bit harder, car to car); the guess (which way is the jam moving?); the number (20 km/h
// backwards, the square hops, the voice rests); her reaction (forty one way, twenty the other); the answer (a wave made ahead, driving back to
// you); the nerd footnote (figure five, 1967); the follow line; turn 2 (one car that won't chase: hard brakes 8.58 to 0.12); a person did it
// too; the share line (same distance, same time, less braking) that flows back into frame one.
// Spine: a jam with no crash looks like it came from nowhere, but it was made up ahead and drove back to you, because past a certain crowding
// every small brake grows car to car and the knot travels backwards at about 20 km/h; one car that won't chase gaps nearly erases it.
export const BEATS = [
  { id: "b1", beats: 7, plate: ["nothing ahead.", "so why *stop*?"], say: "Twenty-two cars, one empty circle, nothing in the *way*.", sayAt: 0.6, reveal: true,
    scene: "frame one (L1, ours-3): low behind a small white van on a grey asphalt ring at evening, amber key light from the left, long shadows; its brake lights flare red on frame 1 and three cars ahead bunch, their brake lights stacking; the ring curves away left so 'a circle of cars' reads in 1 s; the meter 'the van, km/h 30' already on; the square pops at 0.4 s; at 0.5 s the van's nose dips" },
  { id: "b2", beats: 4, plate: ["no crash.", "no roadwork."], say: "And that white van just *stopped*.", sayAt: 0.1, reveal: true,
    scene: "crane up and back off the van: the whole ring from above, wide, empty asphalt inside and out, no cone, no sign, no wreck (L4); the van at the bottom of frame sits dead still, brake lights red, the meter drops 30 to 0 (ours-4)" },
  { id: "b3", beats: 6, plate: ["22 cars,", "230 m"], say: "Physicists in Japan gave one rule: hold thirty, *follow*.", sayAt: 0.1, reveal: true,
    scene: "rewind as a quick dither wipe to the start: 22 cars evenly spaced round the painted ring, all rolling (L1, L2); a pole at the centre with a round 360 camera on top (L1 figure 2); a small painted sign 'nakanihon automotive college' on the far fence (L3); the meter back to 30" },
  { id: "b4", beats: 6, plate: ["no *bottleneck*."], say: "Three minutes in, five of them are standing *still*.", sayAt: 0.1, turn: true,
    scene: "the centre camera's view: a clock hand sweeps three minutes in the sky's corner as a tiny dial (L5); at the top of the ring five cars sit nose to tail with brake lights lit while the rest flow (L5, L6); the meter drops to 0 as the van joins the back of the five; a low thud on the stop" },
  { id: "b5", beats: 7, plate: ["too many,", "too *close*"], say: "I'd have blamed one bad driver. The paper blames the *count*.", sayAt: 0.1, reveal: true,
    scene: "top-down, the gaps between cars drawn as thin paper-white bars that shrink as two more cars slot in at the same spacing; no car is singled out (L7); a spotlight sweeps for 'one bad driver', finds an ordinary car, and moves on" },
  { id: "b6", beats: 8, plate: ["each brake a", "bit *harder*"], say: "One tiny brake, and each car behind passes on a bigger *flinch*.", sayAt: 0.1, reveal: true,
    scene: "low tracking along the line of cars from the side: one car's brake lights blink small; the car behind lights brighter and dips its nose more; the next brighter still, a ripple of red growing car by car (L8; the plate says it literally: each brake a bit harder)" },
  { id: "b7", beats: 5, plate: ["cars go →", "the jam goes *?*"], say: "Guess which way the jam is *moving*.", sayAt: 0.1, reveal: true,
    scene: "freeze on the ring from above, cars frozen mid-lap with a white arrow along their direction; three paper-white options drawn round the red knot: an arrow forward, a dot, an arrow backward; a soft tick per option" },
  { id: "b8", beats: 6, plate: ["*20* km/h", "backwards"], src: "sugiyama et al., 2008", reveal: true,
    scene: "the payoff (L9): unfreeze; the centre camera turns slowly AGAINST the cars to keep the red knot in frame while every car streams forward through it; the meter rolls 0 to -20 under the label 'the jam, km/h'; the square hops with the 'Whaaaat?'; the voice rests" },
  { id: "b9", beats: 8, plate: [], say: "Oh, come on. Cars do forty one way, the jam does twenty the *other*.", sayAt: 0.1, reveal: true,
    scene: "her reaction (L6, L9, ours-1): split along the ring, a free car zipping forward with a short '40' streak, the red knot sliding back with a '20' streak half as long; the van comes out of the knot's front and pulls away" },
  { id: "b10", beats: 11, plate: ["a jam is a", "*wave*"], say: "That's your jam from nowhere: made ahead by people already gone, driving back to *meet* you.", sayAt: 0.1, answer: true,
    scene: "the answer (L10): low behind a new car coming round the bend; ahead, the red knot slides back toward it; cars leave the knot's front and drive off, new ones join its back, so the knot keeps its shape while its cars change; the new car's brake lights flare as the knot reaches it" },
  { id: "b11", beats: 6, plate: ["1967 highway,", "same *20*"], src: "treiterer & myers, in sugiyama fig. 5", say: "My favourite bit, figure five: a 1967 highway, the same *twenty*.", sayAt: 0.1, reveal: true,
    scene: "the nerd footnote (L11): the asphalt inside the ring becomes a paper sheet; pencil-drawn car traces from a 1967 aerial photo (our redraw of figure 5's shape, reconstruction) slope up and kink, and a green ruled line marked '20 km/h' cuts back across them" },
  { id: "b12", beats: 6, plate: [], say: "I read traffic papers for fun. Somebody *has* to.", sayAt: 0.1, follow: true, reveal: true,
    scene: "the paper sheet folds itself into a small paper plane that circles the ring once and lands on the centre pole's camera" },
  { id: "b13", beats: 8, plate: ["one car that", "won't *chase*"], say: "A US team added one car that won't chase gaps. It holds the *average*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L12, L13, L14): a wider, paler ring (260 m, desert light, the hue stays amber); the knot is back; one car among them gets a thin mint outline and a small roof sensor; the cars ahead of it pull away and a gap opens in front of it; it does not speed up; the others close their gaps (L13); a human silhouette's hands are NOT shown (L18 is a note only)" },
  { id: "b14", beats: 7, plate: ["hard brakes:", "*8.58* → 0.12"], src: "stern et al., 2018", say: "Per car, per kilometre. *Gone*.", sayAt: 0.1, reveal: true,
    scene: "the payoff of turn 2 (L15): the red knot reaches the outlined car's gap, shrinks into it and does not come out the other side; around the ring, brake-light flares drop from a crowd of red pips to one; the meter switches to 'hard brakes, per car per km' and rolls 8.58 to 0.12" },
  { id: "b15", beats: 7, plate: ["a person did it", "*too*"], say: "Run two, a trained human did it, a bit less *perfectly*.", sayAt: 0.1, reveal: true,
    scene: "(L17) the mint outline moves to an ordinary car with no sensor; the knot shrinks again but leaves two or three red pips flickering; the meter holds" },
  { id: "b16", beats: 7, plate: [], say: "Hold steady, leave a gap: same distance, same time, less *braking*.", sayAt: 0.1, turn: true,
    scene: "the share line (L14): back to the 2008 ring at evening and the white van; two ghost laps side by side, one jerky, one smooth, cross the line together; then the camera drops low behind the van, three cars ahead bunch, its brake lights flare: frame one again (the loop); the meter returns to 'the van, km/h 30'" },
  { id: "b17", beats: 2, plate: [], scene: "close (overlay)" },
];

// Ten alternative first beats (hook_check.py); BEATS[0] is the chosen one (low behind the white van, its brake lights flaring).
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["nothing ahead.", "so why *stop*?"], say: "Twenty-two cars, one empty circle, nothing in the *way*.", sayAt: 0.45, scene: "low behind the white van, brake lights flaring, a knot bunching ahead (chosen)" },
  { id: "o2", beats: 6, plate: ["this jam is", "driving *backwards*"], say: "Every car here goes forward. Watch the red bit.", sayAt: 0.45, scene: "the centre camera turning against the cars to follow the red knot" },
  { id: "o3", beats: 6, plate: ["no crash ahead.", "so *why* stop?"], say: "You've sat in this. Nothing at the front. Nothing at all.", sayAt: 0.45, scene: "the van's dashboard view: brake lights ahead, empty road beyond them" },
  { id: "o4", beats: 6, plate: ["22 cars,", "zero *obstacles*"], say: "Physicists built a jam on purpose, with nothing to cause it.", sayAt: 0.45, scene: "the empty painted ring from a drone height, cars evenly spaced" },
  { id: "o5", beats: 6, plate: ["guess the jam's", "*speed*"], say: "It has one, and it's pointing the wrong way.", sayAt: 0.45, scene: "the frozen ring with three drawn arrows round the knot" },
  { id: "o6", beats: 6, plate: ["one brake,", "*five* cars stopped"], say: "A tiny tap on the brake. Three minutes later, this.", sayAt: 0.45, scene: "one brake light blinking, then the red ripple growing behind it" },
  { id: "o7", beats: 6, plate: ["the jam outlives", "its *cars*"], say: "Every car in that knot gets out. The knot stays.", sayAt: 0.45, scene: "cars leaving the knot's front while new ones join its back" },
  { id: "o8", beats: 6, plate: ["*-20* km/h"], say: "That's the speed of the jam you're about to hit.", sayAt: 0.45, scene: "the meter's negative number beside the red knot" },
  { id: "o9", beats: 6, plate: ["one car", "fixed this *jam*"], say: "It didn't speed up. It didn't change lanes. It just stopped chasing.", sayAt: 0.45, scene: "the mint-outlined car with a gap opening in front of it" },
  { id: "o10", beats: 6, plate: ["it's not the", "*bad* driver"], say: "Sorry, you can't blame the guy in front this time.", sayAt: 0.45, scene: "a spotlight sweeping a line of ordinary cars and finding nobody" },
];

export const CHOICES = {
  default: "'phantom traffic jam' over a drone shot of the Japanese ring or a highway at rush hour; a car brakes, a wave goes back; a stock 'shockwave' animation; 'leave a gap' as advice; the ending 'don't be that driver'",
  collision: "every car on the track is driving forward / the jam they make is driving backward, at half their speed; and a jam with no cause / a cause nobody did",
  ours: "the jam as the only thing moving the wrong way, shown by the ring's own centre camera turning against the cars; the guess is the direction, not the speed; the field's 'one bad driver' is set up as Annika's own wrong bet and broken by the paper's count; the 1967 highway as a pencil footnote on the asphalt. Picked over the driver's-seat lens (second person, too close to the field's default) and the outlives-its-cars lens (kept as the answer beat, not the hook)",
  constraint: "one place, the ring at evening, the whole film; no road, no city, no faces, no hands; the past only as pencil on asphalt",
  risk: "the number is a negative speed ('-20') on the meter, and the payoff is a direction rather than a size; the voice says nothing over the number, so a sound-off viewer must get 'backwards' from the turning camera alone",
  cut: "beats: the 23-car repeat, the critical-density chart, a separate 'free flow' beat, the 79-second first wave; figures: fuel -42.5%, throughput +14.1%, speed spread -80.8% (to the caption); lines: 'phantom jam', 'you are the traffic', 'drive like a robot', every 'here's the thing'; the second 'too' line",
  signature: "the centre camera turning the wrong way to keep the red knot in frame while every car streams the other way; 'Cars do forty one way. The jam does twenty the other.'",
};

export const CHARACTER = {
  take: "a jam isn't a place, it's a thing that moves, the wrong way, and nobody in it did anything wrong; the cause is the count, not a villain",
  delight: "figure five: the 2008 paper lays a green 20 km/h line over a 1967 aerial photo of a real highway, and it fits (L11); and the drivers' whole instruction was 'hold thirty, follow'",
  joke: "b5 the paper blames the count; b9 forty one way, twenty the other; b10 made by people already gone; b12 somebody has to; b15 a bit less perfectly",
  after: "b9: her reaction to the number, 'Oh, come on. Cars do forty one way, the jam does twenty the other.' (never the number read back)",
  bit: "her wrong bet set up in b5 ('I'd have blamed one bad driver') and paid by the turn-2 car that is ordinary in b15; the spotlight gag in b5's picture",
};

// speed and tempo follow the last films' measured pace (about 3.4 words a second); re-tune on the measured takes after the owner's yes
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.4, speed: 1.1, tempo: 1.25 };

export default {
  title: "why do jams appear out of nowhere?",
  bpm: 112,
  voice: VOICE,
  question: "why do jams appear out of nowhere?",
  // the follow test (D-062): one true reason to follow on b12, right after the answer and the footnote
  follow: { arm: "line", line: "I read traffic papers for fun." },
  close: { closeDur: 1.07, scale: 0.27 },
  // one dominant hue: warm evening amber; kept: brake-light red, the mint outline of the turn-2 car
  grade: { hue: 32, pull: 0.1, keep: [358, 160], keepWidth: 26, satCap: 0.95, vibrance: 0.32, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter: the van's speed (a reconstruction of L2/L5 for one car, ours-4), then the jam's own speed (L9: roughly 20 km/h backwards,
    // shown as -20), then the hard brakes per car per km in Stern's best run (L15), then back to the van at 30 for the loop.
    label: "the van, km/h", unit: "", start: 30, decimals: 0,
    segments: [
      { at: "b2+0.2", over: 0.8, from: 30, to: 0, ease: "out", label: "the van, km/h", decimals: 0 },
      { at: "b3+0.1", over: 0.01, from: 30, to: 30, label: "the van, km/h", decimals: 0 },
      { at: "b4+0.6", over: 1.2, from: 30, to: 0, ease: "out", label: "the van, km/h", decimals: 0 },
      { at: "b7", over: 0.01, from: 0, to: 0, label: "the jam, km/h", decimals: 0 },
      { at: "b8+0.3", over: 1.4, from: 0, to: -20, ease: "inOut", label: "the jam, km/h", decimals: 0 },
      { at: "b14+0.3", over: 1.6, from: 8.58, to: 0.12, ease: "inOut", label: "hard brakes, per car per km", decimals: 2 },
      { at: "b16+2.5", over: 0.01, from: 30, to: 30, label: "the van, km/h", decimals: 0 },
    ],
    payoffAt: "b8+1.7",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Sugiyama et al., New Journal of Physics 10, 033001 (2008); Stern et al., Transportation Research Part C 89 (2018), arXiv:1705.01693. See research/ledger.md.",
    instagram: { caption: "why do traffic jams appear out of nowhere? in 2008 physicists in japan put 22 cars on a 230 m circle and asked them to hold about 30 km/h. no crash, no roadwork, and within three minutes five cars were standing still. the jam then drove backwards, against the cars, at about 20 km/h: the same speed jams move on real highways.\na us team later added one car that held the average speed instead of chasing gaps: hard braking fell from 8.58 to 0.12 events per car per km, and fuel use dropped 42.5%.\nsource: sugiyama et al. 2008; stern et al. 2018", hashtags: ["trafficjam", "physics", "driving"] },
    tiktok: { caption: "why do traffic jams appear out of nowhere? 22 cars on an empty circle, no crash, and the jam still forms, then drives backwards at about 20 km/h. source: sugiyama et al., new journal of physics, 2008", hashtags: ["trafficjam", "physics", "driving", "learnontiktok"] },
    youtube: { title: "why do traffic jams appear out of nowhere?", description: "a jam with no crash ahead is a wave: past a certain crowding, each small brake grows a little as it passes from car to car, and the knot of stopped cars travels backwards at about 20 km/h. sugiyama's team showed it in 2008 with 22 cars on a 230 m circle and no obstacle at all. in 2018 stern and colleagues added one car that held the average speed instead of chasing gaps: hard braking fell from 8.58 to 0.12 events per car per km.\nsource: sugiyama et al., new journal of physics 10, 033001 (2008); stern et al., transportation research part c 89 (2018).", hashtags: ["trafficjam", "physics", "driving"] },
  },
  sound: {
    music: {
      // code-composed fallback only; no ElevenLabs plan or spend at the beat-sheet stage (the owner decides after the dry-run estimate)
      style: "pluck", key: "F", mode: "major", seed: 113, level: -1, drums: "tick",
      sections: [
        { from: "b1", energy: 3 }, { from: "b4", energy: 2 }, { from: "b6", energy: 4 }, { from: "b7", energy: 1 }, { from: "b8", energy: 1 },
        { from: "b9", energy: 3 }, { from: "b11", energy: 2 }, { from: "b13", energy: 3 }, { from: "b14", energy: 4 }, { from: "b16", energy: 3 }, { from: "b17", energy: 2 },
      ],
      hits: [
        { at: "b2", word: "stopped", kind: "bass" },
        { at: "b4", word: "still", kind: "impact" },
        { at: "b6", word: "flinch", kind: "impact" },
        { at: "b9", word: "other", kind: "impact" },
        { at: "b10", word: "meet", kind: "bass" },
        { at: "b14", word: "gone", kind: "impact" },
      ],
      // the drop: the guess and the number sit in near silence so the turning camera and the square's hop carry them
      drops: [{ at: "b7+0.2", beats: 6, tail: "cut" }],
    },
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -6 },
      { at: "b3", file: "transitions/whip-swish-air-t1", level: -4 },
      { at: "b4+0.6", file: "ui/heavy-toggle-click-lock-t1", level: -4 },
      { at: "b8+1.7", file: "ui/enamel-glint-shimmer-t1", level: -5 },
      { at: "b11", file: "transitions/dive-whoosh", level: -2 },
      { at: "b13", file: "transitions/whip-swish-air-t2", level: -4 },
      { at: "b14+1.9", file: "ui/heavy-toggle-click-lock-t2", level: -3 },
    ],
  },
};
