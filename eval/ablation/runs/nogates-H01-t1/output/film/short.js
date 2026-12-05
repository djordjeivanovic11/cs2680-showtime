// "why do your fingers wrinkle in water?" (eval-h01). 104 BPM (beat 0.577 s, bar 2.31 s), 17 beats, 101 music beats, about 58 s.
// `*word*` marks the stressed word the music hits. Words on screen are keys only (the question, the live number, a few labels).
// Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our own arithmetic or drawing.
// Constraint: one hand, one basin. Every picture is the same right hand, palm up, in the same aqua basin. The nerves, the
// vessels and both experiments all happen to it: Newcastle and Berlin arrive as their objects dropping into this basin.
// There is no lab bench, no other people, no faces on people, no tyre, no raisin, no prune. The one face is the hero's: a
// lead fishing weight (L11).
// Route: frame one is the palm-up hand under rippling water at 0 minutes, all smooth. At 0.5 s the clock races to 30 and the
// wrinkles roll across the little finger and stop dead halfway across the ring finger. The thumb, index and middle stay
// smooth (b1). Annika blames soggy skin, then points at the soaked, smooth thumb (b2). Her hello: this bath is a nerve test
// in disguise (b3, BMJ 1973). Turn 1: the forearm turns x-ray, the median nerve is dark at the wrist, and its border runs down
// the ring finger exactly where the wrinkles stop (b4). A dive into the fingertip shows the vessels tightening (b5). The pad
// slims and the skin folds (b6). On purpose? (b7). Newcastle's marbles and six lead weights rain into the basin (b8). The
// guess (b9). THE NUMBER, 12% less time (b10, the square hops). Dry marbles made no difference (b11). The answer, the grip
// theory (b12). Turn 2: Berlin's forty hands' worth of marbles, and no edge (b13). How is known, why is open (b14). The
// follow line (b15). The leak, as the clock rewinds to frame one (b16). Close (b17).
// Spine: pruney fingers look like skin that soaked up water, but a finger with a cut nerve stays smooth in the same bath,
// because the nerves wrinkle it on purpose by tightening the fingertip's vessels; one lab measured it helping you handle
// wet things (12% less time), and a bigger one found no edge.
export const BEATS = [
  { id: "b1", beats: 7, plate: ["half a finger *wrinkled*?"], say: "Same bath, thirty minutes, and half this finger *refused*.", sayAt: 0.8, reveal: true,
    scene: "frame one (L2, L3, L5, L6 reconstruction): straight down into an aqua enamel basin, camera LOCKED overhead; a right hand lies palm up on the basin floor under gently rippling water (caustics crawl over the skin; the light advances every frame). At 0.0 s all five finger pads are smooth and the meter reads 'minutes soaking' 0. At 0.5 s the clock races to 30 and the wrinkles roll in, fingertip to the first crease: little finger first, then the ring finger, where they stop dead on a line straight down its middle. The thumb, index and middle stay smooth and plump (the first thing the eye reads: one finger, half done). At about 2.2 s the camera eases in 10% toward the ring finger (the only move). Wrinkles only on the palm-side pads (L2). No scar, no bandage, nothing medical in sight" },
  { id: "b2", beats: 6, plate: ["same water,", "every *finger*."], say: "I'd have blamed soggy skin, but look at the *thumb*.", sayAt: 0.1,
    scene: "the wrong idea named and broken by the picture: a ripple crosses all five fingers in turn (the same water touches each), and the light catches the thumb pad as it passes. The thumb is fully soaked and as smooth as on frame one. 'thumb' lands as the ripple reaches it" },
  { id: "b3", beats: 6, plate: ["bmj, *1973*"], say: "Annika, hi, and this bath is a nerve test in *disguise*.", sayAt: 0.1, reveal: true,
    scene: "her hello (a take, not a bet; position about 7.5 s, opener 'Annika, hi'; L4): a paper-white page edge drifts down onto the water surface and floats there, with a journal masthead 'BMJ 1973' and the title's first words 'new and simple test of nerve function in hand' legible at phone size (S3 title, verbatim). It throws a soft shadow on the hand; no author portrait, no doctor" },
  { id: "b4", beats: 6, plate: ["nerve cut.", "*no* wrinkles."], say: "The wrinkles stop right at that nerve's *border*.", sayAt: 0.1, turn: true,
    scene: "TURN 1 (L3, L5, L6: reconstruction, a small tag 'drawn' in the corner): the page sinks and the forearm and hand turn x-ray, dithered, while the camera holds. Two nerves light up as warm threads running into the hand. The ulnar nerve glows all the way to the little finger and the little-finger half of the ring finger. The median nerve goes dark at the wrist, with a clean gap in the thread, and its branches to the thumb, index, middle and the thumb-side half of the ring finger are unlit. The lit/unlit border runs down the ring finger on exactly the line where the wrinkles stopped. 'border' lands as the line glints. A tick sound when the x-ray snaps on" },
  { id: "b5", beats: 7, plate: ["vessels *narrow*"], say: "In warm water, your nerves tell the fingertip's vessels to *tighten*.", sayAt: 0.1, reveal: true,
    scene: "the mechanism, part 1 (L1, L7): a push-in DIVE through the surface into the pad of the (wrinkled) little finger, ending in a lit SDF cross-section: skin on top, the soft pad below, a few red blood vessels running through it, a nerve thread beside them. A pulse runs down the nerve and the vessels squeeze narrower in two clear steps, each with a soft squeeze sound. The literal truth, no metaphor" },
  { id: "b6", beats: 7, plate: ["pad shrinks.", "skin *folds*."], say: "Less blood in the pad, but just as much skin on *top*.", sayAt: 0.1, reveal: true,
    scene: "the mechanism, part 2 (L8; the geometry is ours, a simple drawing): in the same cross-section the pad slims as the vessels hold narrow. The skin on top has nowhere to go and buckles into the familiar ridges, each fold landing on a music beat. Then the camera pulls up and out through the water surface and the ridges become the overhead finger again, the match cut carrying the idea back to frame one's view" },
  { id: "b7", beats: 4, plate: ["on *purpose*?"],
    scene: "no voice (L9): overhead again. The wrinkled little finger twitches once, the first time the hand moves. A single music hit on 'purpose'. One place to look: the plate beside the twitching finger" },
  { id: "b8", beats: 7, plate: ["wet marbles.", "wrinkled vs *smooth*."], say: "Newcastle, 2013: twenty people, wet marbles and six lead fishing *weights*.", sayAt: 0.1, reveal: true,
    scene: "the experiment comes to the hand (L10, L11, L12): glass marbles plink one by one into the basin around the fingers and settle, catching the aqua light. Then six dull lead fishing weights thunk in, one per music beat, counted by sound. The hero lands last: one of the six weights has a small face (two dot eyes, a flat mouth) and lands nearest the palm, looking up at the fingers. On 'weights' the wrinkled fingers close on a marble and lift it out of frame; a second, smooth-fingered ghost hand drawn in pencil outline does the same, a beat behind" },
  { id: "b9", beats: 7, plate: [], say: "So how much faster are wrinkly fingers? Any faster at *all*?", sayAt: 0.1, reveal: true,
    scene: "the guess (L13, no answer yet): no plate. Three option tags drift up from the basin floor like bubbles, '2%?', '12%?' and '40%?', and wobble at the surface. The lead weight's eyes follow them. The line ends with about 1 s left in the beat, and the music drops out under the end of the question so the number slams in. The camera holds; the water stills" },
  { id: "b10", beats: 6, plate: ["*12%* less time"], src: "kareklas et al., biol. lett., 2013",
    scene: "THE NUMBER (L13): the '12%?' tag pops and its '?' falls into the water. The meter snaps to '% less time, wet things, wrinkled' 12 and the square hops with the 'Whaaaat?'. Underneath, the wrinkled hand plucks the face-weight out of the water cleanly, a beat ahead of the pencil smooth hand, which gets its marble a moment later (only time is claimed, never slipping). The voice rests" },
  { id: "b11", beats: 5, plate: [], say: "Dry marbles, though? Wrinkles made zero *difference*.", sayAt: 0.1, reveal: true,
    scene: "her reaction, shaped as the next 'because' (L14): the basin drains for a moment (water level drops below the fingers). Now dry, the wrinkled hand and the pencil smooth hand each pick up a marble at exactly the same moment, twice, in sync. The meter holds 12 but dims to show it's not in play on dry marbles; it brightens again when the water returns at the end of the beat" },
  { id: "b12", beats: 7, plate: ["the *grip* theory"], say: "So your nerves wrinkle your fingers, probably to grip wet things *better*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L1, L13, L15; plain, retellable alone): the water is back. Overhead, the wrinkled pads in close-up as they press a wet marble; the ridged pads lift it out cleanly and drop it in a dry tray at the basin's rim, a beat ahead of the pencil smooth hand (no drawn channels or drainage: S1 measured time, not how). The face-weight watches, impressed" },
  { id: "b13", beats: 6, plate: ["twice the people.", "*no* edge."], say: "Then a Berlin lab tried forty people and found *nothing*.", sayAt: 0.1, turn: true,
    scene: "TURN 2 (L16; 'twice' is ours, 40/20): a second, heavier rain of marbles fills the basin, twice as many plinks. The pencil smooth hand and the wrinkled hand now pick them out at exactly the same pace, side by side. The meter's label changes to '% less time, newcastle 2013' (the 12 stays, attributed, never zeroed: Berlin reported no edge, not a figure). The face-weight sinks back to the floor, deflated. Source cue 'haseleu et al., plos one, 2014'" },
  { id: "b14", beats: 7, plate: ["how: *nerves*.", "why: open."], say: "The how's settled, the why isn't, and honestly, I *love* that.", sayAt: 0.1, reveal: true,
    scene: "the honest shrug (her bit, L17): the x-ray flickers back on for one beat (the nerve threads lit, the vessels in the pad shown tight), and then the image clears to the plain overhead hand. The option tags from b9 are still bobbing at the surface. The pencil ghost hand rubs out" },
  { id: "b15", beats: 4, plate: [], src: "haseleu et al., plos one, 2014", say: "I read the paper that disagreed, *too*.", sayAt: 0.1, follow: true,
    scene: "the follow line (true of the channel: every claim read at its primary source, and the disagreeing paper is in the ledger, L16): a second paper-white page, 'plos one 2014', floats down onto the water next to where the BMJ page landed. Its first line, 'water-induced finger wrinkles do not affect', is legible. It drifts gently; the marbles roll away from under it" },
  { id: "b16", beats: 7, plate: [], say: "And a warm bath can show a doctor which nerve went *quiet*.", sayAt: 0.1, reveal: true, leak: true,
    scene: "the leak (plain, never a joke; L4) and the seam: the marbles, weights and pages sink and dissolve into caustic light. The meter flips back to 'minutes soaking' and rewinds 30 to 0, and the wrinkles unroll in reverse: ring finger half, then little finger, until all five pads are smooth. The camera eases back out the 10% it pushed in at b1, so the last frame equals frame 0 within 6/255 (the caustics phase-matched)" },
  { id: "b17", beats: 2, plate: [], scene: "close (overlay): frame one exactly (palm up, all smooth, 0 minutes), collapsed into the square inside the loop seam" },
];

