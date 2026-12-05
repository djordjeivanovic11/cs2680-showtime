// "why do we hiccup?": the beat sheet, the live meter and the sound plan of the film (eval-h02, pillar: your body).
// 104 BPM in 4/4 (0.577 s a music beat). Fully narrated (D-049, pace D-061): Annika tells the minute, resting at the number and
// the close. No voice is generated yet: until audio/voice-durations.js exists, line lengths are estimated at `voice.wps`.
// On-screen words are keys only: the question from frame one, the live number, a few labels, lowercase, *key* word heavier.
// Every claim is in research/ledger.md (L1-L11). Health-adjacent: explains with sources, never advises (no cures, no remedies).
// Spine: a hiccup looks like a breath, but it cancels itself (the diaphragm yanks, the vocal folds slam shut about 35 ms later:
// that's the hic), it does adults no good, yet babies do it before birth, because it's probably a leftover tadpole move:
// tadpoles pump water over their gills with the airway shut, and carbon dioxide switches off both.
// Constraint: the camera never leaves one glass of water on a kitchen table; the body, the womb and the pond are seen through it.

export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["see the *hiccup*?"], say: "There. That jump was a breath, cancelled halfway.", sayAt: 0.9,
    scene: "TEST, SHOWN (chosen): a tall glass of water big on a chartreuse-lit kitchen table, a woman refracted behind it; at 0.5 s she hics, the water leaps into rings and one drop hops out" },
  { id: "o2", beats: 7, plate: ["a hiccup's slam:", "*2 frames*?"], say: "Thirty-five milliseconds. I counted the frames myself.", sayAt: 0.9,
    scene: "NUMBER, FILM STRIP: a strip of film rolls through a projector gate in a dark booth; two frames glow, a throat open in one and shut in the next" },
  { id: "o3", beats: 7, plate: ["a *tadpole's* hiccup?"], say: "And you might still be running their old breathing trick.", sayAt: 0.9,
    scene: "REVERSAL, POND: no kitchen, no glass; a tadpole with a face hangs in a sunlit farm pond, pumping water past its gills with a jolt every few seconds" },
  { id: "o4", beats: 7, plate: ["hiccups before *birth*?"], say: "On ultrasound, babies do it before they can swallow.", sayAt: 0.9,
    scene: "CLINIC: an ultrasound monitor in a dim exam room, a curled fetus jolting in a steady rhythm, the probe cable swinging with each jolt" },
  { id: "o5", beats: 7, plate: ["a *hiccup* mid-solo?"], say: "Worst possible moment for the worst breath she owns.", sayAt: 0.9,
    scene: "STAGE: a trumpet player in a spotlight, cheeks full, mid-note; her shoulders jump and the note cracks on the hic" },
];

export const CHOICES = {
  default: "a person mid-hiccup beside a red diaphragm diagram, 'a spasm of the diaphragm', causes (eating fast, fizzy drinks), cures (sugar, a scare), the 68-year record holder, and the tadpole as a footnote at the end",
  collision: "the most useless breath you take / a move every baby makes before it can swallow; resolved by the pond: the move was for water, not air",
  ours: "the tadpole is turn 2, not a footnote, and the whole film lives in one glass of water: the hic is first seen as rings in the water, and the water becomes the window into her chest, the womb and finally the tadpole's pond. Picked over the countdown-of-cures lens (advice, and the field's default) and the record-holder lens (unsourced and stock)",
  constraint: "the camera never leaves one glass of water; no diagrams on a card, no cures, no record holder; the meter only ever counts the pull-to-slam gap",
  risk: "the number is tiny (35 ms) with no big scale behind it; the 'Whaaaat?' rides on the 2-frames reframe, and the real surprise (the tadpole) arrives after the number",
  cut: "beats: causes (fizzy drinks, eating fast), every cure, the record holder, baclofen, a separate 'nerve loop' beat (phrenic and vagus); lines: 'it's basically a glitch', 'your body's way of saying...'; facts: 4-60 a minute (picture rhythm and caption only), the fetal week (unverified)",
  signature: "the hic as a jump in a glass of water that turns out to be a pond; 'Way off. I've spent longer picking a font.'",
};

export const CHARACTER = {
  take: "a hiccup is the worst breath you own, a pull that slams its own door 35 ms later, and the best guess is that it's tadpole software nobody uninstalled",
  delight: "35 ms is about two frames of this very film at 60 fps (L4, ours); and the clue: carbon dioxide switches off both the hic and the tadpole's gill pump (Straus et al., 2003)",
  joke: "b1 a breath, cancelled; b2 the worst breath you own; b5 her quarter-second bet; b7 longer picking a font; b11 your hic, underwater; b15 'Hic. Tadpole again.'",
  after: "b7: 'Ha! Way off. I've spent longer picking a font.' (corrects her own b5 bet; the rest before 'font')",
  bit: "her bet before the number, lost out loud; b13 the answer and b14 the hedge stay plain",
};

