// "why do fingers wrinkle in water?": the beat sheet of the film (eval-h01). 100 BPM (0.6 s a music beat). Fully narrated
// (D-049): Annika tells the whole minute, about 155 words, resting at the number and the close; `*word*` marks the word the
// music hits (plates: the heavier weight). On-screen words are keys only: the question, the live number, a few labels.
// Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our wording on a source.
// Constraint (brief): one hand, one bath; the camera lives on the waterline (lamp and air above, fingertips below) from first
// frame to last; the x-ray, the surgeon's bowl and the marble test all happen in or on that same water. One hand only, fingertips
// in SDF close-up, no grasping except one marble pinch (hands are the house's weak spot: world-builder anatomy-and-motion rules).
// Route: frame one, four pruned fingertips and one smooth one under bathwater (the anomaly shown); the common answer (soaking);
// turn 1, the smooth finger's nerve is cut, so the nerves make the wrinkles by squeezing blood vessels; the pad shrinks and the
// skin folds; the surgeon's 1973 test; her bet (grip); the marble test; the number, 12% faster (the square hops); "called it" and
// the tread idea, literal first; turn 2, the Berlin replication, no difference (the meter turns to "same"); the answer (how settled,
// why open); her follow line; the loop back to frame one, fingertips smooth again, ready to prune.
// No voice files yet: line lengths are estimated at VOICE.wps until the voiceover step writes audio/voice-durations.js.

