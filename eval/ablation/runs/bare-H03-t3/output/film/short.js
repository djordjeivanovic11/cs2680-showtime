// why does a boomerang come back?  (Why Arcade short, about 59 s). Beats on a 100 BPM grid (one beat = 0.6 s).
// Beat sheet only: no voice has been generated, so line lengths are estimated at `voice.wps`. After voicing, the
// voiceover stage writes ./audio/voice-durations.js; import it here and pass its `durations` instead of the empty map.
// Every claim is in research/ledger.md (row IDs L1-L12 in the comments below).

export const BEATS = [
  // 0.0-4.8: frame one is the promise: the throw, the loop already drawn. Question plate on screen from frame 1. (L1, L2)
  { id: "b1", beats: 8, plate: ["why does a", "*boomerang*", "come back?"],
    say: "Throw it almost upright with a hard spin, and it loops back to your hand.", sayAt: 0.35,
    scene: "frame one: golden-hour red-dirt clearing, low camera; a kid in a cap (right-handed, alert face) at the end of the release, the boomerang just leaving her hand almost upright, tilted a little off vertical, already a spin blur; a faint dotted loop runs ahead of it, curving left and back to her; dust lit in the low sun; a galah on a ghost-gum branch watches. At 0.5 s the boomerang leaves frame and the clock starts; cut to it from behind, climbing away into the amber sky" },

  // 4.8-8.4: first twist by 5 s. (L2)
  { id: "b2", beats: 6, plate: [], turn: true,
    say: "This one turns left the entire flight. Not once straight.", sayAt: 0.3,
    scene: "straight overhead, high: the boomerang's trail in the dust-gold air is one unbroken left-hand curve, no straight stretch anywhere (label: always turning left); the galah's head follows it round" },

  // 8.4-12.6: what it is made of. (L3)
  { id: "b3", beats: 7, plate: [], reveal: true,
    say: "Each arm is a little wing, curved on top, flat underneath.", sayAt: 0.35,
    scene: "the boomerang freezes mid-air (label: slow motion on the clock); the camera glides along one arm and slices it: the cross-section is an airfoil, rounded on top, flat below (label: wing); a small airliner wing slides in beside it for a beat, same shape, then out" },

  // 12.6-16.8: the speed difference. (L4)
  { id: "b4", beats: 7, plate: [], reveal: true,
    say: "The top arm swings forward with the throw while the bottom swings back.", sayAt: 0.35,
    scene: "side view at the boomerang's height, it spinning slowly upright as it flies right to left: the top arm sweeps forward in the same direction as the flight, the bottom arm sweeps backward; two speed bars grow from the tips, the top one long (label: throw + spin), the bottom one short (label: throw − spin); streaks of air rush past the top arm, barely move past the bottom" },

  // 16.8-21.0: more lift on top. (L5)
  { id: "b5", beats: 7, plate: [], reveal: true,
    say: "So the top meets faster air, gets more lift, and pushes harder.", sayAt: 0.35,
    scene: "same side view, closer: lift arrows bloom off the arms, a fat glowing one on the top arm, a thin one on the bottom (label: more lift); the boomerang strains as if it wants to lean over" },

  // 21.0-25.2: the turn: the obvious guess is wrong. (L6)
  { id: "b6", beats: 7, plate: ["so why doesn't", "it *tip over*?"], turn: true,
    say: "That should tip it over. It doesn't. Spinning things are stubborn.", sayAt: 0.6,
    scene: "a ghost image of the boomerang topples sideways and falls, the way a still one would (label: not spinning); the real one keeps spinning and refuses; cut to the kid's face, one eyebrow up; the galah tilts its head" },

  // 25.2-30.6: the mechanism, made concrete with a wheel first, then named. (L6)
  { id: "b7", beats: 9, plate: [], reveal: true,
    say: "Push a spinning wheel and the push lands a quarter turn later. That's gyroscopic precession.", sayAt: 0.35,
    scene: "the picture before the word: a bicycle wheel, spinning fast, hangs from a rope by one end of its axle; gravity pulls the free end down (label: push) but the wheel does not fall, it swings round sideways in a slow circle (label: moves 90° on); cut back to the boomerang, the same arrows: the extra lift on top becomes a sideways swing of its nose to the left (label: tip → turn)" },

  // 30.6-36.0: the answer in one sentence, said and carried on screen. (L2, L7, L8, L10)
  { id: "b8", beats: 9, plate: ["uneven lift", "+ spin = *circle*"], answer: true,
    say: "So every spin steers it a little further left, all the way round, and home.", sayAt: 0.35,
    scene: "pull up to overhead: the trail closes into a full circle round the clearing, the top of the loop high over the ghost gums; as it comes round, the spin plane lies down from upright to nearly flat and it glides in toward the kid, who opens her hands" },

  // 36.0-42.0: the number lands at 61%; the clock freezes; the square hops with the "Whaaaat?"; the voice waits. (L9)
  { id: "b9", beats: 10, plate: ["*8* seconds", "in the air"], src: "australian museum · typical flight", reveal: true,
    say: "That's a typical flight. Long enough to wonder whether to duck.", sayAt: 2.6,
    scene: "clap catch at chest height, both palms flat (the sandwich catch), a puff of dust; the clock lands on 8.0 and freezes; the galah ducks flat on its branch as the boomerang passes, then peeks up; the kid grins at camera" },

  // 42.0-45.0: one true reason to follow, right after the payoff.
  { id: "b10", beats: 5, plate: [], follow: true,
    say: "I'm Annika. One stubborn why, every day.", sayAt: 0.3,
    scene: "the kid spins the boomerang on one finger like a trophy, low camera, sun flare behind her; the galah hops one step closer" },

  // 45.0-50.4: second twist: a harder throw, the same loop. (L11)
  { id: "b11", beats: 9, plate: ["*harder* throw", "same size"], turn: true,
    say: "Throw it with everything: the loop doesn't grow. Arms, weight and wings set its size.", sayAt: 0.35,
    scene: "the kid winds up and throws hard; overhead, the new trail draws over the first circle's ghost and lies on it, the same size (label: same size); a close on the boomerang with its arms, its weight and its wing section lighting up one after another" },

  // 50.4-55.2: the scale-up: not every boomerang is built to return. (L12)
  { id: "b12", beats: 8, plate: [], reveal: true,
    say: "Big hunting boomerangs were built to hit. The returners are small and light.", sayAt: 0.35,
    scene: "objects only, in warm museum light on red earth: a long, heavy, shallow-bent hunting boomerang drops and thuds flat into the dirt (label: hunting); beside it the small light returner lifts off and curves away (label: returning)" },

  // 55.2-58.8: the line flows into frame one ("...don't throw it flat." → "Throw it almost upright..."); the picture returns
  // to its first frame and the clock to 0.0 in the last half second.
  { id: "b13", beats: 6, plate: [],
    say: "So if you want yours back, don't throw it flat.", sayAt: 0.3,
    scene: "back in the clearing: the kid sets her grip, boomerang upright beside her ear, and starts the throw; the camera settles to the frame-one angle and the dotted loop fades in, so the last frame is frame one" },
];