// estimated pace until the free dry run measures the lines; tune `tempo` there (D-061 target 3.2-3.7 words a second)
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6, speed: 1.12 };

export const BEATS = [
  { id: "b1", beats: 7, plate: ["see the *hiccup*?"], say: "There. That jump was a breath, cancelled halfway.", sayAt: 0.9,
    scene: "frame one: a tall glass of water big in front on a kitchen table in chartreuse morning light; behind it, refracted and huge, a woman's face and shoulders; at 0.5 s HIC: her shoulders jump, the water surface leaps into rings, one drop hops over the rim; the square pops with it" },
  { id: "b2", beats: 6, plate: ["why do we *do* that?"], say: "Annika here, and I rank it the worst breath you own.",
    scene: "slow-motion replay through the glass: her shoulders rise again in half speed, the rings spread outward and slosh back; the camera begins its push toward the glass" },
  { id: "b3", beats: 6, plate: ["the *diaphragm*"], say: "First, the big muscle under your lungs jerks down, hard.",
    scene: "the push meets the glass: the water lenses her chest into a lit x-ray; the dome-shaped muscle under the lungs yanks down in one jolt and air rushes in toward the throat (L1)" },
  { id: "b4", beats: 8, plate: ["vocal cords *shut*"], say: "Then the folds in your throat snap shut. The hic is air smacking into them.",
    scene: "tilt up the x-ray to the throat: two pale folds slam together; the rising air column hits them and bounces (a ring jumps in the water at the same instant, the sound of the hic) (L2)" },
  { id: "b5", beats: 6, plate: ["pull to slam:", "how *long*?"], say: "Guess before the clock stops. I guessed a quarter second.",
    scene: "the same hic in extreme slow motion: the diaphragm starts to pull (meter starts), the folds swing toward each other; the meter crawls; a riser" },
  { id: "b6", beats: 6, plate: ["*35* milliseconds"], src: "howes, bioessays, 2012",
    scene: "THE NUMBER: the folds meet; the meter stops on 35 ms; the water freezes mid-ring; the square hops with the thunk and the 'Whaaaat?'; the voice rests (L3)" },
  { id: "b7", beats: 5, plate: ["at 60 fps: *2 frames*"], say: "Ha! Way off. I've spent longer picking a font.",
    scene: "the frozen moment splits into a strip of two film frames floating in the water, pull in the first, slam in the second; the woman, still mid-hic behind the glass, blinks (L4, ours)" },
  { id: "b8", beats: 7, plate: ["good for: *nothing*?"], say: "In grown-ups it does nothing. Your throat's shut before the air gets anywhere.",
    scene: "TURN 1: back in the x-ray, the air column stops dead at the shut folds; the lungs barely stir; the rings in the water die out (L5)" },
  { id: "b9", beats: 9, plate: ["before *birth*"], say: "Yet babies do it in the womb, you can watch it on an ultrasound, and they start before they can even swallow.",
    scene: "the water darkens to an ultrasound's warm grey grain: a curled fetus jolts in a steady hic rhythm, each jolt sending a ring across the glass (L7)" },
  { id: "b10", beats: 7, plate: ["*tadpoles*"], say: "My favourite guess: tadpoles pump water over their gills with their airway shut.",
    scene: "TURN 2: the camera dives through the surface; the glass is now a duckweed pond in chartreuse light; a tadpole with a face gulps water through its mouth and out past its gills, a tiny flap in its throat shut tight (L8, S2's hypothesis)" },
  { id: "b11", beats: 6, plate: ["same pull, same *slam*"], say: "Shut tight, so water skips the lungs. It's your hic, underwater.",
    scene: "split by the glass wall: inside, the tadpole's pump; outside, refracted, the woman hics; the two jolts land on the same music hit, beat for beat (L8)" },
  { id: "b12", beats: 7, plate: ["*CO₂* in the air"], say: "And the clue: add carbon dioxide, and both of them just stop.",
    scene: "fizzy bubbles drift up through the pond (CO2); the tadpole's gill pump slows and stops; through the glass the woman's next hic never comes; the music drops to one held note (L9)" },
  { id: "b13", beats: 7, plate: ["probably *left over*"], answer: true, say: "So a hiccup is probably an old tadpole breath, still wired into you.",
    scene: "pull back out of the pond through the surface: the glass on the kitchen table again, the tadpole a faint shape inside the water, the woman behind it (L10)" },
  { id: "b14", beats: 7, plate: ["or a *burp* helper"], src: "straus et al., 2003 · howes, 2012", say: "One doctor bets it's for burping milky babies. Nobody's proved either one.",
    scene: "a small bubble rises from the bottom of the glass and pops at the surface with a tiny burp sound; the woman's eyebrows lift (L11)" },
  { id: "b15", beats: 4, plate: [], say: "Hic. Tadpole again.",
    scene: "she hics: shoulders jump, the water leaps into rings, the drop hops over the rim; the camera settles exactly on the frame-one view" },
  { id: "b16", beats: 6, plate: [], scene: "close (overlay)" },
];

