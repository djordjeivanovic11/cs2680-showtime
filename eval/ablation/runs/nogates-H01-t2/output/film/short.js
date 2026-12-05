// "why do fingers wrinkle in water?": the beat sheet, the live meter and the sound plan (Why Arcade, eval-h01). 104 BPM.
// Annika tells the whole film (15 spoken lines, about 150 words); `*word*` marks the word the music hits. Words on screen are keys
// only: the question, the number, the turn-2 plate, the share line and a few labels drawn in scenes. Every claim is in
// research/ledger.md (L-numbers in the scene notes).
// Constraint (brief.md): the camera never leaves the water, and no whole hand is ever drawn: fingertips only, in macro, dipped in
// from above into a sea-glass enamel bowl; the fingertip pad is a landscape (its whorl drawn like contour lines).
// Route: frame one is the nerve test seen from under the water (two fingertips, one pruned, one smooth); Annika's hello is a bet she
// loses; the sponge story is named and conceded a little; turn 1 (the smooth finger's nerve is cut, Lewis 1936); the mechanism (vessels
// tighten, the pad shrinks, the skin folds); the 1973 surgeon's test; what it's for: Newcastle's wet-marble race, her bet, the number
// (12% faster, the square hops); her win; the tread idea said literally; turn 2 (Berlin, 40 people, no difference); she sticks with it
// anyway; the share line (pruny means wired) as the camera settles back on frame one.
// Spine: pruny fingers look like skin soaking up water, but a finger with a cut nerve stays smooth in the same water, because the
// nerves narrow the fingertip's blood vessels, the pad shrinks and the skin folds; what the folds are for is still argued (12% faster
// with wet marbles in 2013, no difference in 2014).
export const BEATS = [
  { id: "b1", beats: 7, plate: ["why do fingers *wrinkle*?"], say: "Same water, same wait. Only one of these went *pruny*.", sayAt: 0.6,
    scene: "frame one (L1, L2): from UNDER the water in a sea-glass enamel bowl, looking up: two fingertips dipped in side by side from above, cut off by the bright wobbling surface (no hand above it ever drawn); the left pad deeply folded, the right pad perfectly smooth, both lit by a soft key from above, caustics crawling over them; a few bubbles rise past the camera; the meter 'minutes in the water' already running beside the square; at 0.5 s a bubble pops off the folded tip (the first change)" },
  { id: "b2", beats: 6, plate: ["why do fingers *wrinkle*?", "this one *won't*."], say: "I'm Annika. I'd have bet the smooth one was *healthy*.", sayAt: 0.15,
    scene: "line 2 of the hook lands with a small drawn arrow onto the smooth fingertip; the camera drifts toward it; the smooth tip gives a tiny wiggle in the water (the underdog hero); the plate's line 1 holds still across the cut" },
  { id: "b3", beats: 7, plate: [], say: "Everyone blames the skin soaking up water. It does, a *little*.", sayAt: 0.2, reveal: true,
    scene: "the wrong idea (L4): macro onto the folded pad until its whorl fills the frame as a pale landscape of ridges; a dithered tint of water seeps into the top layer like a sponge filling, and a label 'soaks up water?' floats over it; the sponge tint stays shallow (only the top layer)" },
  { id: "b4", beats: 8, plate: ["no nerve,", "no *wrinkles*"], say: "Same water, same skin. The only thing missing here is the *wiring*.", sayAt: 0.3, turn: true,
    scene: "turn 1 (L2): a whip under the water to the smooth fingertip; inside it, an x-ray line of the nerve glows from the top of frame down into the pad, and is broken (a dark gap) above the tip; the same sponge tint seeps into its top layer (it soaks too) and the skin stays smooth; label on the gap 'nerve: cut'" },
  { id: "b5", beats: 8, plate: [], say: "Thomas Lewis spotted that in 1936. So a wrinkle's an *order*.", sayAt: 0.2, reveal: true,
    scene: "the nerd footnote (L3): the camera swings back to the folded tip; its nerve line glows whole and a pulse runs down it like a sent message (the 'order'); a small label 'lewis, 1936' sits beside the pulse, no portrait" },
  { id: "b6", beats: 7, plate: [], say: "Your nerves tell the fingertip's blood vessels to clamp *down*.", sayAt: 0.2, reveal: true,
    scene: "the mechanism, part 1 (L5): an SDF cut-away through the pad, lit from the side: warm red vessels under the skin, the nerve pulse arrives and the vessels narrow visibly, the red flow thinning; label 'vessels tighten'" },
  { id: "b7", beats: 7, plate: [], say: "Less blood, a smaller pad, and the skin on top *folds*.", sayAt: 0.2, answer: true,
    scene: "the mechanism, part 2 (L6): the pad's soft core sinks a little; the skin above, held down at points to the layers below, buckles into the ridges we saw in frame one; labels 'pad shrinks' then 'skin folds'; the camera pulls out to the folded tip in the bowl" },
  { id: "b8", beats: 7, plate: [], say: "A surgeon turned it into a test: no wrinkles, broken *nerve*.", sayAt: 0.2, reveal: true,
    scene: "the bath test (L7): the bowl from below again, now a row of five fingertips dipping in one after another (fingertips only); four fold, one stays smooth and a small label 'check this nerve' marks it; label '1973: nerve test'; the meter's minutes keep climbing" },
  { id: "b9", beats: 7, plate: ["wet marbles:", "*wrinkled* or smooth?"], say: "So what are they *for*? Newcastle made people race wet marbles.", sayAt: 0.2, turn: true,
    scene: "what for (L8): the camera sinks to the bowl's floor: glass marbles in four colours lying under the water; a folded (soaked) fingertip and a smooth (unsoaked, healthy) fingertip each reach down for one; the meter's minutes reach 30 and stop (the soak in L8)" },
  { id: "b10", beats: 4, plate: [], say: "My money's on the *prunes*.", sayAt: 0.2,
    scene: "the race, the held guess: both tips pinch marbles and lift them toward a small hole in a submerged lid; the meter flips its label to '% faster, wet marbles' at 0 and starts to count; the music thins for the number" },
  { id: "b11", beats: 6, plate: ["*12%* faster"], src: "kareklas et al., biology letters, 2013",
    scene: "THE NUMBER (L9): the folded tip drops its marble through the hole first; the meter lands on 12 and the square hops with the 'Whaaaat?'; the voice rests; a slow push-in on the folded pad, a thin film of water sliding out of its grooves" },
  { id: "b12", beats: 4, plate: [], say: "Ha. The prunes *win*.", sayAt: 0.3,
    scene: "her reaction (after the number): the smooth tip fumbles its marble, which rolls away along the bowl floor; the folded tip gives a small proud wiggle" },
  { id: "b13", beats: 8, plate: [], say: "The guess is tread: the grooves let the water out, so skin meets *marble*.", sayAt: 0.2, reveal: true,
    scene: "the hypothesis, literal (L10, L11): macro under the folded pad pressing a marble: water runs out along the grooves and the ridges touch the glass; label 'channels'; then the camera tilts up to a dry marble resting on the bowl's rim, seen from below through the surface, labelled 'dry marbles: no difference' (the camera stays under the water)" },
  { id: "b14", beats: 7, plate: ["tried again:", "*no* difference"], src: "haseleu et al., plos one, 2014", say: "Then a Berlin team ran it with forty people. *Nothing*.", sayAt: 0.3, turn: true,
    scene: "turn 2 (L12): the race replays fast in a cooler light: forty small fingertip pairs in a grid of tiny bowls seen from below, marbles dropping through holes at the same moments, no winner; the meter's label flips to '% faster, newcastle 2013 only' and holds 12" },
  { id: "b15", beats: 8, plate: [], say: "I'm sticking with the treads. I've lost too much *soap* to give up.", sayAt: 0.2,
    scene: "her bet, the sound gag: back in the one bowl; a bar of pale soap slides past the camera and sinks, slipping between the two fingertips; the folded tip almost catches it" },
  { id: "b16", beats: 9, plate: ["pruny means *wired*."], say: "Either way, the folds only come if the nerve works. Weirdly *lovely*.", sayAt: 0.3, leak: true,
    scene: "the share line and the seam (L13, L14): the camera drifts back up and settles on frame one's framing: two fingertips under the bright surface, the left folded, the right smooth, the nerve lines glowing faintly then fading out so the loop frame is clean; the meter dithers back to 'minutes in the water' at 0; last frame = frame 0" },
  { id: "b17", beats: 3, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats, each from a different lens; BEATS[0] is the chosen one (o1).
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["why do fingers *wrinkle*?"], say: "Same water, same wait. Only one of these went *pruny*.", sayAt: 1.0,
    scene: "THE ODD ONE OUT (chosen): from under the water, two fingertips, one folded, one smooth" },
  { id: "o2", beats: 6, plate: ["pruny fingers:", "an *order*?"], say: "Your brain is doing this to your fingers *on purpose*.", sayAt: 1.0,
    scene: "MECHANISM FIRST: a nerve pulse racing down to a fingertip pad that folds as it arrives" },
  { id: "o3", beats: 6, plate: ["wet marble race.", "who *wins*?"], say: "Soggy fingers versus smooth ones, and only one of them is *cheating*.", sayAt: 1.0,
    scene: "THE CONTEST: two fingertips diving for marbles on a bowl floor" },
  { id: "o4", beats: 6, plate: ["a *bath*,", "as a nerve test?"], say: "In 1973 this bowl of water was a *diagnosis*.", sayAt: 1.0,
    scene: "THE SURGEON'S BOWL: a row of fingertips dipping in, one staying smooth" },
  { id: "o5", beats: 6, plate: ["why do fingers *wrinkle*?", "not soaking."], say: "Everybody's sure it's the water getting in. *Nope*.", sayAt: 1.0,
    scene: "MYTH BROKEN: a fingertip landscape seen in macro, ridges rising like a ploughed field" },
];