export const BEATS = [
  { id: "b1", beats: 7, plate: ["fingers *wrinkle* in water.", "why not this one?"], say: "Four fingertips pruned. The smooth one is the *clue*.", sayAt: 0.6, reveal: true,
    scene: "frame one (L6): locked on the waterline of a warm bath, the surface cutting the frame at 40% height; above, a brass lamp's warm glow and steam; below, in clear aqua water, one hand palm-up resting on the tub floor, the five fingertips big in the lower half, lit from above through the ripples (caustics drifting on the skin). Four fingertips are already deeply ridged (lit ridges, ink furrows); the index finger is smooth and glossy, catching a single specular. From 0.5 s the ripples' caustics sweep across all five: the four ridged pads deepen one more step, the index stays smooth (the change that makes the eye land on it). The HUD '???' beside the square. No wound, no blood (the cut nerve is shown only in b3's x-ray)" },
  { id: "b2", beats: 7, plate: [], say: "Everyone says skin soaks up water. I bought that for *years*.", sayAt: 0.1,
    scene: "the common answer, drawn as the thing she believed (L9): a slow push in on one ridged fingertip; tiny water droplets drift toward the skin and soak in as little dots of light, the pad swelling like a sponge; then the push reaches the smooth index finger beside it, bathed in the same drifting dots, and it does not change at all" },
  { id: "b3", beats: 7, plate: ["nerve *cut*"], say: "That finger has a cut nerve. Same water, same skin, no *wrinkles*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L6): the camera dips just under the waterline and the hand turns to a dithered x-ray: thin glowing nerve lines run up each finger to the palm; on the index, one line has a small clean gap (a pencil-thin cut mark, no injury shown); the four connected fingers' nerves pulse warm; the index's line goes dark past the gap. Hit on 'wrinkles' as the four pads ripple once more and the index stays still" },
  { id: "b4", beats: 9, plate: ["*blood vessels*", "squeezed"], say: "So your nerves do it: in warm water, they *squeeze* your fingertips' blood vessels.", sayAt: 0.1, reveal: true,
    scene: "the mechanism, shown (L7): punch in to one connected fingertip in x-ray; a nerve pulse travels down the line and reaches a branching tree of small red blood vessels in the pad; on 'squeeze' the vessels narrow (their glow thins from fat red ropes to threads) and the red light in the pad dims toward the skin's warm beige. The index fingertip at the frame edge keeps its fat red vessels" },
  { id: "b5", beats: 6, plate: [], say: "The pad shrinks, and the skin on top *folds* to fit.", sayAt: 0.1,
    scene: "the because, literal (L8): side cutaway of the same fingertip, half x-ray, half skin: the soft pad beneath sinks a little as the vessels stay thin; the skin over it, too big now, buckles into ridges in a steady wave from tip to joint (SDF surface, raking lamp light from above the water); a ruler-thin line marks the pad's old outline so the shrink reads" },
  { id: "b6", beats: 10, plate: ["the wrinkle *test*", "1973"], src: "o'riain, bmj, 1973", say: "In 1973 a surgeon, Seamus O'Riain, made it a nerve test, and all it needed was a *bowl* of warm water.", sayAt: 0.1, reveal: true,
    scene: "the real specific (L11, L12): the bath water becomes, by a Bayer dither on the same waterline, a white enamel hospital bowl seen from the side at the same height; the same hand rests in it; a paper clinic card floats on the surface, '1973' and a pencil sketch of a hand with four fingers ticked and the index circled; a wall clock above the waterline ticks forward a little. No faces, no second hand (the surgeon is never shown, only his bowl and card)" },
  { id: "b7", beats: 6, plate: ["but *what* for?"], say: "A body doing this on purpose wants something. My bet? *Grip*.", sayAt: 0.1,
    scene: "back in the bath by dither; the pruned fingertips rise slowly toward the camera; on 'grip' the four ridged pads press together against the thumb under water with a small squeak sound (no full grasp animation: the pads meet, ridges catch the light); the open question plate sits above the waterline" },
  { id: "b8", beats: 8, plate: ["wet marbles"], say: "A Newcastle team soaked hands thirty minutes, then timed people moving wet *marbles*.", sayAt: 0.1, reveal: true,
    scene: "the test (L1, L2, L3): along the waterline two small trays appear, one under water full of glass marbles in three sizes, one dry on the tub's edge; the pruned fingertips pinch one marble and lift it through the surface (the only grasp in the film, one finger-and-thumb pinch, built to the anatomy rules); a lap counter ticks; a smooth ghost hand (dithered outline, same pose) runs the same task one step behind; the meter label 'faster with wrinkles' appears at '???'" },
  { id: "b9", beats: 3, plate: [],
    scene: "the held look: no voice, the music drops to a held note; the two hands, wrinkled and ghost, each reach the last marble at once; a slow push in on the two marbles about to drop into the dry tray" },
  { id: "b10", beats: 5, plate: ["*12%* faster"], src: "kareklas et al., biology letters, 2013",
    scene: "THE NUMBER (L1): the wrinkled hand's marble drops first with a clean glass click; the ghost hand's lands a beat later; the meter rolls 0 to 12%; the square hops with the 'Whaaaat?'; the voice rests. Under the tray, small type: 'wet marbles only. dry: no difference.'" },
  { id: "b11", beats: 3, plate: [], say: "Ha! Called *it*.", sayAt: 0.1,
    scene: "her reaction straight after the hop (L14, opinion): the wrinkled hand gives one small, smug wiggle of the fingertips under the water, a little burst of bubbles rising to the surface; the ghost hand fades" },
  { id: "b12", beats: 7, plate: [], say: "The grooves may drain water from under the pad, like tyre *treads*.", sayAt: 0.1,
    scene: "the idea, literal first (L13, a hypothesis: 'may'): extreme close-up from under the water of a ridged fingertip pressing on a marble; the water between them runs out along the furrows as little bright channels; only then, for 0.6 s, a pencil tyre-tread outline traces the same ridges over the skin and fades" },
  { id: "b13", beats: 7, plate: ["*no* difference"], src: "haseleu et al., plos one, 2014", say: "Then a Berlin lab tried it with forty people and found no *difference*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L4): the marble test runs again on the same tub edge, now forty tiny marble trays in a neat grid along the waterline (one per person, no people shown); wrinkled and smooth marbles drop in pairs at the same moment, click-click together; on 'difference' the meter's 12% unrolls and reads 'same' with the label 'berlin lab, 40 people'" },
  { id: "b14", beats: 6, plate: ["your *nerves* do it"], say: "The how is settled: nerves, not just soaking. The why is still a *fight*.", sayAt: 0.1, answer: true,
    scene: "the answer (L6, L7, L10, L5): the x-ray of the hand returns for one beat: the four connected nerves glow, their vessels thin (settled); then the marbles roll back and forth along the tub edge between the 12% tray and the 'same' tray and do not settle (open)" },
  { id: "b15", beats: 7, plate: [], say: "I'm keeping my bet on grip. But I always read the second *study*.", sayAt: 0.1, follow: true,
    scene: "the follow line (L14, L15): the hand sinks back to rest on the tub floor; the marbles settle in the water around it; the camera eases back to frame one's height on the waterline; the four pads slowly relax smooth as the lamp warms (the loop is set up: frame one prunes them again)" },
  { id: "b16", beats: 3, plate: [], scene: "close (overlay): frame one exactly (the waterline, the hand palm-up, four pads ridged, the index smooth, caustics phase-matched), collapsed into the square inside the loop seam" },
];

