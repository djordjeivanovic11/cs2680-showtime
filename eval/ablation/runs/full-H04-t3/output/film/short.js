// "why don't spiders stick to their webs?": draft beat sheet, 2026-12-03. 108 BPM (0.556 s a beat), 15 beats, 109 beats = about 60.6 s.
// Annika tells it (D-049, D-061 pace about 3.5 words a second, about 175 spoken words); `*word*` marks the word the music hits. Words on screen
// are keys only (the question, the live number, a few labels). Every claim is in research/ledger.md (L-numbers in the scene notes);
// "ours" marks our arithmetic. Constraint (brief): the camera lives at leg height; everything is at the scale of one leg and one droplet.
// Route: frame one is a fly stuck on a beaded glue line while a striped back leg comes down on the same line and lifts off clean, the meter
// (sticky line laid, m) already rolling; the bet (she only steps where there's no glue); turn 1 (building, her back leg shoves the fresh
// glue, hundreds to thousands of touches a web, L1, L2) with Annika's hello on the fly's side; the guess; the number (23.2 m, L4, ~20 s,
// the square hops, the voice rests); a tennis court 57 cm too long (ours, L12); the because one per beat: hairs (L6), moves (L7); turn 2
// (~37 s): Briceño and Eberhard wash a leg and it sticks (L8, L9); the frying-pan joke; the answer (~45 s, 76%); the follow line; her leak
// on the truest detail; the loop back onto the fly's line.
// Spine: a spider looks like she survives her web by stepping only where there's no glue, but she presses her back leg into her own glue
// hundreds to thousands of times per web, because her legs are hairy (the glue slides along the hairs), careful (moves that grip less)
// and coated (wash the coating off and the leg sticks).
export const BEATS = [
  { id: "b1", beats: 7, plate: ["same web. why isn't", "the *spider* stuck?"], say: "The fly touched it once. She's touched it hundreds of *times*.", sayAt: 0.5, reveal: true,
    scene: "frame one, leg-level macro at dawn: a fly stuck on a beaded glue line, wings buzzing, droplets trembling; a striped back leg comes down on the same line a few droplets away, the line bows, and at 0.5 s the leg lifts off clean (the droplet springs back); the meter already rolling at 3.1 (L1, L3; illustration)" },
  { id: "b2", beats: 7, plate: ["*dry*", "spokes"], say: "My bet was she only ever steps where there's no *glue*.", sayAt: 0.1, reveal: true,
    scene: "the camera runs along a plain spoke (no beads) at leg height; her eight leg tips placed on spokes only; the beaded spiral rings pass beside like a road we don't take; the label sits on the spoke (L3)" },
  { id: "b3", beats: 9, plate: ["her *back* leg"], say: "Nope. Laying the spiral, she shoves that leg against the fresh glue, over and *over*.", sayAt: 0.1, turn: true,
    scene: "turn 1: she lays the capture spiral (bottom first, L5); her fourth leg hooks the new beaded thread and presses it down to the spoke, again and again; each press bows the line and the droplets wobble; the meter climbs faster (L1, L2)" },
  { id: "b4", beats: 8, plate: ["hundreds to *thousands*", "of touches a web"], src: "briceño & eberhard, 2012", say: "The fly got *one*. I'm Annika, and honestly, I'm on the fly's side.", sayAt: 0.1, reveal: true,
    scene: "every press of the leg leaves a small gold spark on the line; the sparks pile up into a glittering swarm around the leg; the fly, still stuck in the corner of frame, gives one tired buzz (L1; the fly is a joke frame)" },
  { id: "b5", beats: 5, plate: ["sticky line in", "*one* web?"], say: "Guess. A ruler's worth? A *hallway*?", sayAt: 0.1, reveal: true,
    scene: "the guess: three ghost markers appear along the line at leg height, a 30 cm ruler, a hallway's length, a far-off flag; the meter keeps rolling past the ruler" },
  { id: "b6", beats: 6, plate: ["*23.2* metres"], src: "opell & stellwagen, 2019", reveal: true,
    scene: "the number: the finished spiral unwinds into one straight beaded line racing off to the horizon at leg height; the meter lands on 23.2, the square hops, the 'Whaaaat?' plays alone, the voice rests; small label 'one banded garden spider web, average' (L4)" },
  { id: "b7", beats: 9, plate: ["tennis court:", "23.77 m"], say: "Laid straight, it falls fifty-seven centimetres short of a tennis court. I'd have bet *over*.", sayAt: 0.2, reveal: true,
    scene: "the line lies along a clay tennis court seen from leg height, baseline to baseline; it stops just short of the far baseline; a single glue droplet sits in the gap; the gap gets a tiny '57 cm' tick (L11, L12 ours)" },
  { id: "b8", beats: 10, plate: ["branched *hairs*"], say: "Up close, her legs are fuzzy, and the glue drops slide along the hairs instead of grabbing *on*.", sayAt: 0.1, reveal: true,
    scene: "push in through the leg's surface: a forest of branched hairs with drip-shaped tips; a glue droplet the size of a beach ball meets the hair tips, slides along one hair and lets go; almost none of it touches the leg itself (L6)" },
  { id: "b9", beats: 5, plate: ["moves that", "grip *less*"], say: "And she steps like she's carrying hot *soup*.", sayAt: 0.1, reveal: true,
    scene: "the leg in slow motion: it meets the line at a careful angle, touches with the very tip and peels off rather than pulling straight; the droplet barely stretches (L7; the exact motion is a labelled reconstruction)" },
  { id: "b10", beats: 10, plate: ["washed leg:", "it *sticks*"], src: "briceño & eberhard, 2012", say: "Then Briceño and Eberhard dunked spider legs in solvent. Hexane, if you're asking. Off came the *coating*.", sayAt: 0.1, turn: true,
    scene: "turn 2, cool lab glass: one golden silk spider leg (a clean specimen, never gore) dips into a small glass labelled 'hexane'; it comes out and touches a sticky line; this time the line clings, stretches and won't let go; the beaker clinks (L8, L9)" },
  { id: "b11", beats: 5, plate: ["*non-stick*"], say: "Eight legs, and every one's a frying *pan*.", sayAt: 0.1, reveal: true,
    scene: "back on the web at dawn: an unwashed leg taps the glue and slides off; the glint on the leg flashes once like a pan's sheen (the label is the literal claim, L8)" },
  { id: "b12", beats: 13, plate: [], say: "That's why she doesn't stick: she's in her own glue constantly, and her legs are hairy, careful and coated, all *three*.", sayAt: 0.1, answer: true,
    scene: "one step shown whole at leg height: the hairs take the droplet, the tip peels off, the coated surface shines; she finishes the spiral's last inner turn and settles at the hub (L6, L7, L8, L13)" },
  { id: "b13", beats: 5, plate: [], say: "One why a day, always with the *paper*.", sayAt: 0.1, follow: true, reveal: true,
    scene: "the spider at the hub lifts one front leg, as if to turn a page; the dawn light swings through the web" },
  { id: "b14", beats: 8, plate: ["her glue can't", "get a *grip*"], say: "Hundreds of touches every web, and she never gets *caught*.", sayAt: 0.3, turn: true,
    scene: "the share line over the web; the camera drops back to leg height on the beaded line where the fly is stuck; the meter resets to 3.1; the back leg comes down a few droplets from the fly (the loop: ends exactly on frame one)" },
  { id: "b15", beats: 2, plate: [], scene: "close (overlay)" },
];

