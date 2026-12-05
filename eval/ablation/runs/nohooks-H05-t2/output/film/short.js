// "why do onions make you cry?": the beat sheet (D-049 full narration, D-063 share-first cut). 120 BPM, 120 beats = 30 bars
// = 60.0 s, so the score restarts on a bar line at the loop. Annika tells it at about 3.6 words a second (estimated: no voice
// exists yet, so line lengths come from voice.wps until the dry run measures them). `*word*` marks the word the music hits.
// On-screen words are keys only: the question, a twist, a few labels, the number with its source, the answer and the sting
// test. Every claim is in research/ledger.md (L-numbers in the scene notes; O-numbers are ours).
// Constraint (brief): no person, no hands, no kitchen wide; the cook is only a giant wet eye with lashes at the top of frame;
// the knife is a blade with no hand; every frame is at onion height, inside a cell, or riding the gas.
// Route: frame one is the promise already happening (a tear falling past a calm whole onion onto its cut twin); the twist by
// 4.5 s (no tear gas until the cut); a dive into one cell (two compartments, kept apart, L1); the blade (L2); the assumption
// (L3); turn 1, the hidden second enzyme and its Ig Nobel (L4, L5, L6); the gas lifts off and the camera rides it up to the
// eye (L7, L8); the answer (L15); the proof as a guess (L13); the number, 1,544 (L9); the sting test, dry (L11); the follow
// line; turn 2, the leftover acid pairs up with itself (L12); her leak; the tear falls again into frame one.
// Spine: onions make you cry because cutting mixes an enzyme with sulfur molecules the cell kept apart, and a second enzyme,
// found in 2002, turns the result into a gas that stings the nerves of your eye until tears wash it out; turn that second
// enzyme down 1,544-fold and nobody cries.
// Known deviation: the number lands at 40.5 s (68%), a little past the format's 55-65%, because the answer comes first (47%)
// and the number is its proof. Test in the animatic; if 3-10 s retention drags, cut b5 into b4.
export const BEATS = [
  { id: "b1", beats: 9, plate: ["onion gets cut.", "*you* cry?"], say: "This one's whole, so it's harmless, but its twin got the *knife*.", sayAt: 0.8, reveal: true,
    scene: "frame one, the promise already happening (O1): a calm whole brown onion (the hero: a face on its papery copper skin, eyes and a small mouth, a dry sprout curl on top) sits on a dark wooden board beside its twin, cut in half, the cut face up and glistening with concentric rings; from the top of frame, the lower lid and lashes of a giant wet eye (no face, no person) release one tear that falls in slow motion past the hero onto the cut face; deep teal light from the eye's wet surface, warm copper rim on the onions; the meter '1x / tear enzyme' top right with the square; the camera eases down with the tear (the first move by 0.5 s); the tear lands at about 2.2 s with a splash (sound); on 'knife' the hero glances at its twin and winces" },
  { id: "b2", beats: 9, plate: ["no tear gas", "until the *cut*"], say: "Annika, hi: onion tears take two enzymes, and one hid until two thousand *two*.", sayAt: 0.12, reveal: true,
    scene: "the twist shown (O1, L4, L14): the plate lands 0.3 s before the picture event; the camera pushes in on the cut face, where a faint mist starts rising off the rings; beside it the whole hero onion has none (a clean line of air above it); a blade with no hand slides into frame and rests on the hero's skin; the hero freezes, eyes wide; on 'two' a tiny lit '2002' tag flickers in the mist and is gone (the open promise)" },
  { id: "b3", beats: 8, plate: ["one onion *cell*"], plateAt: 0.2, say: "Each cell keeps sulfur molecules out here, and their snipping enzyme locked *inside*.", sayAt: 0.12, reveal: true,
    scene: "the dive (L1): the camera dives into the cut face, through the rings, into one cell, a lit glassy box in deep teal; inside it two compartments: the cytoplasm around the edge, full of small yellow-lit sulfur molecules drifting (label 'sulfur', small), and a big watery room in the middle (the vacuole) where little lit enzymes (alliinase: a scissor-jawed protein shape, label 'alliinase', small) press against its wall from inside; the wall glints; nothing crosses it; the plate names the cell as the dive arrives" },
  { id: "b4", beats: 7, plate: [], say: "The blade breaks every wall it touches, so the snipping *starts*.", sayAt: 0.12, reveal: true,
    scene: "the knife (L1, L2): a huge steel edge passes through the cell from the top of frame (no hand), slicing the outer wall and the vacuole wall in one stroke; white flash on the edge; the vacuole spills and the alliinase pours out into the sulfur cloud; on 'starts' each enzyme bites its first sulfur molecule (a crisp snip sound per bite, a little spark each)" },
  { id: "b5", beats: 7, plate: ["unstable *acid*"], say: "Chemists assumed that acid turned into tear gas all by *itself*.", sayAt: 0.12, turn: true,
    scene: "the assumption (L2, L3): every snip leaves a wobbling, jittery acid molecule (shape trembling at 12 fps, label '1-propenyl sulfenic acid', small, once); the plate lands as the first one appears; the camera follows one acid as it drifts, alone; a faint pencil-free dotted arrow from it to a question mark of mist above it (the assumed route, drawn as uncertain), which then fades" },
  { id: "b6", beats: 10, plate: ["enzyme *no. 2*"], say: "Nope, because chemists at a Japanese food company caught the hidden one, and won an Ig *Nobel*.", sayAt: 0.12, turn: true,
    scene: "turn 1 (L4, L5, L6): on 'Nope' the dotted arrow snaps; a second, different enzyme (lachrymatory factor synthase: a twisted clamp shape, a cooler aqua glow, label 'tear-factor synthase', small) swings in from behind the acid, grabs it and flips it; '2002' stamps beside it in small type; on 'earned' a tiny lit Ig Nobel-style medal shape spins once over the clamp (generic medal, no logo, no lettering); the hero onion, seen in a small window at the cell's edge, raises its eyebrows" },
  { id: "b7", beats: 8, plate: [], say: "Its name means, roughly, tear-maker maker, and what it makes *flies*.", sayAt: 0.12, reveal: true,
    scene: "the gas (L7, L8, O2): each flipped acid comes out as a small, light gas molecule (label 'tear gas', small, once; never a mist cloud with a face); on 'flies' they lift off together; the camera locks onto ONE and rises with it out of the cell, out of the cut face, up through the air past the resting blade, the onions shrinking below (the film's one big move, continuous, no cut)" },
  { id: "b8", beats: 11, plate: ["stung eye", "→ *tears*"], plateAt: 2.4, say: "It reaches your eye, sets off the nerves on its surface, and the flood washes it *off*.", sayAt: 0.12, answer: true,
    scene: "THE ANSWER (L7, L8, L15): the ride ends on the giant eye's wet surface, a curved teal lens filling the frame with fine lit nerve threads beneath it; the molecule lands and the threads under it flash in a ripple outward (the sting, shown); the plate arrives 0.3 s before the tear does; tears well up along the lid and roll over the molecules, carrying them off the edge of frame; the molecule we rode is washed away last" },
  { id: "b9", beats: 10, plate: ["turned *down*.", "how far?"], plateAt: 1.0, say: "To prove it, a New Zealand team turned that enzyme down. I'd bet a *hundred* times.", sayAt: 0.12, reveal: true,
    scene: "the guess (L13): back at the board, a third onion rolls in, a pale twin of the hero (same shape, lighter skin, a nervous smile: the silenced onion); a lit dial on its skin labelled 'tear enzyme' turns down in steps; the plate lands with the first click; on 'hundred' the dial pauses; the hero onion squints at it, doubtful" },
  { id: "b10", beats: 2, plate: [],
    scene: "the held look: no plate, no voice; the music cuts out under the end of 'hundred'; a slow push-in on the pale twin's dial, which starts turning again on its own, past where she stopped" },
  { id: "b11", beats: 6, plate: ["*1,544*x less", "tear enzyme"], src: "eady et al., 2008", plateAt: 0.2,
    scene: "THE NUMBER (L9): the dial spins hard down to its floor and the meter rolls 1 to 1,544 under 'times less' and freezes; the square hops with the 'Whaaaat?'; the voice rests; the pale twin blinks, dazzled; the source cue holds through b11. Never 'less tear gas' anywhere on screen (L10)" },
  { id: "b12", beats: 7, plate: ["sting test:", "*dry*"], plateAt: 1.3, say: "A hundred, I said, which was about fifteen times too *timid*.", sayAt: 0.12, reveal: true,
    scene: "her reaction, a correction of her own bet (O3), then the sting test (L11): the blade cuts the pale twin; the giant eye lowers over it at the top of frame; the cut face gives off almost nothing; the eye stays dry, lashes still, no tear forming (muted, the dry lid is the gag); on 'cried' the hero onion looks up at the eye, then at the pale twin, impressed" },
  { id: "b13", beats: 7, plate: [], src: "eady et al., 2008", say: "I read the methods, so you don't *have* to.", sayAt: 0.12, follow: true,
    scene: "the follow line (L9, L11; the true reason: every number on this channel is read at its source): the paper's results page as a lit card, legible at phone size, slides up beside the pale twin, the 'no tearing or stinging' line underlined in one stroke; the card is the paper's own words, never an invented quote" },
  { id: "b14", beats: 9, plate: ["it pairs *up*"], plateAt: 1.0, say: "The leftover acid just pairs up with itself instead, into something that doesn't *sting*.", sayAt: 0.12, turn: true,
    scene: "turn 2 (L12, L11): a quick dive into one of the pale twin's cells: the jittery acids, with no clamp enzyme to grab them, find each other and click together in twos, glowing a warm copper (label 'di-1-propenyl thiosulfinate', small, once); they stay low in the cell instead of lifting off; the plate lands 0.3 s before the first pair clicks" },
  { id: "b15", beats: 8, plate: [], say: "One slice: two enzymes, a gas, and a reflex. That's lovely, *actually*.", sayAt: 0.12, leak: true,
    scene: "her leak (O4), and the seam: the camera rises out of the cell and back up to the board, framing the calm whole hero onion and its cut twin exactly as in frame one; the pale twin has rolled out of frame; the giant eye's lower lid and lashes settle at the top of frame and a tear starts to swell on the lid; teal light returns to frame one's level; the hero's face goes calm again" },
  { id: "b16", beats: 2, plate: [], scene: "close (overlay): frame one exactly (the tear just leaving the lid, the meter back at '1x / tear enzyme'), collapsed into the square inside the loop seam; last frame = frame 0 within 6/255" },
];

