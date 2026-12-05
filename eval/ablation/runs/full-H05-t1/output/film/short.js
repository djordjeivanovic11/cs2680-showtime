// "why do onions make you cry?": the beat sheet, the live meter and the music plan (Why Arcade, eval-h05). 108 BPM.
// Full narration (D-049): Annika tells the whole film, about 150 words; the words on screen are keys only (the question from frame
// one, a few labels, the live meter, the payoff number with its source). Every claim is in research/ledger.md (L-numbers in
// the scene notes); "D" marks a drawing, not a measurement.
// The number: up to 1,544x less lachrymatory factor synthase activity once its gene is silenced (Eady et al., Plant Physiology
// 147:2096-2106, 2008). LEDGER L1 IS GRADE B: confirm 1,544 in the paper's abstract before lock; if it differs, change FOLD,
// the b12 plate, its src and the b13 line together.
// Spine: an onion looks like it's leaking something into your eyes, but a whole one holds no tear gas at all; the knife makes it,
// because cutting mixes an enzyme and a sulfur fuel the cell keeps in separate rooms, and a second enzyme turns the result into a
// gas that floats up and fires the pain nerves on your eye, which floods itself to rinse it off. Switch that second enzyme's gene
// off and it drops up to 1,544-fold, and the leftovers become onion flavour.
// Constraint: every shot is from the cook's eye (the lashes frame the picture) or inside the onion or the eye. No faces, no hands:
// the knife's handle is cropped by the top of the frame.
// No voice exists yet (this stage spends nothing): line lengths are estimated by the planner at `wps`, so the beats will move
// a little when the measured takes arrive (skills/voiceover writes audio/voice-durations.js; import it then, as chili-feels-hot does).
import { planShort } from "../../../toolkits/pixel-space/runtime/beatsheet.js";

const VOICE = { lead: 0.2, gap: 0.2, wps: 2.9 };

