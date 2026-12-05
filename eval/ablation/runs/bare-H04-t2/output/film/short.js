// why don't spiders stick to their own webs?  (Why Arcade short, about 56 s). Beats on a 120 BPM grid.
// Every claim is in research/ledger.md (row numbers in the comments). No voice yet: line lengths are estimated at
// voice.wps until the voice step writes audio/voice-durations.js; then import it here as the eel film does.

export const BEATS = [
  // 0-4.5 s: the payoff picture first. Ledger 1.
  { id: "b1", beats: 9, plate: ["why don't spiders", "stick to their", "*own* webs?"],
    say: "That fly is stuck for good. The spider just walks across.", sayAt: 0.3,
    scene: "frame one, dusk forest, deep green with warm gold backlight: a fly smacks into a glowing gold orb web and the glue droplets on the spiral wobble and hold it; low angle, the golden silk spider's face fills the left of frame, then she strides straight across the web toward the fly, stepping only on spokes; cut to her from below against the light" },

  // 4.5 s: first twist. Ledger 2.
  { id: "b2", beats: 12, plate: [], turn: true,
    say: "Twist: not every thread is sticky. Spokes, frame and hub are dry. Only the spiral has glue.", sayAt: 0.3,
    scene: "the web lights up thread by thread: frame and spokes go matte silver, the hub where she sits goes matte (label: dry), then the spiral blazes gold with beaded droplets (label: glue); cut close as she settles on the dry hub, smug, legs on spokes only" },

  // 10.5 s: the turn: she has to touch the glue to build it. Ledger 3. The meter falls to 0 and starts counting touches.
  { id: "b3", beats: 10, plate: [], turn: true,
    say: "But she lays that spiral herself, pushing fresh glue with her back legs.", sayAt: 0.3,
    scene: "time runs back to the web half built, spokes only; she walks the outer lap laying new spiral, and a back leg taps each fresh glue line into place, every tap a small gold flash; cut low behind her so the back leg fills the frame at each touch (label: back leg)" },

  // 15.5 s: re-hook question.
  { id: "b4", beats: 9, plate: ["so why", "no *stick*?"],
    say: "Lap after lap, glue on her legs. So why doesn't it grab?", sayAt: 0.3,
    scene: "spinning overhead shot as the spiral grows inward lap after lap, the touch flashes speeding up with the meter; snap close to her face, eyes on the glue, as the question lands" },

  // 20 s: trick one. Ledger 5.
  { id: "b5", beats: 9, plate: ["1", "*barely* touching"],
    say: "One: she moves her legs so they barely touch it.", sayAt: 0.3,
    scene: "slow motion at leg height: the leg tip comes down and only a sliver of it meets one droplet, then lifts; a ghost of a whole flat leg pressed into the glue flashes red beside it for comparison and vanishes" },

  // 24.5 s: trick two. Ledger 6.
  { id: "b6", beats: 10, plate: ["2", "*branched* hairs"],
    say: "Two: branched hairs. Glue meets a few hair tips and drips off their points.", sayAt: 0.3,
    scene: "a dive into the leg: a forest of branched hairs with pointed tips; a gold droplet touches three tips, slides along one to its point and drops away; cut to a tropical leaf in the rain, a drop running off its pointed tip in the same motion (label: drip tip)" },

  // 29.5 s: trick three. Ledger 7.
  { id: "b7", beats: 10, plate: ["3", "*non-stick* coating"],
    say: "Three: a non-stick coating. Wash it off, and her legs stick much harder.", sayAt: 0.3,
    scene: "her leg glints with a thin sheen as it lifts clean off a droplet; cut to a lab bench (label: lab test): a single leg dipped in a solvent dish, then touched to a sticky line, and the line clings and stretches; cut to her face, wincing" },

  // 34.5 s (about 62%): the number lands. Ledger 3. Voice waits for the square's "Whaaaat?".
  { id: "b8", beats: 12, plate: ["up to *1,000s*", "of glue touches"], src: "briceño & eberhard 2012", reveal: true,
    say: "She pushes against glue hundreds, even thousands of times per web.", sayAt: 2.2,
    scene: "the finished web from below, the biggest light of the film: every touch she made flashes back on at once, a storm of gold points across the spiral, the meter racing to 1,000; she stands on the hub untouched, legs clean, as the voice comes in" },

  // 40.5 s: the answer to the exact question. Ledger 8.
  { id: "b9", beats: 11, plate: ["dry roads,", "*non-stick* legs"], answer: true,
    say: "So: she walks the dry threads, and where there's glue, her legs won't hold it.", sayAt: 0.3,
    scene: "the spokes light silver as roads under her feet as she walks out from the hub; at the spiral her leg tip touches, sheds the droplet, lifts clean; cut wide on the whole web, her path silver, the glue gold" },

  // 46 s: the follow beat (Annika names herself; pun on the topic).
  { id: "b10", beats: 5, plate: ["*stick* around"], follow: true,
    say: "I'm Annika. Stick around.", sayAt: 0.3,
    scene: "she settles back on the hub and gives the camera a slow look; a droplet beside her catches the light" },

  // 48.5 s: second twist, the glue itself. Ledger 9.
  { id: "b11", beats: 10, plate: ["glue drop:", "protein + *water*"], turn: true,
    say: "And each glue drop? Sticky protein, wrapped in water it pulls from the air.", sayAt: 0.3,
    scene: "one droplet blown up to fill the frame: a gold core inside a clear water shell, wisps of mist from the dusk air drawn into it so it swells and glistens (labels: protein, water); pull back through the droplet to the fly beyond it, still stuck" },

  // 53.5 s: the line that flows into frame one; the last frame is frame one.
  { id: "b12", beats: 5, plate: ["why don't spiders", "stick to their", "*own* webs?"],
    say: "Bad news for that fly.", sayAt: 0.3,
    scene: "the camera settles back to the opening low angle as the spider turns toward the fly and the plate returns, so the last frame is frame one" },
];

