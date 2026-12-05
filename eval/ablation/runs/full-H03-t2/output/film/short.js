// "why does a boomerang come back?" (eval-h03). 112 BPM. Annika tells the whole minute; `*word*` marks the word the music hits.
// Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic, "recon" our reconstruction.
// Constraint (brief): one flight, one take. The camera is locked on the hub of the record boomerang (Kloten, 1 May 1999, L9) for the
// whole film and never leaves it; the world wheels and slides past. Every diagram is drawn on the boomerang itself or on the grass below.
// No faces, no hands: the thrower is a speck on the field. A small "reconstruction" tag sits on the grass from b1 (L13).
// Route: frame one is the boomerang spinning upright, leaving the speck behind, meter "metres out" counting up from 0; "on its side"
// breaks the frisbee picture (b2); her hello and confession (b3); the top arm meets faster air (b4), so more lift up top (b5); turn 1:
// that push should tip it, and it doesn't (b6); a spinning thing turns instead, named precession (b7); the answer, a circle (b8); turn 2:
// her bet, throw harder for a bigger circle (b9), broken: same circle (b10, the share line); the guess (b11, b12); the number, 238 m, as the
// boomerang swings round at the far end (b13); her reaction (b14); how Schütz did it: a different boomerang (b15); the follow line (b16);
// the leak as it crosses back over the line, meter rolling to 0 (b17); the close returns to frame one (b18).
// Spine: a boomerang looks aimed in a curve, but it's two spinning wings thrown upright; the top arm meets faster air and gets more lift,
// and that push, which should tip it, turns it instead, a little every spin, so it flies a circle; throwing harder doesn't make the circle
// bigger, so to send one 238 m out and back you build a different boomerang.
export const BEATS = [
  { id: "b1", beats: 4, plate: ["thrown away.", "why *back*?"], say: "Thrown as hard as anyone could, and it's coming *home*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L9, L13 recon): camera LOCKED on the hub of a three-layer wooden long-distance boomerang (recon: two slim arms, dark varnish, a thin vermilion-free paint stripe in white), standing near-upright and spinning like a wheel in the frame's centre (separate arm positions at 10 fps, no blur disc); behind it the spring field at Kloten slides away below and backwards, a white throwing line on the grass and the thrower a dark speck on it (no face, no hands); the meter 'metres out' counting up from 0 beside the square; at 0.5 s a gust bends the grass in a wave that runs past under the boomerang (the first change); 'kloten, 1999 / reconstruction' in small type on the grass" },
  { id: "b2", beats: 5, plate: ["not flat.", "on its *side*."], say: "Not flat like a frisbee. Standing up, on its *side*.", sayAt: 0.1, reveal: true,
    scene: "the wrong picture, then the right one (L2): a pencil ghost of the same boomerang lying flat like a frisbee slides in beside it, is struck through in one stroke and drops out of frame; a short pencil plumb line drawn down the real boomerang's spin plane shows it leaning just off vertical" },
  { id: "b3", beats: 6, plate: [], say: "Annika, hi. Mine never came back once, so I looked up *why*.", sayAt: 0.1,
    scene: "her hello, no plate (the picture carries one change): the camera holds on the hub as the field below tilts slowly, so the speck and the throwing line slide out of the bottom of frame; the meter keeps climbing" },
  { id: "b4", beats: 6, plate: ["top arm:", "*faster* air"], say: "Up top, spin and throw add up. Down low, the spin pulls *against* it.", sayAt: 0.1, reveal: true,
    scene: "the mechanism, drawn on the boomerang (L3): long paper-white air streaks pour past whichever arm is at the top of the spin, short ones past the arm at the bottom; the streaks hand over as each arm comes round (top always long), so the eye sees it's a position, not one arm" },
  { id: "b5", beats: 6, plate: ["more *lift*", "up top"], say: "Faster air, more lift, so the top gets shoved *harder*.", sayAt: 0.1, reveal: true,
    scene: "(L4) a fat lift arrow grows from the top of the spin and a thin one from the bottom; the two arrows show the lopsided push; the boomerang's spin plane wobbles a hair toward flat" },
  { id: "b6", beats: 6, plate: ["so it should *tip*."], say: "A shove like that should knock it flat. It just doesn't *bother*.", sayAt: 0.1, turn: true,
    scene: "TURN 1, the wrong idea shown and broken (L1, L4): a pencil ghost of the boomerang tips over flat and tumbles away out of frame (what should happen); the real one, lit, stays upright and keeps spinning on the 'bother' hit" },
  { id: "b7", beats: 6, plate: ["pushed over,", "it *turns*."], say: "Shove a spinning wheel and it swings sideways. That's *precession*.", sayAt: 0.1, reveal: true,
    scene: "(L5) show, then name: the fat lift arrow presses on the top; the whole spinning boomerang yaws sideways a few degrees and the field below swings across the frame with it (the camera stays on the hub, so the world turning is the event); the word arrives in her line only after the picture, never as a plate" },
  { id: "b8", beats: 6, plate: ["so it flies", "a *circle*"], say: "So it turns a bit every spin, and circles back to *you*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L1, L5): each spin, a small pencil tick on the grass marks the new heading; the ticks join into a curve that bends round and points back toward the throwing line, far off, where the speck waits" },
  { id: "b9", beats: 5, plate: ["throw it *harder*?"], say: "My bet? Bigger *circle*.", sayAt: 0.1, turn: true,
    scene: "TURN 2 set-up (L6): on the grass beside the real path, a pencil arrow labelled 'x2 throw' and a pencil circle twice the size draw themselves (her bet, drawn as a guess, a '?' at its edge)" },
  { id: "b10", beats: 5, plate: ["harder throw,", "*same* circle."], src: "hunt, cambridge engineering", say: "Nope. A Cambridge engineer did the *sums*.", sayAt: 0.3, reveal: true,
    scene: "the share line (L6, L12): the doubled pencil circle shrinks back onto the first one and the two lie exactly on top of each other, 'x1' and 'x2' side by side on the one curve; the source cue holds through the beat" },
  { id: "b11", beats: 6, plate: ["farthest out", "and *back*?"], say: "Go on, guess: how far out has anyone ever sent one and still had it come *back*?", sayAt: 0.1, reveal: true,
    scene: "the guess (L9): the camera stays on the hub as the boomerang reaches the far end of its flight; three flags stand in the grass ahead, '50 m?', '120 m?', '238 m?' (options drawn); the meter's label reads 'metres out' and keeps climbing" },
  { id: "b12", beats: 3, plate: [],
    scene: "the held look, no voice: the boomerang slows its forward drift as it starts to swing round; the music drops out under the last word so the number lands in silence" },
  { id: "b13", beats: 6, plate: ["*238* metres. and back."], src: "guinness world records, 1999",
    scene: "THE NUMBER (L9, L10): the meter lands on 238 and holds as the boomerang swings round at the far end (the field wheels 180 degrees past the hub, the turn of the flight is the camera event); the '238 m?' flag lifts and fills solid; the square hops; the voice rests" },
  { id: "b14", beats: 4, plate: [], say: "That far out, the thrower's a dot, and it still came *home*.", sayAt: 0.1, reveal: true,
    scene: "her reaction (L9, L13 recon): as the boomerang comes round, the field wheels so the far-off throwing line slides into view at the top of frame, the thrower a single dark pixel on it (the scale in this film's own world, no stock comparison); the meter starts counting down" },
  { id: "b15", beats: 6, plate: ["heavy arms,", "*less* lift"], say: "Manuel Schütz didn't out-throw physics. He built a different *boomerang*.", sayAt: 0.1, reveal: true,
    scene: "how (L7 ours on the formula, L9): an x-ray of the real boomerang's arms shows weight packed toward the tips (small lead-grey slugs, recon) and a thin, flat aerofoil section; a big pencil circle on the grass grows to match the long flight; the meter keeps counting down" },
  { id: "b16", beats: 4, plate: [], say: "I read his notes twice. For *fun*.", sayAt: 0.1, follow: true,
    scene: "the follow line (L12): one page of pencil equations peels off the grass and flutters up past the hub, 'cambridge' legible at its corner; then the boomerang alone over the field, the throwing line coming up from the bottom of frame" },
  { id: "b17", beats: 5, plate: [], say: "In Kloten, it crossed back over the *line*.", sayAt: 0.1, reveal: true, leak: true,
    scene: "the leak, plain (L9, L10): the white throwing line slides in under the hub; the boomerang crosses it; the meter rolls to 0 as it does; the speck is ahead again, small, as in frame one, the field sliding the same way as b1 (the seam)" },
  { id: "b18", beats: 2, plate: [], scene: "close (overlay): frame one exactly (hub locked, field sliding, speck, meter 0), collapsed into the square inside the loop seam" },
];