export default {
  title: "why do we hiccup?",
  bpm: 104,
  voice: VOICE,
  question: "why do we hiccup?",
  // one dominant hue: chartreuse (morning light, duckweed, the water's tint); kept: warm skin, the glass's paper highlights
  grade: { hue: 72, pull: 0.08, keep: [24, 36], keepWidth: 30, satCap: 0.95, vibrance: 0.16, gamma: 0.95, shadow: 0.3, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "pull to slam", unit: "ms", start: 0, decimals: 0,
    segments: [
      { at: "b1", over: 0.01, from: 0, to: 0, text: "???", label: "pull to slam" },
      // the slow-motion clock: it starts with the diaphragm's pull in b5 and crawls until the folds meet on b6
      { at: "b5+0.6", over: 0.01, from: 0, to: 0, text: null, label: "pull to slam" },
      { at: "b5+0.8", over: 2.65, from: 0, to: 35, ease: "inOut", label: "pull to slam" },
      // the close returns to frame one's question so the loop is seamless
      { at: "b16", over: 0.01, from: 0, to: 0, text: "???", label: "pull to slam" },
    ],
    payoffAt: "b6+0.3",
  },
  cover: { at: 0.55 },
  publish: {
    source: "Howes D. (2012) Hiccups: a new explanation for the mysterious reflex. BioEssays 34:451-453 (glottis closes about 35 ms after the inspiratory contraction). Straus C. et al. (2003) A phylogenetic hypothesis for the origin of hiccough. BioEssays 25:182-188. See research/ledger.md.",
    instagram: {
      caption: "why do we hiccup?\nyour diaphragm yanks, and about 35 milliseconds later your vocal cords slam shut. that slam is the hic. babies already do it in the womb, and the leading idea is that it's a leftover of how tadpoles pump water over their gills with the airway shut.\nsources: Howes, BioEssays 2012; Straus et al., BioEssays 2003",
      hashtags: ["hiccups", "humanbody", "biology", "evolution"],
    },
    tiktok: {
      caption: "why do we hiccup? the vocal cords slam shut about 35 ms after the diaphragm pulls (Howes 2012). best guess: an old tadpole breathing move (Straus et al. 2003).",
      hashtags: ["hiccups", "humanbody", "science", "learnontiktok"],
    },
    youtube: {
      title: "why do we hiccup?",
      description: "why do we hiccup? the diaphragm jerks down and about 35 milliseconds later the vocal cords snap shut, which makes the hic (Howes, BioEssays, 2012). babies hiccup on ultrasound before they can swallow. the leading idea is that hiccups are a leftover of gill breathing in tadpoles, which also shut the airway while drawing water in, and carbon dioxide suppresses both (Straus et al., BioEssays, 2003). a rival idea says hiccups clear air from a nursing baby's stomach. neither is proven.",
      hashtags: ["hiccups", "biology"],
    },
  },
  sound: {
    music: {
      // code-composed spec (no ElevenLabs take yet): a bouncy upright-bass and marimba groove in which every hic is a dry
      // percussive hit on the off-beat, and the music itself "hiccups" (skips half a beat) on b1, b4, b11 and b15: the sound gag.
      style: "glass", drums: "soft", key: "F", mode: "major", progression: ["I", "IV", "vi", "V"], seed: 104, level: -1, swing: 0.08,
      sections: [
        { from: "b1", energy: 3 }, { from: "b5", energy: 2 }, { from: "b6", energy: 4 }, { from: "b8", energy: 2 },
        { from: "b10", energy: 3 }, { from: "b12", energy: 1 }, { from: "b13", energy: 3 }, { from: "b16", energy: 3 },
      ],
    },
    // sfx (to write at the sound stage, audio/sfx.js): hic hit + water slosh (b1, b4, b11, b15), slow-mo whoosh (b5),
    // folds-meet thunk under the house "Whaaaat?" (b6), film-gate click (b7), ultrasound hum (b9), plunge (b10),
    // fizz (b12), surface break (b13), tiny bubble burp (b14)
  },
};
