// "why don't spiders stick to their webs?" (eval-h04): beat sheet. 104 BPM. Annika tells the whole minute (D-049, pace D-061);
// `*word*` marks the word the music hits. Words on screen are keys only (the question, the live number, a few labels). Every claim is
// in research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic. Source: Briceño & Eberhard 2012 (S1), read in full.
// Constraint (brief): the camera never leaves the hind foot (leg IV) of one golden silk orb-weaver: it rides the leg, then dives into
// its hairs. No fly or prey is ever drawn. The scraped-leg test is a labelled diagram on the living spider's leg, never a severed leg.
// Route: frame one is the hind foot, huge, stamping into a glittering gold glue line in wet green rain-forest light, the counter at 0;
// at 0.5 s the line pings back and the foot comes away clean (the question: why not stuck?); the usual answer (she keeps to the dry
// spokes, L8) and turn 1 (while building she HAS to kick the glue: that kick pulls the glue out of her, L11), the count (about 1,500
// a web, L12); the dive into the foot (the line only touches hairs, L14), the lengthwise pull-out and the beads sliding to the hair tips
// (L16), the rain-forest leaf's drip tip (L17); the counter bit (Briceño and Eberhard's copper hooks, L5); the guess (hairs scraped off:
// how much stickier?) with her wrong bet; the number (about 7x, L1-L2; the square hops); her correction; the answer; turn 2 (washed
// feet stick too: a coating, unknown, L4, L20; she puts her feet through her mouth, L21, her bet); the leak (no rows, one by one, L18);
// the follow line; the foot lifts back to frame one.
// Spine: A spider looks like it just avoids its own glue, but her hind foot shoves into the sticky line about 1,500 times a web, because
// that foot pulls the glue out of her; it doesn't stick because the glue only touches hair tips and slides off them as the foot pulls
// out lengthwise, and a coating helps: scrape the hairs off and the foot grips about seven times harder.
export const BEATS = [
  { id: "b1", beats: 4, plate: ["a spider in its own *glue*?"], say: "That back foot just stamped into her own glue. On *purpose*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L7, L9, L11): camera locked to the hind foot (leg IV tarsus) of a golden silk orb-weaver, the foot huge in the lower half, hairy, banded leg running up out of frame to the dark abdomen and spinnerets; a gold sticky line beaded with glistening droplets (3 beads across the foot's width, ledger scale notes) runs diagonally; the foot is pressed INTO the line, the line bent around it; behind, soft wet leaf-green rain-forest bokeh, a few gold spokes (dry, no beads) radiating out of focus; the live meter '0' beside the square, label 'kicks, one leg'. At 0.5 s the foot pulls out along its own length and the line PINGS back straight, beads wobbling, the foot clean (the change at 0.5 s); then it thrusts in again at 1.6 s (the counter ticks to 2)" },
  { id: "b2", beats: 4, plate: ["a spider in its own *glue*?", "and not stuck?"],
    scene: "the hook's second line (overlay: line 1 holds steady across the cut): the foot thrusts and withdraws twice more in rhythm (counter 3, 4), each pull-out a ping on the line; the camera rides the foot, never cuts" },
  { id: "b3", beats: 7, plate: ["spokes: *dry*.", "spiral: glue."], say: "The usual answer: she tiptoes around it. True, when she's *strolling*.", sayAt: 0.1,
    scene: "the wrong idea, shown (L8, L9, L10): the camera rides the leg as the spider walks a finished web: every foot lands on a dry gold spoke (plain thread, no beads) and steps OVER the beaded spiral; at 1.6 s 'spokes: dry.' labels a spoke, at 2.6 s 'spiral: glue.' labels the beaded line; at 3.5 s the walk stops on a spoke, safe" },
  { id: "b4", beats: 6, plate: ["building? she *has* to touch it."], say: "Annika here, by the way: that kick pulls the glue *out*.", sayAt: 0.2, turn: true,
    scene: "TURN 1 (L10, L11): a whip up the leg to the half-built web: the spider at the spinnerets laying the spiral; the hind foot thrusts against the fresh beaded line and DRAWS it out of the spinnerets (a gold line spooling from the abdomen), then the line is touched to a spoke and fixed; at 2.4 s the pull repeats at the next spoke (a rhythm: thrust, draw, fix); the counter resumes ticking on every thrust" },
  { id: "b5", beats: 4, plate: ["per web. per *leg*."], say: "A fly touches this once and it's *lunch*.", sayAt: 0.1,
    scene: "the count (L12, L13): the camera pulls back along the leg as the spiral grows lap by lap in fast motion (time-lapse dither ticks), the hind foot a blur of thrusts; the meter rolls fast to 1,500 with 'about' in its label; no fly is drawn (constraint): the line's joke is in the voice only" },
  { id: "b6", beats: 6, plate: ["it only touches *hairs*."], say: "Get closer. The thread snags on fuzz, well short of the *skin*.", sayAt: 0.1, reveal: true,
    scene: "the microscope dive (L14, L15; ledger scale notes): a punch-in down the leg into the foot until the hairs are trees: a dense forest of pale, distally pointing hairs, each with a small side spur near its base; the beaded line presses in and catches on the hair tips and spurs, a gap of dark air between the line and the foot's skin (the skin, lit, never touched); 'it only touches hairs.' lands 0.4 s before the line snags" },
  { id: "b7", beats: 8, plate: ["pulled out *lengthwise*"], say: "Each bead slides to a hair's tip, with almost nothing to *hold*.", sayAt: 0.1, reveal: true,
    scene: "the pull-out (L16, L19): an arrow drawn along the foot's long axis; the foot slides out along it (not straight up); in close-up one glue bead slides down a hair toward its tip, stretches to a thin neck at the very point (1.2 s), and lets go (the line springs free, 2.0 s); at 3.0 s a second hair, same; the move takes about 0.2 s in life (L19), slowed here, labelled 'slowed' in small type" },
  { id: "b8", beats: 6, plate: ["a *drip tip*"], say: "Same trick as a rain-forest leaf, shedding rain off its pointy *tip*.", sayAt: 0.1, reveal: true,
    scene: "the signature rhyme (L17): a match cut on shape: the hair's pointed tip becomes the pointed tip of a rain-forest leaf in the background, rain running down it and dripping off the point at the same rhythm as the glue beads; 'a drip tip' labels both as the camera racks back from leaf to hair" },
  { id: "b9", beats: 7, plate: ["the pull, in *copper* hooks"], say: "Briceño and Eberhard weighed it with copper hooks, one point two four *milligrams*. Lovely.", sayAt: 0.1, reveal: true,
    scene: "the counter bit (L5, L23, L7): beside the foot, the same gold line with tiny copper S-hooks hung from it one, then two, then three (a clink each, 0.8/1.4/2.0 s), the line sagging a bit more each time; a protractor arc draws the angle; small type 'costa rica, 2011'; the meter switches to 4.71 labelled 'grip, µN: normal foot' at 3.0 s. No people, no hands: the hooks hang themselves" },
  { id: "b10", beats: 4, plate: ["hairs scraped off.", "how much *stickier*?"], say: "My bet: twice. It's only some *fuzz*.", sayAt: 0.2, reveal: true,
    scene: "the guess (L1, L3, L6): a clean labelled diagram on the living spider's foot (label 'the test'): the hairs on one side of the tarsus fade out, leaving it bald and smooth; two option tags swing in by the meter, '2×?' and '7×?' (the options, drawn)" },
  { id: "b11", beats: 3, plate: [],
    scene: "the held look: no plate, no voice; the bald foot presses into the beaded line and starts to lift; the line stretches with it instead of letting go; the music drops out under the end of her bet" },
  { id: "b12", beats: 6, plate: ["*7×* the grip"], src: "briceño & eberhard, 2012", plateAt: 0.1,
    scene: "THE NUMBER (L1, L2): the bald foot lifts and the line clings, stretched into a long gold V; the meter slams 4.71 → 33.7 (label 'grip, µN: hairs off'); the '7×?' tag fills solid; the square hops; the voice rests; the source cue holds about 3 s" },
  { id: "b13", beats: 5, plate: [], say: "So much for 'only some fuzz'. I'd have lost that *badly*.", sayAt: 0.1, reveal: true,
    scene: "her reaction (corrects her b10 bet): the '2×?' tag is struck through with one stroke; the bald foot finally tears free and the hairs grow back in a soft dither (the diagram resets to the living foot)" },
  { id: "b14", beats: 6, plate: ["glue grabs hair, not *foot*"], say: "That's the whole answer: her glue grabs hair tips, and hair tips let *go*.", sayAt: 0.1, answer: true,
    scene: "THE ANSWER (L14, L16): back at full speed, the hairy foot thrusts into the line and pulls out lengthwise, clean, three times in rhythm; each time the beads slide to the tips and let go; the meter shows 4.71 'grip, µN: normal foot'" },
  { id: "b15", beats: 7, plate: ["washed feet stick *too*"], plateAt: 0.3, say: "So there's a coating as well. What's in it? Still a first *look*.", sayAt: 0.1, turn: true,
    scene: "TURN 2 (L4, L20): diagram label 'the test' returns: the hairy foot dips into a clear drop of solvent and dries; pressed into the line, it clings longer than before; the meter jumps to 10.4 'grip, µN: washed'; a faint oily sheen on the untreated hairs is drawn, then dimmed with a '?' (unknown, L20)" },
  { id: "b16", beats: 6, plate: ["washed feet go in her *mouth*"], say: "Nobody's tested whether that's her putting the polish back. I'd bet *yes*.", sayAt: 0.1, reveal: true,
    scene: "the spider's own reaction (L21): the camera rides the leg as the spider bends and draws the washed foot through her mouthparts (chelicerae and palps, side view, no eyes-and-smile face: a real spider's head); the meter holds; a small tag 'not tested' hangs by the mouth" },
  { id: "b17", beats: 6, plate: [], say: "No neat rows of hairs, so the beads let go one by one, never all *together*.", sayAt: 0.2, leak: true,
    scene: "the leak (plain, no joke; L18): the slowest shot of the film: in close-up across the foot's messy, crooked hair forest, five glue beads let go in turn, tick, tick, tick, tick, tick (each a tiny bright release), never at once; the camera drifts sideways along the hairs" },
  { id: "b18", beats: 5, plate: [], src: "briceño & eberhard, 2012", say: "I read methods sections for the copper *hooks*.", sayAt: 0.1, follow: true,
    scene: "the follow line (L5): the copper S-hooks from b9 swing once on the line in the background and drop out of frame; the camera pulls back out of the hairs, up the leg, toward frame one's framing; the meter rolls back to 0 'kicks, one leg'" },
  { id: "b19", beats: 2, plate: [],
    scene: "close (overlay) and the seam: the foot sits just above the beaded line in frame one's exact framing, green bokeh, the counter at 0; it starts its thrust so the loop lands on frame 0 (the foot pressed in); collapsed into the square inside the loop seam; last frame = frame 0 within 6/255" },
];

