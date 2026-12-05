// "why do we hiccup?": the beat sheet, the live number and the sound plan. 112 BPM (one music beat = 0.536 s).
// Annika tells the whole film (D-049; no voice generated yet, so line lengths are estimated at 2.8 words a second);
// the words on screen are keys only (the question from frame one, the number and a few labels). `*word*` marks the
// stressed word the music hits. Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our
// arithmetic.
// Spine: a hiccup looks like your breathing glitching, but you were doing it in the womb before you ever breathed air,
// because it seems to be a lesson for a new brain (each hic makes a baby's brain answer; one team recorded 1,316) built
// from a very old move (a tadpole's gill pump, throat shut). Whose idea is whose is said out loud: the answer is a "may".
// Constraint: one room, one cot, one night. The womb (b4) and the tadpole's water (b12) appear on the cot's curved clear
// side as reflections the camera pushes through and comes back out of; no hiccuping adult, no cures, no diagrams on a
// white board.

const VOICE = { lead: 0.2, gap: 0.2, wps: 2.8 };

export const HICCUPS = 1316;      // ledger L1
export const BABIES = 13;         // ledger L2

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why do we *hiccup*?"], say: "Brand-new human, and he's already *good* at this.", sayAt: 0.6,
    scene: "frame one (L2 setting): a small baby asleep on his back in an open cot on a night ward, a soft white sensor cap on, a sea-green blanket to his chest; low side view at cot height, the curved clear side of the cot catching the monitor's glow. On frame 0 he is mid-hic: his chest and belly jump, the blanket hops, his brows pinch (the hero's reaction), and 0.25 s later the green brain trace on the monitor above him bumps three times (schematic of L4, tagged 'brain response, averaged'). The meter 'hics' reads 3 beside the square at frame 0 and ticks with each hic (the drawing's own rate, no rate claimed); a second hic at 2.2 s" },
  { id: "b2", beats: 8, plate: [], say: "I'm Annika, and I'd have bet money it's a *glitch*.", sayAt: 0.2,
    scene: "her hello rides a picture change: the camera slides along the cot to his face; he hics again in his sleep, one fist-free shrug of the shoulders (no hands in close-up), and settles; the trace bumps three times again" },
  { id: "b3", beats: 9, plate: ["diaphragm", "vocal cords"], plateAt: 0.6, say: "His breathing muscle yanks air in, his vocal cords slam shut: *hic*.", sayAt: 0.2, reveal: true,
    scene: "the mechanism (L10), shown then named: the blanket goes see-through as a lit cut-away of his chest: a pale dome under the lungs snaps down (labelled 'diaphragm'), a puff of air rushes up the windpipe and meets two small folds in the throat that clap shut (labelled 'vocal cords'); the clap and the 'hic' sound land on the same frame. Slow motion once, then real speed once. No timing is shown (L10: no ms figure)" },
  { id: "b4", beats: 8, plate: ["hiccuping since", "*week nine*"], say: "Except he's been practising since before he'd ever breathed *air*.", sayAt: 0.2, turn: true,
    scene: "turn 1 (L7, L8): the camera pushes into the cot's curved clear side; the reflection of the room bends and becomes a warm, dim, amber-red womb, a tiny curled silhouette inside (no anatomy detail) that jolts with a hic exactly like his; the meter label becomes 'hics, before birth' and keeps ticking. 'week nine' is the earliest S1 states" },
  { id: "b5", beats: 8, plate: [], say: "Early babies hiccup about one percent of the day. A *hobby*.", sayAt: 0.2,
    scene: "back out through the glass to the ward, wider: four cots in a row under night lights, little hops travelling down the row one after another; a wall clock beside them with a hair-thin sea-green slice lit (about 1% of the dial, L9 'estimated'); no figure on screen" },
  { id: "b6", beats: 9, plate: ["*13* babies,", "brain caps on"], say: "So Kimberley Whitehead's team wired them up, and *waited*.", sayAt: 0.3, reveal: true,
    scene: "the nerds (L2, L3): the camera rises above the row; thin wires from each cap run up to one monitor bank; a soft-lit chair beside it, empty, a mug on the desk (no faces, no people needed); the meter label flips to 'hiccups recorded' and starts counting from 0 as the cots hop" },
  { id: "b7", beats: 6, plate: ["*3* brain", "responses"], say: "Every hic, the brain wrote *back*.", sayAt: 0.3, reveal: true,
    scene: "push into the monitor (L4): one hic; the trace shows the hic's spike, then three bumps after it, each lighting in turn (schematic, 'averaged' tag); the third bump is broad and slow (the 223-913 ms window drawn as the widest)" },
  { id: "b8", beats: 6, plate: ["hiccups", "*recorded*?"], say: "They kept count. Go on, *how many*?", sayAt: 0.2,
    scene: "the guess: the meter spins faster and blurs; the cots hop in a ripple; the music thins and drops on the last beat so the number lands in near-silence" },
  // the number beat: no voice, so the square's hop and the "Whaaaat?" play alone and no line reads the plate
  { id: "b9", beats: 6, plate: ["*1,316* hiccups"], src: "whitehead et al., clin. neurophysiol., 2019",
    scene: "THE NUMBER (L1): the meter lands on 1,316 'hiccups recorded'; on the monitor 1,316 tiny triple-bumps stack into one thick glowing band; the square hops; the baby sleeps on" },
  { id: "b10", beats: 8, plate: [], say: "About a hundred a baby. I'd have lost count at *four*.", sayAt: 0.3,
    scene: "her reaction (L5, ours): the band splits into 13 short stacks, one over each cot, roughly even; one stack topples sideways at '4' and is set upright again by a pixel blip (the gag on 'four'), then the room is calm" },
  { id: "b11", beats: 10, plate: ["brain learns", "its *diaphragm*"], say: "Their idea: each hic teaches a new brain where its breathing muscle *is*.", sayAt: 0.2, answer: true,
    scene: "THE ANSWER (L6, a 'may'): back on our baby; the cut-away chest returns faintly; each hic, a thin green line runs from the snapping diaphragm up to a small region on the top of his head under the cap, which glows a little brighter each time (illustration, not a brain map); muted, the plate carries it" },
  { id: "b12", beats: 10, plate: ["tadpole:", "*gill* pump"], say: "Tadpoles do the same move: water past the gills, throat shut, lungs *dry*.", sayAt: 0.2, turn: true,
    scene: "turn 2 (L11): a jar on the windowsill catches the monitor light; the camera pushes through the cot's clear side again and comes out inside the jar: one frog tadpole (big eyes, its own reaction: a slow blink) gulps, water streams out past its gill slits while a small flap in its throat stays shut; the gulp and his hic share one sound and one music hit" },
  { id: "b13", beats: 10, plate: ["more co₂:", "*both* slow"], say: "More carbon dioxide calms both. A 2003 paper bets it's the same old *pump*.", sayAt: 0.2,
    scene: "L12, L13: split by the jar's glass edge: tadpole left, baby right; a faint haze drifts in on both sides (labelled 'co₂', no source of it shown, no advice) and both rhythms visibly slow, gulp and hic falling into step; 'bets' is said, so the plate makes no claim beyond the finding" },
  { id: "b14", beats: 9, plate: [], say: "So your hiccups are a lesson you started before your first *breath*.", sayAt: 0.2, leak: true,
    scene: "her one sincere line (L14), plain, no hit on 'breath': the camera pulls back out of the jar, through the cot's side, to frame one's low side view; he hics, the blanket hops; the trace bumps three times; the meter returns to 'hics' and ticks to 3, matching frame 0 (the seam)" },
  { id: "b15", beats: 2, plate: [], scene: "back to frame one exactly (the loop): mid-hic, meter 'hics' 3; last frame equals frame 0 within 6/255" },
  { id: "b16", beats: 4, plate: [], scene: "close (overlay): collapsed into the square inside the loop seam" },
];

