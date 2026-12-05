// "why do fingers wrinkle in water?" (eval-h01): the beat sheet, the live meter and the sound plan. 104 BPM.
// Annika tells the whole film (15 spoken lines, 154 words, about 3.6 words a second; planned at 60.6 s by beatsheet --check); `*word*` marks the stressed word the
// music hits. On-screen words are keys only: the question, the number, a few 1-3 word labels drawn in scenes. Every claim
// is in research/ledger.md (C-numbers in the scene notes).
// Constraint: no whole hand ever in frame. Fingertips in macro, one forearm and its elbow; the camera is never wider than a
// forearm. Hero: a glass marble with a face (one of the study's 39), on the underdog's side: smooth fingers drop it,
// wrinkled ones hold it.
// Route: frame one is a pruned fingertip under warm bathwater, lit like terrain, the marble hero wedged in a furrow; the
// camera pulls back along the forearm to the elbow, smooth in the same bath (twist 1, by 5 s); the myth struck through
// (not swelling); the 1936 clue (a damaged nerve, a smooth finger); a dive into the pad: the vessels narrow, the pad sinks,
// the skin folds; hairless skin only (pays off the elbow); THE ANSWER at about 46% (nerves, not water); so what's it for?;
// Newcastle 2013, the marbles and the six fishing weights; her bet (twice as fast); THE NUMBER, 12% less time (about 70%,
// after the answer on purpose: the number is the purpose, the answer is the cause); dry made no difference; turn 2, a
// second lab, 40 people, no difference; the follow line; "split decision" while the camera returns to frame one.
// Spine: your fingers wrinkle because your nerves narrow the fingertip's blood vessels and the pad shrinks under the skin,
// not because water gets in (a damaged nerve, no wrinkles); one lab timed it helping with wet marbles (12% less time),
// a bigger one couldn't find it, and nobody has settled what it's for.

