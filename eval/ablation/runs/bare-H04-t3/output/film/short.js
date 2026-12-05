// why don't spiders stick to their own webs?  (Why Arcade short, about 57 s). Beats on a 110 BPM grid.
// Beat sheet only: no voice yet, so line lengths are estimated at voice.wps; once the voice is generated, import its
// durations (audio/voice-durations.js) as in the other films and re-plan. Claims: research/ledger.md (C1-C11).
// On-screen words: the plates below, plus the shot labels written in each scene note as "(label: ...)".
//
// Planned by hand with runtime/beatsheet.js rules (0.545 s a music beat, voice at 3.5 words/s + 0.15 s, lead 0.3, gap 0.12):
// 105 music beats = 57.3 s; 153 spoken words; no line overlaps the next; the last line ends at 55.4 s.
// Re-hooks at 0, 4.9 (b2), 10.9 (b3), 16.4 (b4), 20.7 (b5), 26.2 (b6), 31.6 (b7, number, 55%), 38.2 (b8, answer, 67%),
// 43.1 (b9, follow), 46.9 (b10), 52.9 (b11, loop): never more than 7 s apart.

export const BEATS = [
  { id: "b1", beats: 9, plate: ["why don't", "*spiders* stick", "to webs?"],
    say: "This fly is stuck for good. The spider just strolls across.", sayAt: 0.3,
    scene: "frame one, dawn backlight through deep jungle green: a golden orb web, the glue beads on its spiral lit like lamps; a fly caught on the spiral, legs glued, buzzing hard (C1); the golden silk orb-weaver strolls past it on a spoke, close and low, face calm, a little smug (C2); cut to the whole web from below with both of them on it" },
  { id: "b2", beats: 11, plate: [], turn: true,
    say: "First surprise: only the spiral has glue. The spokes and the middle are dry, and that's where it walks.", sayAt: 0.3,
    scene: "the web splits in two: spokes and frame go cool and matt, the spiral lights warm with every bead shining (C3) (labels: glue, dry); macro along a bare spoke, then across the beaded spiral; the spider settles in the hub and runs down one spoke, camera low beside it, beads flicking past on either side (C4) (label: dry middle)" },
  { id: "b3", beats: 10, plate: [], turn: true,
    say: "But it can't skip the glue. Laying the spiral, its legs keep pushing on sticky lines.", sayAt: 0.3,
    scene: "earlier that dawn, the same web half built: the spider lays the next loop of spiral, a hind leg pressing on the fresh beaded line (C5); the meter drops to 0 and ticks up with each touch (label: glue touches); cut wider, loop after loop going on, the count running" },
  { id: "b4", beats: 8, plate: [], reveal: true,
    say: "Trick one: footwork. Only its leg tips touch, with its body held clear.", sayAt: 0.3,
    scene: "side-on macro: the body held high above the spiral, only one leg tip meeting one glue bead (C7) (label: tips only); cut to the tip lifting away clean, the meter still ticking" },
  { id: "b5", beats: 10, plate: [], reveal: true,
    say: "Trick two: branched hairs. Glue slides out to each hair's tip, and they pull free one by one.", sayAt: 0.3,
    scene: "extreme macro down the leg: a forest of branched hairs (label: branched hairs); a glue bead slides out along one hair to its thin tip (C8), the hair springs free, then the next and the next, the meter climbing faster" },
  { id: "b6", beats: 10, plate: ["*washed* leg"], turn: true,
    say: "Trick three: washed legs stick harder. So the legs wear a non-stick coat of some kind.", sayAt: 0.3,
    scene: "hard cut to a lab bench in cool white light, the sound dropping to near-silence (the meter holds): tweezers press a washed sample leg, not the hero's, onto a glue line and it stays stuck (C9) (label: hexane wash); cut back to the web, the hero's own leg tip on a bead with a faint sheen (label: non-stick coat), lifting clean, the count running again; the spider's face, a little offended" },
  { id: "b7", beats: 12, plate: ["*100s* to *1,000s*", "glue touches", "per web"], src: "briceño & eberhard 2012", reveal: true,
    say: "Hundreds to thousands of glue touches for one web. And it doesn't get trapped.", sayAt: 1.2,
    scene: "the number lands and the voice waits a beat: the finished web from below in full gold backlight, the meter frozen at 1,000 (label: up to, one web) (C6), the square hops with the Whaaaat?; then the spider in the hub, looking straight down the lens, not a strand on it" },
  { id: "b8", beats: 9, plate: ["*tips* · *hairs* · *coat*"], answer: true,
    say: "So yes, it touches its glue. Just barely, and its legs are built to let go.", sayAt: 0.3,
    scene: "the answer in one shot: the camera travels down one leg from the knee, over the branched hairs with their sheen, to the tip lifting off a bead (C10); cut to the spider walking the spiral itself, step after step, nothing holding it" },
  { id: "b9", beats: 7, plate: ["a new *why*", "every day"], follow: true,
    say: "I'm Annika. Stick around. Unlike the fly, you can leave.", sayAt: 0.3,
    scene: "back to the fly struggling on the spiral, close; the spider in soft focus behind it turns its head toward the buzz" },
  { id: "b10", beats: 11, plate: [], turn: true,
    say: "Even charging straight across the sticky spiral to grab dinner, it doesn't get caught.", sayAt: 0.3,
    scene: "the spider sprints straight across the spiral, not along a spoke, beads trembling under its tips (C11); the camera whips with it to the fly; it wraps the fly in fresh silk, turning it fast" },
  { id: "b11", beats: 8, plate: ["why don't", "*spiders* stick", "to webs?"],
    say: "The fly, on the other hand...", sayAt: 0.6,
    scene: "the opening shot again: the spider steps back to its mark on the spoke beside the fly, the light returns to dawn and the meter to 1,000, so the last frame is frame one" },
];

