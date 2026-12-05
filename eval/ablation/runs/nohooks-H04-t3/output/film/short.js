// "why don't spiders stick to their own webs?": the beat sheet, the live number and the sound plan. 108 BPM (one music beat =
// 0.556 s). Annika tells the whole film (no voice generated yet: line lengths are estimated at 3.0 words a second until the
// dry run measures them); `*word*` marks the word the music hits. Words on screen are keys only (the question, two labels, the
// answer's label, the guess, the number, the wash result). Every claim is in research/ledger.md (L-numbers in the scene notes).
// Constraint: the camera stays at foot scale, riding her back leg (leg IV), until b15; no whole web, no wide shot before then.
// Spine: everyone says the spider steps around her glue, but just before she fixes each loop of sticky spiral to a spoke, her
// back leg shoves the glue line. Shown first, then named: her feet barely touch the glue (branched hairs, glue drips off their
// points) and where they touch, they're non-stick (b7, the answer, about a third in). Then the re-hook: how often? About 1,500
// times per leg per web (Briceño and Eberhard 2012, L1; the number at about 55%). The proof of the coating (washed feet, even in
// water, stick harder), turn 2 (freshly washed feet go straight through her mouth; whether that re-coats them, nobody has
// checked, L10), and the scale-up: the whole orb at last, every loop one more shove, and she walks off clean.

export const SHOVES = 1500; // ledger L1: "on the order of 1,500" per leg IV per orb, an estimate, so always "about" / "~"

