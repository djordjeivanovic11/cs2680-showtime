// "why don't spiders stick to their webs?" (Why Arcade short, about 57 s, picture-led: no narrator; plates carry the telling).
// 120 BPM (one music beat = 0.5 s). Every claim is in research/ledger.md (Briceño & Eberhard 2012, Naturwissenschaften 99:337).
// Spine: a spider looks like it just tiptoes around its own glue, but its back leg kicks the sticky line about 1,500 times
// for every web it builds, and it still doesn't stick, because the glue only ever touches the tips of branched hairs,
// the leg pulls out along its length so each drop slides off a hair tip one at a time, and a coating on the leg repels it.
// Route: frame one is the problem already happening (the golden orb-weaver kicking a beaded line, the counter running);
// the stakes (the same glue holds a fly); the wrong idea (only the spiral is sticky, so it dodges it?); turn 1 (no: it
// kicks the glue at every spoke); the because in macro (hairs, tips, one by one); the number when the web is done (~1,500,
// the square hops); turn 2, the lab (scrape the hairs off: stuck; wash the coating off: stuck harder); the plain answer;
// the joke (the fly has none of that); the close folds back into frame one.

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why don't *spiders*", "stick to webs?"], reveal: true,
    scene: "frame one: low and close on a golden silk orb-weaver at golden hour, mid-build; its back leg kicks the beaded sticky line at a spoke; glue beads flash; the counter runs from 130" },
  { id: "b2", beats: 6, plate: ["this glue", "*holds* flies"], turn: true,
    scene: "a fly blunders into the outer loops and sticks; it buzzes, kicks and stays put; the line bows" },
  { id: "b3", beats: 8, plate: ["only the *spiral*", "is sticky"], reveal: true,
    scene: "pull back to the whole web: bare spokes, the beaded spiral lit gold, the spider working inward" },
  { id: "b4", beats: 6, plate: ["so it *dodges*", "the glue?"],
    scene: "the spider's front legs walk the bare spokes; it steps over the beaded line" },
  { id: "b5", beats: 7, plate: ["nope. it *kicks* it."], turn: true,
    scene: "close on the back leg: it reaches back, snags the beaded line, pulls it from the spinnerets and presses it to a spoke" },
  { id: "b6", beats: 9, plate: ["at every *spoke*,", "every loop"], reveal: true,
    scene: "time-lapse: the spider runs the spiral round and round, loop after loop filling in, the counter racing" },
  { id: "b7", beats: 8, plate: ["the glue lands", "on *hairs*"], reveal: true,
    scene: "macro dive into the kicking leg: a forest of slanted, branched hairs; the beaded line comes down and snags on hair tops" },
  { id: "b8", beats: 8, plate: ["the leg slides out", "*lengthwise*"], reveal: true,
    scene: "the leg withdraws along its own length; each glue drop slides back up its hair toward the thin tip" },
  { id: "b9", beats: 7, plate: ["drops let go", "*one by one*"], answer: true, reveal: true,
    scene: "at the tips the drops neck and pop free one at a time, never together; the line springs back clean" },
  { id: "b10", beats: 9, plate: ["*~1,500* kicks", "per web,", "each back leg"], reveal: true,
    scene: "the number: pull back to the finished web, every loop beaded and glowing; the counter lands; the square hops" },
  { id: "b11", beats: 9, plate: ["scrape the hairs off:", "*stuck*"], turn: true,
    scene: "the lab test: a leg with its hairs scraped away pulls up from a beaded line; the drops smear flat on the bare leg and the line stretches into a deep V and holds" },
  { id: "b12", beats: 10, plate: ["wash the *coat* off:", "stuck again"], turn: true,
    scene: "a clear wash floods over a hairy leg and drains; the test again: the glue creeps down the hairs to the leg, the line drags deep before it tears free" },
  { id: "b13", beats: 9, plate: ["hairs, a coat,", "a *careful* pull"], answer: true, reveal: true,
    scene: "back at the hub in the last gold light: the spider, its hairy banded legs lit from behind, the finished web around it" },
  { id: "b14", beats: 9, plate: ["the fly has", "*none* of it"], reveal: true,
    scene: "the stuck fly buzzes and struggles; the spider walks up the spoke toward it, unbothered, looking at it" },
  { id: "b15", beats: 2, plate: [], scene: "close (overlay): frame one again, collapsed into the square" },
];

// Ten alternative first beats; BEATS[0] is the chosen one.
export const OPENINGS = [
  { id: "o1", plate: ["why don't *spiders*", "stick to webs?"], scene: "the back leg kicking the beaded line, counter running (chosen)" },
  { id: "o2", plate: ["it kicks its own *glue*"], scene: "macro: the beaded line snapping off a hairy leg" },
  { id: "o3", plate: ["stuck fly. free *spider*."], scene: "a fly glued beside the spider, both on the same line" },
  { id: "o4", plate: ["same glue, *two* endings"], scene: "split: the fly's leg glued, the spider's leg lifting free" },
  { id: "o5", plate: ["count the *kicks*"], scene: "the counter big, the leg kicking in rhythm" },
  { id: "o6", plate: ["a hairy leg vs *glue*"], scene: "macro forest of hairs, a drop sliding to a tip" },
  { id: "o7", plate: ["scrape the hairs: *stuck*"], scene: "the lab leg dragging the line into a V" },
  { id: "o8", plate: ["why isn't it *stuck*?"], scene: "the spider walking across the beaded spiral" },
  { id: "o9", plate: ["spiders walk on *glue*"], scene: "the foot pressing a bead flat on the line" },
  { id: "o10", plate: ["the web's *sticky* part"], scene: "a single bead of glue glinting in gold light" },
];

