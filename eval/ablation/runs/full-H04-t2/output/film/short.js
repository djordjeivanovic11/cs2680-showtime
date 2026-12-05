// "why don't spiders stick to their webs?" 120 BPM. Annika tells it (voice.speed 1.12 + tempo); `*word*` marks the word the music hits.
// Words on screen are keys only (the question, the live meter, a few labels). Every claim is in research/ledger.md.
// GATE: the number (about 7x, ledger L8) must be checked in the paper before voice; the fallback is in the ledger.
// Route: frame one is one glue bead sliding down one leg hair, macro, the leg lifting clean off a honey-gold thread; pull back to the
// spiny-backed orb weaver standing on her own sticky spiral. Myth one (she only walks the dry spokes) is half true and broken by 14 s:
// she builds the spiral with her back legs in fresh glue, hundreds to thousands of touches a web. Myth two (oily feet) had thin evidence,
// yet a hexane rinse makes a leg cling harder: there is a coating. Then the haircut: hairs off, the leg grips about 7x harder (the square
// hops). Turn two: she was never non-stick; three tricks at once (the answer), the branched setae up close, the careful let-go, the follow
// line, and her line about walking on glue flows back into frame one (the same bead, the same hair).
// Spine: a spider looks non-stick, but she's only barely-stick three ways at once, because branched hairs hold the glue off her leg, a
// coating stops what does touch and she lets go with care; take the hairs away and the leg grips about seven times harder.
export const BEATS = [
  { id: "b1", beats: 7, plate: ["spiders walk on", "their own *glue*"], say: "Every bead on that thread is *glue*. Now look at her feet.", sayAt: 0.5, reveal: true,
    scene: "frame one: extreme macro, one honey-gold glue bead sliding down a single dark leg hair; the leg tip lifts clean off a beaded thread at 0.5 s; pull back through the beads to the spiny-backed orb weaver (white shell, black spots, six red spines) standing on her sticky spiral, backlit at dawn; the meter 'grip on glue 1.0x' already live" },
  { id: "b2", beats: 6, plate: ["so why don't", "they *stick*?"], say: "I'm Annika. My bet: she only walks the *dry* ones.", sayAt: 0.1,
    scene: "her eye view across the web: the spokes drawn dull and matte, the spiral glittering with beads; she steps onto a spoke and the camera tilts with her" },
  { id: "b3", beats: 8, plate: ["dry spokes,", "sticky *spiral*"], say: "Fair, partly. The glue only goes on the part built to catch *dinner*.", sayAt: 0.1, reveal: true,
    scene: "top-down on the orb: the spokes and frame stay pale; the spiral lights up honey-gold ring by ring from the edge to the hub" },
  { id: "b4", beats: 8, plate: ["legs *in*", "the glue"], say: "Except she lays that spiral herself, back legs pressing fresh glue all the way *round*.", sayAt: 0.1, turn: true,
    scene: "she spins the capture spiral: a hind leg reaches out, draws the new beaded line and taps it onto a spoke, again and again, quick and rhythmic; the camera rides behind her as she circles" },
  { id: "b5", beats: 6, plate: ["hundreds to *thousands*", "of touches a web"], src: "smithsonian, 2012", say: "Tiptoeing doesn't cover *that*.", sayAt: 0.6, reveal: true,
    scene: "the spiral nearly finished; every place her leg touched the glue leaves a tiny spark, hundreds of them across the orb; she pauses mid-reach and looks at her own foot" },
  { id: "b6", beats: 7, plate: ["oily *feet*?"], say: "The other old answer. The evidence for it was, politely, *thin*.", sayAt: 0.1, turn: true,
    scene: "close on her foot: a glossy sheen slides over it like oil, then flickers and half fades, as if the picture isn't sure; her leg twitches" },
  { id: "b7", beats: 8, plate: ["briceño", "& *eberhard*"], say: "So two biologists filmed her up close, then tested single legs. Yes. Just the *leg*.", sayAt: 0.1, reveal: true,
    scene: "dissolve to a lamp-lit lab bench: a camera with a close-up lens on a tripod; one spider leg lies on a glass slide under the lamp, a single sticky thread strung on a tiny frame beside it; tweezers hover" },
  { id: "b8", beats: 7, plate: ["so there's", "a *coating*"], say: "They rinsed one in hexane, a solvent, and it clung to the glue *harder*.", sayAt: 0.1, reveal: true,
    scene: "the leg dips into a small glass dish of clear solvent and lifts out; pressed to the thread, the thread stretches before it lets go with a twang; the meter dims (no figure is claimed here)" },
  { id: "b9", beats: 8, plate: ["now the *hairs*", "come off"], say: "Then the nerdiest haircut in biology. How much stickier would you *guess*?", sayAt: 0.1, turn: true,
    scene: "orbit round the leg in its clamp: fine tweezers lift hairs away one by one, the leg left smooth on one side; a pull gauge clips onto the thread; hold on the gauge for the guess" },
  { id: "b10", beats: 6, plate: ["about *7x*", "stickier"], src: "briceño & eberhard, 2012", reveal: true,
    scene: "the gauge pulls the shaved leg off the thread: the thread bows, stretches long, the meter rolls 1.0x to 7.0x and the square hops; the voice rests; the 'Whaaaat?' plays alone" },
  { id: "b11", beats: 4, plate: [], say: "I'd have guessed double. I'd have *lost*.", sayAt: 0.2,
    scene: "the thread finally snaps free and the shaved leg swings on the gauge; hold" },
  { id: "b12", beats: 6, plate: ["not *non*-stick"], say: "She's been negotiating with that glue the whole *time*.", sayAt: 0.1, turn: true,
    scene: "back to the web at full dawn: the spider on her spiral, every foot touching glue, beads trembling under her as she shifts her weight" },
  { id: "b13", beats: 10, plate: ["three tricks,", "all at *once*"], say: "Branched hairs hold the glue off her leg, a coating stops what does touch, and she lets go *gently*.", sayAt: 0.1, answer: true,
    scene: "one foot on one thread, cut away like a diagram in light: the hairs hold the beads off the skin, a thin bright sheen on the leg, an arrow-free slow lift; three small glints mark the three, one after another, on the words" },
  { id: "b14", beats: 8, plate: ["*setae*", "(leg hairs)"], say: "Up close, every hair branches, and a glue bead slides along it instead of hugging the *leg*.", sayAt: 0.1, reveal: true,
    scene: "macro again: a single branched hair like a tiny bottle brush; a glue bead touches its tip and slides down the hair, never reaching the leg's skin; the camera follows the bead" },
  { id: "b15", beats: 5, plate: ["a *careful*", "let-go"], say: "I'd have yanked. She takes her *time*.", sayAt: 0.1,
    scene: "slow motion: her foot releases a sticky thread with a slow, deliberate lift; the thread springs back unharmed, beads swaying" },
  { id: "b16", beats: 4, plate: [], say: "I read the methods sections so you *don't*.", sayAt: 0.1, follow: true,
    scene: "the spider turns her front toward us, one foreleg raised, then goes back to work" },
  { id: "b17", beats: 7, plate: [], say: "All that glue, and she walks it like a floor. Lovely, *actually*.", sayAt: 0.1,
    scene: "push in from the whole web to one foot, down to one hair and one honey-gold bead sliding: exactly frame one (the loop)" },
  { id: "b18", beats: 2, plate: [], scene: "close (overlay)" },
];

