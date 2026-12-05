// "why doesn't a spider stick to its web?": the beat sheet. 120 BPM. Annika tells the whole minute (D-049, about 151 words);
// `*word*` marks the word the music hits. Words on screen are keys only: the question, labels, the number and its source cue.
// Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic or our drawing.
// Constraint (brief): the camera never leaves the web's scale. It opens on one glue bead as big as a marble on the sticky spiral
// and pulls back across the film, so the whole web first fits in frame at the number (b7). Punch-ins go only to the leg.
// Hero: an adult female banded garden spider (Argiope trifasciata, L1), silver bands, no face; she reacts with her body.
// The mechanism was shown in two other orb weavers (S2); the film says "orb weavers" for it and labels the washed leg "nephila leg".
// Spine: a spider looks safe on her own glue because she steps only on the dry spokes, but she touches the glue on purpose
// hundreds of times a web, and doesn't stick because three things work together: branched drip-tip hairs that meet the glue only at
// their tips, dab-and-lift leg moves, and a coating glue grips badly. Wash the coating off, and the leg sticks more.
export const BEATS = [
  { id: "b1", beats: 6, plate: ["why doesn't", "she *stick*?"], say: "She's laying glue and patting it with her *foot*.", sayAt: 0.5, reveal: true,
    scene: "frame one (L1, L2, L5, L6): extreme close-up at glue-bead scale; a row of lit glue beads strung along one sticky spiral line, each as big as a marble, chartreuse meadow out of focus behind; the spider's hind leg (leg IV), banded and hairy, already in motion, comes down and TAPS the line; the beads wobble; the meter 'glue line laid, m' at 0.0 beside the square from frame one; at 0.5 s (the change) the leg lifts and the line springs back, a bead swinging; the camera begins its slow pull-back so her silver-banded abdomen and the spinnerets enter frame by 2.5 s, a fresh line paying out of them" },
  { id: "b2", beats: 6, plate: ["dry *spokes*", "sticky spiral"], plateAt: 0.3, say: "The usual answer: she only steps where it's *dry*.", sayAt: 0.6, reveal: true,
    scene: "the usual answer (L3, L4): the pull-back reaches a wedge of the web: straight bare radii (no beads, matte silver) crossing the beaded spiral; the two plate lines are LABELS with leader lines, 'dry spokes' on a radius, 'sticky spiral' on the beaded line; she walks out along a radius, all eight feet on dry silk; the beat's change is her stepping between two spiral turns without touching them" },
  { id: "b3", beats: 7, plate: ["she touches it.", "on *purpose*."], say: "Watch her build: that back leg taps the glue again and *again*.", sayAt: 0.3, turn: true,
    scene: "TURN 1 (L5, L7): she lays the next spiral turn; the hind leg reaches back, touches the new sticky line and pulls more line from the spinnerets (S3's leg IV caption), again and again; each touch is a marimba hit (the sound gag starts here); the meter climbs with each laid stretch (L15, ours); the label 'dry spokes' from b2 is struck through in one stroke as the second line of the plate lands" },
  { id: "b4", beats: 7, plate: ["*hundreds* of taps", "per web"], say: "Arachnologists call it leg four. It never gets a day *off*.", sayAt: 0.3, reveal: true,
    scene: "scale of the habit (L5, L6): the camera pulls back further; the build speeds up (a time-lapse, the spiral filling turn by turn); a tally of small marks ticks along the frame's edge with each tap, too fast to count (no tally number on screen: S2 gives 'hundreds or thousands', never an exact count); a tiny label 'leg IV' rides on the hind leg for one second as she says 'leg four'" },
  { id: "b5", beats: 5, plate: ["*1* m? 5 m?", "20 m?"], say: "Quick guess: how much glue line goes into one web?", sayAt: 0.1, reveal: true,
    scene: "the guess: the time-lapse freezes on the half-built web; the meter stops at 3.1 (L15, ours: progress, never a measurement); three silk tags drop in on threads, '1 m', '5 m', '20 m', swinging" },
  { id: "b6", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; the music drops out; the tags still swing; a slow push-in on the meter and the square" },
  { id: "b7", beats: 6, plate: ["one web, on average:", "*23.2* m of glue line"], src: "opell & stellwagen, sci. rep., 2019",
    scene: "THE NUMBER (L1): the time-lapse finishes the spiral in one rush as the meter rolls 3.1 -> 23.2; the camera completes its pull-back: the whole finished orb fits the frame for the first time, the spider at the hub, small; the square hops with the 'Whaaaat?'; the '20 m' tag is the closest and glows; the voice rests" },
  { id: "b8", beats: 7, plate: ["nearly a tennis *court*"], say: "Flypaper you could serve an ace down, and she *lives* on it.", sayAt: 0.2, reveal: true,
    scene: "the scale, felt (L14, ours 23.2/23.77): the sticky spiral unspools from the web into one straight glistening line laid across the meadow grass; a faint chalk tennis-court sideline draws itself beside it, the glue line stopping just short of the baseline; the spider stays at the hub of the bare frame-and-spokes web (the spiral is now the line), then the line winds back into the web" },
  { id: "b9", beats: 8, plate: ["oil? hair?", "*tiptoes*?"], say: "I bet oily feet. Turns out it's all three, which feels like *cheating*.", sayAt: 0.2, reveal: true,
    scene: "her bet (L4, L12): the punch-in back to the leg starts; three tags hang beside it, 'oil?', 'hair?', 'tiptoes?'; on 'all three' all three tags light at once; the spider's reaction: she lifts the leg and turns it over, as if inspecting it" },
  { id: "b10", beats: 7, plate: ["branched *hairs*"], say: "Her legs are a thicket, so the glue only gets the *tips*.", sayAt: 0.2, reveal: true,
    scene: "hairs (L8): punch-in to the leg resting on a sticky line; the leg is a forest of forked hairs (setae) standing off the leg; cross-section cutaway: the glue beads touch only the hair tips, never the leg's surface; contact points flash where tip meets glue (a few small lit dots, the literal 'less area of contact')" },
  { id: "b11", beats: 7, plate: ["drip-tip *hairs*"], say: "Each one ends in a point, and the drop slides down and *falls*.", sayAt: 0.2, reveal: true,
    scene: "drip tips (L9): closer still on one hair; a glue bead caught on it slides along the hair toward its pointed tip, hangs, and drips off into the air below the web; the term arrives after the picture has shown it (show, say, name)" },
  { id: "b12", beats: 6, plate: ["dab. lift.", "never *drag*."], say: "Watch that leg: in, out, like the line's *hot*.", sayAt: 0.2, reveal: true,
    scene: "careful moves (L10): pull back to the whole leg; she dabs the sticky line, lifts straight off, dabs again; a ghost of the WRONG move (a leg dragging along the line, beads smearing onto it) flickers once beside it in grey and is crossed out; the plate's literal words sit beside the metaphor's beat" },
  { id: "b13", beats: 6, plate: ["+ a non-stick *coat*"], say: "So there is something on her legs. Partial credit to *me*.", sayAt: 0.2, reveal: true,
    scene: "the coat (L11): a thin sheen runs down the leg like light on wax; glue beads that touch it bead up and roll instead of spreading; no word 'oil' anywhere (the paper says 'chemical coating or surface layer')" },
  { id: "b14", beats: 8, plate: ["no coat?"], say: "They washed legs in hexane, a solvent, and pressed them to the *glue*.", sayAt: 0.2, turn: true,
    scene: "TURN 2 (L13): cut to a small lit lab bench beside the web (a glass vial labelled 'hexane', fine tweezers): a single shed-looking leg, labelled 'nephila leg', is dipped and rinsed; the sheen of b13 washes off it; the tweezers bring it to a sticky line; the hero watches from her web in the background" },
  { id: "b15", beats: 5, plate: ["it *sticks*."],
    scene: "the stick (L13, no voice): the washed leg touches the line; when the tweezers pull it back, the line stretches long, beads clinging, before it lets go much later than the coated leg did in b13 (sticks MORE, never glued for good); the hero's reaction: she lifts one of her own legs clear of the line and holds it up" },
  { id: "b16", beats: 7, plate: ["less contact.", "*less* grip."], say: "Tip-only hairs, dabs not drags, and the coat does the *rest*.", sayAt: 0.2, answer: true,
    scene: "THE ANSWER (L8, L10, L11, L12): back at the hero's leg on the web; the three tricks as one picture in one move: hair tips meet the beads, the leg dabs and lifts, the coat's sheen catches the light; a bead drips off as she walks on" },
  { id: "b17", beats: 7, plate: [], say: "She builds the one thing that should catch her, and strolls *across*.", sayAt: 0.2, leak: true,
    scene: "her sincere line, plain (never a joke): the camera begins its reverse, pushing in from the whole orb as she crosses the sticky spiral to the hub with the light behind her; the meter returns toward 0.0 (b18)" },
  { id: "b18", beats: 4, plate: [],
    scene: "the seam: the push-in lands at bead scale on the same stretch of spiral as frame one; the hind leg comes down for a tap, phase-matched to frame 0 at the seam; last frame = frame 0 within 6/255" },
  { id: "b19", beats: 2, plate: [], scene: "close (overlay): frame one exactly (bead scale, the leg mid-tap), collapsed into the square inside the loop seam" },
];

// Alternative first beats, each from a different lens; BEATS[0] is the chosen one (o1). Muted first-3-s test still to run.
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["why doesn't", "she *stick*?"], say: "She's laying glue and patting it with her *foot*.", sayAt: 0.5,
    scene: "THE DETAIL NOBODY SHOWS (chosen): bead scale, the hind leg tapping a fresh glue line as it pays out of the spinnerets" },
  { id: "o2", beats: 6, plate: ["*23.2* m of glue.", "she walks on it."], say: "One web, a tennis court of glue, and one spider strolling across.", sayAt: 0.5,
    scene: "SCALE FIRST: the glue line straight across a meadow beside a chalk court line, the spider walking it like a tightrope" },
  { id: "o3", beats: 6, plate: ["a spider leg", "in *hexane*."], say: "This leg's about to get stuck in its own web. On purpose.", sayAt: 0.5,
    scene: "THE EXPERIMENT FIRST: tweezers lowering a washed leg toward a beaded line, the hero watching from the hub" },
  { id: "o4", beats: 6, plate: ["the fly sticks.", "*she* doesn't?"], say: "Same web, same glue, two very different afternoons.", sayAt: 0.5,
    scene: "SIDE BY SIDE: a hoverfly snagged on the spiral while the spider walks past on the next turn" },
  { id: "o5", beats: 6, plate: ["*one* hair,", "one drop of glue"], say: "Watch this drop. It's about to slide right off.", sayAt: 0.5,
    scene: "MICRO: one drip-tip hair filling the frame, a glue bead sliding down it" },
];

