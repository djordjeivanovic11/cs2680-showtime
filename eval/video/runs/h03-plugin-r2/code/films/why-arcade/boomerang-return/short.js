// "why does a boomerang come back?" (Why Arcade short, about 58 s, 120 BPM: one music beat = 0.5 s). Picture and words only:
// no narrator and no music (the owner's brief); code-made effects carry the sound. Every claim is in research/ledger.md.
// Spine: a boomerang looks like a thrown stick that should keep going, but it flies a circle back to your hand, because it is
// a pair of spinning wings thrown upright: the top arm meets faster air, gets more lift, and on a spinning thing that lopsided
// push turns it instead of tipping it, all the way round. The same wings carried one 427.2 m: the longest throw on record.
// Route: frame one is the payoff (it's coming back to the kid, the meter counting down); the stick gag (the wrong idea); the
// circle from above; turn 1 at ~16 s (thrown upright, each arm a wing); the because (faster top arm, more lift, it turns);
// the answer by ~37 s; turn 2 (Hunt: a harder throw flies the same circle); the number at ~42 s (427.2 m, the square hops),
// drawn as four soccer pitches; the share line, and the last throw flows into frame one.

export const CHOICES = {
  default: "a hand throws a boomerang on a white background, a narrator explains lift with a frisbee comparison and a gyroscope diagram, and closes on 'physics!'",
  collision: "the one thing famous for coming back holds the record for the longest throw of anything",
  ours: "a kid on a dry sports ground: a stick flies off and never comes back, the boomerang does; the why is drawn on the boomerang itself in 3D arrows; the number is the farthest throw ever, laid out as four soccer pitches",
  constraint: "no narrator, no music: the picture and six-word plates have to teach it alone",
  risk: "the number is not about coming back at all; it pays the 'wings' idea instead and trusts the collision",
  cut: "the gyroscope / bicycle-wheel analogy (a second object to learn), the Aboriginal history beat (deserves its own film, not a footnote), the frisbee comparison",
  signature: "the kid waiting, hands out, for a stick that never comes back",
};

// No narrator in this film (owner's brief): the character lives in the kid and the timing.
export const CHARACTER = {
  take: "a boomerang isn't a clever stick, it's a pair of wings that steer themselves, and the same wings hold the throwing record",
  delight: "Hugh Hunt's sum: throw it harder and the circle stays the same size",
  joke: "b2: the kid waits, hands out, for the stick to come back; it doesn't",
  after: "b11: the kid shades their eyes and looks for a boomerang 427 m away",
  bit: "none",
};

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why does a *boomerang*", "come back?"],
    scene: "frame one: golden-hour sports ground, ghost gums on the horizon; a teal boomerang whirls in on its curve towards the kid in a cream shirt, who gets ready and claps it; the meter 'metres away' counts down to 0" },
  { id: "b2", beats: 7, plate: ["a stick just keeps *going*"],
    scene: "same ground, side-on: the kid throws a plain stick; it tumbles away and lands; the meter climbs to 26 and stays; the kid waits, hands out, then droops" },
  { id: "b3", beats: 9, plate: ["this one flies a *circle*"],
    scene: "crane up to straight overhead: the kid throws the boomerang; it curves left round a circle, a chalk line drawing behind it on the grass, back to the kid's hands" },
  { id: "b4", beats: 8, plate: ["thrown nearly *upright*"], turn: true,
    scene: "close, side-on, slow motion: the release; the boomerang leaves the hand standing almost on edge, spinning like a wheel, not flat like a frisbee" },
  { id: "b5", beats: 8, plate: ["each arm is a *wing*"],
    scene: "macro: one arm sliced through shows its section, flat below and rounded above like a plane's wing; air streaks run past it" },
  { id: "b6", beats: 9, plate: ["the top arm meets", "*faster* air"],
    scene: "the boomerang frozen in the air, side-on, spinning slowly, air streaks rushing past; a speed arrow at the top grows long, the one at the bottom stays short" },
  { id: "b7", beats: 8, plate: ["faster air, more *lift*"],
    scene: "the camera swings round behind it: the disc edge-on; amber lift arrows push sideways, a big one at the top, a small one at the bottom" },
  { id: "b8", beats: 9, plate: ["should tip over.", "spinning, it *turns*."], turn: true,
    scene: "a grey ghost copy tips over flat (what you'd expect); the real boomerang instead swings its nose to the left as it flies on" },
  { id: "b9", beats: 9, plate: ["and it never stops *turning*"], answer: true,
    scene: "overhead again: the boomerang flies its circle with an amber arrow always pointing into the circle; the chalk line closes; the kid catches it" },
  { id: "b10", beats: 9, plate: ["harder throw, *same* circle"], src: "hugh hunt, cambridge · simple model",
    scene: "overhead: a gentle throw draws the circle; then a hard throw races round the very same chalk line" },
  { id: "b11", beats: 11, plate: ["longest throw ever:", "a *boomerang*"], src: "guinness · david schummy · 2005", reveal: true,
    scene: "the ground becomes four soccer pitches end to end; a hard throw from the near goal line, the camera rising after it as the meter counts to 427.2 m; the square hops; the kid shades their eyes" },
  { id: "b12", beats: 9, plate: ["about four soccer *pitches*"],
    scene: "straight overhead, high: the chalk line of the throw runs the length of four pitches end to end, just past the fourth goal line; the kid a dot at the near end" },
  { id: "b13", beats: 8, plate: ["faster top arm steers it *home*"],
    scene: "back on the golden ground at the frame-one camera: the kid throws again and the boomerang swings out round its circle and starts back in" },
  { id: "b14", beats: 4, plate: [], scene: "close (overlay): frame one again, collapsed into the square" },
];