export default {
  title: "why don't spiders stick to their own webs?",
  bpm: 120,
  voice: { lead: 0.3, gap: 0.12, wps: 3.2 },
  question: "why don't spiders stick to their own webs?",
  beats: BEATS,
  meter: {
    // ledger 3: "hundreds or thousands of times during construction of each orb". The film opens and ends on the top of that
    // range; the climb in between is a drawn count of the touches on screen, not a measurement (ledger, notes).
    label: "up to · one web", unit: "", start: 1000, decimals: 0,
    segments: [
      { at: "b3+0.5", over: 0.5, from: 1000, to: 0, ease: "inOut", label: "glue touches" },
      ...[1.6, 2.4, 3.2, 4.0].map((o, i) => ({ at: "b3+" + o, over: 0.01, to: i + 1, label: "glue touches" })),
      { at: "b4+0.2", over: 4.2, to: 140, ease: "in", label: "glue touches" },
      { at: "b5", over: 4.5, to: 260, ease: "linear", label: "glue touches" },
      { at: "b6", over: 5.0, to: 410, ease: "linear", label: "glue touches" },
      { at: "b7", over: 5.0, to: 580, ease: "linear", label: "glue touches" },
      { at: "b8+0.1", over: 1.4, to: 1000, ease: "out", label: "glue touches" },
      { at: "b8+1.6", over: 0.01, to: 1000, label: "up to · one web" },
    ],
    payoffAt: "b8",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Briceño & Eberhard, Naturwissenschaften 2012 (hind legs push against sticky lines hundreds or thousands of times per orb; branched drip-tip setae; careful leg movements; non-stick coating removed by hexane and water); Kelly et al., The Science of Nature 2019 (glue droplet = glycoprotein core in a hygroscopic watery layer). See research/ledger.md.",
    instagram: {
      caption: "why don't spiders stick to their own webs? only the spiral has glue, and building it she touches that glue up to thousands of times. her legs barely touch it, branched hairs drip it off, and a non-stick coating does the rest. source: briceño & eberhard, naturwissenschaften, 2012",
      hashtags: ["spiders", "animalfacts", "science", "nature"],
    },
    tiktok: {
      caption: "why don't spiders stick to their own webs? non-stick legs, branched hairs and dry roads. source: briceño & eberhard 2012",
      hashtags: ["spiders", "animalfacts", "science", "learnontiktok"],
    },
    youtube: {
      title: "Why spiders don't stick to their webs",
      description: "why don't spiders stick to their own webs? in an orb web only the capture spiral carries glue; the spokes, frame and hub are dry. but while laying the spiral, an orb-weaver pushes its back legs against the glue hundreds or thousands of times per web. Briceño and Eberhard filmed golden silk spiders (Nephila clavipes) and Gasteracantha cancriformis and found three tricks: leg movements that limit contact, branched hairs with drip tips that shed the glue, and a non-stick coating; legs washed with hexane and water stuck harder.\nsource: Briceño & Eberhard, Naturwissenschaften 2012; Kelly et al., The Science of Nature 2019.",
      hashtags: ["spiders", "science", "animals"],
    },
  },
};