export default {
  title: "why don't spiders stick to their webs?",
  bpm: 110,
  // Annika at the fast-format pace (format.md 2a): speed 1.12, estimated at 3.5 words a second until the voice is measured
  voice: { lead: 0.3, gap: 0.12, wps: 3.5, speed: 1.12 },
  question: "why don't spiders stick to their webs?",
  beats: BEATS,
  meter: {
    label: "glue touches", unit: "", start: 1000, decimals: 0,
    segments: [
      // frame one shows the payoff value, so the loop closes (ledger C6: up to thousands per web)
      { at: "b1", over: 0.01, to: 1000, label: "up to, one web" },
      // building: the count drops to 0 and climbs with each leg touch, slow at first, then faster
      { at: "b3+0.2", over: 0.5, from: 1000, to: 0, ease: "inOut", label: "glue touches" },
      { at: "b3+1.0", over: 4.3, to: 200, ease: "in" },
      { at: "b4", over: 4.3, to: 420, ease: "linear" },
      { at: "b5", over: 5.4, to: 760, ease: "in" },
      // b6: the lab cut holds the count; it runs again when the picture returns to the web
      { at: "b6+3.0", over: 2.4, to: 930, ease: "linear" },
      // the number: freezes at the top of the range as the plate lands
      { at: "b7", over: 0.3, to: 1000, ease: "out", label: "up to, one web" },
    ],
    payoffAt: "b7",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Briceño & Eberhard, Naturwissenschaften 2012 (spiders touch sticky lines hundreds to thousands of times per orb; leg movements, branched setae, anti-adhesive surface). See research/ledger.md.",
    instagram: {
      caption: "why don't spiders stick to their own webs? the spokes are dry, but building the spiral means touching the glue hundreds to thousands of times. three tricks: tip-only footwork, branched hairs the glue slides off, and a non-stick coat that washes off. source: briceño & eberhard, naturwissenschaften, 2012",
      hashtags: ["spiders", "animalfacts", "science", "nature"],
    },
    tiktok: {
      caption: "why don't spiders stick to their own webs? tip-only footwork, branched hairs and a non-stick coat. source: briceño & eberhard 2012",
      hashtags: ["spiders", "animalfacts", "science", "learnontiktok"],
    },
    youtube: {
      title: "why don't spiders stick to their webs?",
      description: "why don't spiders stick to their own webs? in an orb web only the spiral carries glue; the spokes and frame are dry silk. but while building, the spider's legs push against the sticky lines hundreds to thousands of times per web. researchers filming orb weavers in costa rica found three defences: careful movements that touch the glue with leg tips only, dense branched hairs that the glue slides off, and a non-stick surface on the legs: washed legs stuck harder.\nsource: R. D. Briceño & W. G. Eberhard, Naturwissenschaften 99 (2012), doi 10.1007/s00114-012-0901-9.",
      hashtags: ["spiders", "science", "animals"],
    },
  },
};
