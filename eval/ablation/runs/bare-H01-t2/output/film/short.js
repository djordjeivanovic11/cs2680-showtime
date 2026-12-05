// why do your fingers wrinkle in water?  (Why Arcade short, about 64 s). Beats on a 100 BPM grid (0.6 s a beat).
// Every plate and line traces to research/ledger.md (L1-L11, cited per beat below).
// Voice is not generated yet: the voice step writes ./audio/voice-durations.js, and short.js then imports it
// (import VOICE_D from "./audio/voice-durations.js"; voice.durations = VOICE_D.durations). Until then each line is
// estimated at voice.wps, and the beat lengths below are set so no line overruns the next (planned by hand with
// runtime/beatsheet.js rules: 3.4 words/s + 0.15 s, 0.12 s gap). The sound plan (music, sfx) is the sound stage's job.
//
// Estimated clock: b1 0.0 · b2 6.0 · b3 10.8 · b4 16.8 · b5 22.2 · b6 25.8 · b7 30.0 (the number) · b8 37.2 (the answer)
// · b9 40.8 (follow) · b10 43.2 · b11 48.0 · b12 51.0 · b13 55.8 · b14 60.0 (loop close, 3.6 s) · end 63.6.

export const BEATS = [
  // L1: not soggy skin (the twist is said by 5 s)
  { id: "b1", beats: 10, plate: ["why do your", "fingers *wrinkle*", "in water?"],
    say: "A while in the bath and your fingertips go full raisin. I'm Annika, and no, that's not soggy skin.", sayAt: 0.3,
    scene: "frame one: deep-teal bathwater lit by a warm amber lamp; a girl's wrinkled fingertip rises out of the water into a macro that fills the frame, ridges catching the light, a drop sliding down a fold; cut to her face as she squints at it, unimpressed (meter BLOOD FLOW 100% already on)" },
  // L1: the cut-nerve finger stays smooth
  { id: "b2", beats: 8, plate: ["cut nerve:", "*no* wrinkles"], turn: true,
    say: "Soaking would wrinkle every finger. But one with a cut nerve stays smooth.", sayAt: 0.3,
    scene: "underwater, two hands side by side, palms up; the fingertips of the left hand fold into ridges one by one; on the right hand, one finger with a thin healed scar at its base stays perfectly smooth while its neighbours wrinkle; the girl above the surface leans in, eyebrows up (label: nerve cut)" },
  // L2: doctors use it as a test (a sign, not proof)
  { id: "b3", beats: 10, plate: ["a *nerve* test"], reveal: true,
    say: "Doctors use this as a test: a finger that won't wrinkle is a sign its nerve isn't working.", sayAt: 0.3,
    scene: "a clinic basin of warm water, the girl's hand resting in it beside a doctor's gloved hand pointing finger by finger; each fingertip ticks wrinkled as the glove passes; cut to her face, impressed despite herself" },
  // L3: the nerve signals the vessels (one continuous dive)
  { id: "b4", beats: 9, plate: ["*nerves*", "→ blood vessels"],
    say: "Here's how. In warm water, your nerves tell the tiny blood vessels in your fingertip to squeeze.", sayAt: 0.3,
    scene: "one continuous dive from the bath into the fingertip: through the skin into the red-lit pad, a glowing nerve fibre running alongside a fan of fine blood vessels; a pulse of light runs down the nerve and reaches the vessels (labels: nerve, blood vessels)" },
  // L3: vasoconstriction; the meter starts to fall
  { id: "b5", beats: 6, plate: ["vessels *squeeze*"], reveal: true,
    say: "They narrow, and less blood gets into the pad.", sayAt: 0.3,
    scene: "macro inside the pad: the vessels tighten like drawn threads, the red glow dims, blood cells slow to a trickle; the meter starts falling" },
  // L4: volume loss pulls the skin into folds
  { id: "b6", beats: 7, plate: ["pad *shrinks*"],
    say: "So the pad loses volume, and it pulls the skin down into folds.", sayAt: 0.3,
    scene: "cut-away of the whole fingertip from the side: the pad deflates a little and the skin on top buckles inward into ridges, valleys pulled down from beneath; pull back out through the skin to the wrinkled surface in the bath light; the meter keeps falling" },
  // L5 + L6: the one number (the voice rests 2.4 s for the square's hop and "Whaaaat?"), then the cut-nerve fingers did the opposite
  { id: "b7", beats: 12, plate: ["*28%* less", "blood flow"], src: "hsieh et al. 2006 · warm salt water", reveal: true,
    say: "Measured in warm salty water. And fingers with cut nerves? More blood, and still smooth.", sayAt: 2.4,
    scene: "the number lands and the voice rests: the girl's fingertip held up against the lamp, ridges sharp, the dimmed vessels faintly visible through the skin, meter frozen at 72%; the square hops; then the two hands again, side by side, the scarred finger flushed pink and smooth beside its wrinkled neighbours (label: cut nerve)" },
  // L7: the answer to the exact question, said and carried on screen
  { id: "b8", beats: 6, plate: ["your *nerves*", "make them"], answer: true,
    say: "So the wrinkles aren't water damage. Your nervous system makes them.", sayAt: 0.3,
    scene: "the girl in the bath turns both hands over, all ten fingertips wrinkled, a glow running down each finger along the nerves; she looks at the camera, smug" },
  // follow beat: one true reason, under 8 words, in Annika's voice (no stock line)
  { id: "b9", beats: 4, plate: [], follow: true,
    say: "I collect body mysteries. Stick around.", sayAt: 0.2,
    scene: "the girl flicks water at the camera; drops fly past the lens in slow motion, each catching the amber light" },
  // L8: one idea, the rain treads
  { id: "b10", beats: 8, plate: ["rain *treads*?"], turn: true,
    say: "Why bother, though? One idea: the folds drain water away, like treads on a tyre.", sayAt: 0.3,
    scene: "a wet fingertip presses on a glass tile seen from below: water runs out along the valleys between the ridges; match-cut to a tyre tread pushing water aside on a rainy road, then back to the finger" },
  // L9: 2013, wet marbles faster (no percentage: the 12% is unverified)
  { id: "b11", beats: 5, plate: ["wrinkled:", "*faster*"],
    say: "In 2013, wrinkled fingers moved wet marbles faster.", sayAt: 0.3,
    scene: "a tub of water full of glass marbles; the girl's wrinkled fingers pluck them out one after another into a dry bowl, quick and sure (label: wet marbles · 2013)" },
  // L10: 2014, forty people, no difference
  { id: "b12", beats: 8, plate: ["40 people:", "*no* difference"], turn: true,
    say: "Then a bigger test, with forty people, found no difference. Scientists are still arguing.", sayAt: 0.3,
    scene: "pull back: rows of forty basins and forty pairs of hands moving marbles at the same speed; the girl's marble stops mid-air, she shrugs at the camera" },
  // L11: the self-test and the send line
  { id: "b13", beats: 7, plate: ["next bath:", "*check*"],
    say: "Either way, next bath, check: wrinkly means your nerves are working.", sayAt: 0.2,
    scene: "back in the bath, the girl holds up both hands and wiggles her wrinkled fingers at the camera, the nerve glow fading out under the skin" },
  // the loop close: no voice over the close and its "Whaaaat?"; the last frame is frame one
  { id: "b14", beats: 6, plate: ["why do your", "fingers *wrinkle*", "in water?"],
    scene: "the opening shot again: she lowers her hand under the water and lifts one fingertip into the macro, so the last frame is frame one" },
];