export const CHOICES = {
  default: "a garden spider at the hub of a dewy web; 'only the spiral is sticky and spiders walk on the dry spokes, plus oily feet'; ends on 'mystery solved'",
  collision: "the glue that holds a fly for good lets go of the spider's own leg about 1,500 times a web",
  ours: "break the dodging myth with the kick: the spider must touch its glue to build, so the counter of kicks is the problem, and the macro hairs are the answer",
  constraint: "no narrator: the picture and at most six words a plate carry it; every claim from one paper",
  risk: "a micro world of hairs and drops for 12 seconds in a film about a spider, and a counter that starts mid-web at 130",
  cut: "cut the oily-mouth history (Fabre, Hingston) and the 7x / 2x force numbers; one number only",
  signature: "the glue drop sliding up a branched hair and popping off its tip",
};

export const CHARACTER = {
  take: "the spider is not careful at all: it kicks its own glue on purpose, constantly, and gets away with it",
  delight: "the drops let go one by one because the hairs aren't in rows",
  joke: "the fly has none of it",
  after: "the counter lands, the square hops, then the lab undoes the trick twice",
  bit: "the fly's struggle is the stakes and the punchline",
};

export default {
  title: "why don't spiders stick to their webs?",
  bpm: 120,
  question: "why don't spiders stick to their webs?",
  close: { closeDur: 1.0, scale: 0.299 },
  // one dominant hue: golden-hour amber (the golden silk orb-weaver's own colour); kept: leaf green and the spider's cool silver
  grade: { hue: 40, pull: 0.12, keep: [95, 210], keepWidth: 34, satCap: 0.92, vibrance: 0.15, gamma: 0.97, shadow: 0.3, shadowEnd: 0.22, lift: 0.05 },
  beats: BEATS,
  meter: {
    label: "glue kicks, this web", unit: "", start: 130, decimals: 0,
    segments: [
      { at: "b1+0.1", over: 3.3, from: 130, to: 134, ease: "linear" },
      { at: "b2", over: 3.0, to: 137, ease: "linear" },
      { at: "b3", over: 3.5, to: 141, ease: "linear" },
      { at: "b4", over: 3.0, to: 144, ease: "linear" },
      { at: "b5", over: 3.5, to: 147, ease: "linear" },
      { at: "b6", over: 4.0, to: 820, ease: "inOut" },
      { at: "b7", over: 3.5, to: 1000, ease: "linear" },
      { at: "b8", over: 4.0, to: 1180, ease: "linear" },
      { at: "b9", over: 3.5, to: 1300, ease: "linear" },
      { at: "b10", over: 0.6, to: 1500, ease: "out", label: "briceño & eberhard" },
      { at: "b11", over: 0.01, to: 1500, label: "glue kicks, this web" },
      { at: "b15", over: 0.01, from: 130, to: 130 },
    ],
    payoffAt: "b10+0.6",
  },
  cover: { at: 0.2 },
  publish: {
    source: "Briceño & Eberhard, 'Spiders avoid sticking to their webs: clever leg movements, branched drip-tip setae, and anti-adhesive surfaces', Naturwissenschaften 99:337-341 (2012); the ledger is in research/ledger.md.",
    instagram: {
      caption: "why don't spiders stick to their own webs?\nthey don't avoid the glue. a golden orb-weaver's back leg pushes the sticky line about 1,500 times while it builds one web. the glue only touches the tips of branched hairs, the leg slides out lengthwise so drops slip off one by one, and a coating on the leg helps. scrape the hairs off and the leg sticks.\nsource: briceño & eberhard, naturwissenschaften 2012",
      hashtags: ["spiders", "spiderweb", "nature", "science"],
    },
    tiktok: {
      caption: "why don't spiders stick to their webs? the back leg kicks the glue about 1,500 times per web and lets go every time: hairy legs, a careful pull and a coating. source: briceño & eberhard 2012",
      hashtags: ["spiders", "spiderweb", "nature", "learnontiktok"],
    },
    youtube: {
      title: "why don't spiders stick to their webs?",
      description: "a golden silk orb-weaver's back leg pushes against its own sticky spiral about 1,500 times while it builds one web (briceño & eberhard's estimate). it doesn't stick because the glue lands on branched hairs, the leg pulls out along its length so each drop slides to a hair's tip and lets go one at a time, and the leg's surface resists the glue: scraped legs stuck about seven times harder, washed legs about twice as hard.\nsource: briceño & eberhard, naturwissenschaften 99:337 (2012).",
      hashtags: ["spiders", "spiderweb"],
    },
  },
  sound: {
    // code-composed score (compose.mjs, free): plucked strings for a web, A minor, lighter in the macro, a drop before the number
    music: {
      style: "pluck", drums: "tick", key: "A", mode: "minor", progression: ["i", "VI", "III", "VII"], seed: 1500, level: -2, swing: 0.1,
      sections: [{ from: "b1", energy: 3 }, { from: "b5", energy: 4 }, { from: "b7", energy: 2 }, { from: "b10", energy: 4 }, { from: "b11", energy: 3 }, { from: "b13", energy: 3 }, { from: "b15", energy: 3 }],
      hits: [
        { at: "b1+0.6", kind: "stab" }, { at: "b2+0.9", kind: "impact" }, { at: "b5", kind: "impact" }, { at: "b6", kind: "stab" },
        { at: "b7", kind: "bass" }, { at: "b9+0.6", kind: "stab" }, { at: "b9+1.4", kind: "stab" }, { at: "b9+2.2", kind: "stab" },
        { at: "b11", kind: "impact" }, { at: "b12", kind: "bass" }, { at: "b13", kind: "stab" }, { at: "b14", kind: "stab" },
      ],
      drops: [{ at: "b9+2.5", beats: 2, tail: "cut" }],
    },
    sfx: [],
  },
};