// Ten alternative first beats (hook_check.py); BEATS[0] is the chosen one (the fly stuck, her leg lifting off the same line).
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["same web. why isn't", "the *spider* stuck?"], say: "The fly touched it once. She's touched it hundreds of times.", sayAt: 0.5, scene: "the fly stuck, her back leg lifting off the same line (chosen)" },
  { id: "o2", beats: 6, plate: ["*23.2* metres", "of her own glue"], say: "She just built that. Now she has to live on it.", sayAt: 0.45, scene: "the finished spiral glittering, the meter at 23.2, the spider at the hub" },
  { id: "o3", beats: 6, plate: ["wash this leg", "and it *sticks*"], say: "Two scientists did exactly that. On purpose.", sayAt: 0.45, scene: "a leg dipping into a small glass in the lab" },
  { id: "o4", beats: 6, plate: ["your finger: *stuck*.", "her leg: fine."], say: "Touch a web and it follows you home. She doesn't have that problem.", sayAt: 0.45, scene: "a fingertip trailing glue threads beside a clean spider leg" },
  { id: "o5", beats: 6, plate: ["the fly lost.", "why didn't *she*?"], say: "Same line, same glue, two very different mornings.", sayAt: 0.45, scene: "a wide of the web at dawn, the fly in one corner, the spider in the other" },
  { id: "o6", beats: 6, plate: ["a *glue* road", "she walks every day"], say: "She paves it herself, and then she walks it.", sayAt: 0.45, scene: "leg-height view down a beaded line like a road" },
  { id: "o7", beats: 6, plate: ["*hairy* legs", "beat glue"], say: "Fuzz is doing a lot of work here.", sayAt: 0.45, scene: "a droplet sliding down a branched hair" },
  { id: "o8", beats: 6, plate: ["hundreds of touches.", "*zero* stuck."], say: "Every web. Every single one.", sayAt: 0.45, scene: "gold sparks piling up where the leg presses the line" },
  { id: "o9", beats: 6, plate: ["almost a *tennis*", "*court* of glue"], say: "And she lays the whole thing in one go.", sayAt: 0.45, scene: "a beaded line stretched across a clay court at leg height" },
  { id: "o10", beats: 6, plate: ["it's not the", "*spokes*"], say: "That's the answer everyone gives. It's not enough.", sayAt: 0.45, scene: "a plain spoke beside the beaded spiral, her leg reaching for the spiral" },
];

