// "why does a boomerang come back?" 112 BPM. Annika tells the minute at the D-061 pace (about 3.6 words a second, tuned on the
// free dry run); `*word*` marks the word the music hits. Words on screen are keys only (the question, the live number, a few
// labels). Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic on ledger numbers.
// Constraint (brief): the boomerang is the only thing that moves; no thrower, no hands, no face; the throw and the catch happen off
// frame. The hero is a four-arm cross boomerang because Hunt's 1.41 (L7) is derived for that shape.
// Route: frame one is the cross boomerang side-on in slow motion over a dew-wet oval at first light, its ochre-painted tip trailing
// mist that curls into small backward loops at the bottom of each turn, the meter rolling 2.41 -> -0.41 (ours, L8); "one end
// already is." joins the question at about 2.1 s; her hello bets on the bend and the four arms break the bet; thrown standing up;
// each arm a wing; turn 1 (lift pulls it sideways round a bend); top arm faster, more lift on top; it should tip, it swerves
// (Hunt: "in fact a gyroscope"); the guess (spin vs flight); 1.41 in silence, the square hops; her reaction (the bottom arm really is
// going backwards); the answer; turn 2 (throw harder, same circle, sooner); boomerang and air set the size; 1838, unsigned; the
// follow line; it comes home into frame one.
// Spine: a boomerang looks aimed to come home, but it's a spinning wing thrown on its side whose arms whirl 1.41 times faster than it
// flies, so the top arm meets far more air than the bottom (which goes backwards); the extra lift on top twists it, and a spinning
// thing that's twisted swerves instead of tipping, so it steers round a circle whose size doesn't care how hard you throw.
export const BEATS = [
  { id: "b1", beats: 4, plate: ["a *boomerang* arm,", "going backwards?"], say: "And that's mid-flight, still on its way *out*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L7, L8): side-on, slow motion, the pale-wood four-arm cross boomerang crosses left to right at mid-frame, spinning (about 1 rev per 1.5 s on screen), one tip painted ochre; behind it a dew-wet mown oval and a eucalyptus line in sage first light, low mist. The painted tip leaves a mist trail that is long and straight over the top of each turn and curls into a small backward loop at the bottom (the trail is the true path of a tip spinning 1.41x faster than the hub flies). Frame one: the painted tip at the top, meter 2.41 beside the square; the camera tracks the hub (locked to its centre, the oval sliding past); no thrower, no hands" },
  { id: "b2", beats: 4, plate: ["and it still comes *back*?"],
    scene: "the hook's second plate at about 2.1 s (the title question, turned), landing as the painted tip reaches the bottom and the meter crosses 0 to -0.41 (ours, L8): the trail draws its first full backward loop; a mist puff blows backward off the tip (the transient)" },
  { id: "b3", beats: 6, plate: ["four *arms*"], say: "I'm Annika. I'd have bet on the curve. It's a plus *sign*.", sayAt: 0.1,
    scene: "the camera eases out and round to face the boomerang square-on for one turn so the cross reads as a plus sign (L7: Hunt's case is cross-shaped); a faint banana-shaped boomerang silhouette (the bet) is drawn in mist beside it and blows away; the field wheels behind" },
  { id: "b4", beats: 5, plate: ["not like a *frisbee*"], say: "You throw it standing up, like a *wheel*.", sayAt: 0.1, reveal: true,
    scene: "front-on, low: the boomerang stands nearly upright, spinning like a wheel coming at us, a slight lean; a ghost frisbee lies flat beside it for the contrast and fades (L4: Hunt draws it upright; the frisbee is ours, shape only, no claim about flat throws)" },
  { id: "b5", beats: 5, plate: ["air over an arm:", "*lift*"], say: "Each arm is shaped like a little *wing*.", sayAt: 0.1, reveal: true,
    scene: "a slow push into one arm in cross-section (SDF 3D): the arm's airfoil edge, mist streaming over it and bending down off the trailing edge, a soft pressure glow on one face (L3); the plate names what the bending air makes" },
  { id: "b6", beats: 6, plate: ["a wing on its *side*"], say: "So the lift doesn't hold it up. It pulls it round a *bend*.", sayAt: 0.1, turn: true,
    scene: "TURN 1 (L4): the camera cranes up to straight overhead; the upright boomerang is a thin line on the wet grass below; one lift arrow drawn in dew points sideways, toward a centre point; the path the boomerang leaves in the dew bends into an arc around that point (Hunt: F is the centripetal force, F = mV2/R)" },
  { id: "b7", beats: 6, plate: ["top arm: *faster*"], say: "The top arm whirls forward with the throw, the bottom back against *it*.", sayAt: 0.1, reveal: true,
    scene: "back to side-on, frozen for a beat at the moment one arm points straight up and one straight down: chalked onto them in Hunt's own notation, 'V+aω' on the top arm and 'V−aω' on the bottom (L2, the specific from the source); two mist speed streaks, the top one long, the bottom one short and pointing back; then the spin resumes" },
  { id: "b8", beats: 5, plate: ["more speed,", "more *lift*"], say: "So the top gets shoved harder than the *bottom*.", sayAt: 0.1, reveal: true,
    scene: "two lift arrows grow off the top and bottom arm tips, the top one big, the bottom one small (L3, Hunt's 'big lift force / little lift force' figure, redrawn as ours)" },
  { id: "b9", beats: 4, plate: ["it should tip *over*."], say: "A shove like that should tip it *over*.", sayAt: 0.1,
    scene: "a ghost of the boomerang starts to roll over sideways and fall toward the grass (what a non-spinning wing would do) (L5)" },
  { id: "b10", beats: 6, plate: ["spinning, it *swerves*"], say: "Cambridge's Hugh Hunt: it is in fact a *gyroscope*.", sayAt: 0.1, reveal: true,
    scene: "the ghost dissolves; the real, spinning boomerang does not tip but swings its heading round, nose turning into the curve, staying tangent to its arc (L1, L5: precession matched to the circle, eq. 3); the camera rides beside it as it swerves; the quote is Hunt's words (L1)" },
  { id: "b11", beats: 6, plate: ["arms spin vs", "it *flies*?"], say: "How fast do the arms whirl, next to its flight? Half? *Double*?", sayAt: 0.1, reveal: true,
    scene: "the guess (L7, L14 'flick-of-the-wrist'): side-on again; three mist tags swing in on the painted tip's trail, '½×', '1×', '2×' (the options, drawn); the meter label switches to 'spin ÷ flight' with '?'" },
  { id: "b12", beats: 3, plate: [],
    scene: "the held look: no plate; slow push-in on the hub; the music cuts out under the end of the question so the number lands in silence" },
  { id: "b13", beats: 6, plate: ["arms spin *1.41*×", "faster than it flies"], src: "hugh hunt, cambridge, 2001",
    scene: "THE NUMBER (L7): the three tags blow away; a fourth, '1.41×', snaps onto the painted tip; the meter lands 1.41 under 'spin ÷ flight' and the square hops; the voice rests; the boomerang turns once, slowly, the backward loop drawing itself again in the trail" },
  { id: "b14", beats: 5, plate: [], say: "Oh. So the bottom arm really is reversing, the whole *flight*.", sayAt: 0.2, reveal: true,
    scene: "her reaction (arithmetic, ours, L8): the meter label flips back to 'tip speed, ×flight' and rolls to -0.41 as the painted tip reaches the bottom; the backward loop in the trail glows once; it pays frame one's hook" },
  { id: "b15", beats: 6, plate: ["a spinning wing", "steers itself *home*"], say: "It comes back because the top arm lifts harder, and spinning, it swerves instead of *tipping*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L3, L5), the share line on screen: overhead again, the full dew circle drawn in one sweep as the boomerang rounds the far side and heads back toward the empty spot where the throw began (no thrower, a single dew footprint pair marks it)" },
  { id: "b16", beats: 6, plate: ["throw it *harder*:", "same circle."], say: "My favourite bit, on paper at least: it just comes back *sooner*.", sayAt: 0.1, turn: true,
    scene: "TURN 2 (L6, L9; hedge L10): overhead; three ghost boomerangs launch from the footprints at once, mist streaks short, medium and long (soft, medium, hard throws); all three trace the SAME circle in the dew, the hard one lapping first" },
  { id: "b17", beats: 5, plate: ["boomerang and air", "set the *size*"], say: "Your arm doesn't get a *vote*.", sayAt: 0.3, reveal: true,
    scene: "(L6: R = 4J / (ρ C_L π a4), no V, no ω): the circle stays put while the camera drops back to the hub; the dew circle's edge glints once" },
  { id: "b18", beats: 5, plate: ["first explained:", "*1838*"], src: "australian museum", say: "Someone got this right in a Dublin magazine, and didn't *sign* it.", sayAt: 0.1, reveal: true,
    scene: "(L11): a drawn magazine page blows across the oval on the boomerang's wake, masthead 'dublin university magazine, 1838', its column drawn as unreadable lines, the byline space visibly blank; the boomerang's trail passes through the blank space (reconstruction, no facsimile text)" },
  { id: "b19", beats: 3, plate: [], say: "I'm here for the unsigned *ones*.", sayAt: 0.1, follow: true,
    scene: "the follow line: the page folds itself into the mist and is gone; the boomerang alone, coming in low over the wet grass" },
  { id: "b20", beats: 5, plate: [], say: "Thrown away, and it finds its own way *home*.", sayAt: 0.1, leak: true,
    scene: "the leak (plain, no joke) and the seam: side-on, the camera settles back to frame one's framing as the boomerang passes left to right again, painted tip rising to the top; the meter rolls -0.41 -> 2.41; the trail's first loop is not yet drawn so b1's loop replays as new; last frame = frame 0 within 6/255" },
  { id: "b21", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats from different angles (hook_check.py); BEATS[0] is o1. Muted first-3-s test still to run: o1 vs o2 vs o6.
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["a *boomerang* arm,", "going backwards?"], say: "And that's mid-flight, still on its way *out*.", sayAt: 1.0,
    scene: "REVERSAL SHOWN (chosen): side-on slow motion, the painted tip's trail curling into backward loops, the meter rolling to -0.41" },
  { id: "o2", beats: 6, plate: ["throw it *harder*.", "same circle?"], say: "Soft, medium, hard. Watch where all three end up.", sayAt: 1.0,
    scene: "THE VIEWER'S ARM (absurd consequence): overhead on the dew, three boomerangs leave one pair of footprints at once and trace one circle" },
  { id: "o3", beats: 6, plate: ["explained in *1838*.", "nobody signed it."], say: "The first person to crack this never put their name on it.", sayAt: 1.0,
    scene: "THE REAL PERSON (absent): a blank byline on a drawn 1838 magazine column, a boomerang trail passing through it" },
  { id: "o4", beats: 6, plate: ["the world from", "a *boomerang*"], say: "Ride along. The field's about to turn round.", sayAt: 1.0,
    scene: "THE OBJECT'S VIEW: camera on the hub, the oval and the eucalyptus wheeling round and round as the flight path bends" },
  { id: "o5", beats: 6, plate: ["top arm *2.41*×,", "bottom arm minus?"], say: "Same boomerang, same moment, two very different speeds.", sayAt: 1.0,
    scene: "THE DETAIL NOBODY SHOWS: a frozen frame, Hunt's 'V+aω' and 'V−aω' chalked on the two arms, two speed streaks pointing opposite ways" },
  { id: "o6", beats: 6, plate: ["spin vs flight:", "*½*×, 1× or 2×?"], say: "Get this wrong and it just falls in the grass.", sayAt: 1.0,
    scene: "NUMBER CHOICE: three mist tags hanging over the wet oval, the boomerang spinning through them" },
];