export const BEATS = [
  { id: "b1", beats: 8, plate: ["spiders don't stick", "to their *webs*?"], say: "That back leg is shoving the one thread she made *sticky*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L2, L4, L11): extreme close, low and backlit: her hindmost leg, banded gold and black with a hair tuft, pressed INTO a beaded glue line that bows under it; amber glue beads glow in the low sun; a dry spoke runs diagonally behind, bead-free; out of focus beyond, her face: two big front eyes catching a highlight. At 0.5 s she pushes (the meter ticks 0 to 1) and lifts the foot off; the line springs back and the beads wobble and stay on the line. Deep rainforest green behind, gold rim light. Camera locked to the leg" },
  { id: "b2", beats: 8, plate: ["dry spokes.", "sticky *spiral*."], say: "The usual answer is she steps around the glue. Not this *foot*.", sayAt: 0.2, turn: true,
    scene: "the usual answer shown, then broken (L3, L4): the camera rides the leg as she walks down a dry spoke, feet only on the bare thread, the beaded spiral lines passing by on either side (the labels sit next to each); on 'not this foot' the back leg reaches sideways and shoves a beaded line again (meter 2); she doesn't look down" },
  { id: "b3", beats: 5, plate: [], say: "Ask the *fly*.", sayAt: 0.2, reveal: true,
    scene: "the stakes (L5, reconstruction): a small fly clips the beaded line two loops further out and stays, its wings buzzing, the line twanging; her front eyes swivel to it; she doesn't go. Camera holds at foot scale, the fly fills the frame's far half" },
  { id: "b4", beats: 9, plate: [], say: "Before each loop meets a spoke, that leg shoves the glue line first, every loop, all the way *round*.", sayAt: 0.2,
    scene: "the rhythm (L2): she lays new sticky spiral, the line paying out from her spinnerets; at each spoke the same order three times on the music: back leg shoves the glue line, a quick attach where the loop meets the spoke (a bright dot), step on; each shove holds about a second and the line barely moves (ledger 'not used', drawn not said); the meter ticks 3, 4, 5 at the shoves (the drawing's own pace, O2)" },
  { id: "b5", beats: 7, plate: [], say: "Up close, the foot's all branched hairs; a glue bead only meets the *tips*.", sayAt: 0.2, reveal: true,
    scene: "inside the foot (L7): on the beat the camera dives down the back leg to the foot (tarsus, two curved claws) as it presses a glue bead, and on into a forest of branched hairs, lit from behind, each branching like a tiny feather; an amber glue bead the size of a beach ball (at this scale) rests on a few branch tips, a gap of air under it; the camera slides between the hairs; the meter holds at 5" },
  { id: "b6", beats: 7, plate: [], say: "Whatever grabs on slides down the hair and drips off the *point*.", sayAt: 0.2, reveal: true,
    scene: "the drip tip (L8): a smear of glue on one hair slides down it, gathers at the pointed tip into a drop and falls away (a single drip sound on the music); the hair springs back clean" },
  { id: "b7", beats: 7, plate: ["hairs + *coating*"], say: "So her feet barely touch the glue, and where they do, they're *non-stick*.", sayAt: 0.3, answer: true,
    scene: "THE ANSWER (L6), named after it was shown: the camera pulls back out of the hairs to the whole foot lifting clean off the beaded line, a faint sheen on the hairs (the coating, drawn as light, never as a liquid); the plate lands 0.3 s before the foot lifts" },
  { id: "b8", beats: 9, plate: ["how many *shoves*", "per web?"], say: "How many shoves per web, one leg? I'd say fifty. Sixty if she's *fussy*.", sayAt: 0.2, turn: true,
    scene: "the guess (O1): back on the leg at foot scale, the next few loops waiting to be laid, bare spokes ahead; she pauses on a spoke, one back leg raised, as if counting; the meter sits at 5" },
  { id: "b9", beats: 5, plate: [],
    scene: "the climb (no voice; music up): fast cuts at foot scale, each one a shove at a new loop, the light shifting a little as she circles; the meter races from 5 toward 1,500 with a soft tick on the beats; her leg never stops" },
  // the number beat: no voice, so the brand sound plays alone and no line reads the plate
  { id: "b10", beats: 6, plate: ["about *1,500*", "per leg, per web"], src: "briceño & eberhard, 2012",
    scene: "THE NUMBER (L1, L1a): the meter freezes on ~1,500; the shove in progress holds; the square hops; behind it the beaded line glows as she lets go and it springs back" },
  { id: "b11", beats: 5, plate: [], say: "Oh, wow. Fifty, I said. And that's each back *leg*.", sayAt: 0.2, reveal: true,
    scene: "her reaction (L1a, O3): the spider turns her head toward the camera, both front eyes catching the light; then the OTHER back leg lifts and shoves a line on the far side (meter label flicks to 'shoves, other back leg' for one beat, then back); never a 3,000 on screen" },
  { id: "b12", beats: 7, plate: ["washed feet", "*stick*"], say: "Wash the feet, even in plain water, and they stick *harder*.", sayAt: 0.2, reveal: true,
    scene: "the test, the proof of the coating (L9; a labelled diagram, never a severed leg): two feet side by side as a clean cut-away drawing, 'unwashed' and 'washed'; both press the same glue line and lift: the unwashed one comes away, the washed one drags the line up with it, beads stretching" },
  { id: "b13", beats: 8, plate: [], say: "Freshly washed feet go straight through her mouth. Re-coating? Nobody's *checked*.", sayAt: 0.2, turn: true,
    scene: "turn 2 (L10, the honest shrug): back to the living spider on her web; she lifts a back leg and draws the foot slowly through her mouthparts, eyes half-lidded, like someone cleaning a fork; a small question tag hangs beside it, unanswered" },
  { id: "b14", beats: 5, plate: [], src: "briceño & eberhard, naturwiss., 2012", say: "I'm Annika. I'm here for the methods *sections*.", sayAt: 0.2, follow: true,
    scene: "the follow line (her delight in the paper's method): the camera pulls back off the foot for the first time; the spider starts walking out along a spoke; the source cue stays on screen through the beat" },
  { id: "b15", beats: 7, plate: [], say: "Fifteen hundred a leg, and she walks off clean. I love *that*.", sayAt: 0.2, leak: true, reveal: true,
    scene: "the scale-up and the leak (L1, L12): for the first time the whole orb: dozens of loops glowing gold in the low sun against the green, the fly a dark speck on one; she walks across it untouched; the camera then dives back down a spoke toward her back leg as it reaches for the glue line" },
  { id: "b16", beats: 3, plate: [],
    scene: "the seam: the dive ends locked on the back leg pressed into the beaded line, the meter resets to 0, the light and the bowed line phase-matched to frame one; last frame = frame 0 within 6/255" },
  { id: "b17", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Alternative first beats (hook_check.py), each from a different angle; BEATS[0] is o1.
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["spiders don't stick", "to their *webs*?"], say: "That back leg is shoving the one thread she made *sticky*.", sayAt: 1.0,
    scene: "QUESTION OVER THE ACT (chosen): her back leg pressed into her own sticky line, beads glowing, at foot scale" },
  { id: "o2", beats: 8, plate: ["the fly's *stuck*.", "the spider?"], say: "Same trap, two guests, and only one of them is leaving.", sayAt: 1.0,
    scene: "FLY'S-EYE: from the trapped fly's point of view, wings buzzing in the foreground, the spider strolls toward it across the same beaded lines" },
  { id: "o3", beats: 8, plate: ["press your thumb", "on *tape*"], say: "Now do that fifteen hundred times without getting stuck.", sayAt: 1.0,
    scene: "VIEWER TEST: a drawn thumb on a strip of clear tape, pulled off with a rip; the tape's edge becomes a strand of silk" },
  { id: "o4", beats: 8, plate: ["a whole *web*,", "built in one go"], say: "Every gold loop here got shoved before it was tied down.", sayAt: 1.0,
    scene: "WIDE SPECTACLE: the finished orb from below against the rainforest canopy, low sun turning every loop gold, the spider small at the hub" },
  { id: "o5", beats: 8, plate: ["why the *mouth*?"], say: "Freshly washed, and the first thing she does is this.", sayAt: 1.0,
    scene: "ODD BEHAVIOUR: close on her eyes as she draws a leg slowly through her mouthparts" },
  { id: "o6", beats: 8, plate: ["filmed in *slow* motion"], say: "Two biologists watched spiders build webs, frame by frame.", sayAt: 1.0,
    scene: "THE COUNTERS: a drawn video monitor at the rainforest edge playing a spider at work, a tally of strokes beside it" },
];