// Ten alternative first beats (hook_check.py); BEATS[0] is the chosen one (the glue bead on one hair, macro).
export const OPENINGS = [
  { id: "o1", beats: 6, plate: ["spiders walk on", "their own *glue*"], say: "Every bead on that thread is *glue*. Now look at her feet.", sayAt: 0.5, scene: "the glue bead on one hair, pull back to the spider (chosen)" },
  { id: "o2", beats: 6, plate: ["shave a spider's leg.", "*watch*."], say: "Two biologists did this on purpose.", sayAt: 0.5, scene: "the lab bench, tweezers lifting hairs off one leg" },
  { id: "o3", beats: 6, plate: ["her web is *glue*.", "she's fine."], say: "Every step she takes is on her own glue.", sayAt: 0.5, scene: "top-down, the spider crossing the glittering spiral" },
  { id: "o4", beats: 6, plate: ["is a spider", "*non-stick*?"], say: "Short answer: no. Long answer: sort of.", sayAt: 0.5, scene: "a foot pressing a beaded thread, the thread bowing" },
  { id: "o5", beats: 6, plate: ["*oily* feet?", "half right"], say: "You've heard the oily-feet story. The proof was thin.", sayAt: 0.5, scene: "a sheen sliding over a spider's foot, fading" },
  { id: "o6", beats: 6, plate: ["*7x* stickier", "without hair"], say: "Take the hairs off and look what happens.", sayAt: 0.5, scene: "the gauge, the thread stretching long" },
  { id: "o7", beats: 6, plate: ["this leg got", "a *haircut*"], say: "For science. Mostly for science.", sayAt: 0.5, scene: "a single leg on a glass slide under a lamp" },
  { id: "o8", beats: 6, plate: ["*thousands* of touches.", "zero stuck."], say: "She builds the sticky part with her feet.", sayAt: 0.5, scene: "a hind leg tapping new glue onto a spoke, fast" },
  { id: "o9", beats: 6, plate: ["which threads", "are *sticky*?"], say: "Pick one. She already knows.", sayAt: 0.5, scene: "two threads side by side, one dull, one beaded" },
  { id: "o10", beats: 6, plate: ["her socks", "are *hairy*"], say: "And that's most of the trick.", sayAt: 0.5, scene: "macro on the branched hairs of one foot" },
];

