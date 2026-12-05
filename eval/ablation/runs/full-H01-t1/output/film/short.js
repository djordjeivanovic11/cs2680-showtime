// "why do fingers wrinkle in water?": the beat sheet, live meter and sound plan (draft for lock; no scenes yet). 100 BPM, a beat
// is 0.6 s; 98 beats as written, 105 once the planner holds beats for the voice (beatsheet --check: 63.0 s). Annika tells it (D-049, about 150 words); `*word*` marks the word the music hits. On-screen words
// are keys only: the question from frame one, the live meter, a few labels drawn in scenes. Every claim is in research/ledger.md
// (W-numbers in the scene notes); "ours" marks our staging or wording.
// Constraint: one blue enamel washing-up bowl, one hand, the camera at the waterline (half above, half below the surface); the
// camera leaves the waterline only to dive under the skin (b4-b5) and for one tagged 1973 reconstruction (b6). No tyres, no
// rain treads, no marbles.
// Route: frame one is the hand under water with four fingertips pruning in time-lapse and one staying glassy; by 4 s the plate
// says why that one is smooth (its nerve is cut); turn 1 at about 7 s breaks "water soaks in" with the same picture; the cutaway
// shows the nerve narrowing the pad's vessels (vasoconstriction, the insider word once), the skin buckling (simplified); the 1973
// nerve test; then "what for?", her bet on grip, the Newcastle race, the guess, the number (12% faster, wet only) and her reaction;
// the plain answer; the follow line; turn 2 (Berlin, 40 people, no difference); the honest shrug with her bet kept; the leak (a
// wrinkle means a working nerve) as the hand lifts out, smooths, and dips back into frame one.
// Spine: pruney fingers look like skin soaking up water, but a finger with a cut nerve stays smooth, because your nerves narrow
// the fingertip's blood vessels on purpose; one study found that grips wet things 12% faster, a bigger one found nothing.
// Health topic: explains, never advises; no home test; never "a smooth finger means damage" (ledger W12).
export const BEATS = [
  { id: "b1", beats: 6, plate: ["same water,", "one finger *won't* wrinkle?"], say: "Four of these are pruning nicely. The fifth hasn't *heard*.", sayAt: 1.0, reveal: true,
    scene: "frame one (W2; staging ours): camera locked at the waterline of a cobalt enamel washing-up bowl, the surface a bright line across the middle of the frame; one adult hand under the water, palm down, fingertips toward camera and seen side-on, light from a kitchen window above rippling caustics over the knuckles; the meter '0 of 5' beside the square from frame 0; at 0.5 s the time-lapse starts: thumb, index, middle and little fingertips crease into soft ridges one after another (each a small lit relief, specular on the ridge tops, a tiny bubble rising from each), the meter ticking 1, 2, 3, 4; the ring fingertip stays glassy smooth, catching one clean highlight (the one place to look by 2.5 s). Frame one and the loop frame are the same: all five smooth, hand still" },
  { id: "b2", beats: 6, plate: ["that one's nerve is *cut*."], plateAt: 0.3, say: "I'm Annika, and that smooth one is the whole *story*.", sayAt: 0.9, reveal: true,
    scene: "a slow push-in along the waterline to the ring finger (W2): a thin dark line (the nerve, drawn as a lit fibre under the skin) runs up the finger and stops short with a clean break near the base, tagged 'nerve cut' with a small 'illustration' tag; the four wrinkled fingertips sit soft-focus either side; the hand does not move (hands: still, side-on, reference photos)" },
  { id: "b3", beats: 6, plate: ["not water *soaking in*."], say: "Same bowl, same water. The water reached it *too*.", sayAt: 0.2, turn: true,
    scene: "turn 1 (W1, W2, W3): the camera pulls back to the whole hand; ghost arrows of water (pale dithered blue) drift into all five fingertips as if soaking in, the four wrinkled ones AND the smooth one; on the downbeat the arrows into the smooth finger bounce off and dissolve, and the ghost arrows everywhere fade: the picture says the water reaches every finger, and only nerved fingers wrinkle. One transient: a soft 'tink' as the arrows bounce" },
  { id: "b4", beats: 6, plate: ["vessels *narrow*"], plateAt: 0.4, say: "The doctors' word is vasoconstriction, which is a lot of word for *squeeze*.", sayAt: 0.2, reveal: true,
    scene: "the mechanism (W3, W4): the camera dives through the waterline and into the index fingertip: a lit cutaway of the pad (skin on top, warm red vessels below, one nerve fibre glowing); a pulse runs down the nerve and the small vessels visibly narrow, the red flow thinning (blood-flow dots slow, W4 'reduced blood flow'); the plate is a label pinned to the narrowing vessels. The insider word is spoken once, never on screen" },
  { id: "b5", beats: 5, plate: [], say: "Less blood. The skin *crumples*.", sayAt: 0.3, reveal: true,
    scene: "same cutaway (W5, simplified, tagged 'simplified'): the pad's soft interior shrinks a little and the skin above, anchored at points underneath, buckles into the same ridges seen at frame one; the camera rises back out through the skin to the wrinkled fingertip at the waterline, matching its ridges" },
  { id: "b6", beats: 7, plate: ["a nerve test, *1973*"], src: "o'riain, bmj, 1973", say: "Doctors read nerves this way, in warm water. The paper's two pages *long*.", sayAt: 0.2, turn: true,
    scene: "the nerve test (W6; reconstruction, tagged): a Bayer-dither cut to a hospital enamel basin in the same cobalt, a forearm resting in warm water, steam curling in window light; the hand's skin wrinkles everywhere except one smooth patch over the fingers a nerve no longer reaches; a two-page journal sheet drifts down beside the basin, 'BMJ 1973 p.615-616' legible, and settles on 'two pages'. No faces, no doctor's hands; no claim this is how anyone should test themselves" },
  { id: "b7", beats: 5, plate: ["but *what for*?"], say: "So it's deliberate. Deliberate for *what*? My bet's on grip.", sayAt: 0.2, reveal: true,
    scene: "dither back to the home bowl at the waterline (the camera's anchor again); the wrinkled hand turns over, palm up, slowly (hand rules: one smooth rotation, fingers relaxed, reference photos); a wet glass tumbler and a bar of soap rest on the bowl's floor beside it, glinting: the things a wet hand has to hold" },
  { id: "b8", beats: 6, plate: ["wet things:", "*who's* faster?"], say: "In twenty thirteen, a Newcastle team timed people moving soaked things, wrinkled and smooth. Guess the *gap*.", sayAt: 0.2, reveal: true,
    scene: "the race (W7; reconstruction, tagged): the frame splits at the waterline into two lanes, a wrinkled hand left and a smooth hand right, each fishing small wet objects off the bowl's floor and setting them in a dry tray on the rim, one after another; the meter flips to the race (label 'wet things, wrinkled vs smooth'); the left hand edges ahead by a whisker, never by a lot (the gap must not look bigger than 12%)" },
  { id: "b9", beats: 4, plate: [],
    scene: "the held look (the b8 line runs on and ends about b9+1.5): no plate; both hands freeze mid-lift; three option tags swing in on threads above the lanes, '1%?', '12%?', '50%?' (the guess, drawn; ledger: only 12% is data); a slow push-in; the music drops out under the end of the beat so the number lands in silence" },
  { id: "b10", beats: 6, plate: ["*12%* faster"], src: "kareklas et al., biol. lett., 2013",
    scene: "THE NUMBER (W8, OPEN until the paper's Results confirm it): the '12%?' tag fills solid paper-white, the others fall away; the meter lands on 12% and the square hops with the 'Whaaaat?'; the left lane's tray holds one more object than the right's; the voice rests" },
  { id: "b11", beats: 5, plate: [], say: "Ooh. Not huge, not nothing. And dry things? Strictly a wet-weather *feature*.", sayAt: 0.3, reveal: true,
    scene: "her reaction, the next because (W7): the two hands lift out of the water and repeat the move with dry objects on the rim, side by side, dead level, finishing on the same frame; the meter label reads 'dry things' and shows 0%" },
  { id: "b12", beats: 8, plate: ["your nerves do it,", "*on purpose*"], say: "The nerve narrows the vessels, the pad folds, and in Newcastle, wet things got easier to *grab*.", sayAt: 0.2, answer: true,
    scene: "THE ANSWER (W3, W7, W8), plain: back to one hand under the water at the waterline, all five fingers intact this time; along each finger a nerve fibre glows and each fingertip creases in turn, the ridges catching the light; the hand closes gently round the wet tumbler and lifts it without a slip" },
  { id: "b13", beats: 4, plate: [], say: "I always bring the *paper*.", sayAt: 0.2, follow: true,
    scene: "the follow line: the 2013 journal page (Biology Letters, the title legible at phone size) slides in on the wet rim of the bowl and darkens with a few water spots; nothing else moves" },
  { id: "b14", beats: 6, plate: ["40 people:", "*no* difference"], plateAt: 0.3, src: "haseleu et al., plos one, 2014", say: "Then a Berlin team ran the same idea, bigger. *Nothing*.", sayAt: 0.3, turn: true,
    scene: "turn 2 (W9, W10): a second page (PLoS ONE, 2014) lands on top of the first with a wet slap; the bowl's surface widens into a grid of 40 small bowls seen from the waterline, 40 hands moving wet things; the meter drops from 12% to 0% under the label 'berlin, 40 people'; the lanes finish level" },
  { id: "b15", beats: 5, plate: [], say: "Two labs, two answers. I'm still betting on grip, just *quieter*.", sayAt: 0.2, reveal: true,
    scene: "the honest shrug (W11): the 40 bowls fold back into the one bowl; the two pages float side by side on the water, 'helps' and 'no help' tags on them; the wrinkled hand under the surface gives a small, slow open-and-close of the fingers (the hero's shrug, muted-readable)" },
  { id: "b16", beats: 7, plate: ["wrinkles mean", "a working *nerve*"], plateAt: 0.3, say: "That part, nobody argues with. It's *lovely*.", sayAt: 0.5, leak: true,
    scene: "the leak (W12, plain, never a joke): close on one wrinkled fingertip at the waterline, the nerve fibre glowing faintly under the ridges like a signature; the pages drift out of frame; no claim about the reverse (a smooth finger proving damage)" },
  { id: "b17", beats: 4, plate: [],
    scene: "the seam: the hand lifts out of the water (drips, ripples), the fingertips smooth out in time-lapse in the air, and the hand dips back under, palm down, all five smooth, the surface settling to frame one's ripple and caustic phase; the meter resets to '0 of 5'; last frame = frame 0 within 6/255" },
  { id: "b18", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats (hook_check.py), each from a different lens; BEATS[0] is o1. Muted 3 s test before lock: o1 vs o3.
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["same water,", "one finger *won't* wrinkle?"], say: "Four of these are pruning nicely. The fifth hasn't *heard*.", sayAt: 1.0,
    scene: "SPOT THE ODD ONE (chosen): a hand under water at the waterline of a blue bowl, four fingertips crease in time-lapse, one stays glassy" },
  { id: "o2", beats: 6, plate: ["a nerve test.", "in *bathwater*?"], say: "Before the scanners, a basin of warm water told doctors which nerve was gone.", sayAt: 1.0,
    scene: "THE CLINIC: a forearm in a steaming enamel basin, the skin wrinkling everywhere but one smooth patch" },
  { id: "o3", beats: 6, plate: ["the water's *outside*.", "so why?"], say: "Your skin is waterproof enough to keep the bath out. It wrinkles anyway.", sayAt: 1.0,
    scene: "UNDER THE SKIN: a cutaway of a fingertip pad under the waterline, the skin creasing from inside while water beads on top" },
  { id: "o4", beats: 6, plate: ["*12%* faster.", "with pruney hands?"], say: "Somebody actually timed this, with a stopwatch and a lot of wet objects.", sayAt: 1.0,
    scene: "THE RACE: two hands in two lanes of a split bowl, fishing wet things into dry trays, the wrinkled one edging ahead" },
  { id: "o5", beats: 6, plate: ["soap bar,", "*slipping*?"], say: "The soap's winning. Give it five minutes in there and it might not.", sayAt: 1.0,
    scene: "THE OBJECT'S VIEW: a bar of soap at the bottom of a sink, a smooth hand groping for it and missing, seen from the soap's side" },
  { id: "o6", beats: 6, plate: ["two labs.", "two *answers*."], say: "One says your pruney fingers are a feature. The other says, nope.", sayAt: 1.0,
    scene: "THE ARGUMENT: two journal pages floating on bathwater, a wrinkled fingertip rising between them" },
];

