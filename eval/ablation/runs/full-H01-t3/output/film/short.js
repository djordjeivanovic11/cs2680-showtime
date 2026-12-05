// "why do your fingers wrinkle in water?" (eval-h01). 112 BPM. Annika tells the minute at the fast pace (D-061); `*word*` marks the
// stressed word the music hits. Words on screen are keys only (the question, the number, a few labels). Every claim is in
// research/ledger.md (L-numbers in the scene notes); "ours" marks our own framing.
// Constraint (brief): fingertips only, never a whole hand or a face; the camera never leaves the water. One overhead lamp, warm
// bathwater amber, a brushed-steel basin rim, ink-brown shadows. The two fingertips are a labelled reconstruction (L2).
// Route: frame one, two smooth fingertips side by side in the same water, the timer at 0; it runs to 30 and one goes pruney while the
// other stays smooth (the question, by 3 s); the sponge guess; turn 1 (its nerve is cut: no wrinkles; Lewis and Pickering, 1936); the
// mechanism (vessels narrow, the pad shrinks, the skin folds); the doctors' bowl test; then "on purpose?" (Changizi's drainage channels),
// the Newcastle wet-marble test, the guess, the number (12% faster; the square hops), her reaction, the answer, turn 2 (a second lab
// found no difference), her concession, the share line, and the loop back to two smooth fingertips at 0.
// Spine: pruney fingers look like skin soaked in water, but a finger with a cut nerve never wrinkles, because the wrinkles are the nerve
// narrowing the blood vessels so the pad shrinks and the skin folds; whether that helps your grip, two labs disagree.
export const BEATS = [
  { id: "b1", beats: 6, plate: ["two fingers.", "same *water*."], say: "Half an hour in, and only one went *pruney*.", sayAt: 0.9, reveal: true,
    scene: "frame one (L1, L2, L18): underwater macro, camera inside a brushed-steel basin, looking across at two fingertips side by side, pads toward us, both SMOOTH, lit from one overhead lamp through the rippling surface (caustics crawl over the skin); fingerprint ridges crisp; the meter '0' beside the square; tiny 'reconstruction' tag bottom-left. At 0.5 s the timelapse starts (meter rolls to 30 by 2.6 s, label 'minutes in water'): the LEFT pad folds into branching wrinkles in three visible steps, the RIGHT one stays smooth and glossy. A slow lateral slide left to right begins and carries the film until b12 (the one camera move)" },
  { id: "b2", beats: 4, plate: ["why won't this one", "*wrinkle*?"], say: "Water doesn't usually play *favourites*.", sayAt: 0.15,
    scene: "the question by 3 s: the slide settles on the RIGHT fingertip, still smooth; a single bubble rolls off its pad (the 'it's just as wet' proof); the wrinkled one soft-focused behind it" },
  { id: "b3", beats: 6, plate: ["the *sponge* guess"], say: "My guess too: the skin soaks up water and *swells*.", sayAt: 0.15, reveal: true,
    scene: "the wrong idea, drawn and labelled (L5): a cut-away of the left pad's top skin layer drawn as a sponge, water dots marching in, the layer puffing up; the drawing is paper-white line over the lit skin so it reads as a guess, not the truth" },
  { id: "b4", beats: 6, plate: ["nerve cut.", "no *wrinkles*."], say: "Except this finger's nerve is cut, and it stays a *plum*.", sayAt: 0.15, turn: true,
    scene: "turn 1 (L3, L19): the sponge drawing pops like a bubble; x-ray through BOTH fingertips: a thin warm-gold nerve runs into each pad; the left nerve glows and branches into the pad; the right nerve is broken by a clean gap at the base, dark beyond it; the right pad's smooth gloss is the picture of 'plum' (a prune is a dried plum)" },
  { id: "b5", beats: 6, plate: [], say: "Lewis and Pickering wrote that down in nineteen thirty-*six*.", sayAt: 0.1,
    scene: "the nerds (L4): no plate; the camera follows the right finger's broken nerve down; along it, small paper-white handwriting draws itself as if in a case-note margin, 'no wrinkling, 1936'; the gap in the nerve pulses once on 'six'" },
  { id: "b6", beats: 7, plate: ["blood vessels", "*narrow*"], say: "So the bath isn't doing it. *You* are, on the nerve's orders.", sayAt: 0.15, reveal: true,
    scene: "the mechanism, part 1 (L6, L9): back to the LEFT pad in x-ray; its glowing nerve fires (a pulse runs down it) and the red web of tiny blood vessels under the pad narrows in two steps, the red thinning; on 'orders' a second pulse" },
  { id: "b7", beats: 7, plate: ["smaller *pad*,", "same skin"], say: "Less blood in there, so the skin on top has to fold *somewhere*.", sayAt: 0.15, reveal: true,
    scene: "the mechanism, part 2 (L7): cross-section of the left pad, side view: the soft pulp under the skin shrinks a little (an outline of its old size stays as a dotted line); the skin on top, the same length, buckles into ridges and valleys that match the wrinkles we saw in b1 (literal, no metaphor)" },
  { id: "b8", beats: 7, plate: ["a doctor's *test*"], say: "Doctors really use this: warm water, a clock, and smooth means *trouble*.", sayAt: 0.15, reveal: true,
    scene: "the nerd footnote (L8): pull back inside the basin to show both fingertips small against the steel; on the basin wall the lamp's reflection reads as a clock face whose hand sweeps; the smooth fingertip gets a small vermilion-free amber ring (never the square's colour); no hands, no doctor" },
  { id: "b9", beats: 6, plate: ["wrinkles *on purpose*?"], say: "So your body prunes you deliberately. Rude. My money's on *grip*.", sayAt: 0.15, turn: true,
    scene: "the new question (L9): the slide resumes onto the wrinkled pad, pad-on, filling the frame; the wrinkle valleys catch the light like a landscape from above" },
  { id: "b10", beats: 7, plate: ["*drain* channels?"], say: "Changizi's team, twenty eleven: they branch like rivers off a *hill*.", sayAt: 0.15, reveal: true,
    scene: "Changizi's finding (L10): top-down on the wrinkled pad; the valleys light up one by one in water-blue from the fingertip's edge inward until the whole branching network reads as a river map on a hillside; tiny beads of water run out along the channels to the edge" },
  { id: "b11", beats: 6, plate: ["wet *marbles*"], say: "Newcastle timed twenty soaked people moving wet marbles. How much *faster*?", sayAt: 0.15, reveal: true,
    scene: "the guess setup (L11): two wrinkled fingertips pinch a glass marble off the basin floor and carry it up through the water toward a second steel cup; bubbles stream off; the meter resets to 0 under the label 'faster, wet marbles, %'" },
  { id: "b12", beats: 4, plate: [],
    scene: "the held guess (teaching: options drawn): no plate, no voice; the marble hangs mid-carry; three paper-white tags float up beside it, '2%?', '12%?', '40%?'; the music drops out under the end of the question so the number lands" },
  { id: "b13", beats: 6, plate: ["*12%* faster"], src: "kareklas et al., 2013",
    scene: "THE NUMBER (L12): the '12%?' tag fills solid paper-white, the other two sink; the marble drops into the cup with a clean clink; the meter snaps to 12 and the square hops (the 'Whaaaat?'); the voice rests; the source cue holds 3 s" },
  { id: "b14", beats: 5, plate: [], say: "Oh, I *love* that. Free grip, wet hands only.", sayAt: 0.1, reveal: true,
    scene: "her reaction (L13): a smooth fingertip (the right one, cut nerve) tries a DRY marble on the basin rim above the waterline seen from below through the surface, and a wrinkled one does the same: both lift it at the same moment (dry: no difference); the camera stays under water looking up through the meniscus" },
  { id: "b15", beats: 7, plate: ["not soggy.", "*squeezed*."], say: "Your nerve narrows the vessels, the pad shrinks, and the skin *folds*.", sayAt: 0.15, answer: true,
    scene: "THE ANSWER (L6, L7): one continuous shot of the left pad: nerve pulse, vessels thin, pad shrinks, wrinkles form, in about 2 s (a recap of b6-b7 at speed, the same drawing language, nothing new)" },
  { id: "b16", beats: 6, plate: ["second lab:", "no *difference*"], src: "haseleu et al., 2014", say: "Ah. There goes my *money*.", sayAt: 0.3, turn: true,
    scene: "turn 2 (L14, L15): the marble in the cup bobs back up out of it (a reversal, light and comic); the '12%' tag beside the square stays, and a second paper-white tag hangs beside it, '0%', both labelled small with their years; the meter holds 12 (never shows a number of ours)" },
  { id: "b17", beats: 6, plate: [], say: "A Berlin lab, and honestly? The nerves are settled; the grip's still a proper *fight*.", sayAt: 0.1,
    scene: "her concession (L15, L16): the two tags turn slowly like a scale balancing, neither winning (event 1); on 'nerves' the camera drifts down past them to the two fingertips, one pruney, one smooth, side by side again as in frame one (event 2, about 1.8 s in)" },
  { id: "b18", beats: 6, plate: ["wrinkles need", "a working *nerve*."], say: "Next bath, you're running a nerve *test*.", sayAt: 0.2, follow: true,
    scene: "the share line (L17): the tags drift up and out through the surface; the wrinkled fingertip slowly relaxes smooth again in a reverse timelapse (the meter rolls back from 30 to 0, label 'minutes in water'); the slide returns right to left to frame one's framing" },
  { id: "b19", beats: 4, plate: [],
    scene: "close (overlay): frame one exactly (two smooth fingertips, same caustics phase, meter 0, the reconstruction tag), collapsed into the square inside the loop seam; last frame = frame 0" },
];

