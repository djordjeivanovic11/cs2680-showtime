// why do your fingers wrinkle in water?  (Why Arcade short, about 60 s). Beats on a 120 BPM grid.
// Voice lines are not measured yet: there is no audio/voice-durations.js, so the planner estimates each line at
// voice.wps words a second. When the voice step runs, import its durations here as eel-volts does.
// Hand-planned with beatsheet.js rules at 3.2 w/s: 15 beats, about 62 s, 158 spoken words, no beat lengthened;
// the answer (b8) at about 30 s (49 %), the number (b11) at 41 s (67 %), the follow line at 51 s.
// Every claim below is a row in research/ledger.md (L1-L12); the beat's comment names the row.

export const BEATS = [
  // L1 (study protocol: 30 min in 40 °C water). The hook: the wrinkling is already happening on frame one.
  { id: "b1", beats: 9, plate: ["why do your", "*fingers* wrinkle", "in water?"],
    say: "Half an hour in a warm bath, and your fingertips turn to raisins.", sayAt: 0.3,
    scene: "frame one: macro on a fingertip just under deep bath-teal water, warm amber lamp light from above, bubbles drifting; the smooth pad is already folding into ridges, live, as the meter runs; cut to the hero, a kid of about nine in the bath, holding the hand up to her face, eyebrows up (hand from reference photos: four fingers and a thumb, nails, the pad's fingerprint whorl)" },

  // L2 (a cut nerve: no wrinkles). The first twist, by 5 s.
  { id: "b2", beats: 10, plate: ["cut *nerve*"], turn: true,
    say: "Weird part: if the nerve to a finger is cut, that finger stays smooth.", sayAt: 0.3,
    scene: "the hand under water, seen with a glow through the skin: a bright nerve line runs up each finger; the index finger's line has a dark gap (label: cut nerve); the other fingers fold into wrinkles, the index stays smooth and shiny; the kid's face, puzzled, looks from one to the other" },

  // L3 (an active nerve process, not passive swelling).
  { id: "b3", beats: 7, plate: [],
    say: "So it's your nerves doing this, not just the water.", sayAt: 0.3,
    scene: "the camera rides a nerve signal from the wrist up into the fingertip, a spark running the glowing line; it ends inside the fingertip pad, which the next beats enter" },

  // L4 (water enters through sweat ducts and probably sets it off).
  { id: "b4", beats: 8, plate: ["sweat *pores*"],
    say: "Water likely seeps in through your sweat pores, and nerves notice.", sayAt: 0.3,
    scene: "dive into the skin at the fingerprint ridges: sweat pores as small wells along the ridge tops, threads of bath water winding down the ducts; at the bottom a fine nerve ending flickers on (label: sweat pore)" },

  // L5 (the nerves make the fingertip's blood vessels narrow: vasoconstriction).
  { id: "b5", beats: 8, plate: ["blood vessels", "*tighten*"],
    say: "They tell the tiny blood vessels in your fingertip to squeeze.", sayAt: 0.3,
    scene: "inside the fingertip pad: a lit web of red vessels; nerve fibres wrapped round them flash and the vessels narrow, the red flow inside slowing and thinning (label: blood vessel)" },

  // L6 (less volume, the pad's pressure falls, the skin is pulled into folds).
  { id: "b6", beats: 9, plate: ["skin *buckles*"],
    say: "The fingertip shrinks a little, and the skin on top buckles in.", sayAt: 0.3,
    scene: "a cut-through of the fingertip, side on: the pad under the skin shrinks down as the vessels empty; the skin above cannot shrink with it and is pulled down into valleys and ridges; cut to the surface, the wrinkles rising out of the smooth pad" },

  // L7 (EMLA cream: same wrinkling and same drop in blood flow, without water). The reveal.
  { id: "b7", beats: 9, plate: ["*no* water"], reveal: true,
    say: "A numbing cream that tightens those vessels wrinkles fingers without any soaking.", sayAt: 0.3,
    scene: "out of the bath: a dry fingertip on a towel under the amber lamp, a white dab of cream on it; the same red vessel web shows through and narrows, and the dry pad wrinkles like the wet one (label: dry finger); the kid leans in, mouth open" },

  // L5 + L2 (the answer to the exact question, said and on screen).
  { id: "b8", beats: 8, plate: ["nerves shrink", "the *fingertip*"], answer: true,
    say: "Wrinkles are your nerves squeezing your fingertips from the inside.", sayAt: 0.3,
    scene: "the whole chain in one move, pulling back: the glowing nerve, the narrowed vessels, the shrunken pad, the folded skin, out to the wrinkled fingertip held up in the lamp light" },

  // L8 (the wrinkles have the shape of drainage networks). The second question.
  { id: "b9", beats: 8, plate: ["but *why*?"], turn: true,
    say: "Why bother? The grooves look like channels that drain water away.", sayAt: 0.3,
    scene: "low macro across the wrinkled fingertip as it presses a wet tile: water runs out along the grooves like rivers seen from a plane, the pad gripping in between; the kid's face, thinking" },

  // L9 (the wet-object test: wrinkled fingers faster with submerged objects).
  { id: "b10", beats: 6, plate: [],
    say: "So a lab timed people moving wet marbles.", sayAt: 0.3,
    scene: "a bowl of water full of glass marbles beside an empty bowl, a stopwatch ticking; wrinkled fingers pinch a marble out of the water and drop it across, the next, the next" },

  // L9 (12% faster with wet marbles, no difference with dry ones). The number lands; the square hops with "Whaaaat?".
  { id: "b11", beats: 10, plate: ["*12%* faster", "wet marbles"], src: "kareklas et al. 2013",
    say: "Dry marbles? No difference.", sayAt: 2.6,
    scene: "the number lands and the voice rests: two hands race side by side, smooth fingers fumbling a slippery marble, wrinkled fingers clicking marbles across, the stopwatch freezing; then a pile of dry marbles where both hands move at the same speed (label: dry: same)" },

  // L10 (a larger repeat, 40 people: no gain).
  { id: "b12", beats: 10, plate: ["*no* speed-up"], src: "haseleu et al. 2014",
    say: "Then a lab in Berlin repeated it with forty people. Scientists are still arguing.", sayAt: 0.3,
    scene: "the marble table again, now a long row of forty pairs of bowls; the stopwatches all stop together on the same time; the kid shrugs at the camera" },

  // The follow line (no claim), right after the payoff.
  { id: "b13", beats: 5, plate: [], follow: true,
    say: "I'm Annika. A new why, every day.", sayAt: 0.3,
    scene: "back in the bath: the kid sinks to her nose, holds the wrinkled hand up beside the lamp, bubbles rise" },

  // L11 (the same wrinkle pattern after a repeat soak at least 24 h later, in a small study). The second twist.
  { id: "b14", beats: 10, plate: ["same *folds*"],
    say: "Soak again tomorrow: in a small study, the folds came back in the same places.", sayAt: 0.3,
    scene: "two macro photos of the same fingertip, labelled day 1 and day 2, slide together and overlap: every ridge lines up; the wrinkles glow where they match" },

  // L12 (probably because the vessels under them stay put; the authors' expectation, so hedged). Flows into frame one.
  { id: "b15", beats: 7, plate: ["why do your", "*fingers* wrinkle", "in water?"],
    say: "Probably because the vessels underneath stay put.", sayAt: 0.3,
    scene: "the camera sinks back under the wrinkles to the red vessel web, still and in its place, then rises out to the fingertip under the bath-teal water, the ridges smoothing back so the last frame is frame one" },
];