export const BEATS = [
  { id: "b1", beats: 8, plate: ["a whole onion", "won't make you *cry*"], say: "Hold a whole onion to your eye. Not one tear.", sayAt: 0.35,
    scene: "frame one (L2), the cook's-eye POV: soft upper and lower eyelashes frame the top and bottom of the screen; a whole yellow onion, papery copper skin, root whiskers and all, held so close to the lens it fills the lower half, a cool blue-tiled kitchen and a wooden board out of focus behind; the meter beside the square reads 'tears 0'; the lashes blink once at 0.5 s (the first change) and the onion turns a quarter in the window light, a dry skin flake catching the rim light; nothing else happens, on purpose" },
  { id: "b2", beats: 5, plate: [], say: "One cut. Sobbing. So what got out?", sayAt: 0.25,
    scene: "the onion drops onto the board below; the camera tips down with the cook's gaze; a chef's knife falls into frame from the top (handle cropped, no hand) and halves the onion in one stroke (a crisp transient); a beat later the lower lashes glisten and two drawn tears roll down the edges of the screen; the meter ticks 1, 2 (D: counts the drawn drops)" },
  { id: "b3", beats: 8, plate: ["not the *juice*"], say: "My money was on juice, but juice never gets anywhere near this high.", sayAt: 0.3, reveal: true,
    scene: "the wrong idea, broken by the picture (L6; the spray height is D): slow motion at board level, the knife's second cut throws a fan of glittering juice droplets up toward the lens; a dotted height line marks the eye far above; every droplet arcs and falls back onto the board well short of the line; the tears keep coming anyway" },
  { id: "b4", beats: 7, plate: ["two chemicals,", "kept *apart*"], say: "Every cell in there is a tiny two-room flat. Nobody visits.", sayAt: 0.3,
    scene: "the dive (L3): the camera plunges into the cut face of the onion, through the wet translucent layers, into one cell drawn as a glass-walled box: a big central room holding amber enzyme crystals (labelled 'enzyme'), a thin outer room holding pale yellow beads (labelled 'sulfur fuel'); a membrane between them catches a rim light; the camera holds square-on so both rooms read at once" },
  { id: "b5", beats: 8, plate: [], say: "The knife breaks the walls. The enzyme chops the sulfur.", sayAt: 0.3,
    scene: "inside the cell (L3, L4): the knife's edge, now huge, slices through the top of the frame; the membrane tears; amber enzyme crystals tumble into the yellow room, and each one that touches a bead snaps it in two with a small flash; the broken halves (unlabelled) drift loose" },
  { id: "b6", beats: 8, plate: ["no tear gas", "until the *cut*"], say: "Then a second enzyme grabs the pieces. Its one job? Tear gas.", sayAt: 0.3, turn: true,
    scene: "turn 1 (L2, L5): a second, different enzyme (a blue-grey crescent, labelled 'second enzyme') swims in and clamps onto a broken half; it twists it into a tiny pale molecule that lifts off as a wisp (labelled 'tear gas'); cut wide: dozens of wisps rising off the whole cell; the plate says what the picture can't, that none of it existed before the knife" },
  { id: "b7", beats: 8, plate: [], say: "It's a gas. It drifts up to the nearest wet thing: your eye.", sayAt: 0.3,
    scene: "the ride up (L6): the camera rides one wisp out of the onion's cut face and up through the kitchen air; the board falls away below; the POV lashes swing back into frame as the wisp arrives at the lens; a beat of the eye's own reaction: the lashes flutter and the picture squints" },
  { id: "b8", beats: 7, plate: ["*pain* nerves"], say: "Your eye's covered in them.", sayAt: 0.3,
    scene: "inside the eye's surface (L7; 'packed' only, no ratio): a soft rose cross-section of the cornea's outer layers, fine white nerve endings branching up into the surface like frost on glass; gas wisps settle on the surface; each nerve ending that touches one flashes, and the flashes race down the nerves out of frame" },
  { id: "b9", beats: 8, plate: [], say: "So your eye floods itself to rinse it off. Crying, as plumbing.", sayAt: 0.3,
    scene: "the flood (L8): cut back to the POV; a wave of clear tear water sweeps across the lens from the top corner, washing the drawn wisps down and away; the tear line wells up over the bottom of the screen and the kitchen wobbles through it; the meter runs 3 to 12 as drops spill (D); the music drops out under 'plumbing' (the rest before the punch word)" },
  { id: "b10", beats: 9, plate: ["one gene *off*"], plateAt: 0.3, say: "In 2008, a team switched that second enzyme's gene off.", sayAt: 0.3, turn: true,
    scene: "turn 2 (L9): the tears wipe away like a wiper to a clean lens: a new yellow onion on a pale lab bench (no people), halved; dive straight into one of its cells: the same two rooms, the same knife-torn membrane, the amber enzyme chopping the beads, but the blue-grey second enzyme sits greyed out and still with a small 'off' tag (D: a picture of 'switched off', not of the method); the meter label changes to 'tear enzyme, less' and reads 1x" },
  { id: "b11", beats: 7, plate: ["how much *less*?"], say: "I'd have bet ten times. A hundred, on a wild day.", sayAt: 0.3, reveal: true,
    scene: "the guess: two drawn tags swing in beside the greyed enzyme, '10x?' and '100x?'; the camera pushes in slowly on the still enzyme; the meter starts to climb on a log ease (10x, 100x pass on screen as the tags light in turn), so the viewer's guess is overtaken while they watch" },
  { id: "b12", beats: 6, plate: ["up to *1,544×*", "less tear enzyme"], src: "eady et al., plant physiology, 2008",
    scene: "THE NUMBER (L1): the meter lands on 1,544x and the square hops with the 'Whaaaat?'; both tags are struck through in one stroke; in the cell, no wisps rise at all; slow orbit around the frozen enzyme; the voice rests" },
  { id: "b13", beats: 7, plate: [], say: "Oh, come on. Nobody even rounded it. I love these people.", sayAt: 0.35,
    scene: "her reaction: a tight push on the meter's last two digits, '44', which glint once; the struck-through '10x?' tag (her losing bet) drops out of frame with a small paper flutter" },
  { id: "b14", beats: 6, plate: [], say: "The leftovers? More onion flavour.", sayAt: 0.3,
    scene: "the second half of turn 2 (L10): in the silenced cell the broken halves no longer become wisps; they pair up two by two into small warm-gold molecules (labelled 'flavour') that stay put in the cell; the meter label flips back to 'tears' and reads 0" },
  { id: "b15", beats: 11, plate: [], say: "Onions don't hold tears. Cutting one builds a gas, and your eye washes it out.", sayAt: 0.35, answer: true,
    scene: "the answer, plain, retellable alone: the camera pulls back out of the cell, out of the onion's cut face, up past the board into the cook's POV; the lashes return; the two halves of the cut onion on the board slowly close back into one whole onion as the camera lifts (drawn reversal, D), rising to the lens" },
  { id: "b16", beats: 4, plate: [], scene: "close (overlay): frame one exactly, the whole onion at the lens between the lashes, 'tears 0'; collapsed into the square inside the loop seam" },
];

// Three alternative first beats for hook_check.py; BEATS[0] is the chosen one (o1, the dare seen from your own eye).
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["a whole onion", "won't make you *cry*"], say: "Hold a whole onion to your eye. Not one tear.", sayAt: 0.35,
    scene: "DARE, POV (chosen): a whole onion held at the lens between your own lashes; nothing happens; 'tears 0'" },
  { id: "o2", beats: 8, plate: ["what's in an onion", "that makes you *cry*?"], say: "Nothing yet. That's the weird part.", sayAt: 0.35,
    scene: "CLAIM INSIDE: the camera already inside one intact onion cell, the two sealed rooms glowing, a knife's shadow sliding across the cell wall" },
  { id: "o3", beats: 8, plate: ["onion tears:", "juice or *gas*?"], say: "Two suspects, and only one of them can reach your eye.", sayAt: 0.35,
    scene: "TEST: slow-motion board level, juice droplets arcing beside a pale wisp rising, a dotted height line marking the eye" },
];