// Ten alternative first beats (hook_check.py), each from a different angle; BEATS[0] is the chosen one (o1, the anomaly shown).
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["fingers *wrinkle* in water.", "why not this one?"], say: "Four fingertips pruned. The smooth one is the *clue*.", sayAt: 0.6,
    scene: "ANOMALY SHOWN (chosen): the waterline, one hand under bathwater, four pads ridged, the index smooth and glossy" },
  { id: "o2", beats: 7, plate: ["*same* water.", "why only four?"], say: "One finger in this bath refuses to prune, and it's not being *stubborn*.", sayAt: 0.6,
    scene: "the same hand from straight above through the water surface, the smooth index centred" },
  { id: "o3", beats: 7, plate: ["a nerve test", "in a *bowl*?"], say: "Surgeons once checked your nerves with warm water and a *clock*.", sayAt: 0.6,
    scene: "the 1973 enamel bowl on the waterline, a clinic card floating, a wall clock above" },
  { id: "o4", beats: 7, plate: ["wrinkled or *smooth*:", "who wins?"], say: "Two hands, a tray of wet marbles, and one of them has had a *bath*.", sayAt: 0.6,
    scene: "PARTICIPATION: the marble race, wrinkled hand against the ghost hand, start line" },
  { id: "o5", beats: 7, plate: ["your skin *isn't*", "soaking this up"], say: "That wrinkle isn't water getting in. It's your *body* doing it.", sayAt: 0.6,
    scene: "one ridged fingertip filling the frame under water, ripples sweeping it" },
  { id: "o6", beats: 7, plate: ["*treads*", "on your fingers?"], say: "Under water, your fingertips grow grooves. Possibly on *purpose*.", sayAt: 0.6,
    scene: "from below the water, a fingertip pressed on glass, water running out along the furrows" },
  { id: "o7", beats: 7, plate: ["*12%*", "faster. at what?"], say: "Thirty minutes in a bath made these hands faster at one weird *job*.", sayAt: 0.6,
    scene: "NUMBER FIRST: the meter at 12% over a tray of wet marbles" },
  { id: "o8", beats: 7, plate: ["the *x-ray*", "of a pruney finger"], say: "Look what's actually going on inside a wrinkled *fingertip*.", sayAt: 0.6,
    scene: "x-ray of the hand under water, vessels thinning in the pads" },
  { id: "o9", beats: 7, plate: ["5 minutes in.", "*watch*."], say: "Keep your eye on the fingertips. They're about to change *shape*.", sayAt: 0.6,
    scene: "TIMELAPSE: the four pads ridging live (no onset time claimed; label cut if unsourced)" },
  { id: "o10", beats: 7, plate: ["two labs.", "*opposite* answers."], say: "One lab says wrinkles help you grip. The other says *nope*.", sayAt: 0.6,
    scene: "CONFLICT: two marble trays on the tub edge, 12% and 'same' tags swinging" },
];