export const CHOICES = {
  default: "a garden spider on a dewy web at dawn, a narrator saying 'spiders only walk on the non-sticky threads' and 'they have oily feet', a macro of glue droplets, ending on nature being amazing",
  collision: "the answer everyone gives (she steps around her glue) / a paper that counted her back leg shoving the glue about 1,500 times per web; the trap-builder kicking her own trap",
  ours: "the camera rides her back leg at foot scale the whole film while a live counter tallies the shoves, then dives into the foot (branched hairs, the drip tip, the washed foot that sticks); the whole web appears only at the end. Picked over a fly's-eye film (the fly gets caught, the spider doesn't: strong but the fly becomes the hero) and a viewer test with tape on a fingertip (fun, but it explains the glue, not the feet)",
  constraint: "foot scale until b15: every shot has her back leg or its foot in it; no wide web, no garden, no dew",
  risk: "the number is an estimate ('on the order of 1,500', judged from finished webs), so the plate says 'about' out loud; Annika bets fifty and loses by a mile; the answer comes at about half way and the film keeps going on how we know",
  cut: "beats: the second species (G. cancriformis, >1,000), the 1-2 s each shove lasts, the old oily-coating history (Hingston), a lab bench with cut-off legs, a three-traits list; lines: 'like rain off a leaf', 'nature's non-stick pan', 'three secrets', 'she does not' (an overclaim: she does avoid most glue), the species' 2019 rename",
  signature: "a glue bead sliding down a branched hair and dripping off the point; the counter racing to ~1,500 under one leg; 'Fifty, I said. And that's each back leg.'",
};

export const CHARACTER = {
  take: "the spider isn't dodging her glue at all; she shoves it about fifteen hundred times a leg and gets away with it because of her feet",
  delight: "the drip tip: a hair shaped so glue runs down it and falls off the point; and the detail that even plain water washes the protection off",
  joke: "b2 the flat contradiction ('Not this foot.'); b8 the bet she'd lose ('Sixty if she's fussy.'); b11 her corrected bet; b13 re-coating with her mouth, said straight",
  after: "b11: 'Fifty, I said. And that's each back leg.' (a correction of her own bet, then the next fact, no number read back)",
  bit: "the honest shrug (b13: 'Nobody's checked.'), once; hello late, fused with the follow line (b14); the leak is b15, plain: never add a joke to it",
};

// the share-first pace (format.md 2a): speed 1.1 on the take, tempo tuned on the free dry run to about 3.4 words a second
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.4, speed: 1.1, tempo: 1.0 };

const one = (beat, times, file, level) => times.map((x) => ({ at: `${beat}+${x}`, file, level }));
const SFX = [
  { at: "b1+0.5", file: "foley/velvet-rope-twang-t1", level: -7 },
  { at: "b2+2.4", file: "foley/velvet-rope-twang-t2", level: -7 },
  { at: "b3+0.2", file: "foley/velvet-rope-twang-t3", level: -6 },
  ...one("b4", [0.9, 2.1, 3.3], "foley/velvet-rope-twang-t1", -8),
  { at: "b5+0.1", file: "transitions/whip-swish-air-t1", level: -7 },
  { at: "b6+1.6", file: "foley/single-sad-drip-t1", level: -5 },
  { at: "b7+0.4", file: "foley/velvet-rope-twang-t3", level: -9 },
  { at: "b8+3.0", file: "ui/soft-blip", level: -6 },
  { at: "b9+0.0", file: "transitions/soft-push-swell", level: -6 },
  { at: "b11+0.4", file: "foley/velvet-rope-twang-t2", level: -8 },
  { at: "b12+2.4", file: "foley/rubber-toy-squeak-t1", level: -9 },
  { at: "b13+0.8", file: "foley/tiny-sip-slurp-t1", level: -7 },
  { at: "b15+0.0", file: "transitions/soft-push-swell", level: -6 },
  { at: "b16+0.0", file: "transitions/whip-swish-air-t2", level: -7 },
];