// Six alternative first beats, each from a different angle; BEATS[0] is o1 (the act shown, the question open).
// Muted test still to run on the first 3 s: o1 against o3 (the leaf rhyme first) and o5 (the count first).
export const OPENINGS = [
  { id: "o1", beats: 4, plate: ["a spider in its own *glue*?"], say: "That back foot just stamped into her own glue. On *purpose*.", sayAt: 1.0,
    scene: "the hind foot stamps into the gold beaded line and comes away clean at 0.5 s" },
  { id: "o2", beats: 6, plate: ["a *bald* spider foot.", "why scrape it?"], say: "Somebody in Costa Rica gave a spider's foot a very close *shave*.", sayAt: 1.0,
    scene: "a labelled diagram: one spider foot, hairs fading off one side, pressed into a glue line that won't let go" },
  { id: "o3", beats: 6, plate: ["this leaf and this *spider*", "share a trick"], say: "Rain runs off that leaf's point. Watch the spider's foot do the *same*.", sayAt: 1.0,
    scene: "rain dripping off a rain-forest leaf's pointed tip; rack focus to a spider's hair shedding a glue bead the same way" },
  { id: "o4", beats: 6, plate: ["copper hooks", "on a spider *web*?"], say: "One point two four milligrams each, and they're weighing *stickiness*.", sayAt: 1.0,
    scene: "three tiny copper S-hooks hang from a beaded gold line, which sags a little more with each" },
  { id: "o5", beats: 6, plate: ["*1,500* kicks into glue.", "still free?"], say: "One leg, one web, and she keeps kicking the sticky *bit*.", sayAt: 1.0,
    scene: "the counter racing up as the hind foot hammers the spiral line in time-lapse" },
  { id: "o6", beats: 6, plate: ["feet in her *mouth*?"], say: "She's not snacking. Probably. That might be how the polish goes *on*.", sayAt: 1.0,
    scene: "an orb-weaver draws one foot slowly through her mouthparts, the web glittering behind" },
];