// Alternative first beats (hook_check.py), each from a different angle; BEATS[0] is o1. Muted animatic test on the first
// 3 s before lock: o1 against o3 (the number first) and o4 (the burst).
export const OPENINGS = [
  { id: "o1", beats: 9, plate: ["onion gets cut.", "*you* cry?"], say: "This one's whole, so it's harmless. Its twin got the *knife*.", sayAt: 0.8,
    scene: "PROMISE SHOWN (chosen): a tear falling from a giant eye past a calm whole onion onto its cut twin" },
  { id: "o2", beats: 8, plate: ["*stung*,", "one second later"], say: "Somewhere below, a knife went in, and it all lands right *here*.", sayAt: 0.8,
    scene: "MICRO LANDSCAPE: a curved wet teal lens filling the frame like a glassy hill, lit nerve threads beneath it, tiny gas molecules raining onto it from above; no bulb in shot" },
  { id: "o3", beats: 8, plate: ["*1,544*x less", "tear enzyme"], say: "Somebody turned one tear-making enzyme down this *far*.", sayAt: 0.8,
    scene: "NUMBER FIRST: a lit lab dial with no hand turning itself down to its floor, the counter beside it rolling to 1,544, a pale bulb asleep under it" },
  { id: "o4", beats: 8, plate: ["one cell,", "*burst*"], say: "Two things this cell kept apart all its life just *met*.", sayAt: 0.8,
    scene: "SPECTACLE: one glassy cell splitting under a steel edge, scissor-jawed enzymes pouring into a cloud of yellow-lit sulfur molecules, sparks at every bite" },
  { id: "o5", beats: 8, plate: ["the *Ig Nobel*", "for crying"], say: "A Japanese food company won a joke prize for a very serious *enzyme*.", sayAt: 0.8,
    scene: "PRIZE: a generic medal (no logo, no lettering) spinning slowly in a dark teal void, a twisted clamp-shaped enzyme reflected in it, '2002' in small type" },
  { id: "o6", beats: 8, plate: ["a knife makes", "*tear gas*?"], say: "The gas doesn't exist yet. Give it about one *slice*.", sayAt: 0.8,
    scene: "MATERIAL: a steel blade edge in extreme close-up hovering over copper papery skin, the first faint vapour curling off a hairline cut" },
];