// Alternative first beats (hook_check.py); BEATS[0] is the chosen one (o1).
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["thrown away.", "why *back*?"], say: "Somebody threw this as hard as they could, and it's coming *home*.", sayAt: 1.0,
    scene: "OBJECT RIDE (chosen): camera locked on the spinning hub, Kloten's field sliding away below, the thrower a speck, meter counting out" },
  { id: "o2", beats: 6, plate: ["*238* metres out.", "then back?"], say: "Two football pitches away, and this thing is turning round.", sayAt: 1.0,
    scene: "NUMBER FIRST: from high above Kloten's field, a tiny boomerang at the far end of a pencil path, '238 m' along it" },
  { id: "o3", beats: 6, plate: ["throw it flat.", "watch."], say: "This is exactly how I threw mine. Every time.", sayAt: 1.0,
    scene: "MISTAKE SHOWN: a boomerang thrown flat like a frisbee climbs, stalls and drops into the grass" },
  { id: "o4", beats: 6, plate: ["harder throw,", "same circle?"], say: "Throw it twice as hard and it lands in the same place.", sayAt: 1.0,
    scene: "PARADOX: two pencil throws, one doubled, tracing one circle on the grass" },
];

export const CHOICES = {
  default: "a person in a sunny park throws a boomerang, it arcs round, arrows say 'lift' and 'gyroscope', a hand catches it; 'it's shaped like a wing'; the ending is the catch",
  collision: "a thing thrown away / that comes back; and a harder throw / that makes no bigger circle",
  ours: "the camera rides the record boomerang's hub for the whole minute, so the world does all the turning; the explanation is drawn on the boomerang itself; the meter counts out to 238 and back down to 0. Picked over the number-first map (o2) and the flat-throw mistake (o3)",
  constraint: "one flight, one take: the camera never leaves the hub; no faces, no hands; every diagram on the boomerang or the grass",
  risk: "the hero never leaves frame centre for 60 s, and the payoff is a circle that doesn't grow; the record holder is named but never shown",
  cut: "beats: the history of hunting boomerangs, the left-for-right-handers curve, the catch; facts: the 427.2 m 'no tail' record (a different category), spin rates; comparisons: two football pitches (stock); lines: 'it's basically a wing', a 'try it yourself' ask, the formula read aloud",
  signature: "the meter that comes back: 0 to 238 and back to 0 as the boomerang crosses the line it left",
};

