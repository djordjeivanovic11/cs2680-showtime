// "why do fingers wrinkle in water?": the finger that stays a grape. 104 BPM. Annika tells the whole minute (D-049); `*word*` marks the word the music hits.
// Words on screen are keys only (the question, a few labels, the live number). Every claim is in research/ledger.md (L#).
// Route: frame one is water level in a warm bath, five fingertips above the surface, a minutes meter already running; four crumple to raisins,
// one stays a glossy grape (the hook is the odd one out). Its nerve was cut (L1), so soaking can't be the cause (turn 1, L9). The wrinkle is an
// order: nerves narrow the fingertip's vessels, the pad shrinks, the skin folds (L3, a cross-section dive, reconstruction). Surgeons use it as a
// test, BMJ 1973, two pages (L1). Why bother? Annika bets grip; Newcastle's wet marbles (L5) give 12% faster and the square hops; then a Berlin
// lab with 40 people finds no difference (turn 2, L6) and the bar is knocked to zero; the answer (nerves fold your fingers; what for is open,
// L7); the follow; the share line flows into frame one (half an hour in the bath, again).
// Spine: wrinkly fingers look like skin going soggy, but a finger with a cut nerve never wrinkles, because the wrinkle is an order from your
// nerves; why the body bothers is still open, since the 12% grip win didn't hold up in a bigger test.
export const BEATS = [
  { id: "b1", beats: 9, plate: ["why do fingers", "*wrinkle*?"], say: "Half an hour in the bath. Four went full raisin. One stayed a *grape*.", sayAt: 0.3, reveal: true,
    scene: "frame one: water level in a warm bath, steam drifting, a mint-tiled rim behind; five fingertips poke up through the surface in a row (tips only, no hands); the minutes meter already rolling; time-lapse: four tips crumple into deep folds, the fifth stays glossy smooth and catches a specular highlight; the square pops beside the meter" },
  { id: "b2", beats: 6, plate: ["its nerve", "was *cut*"], say: "Not a special finger. Its nerve was *cut*.", sayAt: 0.1, reveal: true,
    scene: "dolly along the row to the smooth tip; a thin glowing nerve line drawn down inside it, with a clean gap in it; the smooth tip sinks a centimetre, embarrassed" },
  { id: "b3", beats: 9, plate: ["not a *soak*"], src: "o'riain, bmj 1973", say: "If skin just soaked up water, it'd wrinkle too. It *never* does.", sayAt: 0.1, turn: true,
    scene: "turn 1: a sponge drops into the bath beside the tips and swells up fat (the wrong idea, drawn); the camera pulls back to show the smooth tip sitting in exactly the same water as the four raisins; the sponge sinks out of frame" },
  { id: "b4", beats: 9, plate: ["nerve says:", "*squeeze*"], say: "So the wrinkle's an *order*. Your nerves tell the tiny vessels in the fingertip to tighten.", sayAt: 0.1, reveal: true,
    scene: "dive through the skin of one wrinkling tip into an SDF cross-section: a glowing nerve thread sends a pulse along to red blood vessels, which narrow in steps; label in scene: 'reconstruction'" },
  { id: "b5", beats: 8, plate: ["less inside,", "skin *folds*"], say: "Less blood, the pad shrinks, and the skin on top *folds*.", sayAt: 0.1, reveal: true,
    scene: "same cross-section: the soft pad under the skin deflates a little; the skin surface above, held at points, buckles into ridges and valleys; pull up out of the skin to see the outside wrinkle match the folds" },
  { id: "b6", beats: 11, plate: ["the *bath test*", "since 1973"], src: "o'riain, bmj 1973", say: "Surgeons dunk the hand: the smooth finger points to the cut nerve. The paper's two pages. *Perfect*.", sayAt: 0.1, reveal: true,
    scene: "a white enamel basin replaces the bath, clinical light; five tips go in, the meter rolls again; one stays smooth and a small pencil arrow points at it; the paper itself flutters past, two pages, '615' and '616' in the corners" },
  { id: "b7", beats: 6, plate: ["so why *bother*?"], say: "My bet: grip. Tyre *treads* for your fingers.", sayAt: 0.1, turn: true,
    scene: "macro over one raisin tip: the folds drawn as tread channels, a drop of water runs along a channel and off the edge; a ghosted tyre tread print fades in beside it and out (her bet, not a fact)" },
  { id: "b8", beats: 8, plate: ["wet *marbles*"], src: "newcastle, 2013", say: "Newcastle raced them, tub to tub: smooth fingers, then *pruney*.", sayAt: 0.1, reveal: true,
    scene: "top-down on two tubs, one full of water with glass marbles at the bottom; two tips (smooth, then wrinkled) pinch marbles across in a race; the meter switches to '% faster, wet'; the options are drawn: smooth or pruney" },
  { id: "b9", beats: 8, plate: ["*12%* faster"], src: "kareklas et al., 2013", say: "Team *raisin*! I'd have bet the bath on it.", sayAt: 2.6, reveal: true,
    scene: "the wrinkled tip's marble lands first with a glassy clack; the meter climbs 0 to 12 and the square hops with the 'Whaaaat?'; the voice rests until the hop is done; then the raisin tip bobs up proudly" },
  { id: "b10", beats: 9, plate: ["*40* people:", "no difference"], src: "haseleu et al., 2014", say: "Then a lab in Berlin ran it again with twice the people. I'd like my bath *back*.", sayAt: 0.3, turn: true,
    scene: "turn 2: the tubs multiply to a long row (40), smooth and pruney tips racing side by side and finishing level; the 12% bar is knocked flat to 0 like a skittle, label 'no difference'; the raisin tip sinks" },
  { id: "b11", beats: 12, plate: ["*nerves* fold", "your fingers"], say: "So the bath isn't soaking in. Your nerves shrink the pads, the skin folds. What for? Nobody's *sure*.", sayAt: 0.1, answer: true,
    scene: "back at water level in the bath: the cross-section ghosted over one tip (nerve, vessels tighten, fold) and the smooth tip with its broken nerve beside it; on 'what for?' the tread drawing and the flattened bar float up as two small question shapes and drift off with the steam" },
  { id: "b12", beats: 5, plate: [], say: "Follow. I'm going back *in*.", sayAt: 0.1, follow: true, reveal: true,
    scene: "the steam clears; the five tips slide down under the surface with a soft plop each, the smooth one last" },
  { id: "b13", beats: 7, plate: [], say: "Your fingers aren't soggy. They're following *orders*.", sayAt: 0.1, turn: true,
    scene: "the water calms; five smooth tips rise back up through the surface, the meter resets to 0 minutes: the loop, ending exactly on frame one before any fold forms" },
  { id: "b14", beats: 2, plate: [], scene: "close (overlay)" },
];