export default {
  title: "why do your fingers wrinkle in water?",
  bpm: 100,
  voice: { durations: {}, lead: 0.3, gap: 0.12, wps: 3.4 },
  question: "why do your fingers wrinkle in water?",
  beats: BEATS,
  meter: {
    label: "BLOOD FLOW", unit: "%", start: 100, decimals: 0,
    segments: [
      // frame one to b5: the fingertip at its starting blood flow, 100%
      // b5-b6: the squeeze; it falls by 27.6% to 72.4, shown as 72 (ledger L5: Hsieh et al. 2006, 40 °C salt water,
      // the average of the healthy fingers). The two segments end before the next starts, so the number never jumps.
      { at: "b5+0.4", over: 3.2, from: 100, to: 86, ease: "in", label: "BLOOD FLOW" },
      { at: "b6+0.3", over: 3.4, to: 72.4, ease: "out", label: "BLOOD FLOW" },
      // b7: the payoff freezes on the number the plate carries
      { at: "b7", over: 0.01, to: 72.4, label: "28% less" },
      // b14: back to the opening value inside the close, so the last frame matches frame one
      { at: "b14+0.6", over: 1.8, to: 100, ease: "inOut", label: "BLOOD FLOW" },
    ],
    payoffAt: "b7",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Hsieh et al., Clinical Autonomic Research 2006 (27.6% drop in fingertip blood flow in 40 °C salt water; replanted fingers did not wrinkle); Wilder-Smith 2004; Haseleu et al., PLoS ONE 2014; Kareklas et al., Biology Letters 2013; Changizi et al. 2011; O'Riain, BMJ 1973. See research/ledger.md.",
    instagram: {
      caption: "why do your fingers wrinkle in water? it's not soggy skin. your nerves squeeze the blood vessels in your fingertips, the pads shrink and the skin folds. a finger with a cut nerve stays smooth. source: hsieh et al., clinical autonomic research, 2006",
      hashtags: ["humanbody", "science", "bodyfacts", "biology"],
    },
    tiktok: {
      caption: "why do your fingers wrinkle in water? your nerves do it, not the water. source: hsieh 2006, haseleu 2014",
      hashtags: ["humanbody", "science", "biology", "learnontiktok"],
    },
    youtube: {
      title: "why do your fingers wrinkle in water?",
      description: "why do your fingers wrinkle in water? not because skin soaks it up: fingers with a cut nerve stay smooth. in warm water the nerves narrow the fingertip's blood vessels; in one study blood flow in healthy fingers fell 27.6% in 40 °C salt water, the pad lost volume and the skin folded. whether the wrinkles help grip is still argued: a 2013 study found wrinkled fingers moved wet objects faster, a 2014 study of 40 people found no difference.\nsource: Hsieh et al., Clinical Autonomic Research 2006; Wilder-Smith, Clinical Autonomic Research 2004; Kareklas et al., Biology Letters 2013; Haseleu et al., PLoS ONE 2014.",
      hashtags: ["humanbody", "science", "biology"],
    },
  },
};