// Alternative first beats, each from a different angle; BEATS[0] is o1. Muted 3 s test before lock: o1 against o3 and o5.
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["two fingers.", "same *water*."], say: "Half an hour in, and only one went *pruney*.", sayAt: 0.9,
    scene: "CONTRAST SHOWN (chosen): two fingertips side by side under water, the timer runs, one wrinkles and one stays smooth" },
  { id: "o2", beats: 6, plate: ["your fingers,", "*on purpose*"], say: "That's not the bath. That's you, doing it.", sayAt: 0.9,
    scene: "REVERSAL: a single pad wrinkling in timelapse while a nerve pulse fires through it in x-ray" },
  { id: "o3", beats: 6, plate: ["a nerve test", "in a *bowl*?"], say: "The cheapest test in medicine is a bowl of warm water.", sayAt: 0.9,
    scene: "DETAIL NOBODY SHOWS: a steel basin from below, the lamp's reflection sweeping like a clock hand, one fingertip refusing to wrinkle" },
  { id: "o4", beats: 6, plate: ["wet marble:", "*wrinkled* or smooth?"], say: "One of these fingertips is quicker. Pick.", sayAt: 0.9,
    scene: "TEST / PARTICIPATION: two fingertips, one pruney one smooth, racing to lift a marble off a basin floor" },
  { id: "o5", beats: 6, plate: ["rivers on", "your *fingertip*"], say: "Map that and it drains like a hillside.", sayAt: 0.9,
    scene: "SCALE / SPECTACLE: top-down on a wrinkled pad that reads at first as an aerial river map, the camera rising to reveal the fingertip" },
  { id: "o6", beats: 6, plate: ["*30* minutes.", "one finger, smooth."], say: "Everything else in this bath went wrinkly.", sayAt: 0.9,
    scene: "NUMBER: the timer at 30 beside a row of pruney fingertips with one smooth one at the end" },
];