export const CHOICES = {
  default: "pruney fingers in a bath, a zoom into skin cells swelling with water, 'actually it's your nerves', 'evolution gave you rain treads', a monkey in the rain, 'isn't the body amazing'",
  collision: "a bath that should wrinkle every finger / one finger it can't touch (same water, same skin); and 12% faster / no difference at all",
  ours: "the one smooth finger in frame one as the whole argument (the cut nerve), told on a camera that never leaves the waterline; the number that the film itself undoes two beats later, with the meter turning from 12% to 'same'. Picked over the surgeon's-bowl opening (strong specific, but a hospital first frame is cold) and the marble race opening (participation, but it starts with the answer's test, not the question)",
  constraint: "one hand, one bath, the camera on the waterline from first frame to last; the surgeon is only ever his bowl and card; no faces, one grasp only",
  risk: "the payoff number is overturned two beats after it lands, and Annika's bet survives on stubbornness; plus a hand on screen the whole minute, the house's weak spot",
  cut: "beats: the skin-cell osmosis zoom, the primate in the rain, toes, fresh vs salt water, a separate 'how long does it take' beat; figures: the 5-minute onset (unsourced), Haseleu's 40-subject touch-acuity results, the 2020 grip-force preprint; lines: 'evolution is amazing', 'your body is smarter than you', 'next bath, time yourself' (a homework ask), 'nature's tyre treads' as a claim; facts: Lewis and Pickering 1936 (to the caption), the BMJ letter disputing O'Riain's priority (to the ledger)",
  signature: "the one smooth finger in a row of pruned ones; the meter that reads 12% and then 'same'; 'But I always read the second study.'",
};

export const CHARACTER = {
  take: "the boring 'skin soaks up water' answer is wrong in the best way: it's a nerve reflex good enough to be a hospital test, and what it's for is still a fair fight",
  delight: "a 1973 nerve test that needed no needles, just a bowl of warm water, and a study measured in wet marbles",
  joke: "b2 she bought the soaking story for years (sides with the viewer); b7 'My bet? Grip.'; b11 'Ha! Called it.' with the hand's smug wiggle, landing just before the replication undoes it; b15 keeping the bet anyway",
  after: "b11: 'Ha! Called it.' straight after the hop, which turn 2 (b13) then punctures; b15 she keeps the bet, but reads the second study",
  bit: "her bet, made (b7), won (b11), lost (b13) and kept (b15); the follow line 'I always read the second study' is fresh, never a stock follow ask",
};

// No measured lines yet: beatsheet.mjs estimates each line at wps until the voiceover step writes audio/voice-durations.js
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.0 };