export const CHOICES = {
  default: "a sunny park or outback, a person throws a banana-shaped boomerang and catches it; arrows for lift and 'gyroscopic precession'; 'it's like a wing'; a spinning top to explain precession; ends on the catch",
  collision: "a thing flying forward / one end of it flying backwards the whole time; and a throw you control / a circle your arm can't change",
  ours: "the bottom tip's backward motion as the hook, drawn as the true looping trail of a tip spinning 1.41x faster than the hub flies, with a minus sign on the live meter; a four-arm cross instead of the banana, because that is the shape the number is derived for; picked over the object's-view ride (o4: dizzying at phone size) and the 1838 byline (o3: the history before the mechanism)",
  constraint: "the boomerang is the only thing that moves: no thrower, no hands, no face; the throw and the catch happen off frame",
  risk: "the hero is not the boomerang people picture (a plus sign, not a banana), and Annika's hello is a bet that the film breaks two seconds later",
  cut: "beats: the spinning-top precession demo, the hunting-vs-returning boomerang beat, the Obłazowa mammoth-tusk boomerang (L13), Hess's 1968 field tests (L12), a separate 'precession' naming beat; lines: 'the bend isn't the trick, the spin is' (said the plate), 'basically a frisbee with ambitions', a second Hunt quote; figures: 2.41 as a held plate (left to the meter), the radius formula on screen",
  signature: "the painted tip drawing little backward loops in the dew mist while the meter reads minus; 'Your arm doesn't get a vote.'",
};