export const CHOICES = {
  default: "a macro of a garden spider on a dewy web; 'only the spiral is sticky, she walks on the dry spokes, and her feet are oily'; a fly struggling; 'nature is amazing' ending",
  collision: "a thread that catches a fly in one touch / a spider who presses her leg into that same glue hundreds to thousands of times while building each web, and walks off every time",
  ours: "the textbook answer (she avoids the glue) broken in the first ten seconds by her own building; one web's 23.2 m of glue laid on a tennis court, 57 cm short; then the leg-washing test that makes a spider's leg stick",
  constraint: "the camera lives at leg height: everything is at the scale of one leg and one glue droplet, even the tennis court",
  risk: "the hero is one back leg, not a face; the narrator takes the fly's side in her hello; turn 2 shows a single washed leg in a lab glass (clean specimen, never gore)",
  cut: "web recycling (she eats her web; the 97% figure is disputed and unread) and the 'oily feet' myth beat (the paper found a coating, so 'oil' would half-mislead); also cut a second guess plate before the number",
  signature: "a glue line stretched baseline to baseline on a tennis court, stopping 57 cm short with one droplet in the gap; and the washed leg that finally sticks",
};

export const CHARACTER = {
  take: "everyone says she avoids the sticky bits; she doesn't, she's in her own glue hundreds to thousands of times a web, and gets away with it three ways at once",
  delight: "the two researchers who washed spider legs on purpose to see if they'd stick (the footnote: 'Hexane, if you're asking.'), and the 57 cm by which one web misses a tennis court",
  joke: "b1 once vs hundreds; b4 on the fly's side; b5 a ruler's worth? a hallway?; b7 the bet she lost (over a tennis court); b9 hot soup; b11 every one's a frying pan",
  after: "b7: 'Laid straight, it falls fifty-seven centimetres short of a tennis court. I'd have bet over.' (her reaction and a lost bet, never the number read back)",
  bit: "hello in the 'by the way' slot at the first surprise (b4, ~12 s), taking the fly's side; the leak is b14, plain: 'Hundreds of touches every web, and she never gets caught.'",
};