export default {
  title: "why does a boomerang come back?",
  bpm: 120,
  question: "why does a boomerang come back?",
  close: { closeDur: 2.0, scale: 0.55 },
  // one dominant hue: ochre (dry grass at golden hour); kept: the boomerang's teal and the kid's cream
  grade: { hue: 36, pull: 0.12, keep: [182, 45], keepWidth: 30, satCap: 0.9, vibrance: 0.15, gamma: 1.0, shadow: 0.28, shadowEnd: 0.22, lift: 0.05 },
  beats: BEATS,
  meter: {
    label: "metres away", unit: " m", start: 12.6, decimals: 1,
    segments: [
      { at: 0, over: 3.4, from: 12.6, to: 0, ease: "linear" },              // b1: coming back to the hand
      { at: "b2+1.15", over: 1.4, from: 0, to: 26, ease: "out" },           // b2: the stick, gone
      { at: "b3", over: 0.01, from: 0, to: 0 },
      { at: "b3+0.9", over: 1.6, from: 0, to: 18, ease: "out" },            // b3: out round the circle...
      { at: "b3+2.5", over: 1.6, from: 18, to: 0, ease: "in" },             // ...and back
      { at: "b4+1.4", over: 2.6, from: 0, to: 2.0, ease: "out" },           // b4: slow-motion release
      { at: "b5", over: 16.5, from: 2.0, to: 6.0, ease: "linear" },          // b5-b8: frozen in the air, creeping on
      { at: "b9", over: 1.8, from: 6.0, to: 18, ease: "inOut" },            // b9: round the circle
      { at: "b9+1.8", over: 1.8, from: 18, to: 0, ease: "in" },
      { at: "b10+0.6", over: 0.9, from: 0, to: 18, ease: "out" },           // b10: gentle throw
      { at: "b10+1.5", over: 0.9, from: 18, to: 0, ease: "in" },
      { at: "b10+2.6", over: 0.55, from: 0, to: 18, ease: "out" },          // hard throw, same circle
      { at: "b10+3.15", over: 0.55, from: 18, to: 0, ease: "in" },
      { at: "b11", over: 0.01, from: 0, to: 0, label: "longest throw", decimals: 1 },
      { at: "b11+0.7", over: 2.6, from: 0, to: 427.2, ease: "out" },
      { at: "b13", over: 0.01, from: 0, to: 0, label: "metres away", decimals: 1 },
      { at: "b13+0.6", over: 1.5, from: 0, to: 18, ease: "out" },
      { at: "b13+2.1", over: 1.9, from: 18, to: 12.6, ease: "in" },
      { at: "b14", over: 0.01, from: 12.6, to: 12.6 },
    ],
    payoffAt: "b11+3.3",
  },
  cover: { at: 0.6 },
  publish: {
    source: "Guinness World Records, 'Longest throw of an object with no tail' (427.2 m, David Schummy, 2005); Hugh Hunt, 'Boomerang Theory', Cambridge University Engineering Department, 2001; R. Nave, HyperPhysics, 'Boomerang'; the ledger is in research/ledger.md.",
    instagram: {
      caption: "why does a boomerang come back?\nit's two spinning wings, thrown nearly upright. the top arm meets faster air than the bottom one, so it gets more lift, and because it's spinning that push turns it instead of tipping it over. it keeps turning all the way round.\nand the longest throw on record, 427.2 m, was a boomerang.\nsource: guinness world records; hugh hunt, cambridge",
      hashtags: ["boomerang", "physics", "science", "aerodynamics"],
    },
    tiktok: {
      caption: "why does a boomerang come back? the faster top arm gets more lift, and spin turns that push into a turn. the longest throw ever (427.2 m) was a boomerang. source: guinness world records; hugh hunt, cambridge",
      hashtags: ["boomerang", "physics", "learnontiktok", "science"],
    },
    youtube: {
      title: "why does a boomerang come back?",
      description: "a returning boomerang is a pair of wings thrown spinning and nearly upright. the top arm moves through the air faster than the bottom arm, so it makes more lift; on a spinning object that lopsided push makes it turn (precession) instead of tipping over, and it keeps turning round a circle back to the thrower. in hugh hunt's simple model the circle's size doesn't depend on how hard you throw. the longest throw of any object on record, 427.2 m by david schummy in 2005, was made with a boomerang.\nsources: guinness world records; hugh hunt, cambridge (2001); hyperphysics.",
      hashtags: ["boomerang", "physics"],
    },
  },
  sound: { note: "no music and no narrator (owner's brief): code-made effects only, built by audio/make-sfx.mjs into audio/mix.wav" },
};