export const BEATS = [
  { id: "b1", beats: 7, plate: ["fingers in water:", "why the *wrinkles*?"], say: "Half an hour in warm water, and this fingertip grew *contour lines*.", sayAt: 0.6, reveal: true,
    scene: "frame one (C1, C2): extreme macro under warm teal bathwater, the fingertip pad filling the frame as lit SDF terrain, the pruned furrows running like dunes with a warm key from above through the water's surface (caustics rippling across the ridges, every frame); the glass marble hero sits wedged in one furrow, its face pressed to the glass, blinking up at us; small bubbles rise; the meter already reads 30 'min in the bath'. At 0.5 s the camera starts a slow pull-back so the terrain reads as a fingertip (the nail's edge enters at frame right) by about 2 s; scene label 'contour lines' never drawn (the line carries it). No whole hand" },
  { id: "b2", beats: 5, plate: ["the elbow?", "*smooth*."], say: "Same bath, and the elbow didn't even *try*.", sayAt: 0.15, turn: true,
    scene: "twist 1 (C3): the pull-back becomes a fast truck along the underside of the submerged forearm, past the wrist, to the elbow, which sits in the same water, its skin smooth and plain under the same caustics; the marble hero rolls down the forearm with the camera and bumps to a stop against the elbow, looks up at it, unimpressed; the plate lands 0.3 s before the elbow does" },
  { id: "b3", beats: 5, plate: ["not *swelling*"], say: "Annika here. Spoiler: it isn't soggy skin. It's *squeezed*.", sayAt: 0.15, turn: true,
    scene: "the myth struck (C4): back on the fingertip in macro; drawn water arrows (paper-white line, a drawing, labelled 'the old idea') push into the skin from all sides and the skin puffs up like a bun; on 'squeezed' the arrows are struck through in one stroke and the puff collapses inward; the marble hero flinches" },
  { id: "b4", beats: 8, plate: [], say: "Lewis and Pickering, 1936: a finger with a damaged nerve stays *smooth*.", sayAt: 0.15, reveal: true,
    scene: "the clue (C5): a 1930s white enamel basin, two fingertips side by side in the water (no hands, no faces, a drawing of the finding, labelled 'drawing'); a fine nerve glows inside each one; the left nerve pulses gold and its tip pruns over a second; the right nerve is dim and broken and its tip stays smooth; labels 'lewis & pickering, 1936' and 'nerve: damaged' beside the smooth one; the marble hero rolls between them and looks from one to the other" },
  { id: "b5", beats: 7, plate: ["vessels *narrow*"], say: "Your nerves narrow the blood vessels in the fingertip, and the pad *shrinks*.", sayAt: 0.15, reveal: true,
    scene: "the dive (C6, C7; the meter rewinds to 0 'min in the bath' and runs to 30 across b5-b6): the camera dives through the skin of the wrinkled fingertip into the pad, a lit cavern in warm peach with glowing red vessels running through it like rivers of light; a gold pulse runs down the nerve; one by one the vessels narrow and dim; the cavern's ceiling (the skin) sags as the pad beneath loses volume; label 'pad' on the cavern" },
  { id: "b6", beats: 6, plate: [], say: "The skin on top has nowhere to go, so it *folds*.", sayAt: 0.1, reveal: true,
    scene: "the fold (C8, labelled reconstruction): the camera rises back through the surface; seen from just above, the skin, anchored at points beneath, buckles between them into furrows as the pad sinks, the same terrain as frame one forming in a few seconds; label 'skin folds'; the marble hero, sitting on the flat skin at the start, slides gently into a forming furrow and settles there (frame one's pose)" },
  { id: "b7", beats: 6, plate: ["hands and feet", "*only*"], say: "Only hairless skin does it. The elbow was never *invited*.", sayAt: 0.1, reveal: true,
    scene: "why the elbow (C3, C1): a quick vertical split under the water: top, a pruned toe pad and a pruned fingertip side by side, both furrowed; bottom, the elbow's skin with fine hairs drifting in the current, smooth; on 'invited' the elbow's hairs sway once, as if shrugging; the marble hero looks between the two halves" },
  { id: "b8", beats: 8, plate: ["nerves, not *water*"], say: "So it isn't water getting in. It's your nerves pulling the pad *in*.", sayAt: 0.15, answer: true,
    scene: "THE ANSWER (C14): the fingertip terrain in macro again with an x-ray window cut into it: the narrowed, dim vessels and the gold nerve visible under the furrows, the struck-through water arrows from b3 drifting away on the surface; the meter holds 30; the sendable line, carried by the plate muted" },
  { id: "b9", beats: 4, plate: ["what's it *for*?"], say: "So, on purpose. For *what*?", sayAt: 0.1, turn: true,
    scene: "the re-hook (C6, C9): the marble hero, still in its furrow, looks straight up at the camera, then at the furrows around it, as if measuring them; the camera tilts up through the water surface toward the light" },
  { id: "b10", beats: 9, plate: ["newcastle, *2013*"], say: "Twenty volunteers, thirty-nine marbles and, my favourite, six lead fishing weights, every one pinched through a little square *hole*.", sayAt: 0.1, reveal: true,
    scene: "the test (C10): a tub of water seen from the side, a 5 x 5 cm square hole in a box lid beside it; inside the tub the hero among its 38 sibling marbles and six dull lead fishing weights (the weights get a gold rim light on 'weights'); label '20 people'; the meter label switches to '% less time, wet' at 0; no hand yet" },
  { id: "b11", beats: 6, plate: ["wrinkled vs smooth,", "*underwater*"], say: "My bet? Twice as *fast*.", sayAt: 0.3, reveal: true,
    scene: "the guess (C10): macro of a pinch (two fingertips only, thumb pad and index pad) closing on the hero under water; split screen: left the smooth pair, the hero squirts out and spins away, its face annoyed; right the wrinkled pair, the hero held snug in the furrows, smug; both pinches carry it toward the square hole; two small race timers run above each side; the music cuts out under 'fast'" },
  { id: "b12", beats: 7, plate: ["*12%* less time"], src: "kareklas et al., biol. lett., 2013",
    scene: "THE NUMBER (C10, the ledger's number): silence then the hit; the wrinkled side's timer stops first, its bar 12% shorter than the smooth side's (drawn to scale); the meter rolls 0 to 12; the square hops with the brand sound; the hero drops through the square hole on the wrinkled side and lands with a small clink; the voice rests" },
  { id: "b13", beats: 5, plate: [], say: "Huh. Okay, not twice. And dry marbles? No difference at *all*.", sayAt: 0.15, reveal: true,
    scene: "her reaction, a correction of her own bet (C11): the same split pinch out of the water, the tub drained, a dry marble; the two timers run and stop on the same frame, the bars equal; label 'dry'; the hero, dry now, shrugs (it rolls a quarter turn back and forth)" },
  { id: "b14", beats: 7, plate: ["berlin, 2014:", "*no* difference"], say: "Then a second lab tried forty people, and the edge *vanished*.", sayAt: 0.15, turn: true,
    scene: "turn 2 (C12): a second, larger tub slides in beside the first; label '40 people'; the wet split race runs again and both timers stop together, the bars level; the meter rolls 12 back to 0 under the label 'second lab, % less time'; the hero looks from one tub to the other, both eyebrows up" },
  { id: "b15", beats: 4, plate: [], src: "haseleu et al., plos one, 2014", say: "I always read the paper that *disagrees*.", sayAt: 0.1, follow: true,
    scene: "the follow line (her nerd reflex, C12, C13): the two tubs side by side, each with its paper drawn as a single page floating above it, one ticked, one crossed, the source cue on screen; the hero sits between them like a referee" },
  { id: "b16", beats: 6, plate: [], say: "So far, a split decision. Your fingers wrinkle *anyway*.", sayAt: 0.1, reveal: true,
    scene: "the seam (C13, C1): the hero rolls off the bench into the bath; the camera follows it down into the teal water and on into macro; the fingertip's furrows fill the frame again with the same caustics; the hero settles into its furrow in frame one's exact pose, face to the glass; the meter snaps back to 30 'min in the bath'; the last frame equals frame 0 within 6/255" },
  { id: "b17", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Six alternative first beats, each from a different angle; BEATS[0] is o1.
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["fingers in water:", "why the *wrinkles*?"], say: "Half an hour in warm water, and this fingertip grew *contour lines*.", sayAt: 0.6,
    scene: "CONTRAST, MACRO TERRAIN (chosen): the pruned fingertip as a lit landscape under teal water, the marble hero in a furrow; pull-back along the forearm to the plain elbow by 5 s" },
  { id: "o2", beats: 6, plate: ["same bath.", "why not your *elbow*?"], say: "Thirty minutes in, and only some of you went wrinkly.", sayAt: 0.6,
    scene: "ELBOW FIRST: a bent elbow breaks the bath's surface like an island, hairs drifting; a whip down the forearm to the pruned fingertips (runner-up for the muted hook test)" },
  { id: "o3", beats: 6, plate: ["this finger", "*won't* wrinkle"], say: "Same bath as the one next to it. One thing's different.", sayAt: 0.6,
    scene: "THE 1936 CLUE FIRST: a white enamel basin seen from above, two fingertips, one furrowing in time-lapse, one staying flat; a dim, broken nerve glows into view at 3 s" },
  { id: "o4", beats: 6, plate: ["wet marble.", "which finger *wins*?"], say: "One of these pinches is about to drop it.", sayAt: 0.6,
    scene: "THE TEST FIRST: a split pinch race under water, two race timers ticking, the marble hero squirting sideways out of one pair and spinning off" },
  { id: "o5", beats: 6, plate: ["your fingertip,", "*deflating*"], say: "That's not water going in. That's something going out.", sayAt: 0.6,
    scene: "INSIDE FIRST: the lit cavern of the pad, vessels dimming, the ceiling sagging into furrows" },
  { id: "o6", beats: 6, plate: ["*30* minutes", "in the bath"], say: "Watch the clock, then watch your toes.", sayAt: 0.6,
    scene: "CLOCK: the bath meter running 0 to 30 in 2 s over a toe pad pruning in time-lapse (the field's default picture; kept as the control)" },
];