export const CHOICES = {
  default: "a dewy orb web at sunrise, a spider strolling the spokes; 'spiders only walk on the non-sticky threads and have oily feet'; a slow zoom on a leg; ends on 'nature is amazing'",
  collision: "a trap built to hold anything that touches it / its builder pats the glue down with her own hind leg hundreds of times while she lays it",
  ours: "the build itself as the evidence: frame one is leg IV tapping fresh glue at bead scale, which breaks the 'dry spokes' answer in the first turn; the answer is three stacked habits (tip-only hairs, dab-and-lift, a coat), and the second turn takes the coat away in hexane so the leg sticks more",
  constraint: "the camera never leaves the web's scale: one continuous pull-back from a glue bead to the whole orb (which first fits at the number), then the reverse push-in to the loop",
  risk: "the turn-2 picture is a detached spider leg on tweezers, played straight and labelled, no gore; and Annika's bet ('oily feet') is a third right, so she gets partial credit instead of being simply wrong",
  cut: "beats: the prey-catch (a fly hitting the web), the dew at sunrise, the spider eating her web; figures: about 141,500 glue droplets per web (ours, mixes two means), 'up to 80% of the web's dry mass'; lines: a gecko callback (another sticky film, but a different mechanism, so it muddies), 'nature's non-stick pan', the alkane names of the coating (not read in a primary source)",
  signature: "the hind leg's tap on the glue scored as a marimba hit every time, until the hexane-washed leg drags the line long and the hero lifts her own leg clear",
};