// Three first beats from different angles; BEATS[0] is the chosen one. Muted test on the first 3 s still to run.
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["why do we *hiccup*?"], say: "Brand-new human, and he's already *good* at this.", sayAt: 0.6,
    scene: "CHOSEN, THE ANSWER SHOWN: a sleeping baby hics, the blanket hops, and the brain trace above him answers three times" },
  { id: "o2", beats: 8, plate: ["you did this", "*in the womb*"], say: "Before your first breath, you were already doing this.", sayAt: 0.6,
    scene: "REVERSAL: the curled silhouette in a warm womb jolting with a hic; rejected: frame one would be a fetus, hard to read at grid size and to cover" },
  { id: "o3", beats: 8, plate: ["a tadpole's", "*hiccup*?"], say: "This tadpole breathes the way you hiccup.", sayAt: 0.6,
    scene: "ODD HERO: a tadpole in a jar gulping, throat flap shut; rejected: puts a hypothesis on frame one as if it were the answer" },
];

export const CHOICES = {
  default: "an adult hiccuping at a dinner table; a diaphragm diagram; 'a spasm plus a closing glottis makes the hic'; a list of cures (sugar, scares, holding your breath); the man who hiccuped for 68 years; 'scientists still don't know'",
  collision: "the most pointless thing your body does / a newborn's brain answering every single one; and a human chest / a tadpole's gill pump",
  ours: "a hiccup as two-way traffic: the hic goes out, the brain writes back three times; told from one cot on a night ward, the womb and the tadpole seen through the cot's curved clear side, and a number that is somebody's count (1,316) rather than a record or a rate",
  constraint: "one room, one cot, one night; the past (womb) and the deep past (tadpole) only as reflections on the cot's clear side; no adult hiccuping, no cures, no whiteboard diagram",
  risk: "the hero is a baby on a hospital ward, kept asleep, warm and calm the whole film; and the answer is openly a 'may', said as other people's bets, with no cure to take away",
  cut: "beats: the 8-minute bouts, the rival burp idea (Howes 2012), a hiccuping adult at the end; figures: the 9-11 week range (week nine only), the 35 ms glottis timing (unverified), the 2.5% figure (unsourced), the 68-year record; lines: 'every hic is a tadpole saying hello', 'the move's older than people' (folded into b12), 'somebody sat through every one' (claims a method we didn't read)",
  signature: "the little green trace bumping three times after every hic; 'Early babies hiccup about one percent of the day. A hobby.'",
};