export default {
  title: "why do your fingers wrinkle in water?",
  bpm: 100,
  voice: VOICE,
  question: "why do fingers wrinkle in water?",
  // the follow test (D-062): one true reason to follow on b15, right after the answer
  follow: { arm: "line", line: "But I always read the second study." },
  // the close squeezed to about 1 s, then frame one
  close: { closeDur: 1.2, scale: 0.36 },
  // one dominant hue: bath aqua (the water, the tub, the x-ray glow); warm umber ink shadows; kept: the lamp's warm white,
  // skin beige and the blood vessels' red
  grade: { hue: 182, pull: 0.08, keep: [24, 355], keepWidth: 30, satCap: 0.95, vibrance: 0.28, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // one meter: how much faster wrinkled fingers moved wet marbles. '???' on frame one (a question, not 0%), the number at b10,
    // the Berlin result as the word 'same' at b13 (not a measured 0%: ledger, reconstructions), '???' again for the loop
    label: "faster with wrinkles", unit: "%", start: 0, decimals: 0,
    segments: [
      { at: "b1", over: 0.01, from: 0, to: 0, text: "???", label: "faster with wrinkles" },
      { at: "b10+0.2", over: 1.2, from: 0, to: 12, ease: "out", text: null, label: "wet marbles, newcastle, 2013" },
      { at: "b13+2.6", over: 0.01, from: 12, to: 12, text: "same", label: "berlin lab, 40 people" },
      { at: "b16", over: 0.01, from: 0, to: 0, text: "???", label: "faster with wrinkles" },
    ],
    payoffAt: "b10+1.4",
  },
  cover: { at: 0.4 },
  publish: {
    source: "Kareklas, Nettle & Smulders, Biology Letters 2013 (doi:10.1098/rsbl.2012.0999); Haseleu et al., PLoS ONE 2014 (doi:10.1371/journal.pone.0084949); O'Riain, BMJ 1973; Wilder-Smith & Chow, Microvascular Research 2003. See research/ledger.md.",
    instagram: {
      caption: "why do fingers wrinkle in water?\na finger with a cut nerve stays smooth in the same bath, so it isn't just soaking: your nerves narrow the blood vessels in your fingertips and the skin folds over the smaller pad. surgeons used it as a nerve test from 1973. what it's for is still argued: one study found wet marbles moved 12% faster with wrinkled fingers, a second found no difference.\nsources: Kareklas et al. 2013; Haseleu et al. 2014; O'Riain 1973",
      hashtags: ["science", "humanbody", "biology", "didyouknow"],
    },
    tiktok: {
      caption: "why do your fingers wrinkle in water? it's your nerves, not just soaking. a 2013 study: 12% faster with wet marbles. a 2014 study: no difference.",
      hashtags: ["science", "humanbody", "biology", "learnontiktok"],
    },
    youtube: {
      title: "why do your fingers wrinkle in water?",
      description: "why do your fingers wrinkle in water? a finger whose nerve is cut doesn't wrinkle, so it's not just water soaking in: your nerves narrow the blood vessels in your fingertips (Wilder-Smith & Chow, 2003) and the skin folds. Seamus O'Riain made it a nerve test in 1973 (BMJ). what it's for is still argued: wrinkled fingers moved wet marbles 12% faster in one study (Kareklas, Nettle & Smulders, Biology Letters, 2013); a 40-person study in Berlin found no difference (Haseleu et al., PLoS ONE, 2014).",
      hashtags: ["science", "humanbody"],
    },
  },
  sound: {
    // Sound plan (sketch; nothing generated). Music code-composed (0 credits) unless the owner approves a take: a warm, bubbly
    // bath-time groove (plucked bass, marimba, soft brushes, a glass-harmonica pad), light under the hook, curious through the
    // x-ray (b3-b5), a little stately for 1973 (b6), a race feel for the marbles (b8), a hard drop for the held look (b9) so the
    // number lands on the glass click and the 'Whaaaat?', back up for 'called it', a deflating trombone-like slide on turn 2's
    // 'difference' (b13), the opening groove again for b15-b16 so the loop closes on the same bar. Hits on Annika's stressed words.
    music: {
      style: "glass", key: "F", mode: "major", progression: ["I", "vi", "IV", "V"], seed: 1973, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 2 }, { from: "b6", energy: 1 }, { from: "b8", energy: 3 }, { from: "b9", energy: 0 },
        { from: "b10", energy: 1 }, { from: "b11", energy: 3 }, { from: "b13", energy: 1 }, { from: "b14", energy: 2 }, { from: "b15", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "clue", kind: "stab", level: -4 },
        { at: "b3", word: "wrinkles", kind: "bass" },        // turn 1
        { at: "b4", word: "squeeze", kind: "stab" },
        { at: "b7", word: "Grip", kind: "stab" },
        { at: "b8", word: "marbles", kind: "bass" },
        { at: "b11", word: "it", kind: "stab", level: -3 },  // her reaction, light
        { at: "b12", word: "treads", kind: "stab" },
        { at: "b13", word: "difference", kind: "impact" },   // turn 2
        { at: "b14", word: "fight", kind: "bass" },
      ],
    },
    // effects to place at the sound stage: water lap and drip under b1, nerve pulse blips (b3-b4), a soft skin-crinkle (b5),
    // the clock tick (b6), a wet squeak (b7), glass marble clicks (b8, b10, b13), bubbles (b11), the brand thunk and 'Whaaaat?' (b10)
  },
};