export const CHARACTER = {
  take: "the oily-feet answer everyone repeats is a third of the truth: she survives her own glue with three small habits stacked, and she touches the glue far more than the dry-spokes story admits",
  delight: "leg four: arachnologists number the legs, and the back one does the risky job hundreds of times a web; and somebody washed spider legs in hexane to check",
  joke: "b4 leg four never gets a day off; b8 flypaper you could serve an ace down; b9 all three feels like cheating; b12 like the line's hot; b13 partial credit to me",
  after: "b8: 'Flypaper you could serve an ace down, and she lives on it.' (never the number read back)",
  bit: "her bet in b9 ('I bet oily feet') paid off as partial credit in b13; b17 'She builds the one thing that should catch her, and strolls across.' is the plain leak: never add a joke to it",
};

// No voice is generated yet: line lengths are estimated (beatsheet.js) until audio/voice-durations.js exists.
const VOICE = { lead: 0.2, gap: 0.2, wps: 3.5, tempo: 1.08 };

export default {
  title: "why doesn't a spider stick to its web?",
  bpm: 120,
  voice: VOICE,
  question: "why doesn't a spider stick to its web?",
  follow: { arm: "line", line: "Arachnologists call it leg four. It never gets a day off." },
  close: { closeDur: 1.0, scale: 0.26 },
  // one dominant hue: meadow chartreuse (about 75 degrees); silver silk and paper-white glue highlights; warm umber ink shadows
  grade: { hue: 75, pull: 0.1, satCap: 0.95, vibrance: 0.3, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter: glue line laid, in metres. The climb in b1-b5 is drawn progress of the build (L15, ours), frozen at the guess;
    // the only sourced value is 23.2 (L1), rolled in at the number; back to 0.0 for the loop.
    label: "glue line laid, m", unit: "", start: 0, decimals: 1,
    segments: [
      { at: "b1+0.5", over: 2.5, from: 0, to: 0.4, ease: "out", label: "glue line laid, m", decimals: 1 },
      { at: "b3+0.3", over: 7.0, from: 0.4, to: 3.1, ease: "inOut", label: "glue line laid, m", decimals: 1 },
      { at: "b7+0.2", over: 1.2, from: 3.1, to: 23.2, ease: "inOut", label: "glue line, one web, m", decimals: 1 },
      { at: "b17+2.0", over: 1.2, from: 23.2, to: 0, ease: "inOut", label: "glue line laid, m", decimals: 1 },
    ],
    payoffAt: "b7+1.4",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Opell & Stellwagen, Scientific Reports 9:20279 (2019); Briceño & Eberhard, Naturwissenschaften 99:337-341 (2012). See research/ledger.md.",
  },
  sound: {
    // Sound plan (draft; nothing generated). Code-composed music, 0 credits. A woody marimba groove where every hind-leg tap is a
    // marimba hit (the sound gag, b1-b4), one drop before the number (b6) so 23.2 lands in silence plus the brand thunk and
    // "Whaaaat?", a light lift through the three tricks, a hush for the lab (b14) so the stretch-and-snap of b15 is heard alone,
    // then the frame-one groove again so the loop closes on the same bar. Hits sit on Annika's stressed words.
    music: {
      style: "marimba", key: "E", mode: "dorian", progression: ["i", "IV", "i", "VII"], seed: 4, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 3 }, { from: "b5", energy: 2 }, { from: "b7", energy: 0 }, { from: "b8", energy: 2 },
        { from: "b10", energy: 3 }, { from: "b14", energy: 1 }, { from: "b16", energy: 3 }, { from: "b17", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "foot", kind: "stab", level: -4 },
        { at: "b3", word: "again", kind: "bass" },        // turn 1
        { at: "b4", word: "off", kind: "stab" },
        { at: "b8", word: "lives", kind: "stab" },
        { at: "b9", word: "cheating", kind: "stab" },
        { at: "b14", word: "glue", kind: "impact" },     // turn 2
        { at: "b16", word: "rest", kind: "impact" },     // the answer
      ],
      drops: [
        { at: "b6", beats: 3, tail: "cut", slam: false }, // silence under the held look; the number's plate slams in
      ],
    },
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -8 },
      { at: "b5+0.2", file: "foley/weight-pan-clink-t1", level: -9 },      // the guess tags drop in
      { at: "b6+0.1", file: "transitions/soft-push-swell", level: -12 },   // push-in into the silence
      { at: "b7+0.0", file: "ui/tick-lamp-tink-t1", level: -10 },          // the number's plate
      { at: "b8+0.2", file: "transitions/whip-swish-air-t2", level: -10 }, // the spiral unspools across the meadow
      { at: "b15+0.6", file: "foley/tin-seesaw-creak-t1", level: -8 },     // the washed leg drags the line long
    ],
  },
};