export const CHOICES = {
  default: "close-up of pruney bath fingers; 'it's not water absorption, it's your nerves!'; tyre or rain-tread comparison; marbles moved between tubs; ends on 'evolution gave you rain treads'",
  collision: "skin sitting in water should wrinkle like a sponge / a finger in the same water with a cut nerve stays perfectly smooth; and wrinkles look designed for grip / a 40-person test found they don't help",
  ours: "the odd smooth finger as hook, proof and answer in one picture, all at one bowl's waterline; the 1973 nerve test as the middle; the contested 'what for' told honestly as turn 2, with Annika keeping her losing bet",
  constraint: "one blue enamel bowl, one hand, the camera at the waterline; it leaves only to dive under the skin and for one tagged 1973 reconstruction; no tyres, no treads, no marbles",
  risk: "the number is then knocked down by a bigger study two beats after the answer, and the film ends on 'nobody's sure what it's for' plus a sincere line, not a triumphant fact",
  cut: "beats: the rain-tread drainage map, toes, the onset time in minutes, Lewis and Pickering in the 1930s (journal unconfirmed); lines: 'if skin soaked up bathwater you'd come out heavier' (adds a fact we can't source), 'hand surgeons' (O'Riain's specialty unread), 'gorgeous' after two pages (one nerd beat is enough)",
  signature: "four fingertips pruning in a blue bowl, one staying glassy because its nerve is cut; 'I'm still betting on grip, just quieter.'",
};