export const CHARACTER = {
  take: "the most useless-seeming thing your body does may be a newborn's homework, built from a tadpole's breathing, and a team sat by thirteen cots and counted 1,316 of them",
  delight: "the brain's three replies to every hic, and the named nerd (Kimberley Whitehead's team) who wired up thirteen cots and waited",
  joke: "b1 already good at this (pays at b4: he's been practising since week nine); b2 the bet she'd lose (a glitch); b5 'A hobby.'; b10 'I'd have lost count at four.'; b13 'bets' handed to the 2003 paper",
  after: "b10: 'About a hundred a baby. I'd have lost count at four.' (our arithmetic, then her own small loss)",
  bit: "the lost bet: b2 'I'd have bet money it's a glitch' is lost by b4, said once, never announced; b14 is the plain leak: no joke added",
};

export default {
  title: "why do we hiccup?",
  bpm: 112,
  voice: VOICE,
  question: "why do we hiccup?",
  // one dominant hue: night-ward sea green (monitor glow on white linen); warm umber shadows, never purple; kept: the
  // vermilion square, the baby's warm cheeks and the womb's amber-red in b4
  grade: { hue: 160, pull: 0.08, keep: [4, 24], keepWidth: 26, satCap: 0.9, vibrance: 0.25, gamma: 0.97, shadow: 0.28, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // his own hics (the drawing's count, no rate claimed); then the study's count, to 1,316 at the payoff; back to his
    // hics at 3 for the loop
    label: "hics", unit: "", start: 3, decimals: 0, maxWidth: 740,
    segments: [
      { at: "b1+2.2", from: 3, to: 4, over: 0.05, ease: "linear", label: "hics" },
      { at: "b2+1.5", from: 4, to: 5, over: 0.05, ease: "linear", label: "hics" },
      { at: "b4+0.6", from: 5, to: 7, over: 2.0, ease: "linear", label: "hics, before birth" },
      { at: "b6+1.2", from: 0, to: 240, over: 6.5, ease: "in", label: "hiccups recorded" },
      { at: "b8+0.0", from: 240, to: 1100, over: 2.6, ease: "in", label: "hiccups recorded", text: null },
      { at: "b9+0.1", from: 1100, to: HICCUPS, over: 0.8, ease: "out", label: "hiccups recorded" },
      { at: "b14+2.5", from: 0, to: 3, over: 1.5, ease: "linear", label: "hics" },
    ],
    payoffAt: "b9+0.2",
  },
  cover: { at: 0.5 },
  publish: {
    source: "Whitehead, Jones, Laudiano-Dray, Meek and Fabrizi, \"Event-related potentials following contraction of respiratory muscles in pre-term and full-term infants\", Clinical Neurophysiology 130(12):2216-2221 (2019), doi:10.1016/j.clinph.2019.09.008; Straus et al., \"A phylogenetic hypothesis for the origin of hiccough\", BioEssays 25:182-188 (2003). See research/ledger.md.",
  },
  sound: {
    // Sound plan (draft; nothing generated). Music composed in code (0 credits): a light pizzicato pulse in G major whose
    // snare is the hic itself (a sound gag from the fact). Two drops: under the end of the guess (b8) so the number lands
    // in near-silence, and a hush for the tadpole's entrance (b12's first beat). Hits on Annika's stressed words; none on
    // the leak ('breath').
    music: {
      style: "pluck", key: "G", mode: "major", progression: ["I", "vi", "IV", "V"], seed: 1316, level: -2,
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 2 }, { from: "b4", energy: 1 }, { from: "b5", energy: 2 },
        { from: "b6", energy: 3 }, { from: "b8", energy: 2 }, { from: "b9", energy: 0 }, { from: "b10", energy: 2 },
        { from: "b11", energy: 3 }, { from: "b12", energy: 1 }, { from: "b13", energy: 2 }, { from: "b14", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "good", kind: "stab", level: -4 },
        { at: "b2", word: "glitch", kind: "bass" },
        { at: "b3", word: "hic", kind: "impact" },
        { at: "b4", word: "air", kind: "impact" },          // turn 1
        { at: "b5", word: "hobby", kind: "stab" },
        { at: "b7", word: "back", kind: "bass" },
        { at: "b10", word: "four", kind: "stab" },
        { at: "b11", word: "is", kind: "impact" },          // the answer
        { at: "b12", word: "dry", kind: "bass" },           // turn 2
        { at: "b13", word: "pump", kind: "stab" },
      ],
      drops: [
        { at: "b8+2.1", beats: 2, tail: "cut", slam: false },   // silence until the number's plate
        { at: "b12", beats: 2, tail: "filter", slam: false },   // the hush into the jar
      ],
    },
    // Spot effects: the hic is code-made (a short glottal click plus a blanket rustle, to be written at the sound stage
    // into audio/sfx/, 0 credits); the rest are library items. Every hic in the picture gets one.
    sfx: [
      { at: 0.0, file: "ui/soft-blip", level: -8 },
      { at: "b1+0.0", file: "../../films/why-arcade/eval-h02/audio/sfx/hic", level: -4 },
      { at: "b1+2.2", file: "../../films/why-arcade/eval-h02/audio/sfx/hic", level: -4 },
      { at: "b2+0.0", file: "transitions/soft-push-swell", level: -10 },
      { at: "b2+1.5", file: "../../films/why-arcade/eval-h02/audio/sfx/hic", level: -6 },
      { at: "b3+0.6", file: "ui/soft-blip", level: -8 },
      { at: "b4+0.0", file: "transitions/stage-reverb-bloom-t1", level: -6 },   // into the reflection
      { at: "b5+0.0", file: "transitions/whip-swish-air-t1", level: -8 },
      { at: "b6+0.3", file: "ui/soft-blip", level: -6 },
      { at: "b7+0.4", file: "../../films/why-arcade/eval-h02/audio/sfx/hic", level: -5 },
      { at: "b9+0.0", file: "ui/tick-lamp-tink-t1", level: -8 },
      { at: "b10+2.6", file: "foley/cartoon-plop-t1", level: -6 },             // the stack topples at 'four'
      { at: "b12+0.0", file: "transitions/soft-push-swell", level: -10 },      // into the jar
      { at: "b12+1.0", file: "foley/cartoon-plop-t1", level: -8 },             // the tadpole's gulp (shares the hic's hit)
      { at: "b14+0.0", file: "transitions/whip-swish-air-t2", level: -8 },     // back out to frame one
      { at: "b14+3.0", file: "../../films/why-arcade/eval-h02/audio/sfx/hic", level: -4 },
    ],
  },
};