// Alternative first beats, each from a different lens. BEATS[0] is o1. Muted 3 s test still to run: o1 against o3 and o5.
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["half a finger *wrinkled*?"], say: "Same bath, thirty minutes, and half this finger *refused*.", sayAt: 0.8,
    scene: "ANOMALY SHOWN (chosen): a palm-up hand in an aqua basin, wrinkles rolling in at 0.5 s and stopping dead halfway across the ring finger" },
  { id: "o2", beats: 7, plate: ["*12%* faster.", "from wrinkles?"], say: "Somebody timed pruney fingers picking marbles out of a bath.", sayAt: 0.8,
    scene: "NUMBER FIRST: marbles and six lead weights plinking into a basin, a wrinkled hand fishing them out against a pencil smooth one" },
  { id: "o3", beats: 7, plate: ["no water.", "still *wrinkled*?"], say: "A dry finger, a dab of cream, and there go the ridges.", sayAt: 0.8,
    scene: "DETAIL NOBODY SHOWS: a dry fingertip under cream wrinkling with no bath at all (S4 Microvasc Res; needs its full text before use)" },
  { id: "o4", beats: 7, plate: ["the face-weight's *view*"], say: "Down here, you can watch the fingers come for you.", sayAt: 0.8,
    scene: "OBJECT'S VIEW: from the basin floor, the lead weight's eye line, five fingertips descending through the surface, two of them already ridged" },
  { id: "o5", beats: 7, plate: ["a *nerve* test.", "in a bath?"], say: "A doctor's oldest trick here costs one bowl of warm water.", sayAt: 0.8,
    scene: "THE REAL TEST: the BMJ 1973 page floating on bathwater over a hand that wrinkles only on one side" },
  { id: "o6", beats: 7, plate: ["two labs.", "*opposite* answers?"], say: "Same marbles, same warm water, and they still can't agree.", sayAt: 0.8,
    scene: "THE DISPUTE: two basins side by side, one scoreboard reading 12%, the other reading 'no edge'" },
];

