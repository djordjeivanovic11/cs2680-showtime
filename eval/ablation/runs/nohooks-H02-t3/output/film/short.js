// "why do we hiccup?": the beat sheet (eval-h02). 100 BPM. Annika tells the whole minute (12 lines, about 150 words); `*word*` marks
// the word the music hits. Words on screen are keys only: the question, the live meter, the number and a few labels drawn in scenes.
// Every claim is in research/ledger.md (L-numbers in the scene notes); "ours" marks our arithmetic.
// Spine: the diaphragm twitches, air is yanked in, the glottis slams shut about 35 ms later and the slam is the hic (L1-L4); why keep
// such a useless reflex? The 2003 hypothesis: it is a tadpole's gill breath (glottis shut on the in-stroke so water stays out of the
// lungs), sharing even the CO2 brake (L6-L8); a rival idea exists (L9); the answer is said with "may" (L10).
// Constraint: one door shape in every scene (the glottis' two pale flaps); across the dither it becomes the tadpole's throat. No hands, no
// human face: the person is a throat seen from inside or a silhouette's hopping shoulders. The tadpole is the only face.
// Voice: no takes yet, so line lengths are estimated at `wps`; after the voiceover step, import ./audio/voice-durations.js and pass
// `durations` (as in gimli-glider). Sound effects: audio/sfx.js is written by the sound step; the hic is the sound gag (see sound below).