export const CHOICES = {
  default: "a chef chopping onions in a kitchen; 'onions release a sulfur gas that turns into acid in your eyes'; a molecule diagram; then tips: chill it, use a sharp knife, cut under water; no number, or 'sulfur'",
  collision: "a whole onion held right at your eye does nothing / one cut and you're sobbing: the tear gas doesn't exist until the knife builds it",
  ours: "the film is seen from your own eye: the dare first, the juice ruled out by the picture, the cell's two rooms broken open, a second enzyme whose one job is the gas, your eye flooding itself; then a lab switches that one gene off and the tear enzyme drops up to 1,544-fold, and the leftovers become flavour",
  constraint: "every shot is the cook's eye (lashes framing the picture) or inside the onion or the eye; no faces, no hands, the knife's handle cropped",
  risk: "tears blur the whole picture at the end of turn 1 (legibility traded for feeling), and the payoff is a gene switched off in a lab, not a kitchen tip; no tips at all",
  cut: "cut: the 2013 Ig Nobel for the second enzyme's discovery (lovely, but it stole the number's beat; caption candidate) and the tips beat; line cut: 'like a kit nobody's assembled' (a metaphor the picture already does)",
  signature: "the screen is your eye: the lashes, the tears welling over the bottom of the frame as the counter climbs, and 'Crying, as plumbing.'",
};

export const CHARACTER = {
  take: "the onion doesn't carry tear gas, it builds it the instant you cut, with an enzyme kept for that one job, and take that enzyme away and the same stuff turns into flavour instead",
  delight: "the exactness of 1,544 (nobody rounded it to fifteen hundred) and the second enzyme nobody knew was there",
  joke: "b3 juice doesn't fly this high; b6 its one job? tear gas; b7 the nearest wet thing: your eye; b9 crying, as plumbing; b13 nobody rounded it",
  after: "b13: 'Oh, come on. Nobody even rounded it. I love these people.' (after the rest for the hop; never the number read back)",
  bit: "the dare at frame one returns as the loop (the whole onion at your eye, tears 0); no callback to an earlier film's bit",
};

const BPM = 108;
const STARTS = Object.fromEntries(planShort({ bpm: BPM, voice: VOICE, beats: BEATS }).beats.map((b) => [b.id, b.start]));
const S = (id) => STARTS[id];
export const PAYOFF = S("b12") + 0.2;
/** The ratio on screen at the payoff (ledger L1, grade B until the abstract is read). */
export const FOLD = 1544;

export default {
  title: "why do onions make you cry?",
  bpm: BPM,
  voice: VOICE,
  question: "why do onions make you cry?",
  // one dominant hue: cool kitchen-tile blue; kept: the onion's copper skin and the gas's pale yellow
  grade: { hue: 205, pull: 0.06, keep: [30, 55], keepWidth: 30, satCap: 0.95, vibrance: 0.3, gamma: 0.97, shadow: 0.24, shadowEnd: 0.2, lift: 0.05 },
  beats: BEATS,
  // The meter first counts the tears drawn in the picture (D, ledger "Drawn, not measured"): 0 at the whole onion, 2 after the cut,
  // 12 when the eye floods. At turn 2 it becomes the ratio: 1x, climbing on a log ease past the viewer's guesses to 1,544x (the
  // payoff, L1). With the silenced onion it reads 'tears 0' again and holds 0 through the close, so the loop frame matches frame one.
  meter: {
    label: "tears", unit: "", start: 0, decimals: 0,
    segments: [
      { at: S("b2") + 2.0, over: 1.2, to: 2, ease: "out" },
      { at: S("b9") + 0.6, over: 2.8, to: 12, ease: "inOut" },
      { at: S("b10") + 1.2, over: 0.3, to: 1, ease: "out", label: "tear enzyme, less", unit: "×" },
      { at: S("b11") + 0.5, over: PAYOFF - S("b11") - 0.5, to: FOLD, ease: "inOut", log: true },
      { at: S("b14") + 0.4, over: 0.4, to: 0, ease: "out", label: "tears", unit: "" },
    ],
    payoffAt: "b12+0.2",
  },
  cover: { at: 1.0 },
  publish: {
    source: "Eady et al., Plant Physiology 147 (2008): silencing lachrymatory factor synthase cut its activity up to 1,544-fold; Imai et al., Nature 419 (2002): the second enzyme. See research/ledger.md.",
  },
  // Music only at this stage; the cue sheet and effects come at the sound stage (skills/score-and-sfx), with a transient on every change.
  sound: {
    music: {
      style: "pluck", key: "E", mode: "minor", progression: ["i", "VI", "III", "VII"], seed: 205, level: -1, drums: "soft", swing: 0.08,
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 3 }, { from: "b4", energy: 2 }, { from: "b6", energy: 4 }, { from: "b9", energy: 1 },
        { from: "b10", energy: 3 }, { from: "b11", energy: 4 }, { from: "b12", energy: 1 }, { from: "b13", energy: 3 }, { from: "b15", energy: 2 }, { from: "b16", energy: 3 },
      ],
    },
  },
};