export const CHARACTER = {
  take: "a boomerang ignores how hard you throw it; its circle was settled the day it was built",
  delight: "the radius formula has no throw speed in it at all (Hunt, Cambridge), so the record is a carpentry record as much as a throwing one",
  joke: "b1 thrown as hard as they could, coming home; b3 mine never came back once; b6 it just doesn't bother; b9-b10 her bet broken by the sums; b15 didn't out-throw physics",
  after: "b14: 'That far out, the thrower's a dot, and it still came home.' (her reaction, never the number read back)",
  bit: "none this film; b16 follow line is her nerd confession about the notes",
};

// No measured voice yet: lines are estimated at wps until the voiceover dry run writes audio/voice-durations.js
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.0 };

export default {
  title: "why does a boomerang come back?",
  bpm: 112,
  voice: VOICE,
  question: "why does a boomerang come back?",
  follow: { arm: "line", line: "I read his notes twice. For fun." },
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: spring-grass green (Kloten, May); warm umber ink shadows; kept: the wood's varnish amber
  grade: { hue: 105, pull: 0.1, keep: [30], keepWidth: 24, satCap: 0.95, vibrance: 0.3, gamma: 0.96, shadow: 0.28, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter, the flight's distance out (L9, L13): 0 and 238 are sourced, values in between are the reconstruction's; it climbs on the
    // way out, holds 238 at the turn, and rolls back to 0 as the boomerang crosses the line (the loop)
    label: "metres out", unit: "m", start: 0, decimals: 0,
    segments: [
      { at: "b1+0", over: 20, from: 0, to: 180, ease: "out", label: "metres out" },
      { at: "b11+0", over: 3.2, from: 180, to: 225, ease: "out", label: "metres out" },
      { at: "b13+0", over: 0.4, from: 225, to: 238, ease: "out", label: "metres out" },
      { at: "b14+0.5", over: 9, from: 238, to: 0, ease: "inOut", label: "metres out" },
    ],
    payoffAt: "b13+0.4",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Guinness World Records, farthest long distance boomerang throw (male), Manuel Schütz, Kloten, 1 May 1999; H. Hunt, 'Boomerang theory', Cambridge University Engineering Department. See research/ledger.md.",
  },
  sound: {
    // Sound plan (draft, nothing generated). Music is code-composed (0 credits): an airy, springy pluck groove with a soft whirr pad that
    // rises and falls with the spin; one drop under the guess (b12) so 238 lands in silence; the frame-one bed again at b17 so the loop
    // closes on the same sound. Hits sit on Annika's stressed words; the leak (b17) gets none.
    music: {
      style: "pluck", key: "G", mode: "mixolydian", progression: ["I", "VII", "IV", "I"], seed: 238, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 1 }, { from: "b4", energy: 2 }, { from: "b6", energy: 3 }, { from: "b9", energy: 2 }, { from: "b11", energy: 3 },
        { from: "b13", energy: 0 }, { from: "b14", energy: 2 }, { from: "b16", energy: 1 }, { from: "b17", energy: 1 },
      ],
      hits: [
        { at: "b2", word: "side", kind: "stab" },
        { at: "b6", word: "bother", kind: "impact" },
        { at: "b7", word: "precession", kind: "bass" },
        { at: "b8", word: "you", kind: "impact" },
        { at: "b10", word: "sums", kind: "stab" },
        { at: "b15", word: "boomerang", kind: "bass" },
      ],
      drops: [{ at: "b12", beats: 3, tail: "cut", slam: false }],
    },
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -8 },
      { at: "b1+0.5", file: "transitions/whip-swish-air-t2", level: -10 },  // the gust through the grass
      { at: "b2+0.5", file: "foley/nib-underline-stroke-t1", level: -6 },   // the flat ghost struck through
      { at: "b6+0.4", file: "transitions/whip-pan", level: -10 },           // the ghost tumbles away
      { at: "b10+0.3", file: "foley/nib-underline-stroke-t2", level: -6 },  // the circles snap together
      { at: "b13+0.0", file: "ui/tick-lamp-tink-t1", level: -10 },          // the number's plate
      { at: "b16+0.2", file: "foley/paper-flutter", level: -6 },            // the notes page peels off
      { at: "b17+0.6", file: "foley/tin-pointer-ruler-click-t1", level: -8 }, // crossing the line
    ],
  },
};