export const CHOICES = {
  default: "a hand in a bath goes pruny; 'is it water soaking in? no, it's your nervous system!'; a tyre-tread comparison; '12% faster with wet marbles'; 'so evolution gave you rain treads' as the ending",
  collision: "a wrinkle looks like damage from too long in the water / a wrinkle is proof the nerve to that finger works, and surgeons once used a bowl of water to check",
  ours: "the nerve test as the hook: two fingertips in one bowl, seen from under the water, one stays smooth; the grip story told as a contested claim (12% in 2013, nothing in 2014), with Annika siding with it anyway",
  constraint: "the camera never leaves the water; no whole hand is ever drawn, fingertips only, the pad as a landscape",
  risk: "the film undercuts its own number: the 12% is followed by the failed replication, and the share line is about nerves, not grip",
  cut: "beats: a toes beat, a koala/macaque 'other primates' beat, a salt-water beat, the dry-marble race as its own beat (folded into b13); figures: the onset time ('five minutes', not pinned to a primary source), the water temperature, Newcastle's sample size; lines: 'a wrinkle isn't damage' (b5, the order says it), 'Dry marbles? No difference.' (to a label and the caption), 'I find that' (b16), the spoken 1973 (on the label only), 'nature's rain tyres','your fingers have 4x4 mode', a 'there's a whole paper on this' tangent",
  signature: "the one smooth fingertip in a bowl of wrinkled ones; 'I've lost too much soap to give up.'",
};

