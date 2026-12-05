// why do your fingers wrinkle in water?  (Why Arcade short, about 63 s). Beats on a 100 BPM grid (0.6 s a beat).
// Claims: research/ledger.md (C1-C12). One number: fingertip blood flow -27.6% (C9), plate -28%, meter 100 -> 72.
// No voice yet: line lengths are estimated at voice.wps until the voice stage writes audio/voice-durations.js
// (then import it here as VOICE_D and add `durations: VOICE_D.durations` to `voice`).
// The hand is always a real, soaked adult hand in close-up (real reference photos; no acting or bending fingers,
// five fingers, nails and creases where they belong); the face that reacts is the rubber duck on the bath rim.

export const BEATS = [
  { id: "b1", beats: 7, plate: ["why do your", "fingers *wrinkle*", "in water?"], say: "Stay in the bath long enough and your fingertips turn into raisins.", sayAt: 0.35,
    scene: "frame one: a low macro of a fingertip pad just under warm amber bath water, deep blue tile behind, bubbles drifting; in fast-forward the first folds rise across the pad; the rubber duck on the rim leans in, eyes widening (C1)" },
  { id: "b2", beats: 8, plate: ["it's your *nerves*"], say: "But soak a finger whose nerve has been cut, and it stays smooth.", sayAt: 0.3, turn: true,
    scene: "two fingertips side by side in the same water, each with its nerve drawn as a glowing line up the finger; one line is broken at the base. The intact finger folds; the broken-line finger stays glassy smooth; the duck looks from one to the other (C2)" },
  { id: "b3", beats: 7, plate: ["the *wrinkle* test"], say: "Doctors have used that as a nerve test since the nineteen-seventies.", sayAt: 0.35, turn: true,
    scene: "a clinic: a steel bowl of warm water under an exam lamp, a fingertip lifted out and turned in the light, folds checked; the duck perched on the bowl's edge (label: 1973) (C3)" },
  { id: "b4", beats: 9, plate: [], say: "After a while in water, your nerves tell the tiny vessels in your fingertip to squeeze.", sayAt: 0.35,
    scene: "one continuous dive through the skin into the pad: warm red-orange light; a nerve fibre lights from the base of the finger; along it, rings of vessel wall pull tight and the blood stream thins; the meter starts to fall (labels: nerve, blood vessel) (C4)" },
  { id: "b5", beats: 7, plate: [], say: "Less blood flows in, so the soft pad under your skin shrinks.", sayAt: 0.35,
    scene: "cut to a cross-section of the fingertip under the nail: the soft pad visibly loses volume as the flow thins, the meter falling with it (label: fingertip pad) (C5)" },
  { id: "b6", beats: 8, plate: [], say: "The skin on top doesn't shrink with it, so it buckles into folds.", sayAt: 0.35, reveal: true,
    scene: "same cross-section, camera rising to the surface: the skin layer, no longer filled out, rises into ridges and valleys over the shrunken pad; cut to the surface of the fingertip as the ridges finish (label: skin) (C6)" },
  { id: "b7", beats: 8, plate: ["pad *shrinks*", "skin *folds*"], say: "So the wrinkles are your fingertip shrinking from the inside, on your nerves' orders.", sayAt: 0.35, answer: true,
    scene: "the pull back out of the finger to the whole fingertip in the bath, fully wrinkled; the nerve line glows once along the finger as the line says 'orders'; the duck nods (C7)" },
  { id: "b8", beats: 11, plate: ["sewn back on", "*no* wrinkles"], say: "Fingers cut off and sewn back on? In a warm saltwater soak, their blood flow rose, and they stayed smooth.", sayAt: 0.35, turn: true,
    scene: "a hand resting in a clear bowl of warm salt water; one finger has a faint ring scar at its base (no wound, no blood). Inside that finger the vessels widen and glow brighter; its skin stays smooth beside a neighbour that folds; the duck's jaw drops (C8)" },
  { id: "b9", beats: 11, plate: ["*−28%*", "blood flow"], src: "hsieh et al. 2006 · warm salt water", say: "Normal fingers in the same soak? Blood flow fell by more than a quarter.", sayAt: 1.4, reveal: true,
    scene: "the number lands and the voice waits for the square's hop: the whole hand from above in the bowl, the normal fingers' vessels dimming as the meter freezes at 72; cut to one fingertip, folds deep (C9)" },
  { id: "b10", beats: 6, plate: [], say: "I'm Annika. Follow me for one weird why a day.", sayAt: 0.35, follow: true,
    scene: "back in the bath: the duck floats into frame beside the wrinkled fingertip and bobs; the square sits on the rim (C12)" },
  { id: "b11", beats: 10, plate: ["better *grip*?"], say: "Does it help? One study found wrinkled fingers faster with wet objects. A later one found no difference.", sayAt: 0.35, turn: true,
    scene: "a race: a smooth hand and a wrinkled hand moving wet marbles from bowl to bowl under water; the wrinkled hand pulls ahead (label: 2013); reset, race again, dead heat (label: 2014); the duck shrugs (C10)" },
  { id: "b12", beats: 10, plate: ["same *places*?"], say: "Next bath, check if yours come back in the same places. In one small lab test, they did.", sayAt: 0.35, turn: true,
    scene: "two photos of the same fingertip, a day apart, slide over each other and the folds line up loop for loop (label: 1 day later); the camera drops back under the bath water toward the opening fingertip (C11)" },
  { id: "b13", beats: 6, plate: ["why do your", "fingers *wrinkle*", "in water?"],
    scene: "the opening shot again: smooth fingertip under the amber water, the duck back on the rim, so the last frame is frame one" },
];

