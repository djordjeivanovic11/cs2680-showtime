// "why do onions make you cry?": the beat sheet (share-first cut, D-063). 112 BPM. Annika tells it fast (voice.speed 1.12 + tempo,
// tuned on the free dry run to 3.2-3.7 words a second); `*word*` marks the word the music hits. Words on screen are keys only (the
// question, a few labels, the number with its source, the share line). Every claim is in research/ledger.md (L-numbers in scene notes).
// Constraint: the camera is your eye. One continuous path: eye to board, into the cut, then up the rising gas and back into the eye.
// No people, no hands (the knife enters from off-frame top), no lab coats; the onion is the only face.
// Route: frame one is a whole golden onion on a pine board, a knife edge resting on its skin, the onion's face unbothered, the stopwatch
// at 0.00 "since the cut"; at 0.5 s the knife bites and the stopwatch starts; "no tear gas in it" by 2 s (the reversal, L1); into the
// cut: two rooms in each cell, the knife bursts the sac (L1), the first enzyme's cut (L2), "everyone thought that was it" (L3), turn 1:
// a second enzyme, found by a curry company in 2002 (L3-L5), the Ig Nobel (L6); the gas rises to your eye (L7), the nerves order tears
// (L8), the answer (not sad, rinsing); her bet (delete the enzyme and it stops tasting of onion), the number (1,544× less tear enzyme,
// L9; the square hops), her reaction (somebody kept the four), turn 2: the would-be tear gas piles up as flavour chemicals (L10), she
// loses the bet; the follow line; the share line while the tear blinks clear and the halves dither back into the whole onion (frame one).
// Spine: onion tears look like onion juice in your eye, but an uncut onion has no tear gas at all, because cutting lets an enzyme meet
// its ingredient and a second enzyme turns the result into a gas the nerves of your eye order washed away.
export const BEATS = [
  { id: "b1", beats: 6, plate: ["this *onion* has", "no tear gas. yet."], say: "So why are you about to *cry*?", sayAt: 1.0, reveal: true,
    scene: "frame one (L1): a knife edge sinks toward a whole golden onion that rolls a quarter turn to face us; your eye level over a scrubbed pine chopping board by a window, morning light raking from the left; the onion fills the lower half, copper skin catching a rim light, its small face calm, eyes half-lidded, unbothered; a knife edge (handle off-frame top) rests on the skin; the stopwatch '0.00 since the cut' beside the square. At 0.5 s the knife bites with a crisp crunch, the stopwatch starts, the onion's eyes open one notch. The camera drifts down a little as the halves part" },
  { id: "b2", beats: 6, plate: [], say: "It builds it when you *cut*.", sayAt: 0.1, turn: true,
    scene: "the onion falls into two halves, rings showing, glistening; a faint leek-green shimmer starts at the cut face (the first 'something is coming'); the onion's face, now split along a ring, narrows its eyes at the lens" },
  { id: "b3", beats: 7, plate: ["two rooms.", "one *wall*."], say: "Each cell keeps an enzyme in a sac, and its ingredient just *outside*.", sayAt: 0.1, reveal: true,
    scene: "a dive into the cut face (L1): the rings resolve into a wall of lit glass cells; push into one: a round inner sac (the vacuole) holding small leek-green enzyme shapes, and amber ingredient specks drifting in the space outside it; a thin bright membrane between them; the light glassy and calm" },
  { id: "b4", beats: 6, plate: [], say: "Your knife bursts the sac, and they meet. Sorry, *onion*.", sayAt: 0.1, reveal: true,
    scene: "the steel edge sweeps through the cell like a wall of light; the sac pops (a wet pop); the enzymes spill out and clamp onto amber specks; a tiny cut to the onion's face outside: one eyebrow up at 'sorry'" },
  { id: "b5", beats: 6, plate: ["one *enzyme*?"], say: "Everyone thought that was the whole trick: one enzyme, and you cry.", sayAt: 0.1, reveal: true,
    scene: "close (L2, L3): each enzyme snips its amber speck, and a small pale molecule (the sulfenic acid, never named) drops free; they pile up and drift; the picture holds as if finished, a textbook-neat diagram moment, too tidy" },
  { id: "b6", beats: 9, plate: ["a *second* enzyme"], say: "Then in 2002, a Japanese curry company's lab found a second one doing the real *work*.", sayAt: 0.1, turn: true,
    scene: "turn 1 (L3, L4, L5): a different enzyme shape, deep emerald, with a notch the others lack, slides in from frame right and snatches the pale molecules, folding each into a small bright one that twitches; a small curry-coloured tag drifts past on the cell floor: 'house foods, 2002' (the specific in the picture)" },
  { id: "b7", beats: 6, plate: ["it won an", "*ig nobel*"], src: "improbable research, 2013", say: "That earned them an Ig Nobel Prize. A real prize, *mostly*.", sayAt: 0.1, reveal: true,
    scene: "(L6) the emerald enzyme, mid-snatch, as a tiny gold medal on a ribbon drops onto it from above and swings; it keeps working with the medal on" },
  { id: "b8", beats: 7, plate: [], say: "It makes a gas, and the gas drifts up. Toward *you*.", sayAt: 0.1, reveal: true,
    scene: "the rise (L7): the camera pulls back out of the cell, out of the cut face, and turns upward to follow the bright molecules as a faint leek-green haze lifting off the halves; it rises past the knife's spine toward the lens; the stopwatch keeps running in the corner" },
  { id: "b9", beats: 9, plate: ["nerves on", "your *eye*"], say: "It hits the nerves on your eye, and they order tears to wash it *off*.", sayAt: 0.1, reveal: true,
    scene: "(L8) the haze reaches the lens (your eye): the frame takes on a glassy curve at its edges, and a fine branching line of warm light (a corneal nerve) flares across the glass where the molecules touch; at 'tears' a cool blue tear wells along the bottom edge of the frame and rises" },
  { id: "b10", beats: 8, plate: ["not sad.", "*rinsing*."], say: "So you cry because cutting lets an onion build a gas, and your eye rinses it away.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER: through the swelling tear the board wobbles, lensed and soft; the tear spills down the left edge, the haze clears with it; the onion halves below, face smug" },
  { id: "b11", beats: 5, plate: ["so switch it *off*?"], say: "What if you deleted that second enzyme? My bet: it stops tasting like *onion*.", sayAt: 0.1, reveal: true,
    scene: "the guess: back down to the board; two onions now side by side, ours and a pale twin with the same face and no shimmer over its cut; a small question tag hangs between them" },
  { id: "b12", beats: 6, plate: ["*1,544*× less", "tear enzyme"], src: "eady et al., plant physiology, 2008",
    scene: "THE NUMBER (L9, L12): the stopwatch flips to the count; the pale twin's cut face gives off almost nothing while ours still hazes; the count climbs 1 to 1,544 and the square hops with 'Whaaaat?'; a small tag on the board, 'nz + japan, 2008'; slow push-in on the twin; the voice rests" },
  { id: "b13", beats: 6, plate: [], say: "Oh, I love that they kept the *four*.", sayAt: 0.3, reveal: true,
    scene: "her reaction, muted-readable: on the count, the last digit '4' glints once on its own; the pale twin onion blinks at it" },
  { id: "b14", beats: 8, plate: ["*more* of the", "flavour chemical"], say: "And I lose: the would-be tear gas becomes onion flavour chemicals *instead*.", sayAt: 0.1, turn: true,
    scene: "turn 2 (L10, L11): inside the twin's cut, a quick dive: no emerald enzyme; the pale molecules pair up into amber flavour molecules that stack higher and higher in the cell; cut back out: the twin looks pleased with itself" },
  { id: "b15", beats: 5, plate: [], say: "I keep a list of thankless enzymes.", sayAt: 0.1, follow: true,
    scene: "the follow line: the emerald enzyme, small, still wearing its medal, drifts up past the lens and gives a tiny bow; the light warms" },
  { id: "b16", beats: 10, plate: ["onions make tear gas", "only once they're *cut*."], say: "Next time, cry with dignity. You're rinsing, not *grieving*.", sayAt: 0.3, reveal: true,
    scene: "the share line and the seam: the twin dithers away; the camera settles back to your eye level; the last tear blinks clear (a soft wipe across the lens); the two halves of our onion Bayer-dither back into one whole onion, knife edge resting on its skin, face calm; the stopwatch resets to 0.00; last frame = frame 0 within 6/255" },
  { id: "b17", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Ten alternative first beats (hook_check.py), each through a different lens; BEATS[0] is the chosen one (o1).
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["this *onion* has", "no tear gas. yet."], say: "So why are you about to *cry*?", sayAt: 1.0, scene: "REVERSAL SHOWN (chosen): a knife sinks toward the whole onion as it rolls to face us, at your eye level, the knife edge on its skin, the stopwatch at 0.00; the knife bites at 0.5 s" },
  { id: "o2", beats: 6, plate: ["this onion is", "*unarmed*"], say: "Give it half a second and a knife, and that changes.", sayAt: 1.0, scene: "THE HERO'S VIEW: low on the board looking up at the onion's calm face, the knife's shadow sliding over it" },
  { id: "o3", beats: 6, plate: ["a *curry* company", "solved onion tears"], say: "A curry company. It took a curry company.", sayAt: 1.0, scene: "THE REAL PERSON (no faces): a curry-coloured tag 'house foods, 2002' lying on a cut onion's rings" },
  { id: "o4", beats: 6, plate: ["your eye,", "*1,544*× safer?"], say: "Somebody switched off the onion's tear enzyme. Nearly all of it.", sayAt: 1.0, scene: "NUMBER FIRST: two onion halves side by side, one hazing green, one clear, the count already rolling" },
  { id: "o5", beats: 6, plate: ["cut an onion.", "count to *one*."], say: "That's about how long it takes the onion to start building.", sayAt: 1.0, scene: "PARTICIPATION: the knife bites, a 1.00 timer on the board, a shimmer starting at the cut (timing not sourced: rejected unless a source is found)" },
  { id: "o6", beats: 6, plate: ["why do *onions*", "fight back?"], say: "It isn't crying you're doing. It's cleaning.", sayAt: 1.0, scene: "THE OBJECT'S VIEW: inside a glass cell, the sac trembling as a wall of steel light approaches" },
  { id: "o7", beats: 6, plate: ["a gas, rising", "toward your *eye*"], say: "Yes, that eye. The one reading this.", sayAt: 1.0, scene: "THE DETAIL NOBODY SHOWS: the haze lifting off the board straight at the lens, glass curving at the frame's edges" },
  { id: "o8", beats: 6, plate: ["the onion's", "*ig nobel* prize"], say: "Real prize. Real onion. Real tears.", sayAt: 1.0, scene: "ABSURD CONSEQUENCE: a tiny gold medal swinging from a halved onion on the board" },
  { id: "o9", beats: 6, plate: ["you're not sad.", "you're *rinsing*."], say: "Your eye's been doing the washing up this whole time.", sayAt: 1.0, scene: "THE VIEWER'S BODY: the frame already lensed by a tear, the board wobbling behind it" },
  { id: "o10", beats: 6, plate: ["onions *without*", "tears exist"], say: "And they ended up tasting more like onion, not less.", sayAt: 1.0, scene: "TURN 2 FIRST: the pale twin onion, cut, with no haze, looking pleased" },
];