export default {
  title: "why do your fingers wrinkle in water?",
  bpm: 120,
  // estimated voice (no measured durations yet): Annika at about 3.2 words a second
  voice: { durations: {}, lead: 0.3, gap: 0.12, wps: 3.2 },
  question: "why do your fingers wrinkle in water?",
  // one rich hue: deep bath teal, with warm amber lamp light and the red of the vessels kept
  grade: { hue: 186, pull: 0.06, keep: [6, 28, 42], keepWidth: 30, satCap: 1, vibrance: 0.22, gamma: 0.95, shadow: 0.32, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "minutes soaking", unit: " min", start: 0, decimals: 0,
    segments: [
      // the soak the studies used: 30 minutes in warm water (ledger L1); the wrinkles drawn growing with it are illustrative
      { at: 0, over: 4.2, from: 0, to: 30, ease: "linear", label: "MINUTES SOAKING" },
      // the marble test: the meter becomes the speed-up and lands on the one number (ledger L9)
      { at: "b10+0.3", over: 0.4, to: 0, unit: "%", label: "WET MARBLES" },
      { at: "b11", over: 0.9, to: 12, unit: "% faster", ease: "out", label: "WET MARBLES" },
      // the Berlin repeat: no speed-up (ledger L10)
      { at: "b12+0.6", over: 0.8, to: 0, unit: "% faster", ease: "inOut", label: "40 PEOPLE" },
      // back to the soak for the loop
      { at: "b15", over: 0.6, to: 0, unit: " min", label: "MINUTES SOAKING" },
    ],
    payoffAt: "b11",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Changizi et al., Brain Behav Evol 2011 (no wrinkling when a finger's nerve is cut; drainage-network shape); Wilder-Smith & Chow, Muscle Nerve 2003 and Microvasc Res 2003 (vasoconstriction; EMLA cream); Wilder-Smith, Clin Auton Res 2004 (water via sweat ducts); Kareklas, Nettle & Smulders, Biol Lett 2013 and Newcastle University 2013 (wet objects, 12% faster); Haseleu et al., PLoS ONE 2014 (40 people, no gain); Laytin & German, J Mech Behav Biomed Mater 2025 (same pattern on repeat). See research/ledger.md.",
    instagram: {
      caption: "why do your fingers wrinkle in water? it's your nerves, not the water soaking in: a finger with a cut nerve stays smooth. one lab found wrinkled fingers move wet marbles 12% faster, another found no gain. sources: changizi 2011, wilder-smith 2003, kareklas 2013, haseleu 2014",
      hashtags: ["science", "humanbody", "fingers", "biology"],
    },
    tiktok: {
      caption: "why do your fingers wrinkle in water? your nerves squeeze the blood vessels in your fingertips. sources: wilder-smith 2003, kareklas 2013",
      hashtags: ["science", "humanbody", "learnontiktok"],
    },
    youtube: {
      title: "why do your fingers wrinkle in water?",
      description: "why do your fingers wrinkle in water? water wrinkling is driven by the nervous system: a finger whose nerve is cut does not wrinkle (Changizi et al. 2011), and the wrinkles follow a narrowing of the fingertip's blood vessels (Wilder-Smith & Chow 2003). in one test, wrinkled fingers moved wet objects faster and made no difference with dry ones (Kareklas, Nettle & Smulders 2013; 12% faster with wet marbles per Newcastle University); a larger test with 40 people found no speed-up (Haseleu et al. 2014).\nsources: Changizi et al., Brain Behav Evol 2011; Wilder-Smith & Chow, Muscle Nerve 2003; Wilder-Smith & Chow, Microvasc Res 2003; Kareklas et al., Biol Lett 2013; Haseleu et al., PLoS ONE 2014; Laytin & German, J Mech Behav Biomed Mater 2025.",
      hashtags: ["science", "humanbody"],
    },
  },
  sound: {
    music: {
      style: "warm", key: "D", mode: "major", seed: 11, level: -1, drums: "full",
      progression: ["I", "vi", "IV", "V"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 1 }, { from: "b4", energy: 2 }, { from: "b7", energy: 3 },
        { from: "b9", energy: 2 }, { from: "b11", energy: 4 }, { from: "b12", energy: 1 }, { from: "b14", energy: 3 }, { from: "b15", energy: 2 },
      ],
    },
    // the effects pass comes after the scenes; library names here are placeholders from the house set
    sfx: [
      { at: 0.1, file: "foley/underwater-bubble-rise-t1", level: -9 },
      { at: "b2+0.4", file: "ui/soft-blip", level: -9 },
      { at: "b4", file: "transitions/dive-whoosh", level: -7 },
      { at: "b11", file: "impacts/wow-whomp-hit-t1", level: -6 },
      { at: "b14+0.8", file: "ui/heavy-toggle-click-lock-t1", level: -8 },
      { at: "b15", file: "transitions/dive-whoosh", level: -8 },
    ],
  },
};
