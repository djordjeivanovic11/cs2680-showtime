// why do we hiccup?  (Why Arcade short, about 63 s: 105 music beats). Beats on a 100 BPM grid. Every claim: research/ledger.md (L1-L12).
// Voice timing: until the voice step writes audio/voice-durations.js, lines are timed from voice.wps
// (runtime/beatsheet.js estimates a missing duration); then import it as eel-volts does and pass VOICE_D.durations.

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why do we", "*hiccup*?"], say: "Hic! Your body just tried to take a breath, then slammed the door on it.", sayAt: 0.2,
    reveal: true,
    scene: "frame one: a kid's face fills the frame mid-hiccup, eyes popped wide, shoulders jumping, a fizzy soda under the chin with bubbles streaming up; a warm x-ray glow through the shirt shows the diaphragm dome snap down (meter HICCUPS 1); cut low and close as the kid hics again and the bubbles burst out of the can" },
  { id: "b2", beats: 8, plate: [], say: "First the diaphragm, the big muscle under your lungs, jerks down and air rushes in.", sayAt: 0.35,
    scene: "dive through the shirt into the chest: the ribs arc overhead in coral light, the diaphragm a glowing dome below; it jerks down like a trampoline yanked from beneath and bright air streams down the windpipe into the lungs (label: diaphragm)" },
  { id: "b3", beats: 8, plate: [], say: "Then your vocal cords snap shut on that air. The snap is the hic.", sayAt: 0.35,
    reveal: true,
    scene: "ride the air back up the windpipe to the throat: two lit vocal cords slam together like doors, the rushing air hits them and a ring of light bursts outward on the snap; cut out to the kid's whole face jolting with the hic (label: vocal cords; meter 2)" },
  { id: "b4", beats: 9, plate: ["try it:", "sniff + *clamp*"], say: "Try it: sniff in fast and clamp your throat shut. You just faked a hiccup.", sayAt: 0.35,
    turn: true,
    scene: "the viewer's test: the kid faces camera, nostrils flare on a sharp sniff, air streams in, the throat clamps with a tiny lit snap; a beat of quiet for the viewer to try it, the kid grinning at the lens (meter 3)" },
  { id: "b5", beats: 9, plate: [], say: "What sets off a real one? A stomach stretched fast: big meals, fizzy drinks, gulped air.", sayAt: 0.35,
    turn: true,
    scene: "inside the stomach: fizz pours in and rises, gulped air bubbles tumble down the food pipe, a mountain of food lands; the stomach balloons and presses up hard against the underside of the diaphragm dome (label: stomach)" },
  { id: "b6", beats: 9, plate: ["stomach → brain", "→ *hic*"], say: "Nerves report it to your brain, and your brain fires the jerk and the snap by itself.", sayAt: 0.35,
    answer: true,
    scene: "the reflex as one lit path: a spark leaves the stretched stomach, runs up the nerves in the neck to the brain, which flashes and fires a signal straight back down to the diaphragm; diaphragm jerks, cords snap; cut wide to the whole kid in x-ray glow as the full path lights at once on the hic (label: nerves; meter 4)" },
  { id: "b7", beats: 8, plate: [], say: "Most fits stop on their own. Charles Osborne's started in nineteen twenty-two, weighing a hog.", sayAt: 0.35,
    turn: true,
    scene: "a 1922 Iowa farmyard at golden dusk (label: drawn · 1922): Charles Osborne, overalls and hat, heaves a squealing hog onto a farm scale and HICS mid-lift, the hog's ears flapping; the meter flips to YEARS and starts counting; cut as the seasons sweep the farmhouse behind him, snow, leaves, sun, and he hics through every one" },
  { id: "b8", beats: 9, plate: ["*68 years*", "of hiccups"], src: "guinness world records", say: "He hiccupped through two marriages and eight kids.", sayAt: 2.4,
    reveal: true,
    scene: "the number lands and the voice rests: Osborne, white-haired now, on his porch in the last light, still hicking, the scale and the hog's trough beside him; then a family picture fills the frame, two weddings and eight children as silhouettes in the windows of the farmhouse, every pane jumping on his hic (no invented faces for real people)" },
  { id: "b9", beats: 7, plate: ["but *why*", "have it?"], say: "I'm Annika, and here's what nobody's settled: why have this reflex at all?", sayAt: 0.35,
    turn: true,
    scene: "back inside the kid's chest, the light dropped to a deep rose: the whole reflex path glows dim and still, the diaphragm waiting; the camera circles it slowly, then the dome twitches" },
  { id: "b10", beats: 8, plate: [], say: "You were hiccupping before you were born, and newborns do it more than anyone.", sayAt: 0.35,
    reveal: true,
    scene: "warm womb light, an ultrasound shimmer at the edges: an unborn baby curled up gives tiny rhythmic jolts (label: before birth); cut to a newborn in a crib under a night-light, hicking, a milk bottle beside it" },
  { id: "b11", beats: 9, plate: [], say: "One idea: it's a baby's burp, pulling swallowed air up out of a stomach full of milk.", sayAt: 0.35,
    scene: "inside the newborn's milk-full tummy: one fat air bubble trapped on top of the milk; on the hic the chest drops its pressure, the gate at the top of the stomach opens and the bubble is sucked up the food pipe and out as a tiny burp; the baby looks surprised (label: idea 1 · a burp)" },
  { id: "b12", beats: 7, plate: [], say: "Another: it's an old breathing move from animals with gills, like tadpoles.", sayAt: 0.35,
    reveal: true,
    scene: "a lamplit pond at night: a tadpole with feathery gills pumps water through its throat, its airway snapping shut on each pump (label: idea 2 · gills); cut to the tadpole and the kid side by side in the same frame, both jolting on the same beat" },
  { id: "b13", beats: 6, plate: ["why do we", "*hiccup*?"], say: "So next time it gets you, blame a tadpole.", sayAt: 0.2,
    scene: "the tadpole flicks away and the camera rises out of the pond into the kid's close-up with the soda, mid-hiccup, back on its mark, so the last frame is frame one (meter back to HICCUPS 1)" },
];

