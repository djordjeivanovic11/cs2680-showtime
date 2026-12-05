// "why does a boomerang come back?" (eval-h03). 112 BPM (beat 0.536 s, bar 2.14 s). One throw, the whole minute: the camera rides
// alongside the spinning boomerang from the gate, out over a mown field, round its far point and back over the line; a border collie
// chases it. `*word*` marks the word the music hits. Every claim is in research/ledger.md (L-numbers in the scene notes); R1 is the
// labelled reconstruction (the field, the dog and the in-between meter readings are ours; 0, 50 and 238 are facts).
// No voice has been generated: line lengths are estimated at VOICE.wps until the free dry run measures them.
// Spine: a boomerang looks like the bend brings it back, but a hunting stick is bent too and flies straight, because what returns it
// is a spinning wing: the top arm moves faster through the air than the bottom, lifts harder, and on a spinning thing that push
// turns it instead of tipping it, all the way round. The farthest returning throw went 238 m out, in an event where it must come back.
export const BEATS = [
  { id: "b1", beats: 4, plate: ["why does a boomerang", "come *back*?"], say: "This dog has a plan, and the plan is *doomed*.", sayAt: 0.9, reveal: true,
    scene: "frame one (R1): the camera rides beside a spinning plain honey-wood boomerang (two arms, elbow forward) at chest height, its plane tipped up near vertical, arms stepped at 10 fps so each arm reads; it fills the right third, already moving left to right; below and behind, a border collie sprints flat out after it through mown stubble, ears back; far behind, the chalk gate and line (L3) and a tiny thrower, no face, no hands; low morning sun from behind the camera; HUD 'out from the gate, m' 0 beside the square; the meter starts rolling at 0.5 s with the square's pop" },
  { id: "b2", beats: 4, plate: ["the bend does it."],
    scene: "the camera slides along the boomerang to its elbow, the bend big in frame, grain of the wood lit gold; the dog still running below; the plate states the field's belief as a claim, set up to be broken next beat (the line from b1 finishes here)" },
  { id: "b3", beats: 7, plate: ["this one's bent *too*."], say: "That's a hunting stick: same bend, flies dead *straight*.", sayAt: 0.1, reveal: true,
    scene: "the wrong idea broken by a picture (L4): from the right, a heavier, flatter throwing stick with the same bend whips past in the next lane, spinning flat and flying dead straight, out of frame; ours banks gently left; the dog's head snaps between them" },
  { id: "b4", beats: 5, plate: ["each arm: a *wing*."], say: "Tipped up, not flat, so its lift pushes *sideways*.", sayAt: 0.1, reveal: true,
    scene: "no freeze: the camera dips to one arm as it passes; for 1 s a dithered cut-away of the arm shows its section, flat underneath, rounded on top, like a little aeroplane wing (L5); then back to the ride-along; 'not flat' shown by the boomerang's near-upright plane against the horizon (L6); 'sideways' is ours (L9), voice only" },
  { id: "b5", beats: 7, plate: ["top arm: *faster*."], say: "Up top, the spin adds to the throw. Down here, it *subtracts*.", sayAt: 0.1, reveal: true,
    scene: "the core picture (L7): the camera holds level with the hub; air streaks peel off the arms: the arm at the top of the spin trails long bright streaks (forward plus spin), the arm at the bottom short faint ones (spin against forward); the streaks are the only new thing; 'up top' and 'down here' point at them" },
  { id: "b6", beats: 5, plate: ["more *lift* up top."], say: "That's a push, trying to tip it *over*.", sayAt: 0.1, reveal: true,
    scene: "a warm glow gathers on the top half (more lift, L7); a ghost outline of the boomerang starts to topple over, as if it would fall flat; music holds a suspended chord" },
  { id: "b7", beats: 5, plate: [], say: "But spinning things don't tip. They *turn*.", sayAt: 0.3, turn: true,
    scene: "TURN 1 (L8): the ghost topple fades; instead the real boomerang swings its leading edge left and the whole flight path bends; the camera, riding alongside, swings with it, so the field and the far tree line wheel across the frame; below, the dog overshoots, skids in the stubble and turns (the hero's reaction, a skid sound on 'turn')" },
  { id: "b8", beats: 6, plate: ["gyroscopic *precession*"], say: "Annika, hi, and yes, I say that one at *parties*.", sayAt: 0.2, reveal: true,
    scene: "the name, once, after the picture showed it (L8): the boomerang keeps banking; a thin chalk arc draws itself on the grass below, tracing the path so far; Annika's hello rides this change (late, fused with the nerd word; her opener 'Annika, hi', shape: nerd confession)" },
  { id: "b9", beats: 6, plate: ["it never stops *turning*."], say: "Little push, little turn, every spin, all the way *round*.", sayAt: 0.1, reveal: true,
    scene: "the camera rises a little so the chalk arc reads as the start of a circle; each spin pulses the top-arm glow once and the arc grows a notch, in rhythm with the music; the gate is now far off, tiny" },
  { id: "b10", beats: 6, plate: ["how far out", "before it *turns*?"], say: "Fifty metres is the legal minimum. Your *guess*?", sayAt: 0.2, reveal: true,
    scene: "THE GUESS (L3): the camera climbs high above the boomerang; three chalk lines draw themselves across the field ahead, tagged '50 m', '120 m', '238 m' (options drawn, the viewer has a basis: the legal minimum); the meter's digits blank to '???'; the boomerang still heading out past the first line" },
  { id: "b11", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; the boomerang crosses the 120 m line and keeps going, slowing; the music cuts out under it so the number slams in" },
  { id: "b12", beats: 6, plate: ["*238* m out."], src: "guinness world records, 1999",
    scene: "THE NUMBER (L1, L3): the boomerang reaches its farthest point exactly over the '238 m' chalk line and hangs there, still spinning; the meter snaps to 238 'out from the gate, m' and the square hops with the 'Whaaaat?'; the voice rests; the 120 m line is far behind it" },
  { id: "b13", beats: 5, plate: [], say: "I'd have said sixty and felt *brave*.", sayAt: 0.1,
    scene: "her reaction (a bet she'd lose, never the number read back): the boomerang begins its swing home; muted it needs its own event: the '50 m' tag in the distance flips to '60?' in chalk and gets crossed out by one stroke" },
  { id: "b14", beats: 7, plate: ["and it *came back*."], say: "Manuel Schütz, 1999, and a throw that doesn't return doesn't *count*.", sayAt: 0.2, turn: true,
    scene: "TURN 2 (L1, L2, L3): the camera comes round with the boomerang so the gate and the 40 m line appear ahead, small; 'kloten, 1 may 1999' chalked beside the 238 m line as it falls behind; the dog, far off, sits up" },
  { id: "b15", beats: 8, plate: ["faster top.", "*spin* turns it."], say: "The faster top arm lifts harder, and the spin bends that push into a *circle*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L7, L8): the camera pulls up so the whole chalk circle reads at once, the boomerang two-thirds round it, the long top streaks and the glow still on; the meter counts down as it comes home" },
  { id: "b16", beats: 7, plate: [], src: "dublin university magazine, 1838", say: "Somebody explained this right in 1838, unsigned. Then we forgot for a *century*.", sayAt: 0.1, follow: true,
    scene: "the nerd footnote (L11): the boomerang skims low over the stubble; a pale paper page lies pressed in the grass, 'dublin university magazine, 1838' legible at phone size, its corner lifting in the boomerang's wake; the camera doesn't stop for it" },
  { id: "b17", beats: 6, plate: [], say: "The dog's worked it out. Smartest one on the *field*.", sayAt: 0.1, reveal: true,
    scene: "the hero's payoff (R1): the dog is sitting at the gate, facing the incoming boomerang, tail sweeping the chalk; the camera rides in toward it" },
  { id: "b18", beats: 5, plate: [], say: "You throw it away, and it comes *home*.", sayAt: 0.1, leak: true,
    scene: "the leak (plain, no joke) and the seam: the boomerang crosses back over the line (L3) low and still spinning; the dog launches after it again, so the composition becomes frame one (boomerang right third at chest height, dog sprinting below, gate behind); the arm phase matches frame 0; last frame = frame 0 within 6/255" },
  { id: "b19", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats (hook test), each from a different lens; BEATS[0] is o1.
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["why does a boomerang", "come *back*?"], say: "This dog has a plan, and the plan is *doomed*.", sayAt: 0.9,
    scene: "CHASE (chosen): riding alongside the spinning boomerang, a collie sprinting below, the gate behind" },
  { id: "o2", beats: 4, plate: ["*238* m out.", "and back?"], say: "Somebody threw this farther than two football pitches, on purpose, to get it *back*.", sayAt: 0.9,
    scene: "NUMBER FIRST: from high above, a tiny boomerang hanging at the far chalk line, the gate a dot behind (ours: 238 m against a 105 m pitch)" },
  { id: "o3", beats: 4, plate: ["same bend.", "only one *returns*."], say: "Two sticks, same shape, and one of them is never coming *home*.", sayAt: 0.9,
    scene: "SIDE BY SIDE: the throwing stick and the boomerang leave the gate together, then split" },
  { id: "o4", beats: 4, plate: ["top arm: *faster*."], say: "Watch the streaks: the top's flying faster than the *bottom*.", sayAt: 0.9,
    scene: "DETAIL NOBODY SHOWS: a close ride on the hub, long streaks on top, short on the bottom" },
  { id: "o5", beats: 4, plate: ["a stick that", "plays fetch *alone*"], say: "Dogs hate this toy, and honestly, I get *why*.", sayAt: 0.9,
    scene: "THE DOG'S VIEW: low at collie height, the boomerang passing overhead and away" },
  { id: "o6", beats: 4, plate: ["it only counts", "if it *returns*."], say: "The one sport where the longest throw has to come *back*.", sayAt: 0.9,
    scene: "THE RULE: the chalk gate and 40 m line from ground level, a boomerang whirring away up the field" },
  { id: "o7", beats: 4, plate: ["explained in *1838*.", "forgotten."], say: "Somebody cracked this before the telephone, and nobody *listened*.", sayAt: 0.9,
    scene: "THE FOOTNOTE: a pressed magazine page in the grass, a boomerang's shadow crossing it twice" },
  { id: "o8", beats: 4, plate: ["it's *turning*.", "not falling."], say: "Push a spinning thing and it swerves; that's the whole *trick*.", sayAt: 0.9,
    scene: "PHYSICS SHOWN: the ghost topple and the real swerve overlaid on one boomerang mid-flight" },
];

export const CHOICES = {
  default: "a person in a park throws a boomerang in slow motion; arrows labelled 'lift' and 'gyroscope'; 'it's the shape!'; a wobbly animated circle diagram; ends on the catch with a hand",
  collision: "the record for throwing something farthest away / in the one event where it must come home; and a bend everyone credits / a hunting stick with the same bend that flies straight",
  ours: "one unbroken throw: the camera is the boomerang's wingman from the gate to its far point and back over the line, the meter counting out to 238 and home to 0, with the mechanism drawn as air streaks and a chalk circle on the grass; the turn shown as a ghost that tries to topple and a real one that swerves",
  constraint: "one throw, no cuts until the close; no hands on screen (the throw is before frame one and the rules need no catch, L3)",
  risk: "the hero is a wooden stick, and the best laugh belongs to a dog we made up (labelled reconstruction, R1); the number is a sports record, not a physics constant",
  cut: "beats: a separate 'it's an aerofoil' cross-section beat (folded into b4), the catch, the oldest boomerang (Obłazowa Cave), Hess's thesis (to the caption); lines: 'Everyone blames the bend' (read the plate), 'Pick your line' (a dare that hid the legal minimum), 'I say it at parties' as a plain hello; facts: spin rate, 15 degrees, circle size vs throw speed (unverified)",
  signature: "the dog that loses the chase, works it out and waits at the gate; 'Annika, hi, and yes, I say that one at parties.'",
};

export const CHARACTER = {
  take: "the bend everyone credits does nothing on its own: it's a spinning wing turning its own push sideways, worked out in 1838 and forgotten for a century",
  delight: "the 1838 Dublin University Magazine piece, unsigned and forgotten; and Manuel Schütz's 238 m throw that only counted because it came back",
  joke: "b1 the dog's doomed plan; b8 saying 'gyroscopic precession' at parties; b13 'sixty and felt brave' (her lost bet); b14 a throw that doesn't return doesn't count; b17 smartest one on the field",
  after: "b13: 'I'd have said sixty and felt brave.' (a bet she'd lose, after the hop's silence)",
  bit: "the insider word, once with relish: 'gyroscopic precession' (b8); b18 'You throw it away, and it comes home.' is the plain leak: never add a joke to it",
};

const VOICE = { lead: 0.12, gap: 0.12, wps: 3.2 };

export default {
  title: "why does a boomerang come back?",
  bpm: 112,
  voice: VOICE,
  question: "why does a boomerang come back?",
  follow: { arm: "line", line: "Somebody explained this right in 1838, unsigned. Then we forgot for a century." },
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: cut-grass chartreuse in low morning sun; umber shadows; the boomerang's honey wood and the collie's black and
  // white are the kept accents; vermilion only on the square
  grade: { hue: 84, pull: 0.1, keep: [32], keepWidth: 20, satCap: 0.95, vibrance: 0.3, gamma: 0.96, shadow: 0.28, shadowEnd: 0.22, lift: 0.05 },
  beats: BEATS,
  meter: {
    // distance out from the gate, metres (L3 defines it: gate to the farthest point). In-between readings are the reconstruction
    // (R1); only 0, the 50 m legal minimum and 238 (L1) are facts. Blank during the guess, 238 at the hop, home to 0 for the loop.
    label: "out from the gate, m", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1+0.5", over: 24.0, from: 0, to: 150, ease: "out" },
      { at: "b10+0.4", over: 0.01, from: 150, to: 150, text: "???" },
      { at: "b12+0.1", over: 0.01, from: 238, to: 238, label: "out from the gate, m" },
      { at: "b13+1.0", over: 15.0, from: 238, to: 0, ease: "inOut" },
    ],
    payoffAt: "b12+0.1",
  },
  cover: { at: 1.4 },
  publish: {
    source: "Guinness World Records, farthest long distance boomerang throw (male), Manuel Schütz, Kloten, 1 May 1999; USBA long distance rules; HyperPhysics (R. Nave); Penn State News, 2008 (M. Maughmer); Australian Museum. See research/ledger.md.",
  },
  sound: {
    // Plan only (no credits): code-composed music from frame one, a light airy groove with a whirring shaker that tracks the spin.
    // Two drops: b7's suspended chord resolving on the swerve, and the cut under b11 so the number lands in silence. Hits on the
    // stressed words; 'home' (b18, the leak) gets none. Effects at the sound stage: the boomerang's whup (Doppler on each pass), the
    // collie's collar jingle and the skid in b7, a chalk scratch for each line, paper flutter in b16.
    music: {
      style: "airy", key: "D", mode: "mixolydian", seed: 238, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 2 }, { from: "b5", energy: 3 }, { from: "b7", energy: 2 }, { from: "b10", energy: 3 },
        { from: "b12", energy: 0 }, { from: "b13", energy: 1 }, { from: "b14", energy: 3 }, { from: "b16", energy: 2 }, { from: "b18", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "doomed", kind: "stab", level: -4 },
        { at: "b3", word: "straight", kind: "bass" },
        { at: "b7", word: "turn", kind: "impact" },
        { at: "b8", word: "parties", kind: "stab" },
        { at: "b14", word: "count", kind: "impact" },
        { at: "b15", word: "circle", kind: "bass" },
        { at: "b17", word: "field", kind: "stab" },
      ],
      drops: [
        { at: "b11", beats: 3, tail: "cut", slam: false },
      ],
    },
  },
};
