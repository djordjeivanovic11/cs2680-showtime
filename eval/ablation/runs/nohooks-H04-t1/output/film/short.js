// "why don't spiders stick to their webs?": the beat sheet, the live meter and the sound outline (Why Arcade, animals).
// 108 BPM (one music beat = 0.556 s, a bar = 2.22 s). Annika tells the whole minute; the words on screen are keys only (the
// question, the live number, a few labels). Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our sum.
// Constraint: the film lives at the size of one hind foot (leg IV). The camera never pulls back further than her body, except once,
// the b2 web reveal. Her face comes in only for reactions. The lab is one isolated leg on fine forceps under a lamp, nothing grislier.
// Spine: a spider looks like she survives her own glue trap by tiptoeing on the dry spokes, but she handles the sticky line hundreds
// or thousands of times every web (S1), because her feet only offer the glue the tips of branched hairs, she lets go one hair at a
// time, and her legs wear a coating; rinse a leg in plain water and it grips the glue about 2.5 times harder (L8, L9: confirm the
// means against the paper's full text before lock).
// Voice: no durations yet (no voice generated); beatsheet.mjs estimates each line at `wps`. Tune tempo on the free dry run later.

const VOICE = { lead: 0.12, gap: 0.12, wps: 3.5, speed: 1.12, tempo: 1.0 };