export const CHOICES = {
  default: "a garden spider on a dewy web with a fly stuck beside her; 'spiders have oily feet' or 'they only step on the dry threads'; a big friendly spider hero; a list of reasons; ends on 'nature is amazing'",
  collision: "a thread made of glue / an animal standing on it, pressing it hundreds to thousands of times; and the cure for sticking is a haircut, because hair should make things stickier",
  ours: "the detail nobody shows (one glue bead sliding down one leg hair) opens and closes it; both myths are half right and get broken with a picture; the payoff is a leg taken to a lab and shaved, gripping about 7x harder; the hero is the spiny-backed orb weaver from the actual study",
  constraint: "no prey on screen, ever: no fly, no struggle, no wrapped bug; the glue only ever touches the spider and the lab's thread",
  risk: "the second hero is a single severed leg in a clamp, played tender and nerdy rather than gross; and the number rests on a ratio we must still read first-hand in the paper (GATE)",
  cut: "cut a beat on the auxiliary spiral the spider eats as she builds (true, lovely, a second idea); cut 'drip-tip' as a spoken term (one insider word is enough: setae); cut a fly-in-the-web comparison",
  signature: "a scientist shaving a spider's leg with tweezers, and the leg grabbing the glue about seven times harder; 'She's been negotiating with that glue the whole time.'",
};

export const CHARACTER = {
  take: "a spider isn't immune to her own glue at all; she's in a careful truce with it, three ways at once, and two biologists proved it by giving one leg the nerdiest haircut in biology",
  delight: "the people who checked (Briceño and Eberhard, on screen) and the detail one level down: a glue bead that slides along a branched hair instead of touching the leg",
  joke: "b3 'Fair, partly.' (the flat contradiction on her own bet); b5 'Tiptoeing doesn't cover that.'; b6 'politely, thin'; b7 'Yes. Just the leg.'; b9 'the nerdiest haircut in biology'; b11 the bet she'd lose; b15 'I'd have yanked.'",
  after: "b11: a correction of her own guess, 'I'd have guessed double. I'd have lost.' (never the number read back)",
  bit: "the counter: she credits who measured (Briceño and Eberhard, named on the b7 plate; the line points at them)",
};

// speed 1.12 is the paid take's delivery; tempo is the free atempo on top (tune on the dry run to 3.2-3.7 words a second)
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.6, speed: 1.12, tempo: 1.4 };