export const CHOICES = {
  default: "'water soaks into your skin' busted, then 'rain treads for grip' with tyre and jeep-tread graphics, a hand in a bath shot from outside, 'scientists think' and an evolution flourish; a still pruned hand as the cover",
  collision: "a wrinkle you think water makes / a wrinkle the water can't make without a working nerve; and a purpose one lab timed / a purpose the next lab couldn't find",
  ours: "the fingertip as a lit landscape seen from inside the bath and inside the pad (vessels as rivers of light dimming), told from the point of view of one of the study's own marbles; the elbow in the same bath as the everyday proof; the honest split decision as the ending rather than a tidy 'evolution made treads'. Picked over the 1936 basin opener (stronger mystery, colder picture) and the clock opener (the field's)",
  constraint: "no whole hand ever in frame: fingertips, one toe pad, one forearm and its elbow; the camera is never wider than a forearm",
  risk: "the film's number is then undercut by its own second turn; the payoff is 'nobody knows what it's for', which could feel like a shrug instead of a reveal",
  cut: "beats: the doctors' wrinkle test (O'Riain 1973, to the caption), a separate 'how long it takes' beat; facts: 17% more time (same result, other side), replanted fingers (not opened), salt water (no primary source), Davis 2021 grip force (ledger only); lines: 'rain treads', 'tyre treads for your fingers', 'evolution's little grip upgrade', 'science says', a leak line ('that's lovely, actually' didn't earn its place); pictures: a jeep tyre, a full hand in a bath",
  signature: "the marble that slips off smooth fingers and sits snug in a wrinkled furrow; 'The elbow was never invited.'",
};