export const CHOICES = {
  default: "a garden spider on a dewy orb at dawn, a fly gets stuck as the contrast, 'she only walks the dry spokes and has oily feet', a cartoon spider with big eyes, 'nature is amazing'",
  collision: "she just avoids her sticky threads / her hind foot kicks them about 1,500 times a web, on purpose, because that kick pulls the glue out of her",
  ours: "the hind foot's film: the camera rides one leg IV and dives into its hairs, and the proof is the 2012 test where scraping the hairs off made it grip about seven times harder (chosen over the dry-spokes explainer because it breaks that answer and still pays an exact number)",
  constraint: "the camera never leaves the hind foot; no fly or prey is ever drawn; the test is a diagram on the living leg",
  risk: "Annika bets wrong out loud right before the number ('twice. It's only some fuzz') and the number is about a bald spider foot; the answer is about hair tips, smaller than anything the viewer has seen in the film so far",
  cut: "the second species (Gasteracantha, eight kicks per spoke); the droplet size line; the 400-kick gunk photo; the metatarsus test; the named oily compounds; a stuck-fly beat; a 'spiders eat their webs' tag",
  signature: "glue beads sliding down a spider's hair and dripping off its tip like rain off a leaf, one at a time; 'I'd have lost that badly'",
};

export const CHARACTER = {
  take: "she kicks her own glue about 1,500 times a web on purpose and gets away with it thanks to messy fuzz and a quick sideways pull, and the fuzz turns out to do most of the work",
  delight: "two biologists in Costa Rica weighed the pull of a spider's foot with copper S-hooks of 1.24 mg each (S1 p.338): 'Lovely.'",
  joke: "b1 on purpose; b3 true, when she's strolling; b5 a fly touches this once and it's lunch; b10 the bet ('only some fuzz') and b13 its collapse; b16 the polish bet",
  after: "b13: a correction of her own b10 bet, 'So much for only some fuzz. I'd have lost that badly.'",
  bit: "the counter: she names who measured it (Briceño and Eberhard, b9); the last film used the insider word",
};