export const BEATS = [
  { id: "b1", beats: 8, plate: ["a spider's foot", "in her own *glue*?"], say: "Yes, she meant to. Every web, over and *over*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L1, L4): macro, low and side-on, the golden orb-weaver's right hind foot pressed into a beaded capture thread, about to lift; one fat glue droplet bulges around the foot's hairs, lit gold from behind by first light; her body and eight dark eyes soft and huge behind the leg (a face, out of focus); deep moss-green forest beyond; the meter already reads 4.71 'coated leg, µN'. At 0.5 s the foot lifts: the droplet stretches, lets go and springs back round on the thread, the foot comes away clean (the promise and the mystery in one move). The camera eases in toward the hairs" },
  { id: "b2", beats: 7, plate: ["spokes: *dry*"], say: "Tidy answer: she only steps on the dry spokes. It doesn't hold *up*.", sayAt: 0.15, reveal: true,
    scene: "the one wide shot (L3): a fast pull-back up her leg and body to the whole orb in the dawn light: the spokes plain gold lines, the spiral beaded with glinting droplets; she stands on the hub, legs on the spokes (the tidy answer, shown); on 'up' a small gust bows the web and a spiral thread brushes across her hind leg" },
  { id: "b3", beats: 9, plate: ["the spiral: *glue*"], say: "I'm Annika. Watch the back leg: it pulls out the glue line itself. By *foot*.", sayAt: 0.15, turn: true,
    scene: "turn 1 (L2, L3, L4): the camera drops back to foot scale at the spinnerets as she lays the sticky spiral: leg IV reaches back, takes the fresh line as it leaves the spinnerets, extends (pulling more line), and presses it onto a spoke; the droplets bead up along the new line as it settles; 'foot' lands on the touch-down (her face turns slightly toward the camera: the hello is hers)" },
  { id: "b4", beats: 8, plate: ["*hundreds* of touches", "every web"], say: "Daniel Briceño and William Eberhard filmed it up close in Costa Rica. She never gets *stuck*.", sayAt: 0.15, reveal: true,
    scene: "the counter (L2, L12): the same move repeated fast in a rhythmic montage at foot scale, round after round of the spiral, each touch a small glint and tick; a tally of tiny pencil-white touch marks fills the margin behind her (a count you can't read to the end, never a number); a film-camera lens hood and its glint reflect in one droplet in the foreground (the biologists' close-up camera, L1; no people, no faces of theirs)" },
  { id: "b5", beats: 8, plate: ["*drip-tip* hairs"], say: "Her feet are hairy, and the hairs branch into points, so the glue only gets the *tips*.", sayAt: 0.15, reveal: true,
    scene: "mechanism 1 (L5, L13): a dive into the foot, through the dense hairs (setae) until one branched hair fills the frame like a small tree; a glue droplet meets it, slides out along the branch to its pointed tip and hangs there from one point of contact; the plate lands 0.3 s before the slide" },
  { id: "b6", beats: 6, plate: ["lets go one", "hair at a *time*"], say: "And she lifts like peeling tape. Never a *yank*.", sayAt: 0.15, reveal: true,
    scene: "mechanism 2 (L6): side-on at hair scale, the foot lifting: the hairs in their irregular rows pop free of the droplets one by one, left to right, each with its own tiny tick, the droplets springing back round (the literal picture beside the tape metaphor); a 'never a yank' ghost: for 0.3 s a dotted outline of the whole foot tearing off at once, crossed out" },
  { id: "b7", beats: 9, plate: ["leg + plain *water*"], say: "Now my favourite experiment: take a leg, give it a bath, and press it back on the *glue*.", sayAt: 0.15, turn: true,
    scene: "turn 2 (L7): hard cut to the lab: a single isolated hind leg held in fine steel forceps under a warm lamp (the only non-forest place in the film; clean, no gore); a bead of plain water swallows the foot and drains off; the rinsed foot lowers onto one sticky line strung across a small frame; the meter label changes to 'rinsed leg, µN' with the value still 4.71" },
  { id: "b8", beats: 6, plate: ["how much *stickier*?"], say: "My bet? Barely. It's only *water*.", sayAt: 0.15, reveal: true,
    scene: "the guess (L8): the forceps start to pull up; the line stretches with the foot; two drawn tags swing in beside it, '1.1x?' and '3x?' (guesses, drawn as guesses); cut-in to the spider back in the forest, eight eyes, watching (her reaction, worried)" },
  { id: "b9", beats: 2, plate: [],
    scene: "the held look: no plate; the line stretched taut under the pull, the droplet stringing out around the rinsed hairs; the music drops out under the end of her bet so the number lands in near-silence" },
  { id: "b10", beats: 6, plate: ["rinsed: *2.5x*", "the grip"], src: "briceño & eberhard, 2012",
    scene: "THE NUMBER (L8, L9 ours): the meter climbs 4.71 to 11.6 under 'rinsed leg, µN' as the line strains, then the foot rips free with a thread of glue still hanging off it; the square hops; beside it, for comparison, a ghost of the unwashed foot pops free at the meter's old 4.71 tick mark; the voice rests" },
  { id: "b11", beats: 6, plate: [], say: "Okay, I lose. Scrub that foot and her web starts to *want* it.", sayAt: 0.15, reveal: true,
    scene: "her reaction (a correction of her own bet, L7): back in the forest, close on the hero's face; she lifts her own hind foot and looks at it; the stray glue thread from the lab dissolves into a dither as we cut" },
  { id: "b12", beats: 9, plate: ["non-stick *coat*"], say: "She doesn't stick because her legs are coated, and her hairs only let the glue reach their *tips*.", sayAt: 0.15, answer: true,
    scene: "THE ANSWER (L5, L7): one continuous move down her leg to the foot pressing into the spiral again: a thin warm sheen drawn over every hair (the coat, labelled by the plate), the droplet touching only the pointed tips; she lifts clean; the meter label returns to 'coated leg, µN' and rolls back to 4.71" },
  { id: "b13", beats: 5, plate: [], src: "briceño & eberhard, 2012", say: "Here you get the experiment, not the *rumour*.", sayAt: 0.15, follow: true,
    scene: "the follow line (true about the channel: every film names its source): the forceps, lamp and the rinsed leg's frame fold into one small lab sketch hanging on a spoke beside her like a field note, the source cue still on; she taps the spoke and the sketch swings" },
  { id: "b14", beats: 10, plate: ["the coat comes", "*from*?"], say: "Where it comes from, they didn't test. After a wash, she pulled every leg through her *mouth*.", sayAt: 0.15, turn: true,
    scene: "the open question (L11, an honest shrug): the hero runs one leg after another through her mouthparts, a quick neat grooming gesture (a tender 'ew'), close and in profile; a drawn question mark of droplets beads up along a nearby spiral thread, never the brand mark" },
  { id: "b15", beats: 7, plate: [], say: "A whole trap, and she lives right in the middle of it.", sayAt: 0.15, leak: true,
    scene: "the leak (plain, never a joke) and the seam: the camera glides back down her leg to the hind foot as she steps it into the glue; the framing settles to frame one exactly (macro, low, side-on, the fat droplet bulging around the hairs, the meter at 4.71 'coated leg, µN'); the last frame equals frame 0 within 6/255, before the foot lifts, so the lift replays as new" },
  { id: "b16", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Six alternative first beats (hook_check.py), each from a different lens and first picture; BEATS[0] is the chosen one (o1, a
// question over the payoff picture; it does not open on "why", which 5 of the last 8 films did). Run the muted first-3-seconds test
// on o1 against o3 and o5 before lock.
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["a spider's foot", "in her own *glue*?"], say: "Yes, she meant to. Every web, over and *over*.", sayAt: 1.0,
    scene: "QUESTION OVER THE PAYOFF (chosen): macro on the hind foot pressed into a glue droplet, lifting clean at 0.5 s" },
  { id: "o2", beats: 7, plate: ["spider grabs her glue", "*hundreds* of times?"], say: "Every web she builds, she grabs her own glue by hand. Well, by foot.",
    scene: "COUNT: from behind the spinnerets, the sticky spiral laid round after round, each touch a glint and a tick (L2)" },
  { id: "o3", beats: 7, plate: ["rinse a spider's foot:", "does it *stick*?"], say: "One little bath, and her own web wants to keep it.",
    scene: "THE LAB FIRST: steel forceps under a warm lamp, a water bead draining off, then the rinsed spider part stuck fast in a strung glue line (L7)" },
  { id: "o4", beats: 7, plate: ["the fly is stuck.", "the spider? *not*."], say: "From down here the whole web is a trap. Except for her.",
    scene: "VICTIM'S POV: a tangled fly in the spiral, looking up as the spider walks over it unbothered; never gore" },
  { id: "o5", beats: 7, plate: ["spider foot hairs:", "*why* no stick?"], say: "This forest is the bottom of one spider foot.",
    scene: "SCALE REVEAL: one branched hair like a tree in a glowing glue fog; pull back through a forest of hairs until a whole spider stands in frame (L5)" },
  { id: "o6", beats: 7, plate: ["spiders walk dry", "spokes *only*?"], say: "Everyone says she only walks on the dry lines. Keep watching.",
    scene: "MYTH SHOWN: the orb from straight above with the dry spokes highlighted and the sticky spiral dimmed; then she steps off a spoke onto the spiral" },
];

export const CHOICES = {
  default: "a dewy orb web at dawn, 'they only walk on the non-sticky threads' plus 'and they have oily feet', a cute spider tiptoeing along the spokes, ending 'nature is amazing'",
  collision: "her web is a glue trap / her feet live in the glue; and plain water / the thing that makes the trap work on her",
  ours: "the bath, not the web: the film lives at the size of one hind foot and turns on a lab test anyone can picture (rinse the leg in plain water and it grips her own glue 2.5 times harder), then admits what nobody tested (where the coat comes from). Picked over the fly's-view lens (victim POV drifts to horror and spends the minute on the trap, not the answer) and the hair-forest scale reveal (scale zooms are the field's and our own most-used move)",
  constraint: "everything at the size of one hind foot: the camera never pulls back further than her body except once (the b2 web reveal); the lab is one leg in forceps, nothing else",
  risk: "a spider macro on frame one (arachnophobes swipe; we bet curiosity wins with a gold-lit foot, not fangs), and the film ends on an untested question instead of a neat bow",
  cut: "beats: the web-building time-lapse, a beat on the coating's chemistry (dodecane and friends), a beat on Gasteracantha, a hexane-vs-water comparison; figures: the hexane mean 10.4, the 2.2x, the p-value, the sample size (to the caption); lines: 'not oily, coated' (oil would mislead), 'nature's own Teflon' (brand name and a metaphor taking over), a follow line about reading methods sections (too close to the last film's page-eighty line)",
  signature: "rinse a spider's foot in plain water and her own web grabs it; the rinsed foot ripping free with a string of glue while the meter jumps from 4.71 to 11.6",
};

export const CHARACTER = {
  take: "the tidy answer (she tiptoes on the dry spokes) is a cop-out: she handles her own glue hundreds of times a web and gets away with it because her hairs only offer tips and her legs wear a coat that plain water washes off",
  delight: "the paper's own word 'drip-tip' for the hairs, and the washed-leg test measured in millionths of a newton, leg by leg",
  joke: "b1 'Yes, she meant to.' (the flat contradiction of the picture's apparent accident); b3 'By foot.' (fine-print aside); b8 the bet she'd lose, paid in b11 'Scrub that foot and her web starts to want it'; b13 experiment, not rumour",
  after: "b11: a correction of her own bet ('Okay, I lose.'), then the felt consequence",
  bit: "the counter: she names who measured it, Daniel Briceño and William Eberhard (b4); b15 is the plain leak, never add a joke to it",
};

export default {
  title: "why don't spiders stick to their webs?",
  bpm: 108,
  voice: VOICE,
  question: "why don't spiders stick to their webs?",
  // the follow test (D-062): one true reason to follow, right after the answer, fresh from this film
  follow: { arm: "line", line: "Here you get the experiment, not the rumour." },
  close: { closeDur: 1.1, scale: 0.26 },
  // one dominant hue: deep moss green (forest at first light); kept warm: the gold silk and glue glints, the lab lamp, the vermilion square
  grade: { hue: 110, pull: 0.1, keep: [8, 45], keepWidth: 28, satCap: 0.92, vibrance: 0.3, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter, a force gauge: the mean pull needed to free an unwashed leg (4.71 µN), then a water-rinsed one (11.6 µN) (L8);
    // the plate's 2.5x is the ratio of end to start (L9, ours). The unit keeps its capital N (a unit symbol, the one exception to lowercase).
    label: "coated leg, µN", unit: "", start: 4.71, decimals: 2,
    segments: [
      { at: "b7+2.0", over: 0.01, from: 4.71, to: 4.71, label: "rinsed leg, µN", decimals: 2 },
      { at: "b10+0.2", over: 1.4, from: 4.71, to: 11.6, ease: "in", label: "rinsed leg, µN", decimals: 2 },
      { at: "b12+2.0", over: 1.0, from: 11.6, to: 4.71, ease: "inOut", label: "coated leg, µN", decimals: 2 },
    ],
    payoffAt: "b10+1.6",
  },
  cover: { at: 0.4 },
  sound: {
    // Outline only (no generation here). Music is code-composed (0 credits): a woody marimba groove in the forest, thinning to
    // single plucks at hair scale (b5-b6), a dry clinical tick bed for the lab (b7-b8), a hard drop under the end of her bet (b9) so
    // the number lands in near-silence with the "Whaaaat?", the groove back for the answer, a hush for the open question (b14), and
    // frame one's bed again for the seam. Hits sit on Annika's stressed words. Two drops only (b9, b14 hush).
    music: {
      style: "marimba", key: "E", mode: "dorian", progression: ["i", "IV", "i", "VII"], seed: 2012, level: -2, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 3 }, { from: "b5", energy: 1 }, { from: "b7", energy: 2 }, { from: "b9", energy: 0 },
        { from: "b10", energy: 1 }, { from: "b11", energy: 2 }, { from: "b12", energy: 3 }, { from: "b14", energy: 1 }, { from: "b15", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "purpose", kind: "stab", level: -4 },
        { at: "b3", word: "foot", kind: "bass" },
        { at: "b4", word: "stuck", kind: "stab" },
        { at: "b6", word: "yank", kind: "stab" },
        { at: "b7", word: "glue", kind: "impact" },   // turn 2: the rinsed foot touches the line
        { at: "b11", word: "want", kind: "bass" },
        { at: "b12", word: "tips", kind: "impact" },  // the answer
      ],
      drops: [
        { at: "b9", beats: 2, tail: "cut", slam: false },  // silence under the stretched line until the number's plate
      ],
    },
    // Spot effects to place at the sound stage (score-and-sfx): the droplet's wet release (b1, b15 seam), a tick per touch (b4),
    // per-hair micro-pops (b6), forceps click and a water bead (b7), a line-stretch creak (b8-b9), the rip and glue string (b10).
    sfx: [],
  },
};