export default {
  title: "why do your fingers wrinkle in water?",
  bpm: 100,
  voice: { lead: 0.35, gap: 0.12, wps: 3.4 },
  question: "why do your fingers wrinkle in water?",
  // warm amber bath light against deep blue tile; keep the amber, the blood red and the duck's yellow
  grade: { hue: 214, pull: 0.05, keep: [32, 8, 50], keepWidth: 30, satCap: 1, vibrance: 0.24, gamma: 0.95, shadow: 0.32, shadowEnd: 0.22, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "blood flow", unit: "%", start: 100, decimals: 0,
    segments: [
      // the vessels squeeze (C4): the flow thins through the dive, the pad and the folds (illustrative steps on the way to the measured value)
      { at: "b4+1.2", over: 3.5, to: 90, ease: "inOut", label: "blood flow" },
      { at: "b5+0.4", over: 3.2, to: 82, ease: "inOut" },
      { at: "b6+0.4", over: 3.0, to: 78, ease: "inOut" },
      // the replanted finger (b8) is said, never metered: one number per film (ledger note)
      // the measured drop lands on the plate: 100 - 27.6 = 72.4 (C9, Hsieh et al. 2006, normal fingers)
      { at: "b9-0.6", over: 0.6, to: 72, ease: "out", label: "your fingertip" },
      // back to frame one's value for the loop seam
      { at: "b13", over: 0.6, to: 100, ease: "inOut", label: "blood flow" },
    ],
    payoffAt: "b9",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Hsieh et al., Clinical Autonomic Research 2006 (blood flow -27.6% in normal fingers, rise and no wrinkling in replanted fingers, 40 °C saline); Wilder-Smith & Chow, Microvascular Research 2003; O'Riain, BMJ 1973; Kareklas et al., Biology Letters 2013; Haseleu et al., PLoS ONE 2014; Laytin & German, J Mech Behav Biomed Mater 2025. See research/ledger.md.",
    instagram: {
      caption: "why do your fingers wrinkle in water? it isn't the water: a finger with a cut nerve stays smooth. your nerves squeeze the fingertip's blood vessels, the pad shrinks, the skin folds. source: hsieh et al., clinical autonomic research, 2006",
      hashtags: ["bodyfacts", "science", "humanbody", "didyouknow"],
    },
    tiktok: {
      caption: "why do your fingers wrinkle in water? it's your nerves, not the water. source: hsieh 2006",
      hashtags: ["bodyfacts", "science", "learnontiktok", "humanbody"],
    },
    youtube: {
      title: "why do your fingers wrinkle in water?",
      description: "why do your fingers wrinkle in water? after a while in water, sympathetic nerves make the small blood vessels of the fingertip constrict; the pad loses volume and the skin on top buckles. fingers whose nerves are cut, including replanted fingers, stay smooth, which is why doctors have used it as a nerve test since 1973. in one study, a 40 °C saltwater soak cut blood flow in normal fingers by 27.6%. whether wrinkles improve grip is still argued.\nsource: Hsieh et al., Clinical Autonomic Research 2006; Wilder-Smith & Chow, Microvascular Research 2003; O'Riain, BMJ 1973; Kareklas et al., Biology Letters 2013; Haseleu et al., PLoS ONE 2014; Laytin & German, J Mech Behav Biomed Mater 2025.",
      hashtags: ["science", "humanbody", "shorts"],
    },
  },
  sound: {
    music: {
      style: "bright", key: "D", mode: "major", seed: 61, level: -1, drums: "full",
      progression: ["I", "vi", "IV", "V"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 1 }, { from: "b4", energy: 2 }, { from: "b6", energy: 3 },
        { from: "b8", energy: 2 }, { from: "b9", energy: 4 }, { from: "b11", energy: 3 }, { from: "b13", energy: 2 },
      ],
    },
    // effects are placed at the sound stage, each on a picture event: the b2 drop to near-silence on the smooth finger,
    // the b8 sting on the scar reveal, and the b9 number (the overlay adds the click, the thunk and the "Whaaaat?")
    sfx: [],
  },
};