export default {
  title: "why don't spiders stick to their webs?",
  bpm: 120,
  voice: VOICE,
  question: "why don't spiders stick to their webs?",
  // the follow test (D-062): one true reason to follow on b16, fresh from this film
  follow: { arm: "line", line: "i read the methods sections so you don't" },
  close: { closeDur: 1.1, scale: 0.28 },
  // one dominant hue: honey amber (backlit dawn glue, lamp-lit bench); kept: the spider's red spines, her white shell
  grade: { hue: 38, pull: 0.12, keep: [4, 48], keepWidth: 24, satCap: 0.92, vibrance: 0.3, gamma: 0.96, shadow: 0.28, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    // the live gauge: how hard one leg holds the sticky silk, relative to a normal leg (1.0x). It sits at 1.0x from frame one
    // (her legs on the glue, not stuck), dims during the hexane beat (no figure is claimed for it), rolls to about 7.0x when the
    // shaved leg is pulled off (ledger L8, GATE), the square hops there, and resets to 1.0x for the loop.
    label: "grip on glue", unit: "x", start: 1.0, decimals: 1,
    segments: [
      { at: "b1", over: 0.01, from: 1.0, to: 1.0, decimals: 1 },
      { at: "b10+0.2", over: 2.0, from: 1.0, to: 7.0, ease: "inOut", decimals: 1, label: "grip on glue, hairs off" },
      { at: "b12", over: 0.01, from: 1.0, to: 1.0, decimals: 1, label: "grip on glue" },
    ],
    payoffAt: "b10+2.2",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Briceño & Eberhard 2012, Naturwissenschaften 99:337-341 (doi 10.1007/s00114-012-0901-9); Smithsonian release SI-110-2012. See research/ledger.md.",
    instagram: { caption: "why don't spiders stick to their webs? they touch their own glue hundreds to thousands of times building one web. three things save them: branched leg hairs that hold the glue off the leg, a coating that won't grip it, and a careful let-go. take the hairs off a leg and it grips the silk about 7 times harder.\nsource: briceño & eberhard, naturwissenschaften, 2012", hashtags: ["spiders", "spiderweb", "biology"] },
    tiktok: { caption: "why don't spiders stick to their webs? hairy legs, a coating and careful steps. shave the hairs off and a leg grips the glue about 7x harder. source: briceño & eberhard, 2012", hashtags: ["spiders", "spiderweb", "biology", "learnontiktok"] },
    youtube: { title: "why don't spiders stick to their webs?", description: "a spider presses her legs into her own glue hundreds to thousands of times building one web. she doesn't stick because branched leg hairs hold the glue off the leg, a coating stops what touches, and she lets go carefully. with the hairs removed, a leg held the sticky silk about 7 times harder.\nsource: r. d. briceño & w. g. eberhard, naturwissenschaften 99:337-341 (2012); smithsonian release, march 2012.", hashtags: ["spiders", "spiderweb", "biology"] },
  },
  sound: {
    music: {
      // not generated (the owner decides the spend; dry run and estimate first). Re-cut sections to the measured beats after the voice.
      eleven: {
        take: 1, lengthMs: 63000,
        plan: {
          positive_global_styles: ["delicate plucked strings and a soft kalimba", "light brushed percussion, a warm upright bass", "glassy little bells like dew catching light", "120 BPM", "A major", "curious, tender and a little sly", "clear on a phone speaker", "instrumental"],
          negative_global_styles: ["vocals", "singing", "choir", "horror", "creepy", "synthwave", "8-bit chiptune", "dubstep", "epic orchestral", "slow ballad"],
          sections: [
            { section_name: "the bead", positive_local_styles: ["starts instantly on the downbeat with a bright kalimba pluck", "light and open"], negative_local_styles: ["intro", "fade in", "silence"], duration_ms: 10500, lines: [] },
            { section_name: "she builds it", positive_local_styles: ["a quick tapping groove, plucks on every step", "busier, then a stop"], negative_local_styles: ["loud"], duration_ms: 7000, lines: [] },
            { section_name: "the lab", positive_local_styles: ["pizzicato tiptoe, a sneaky curious bass line", "room for talking"], negative_local_styles: ["horror"], duration_ms: 11000, lines: [] },
            { section_name: "the number", positive_local_styles: ["sparse, one held bell and a soft pad, space for the voice to rest", "then a stretching rising slide and a bright hit"], negative_local_styles: ["busy"], duration_ms: 5000, lines: [] },
            { section_name: "three tricks", positive_local_styles: ["warm full groove, plucks and brushes, confident"], negative_local_styles: ["loud", "busy"], duration_ms: 17000, lines: [] },
            { section_name: "the loop", positive_local_styles: ["the opening kalimba pluck returns and keeps playing to the last beat", "ends mid-phrase as if it loops"], negative_local_styles: ["final chord", "ritardando", "fade out", "ending"], duration_ms: 12500, lines: [] },
          ],
        },
      },
      style: "pluck", key: "A", mode: "major", seed: 214, level: -1, drums: "brush",
      sections: [
        { from: "b1", energy: 3 }, { from: "b4", energy: 4 }, { from: "b6", energy: 2 }, { from: "b7", energy: 3 }, { from: "b9", energy: 2 },
        { from: "b10", energy: 1 }, { from: "b12", energy: 3 }, { from: "b14", energy: 2 }, { from: "b16", energy: 3 }, { from: "b18", energy: 3 },
      ],
      hits: [
        { at: "b1", word: "glue", kind: "impact" },
        { at: "b4", word: "round", kind: "impact" },
        { at: "b6", word: "thin", kind: "bass" },
        { at: "b8", word: "harder", kind: "impact" },
        { at: "b11", word: "lost", kind: "bass" },
        { at: "b13", word: "gently", kind: "impact" },
      ],
      drops: [{ at: "b9+3.0", beats: 2, tail: "cut" }],
    },
    sfx: [
      { at: "b1+0.0", file: "ui/soft-blip", level: -6 },
      { at: "b4", file: "transitions/whip-swish-air-t1", level: -5 },
      { at: "b7", file: "transitions/dive-whoosh", level: -2 },
      { at: "b8+2.0", file: "ui/heavy-toggle-click-lock-t1", level: -4 },
      { at: "b10+2.2", file: "ui/enamel-glint-shimmer-t1", level: -5 },
      { at: "b17", file: "transitions/whip-swish-air-t2", level: -5 },
    ],
  },
};