export default {
  title: "why don't spiders stick to their webs?",
  bpm: 108,
  voice: VOICE,
  question: "why don't spiders stick to their webs?",
  follow: { arm: "line", line: "I'm here for the methods sections." },
  close: { closeDur: 1.1, scale: 0.26 },
  // one dominant hue: deep rainforest green (low gold sun behind); kept: the gold silk and amber glue, and the vermilion square
  grade: { hue: 140, pull: 0.08, keep: [40, 12], keepWidth: 26, satCap: 0.95, vibrance: 0.3, gamma: 0.96, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one climb (O2): shoves by one back leg, ticked at the shoves the picture shows, raced to the paper's estimate, frozen there
    label: "shoves, one back leg", unit: "", start: 0, decimals: 0, maxWidth: 740,
    segments: [
      { at: "b1+0.5", from: 0, to: 1, over: 0.1, ease: "linear", label: "shoves, one back leg", text: null },
      { at: "b2+2.4", from: 1, to: 2, over: 0.1, ease: "linear", label: "shoves, one back leg", text: null },
      { at: "b4+0.9", from: 2, to: 5, over: 2.5, ease: "linear", label: "shoves, one back leg", text: null },
      { at: "b9+0.0", from: 5, to: SHOVES, over: 2.7, ease: "in", label: "shoves, one back leg", text: null },
      { at: "b10+0.0", from: SHOVES, to: SHOVES, over: 0.05, label: "shoves per leg, per web", text: "~1,500" },
      { at: "b16+0.6", from: 0, to: 0, over: 0.05, label: "shoves, one back leg", text: null },
    ],
    payoffAt: "b10+0.1",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Briceño and Eberhard, \"Spiders avoid sticking to their webs: clever leg movements, branched drip-tip setae, and anti-adhesive surfaces\", Naturwissenschaften 99(4):337-341 (2012), doi:10.1007/s00114-012-0901-9. The ~1,500 is the paper's estimate, judged from finished webs, of how often each hind leg of a golden orb-weaver (Nephila clavipes) pushes a sticky line while building one orb.",
    instagram: { caption: "why don't spiders stick to their own webs?\nnot because they avoid the glue. one back leg shoves it about 1,500 times per web. the feet are covered in branched hairs that barely touch it, and a coating that washes off, even in water.\nsource: briceño & eberhard, naturwissenschaften, 2012", hashtags: ["spiders", "spiderweb", "animalfacts", "science", "whyarcade"] },
    tiktok: { caption: "why don't spiders stick to their own webs? one back leg shoves the glue about 1,500 times per web. hairy feet barely touch it, and they're non-stick. briceño & eberhard, 2012", hashtags: ["spiders", "spiderweb", "animalfacts", "learnontiktok"] },
    youtube: { title: "why don't spiders stick to their webs?", description: "the usual answer is that spiders step around their sticky threads. a 2012 study filmed golden orb-weavers building webs and found the opposite: just before each loop of sticky spiral is fixed to a spoke, a hind leg pushes the glue line, on the order of 1,500 times per leg per web. what saves them is the feet: dense branched hairs cut the contact with the glue, and a surface coating keeps it from holding. legs washed in hexane, or even water, stuck harder.\n\nsource: briceño & eberhard, \"spiders avoid sticking to their webs\", naturwissenschaften 99:337-341 (2012)." },
  },
  sound: {
    music: {
      // composed in code (no generated music): soft mallets in A minor; drops out under the guess so the climb and the number hit
      style: "marimba", key: "A", mode: "minor", progression: ["i", "VI", "III", "VII"], seed: 1500, level: -2,
      sections: [{ from: "b1", energy: 2 }, { from: "b4", energy: 2 }, { from: "b5", energy: 1 }, { from: "b7", energy: 2 }, { from: "b8", energy: 1 }, { from: "b9", energy: 3 }, { from: "b10", energy: 1 }, { from: "b12", energy: 2 }, { from: "b13", energy: 1 }, { from: "b15", energy: 3 }],
    },
    sfx: SFX,
  },
};