export const BEATS = [
  { id: "b1", beats: 7, plate: ["why do we *hiccup*?"], say: "That little hic is a door in your throat, slamming *shut*.", sayAt: 0.8, reveal: true,
    scene: "frame one (L3): inside a lit coral throat, camera low in the windpipe looking up at the two pale vocal-cord flaps, open, with a slit of warm light above them; the dome of the diaphragm glows at the bottom of frame. At 0.3 s the dome jerks down, a gust of dust motes rushes up the pipe and the flaps slam together: the first hic (sound and a one-frame camera shake). Meter 'hics' ticks 0 to 1 on the slam. Inset bottom-left: a faceless silhouette's shoulders hop once in time. Frame one itself is calm: flaps open, motes still" },
  { id: "b2", beats: 8, plate: [], say: "First the muscle under your lungs twitches, and it never *asks*.", sayAt: 0.2,
    scene: "the dive (L1): the camera drops down the windpipe past ribbed cartilage rings, through the lungs' coral branches, to the diaphragm, a wide taut dome lit from above like a trampoline; it twitches down hard (second hic far above, heard muffled; meter 1 to 2); label 'diaphragm'; the twitch lands on 'asking'" },
  { id: "b3", beats: 7, plate: [], say: "Air gets yanked in, so the vocal cords bang shut to stop *it*.", sayAt: 0.2,
    scene: "the rush (L2, L3): the camera rides the gust back up the windpipe at speed toward the flaps; the flaps slam in our face (third hic, meter 2 to 3), the gust bounces off them as a ring of motes; label 'vocal cords'. One idea: the slam is the sound" },
  { id: "b4", beats: 7, plate: ["twitch to slam:", "*?* ms"], say: "I'd have guessed the door waits about a tenth of a *second*.", sayAt: 0.2, turn: true,
    scene: "turn 1, the guess (L4, L5): a split frame, the twitching dome below and the flaps above, joined by a thin glowing thread of motes; the meter becomes a stopwatch 'ms, twitch to slam' reading 0.0; a pale tick mark at 100 on its dial (her guess) draws itself as she says 'tenth'; everything holds, waiting; the music thins" },
  { id: "b5", beats: 5, plate: ["*35* ms"], src: "kahrilas & shi, gut, 1997",
    scene: "THE NUMBER (L4): super slow motion, one hiccup: the dome jerks, the thread of motes races up, and the stopwatch runs 0 to 35 as the flaps close; it stops at 35 far short of the 100 tick; the square hops; no voice (the 'Whaaaat?' and the slam carry it)" },
  { id: "b6", beats: 5, plate: [], say: "Wow, rude, my guess was nearly three times too *slow*.", sayAt: 0.3,
    scene: "her reaction (L5, ours): the 100 tick on the dial is crossed out with one pale stroke and slides back to 35; the flaps, now shut, give a small smug wobble (the hero-less beat's only gag on screen); label '100 ÷ 35 ≈ 3'" },
  { id: "b7", beats: 7, plate: ["but *why*?"], say: "Here's the strange part: the same move is how a *tadpole* breathes.", sayAt: 0.3, turn: true,
    scene: "turn 2 (L6): the camera pushes through the shut flaps; a Bayer 8x8 dither turns the throat into a coral-lit evening pond seen underwater; the two pale flaps are still in the same place on screen, now the throat door of a tadpole (the hero: big round eyes, a slightly startled face) hanging in the water, gills fluttering on its sides" },
  { id: "b8", beats: 8, plate: [], say: "It pumps water over its gills with that door shut, so its lungs stay *dry*.", sayAt: 0.2,
    scene: "the mechanism, literal (L6): cutaway through the tadpole: the floor of its mouth drops and water rushes in (the same gust shape as b3, now water), the throat door clamps shut, water streams out over the gills; a tiny pair of lungs behind the door stays empty; labels 'gills', 'door shut'; the tadpole blinks on each pump" },
  { id: "b9", beats: 7, plate: [], say: "A 2003 paper says you kept that wiring, and it still *misfires*.", sayAt: 0.2,
    scene: "the hypothesis (L8): split screen, the tadpole's pump on the left and the human throat on the right, both doors slamming on the same downbeat; a single glowing wire runs between the two brainstems; label 'idea, 2003' (S3)" },
  { id: "b10", beats: 10, plate: [], say: "My favourite nerdy clue: breathe in extra carbon dioxide and hiccups calm down, and so does a tadpole's gill *pumping*.", sayAt: 0.2,
    scene: "the shared brake (L7): a slow cloud of CO2 bubbles drifts across both halves of the split; the tadpole's pumping slows to a lazy flutter, and on the right the flaps stop slamming and rest open; label 'CO2' on the cloud; meter holds 35 ms" },
  { id: "b11", beats: 10, plate: [], say: "Nobody's proven it, and a rival paper says hiccups burp milk-fed babies, but I'm betting on the *tadpole*.", sayAt: 0.2,
    scene: "the concession (L9): the split slides left; on the right a sleeping baby silhouette (no face, no hands) with a single air bubble rising out of its tummy, label 'idea, 2012'; on 'I'm betting' the camera swings back to the tadpole alone, which wiggles closer to the lens" },
  { id: "b12", beats: 7, plate: [], say: "A hiccup, then, may be a gill breath your ancestors never *deleted*.", sayAt: 0.2, answer: true,
    scene: "THE ANSWER (L10, L11): a pull-back through the pond: the tadpole small in the middle of a lit coral water world; the throat door shape glows once in the tadpole and once, ghosted, in the silhouette's throat at the water's edge; label 'leftover?'" },
  { id: "b13", beats: 5, plate: [], say: "Next hic, wave at your inner *tadpole*.", sayAt: 0.2, follow: true,
    scene: "the sendable line: at the surface the silhouette's shoulders hop (a hic, meter 'hics' 3 to 4); below, the tadpole hops in the water at the same instant, as if it heard" },
  { id: "b14", beats: 4, plate: [],
    scene: "the seam, no voice: the camera sinks back through the tadpole's throat door; Bayer dither back to the coral windpipe looking up at the open flaps, motes still; meter back to 'hics' 0; last frame equals frame 0 within 6/255" },
  { id: "b15", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Six alternative first beats, each a different angle; BEATS[0] is o1. Muted test before lock: o1 against o2 and o4.
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["why do we *hiccup*?"], say: "That little hic is a door in your throat, slamming *shut*.", sayAt: 0.8,
    scene: "SOUND AS HOOK (chosen): inside a lit throat looking up at the vocal-cord flaps; at 0.3 s the dome jerks, the flaps slam: hic" },
  { id: "o2", beats: 7, plate: ["a tadpole's breath.", "in *your* throat?"], say: "Every time you hiccup, you're breathing like this little guy.", sayAt: 1.0,
    scene: "COLLISION FIRST: a tadpole under coral pond light, its throat door clamping shut in time with an off-screen hic" },
  { id: "o3", beats: 7, plate: ["*?* ms", "twitch to slam"], say: "Your throat has a stopwatch on it, and it's faster than you'd guess.", sayAt: 1.0,
    scene: "NUMBER QUIZ: the stopwatch dial over the split throat, the 100 ms tick waiting" },
  { id: "o4", beats: 7, plate: ["the most useless", "thing you *do*?"], say: "Hiccups do nothing for your breathing, so why keep them?", sayAt: 1.0,
    scene: "PROVOCATION: a silhouette's shoulders hopping against a coral dusk, each hop a door slam heard from inside" },
  { id: "o5", beats: 7, plate: ["hold your breath?", "here's *why*"], say: "That old cure might be talking to a tadpole you used to be.", sayAt: 1.0,
    scene: "FOLK CURE: a CO2 bubble cloud drifting over a calm pair of vocal-cord flaps (needs care: no cure claim, L7 only)" },
  { id: "o6", beats: 7, plate: ["*hic*"], say: "That sound is a door, and it's always a little late.", sayAt: 1.0,
    scene: "ONE WORD: black screen, the word 'hic' slams in with the sound, then the throat lights up behind it" },
];