export const CHOICES = {
  default: "a hand chopping an onion and a crying cartoon face; a zoom into the cell; 'syn-propanethial-S-oxide' spelled out on screen; 'it turns into sulfuric acid in your eyes'; ends on tips (chill it, use a sharp knife)",
  collision: "an onion with no tear gas in it / an onion that makes you cry in seconds; and a prize-winning enzyme discovered by a curry company / the onion that loses it tastes more like onion",
  ours: "the camera is your eye: one continuous path from the board into the cut and back up the gas into the lens, where a real tear wells over the frame; the 2002 second enzyme as turn 1 (most explanations stop at one enzyme) and the 1,544× silenced onion as turn 2. Picked over the curry-company lens (o3: a person story with no people allowed on screen) and the hero's view (o2: weaker muted)",
  constraint: "the camera is your eye; one continuous path, no cut-aways; no people, no hands, no lab; the onion is the only face; the molecule's name is never on screen",
  risk: "the lens itself cries: the film's own frame blurs and spills a tear at the answer, so the viewer is the hero; and the payoff is an enzyme ratio, not the tears",
  cut: "beats: the sulfuric-acid myth (unsourced), kitchen tips, Sunions and House Foods' Smile Ball (a second, unsourced number), the molecule's name; lines: 'the onion's revenge', 'a two-part glue' (metaphor that would take over), 'for decades' (unsourced), 'I read the paper's methods section' (gimli's page-eighty bit)",
  signature: "a tear welling up over the bottom of the frame as if the screen itself is crying; 'not sad. rinsing.'",
};