export const CHOICES = {
  default: "a hand in a bubble bath, 'your skin soaks up water', the reveal 'it's your nerves', tyre treads on a wet road, a marble test, '12% faster', end",
  collision: "a wrinkle that looks like water damage / a finger with a cut nerve that stays smooth in the same water; and a body that wrinkles you on purpose / two labs that can't agree what for",
  ours: "the smooth, nerve-cut fingertip beside the pruney one from frame one, so the proof is the first picture and the question; underwater macro where the skin is the landscape; and a second turn that undercuts our own number on purpose",
  constraint: "fingertips only, never a whole hand or a face; the camera never leaves the water",
  risk: "the film's one number is contradicted eight seconds after it lands, and Annika loses her own bet out loud",
  cut: "beats: toes, salt water vs fresh, the anaesthetic cream, 'why not wrinkled all the time', primate evolution, a separate 1936 case-note card; pictures: tyre treads, a bubble bath, a whole hand; lines: 'like tyre treads', 'evolution's rain tyres', a second river joke, 'your fingers are smarter than you think' (a stock line)",
  signature: "two fingertips in the same water, one pruney, one smooth as a plum, and the reason is a cut nerve",
};

export const CHARACTER = {
  take: "the bath doesn't wrinkle you, your own nerves do it on purpose, and two labs still can't agree what for, which is the best part",
  delight: "the cut-nerve finger that stays smooth, written down by Lewis and Pickering in 1936; and that doctors turned it into a test with a bowl of water",
  joke: "b2 water doesn't play favourites; b4 it stays a plum (a prune is a dried plum); b6 you are, on the nerve's orders; b9 rude; b16 there goes my money",
  after: "b14: a plain reaction, then the reframe, 'Oh, I love that. Free grip, wet hands only.' (never the number read back)",
  bit: "the bet she loses: 'my money's on grip' (b9) paid by 'there goes my money' (b16), inside this film only",
};