export const CHOICES = {
  default: "the field's default (from our general knowledge of the topic; no field study was run for this beat sheet): a close-up of pruney fingertips, 'it's NOT water soaking in!', a reveal that the nervous system does it, a car tyre's treads or a rain-tread drawing, 'evolution gave you grip', the end. Skin is shown as a sponge, the tyre is the hero, and the dispute is never mentioned",
  collision: "a finger soaked for thirty minutes / a finger that stays perfectly smooth in the same water, half of it at once; and one lab timing a 12% gain / a lab with twice the people finding no edge at all",
  ours: "the nerve-test angle: frame one is the 1973 bath test's anomaly (wrinkles stopping dead halfway across a ring finger), so turn 1 is a nerve map, not a slogan; every picture stays on one hand in one basin; and the film ends on the honest split (how settled, why open) instead of 'evolution for grip'. Picked over the number-first lens (o2, the safe pick) and the cream lens (o3, which needs a source we have read only as an abstract)",
  constraint: "one hand, one basin: every picture is the same right hand, palm up, in the same aqua basin; the experiments arrive as objects dropping into it; no lab, no other people, no tyre, raisin or prune, ever",
  risk: "the payoff number is disputed, and we say so on screen two beats later, so the film's answer ends 'probably' and 'why: open'; and frame one is a medical anomaly (a cut nerve) drawn with nothing medical in sight",
  cut: "beats: a 'same water touches every finger' beat (merged into b2 with the thumb), the numbing-cream wrinkles with no water (S4 Microvasc Res; a second proof of turn 1, and read only as an abstract), a sweat-duct hypothesis beat; figures: 40°C, 45 objects, the ±2.3%, the 17% wet-vs-dry slowdown, the 21-34 age range; lines: 'And a body doesn't run a nerve order for nothing. Usually.' (b7 now plays without voice), 'More than a hair' (her bet-correction after the number repeated gimli-glider's after shape), every tyre comparison",
  signature: "half a ring finger wrinkled, stopping on a line as straight as a seam, because one nerve went quiet; and 'this bath is a nerve test in disguise'",
};