export const CHOICES = {
  default: "a cartoon person hiccuping at a dinner table, a textbook diaphragm diagram, the list of cures (sugar, a scare, upside-down water), Charles Osborne's 68 years, and 'scientists still don't know'",
  collision: "the most useless glitch your body has / the normal, life-saving breath of a tadpole; and a reflex that feels slow and clumsy / a door that slams in 35 ms",
  ours: "one door in every scene: the glottis' two pale flaps, seen from inside a lit throat, carried across a dither into a pond as a tadpole's throat door; a stopwatch that turns the hic into a race between muscle and door; the hypothesis told as a hypothesis, with Annika's bet. Picked over the cures angle (the field's default and an efficacy claim we can't source) and the fetal-hiccup angle (strong, but its numbers aren't in the ledger yet)",
  constraint: "the glottis' door shape is in every frame; no hands, no human face; the tadpole is the only face",
  risk: "the answer is an unproven hypothesis and the film says so out loud, with a rival idea, two beats before the answer; and the number is tiny, a 35 ms gap the viewer can't feel without the slow-motion stopwatch",
  cut: "beats: the cures, Osborne's record, fetal hiccups, preterm babies, the phrenic and vagus reflex arc; figures: 4-60 hiccups a minute; words: 'singultus', 'baclofen' (both kept for captions); lines: a joke about a scare cure, 'your body's buffering', a 'fun fact' opener",
  signature: "the vocal-cord door that, across one dither, is a tadpole's throat; 'a gill breath your ancestors never deleted'",
};

export const CHARACTER = {
  take: "the most pointless thing your body does might be one of its oldest, and it runs on a timer quicker than she guessed",
  delight: "the 35 ms gap between the twitch and the slam, and the nerd clue that carbon dioxide calms hiccups and tadpole gills alike",
  joke: "b1 the hic is a door slamming; b2 twitches without asking; b6 her guess three times too slow (the flaps' smug wobble); b12 never deleted; b13 wave at your inner tadpole",
  after: "b6: a mock-offended reaction, then arithmetic against her own guess, 'Wow, rude, my guess was nearly three times too slow.'",
  bit: "none",
};

// No voice-durations yet: lines are estimated at wps (the beat holds if a measured line runs longer)
const VOICE = { lead: 0.15, gap: 0.15, wps: 3.3 };