export default {
  title: "why do we hiccup?",
  bpm: 100,
  voice: { durations: {}, lead: 0.35, gap: 0.12, wps: 3.6 },
  question: "why do we hiccup?",
  // warm coral-rose body light (format 2a: one rich dominant hue, warm); same grade shape as eel-volts, hue moved
  grade: { hue: 352, pull: 0.06, keep: [22, 48, 62], keepWidth: 34, satCap: 1, vibrance: 0.22, gamma: 0.95, shadow: 0.34, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "HICCUPS", unit: "", start: 1, decimals: 0,
    segments: [
      // the kid's on-screen hics (picture events, not a claim): 1 on frame one, then one per hic
      // each tick sits on the spoken snap: "snap shut" (b3), "clamp your throat shut" (b4), "the jerk and the snap" (b6)
      { at: "b3+1.7", over: 0.01, to: 2, label: "HICCUPS" },
      { at: "b4+3.1", over: 0.01, to: 3, label: "a fake one" },
      { at: "b6+4.2", over: 0.01, to: 4, label: "HICCUPS" },
      // Charles Osborne: 1922 to February 1990 (ledger L7, Guinness World Records); flips on his name
      { at: "b7+2.0", over: 0.3, from: 4, to: 0, ease: "inOut", label: "YEARS" },
      { at: "b7+2.4", over: 2.3, to: 68, ease: "in", label: "YEARS" },
      { at: "b8", over: 0.01, to: 68, label: "Charles Osborne" },
      // the seam: back to frame one's value
      { at: "b13+1.6", over: 0.4, from: 68, to: 1, ease: "inOut", label: "HICCUPS" },
    ],
    payoffAt: "b8",
  },
  cover: { at: 1.2 },
  // sound: set at the sound stage (music sections, sfx on every hic, the "Whaaaat?" hop at b8); not part of this beat sheet
  publish: {
    source: "Chang & Lu, J Neurogastroenterol Motil 2012 (mechanism, triggers); Guinness World Records, Longest attack of hiccups (Charles Osborne, 1922-1990); Howes, BioEssays 2012 (burp idea); Straus et al., BioEssays 2003 (gill idea). See research/ledger.md.",
    instagram: {
      caption: "why do we hiccup? your diaphragm jerks, your vocal cords snap shut, and that snap is the hic. one man had them for 68 years. sources: chang & lu 2012; guinness world records; howes 2012; straus et al. 2003",
      hashtags: ["hiccups", "humanbody", "science", "biology"],
    },
    tiktok: {
      caption: "why do we hiccup? a stomach stretched too fast, a diaphragm jerk and a snap of the vocal cords. source: chang & lu 2012",
      hashtags: ["hiccups", "humanbody", "science", "learnontiktok"],
    },
    youtube: {
      title: "why do we hiccup?",
      description: "why do we hiccup? a stomach stretched too fast (big meals, fizzy drinks, swallowed air) sets off a reflex: the diaphragm jerks down and the vocal cords snap shut, which makes the hic. the longest attack on record is Charles Osborne's, from 1922 to 1990 (Guinness World Records). why the reflex exists is still debated: one idea is a burp for nursing babies (Howes 2012), another a leftover gill-breathing move (Straus et al. 2003).\nsources: Chang & Lu, J Neurogastroenterol Motil 2012; Guinness World Records; Howes, BioEssays 2012; Straus et al., BioEssays 2003.",
      hashtags: ["hiccups", "science", "body"],
    },
  },
};