export default {
  title: "why does a boomerang come back?",
  bpm: 100,
  // Annika narrates the whole film: 158 words at about 3.5 words a second. Durations are estimated until voicing.
  voice: { durations: {}, lead: 0.35, gap: 0.12, wps: 3.5 },
  question: "why does a boomerang come back?",
  // one deep red-earth amber, warm low sun; keep the galah's pink and grey and the sky's deep orange
  grade: { hue: 28, pull: 0.06, keep: [8, 28, 340], keepWidth: 30, satCap: 1, vibrance: 0.22, gamma: 0.95, shadow: 0.32, shadowEnd: 0.24, lift: 0.07 },
  beats: BEATS,
  meter: {
    // a flight clock: 0.0 at the release, slow motion while the mechanism is explained, 8.0 at the catch (ledger L9)
    label: "in the air", unit: " s", start: 0, decimals: 1,
    segments: [
      // real time for the throw and the climb
      { at: "b1+0.5", over: 4.0, from: 0, to: 1.0, ease: "linear", label: "IN THE AIR" },
      // slow motion from the first twist to the end of the answer: 6.4 s of flight over 30.6 s of film, so the
      // tenths change about every 0.5 s
      { at: "b2", over: 30.6, to: 7.4, ease: "linear", label: "slow motion" },
      // back to real speed for the glide in
      { at: "b8+4.8", over: 0.6, to: 8.0, ease: "out", label: "IN THE AIR" },
      // the catch: the number freezes on the payoff (about eight seconds, a typical flight)
      { at: "b9", over: 0.01, to: 8.0, label: "typical flight" },
      // the loop seam: back to frame one's 0.0
      { at: "b13+3.0", over: 0.5, to: 0, ease: "inOut", label: "IN THE AIR" },
    ],
    payoffAt: "b9",
  },
  cover: { at: 0.4 },
  publish: {
    source: "Australian Museum, \"The returning boomerang: how it flies\" (typical flight about eight seconds; upper arm faster); Penn State News 2008, Mark Maughmer (wing-shaped arms, uneven lift, gyroscopic precession); Hugh Hunt, Plus Magazine 1999 (loop size does not depend on throw speed). See research/ledger.md.",
    instagram: {
      caption: "why does a boomerang come back? each arm is a wing, the top one meets faster air and lifts harder, and the spin turns that push into a turn. a typical flight: about eight seconds. source: australian museum; penn state aerospace engineering",
      hashtags: ["boomerang", "physics", "science", "howitworks"],
    },
    tiktok: {
      caption: "why does a boomerang come back? two wings, uneven lift, and a spin that turns a tip into a turn. source: australian museum",
      hashtags: ["boomerang", "physics", "science", "learnontiktok"],
    },
    youtube: {
      title: "why does a boomerang come back?",
      description: "why does a boomerang come back? a returning boomerang is thrown almost upright with a hard spin. each arm is shaped like a wing; the top arm moves forward with the throw while the bottom arm moves back, so the top meets faster air and makes more lift. because the boomerang is spinning, that uneven push acts a quarter turn later (gyroscopic precession), so instead of tipping over it keeps turning, round a circle and back to the thrower. a typical flight lasts about eight seconds. throwing harder doesn't make the loop bigger: its size is set by the boomerang.\nsources: Australian Museum, \"The returning boomerang: how it flies\" and \"The search for the hunting boomerang\"; Mark Maughmer, Penn State News, 2008; Hugh Hunt, \"Bang up a boomerang!\", Plus Magazine, 1999.",
      hashtags: ["boomerang", "physics", "science"],
    },
  },
  sound: {
    // music direction only; effects are chosen at the sound stage, each on a picture event (the throw, the whoosh past
    // camera, the freeze, the wheel's hum, the clap catch, the galah's squawk, the hunting boomerang's thud)
    music: {
      style: "bright", key: "D", mode: "major", seed: 61, level: -1, drums: "full",
      progression: ["I", "V", "vi", "IV"],
      sections: [
        { from: "b1", energy: 3 }, { from: "b3", energy: 2 }, { from: "b6", energy: 1 }, { from: "b7", energy: 2 },
        { from: "b8", energy: 3 }, { from: "b9", energy: 4 }, { from: "b10", energy: 2 }, { from: "b11", energy: 3 },
        { from: "b12", energy: 2 }, { from: "b13", energy: 3 },
      ],
    },
    sfx: [],
  },
};