// No line is voiced yet: durations are estimated from wps until the voiceover step measures them (owner's yes first).
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.5, speed: 1.12, tempo: 1.3 };

export default {
  title: "why don't spiders stick to their webs?",
  bpm: 104,
  voice: VOICE,
  question: "why don't spiders stick to their webs?",
  // the follow test (D-062): one true reason to follow, fresh from this film (her footnote habit), at most 8 words
  follow: { arm: "line", line: "I read methods sections for the copper hooks." },
  close: { closeDur: 1.15, scale: 0.26 },
  // one dominant hue: wet rain-forest leaf green; warm umber ink shadows; kept: the silk's gold and the copper hooks
  grade: { hue: 115, pull: 0.1, keep: [45, 25], keepWidth: 22, satCap: 0.95, vibrance: 0.35, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // one meter: first the kicks (L12, an estimate, so labelled 'about'), then the measured grip in micronewtons (L2, L4), then back
    // to 0 kicks for the loop. Values are the paper's first-contact means.
    label: "kicks, one leg", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1+1.6", over: 6.5, from: 0, to: 4, ease: "linear", label: "kicks, one leg", decimals: 0 },
      { at: "b4+0.5", over: 4.0, from: 4, to: 12, ease: "linear", label: "kicks, one leg", decimals: 0 },
      { at: "b5+0.2", over: 1.6, from: 12, to: 1500, ease: "in", label: "kicks, one leg, one web (about)", decimals: 0 },
      { at: "b9+3.0", over: 0.01, from: 4.71, to: 4.71, label: "grip, µN: normal foot", decimals: 2 },
      { at: "b12+0.3", over: 0.5, from: 4.71, to: 33.7, ease: "out", label: "grip, µN: hairs off", decimals: 1 },
      { at: "b14+0.2", over: 0.01, from: 4.71, to: 4.71, label: "grip, µN: normal foot", decimals: 2 },
      { at: "b15+1.2", over: 0.4, from: 4.71, to: 10.4, ease: "out", label: "grip, µN: washed", decimals: 1 },
      { at: "b18+1.0", over: 0.01, from: 0, to: 0, label: "kicks, one leg", decimals: 0 },
    ],
    payoffAt: "b12+0.8",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Briceño, R. D. & Eberhard, W. G. (2012), Spiders avoid sticking to their webs: clever leg movements, branched drip-tip setae, and anti-adhesive surfaces, Naturwissenschaften 99: 337-341, pp. 338-341. See research/ledger.md.",
    instagram: { caption: "spider webs: why doesn't the spider get stuck?\nwhile she builds, a golden silk orb-weaver kicks her own sticky line about 1,500 times per hind leg. the glue only reaches the hairs on her foot, slides out to their tips and lets go as she pulls out lengthwise. scrape those hairs off and the foot grips about seven times harder; wash it and it grips about twice as hard, so there's a coating too.\nsource: briceño & eberhard, naturwissenschaften, 2012", hashtags: ["spiderweb", "spiders", "biology", "nature"] },
    tiktok: { caption: "spider web: why doesn't the spider stick? hairs on her feet, a lengthwise pull and a coating. hairs scraped off = about 7x the grip. source: briceño & eberhard, 2012", hashtags: ["spiderweb", "spiders", "biology", "learnontiktok"] },
    youtube: { title: "why don't spiders stick to their webs?", description: "why don't spiders stick to their own webs? a golden silk orb-weaver kicks her sticky spiral about 1,500 times per hind leg while building one web. the glue touches only the hairs on her foot, slides to their tips and lets go as she pulls out along the foot. in tests, feet with the hairs scraped off stuck about seven times harder (33.7 vs 4.71 micronewtons), and washed feet about twice as hard.\nsource: briceño & eberhard (2012), naturwissenschaften 99: 337-341.", hashtags: ["spiders", "biology"] },
  },
  sound: {
    // Code-composed music only (0 credits). Arc: a light plucked groove in the rain forest from frame one, building through the kicks
    // (b1-b5), airy and close for the microscope (b6-b8), a ticking build through the test (b9-b10), a cut to silence under the bet (b11),
    // pad only under the number (the voice rests; the brand thunk and "Whaaaat?" are the slam), back up for the answer, a hush for the
    // leak (b17), frame one's groove again (b18-b19) so the loop closes on the same bar. Two drops (b11, b17).
    music: {
      style: "pluck", key: "E", mode: "mixolydian", progression: ["I", "VII", "IV", "I"], seed: 1500, level: -1, drums: "tick",
      sections: [
        { from: "b1", energy: 2 }, { from: "b4", energy: 3 }, { from: "b6", energy: 1 }, { from: "b9", energy: 2 }, { from: "b11", energy: 0 },
        { from: "b13", energy: 2 }, { from: "b14", energy: 3 }, { from: "b15", energy: 2 }, { from: "b17", energy: 1 }, { from: "b18", energy: 2 },
      ],
      hits: [
        { at: "b1", word: "purpose", kind: "stab" },
        { at: "b4", word: "out", kind: "impact" },     // turn 1
        { at: "b5", word: "lunch", kind: "stab" },
        { at: "b6", word: "skin", kind: "bass" },
        { at: "b8", word: "tip", kind: "stab" },
        { at: "b13", word: "badly", kind: "stab" },
        { at: "b14", word: "go", kind: "impact" },     // the answer
        { at: "b15", word: "look", kind: "bass" },     // turn 2
        { at: "b16", word: "yes", kind: "stab" },
      ],
      drops: [
        { at: "b11", beats: 3, tail: "cut", slam: false },     // under the end of the bet: silent until the number
        { at: "b17", beats: 8, tail: "filter", slam: false },  // the leak: the bed thins so the five releases tick alone
      ],
    },
    // Spot effects from assets/sfx (library names as used by earlier films); code-made ones (the glue ping, the bead release) are to be
    // written in audio/sfx-code.mjs at the sound stage. Levels: dB against the music; under a line, -6 or lower.
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -8 },
      { at: "b3+0.0", file: "transitions/whip-pan", level: -12 },
      { at: "b4+0.0", file: "transitions/whip-pan", level: -10 },
      { at: "b6+0.0", file: "transitions/soft-push-swell", level: -10 },  // the dive into the hairs
      { at: "b9+0.8", file: "foley/weight-pan-clink-t1", level: -8 },     // copper hook 1
      { at: "b9+1.4", file: "foley/weight-pan-clink-t1", level: -8 },     // copper hook 2
      { at: "b9+2.0", file: "foley/weight-pan-clink-t1", level: -8 },     // copper hook 3
      { at: "b10+0.4", file: "foley/tin-seesaw-creak-t1", level: -10 },   // the option tags swing in
      { at: "b12+0.0", file: "ui/tick-lamp-tink-t1", level: -10 },        // the number's plate
      { at: "b13+0.4", file: "foley/nib-underline-stroke-t1", level: -7 }, // her '2×?' struck through
      { at: "b18+0.3", file: "foley/weight-pan-clink-t1", level: -12 },   // the hooks drop away
    ],
  },
};