// Alternative first beats (the hook filter); BEATS[0] is the chosen one (five tips, one stays a grape).
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["why do fingers", "*wrinkle*?"], say: "Half an hour in the bath. Four went full raisin. One stayed a grape.", sayAt: 0.3, scene: "five tips at water level, four crumple, one stays smooth (chosen)" },
  { id: "o2", beats: 6, plate: ["this finger", "won't *wrinkle*"], say: "Thirty minutes underwater and it's smooth as the day it went in.", sayAt: 0.3, scene: "one glossy fingertip alone in a white enamel basin, meter rolling" },
  { id: "o3", beats: 6, plate: ["a *sponge* swells.", "skin doesn't."], say: "Drop a sponge in the bath and it puffs up. Your fingertips do something else.", sayAt: 0.3, scene: "a sponge swelling next to a fingertip that folds instead" },
  { id: "o4", beats: 6, plate: ["your *nerves*", "did this"], say: "Those wrinkles aren't water getting in. Something ordered them.", sayAt: 0.3, scene: "inside the pad, a nerve pulse running to blood vessels that tighten" },
  { id: "o5", beats: 6, plate: ["wet *marbles*,", "smooth vs pruney"], say: "Two fingers, a tub of marbles, one race.", sayAt: 0.3, scene: "top-down on two tubs, the marble race already under way" },
  { id: "o6", beats: 6, plate: ["the *bath test*", "surgeons use"], say: "Hand surgeons have a test that's just a bowl of water.", sayAt: 0.3, scene: "a clinical basin, five tips going in, an arrow waiting" },
];