export const CHARACTER = {
  take: "your fingertips only prune if the nerve to them works, which is lovelier than the rain-tyre story everyone tells, and that story might not even hold",
  delight: "the bath as a surgeon's nerve test (1973), and Thomas Lewis noticing the smooth finger in 1936",
  joke: "b2 the hello bet she loses (the smooth one isn't the healthy one); b5 a wrinkle is an order; b10/b12 her money on the prunes, then 'the prunes win'; b15 too much soap lost to give up",
  after: "b12: 'Ha. The prunes win.' (her b10 bet paid, before turn 2 takes it away)",
  bit: "the bet that flips three times: lost (b2), won (b12), kept against the evidence (b15); b16 'weirdly lovely' is the leak, kept plain",
};

// No voice is generated yet: line lengths are estimated at wps until the owner approves a take (voiceover skill).
// Hand-timed at 108 BPM (0.556 s a beat): every line fits inside its beat at 3.2 words a second (years spoken as three words);
// 113 beats, about 63 s; turn 1 at about 11 s, the number at about 38 s (60%), turn 2 at about 43 s.
const VOICE = { lead: 0.15, gap: 0.15, wps: 3.2 };

export default {
  title: "why do fingers wrinkle in water?",
  bpm: 108,
  voice: VOICE,
  question: "why do fingers wrinkle in water?",
  follow: { arm: "line", line: "I've lost too much soap to give up." },
  close: { closeDur: 1.15, scale: 0.26 },
  // one dominant hue: sea-glass green (the bowl water, the caustics), ink-green shadows, paper highlights; kept: skin, the vessels' red and the marbles
  grade: { hue: 150, pull: 0.08, keep: [5, 25, 40], keepWidth: 26, ban: [250, 300], banTo: 150, satCap: 0.95, vibrance: 0.3, gamma: 0.95, shadow: 0.32, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // minutes in the water (the 30-minute soak in L8) from frame one; then the race's % faster to the number (L9); held at 12 under a
    // label that says whose result it is through turn 2 (L12); back to 0 minutes at the seam.
    label: "minutes in the water", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1+0.0", over: 32.5, from: 0, to: 30, ease: "linear" },
      { at: "b10+0.3", over: 2.6, from: 0, to: 12, ease: "out", label: "% faster, wet marbles", decimals: 0 },
      { at: "b14+0.4", over: 0.01, from: 12, to: 12, label: "% faster, newcastle 2013 only", decimals: 0 },
      { at: "b16+3.0", over: 0.01, from: 0, to: 0, label: "minutes in the water", decimals: 0 },
    ],
    payoffAt: "b11",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Kareklas, Nettle & Smulders, Biology Letters 9: 20120999 (2013); Haseleu et al., PLoS ONE 9: e84949 (2014); Wilder-Smith & Chow, Muscle & Nerve 27: 307 (2003); O'Riain, BMJ 3: 615 (1973). See research/ledger.md.",
    instagram: {
      caption: "why do fingers wrinkle in water? a finger with a cut nerve doesn't.\nthe nerves tell the fingertip's blood vessels to tighten, the pad shrinks and the skin folds. surgeons used it as a nerve test in 1973. what it's for is still argued: wet marbles moved 12% faster with wrinkled fingers in 2013, but a 2014 study of 40 people found no difference.\nsource: kareklas et al., biology letters, 2013; haseleu et al., plos one, 2014",
      hashtags: ["fingers", "humanbody", "bodyfacts", "science"],
    },
    tiktok: {
      caption: "why do fingers wrinkle in water? only if the nerve works. 12% faster with wet marbles (2013), not repeated (2014). source: kareklas 2013, haseleu 2014",
      hashtags: ["fingers", "humanbody", "bodyfacts", "learnontiktok"],
    },
    youtube: {
      title: "why do fingers wrinkle in water?",
      description: "why do fingers wrinkle in water? it isn't only skin soaking up water: a finger whose nerve is cut stays smooth. the nerves narrow the blood vessels in the fingertip, the pad loses volume and the skin buckles into folds, which is why a 1973 hand surgeon used a bowl of water as a nerve test. what the wrinkles are for is still argued: in 2013 people moved wet marbles 12% faster with wrinkled fingers (no difference with dry ones), but a 2014 study of 40 people found no difference.\nsources: Kareklas, Nettle & Smulders, Biology Letters (2013); Haseleu et al., PLoS ONE (2014); Wilder-Smith & Chow, Muscle & Nerve (2003); O'Riain, BMJ (1973).",
      hashtags: ["fingers", "humanbody"],
    },
  },
  sound: {
    // code-composed score (0 credits): a liquid, plucky groove in E-flat under the water, a filtered bed (everything heard as if submerged)
    // that opens up when the camera rises at the seam. Two drops: under the guess into the number (b10), and a hush for turn 2 (b14).
    music: {
      style: "glass", key: "Eb", mode: "major", progression: ["I", "iii", "IV", "V"], seed: 2680, level: -2, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 2 }, { from: "b4", energy: 3 }, { from: "b6", energy: 2 }, { from: "b8", energy: 3 },
        { from: "b9", energy: 3 }, { from: "b10", energy: 1 }, { from: "b11", energy: 4 }, { from: "b13", energy: 3 }, { from: "b14", energy: 1 },
        { from: "b15", energy: 2 }, { from: "b16", energy: 3 }, { from: "b17", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "pruny", kind: "stab", level: -4 },
        { at: "b2", word: "healthy", kind: "bass" },
        { at: "b4", word: "wiring", kind: "impact" },   // turn 1
        { at: "b5", word: "order", kind: "stab" },
        { at: "b7", word: "folds", kind: "bass" },      // the answer
        { at: "b12", word: "win", kind: "stab" },
        { at: "b14", word: "Nothing", kind: "impact" }, // turn 2
        { at: "b15", word: "soap", kind: "stab" },
      ],
      drops: [
        { at: "b10+0.6", beats: 3, tail: "cut", slam: false },
        { at: "b14", beats: 4, tail: "filter", slam: false },
      ],
    },
    // Spot effects to place at the sound stage (score-and-sfx): bubbles and water lap from frame one, a pop at 0.5 s, a nerve-pulse zap
    // (b5), a squeeze (b6), marble clinks on enamel (b9-b11), a marble dropping through the lid hole on the number, the soap's slide and
    // plop (b15), the surface opening at the seam. None chosen or generated in this beat-sheet pass.
    sfx: [],
  },
};
