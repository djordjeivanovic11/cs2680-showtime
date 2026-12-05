// why do we hiccup?  (Why Arcade short, about 60 s). Beats on a 100 BPM grid. Claims: research/ledger.md (C1-C11).
// audio/voice-durations.js is written by the voice step (short-voice.mjs, free, measures each line); until it exists,
// each line is estimated at voice.wps so the beat sheet still loads.
const VOICE_D = await import("./audio/voice-durations.js").then((m) => m.default, () => ({ durations: {} }));

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why do we", "*hiccup*?"], say: "That jolt starts under your lungs. A muscle there just fired without asking you.", sayAt: 0.35,
    scene: "frame one: a kid at a kitchen table at night, fridge light warm on one cheek, a glass of fizzy drink with a straw in front; HIC: the shoulders jump, the eyes go wide, a dome of light flashes under the ribs through the shirt; second hic at the end of the line, the kid's look straight down at their own chest (no hands in shot)" },
  { id: "b2", beats: 5, plate: ["*diaphragm*"], say: "Your diaphragm yanks down, and air rushes in.", sayAt: 0.3,
    scene: "dive through the shirt into the chest: the lungs glow above a muscle dome; the dome snaps flat and down, the lungs swell, a stream of bright air pours down the windpipe (label: diaphragm)" },
  { id: "b3", beats: 8, plate: ["*vocal cords*"], say: "Then your vocal cords slam shut on it. Air hitting that shut door makes the hic.", sayAt: 0.3,
    scene: "ride the air up the windpipe to the throat: the two vocal cords from above, open like a V; they snap shut, the rushing air piles into them and a ring of sound bursts out of the kid's mouth; cut back to the kid's face jolting on the hic (label: vocal cords)", reveal: true },
  { id: "b4", beats: 7, plate: ["*stretched*", "stomach"], say: "What sets it off? A stretched stomach, for one: fizzy drinks, or eating fast.", sayAt: 0.3,
    scene: "x-ray side view: the fizzy drink goes down, the stomach balloons with bubbles right up under the diaphragm dome and presses on it; cut to the bulging stomach wall from inside, bubbles crowding (label: stomach)", turn: true },
  { id: "b5", beats: 8, plate: ["*brainstem*"], say: "Nerves carry that stretch up to your brainstem, to a hiccup circuit of its own.", sayAt: 0.3,
    scene: "a spark leaves the stomach wall and races up a glowing nerve past the heart and lungs into the neck; the camera follows it up into the base of the brain, where a small cluster lights up apart from the steady breathing rhythm pulsing beside it (labels: nerve, brainstem)" },
  { id: "b6", beats: 7, plate: [], say: "It fires the diaphragm and the vocal cords, one right after the other.", sayAt: 0.3,
    scene: "from the cluster two sparks shoot back down two nerves: the long one to the diaphragm, the short one to the throat; wide x-ray of the whole kid as both light, diaphragm first, cords a blink later, HIC" },
  { id: "b7", beats: 9, plate: ["one *reflex*", "on repeat"], say: "So that's why you hiccup: a stretch trips that circuit, and it keeps firing for a while.", sayAt: 0.3,
    scene: "the whole loop drawn as one lit path through the x-ray kid, stomach to brainstem to diaphragm and cords; it runs again and again, each lap a hic; cut to the kid's face, annoyed, cheeks puffed, bracing for the next one", answer: true },
  { id: "b8", beats: 6, plate: [],
    scene: "slow motion, the music drops away: one hic, inside, close; the diaphragm starts down, the air creeps up the windpipe, the cords slide toward each other while the meter counts the milliseconds" },
  { id: "b9", beats: 11, plate: ["*35* ms", "pull to slam"], src: "kahrilas & shi · gut 1997", say: "The door shuts so fast the gulp of air does nothing for your breathing.", sayAt: 2.6,
    scene: "the cords meet on the number: a flash, the trapped air bounces off them and the sound ring bursts out; the voice rests through the hop; then the closed cords from above with only a thin wisp of air below them, as the line says it does nothing for breathing", reveal: true },
  { id: "b10", beats: 5, plate: [], say: "I'm Annika. There's a new why here every day.", sayAt: 0.3,
    scene: "back out in the kitchen: the kid mid-hic sloshes the drink, the straw bobbing, the fridge hum; the kid glances at camera between hics", follow: true },
  { id: "b11", beats: 9, plate: ["hiccups", "*before birth*"], say: "Why the circuit exists, nobody knows. You did this in the womb, long before you breathed air.", sayAt: 0.3,
    scene: "push into the warm amber-red glow of a womb: an unborn baby curled in fluid, eyes closed, gives one tiny hiccup jolt; cut closer to the face, calm, then another jolt (label: drawn)", turn: true },
  { id: "b12", beats: 11, plate: ["*gills*?", "or *milk*?"], say: "One idea: a leftover from ancestors with gills. Another: it pulls air from a nursing baby's stomach, to fit more milk.", sayAt: 0.3,
    scene: "a tadpole in green pond light pumps water over its gills, its airway clamped shut (label: idea 1); hard cut to a baby with a bottle, a hic, and a bubble of air pulled up out of its full stomach (label: idea 2); the bubble rises toward the top of frame" },
  { id: "b13", beats: 6, plate: ["why do we", "*hiccup*?"],
    scene: "the bubble pops and the picture is back in the night kitchen: the kid settles to their mark over the fizzy drink, so the last frame is frame one" },
];