export const CHOICES = {
  default: "'it's not water, it's your nerves': a hand in a bathtub, a slow push-in to a pruney fingertip, 'most people think it's osmosis', a cartoon nerve, then the marble study as proof that wrinkles are rain tyres, ending 'your body's rain tyres'. Nobody mentions that the grip result failed to replicate",
  collision: "a finger that has sat in the bath for half an hour and is perfectly smooth / the finger is fine, its nerve is cut; and a tidy 12% grip win / a lab with twice the people finding none",
  ours: "the odd finger as the hero and the proof, from frame one: the smooth tip carries turn 1 (soaking can't be the cause) and the answer; the grip story is told as Annika's own bet, then the second lab knocks the bar flat and she loses the bath. Picked over the sponge-first lens (the field's myth-busting opener) and the surgeon's-basin lens (better as a beat than a frame one)",
  constraint: "no hands, ever: only fingertips above the waterline, the cross-section inside one pad, and marbles; the bath's waterline is in every shot except the dive and the basin",
  risk: "the payoff is undone four seconds after the square hops: the number the film builds to is knocked to zero by a replication, and the film ends on 'nobody's sure' instead of the tidy tyre-tread answer every other version gives",
  cut: "beats: the dry-marble control (no difference dry, to caption), a toes-wrinkle-too beat, a 'wrinkles come back in the same pattern' beat (unsourced here); lines: 'like a sponge' (the picture shows the sponge), 'the whole test fits on two pages' (shortened), 'what it's for is the bit nobody's nailed' (to 'nobody's sure')",
  signature: "five fingertips in the bath, four raisins and one grape, and the grape is the one with the cut nerve; 'I'd like my bath back'",
};

export const CHARACTER = {
  take: "the most ordinary bath fact turns out to be a nerve test surgeons use, and the tidy grip story she'd bet her bath on didn't survive a second lab",
  delight: "the surgeon's test is a bowl of water and the paper is two pages long (BMJ 1973, pp. 615-616: 'The paper's two pages. Perfect.')",
  joke: "b1 raisins and a grape; b2 not a special finger; b6 two pages, perfect; b9 team raisin, she bets the bath; b10 'I'd like my bath back' (the raisin tip sinks as the sound gag); b13 following orders",
  after: "b9: 'Team raisin! I'd have bet the bath on it.' after the hop, then lost in b10",
  bit: "the bath bet: made at b7 ('my bet: grip'), doubled at b9, lost at b10, and she goes back in at b12 anyway",
};

// normal delivery for the full narrator (D-049): about 3 words a second; measured takes replace the estimate
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.0, speed: 1.0, tempo: 1.0 };