// D-061 pace: tune tempo on the free dry run until the measured pace sits in channel.yaml's narration.target_wps (no voice generated yet)
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.5, speed: 1.12, tempo: 1.35 };

export default {
  title: "why don't spiders stick to their webs?",
  bpm: 108,
  voice: VOICE,
  question: "why don't spiders stick to their webs?",
  // the follow test (D-062): one true reason to follow on b13, after the answer
  follow: { arm: "line", line: "one why a day, always with the paper" },
  close: { closeDur: 1.1, scale: 0.28 },
  // one dominant hue: dawn gold (light through dew and silk); kept: the fly's blue-green, the lab glass's cool cyan
  grade: { hue: 40, pull: 0.1, keep: [165, 195], keepWidth: 28, satCap: 0.95, vibrance: 0.3, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // the live number: sticky (capture) line laid so far, rolling from a drawn mid-build 3.1 m to S3's average 23.2 m (L4) as the spiral
    // is laid; the square hops at 23.2; it holds through the tennis court; at the loop it resets to frame one's 3.1.
    label: "sticky line laid", unit: "m", start: 3.1, decimals: 1,
    segments: [
      { at: "b1+0.1", over: 20.4, from: 3.1, to: 23.2, ease: "out", decimals: 1 },
      { at: "b14+0.2", over: 0.01, from: 3.1, to: 3.1, decimals: 1 },
    ],
    payoffAt: "b6+0.6",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Briceño & Eberhard 2012, Naturwissenschaften 99:337-341; Opell & Stellwagen 2019, Scientific Reports 9:20279; ITF Rules of Tennis. See research/ledger.md.",
    // captions are drafted at the packaging stage (captions.md, virality skills); not written for this beat sheet
  },
  sound: {
    music: {
      // plan only: nothing generated. A tiptoeing pluck-and-harp groove at 108 BPM, D major, that drops to a single plucked note for the
      // number (the voice rests) and turns cool and glassy for the lab (b10); the loop closes on the same bar.
      style: "pluck", key: "D", mode: "major", seed: 108, level: -1, drums: "tick",
      sections: [
        { from: "b1", energy: 3 }, { from: "b3", energy: 4 }, { from: "b5", energy: 2 }, { from: "b6", energy: 1 }, { from: "b7", energy: 3 },
        { from: "b8", energy: 3 }, { from: "b10", energy: 2 }, { from: "b11", energy: 3 }, { from: "b12", energy: 3 }, { from: "b13", energy: 2 },
        { from: "b14", energy: 3 }, { from: "b15", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "times", kind: "impact" },
        { at: "b3", word: "over", kind: "bass" },
        { at: "b4", word: "one", kind: "impact" },
        { at: "b7", word: "over", kind: "impact" },
        { at: "b10", word: "coating", kind: "bass" },
        { at: "b12", word: "three", kind: "impact" },
      ],
      drops: [{ at: "b5+2.4", beats: 2, tail: "cut" }],
    },
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -6 },
      { at: "b3", file: "transitions/whip-swish-air-t1", level: -4 },
      { at: "b8", file: "transitions/dive-whoosh", level: -2 },
      { at: "b10+1.2", file: "ui/heavy-toggle-click-lock-t1", level: -4 },
      { at: "b11", file: "ui/enamel-glint-shimmer-t1", level: -5 },
      { at: "b14", file: "transitions/whip-swish-air-t2", level: -4 },
    ],
  },
};