export const CHOICES = {
  default: "a kitchen wide shot, a person chopping and wiping their eyes, a zoom into cells, 'it turns into sulfuric acid in your eye', then tips (chill it, a sharp knife, cut under water)",
  collision: "the onion is the one sliced / you are the one who cries; and a gas everyone assumed made itself / a hidden enzyme a food company found in 2002 that won an Ig Nobel",
  ours: "the onion carries a kit, not a weapon: two onions as heroes (a whole one and its cut twin), the cell's two compartments, the blade that mixes them, and one gas molecule the camera rides from the cut up into a giant eye; then the proof the nerd's way, a pale tearless twin whose tear enzyme is turned down 1,544-fold, and the leftover acid pairing up with itself. Picked over the inside-the-eye opening (o2: strong but abstract on frame one) and the number-first opening (o3: the number before the question)",
  constraint: "no person, no hands, no kitchen wide: the cook is only a giant wet eye with lashes; the knife is a blade with no hand; every frame is at onion height, inside a cell, or riding the gas",
  risk: "the number is an enzyme measure, not tears, so the plate says 'tear enzyme' and the dry sting test has to carry the feeling; and four molecule names in a minute, only one spoken ('alliinase' stays a label, 'tear-maker maker' is the one name she plays with)",
  cut: "beats: kitchen tips, the sulfuric acid myth, a 'who cries most' cook montage, a separate Ig Nobel beat; figures: the 67-fold leaf and 28-fold bulb gas drops (ledger only), 43-fold, 1,573; names spoken: propanthial S-oxide, isoalliin, thiosulfinate; facts: commercial tearless onions, cornea nerve density; lines: 'the onion's revenge', 'nature's tear gas', a fixed follow line",
  signature: "riding one gas molecule from the cut onion up into a giant eye; 'Its name means, roughly, tear-maker maker.'",
};