export default {
  title: "why do fingers wrinkle in water?",
  bpm: 104,
  voice: VOICE,
  question: "why do fingers wrinkle in water?",
  follow: { arm: "line", line: "follow. i'm going back in" },
  close: { closeDur: 1.1, scale: 0.28 },
  // one dominant hue: bath-tile mint; kept: fingertip skin pink, the vermilion square, the red of the vessels in the dive
  grade: { hue: 165, pull: 0.1, keep: [12, 358], keepWidth: 28, satCap: 0.9, vibrance: 0.25, gamma: 0.96, shadow: 0.28, shadowEnd: 0.22, lift: 0.08 },
  beats: BEATS,
  meter: {
    // the live number: minutes in the bath, 0 to 30 (the Newcastle soak, L5) as a time-lapse from frame one; at b6 the basin re-runs it;
    // at b8 it becomes '% faster, wet marbles' and climbs to 12 (L5), the square hops; at b10 it is knocked to 0, 'no difference' (L6);
    // at the loop it resets to 0 minutes.
    label: "minutes in the bath", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1+0.0", over: 4.2, from: 0, to: 30, ease: "linear", decimals: 0 },
      { at: "b6+0.4", over: 3.0, from: 0, to: 30, ease: "linear", decimals: 0, label: "minutes in the basin" },
      { at: "b8", over: 0.01, from: 0, to: 0, label: "% faster, wet marbles", decimals: 0, unit: "%" },
      { at: "b9+0.2", over: 2.0, from: 0, to: 12, ease: "inOut", label: "% faster, wet marbles", decimals: 0, unit: "%" },
      { at: "b10+1.2", over: 0.6, from: 12, to: 0, ease: "in", label: "no difference, 40 people", decimals: 0, unit: "%" },
      { at: "b13+0.2", over: 0.01, from: 0, to: 0, label: "minutes in the bath", decimals: 0, unit: "" },
    ],
    payoffAt: "b9+2.2",
  },
  cover: { at: 2.8 },
  publish: {
    source: "O'Riain, BMJ 1973; Kareklas, Nettle & Smulders, Biology Letters 2013 (12%: Newcastle University press release); Haseleu et al., PLoS ONE 2014. See research/ledger.md.",
    instagram: { caption: "why do fingers wrinkle in water? not from soaking: a finger with a cut nerve stays smooth in the same bath. your nerves tighten the fingertip's blood vessels, the pad shrinks and the skin folds.\nin 2013 people moved wet marbles 12% faster with wrinkled fingers (no difference with dry ones). in 2014 a berlin lab tested 40 people and found no difference at all. what wrinkles are for is still open.\nsources: o'riain, bmj 1973; kareklas et al. 2013; haseleu et al. 2014", hashtags: ["wrinklyfingers", "humanbody", "biology"] },
    tiktok: { caption: "why do fingers wrinkle in water? your nerves do it: a finger with a cut nerve stays smooth. the 12% wet-grip win (2013) didn't show up in a 40-person test (2014). sources: bmj 1973, biology letters 2013, plos one 2014", hashtags: ["wrinklyfingers", "humanbody", "biology", "learnontiktok"] },
    youtube: { title: "why do fingers wrinkle in water?", description: "fingertips don't wrinkle from soaking: a finger with a cut nerve stays smooth in the same water, which is why surgeons use it as a nerve test (o'riain, bmj 1973). water makes the nerves tighten the fingertip's blood vessels, the pad shrinks and the skin folds. one study found wrinkled fingers moved wet marbles 12% faster (kareklas et al., biology letters 2013); a 40-person study found no difference (haseleu et al., plos one 2014). what wrinkles are for is still open.", hashtags: ["wrinklyfingers", "humanbody", "biology"] },
  },
  sound: {
    music: {
      // composed fallback; no generated score planned yet (no spend in this stage)
      style: "pluck", key: "D", mode: "major", seed: 113, level: -1, drums: "tick",
      sections: [
        { from: "b1", energy: 3 }, { from: "b3", energy: 3 }, { from: "b4", energy: 2 }, { from: "b6", energy: 3 }, { from: "b8", energy: 4 },
        { from: "b9", energy: 1 }, { from: "b10", energy: 3 }, { from: "b11", energy: 2 }, { from: "b12", energy: 2 }, { from: "b13", energy: 3 }, { from: "b14", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "grape", kind: "impact" },
        { at: "b2", word: "cut", kind: "bass" },
        { at: "b3", word: "never", kind: "impact" },
        { at: "b4", word: "order", kind: "impact" },
        { at: "b9", word: "raisin", kind: "impact" },
        { at: "b10", word: "back", kind: "bass" },
        { at: "b13", word: "orders", kind: "impact" },
      ],
      drops: [{ at: "b9", beats: 4, tail: "cut" }],
    },
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -6 },
      { at: "b2+0.1", file: "ui/heavy-toggle-click-lock-t1", level: -4 },
      { at: "b4", file: "transitions/dive-whoosh", level: 0 },
      { at: "b6", file: "transitions/whip-swish-air-t2", level: -4 },
      { at: "b9+2.2", file: "ui/enamel-glint-shimmer-t1", level: -5 },
      { at: "b10+1.2", file: "ui/heavy-toggle-click-lock-t2", level: -2 },
      { at: "b12", file: "transitions/whip-swish-air-t1", level: -6 },
    ],
  },
};