export const CHARACTER = {
  take: "your fingers aren't soggy, they're squeezed on purpose by your own nerves, and the purpose is still a split decision",
  delight: "the study's six lead fishing weights among the thirty-nine marbles (b10, 'my favourite'); naming Lewis and Pickering, 1936",
  joke: "b1 contour lines; b2 the elbow didn't even try; b3 spoiler: squeezed; b7 the elbow was never invited; b11 the bet she loses; b16 your fingers wrinkle anyway",
  after: "b13: a correction of her own bet, 'Not twice.', then the next because (dry made no difference)",
  bit: "the honest shrug (two studies that disagree, b14-b16), once; hello at b3, shape 'take', opener 'Annika here'; no leak this film (logged: nothing earned it)",
};

// No measured line durations yet (no voice generated): the planner estimates each line at wps and lengthens beats to fit.
const VOICE = { lead: 0.15, gap: 0.15, wps: 3.6, speed: 1.12 };

export default {
  title: "why do fingers wrinkle in water?",
  bpm: 104,
  voice: VOICE,
  question: "why do fingers wrinkle in water?",
  follow: { arm: "line", line: "I always read the paper that disagrees." },
  close: { closeDur: 1.15, scale: 0.26 },
  // one dominant hue: bathwater teal (water, caustics, the tubs), deep warm-ink shadows; kept: skin and the pad's peach, the vessels' red, the nerve's gold
  grade: { hue: 182, pull: 0.08, keep: [10, 24, 45, 355], keepWidth: 26, ban: [270, 320], banTo: 182, satCap: 0.95, vibrance: 0.32, gamma: 0.95, shadow: 0.32, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // a bath clock, then the experiment: 30 at frame one (the study's soak, C2); rewound and re-run as the pad shrinks (b5-b6);
    // then the Newcastle result (C10) to 12, the payoff; the second lab back to 0 (C12); 30 again for the loop
    label: "min in the bath", unit: "", start: 30, decimals: 0,
    segments: [
      { at: "b5+0.1", over: 7.2, from: 0, to: 30, ease: "inOut", label: "min in the bath", decimals: 0 },
      { at: "b10+0.3", over: 0.01, from: 0, to: 0, label: "% less time, wet", decimals: 0 },
      { at: "b12+0.2", over: 0.6, from: 0, to: 12, ease: "out", label: "% less time, wet", decimals: 0 },
      { at: "b14+0.6", over: 0.8, from: 12, to: 0, ease: "inOut", label: "second lab, % less time", decimals: 0 },
      { at: "b16+1.0", over: 0.01, from: 30, to: 30, label: "min in the bath", decimals: 0 },
    ],
    payoffAt: "b12+0.2",
  },
  cover: { at: 1.6 },
  publish: {
    source: "Kareklas K, Nettle D, Smulders TV, \"Water-induced finger wrinkles improve handling of wet objects\", Biology Letters 9: 20120999 (2013); Haseleu J et al., \"Water-induced finger wrinkles do not affect touch acuity or dexterity in handling wet objects\", PLoS ONE 9(1): e84949 (2014). See research/ledger.md.",
    instagram: {
      caption: "why do your fingers wrinkle in water? not because water soaks in.\nyour nerves narrow the blood vessels in your fingertips, the pad underneath shrinks, and the skin on top folds. a finger with a damaged nerve stays smooth. in one study, wrinkled fingers moved wet marbles in 12% less time; a second, bigger study found no difference.\nsource: kareklas et al., biology letters, 2013; haseleu et al., plos one, 2014",
      hashtags: ["humanbody", "bodyfacts", "science", "fingers"],
    },
    tiktok: {
      caption: "why do your fingers wrinkle in water? it's your nerves, not the water. wet marbles: 12% less time with wrinkled fingers in one study, no difference in another. source: kareklas 2013, haseleu 2014",
      hashtags: ["humanbody", "bodyfacts", "science", "learnontiktok"],
    },
    youtube: {
      title: "why do fingers wrinkle in water?",
      description: "why do fingers wrinkle in water? not because the skin soaks it up. your nerves narrow the blood vessels in the fingertip, the pad loses volume, and the skin over it folds; fingers with a damaged nerve don't wrinkle. what it's for is still argued: in Kareklas, Nettle and Smulders (Biology Letters, 2013), 20 people moved underwater marbles in 12% less time with wrinkled fingers, with no difference for dry ones; Haseleu and colleagues (PLoS ONE, 2014) tested 40 people and found no difference.",
      hashtags: ["humanbody", "science"],
    },
  },
  sound: {
    // Sound plan (draft, for the sound stage). Code-composed music (0 credits): a light, bubbly bounce groove in D major, warm
    // and a little cheeky, sparse under the voice. Arc: bath calm (b1), a nudge for the elbow (b2), building through the
    // mechanism (b5-b7), a lift on the answer (b8), playful for the experiment (b10-b11), a hard cut under "fast" so the
    // number lands in silence (b11-b12), back bright (b13), a deflating dip on the second lab (b14), the frame-one bed for the seam.
    // Water foley (drips, bubbles, the tub, the marble's clink) is to be made at the sound stage (score-and-sfx).
    music: {
      style: "bounce", key: "D", mode: "major", progression: ["I", "vi", "IV", "V"], seed: 2680, level: -2, drums: "soft",
      sections: [
        { from: "b1", energy: 1 }, { from: "b2", energy: 2 }, { from: "b5", energy: 3 }, { from: "b8", energy: 4 }, { from: "b9", energy: 2 },
        { from: "b10", energy: 3 }, { from: "b12", energy: 0 }, { from: "b13", energy: 3 }, { from: "b14", energy: 1 }, { from: "b15", energy: 2 },
        { from: "b16", energy: 1 },
      ],
      hits: [
        { at: "b2", word: "try", kind: "stab", level: -4 },
        { at: "b3", word: "squeezed", kind: "bass" },
        { at: "b4", word: "smooth", kind: "stab" },
        { at: "b6", word: "folds", kind: "bass" },
        { at: "b7", word: "invited", kind: "stab" },
        { at: "b8", word: "in", kind: "impact" },
        { at: "b10", word: "weights", kind: "stab" },
        { at: "b13", word: "all", kind: "bass" },
        { at: "b14", word: "vanished", kind: "bass" },
      ],
      drops: [
        { at: "b11+1.7", beats: 3, tail: "cut", slam: false },   // under "fast": silent until the number's plate
      ],
    },
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -8 },
      { at: "b2+0.0", file: "transitions/whip-swish-air-t2", level: -10 },     // the truck down the forearm
      { at: "b3+1.8", file: "foley/nib-underline-stroke-t1", level: -6 },      // the water arrows struck through
      { at: "b5+0.0", file: "transitions/soft-push-swell", level: -10 },       // the dive into the pad
      { at: "b10+2.9", file: "foley/weight-pan-clink-t1", level: -8 },         // the lead weights
      { at: "b12+0.0", file: "ui/tick-lamp-tink-t1", level: -10 },             // the number's plate
      { at: "b12+0.8", file: "foley/weight-pan-clink-t1", level: -6 },         // the hero lands through the hole
      { at: "b14+0.6", file: "machines/chip-flap-tick-t1", level: -10 },       // the meter rolls back
    ],
  },
};