export const CHARACTER = {
  take: "an onion carries the parts, not the weapon: it builds the gas in the moment you cut it, and one of its two builders hid from chemists until 2002",
  delight: "the enzyme's own name, lachrymatory factor synthase, which comes out roughly as 'tear-maker maker', and a team that turned it down by exactly 1,544, not 'about a thousand'",
  joke: "b1 the twin got the knife; b6 the hidden enzyme won an Ig Nobel; b7 tear-maker maker; b9 her bet of a hundred; b12 'about fifteen times too timid' (the bet she lost); b13 the methods sections",
  after: "b12: a correction of her own bet, 'A hundred, I said, which was about fifteen times too timid.' (1,544 / 100, ours); the sting test's result is the plate and the dry eye",
  bit: "the counter (who found it): the food company's chemists (b6) and the New Zealand team (b9), named by role; b15 'That's lovely, actually.' is the leak: no joke added",
};

// No voice exists: every line's length is estimated from wps until the dry run measures it (voice-durations.js then imported here).
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6 };

export default {
  title: "why do onions make you cry?",
  bpm: 120,
  voice: VOICE,
  question: "why do onions make you cry?",
  // the follow test (D-062): one true reason to follow on b13, right after the payoff; fresh wording, at most 8 words of reason
  follow: { arm: "line", line: "I read the methods, so you don't have to." },
  close: { closeDur: 1.0, scale: 0.26 },
  // one dominant hue: deep teal (cell water and the eye's wet surface); kept: the onion's copper and the sulfur's yellow
  grade: { hue: 185, pull: 0.08, keep: [28, 50], keepWidth: 26, satCap: 0.95, vibrance: 0.32, gamma: 0.96, shadow: 0.26, shadowEnd: 0.2, lift: 0.05 },
  beats: BEATS,
  meter: {
    // a ratio meter: the tear enzyme of a normal onion is 1x from frame one; at the number it rolls to 1,544x less (L9) and
    // holds through the sting test and turn 2; it snaps back to the normal onion's 1x for the seam
    label: "tear enzyme", unit: "x", start: 1, decimals: 0,
    segments: [
      { at: "b11+0.2", over: 1.0, from: 1, to: 1544, ease: "out", label: "times less", decimals: 0 },
      { at: "b15+2.0", over: 0.01, from: 1, to: 1, label: "tear enzyme", decimals: 0 },
    ],
    payoffAt: "b11+0.2",
  },
  cover: { at: 1.6 },
  publish: {
    source: "Eady et al., Plant Physiology 147:2096-2106 (2008): silencing onion lachrymatory factor synthase cut its activity by up to 1,544-fold, and the onions caused no tearing or stinging; Imai et al., Nature 419:685 (2002) found the enzyme. See research/ledger.md.",
  },
  sound: {
    // Sound plan (sketch for the sound stage; code-composed music, 0 credits). A light, curious pluck bed from frame one; it
    // thins inside the cell (b3), snaps on the knife (b4), builds through turn 1 (b6) and the ride up (b7), opens wide at the
    // eye (b8), tightens for the guess (b9), cuts out under 'hundred' (b10) so the number lands in silence (b11, pad only;
    // the brand thunk and 'Whaaaat?' are the slam), returns bright for the dry test (b12), hushes for the pairing (b14) and
    // closes on frame one's bar (b15-b16). Two drops only (b10, and the thin-out at b3). Hits sit on stressed words.
    music: {
      style: "pluck", key: "E", mode: "dorian", progression: ["i", "IV", "i", "VII"], seed: 2002, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 1 }, { from: "b4", energy: 3 }, { from: "b6", energy: 3 }, { from: "b7", energy: 4 },
        { from: "b8", energy: 3 }, { from: "b9", energy: 2 }, { from: "b11", energy: 0 }, { from: "b12", energy: 3 }, { from: "b14", energy: 1 },
        { from: "b15", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "knife", kind: "stab", level: -4 },
        { at: "b4", word: "starts", kind: "impact" },
        { at: "b6", word: "earned", kind: "stab" },
        { at: "b7", word: "flies", kind: "bass" },
        { at: "b8", word: "off", kind: "impact" },   // the answer
        { at: "b12", word: "cried", kind: "stab" },
        { at: "b14", word: "sting", kind: "bass" },
      ],
      drops: [
        { at: "b10", beats: 2, tail: "cut", slam: false },   // silent from 'hundred' to the number
      ],
    },
    sfx: [
      { at: "b1+2.2", file: "ui/bubble-pop", level: -8 },                    // the tear lands on the cut face
      { at: "b2+1.5", file: "foley/paper-slide", level: -10 },              // the blade rests on the hero's skin
      { at: "b3+0.0", file: "transitions/dive-whoosh", level: -8 },         // the dive into the cell
      { at: "b4+0.2", file: "transitions/whip-swish-air-t2", level: -6 },   // the blade passes
      { at: "b4+0.5", file: "foley/underwater-bubble-rise-t1", level: -10 },// the vacuole spills
      { at: "b6+0.3", file: "ui/heavy-toggle-click-lock-t1", level: -7 },   // the clamp grabs the acid
      { at: "b7+2.6", file: "transitions/surface-whoosh-up-t1", level: -8 },// the ride up
      { at: "b8+1.4", file: "machines/electric-zap", level: -10 },          // the nerves fire
      { at: "b9+1.0", file: "foley/dial-needle-tick-t1", level: -8 },       // the dial clicks down
      { at: "b11+0.0", file: "impacts/wow-whomp-hit-t1", level: -7 },       // the number
      { at: "b12+1.3", file: "foley/paper-flutter", level: -11 },           // the sting test
      { at: "b13+0.2", file: "foley/paper-slide", level: -10 },             // the results page
      { at: "b14+1.3", file: "ui/bubble-pop", level: -10 },                 // acids pair up
      { at: "b15+1.5", file: "transitions/surface-whoosh-up-t1", level: -10 }, // back up to the board
    ],
  },
};