export const CHARACTER = {
  take: "your fingers wrinkle on purpose, the nerve does it and the water doesn't, so reliably that doctors read nerves in warm water; and what it's for is still a fair fight between two labs",
  delight: "the 1973 BMJ nerve test that fits on two pages (615-616), and the insider word vasoconstriction said once",
  joke: "b1 the fifth finger hasn't heard; b4 a lot of word for squeeze; b6 the paper's two pages long; b7 deliberate for what; b11 strictly a wet-weather feature; b15 still betting on grip, just quieter (the bet she might lose)",
  after: "b11: a reaction, then the next because: 'Ooh. Not huge, not nothing. And dry things? Strictly a wet-weather feature.' (muted, the dry tie and the meter's 'faster, dry things 0%' carry it)",
  bit: "the honest shrug (two studies, two answers, b15); b16 'That part, nobody argues with. It's lovely.' is the plain leak, never a joke",
};

const VOICE = { speed: 1.12, tempo: 1.18, gap: 0.12, wps: 3.6 };

export default {
  title: "why do fingers wrinkle in water?",
  bpm: 100,
  voice: VOICE,
  question: "why do fingers wrinkle in water?",
  follow: { arm: "line", line: "I always bring the paper." },
  close: { closeDur: 1.2, scale: 0.26 },
  // one dominant hue: cobalt enamel blue (the bowl, the water, the basin); warm ink shadows; kept: skin and the vessels' warm red
  grade: { hue: 215, pull: 0.08, keep: [18, 2], keepWidth: 30, satCap: 0.95, vibrance: 0.35, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // a counter that becomes a race: fingertips wrinkled (staging, b1); wet-object speed gain (W8) at the number; dry 0% (W7);
    // Berlin 0% (W9); back to 0 of 5 for the loop
    label: "fingertips wrinkled, of 5", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1+0.5", over: 2.4, from: 0, to: 4, ease: "linear", label: "fingertips wrinkled, of 5", decimals: 0 },
      { at: "b8+0.4", over: 0.01, from: 0, to: 0, label: "wet things, wrinkled vs smooth", unit: "%", decimals: 0 },
      { at: "b10+0.2", over: 0.6, from: 0, to: 12, ease: "out", label: "faster, wet things", unit: "%", decimals: 0 },
      { at: "b11+0.6", over: 0.01, from: 0, to: 0, label: "faster, dry things", unit: "%", decimals: 0 },
      { at: "b12+0.2", over: 0.01, from: 12, to: 12, label: "faster, wet things", unit: "%", decimals: 0 },
      { at: "b14+0.6", over: 0.8, from: 12, to: 0, ease: "inOut", label: "berlin, 40 people", unit: "%", decimals: 0 },
      { at: "b17+1.2", over: 0.01, from: 0, to: 0, label: "fingertips wrinkled, of 5", unit: "", decimals: 0 },
    ],
    payoffAt: "b10+0.2",
  },
  cover: { at: 2.6 },
  publish: {
    source: "Kareklas, Nettle & Smulders, Biology Letters 9:20120999 (2013); Haseleu et al., PLoS ONE 9:e84949 (2014); Wilder-Smith & Chow, Muscle & Nerve 27:307 (2003); O'Riain, BMJ 3:615 (1973). See research/ledger.md.",
  },
  sound: {
    // composed in code (0 credits): a light glassy pluck in E-flat, water-bright; two drops: under the guess (b9) so the number lands
    // in silence, and a hush under turn 2's page slap (b14); the frame-one bed returns at b17 so the loop closes on the same sound
    music: {
      style: "pluck", key: "Eb", mode: "major", progression: ["I", "iii", "IV", "V"], seed: 211, level: -2, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 3 }, { from: "b6", energy: 2 }, { from: "b8", energy: 3 }, { from: "b10", energy: 0 },
        { from: "b11", energy: 2 }, { from: "b12", energy: 3 }, { from: "b14", energy: 1 }, { from: "b15", energy: 2 }, { from: "b17", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "heard", kind: "stab", level: -4 },
        { at: "b3", word: "prune", kind: "impact" },     // turn 1
        { at: "b4", word: "squeeze", kind: "bass" },
        { at: "b6", word: "pages", kind: "stab" },
        { at: "b11", word: "feature", kind: "stab" },
        { at: "b12", word: "grab", kind: "impact" },     // the answer
        { at: "b14", word: "Nothing", kind: "bass" },    // turn 2
      ],
      drops: [
        { at: "b9+1.6", beats: 1, tail: "cut", slam: false }, // after the b8 line ends (about b9+1.5), silent until the number
        { at: "b14", beats: 2, tail: "filter", slam: false },
      ],
    },
    sfx: [
      { at: 0.0, file: "foley/underwater-bubble-rise-t1", level: -12 },
      { at: "b1+0.5", file: "ui/soft-blip", level: -9 },
      { at: "b1+1.3", file: "ui/bubble-pop", level: -10 },
      { at: "b1+2.1", file: "ui/bubble-pop", level: -10 },
      { at: "b2+0.1", file: "transitions/soft-push-swell", level: -10 },
      { at: "b3+1.8", file: "ui/tick-lamp-tink-t1", level: -7 },          // the arrows bounce off the smooth finger
      { at: "b4+0.0", file: "transitions/dive-whoosh", level: -8 },       // through the waterline, into the pad
      { at: "b5+2.2", file: "transitions/surface-whoosh-up-t1", level: -9 },
      { at: "b6+0.0", file: "transitions/whip-swish-air-t1", level: -9 },
      { at: "b6+2.0", file: "foley/paper-slide", level: -7 },              // the two-page sheet settles
      { at: "b7+0.0", file: "transitions/surface-whoosh-up-t1", level: -10 },
      { at: "b8+0.3", file: "machines/split-flap-whirr-land-t1", level: -9 }, // the meter flips to the race
      { at: "b9+0.2", file: "transitions/soft-push-swell", level: -12 },
      { at: "b10+0.0", file: "ui/enamel-glint-shimmer-t1", level: -6 },
      { at: "b13+0.2", file: "foley/paper-slide", level: -8 },
      { at: "b14+0.0", file: "foley/paper-slide", level: -5 },             // the second page lands
      { at: "b15+1.5", file: "foley/cloud-shrug-puff-t1", level: -9 },     // the hand's shrug
      { at: "b17+0.2", file: "transitions/surface-whoosh-up-t1", level: -8 },
      { at: "b17+1.6", file: "foley/underwater-bubble-rise-t1", level: -10 },
    ],
  },
};