export const CHARACTER = {
  take: "the onion isn't armed until you attack it, and the enzyme behind the weapon was found by a curry company and won a prize for being more complicated than anyone thought",
  delight: "the exact figure 1,544, not a round 1,500 ('Somebody kept the four'), and the curry company with an Ig Nobel",
  joke: "b1 'None.'; b4 'Sorry, onion.' (a word to the hero, who raises an eyebrow); b7 'A real prize, mostly.'; b11 her bet; b13 'Somebody kept the four.'; b14 'And I lose'; b16 'rinsing, not grieving'",
  after: "b13: 'Not \"about fifteen hundred\". Somebody kept the four.' (never the number read back; a rest before 'four')",
  bit: "the bet she loses (b11 called, b14 paid); b10 the answer stays plain",
};

// speed 1.12 is the delivery; tempo is the free atempo on top (tuned on the dry run to 3.2-3.7 words a second). No voice generated.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.5, speed: 1.12, tempo: 1.4 };

export default {
  title: "why do onions make you cry?",
  bpm: 112,
  voice: VOICE,
  question: "why do onions make you cry?",
  // the follow test (D-062): one true reason to follow on b15, right after turn 2; fresh, never a retired stock line
  follow: { arm: "line", line: "I keep a list of thankless enzymes." },
  close: { closeDur: 1.07, scale: 0.27 },
  // one dominant hue: leek green; warm ink shadows; kept: the onion's copper skin, the tear's cool blue, the vermilion square
  grade: { hue: 95, pull: 0.1, keep: [28, 205, 8], keepWidth: 26, satCap: 0.95, vibrance: 0.3, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // a stopwatch from the knife's first bite (film time only: no claim about how fast the gas forms, ledger "Not said"); at the number it
    // switches to the silenced onion's tear-enzyme ratio, 1 to 1,544 (L9), and the square hops; at the seam it resets to 0.00.
    label: "since the cut", unit: "s", start: 0, decimals: 2,
    segments: [
      { at: "b1+0.5", over: 39.0, from: 0, to: 39.0, ease: "linear", decimals: 2 },
      { at: "b12+0.2", over: 2.0, from: 1, to: 1544, ease: "out", label: "tear enzyme, × less", unit: "×", decimals: 0 },
      { at: "b16+3.0", over: 0.01, from: 0, to: 0, label: "since the cut", unit: "s", decimals: 2 },
    ],
    payoffAt: "b12+2.2",
  },
  cover: { at: 1.4 },
  publish: {
    source: "Imai et al., Nature 419:685 (2002); Eady et al., Plant Physiology 147:2096-2106 (2008); Ig Nobel Prize in Chemistry 2013 (Improbable Research). See research/ledger.md.",
    instagram: { caption: "why do onions make you cry? an uncut onion has no tear gas in it. cutting bursts the sacs that keep an enzyme apart from its ingredient, and a second enzyme, found in 2002 by scientists at house foods in japan, turns the result into a gas that reaches your eye. the nerves there order tears to wash it off.\nsilence that second enzyme and its activity drops by up to 1,544 times; the leftovers go into onion flavour chemicals instead.\nsource: eady et al., plant physiology, 2008", hashtags: ["onions", "cooking", "science", "chemistry"] },
    tiktok: { caption: "why do onions make you cry? cutting lets an enzyme build a gas your eye washes off. silence the tear enzyme: up to 1,544x less. source: eady et al., plant physiology, 2008", hashtags: ["onions", "cooking", "science", "learnontiktok"] },
    youtube: { title: "why do onions make you cry?", description: "why do onions make you cry? an uncut onion holds no tear gas. cutting bursts the cell sacs that keep the enzyme alliinase apart from its ingredient; a second enzyme, lachrymatory factor synthase (imai et al., nature, 2002; ig nobel prize 2013), turns the result into a gas that irritates the nerves of your eye, which order tears to wash it off. in onions with that enzyme silenced, its activity fell by up to 1,544 times and the sulfur went into flavour compounds instead.\nsource: eady et al., plant physiology 147:2096, 2008.", hashtags: ["onions", "science", "chemistry"] },
  },
  sound: {
    // Sound plan (not generated; code-composed fallback, 0 credits). Arc: a bright, dry kitchen groove from frame one (knife crunch on 0.5 s),
    // glassy and curious inside the cell (b3-b5), a lift for the second enzyme (b6), a tiny fanfare sting for the medal (b7), a rising airy
    // build as the gas climbs (b8), a soft hush at the eye (b9) so the tear lands, the answer on a warm groove (b10), a hard cut under the
    // bet's last word so the number lands in silence (b11 end), pad only under the number (the voice rests), back up for turn 2 and the
    // follow, the frame-one groove again on the seam so the loop closes on the same bar. Two drops only (b9, b11).
    music: {
      style: "pluck", key: "G", mode: "mixolydian", seed: 1544, level: -1, drums: "soft",
      sections: [
        { from: "b1", energy: 3 }, { from: "b3", energy: 2 }, { from: "b6", energy: 3 }, { from: "b8", energy: 4 }, { from: "b9", energy: 1 },
        { from: "b10", energy: 3 }, { from: "b11", energy: 2 }, { from: "b12", energy: 1 }, { from: "b14", energy: 3 }, { from: "b16", energy: 3 }, { from: "b17", energy: 3 },
      ],
      hits: [
        { at: "b1", word: "None", kind: "impact" },
        { at: "b4", word: "onion", kind: "bass" },
        { at: "b6", word: "work", kind: "impact" },
        { at: "b9", word: "off", kind: "bass" },
        { at: "b13", word: "four", kind: "impact" },
        { at: "b14", word: "instead", kind: "impact" },
      ],
      drops: [{ at: "b9+0.2", beats: 2, tail: "duck" }, { at: "b11+2.4", beats: 3, tail: "cut" }],
    },
    sfx: [
      { at: "b1+0.5", file: "foley/knife-crunch", level: -3 },
      { at: "b4+0.4", file: "foley/wet-pop", level: -5 },
      { at: "b6", file: "transitions/whip-swish-air-t1", level: -4 },
      { at: "b7+0.3", file: "ui/enamel-glint-shimmer-t1", level: -6 },
      { at: "b8", file: "transitions/dive-whoosh", level: -2 },
      { at: "b9+2.6", file: "foley/water-droplet", level: -4 },
      { at: "b13+1.4", file: "ui/soft-blip", level: -6 },
      { at: "b16+2.4", file: "transitions/whip-swish-air-t2", level: -5 },
    ],
  },
};