export const CHARACTER = {
  take: "half the magic is that one end of a boomerang flies backwards the whole time, and the other half is that your arm has no say in where it goes",
  delight: "Hunt's one page from Cambridge with V+aω chalked on the arms, and an 1838 magazine author who got it right and didn't sign it",
  joke: "b1 an arm going backwards while the boomerang is still on its way out; b3 the bet on the curve vs a plus sign; b14 'Oh.' then the bottom arm really is reversing, the whole flight; b17 your arm doesn't get a vote; b19 here for the unsigned ones",
  after: "b14: a small 'Oh.', then arithmetic on the number, 'So the bottom arm really is reversing, the whole flight.' (pays the b1-b2 hook)",
  bit: "the counter: names who worked it out (Hugh Hunt at Cambridge, b10) and the one who didn't sign (b18)",
};

// No voice yet: line lengths are estimated from words (wps) until the dry run measures them (voiceover skill, owner's yes first).
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6, speed: 1.12 };

export default {
  title: "why does a boomerang come back?",
  bpm: 112,
  voice: VOICE,
  question: "why does a boomerang come back?",
  follow: { arm: "line", line: "I'm here for the unsigned ones." },
  close: { closeDur: 1.07, scale: 0.26 },
  // one dominant hue: eucalyptus sage (dew at first light); warm umber ink shadows; kept: the ochre painted tip
  grade: { hue: 140, pull: 0.1, keep: [35], keepWidth: 22, satCap: 0.9, vibrance: 0.3, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // the painted tip's speed through the air in flight speeds (ours from Hunt eq. 8, L8): 2.41 at the top, -0.41 at the bottom;
    // then the spin ratio itself, 1.41 (L7), the film's one exact number; back to the tip for the reaction and the loop.
    label: "tip speed, ×flight", unit: "", start: 2.41, decimals: 2,
    segments: [
      { at: "b1+0.6", over: 1.5, from: 2.41, to: -0.41, ease: "inOut", label: "tip speed, ×flight", decimals: 2 },
      { at: "b11+0.4", over: 0.01, from: 1.41, to: 1.41, label: "spin ÷ flight", decimals: 2, text: "?" },
      { at: "b13+0.4", over: 0.01, from: 1.41, to: 1.41, label: "spin ÷ flight", decimals: 2 },
      { at: "b14+0.6", over: 0.8, from: 2.41, to: -0.41, ease: "inOut", label: "tip speed, ×flight", decimals: 2 },
      { at: "b20+0.8", over: 1.2, from: -0.41, to: 2.41, ease: "inOut", label: "tip speed, ×flight", decimals: 2 },
    ],
    payoffAt: "b13+0.4",
  },
  cover: { at: 1.9 },
  publish: {
    source: "Hugh Hunt, 'Boomerang Theory', Department of Engineering, University of Cambridge, July 2001 (eq. 7, eq. 8); Australian Museum, 'Why a boomerang flies' (S. Florek, 2023). See research/ledger.md.",
    instagram: { caption: "why does a boomerang come back?\nit's a spinning wing thrown on its side. in hugh hunt's model, the arms of a four-arm boomerang spin 1.41 times faster than it flies, so the top arm gets far more lift than the bottom one, which is actually moving backwards. that uneven push makes it swerve instead of tipping, all the way round a circle. and in the simple model, throwing harder doesn't make the circle bigger.\nsource: hugh hunt, cambridge, 2001", hashtags: ["boomerang", "physics", "science", "aerodynamics"] },
    tiktok: { caption: "why does a boomerang come back? the arms spin 1.41 times faster than it flies, so the bottom arm moves backwards. source: hugh hunt, cambridge, 2001", hashtags: ["boomerang", "physics", "learnontiktok", "science"] },
    youtube: { title: "why does a boomerang come back?", description: "why does a boomerang come back? it's a spinning wing thrown on its side. the top arm moves through the air faster than the bottom, gets more lift, and the twist makes the spinning boomerang swerve instead of tip, round a circle. in hugh hunt's model a four-arm boomerang's tips spin 1.41 times faster than it flies, so the bottom tip is moving backwards, and the circle's size doesn't depend on how hard you throw.\nsource: hugh hunt, 'boomerang theory', university of cambridge, 2001; australian museum.", hashtags: ["boomerang", "physics"] },
  },
  sound: {
    // Plan only; nothing generated. Code-composed music (0 credits): a light airy pulse over the dew (b1-b2), a plucky build through
    // the mechanism (b3-b10, an impact on turn 1), tension under the guess (b11), a hard cut so 1.41 lands in silence (b12), pad only
    // under the number, the groove back for the answer (b15), a lift for turn 2 (b16), then frame one's bed again (b20-b21) so the
    // loop closes on the same sound. One drop (b12). Hits sit on Annika's stressed words; the leak (b20) gets none.
    music: {
      style: "pluck", key: "G", mode: "mixolydian", progression: ["I", "VII", "IV", "I"], seed: 1838, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 1 }, { from: "b3", energy: 2 }, { from: "b6", energy: 3 }, { from: "b9", energy: 2 }, { from: "b11", energy: 2 },
        { from: "b13", energy: 0 }, { from: "b14", energy: 1 }, { from: "b15", energy: 3 }, { from: "b16", energy: 4 }, { from: "b18", energy: 2 },
        { from: "b20", energy: 1 },
      ],
      hits: [
        { at: "b1", word: "out", kind: "stab", level: -4 },
        { at: "b3", word: "sign", kind: "bass" },
        { at: "b6", word: "bend", kind: "impact" },
        { at: "b10", word: "gyroscope", kind: "stab" },
        { at: "b14", word: "flight", kind: "bass" },
        { at: "b15", word: "tipping", kind: "impact" },
        { at: "b16", word: "sooner", kind: "impact" },
        { at: "b17", word: "vote", kind: "stab" },
      ],
      drops: [{ at: "b12", beats: 3, tail: "cut", slam: false }],
    },
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -8 },
      { at: "b2+0.0", file: "transitions/whip-swish-air-t2", level: -8 },  // the mist puff off the backward tip
      { at: "b6+0.0", file: "transitions/soft-push-swell", level: -10 },   // crane to overhead
      { at: "b13+0.4", file: "ui/soft-blip", level: -10 },
      { at: "b16+0.0", file: "transitions/whip-swish-air-t2", level: -6 }, // three throws at once
      { at: "b18+0.1", file: "foley/paper-flutter", level: -6 },           // the 1838 page
    ],
  },
};