// Pace (D-061): speed 1.12; tempo is tuned on the free dry run at the voiceover stage (not run here: no voice generated).
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.5, speed: 1.12 };

export default {
  title: "why do your fingers wrinkle in water?",
  bpm: 112,
  voice: VOICE,
  question: "why do your fingers wrinkle in water?",
  follow: { arm: "line", line: "Next bath, you're running a nerve test." },
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: warm bathwater amber under one lamp; ink-brown shadows; kept: the vessels' red and the nerve's gold
  grade: { hue: 36, pull: 0.1, keep: [0, 48], keepWidth: 22, satCap: 0.95, vibrance: 0.3, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // a timer, then a percentage: minutes in water 0 -> 30 (the Newcastle soak, L18, ours); then '% faster, wet marbles' 0 -> 12 at the
    // number (L12); held through turn 2 (the second lab's result is a tag, never the meter); back to minutes 30 -> 0 for the loop.
    label: "minutes in water", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1+0.5", over: 2.1, from: 0, to: 30, ease: "inOut", label: "minutes in water", decimals: 0 },
      { at: "b11+0.4", over: 0.01, from: 0, to: 0, label: "faster, wet marbles, %", decimals: 0 },
      { at: "b13+0.3", over: 0.6, from: 0, to: 12, ease: "out", label: "faster, wet marbles, %", decimals: 0 },
      { at: "b18+0.4", over: 0.01, from: 30, to: 30, label: "minutes in water", decimals: 0 },
      { at: "b18+0.5", over: 2.2, from: 30, to: 0, ease: "inOut", label: "minutes in water", decimals: 0 },
    ],
    payoffAt: "b13+0.9",
  },
  cover: { at: 2.8 },
  publish: {
    source: "Kareklas, Nettle & Smulders, Biology Letters 2013; Haseleu et al., PLoS ONE 2014; Wilder-Smith & Chow, Muscle & Nerve 2003; Lewis & Pickering, Clinical Science 1936. See research/ledger.md.",
  },
  // Sound plan: the score-and-sfx stage writes it (not part of this beat sheet). Two drops planned: b12 (into the number) and a short
  // hush on b16's reversal; hits on Annika's stressed words; sound gags: the marble's clink (b13) and its bob back up (b16).
};