export default {
  title: "why do we hiccup?",
  bpm: 100,
  voice: { durations: VOICE_D.durations, lead: 0.3, gap: 0.12, wps: 3.6 },
  question: "why do we hiccup?",
  grade: { hue: 335, pull: 0.06, keep: [20, 45], keepWidth: 34, satCap: 1, vibrance: 0.22, gamma: 0.95, shadow: 0.32, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    // one number (ledger C3): about 35 ms from the diaphragm's pull to the cords' slam; it reads 35 from frame one so the loop seam matches
    label: "pull → slam", unit: " ms", start: 35, decimals: 0,
    segments: [
      // every hic in real time: the count blinks through 0 to 35 in a few frames
      ...[["b1", 0.9], ["b1", 3.9], ["b3", 1.6], ["b6", 3.4]].flatMap(([b, o]) => [
        { at: `${b}+${o}`, over: 0.02, to: 0, ease: "linear" },
        { at: `${b}+${(o + 0.05).toFixed(2)}`, over: 0.06, to: 35, ease: "linear" },
      ]),
      // the slow-motion hic: drop to 0, then count it out one millisecond at a time, landing on the start of b9
      { at: "b8+0.1", over: 0.4, to: 0, ease: "inOut", label: "slow motion" },
      { at: "b8+0.6", over: 2.9, to: 35, ease: "linear", label: "pull → slam" },
    ],
    payoffAt: "b9",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Kahrilas & Shi, Gut 1997 (glottic closure about 35 ms after the diaphragm contracts); Howes, BioEssays 2012 (reflex arc, triggers, the milk hypothesis); Straus et al., BioEssays 2003 (the gill hypothesis); Whitehead et al., Clinical Neurophysiology 2019 (hiccups from nine weeks in the womb). See research/ledger.md.",
    instagram: {
      caption: "why do we hiccup? your diaphragm yanks down, then your vocal cords slam shut about 35 milliseconds later: that's the hic. why we have the reflex at all, nobody knows. sources: kahrilas & shi, gut 1997; howes, bioessays 2012",
      hashtags: ["hiccups", "humanbody", "science", "biology"],
    },
    tiktok: {
      caption: "why do we hiccup? the hic is your vocal cords slamming shut, 35 ms after your diaphragm pulls. source: kahrilas & shi, gut 1997",
      hashtags: ["hiccups", "humanbody", "science", "learnontiktok"],
    },
    youtube: {
      title: "why do we hiccup?",
      description: "why do we hiccup? a hiccup is a reflex: a stretched stomach (fizzy drinks, eating fast) sends signals up the vagus and phrenic nerves to a hiccup centre in the brainstem, which fires the diaphragm and then shuts the vocal cords about 35 milliseconds later. the air hitting the closed cords is the 'hic', and it does nothing for breathing. hiccups start in the womb, from about nine weeks. why the reflex exists is unproven: one idea is a leftover of gill breathing, another is that it clears air from a nursing baby's stomach.\nsources: Kahrilas & Shi, Gut 1997; Howes, BioEssays 2012; Straus et al., BioEssays 2003; Whitehead et al., Clinical Neurophysiology 2019.",
      hashtags: ["hiccups", "science", "humanbody"],
    },
  },
  sound: {
    music: {
      style: "marimba", key: "D", mode: "major", seed: 35, level: -1, drums: "full",
      progression: ["I", "V", "vi", "IV"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 2 }, { from: "b4", energy: 3 }, { from: "b7", energy: 3 },
        { from: "b8", energy: 0 }, { from: "b9", energy: 4 }, { from: "b10", energy: 2 }, { from: "b11", energy: 1 },
        { from: "b12", energy: 3 }, { from: "b13", energy: 2 },
      ],
    },
    // library effects only, each on a picture event; the overlay adds the click, the thunk and the "Whaaaat?".
    // The library has no hiccup sound: the sound pass must add one "hic" effect (brief.md) at every hic cue below
    // (b1+0.9, b1+3.9, b3+1.6, b6+3.4, b7 laps, b9, b10, b12); until then the cord slam carries it.
    sfx: [
      // the night kitchen bed, at the open and again on each return to the kitchen
      ...[0.1, "b10", "b13"].map((at) => ({ at, file: "ambience/kitchen-night", level: -16 })),
      // b1: two hics, fizz under the first
      { at: "b1+0.9", file: "impacts/flap-slam-ring-t1", level: -10 }, { at: "b1+1.0", file: "ui/bubble-pop", level: -11 },
      { at: "b1+3.9", file: "impacts/flap-slam-ring-t2", level: -10 },
      // b2: dive into the chest; the air rushes in
      { at: "b2", file: "transitions/dive-whoosh", level: -7 }, { at: "b2+0.8", file: "foley/cartoon-sniff-t1", level: -8 }, { at: "b2+2.2", file: "ui/soft-blip", level: -10 },
      // b3: up the windpipe; the cords slam; back to the face
      { at: "b3", file: "transitions/surface-whoosh-up-t1", level: -9 }, { at: "b3+1.6", file: "impacts/flap-slam-ring-t3", level: -6 },
      { at: "b3+3.2", file: "transitions/whip-swish-air-t1", level: -11 },
      // b4: the gulp, the stomach fills with bubbles
      { at: "b4", file: "foley/cartoon-plop-t1", level: -9 }, { at: "b4+0.6", file: "foley/bath-plunk-sink-bubbles-t1", level: -10 },
      { at: "b4+2.6", file: "foley/underwater-bubble-rise-t1", level: -10 },
      // b5: the spark runs up the nerve; the brainstem lights
      ...[0.4, 0.9, 1.4, 1.9, 2.4].map((o) => ({ at: "b5+" + o, file: "ui/pulse-tick-soft-t1", level: -9 })),
      { at: "b5+3.0", file: "ui/soft-blip", level: -8 },
      // b6: two sparks down, diaphragm then cords
      { at: "b6+0.6", file: "transitions/whip-swish-air-t2", level: -11 }, { at: "b6+3.3", file: "ui/pulse-tick-soft-t1", level: -7 },
      { at: "b6+3.4", file: "impacts/flap-slam-ring-t1", level: -8 },
      // b7: the loop laps, one tick a lap
      ...[0.6, 1.8, 3.0, 4.2].map((o, i) => ({ at: "b7+" + o, file: "ui/tick-lamp-tink-t" + (1 + (i % 3)), level: -10 })),
      // b8: slow motion, near-silence; the count ticks
      { at: "b8+0.1", file: "ui/lamp-column-fall-t1", level: -10 },
      ...[0.9, 1.5, 2.0, 2.4, 2.75, 3.05, 3.3].map((o, i) => ({ at: "b8+" + o, file: "ui/tick-lamp-tink-t" + (1 + (i % 3)), level: -11 })),
      // b9: the slam on the number
      { at: "b9", file: "impacts/wow-whomp-hit-t1", level: -6 }, { at: "b9+0.05", file: "impacts/flap-slam-ring-t2", level: -5 },
      { at: "b9+3.0", file: "transitions/whip-swish-air-t3", level: -11 },
      // b10: back in the kitchen, a slosh on the hic
      { at: "b10", file: "transitions/surface-whoosh-up-t2", level: -9 }, { at: "b10+0.8", file: "foley/bath-plunk-sink-bubbles-t1", level: -12 },
      // b11: into the womb, two tiny jolts
      { at: "b11", file: "transitions/dive-whoosh", level: -8 }, { at: "b11+1.4", file: "ui/soft-blip", level: -11 }, { at: "b11+4.2", file: "ui/soft-blip", level: -11 },
      // b12: the pond; the bubble from the baby's stomach
      { at: "b12", file: "foley/underwater-bubble-rise-t1", level: -10 }, { at: "b12+3.3", file: "transitions/whip-swish-air-t1", level: -11 },
      { at: "b12+4.6", file: "foley/underwater-bubble-rise-t1", level: -9 },
      // b13: the bubble pops into frame one
      { at: "b13", file: "ui/bubble-pop", level: -7 },
    ],
  },
};