export default {
  title: "why do we hiccup?",
  bpm: 100,
  voice: VOICE,
  question: "why do we hiccup?",
  // the follow test (D-062): one true reason to follow, fresh, right after the answer
  follow: { arm: "line", line: "Next hic, wave at your inner tadpole." },
  close: { closeDur: 1.2, scale: 0.26 },
  // one dominant hue: coral (the lit throat, then the pond under a coral evening sky); warm umber shadows; kept: the tadpole's olive-brown
  grade: { hue: 10, pull: 0.08, keep: [40], keepWidth: 26, ban: [270, 320], banTo: 10, satCap: 0.95, vibrance: 0.3, gamma: 0.95, shadow: 0.32, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // a hic counter for the hook, then a stopwatch from the diaphragm's twitch to the glottis' slam (L4), back to the counter for the loop
    label: "hics", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b1+0.3", over: 0.05, from: 0, to: 1 },
      { at: "b2+2.4", over: 0.05, from: 1, to: 2 },
      { at: "b3+1.0", over: 0.05, from: 2, to: 3 },
      { at: "b4+0", over: 0.01, from: 0, to: 0, label: "ms, twitch to slam", decimals: 0 },
      { at: "b5+0.2", over: 1.4, from: 0, to: 35, ease: "out", label: "ms, twitch to slam", decimals: 0 },
      { at: "b13+0", over: 0.01, from: 3, to: 3, label: "hics", decimals: 0 },
      { at: "b13+1.2", over: 0.05, from: 3, to: 4 },
      { at: "b14+0.5", over: 0.01, from: 0, to: 0, label: "hics", decimals: 0 },
    ],
    payoffAt: "b5+1.6",
  },
  cover: { at: 0.4 },
  publish: {
    source: "Kahrilas PJ, Shi G, \"Why do we hiccup?\", Gut 41(5): 712-713 (1997); Straus C et al., \"A phylogenetic hypothesis for the origin of hiccough\", BioEssays 25(2): 182-188 (2003). See research/ledger.md.",
    instagram: {
      caption: "a hiccup is two things 35 milliseconds apart: your diaphragm twitches and pulls air in, then your vocal cords slam shut. the slam is the hic.\nwhy keep something so useless? one idea (2003): it's the move a tadpole uses to pump water over its gills with its throat shut. another (2012): it burps milk-fed babies. we're with the tadpole.\nsources: kahrilas & shi, gut, 1997; straus et al., bioessays, 2003",
      hashtags: ["hiccups", "humanbody", "evolution", "science"],
    },
    tiktok: {
      caption: "why do we hiccup? your vocal cords slam shut 35 ms after your diaphragm twitches. the tadpole part is the weird bit. sources: kahrilas & shi 1997, straus 2003",
      hashtags: ["hiccups", "humanbody", "evolution", "learnontiktok"],
    },
    youtube: {
      title: "why do we hiccup?",
      description: "why do we hiccup? a hiccup is a sudden twitch of the diaphragm that pulls air in, followed about 35 milliseconds later by the vocal cords slamming shut; the slam is the 'hic'. why we have it is still open. one hypothesis (straus et al., 2003) is that it is left over from the gill-breathing of tadpoles, which pump water over their gills with the glottis shut; another (howes, 2012) is that it clears air from the stomachs of suckling babies.\nsources: kahrilas & shi, gut 41:712 (1997); straus et al., bioessays 25:182 (2003); howes, bioessays 34:451 (2012).",
      hashtags: ["hiccups", "humanbody"],
    },
  },
  sound: {
    // code-composed score (0 credits): a bouncy pizzicato-like marimba groove in D major, sparse under the voice; every hic is a
    // short wooden door slam with a tiny squeak, placed on a downbeat (the sound gag); the music stops dead under b4's wait so the
    // b5 slow-motion slam and the "Whaaaat?" land in silence; water bubbles under b7-b11; the b13 hic and the tadpole's hop share one slam.
    music: {
      style: "marimba", key: "D", mode: "major", progression: ["I", "V", "vi", "IV"], seed: 202, level: -2, drums: "soft", swing: 0.08,
      sections: [
        { from: "b1", energy: 3 }, { from: "b2", energy: 2 }, { from: "b3", energy: 3 }, { from: "b4", energy: 1 },
        { from: "b5", energy: 0 }, { from: "b6", energy: 3 }, { from: "b7", energy: 2 }, { from: "b9", energy: 3 },
        { from: "b11", energy: 2 }, { from: "b12", energy: 4 }, { from: "b13", energy: 3 }, { from: "b15", energy: 2 },
      ],
    },
  },
};