export const CHARACTER = {
  take: "the pruney finger is your nerves doing something on purpose, which is why a bath can find a broken nerve, and nobody has settled what the purpose is: that's the best part",
  delight: "the wrinkle line stopping exactly on the nerve's border down the middle of the ring finger; and the six lead fishing weights in a 2013 grip study (S1)",
  joke: "b1 half this finger refused; b2 the soaked smooth thumb against her soggy-skin theory; b3 a nerve test in disguise; b8 six lead fishing weights said with relish; b13 Berlin found nothing (with the face-weight deflating, the sight gag)",
  after: "b11: the next because, 'Dry marbles, though? Wrinkles made zero difference.' (not a bet correction: gimli-glider used that shape)",
  bit: "the honest shrug (b14): the how is settled, the why isn't, and she loves it. Not used in the last film. The answer (b12) and the leak (b16) stay plain",
};

// No measured voice yet: line lengths are estimated from wps until the dry run writes audio/voice-durations.js.
const VOICE = { lead: 0.1, gap: 0.12, wps: 3.4 };

export default {
  title: "why do your fingers wrinkle in water?",
  bpm: 104,
  voice: VOICE,
  question: "why do your fingers wrinkle in water?",
  follow: { arm: "line", line: "I read the paper that disagreed, too." },
  close: { closeDur: 1.15, scale: 0.26 },
  // one dominant hue: aqua basin water (hue about 185); warm umber shadows, paper highlights, skin kept warm
  grade: { hue: 185, pull: 0.1, keep: [18, 30], keepWidth: 24, satCap: 0.9, vibrance: 0.3, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // The soak clock (the 30 minutes matches S1's protocol, L10), then the number (L13), attributed to Newcastle at turn 2, and
    // rewound to 0 minutes for the loop. The meter never shows a 0% for Berlin: S2 reported no edge, not a figure.
    label: "minutes soaking", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1+0.5", over: 1.5, from: 0, to: 30, ease: "out", label: "minutes soaking", decimals: 0 },
      { at: "b10+0.3", over: 0.5, from: 0, to: 12, ease: "out", label: "% less time, wet things, wrinkled", decimals: 0 },
      { at: "b13+0.6", over: 0.01, from: 12, to: 12, label: "% less time, newcastle 2013", decimals: 0 },
      { at: "b16+0.4", over: 2.4, from: 30, to: 0, ease: "inOut", label: "minutes soaking", decimals: 0 },
    ],
    payoffAt: "b10+0.3",
  },
  cover: { at: 1.9 },
  sound: {
    // Sound intent only (no cue sheet, no generation): a code-composed bed from frame one (soft marimba and water-drop plucks,
    // warm and curious), with water lapping under it. Plinks for the marbles, dull thunks for the six weights (counted by sound),
    // a squeeze sound on each vessel step. Two drops: under the end of b9's question (the number lands in silence), and a half
    // bar before b13 (Berlin). The loop closes on the same bar as frame one.
    music: {
      style: "marimba", key: "E", mode: "mixolydian", seed: 2680, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 1 }, { from: "b4", energy: 2 }, { from: "b8", energy: 3 }, { from: "b10", energy: 0 },
        { from: "b11", energy: 2 }, { from: "b12", energy: 3 }, { from: "b13", energy: 2 }, { from: "b16", energy: 1 },
      ],
      hits: [
        { at: "b1", word: "refused", kind: "stab" },
        { at: "b4", word: "border", kind: "impact" },
        { at: "b7", word: "purpose", kind: "stab" },
        { at: "b12", word: "better", kind: "impact" },
        { at: "b13", word: "nothing", kind: "bass" },
      ],
      drops: [
        { at: "b9+2.4", beats: 3, tail: "cut", slam: false },
        { at: "b12+3.46", beats: 2, tail: "filter", slam: false },
      ],
    },
  },
};
