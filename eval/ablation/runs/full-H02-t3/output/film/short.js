// "why do we hiccup?": the beat sheet, the live meter and the sound plan (eval-h02). 96 BPM (one music beat = 0.625 s, a bar =
// 2.5 s). D-049: Annika tells the whole film (a `say` on nearly every beat, rests at the number and the loop); on-screen words are
// keys only (the question from frame one, the live number, a few short labels). `*word*` marks the word the music hits.
// Every claim is in research/ledger.md (L-numbers in the scene notes; "ours" marks our arithmetic). Voice is not generated yet:
// VOICE carries an estimate (wps) only; durations come from audio/voice-durations.js after the owner's yes.
// Spine: a hiccup looks like a jumpy breath, but the "hic" is your glottis slamming shut 35 ms into that breath and cancelling it,
// because an old reflex breathes in with the door shut; one idea is it's how a tadpole pumps water over its gills without
// flooding its lungs (another: it burps air out of a nursing baby's stomach). Nobody has proven either; Annika bets.
// Constraint (brief): the meter is a clock that only runs while the picture is frozen; when the film plays, the meter holds.
// World: a silent library at night under one green banker's lamp (the dominant hue), then the same green as pond water. The kid is
// seen in profile only, chest and throat see-through; no hands in close-up, no face for the kid beyond a profile silhouette. The
// hero with a face is the glottis: two lit vocal folds at the top of the windpipe with two dot eyes that wince at each slam.

export const BEATS = [
  { id: "b1", beats: 5, plate: ["what makes the *hic*?"], say: "A silent library, and this kid's chest just went off like a *trap*.", sayAt: 1.0, reveal: true,
    scene: "frame one (L1, L2): night library, one green banker's lamp, tall dark shelves in warm-ink shadow; a kid in profile bent over a book, chest and throat see-through: the diaphragm a lit dome under the lungs, the glottis two small glowing folds at the top of the windpipe, open, with dot eyes; the meter '0.0' with the square beside it; question plate from frame one. At 0.5 s: HIC. The dome yanks down, the folds slam, the whole picture FREEZES and a thin frame stamp 'frame 0' ticks in at the corner; one hard transient, the lamp chain swings when play resumes. Camera: a slow push toward the throat (the only move in b1)" },
  { id: "b2", beats: 6, plate: [], say: "That's your diaphragm, the muscle under the lungs, yanking down for a huge *breath*.", sayAt: 0.2,
    scene: "the replay at half speed, x-ray only (L1): the dome pulls down hard, the lungs start to swell, a stream of lit air pours in at the mouth; the label 'diaphragm' sits on the dome as it moves (named after it is seen working). The meter holds: the film is playing, so the clock doesn't run" },
  { id: "b3", beats: 6, plate: [], say: "It never *arrives*.", sayAt: 0.2,
    scene: "the camera tilts up the windpipe with the incoming air; the air stream reaches the folds; offscreen a librarian's 'shh' (sound gag, no person shown) on the first hic's echo" },
  { id: "b4", beats: 7, plate: ["the *hic*:", "your windpipe, shut"], say: "Two little flaps at the top slam together while the air's still rushing *in*.", sayAt: 0.3, turn: true,
    scene: "TURN 1 (L2): close on the glottis hero, the two folds, as they snap shut on the air (they wince; the air piles up against them in a lit crush); the small label 'glottis' appears once beside them. The point: the sound is the door, not the breath. The plate is the literal claim; the line says where and when, never the plate's words" },
  { id: "b5", beats: 6, plate: ["how *fast*?"], say: "So how long does the breath get before the door wins? My guess was half a *second*.", sayAt: 0.2, reveal: true,
    scene: "the guess (L3 setup): the folds open again, relaxed; two drawn tags hang beside them, 'half a second?' and 'a blink?' (options to guess, no figures that claim anything); the music thins out" },
  { id: "b6", beats: 5, plate: [],
    scene: "the frame-step (L5 ours, the constraint): the next hic. The film FREEZES on the yank and steps one frame at a time with a click per frame: stamp 'frame 1', the meter jumps 0.0 to 16.7; 'frame 2', 33.3; the folds visibly closer on each frame; on the third click they meet and the meter lands. No voice (the rest before the number)" },
  { id: "b7", beats: 6, plate: ["*35* milliseconds"], src: "kahrilas & shi, gut 1997",
    scene: "THE NUMBER (L3): the folds shut, the meter reads 35.0 'ms after the gulp', the square hops with the 'Whaaaat?'; the guess tags drop away; the voice rests. Held about 3 s" },
  { id: "b8", beats: 5, plate: [], say: "Ha! Two frames. Of this actual video. I counted, *twice*.", sayAt: 0.3, reveal: true,
    scene: "her reaction and the nerd footnote (L5, ours: 60 fps, 16.7 ms a frame, 35 / 16.7 = 2.1): the two frozen frames sit side by side like film cells, the folds open in one and shut in the next; a pencil-thin '2' between them" },
  { id: "b9", beats: 6, plate: [], say: "So the breath is cancelled almost as it starts. All yank, hardly any *air*.", sayAt: 0.2, answer: true,
    scene: "the mechanism stated (L4): play resumes at full speed; the dome yanks, the folds slam, the air stream stops dead and only a thin wisp gets past; the lungs barely move. The chest jumps, the 'hic' sounds" },
  { id: "b10", beats: 7, plate: ["hiccups", "in *water*"], say: "And you were doing this in the womb, weeks before your first *breath*.", sayAt: 0.3, turn: true,
    scene: "TURN 2 (L6): the lamp's green glass fills the frame and becomes dark green fluid; the camera finds a fetus curled in warm light (drawn reconstruction, gentle, no medical detail), its little chest jumping in hiccups; no air anywhere in frame. The question this opens: why practise a breath with no air?" },
  { id: "b11", beats: 8, plate: ["gills in,", "lungs *shut*"], say: "A tadpole does the same move: water over the gills, lungs shut so they don't *flood*.", sayAt: 0.2, reveal: true,
    scene: "(L7) the fluid opens into a sunlit green pond; a tadpole (face, big eyes) gulps water, the water streams over its feathery gills in lit flecks; an x-ray window on its throat shows its own glottis shut tight, same two-fold drawing as the kid's (same shape, same glow: the rhyme is the point); labels 'gills', 'lungs'" },
  { id: "b12", beats: 6, plate: [], say: "One idea says your hiccup is that pump, still wired in from the *tadpole* days.", sayAt: 0.2,
    scene: "(L8, a hypothesis, said as 'one idea') split frame: the tadpole's throat and the kid's throat side by side, both glottises snapping shut on the same music hit, both bodies jumping" },
  { id: "b13", beats: 8, plate: ["or: a burp", "for *milk*?"], say: "Another says it burps air out of a nursing baby's tummy. My money's on the *tadpole*.", sayAt: 0.2, reveal: true,
    scene: "(L9, L10) the rival hypothesis, drawn: a baby's see-through tummy with a bubble of swallowed air; a hic pulls the bubble up and out, the milk level rises; then a coin-sized pixel '?' tips toward the tadpole side of the split (her bet, drawn; not the brand mark). Neither is proven: the plate is a question on purpose" },
  { id: "b14", beats: 6, plate: [], say: "Either way, a hiccup is a breath your own throat cancels, two frames *in*.", sayAt: 0.2,
    scene: "the share line: back in the library, the kid's x-ray in profile, the full hic once more at real speed, the meter flicking 35.0 for a single beat. The line is the one sentence a viewer repeats" },
  { id: "b15", beats: 5, plate: [], say: "And there goes *another* one.", sayAt: 0.3,
    scene: "the seam: the lamp chain settles; the camera eases back to frame one's framing exactly (profile, lamp, shelves), the meter resets to 0.0 as the folds open; the voice ends on 'another' and the next hic arrives as frame one's 0.5 s hic on the loop; last frame = frame 0 within 6/255" },
  { id: "b16", beats: 2, plate: [], scene: "close (overlay): frame one exactly, collapsed into the square inside the loop seam" },
];

// Five alternative first beats, each from a different angle; BEATS[0] is the chosen one (o1).
export const OPENINGS = [
  { id: "o1", beats: 5, plate: ["what makes the *hic*?"], say: "A silent library, and this kid's chest just went off like a *trap*.", sayAt: 1.0,
    scene: "FREEZE ON THE EVENT (chosen): the night library, the see-through kid, the hic at 0.5 s and the whole film stops with a 'frame 0' stamp" },
  { id: "o2", beats: 5, plate: ["a tadpole", "*hiccups*?"], say: "This tadpole's doing the exact thing your throat does at the worst *moment*.", sayAt: 1.0,
    scene: "ANIMAL FIRST: a tadpole in a sunlit green pond gulping water over its gills, its x-rayed glottis snapping shut" },
  { id: "o3", beats: 5, plate: ["*35* ms.", "guess what happened"], say: "Your throat does something in this little time, every single *hic*.", sayAt: 1.0,
    scene: "NUMBER FIRST: a millisecond clock frozen at 35, a see-through throat behind it mid-slam" },
  { id: "o4", beats: 5, plate: ["hiccuping", "with no *air*?"], say: "No lungs full of air yet, and already *hiccuping*.", sayAt: 1.0,
    scene: "BEFORE BIRTH: a fetus in dark green fluid, its chest jumping (gentle reconstruction)" },
  { id: "o5", beats: 5, plate: ["the *hic* isn't", "the breath"], say: "Everybody blames the diaphragm. It's the wrong *suspect*.", sayAt: 1.0,
    scene: "WRONG SUSPECT: an x-ray chest with the diaphragm under a spotlight, then the light swings up to the throat" },
];

export const CHOICES = {
  default: "a person hiccups at dinner; a diagram of the diaphragm spasming; 'scientists still don't know'; 'maybe our fish ancestors'; remedies or the man who hiccuped for 68 years",
  collision: "a hiccup is a breath / that the same body cancels 35 ms in; and a breathing reflex / that you were already doing underwater, before any air",
  ours: "the sound is the door, not the breath: the hero is the glottis, and the number is a time the film makes you watch by freezing and stepping two frames of itself. The ancestor story arrives as a hedge with a rival and a bet, never as the answer stated as fact. Picked over the tadpole-first opening (o2, closest to the field's 'fish ancestors') and the number-first opening (o3, a number before a picture)",
  constraint: "the meter is a clock that only runs while the picture is frozen; when the film plays, the meter holds",
  risk: "the payoff freezes and steps the film itself, an edit that looks like a glitch on purpose; and Annika bets on an unproven hypothesis out loud ('my money's on the tadpole')",
  cut: "beats: remedies (sugar, held breath), the 68-year record, the nerve map (vagus, phrenic), a fizzy-drink trigger beat; figures: fetal weeks (9-11), hiccups per minute, the 2.5% preterm figure (not confirmed in its source); lines: 'nobody knows why' as an opener, a 'hold your breath' joke (advice), 'your body is weird'",
  signature: "the film freezes on a hic and steps 'frame 1, frame 2' while the meter counts 16.7, 33.3, 35; 'Ha! Two frames. Of this actual video. I counted, twice.'",
};

export const CHARACTER = {
  take: "a hiccup isn't you breathing, it's you refusing to, two frames in, and you've been doing it since before you had any air to refuse",
  delight: "the 35 ms itself, a time shorter than the video's own frames can show more than twice; and the tadpole's shut glottis drawn the same as the kid's",
  joke: "b1 a chest going off like a trap in a silent library (the 'shh' as a sound gag in b3); b5 her own wrong guess, half a second; b8 'I counted, twice' (frames); b9 'all yank, hardly any air'; b15 'there goes another one' as the loop",
  after: "b8: 'Ha! Two frames. Of this actual video. I counted, twice.' (her own reaction, never the number read back)",
  bit: "her bet said as a bet ('My money's on the tadpole.'), once, after both hypotheses are named; the answer line (b14) stays plain",
};

// Voice estimate only (no audio yet): wps is Annika's default pace for planning; measured durations replace it after generation.
const VOICE = { lead: 0.12, gap: 0.12, wps: 3.7, speed: 1.12, tempo: 1.4 };

export default {
  title: "why do we hiccup?",
  bpm: 96,
  voice: VOICE,
  question: "why do we hiccup?",
  // one dominant hue: the banker's lamp green, carried into the womb fluid and the pond; kept: the lamp's warm amber pool, the
  // glottis's soft pink glow
  grade: { hue: 140, pull: 0.08, keep: [36, 350], keepWidth: 28, satCap: 0.94, vibrance: 0.3, gamma: 0.95, shadow: 0.3, shadowEnd: 0.22, lift: 0.07 },
  beats: BEATS,
  meter: {
    // a clock that only runs while the picture is frozen (the constraint): ms after the gulp starts. Steps by whole frames at 60 fps
    // (16.7, 33.3: ours, L5), then lands on the measured 35 (L3); holds; resets for the loop.
    label: "ms after the gulp", unit: "", start: 0, decimals: 1,
    segments: [
      { at: "b6+0.6", over: 0.01, from: 0, to: 16.7 },
      { at: "b6+1.4", over: 0.01, from: 16.7, to: 33.3 },
      { at: "b7+0.2", over: 0.01, from: 33.3, to: 35 },
      { at: "b15+1.0", over: 0.6, from: 35, to: 0, ease: "inOut" },
    ],
    payoffAt: "b7+0.2",
  },
  cover: { at: 0.55 },
  publish: {
    source: "Kahrilas PJ, Shi G. \"Why do we hiccup?\" Gut 1997;41:712-713; Straus C et al., BioEssays 2003;25:182-188; Howes D, BioEssays 2012;34:451-453. See research/ledger.md.",
    instagram: {
      caption: "why do we hiccup?\nthe hic isn't the breath. your diaphragm yanks down for a big breath, and about 35 milliseconds later the top of your windpipe slams shut and cancels it. you did it in the womb too. one idea: it's the old move a tadpole uses to pump water over its gills with its lungs shut. another: it burps air out of a nursing baby's stomach.\nsource: kahrilas & shi, gut 1997",
      hashtags: ["hiccups", "humanbody", "biology", "sciencefacts"],
    },
    tiktok: {
      caption: "why do we hiccup? the hic is your windpipe slamming shut about 35 ms into a breath. maybe a tadpole leftover, maybe a baby's burp reflex. source: kahrilas & shi, gut 1997",
      hashtags: ["hiccups", "humanbody", "biology", "learnontiktok"],
    },
    youtube: {
      title: "why do we hiccup?",
      description: "a hiccup starts as a sudden pull of the diaphragm, a breath in, and about 35 milliseconds later the glottis at the top of the windpipe snaps shut. that snap is the 'hic', and it cancels most of the breath. we hiccup before birth too. why we have the reflex isn't proven: one hypothesis (straus et al. 2003) says it's left over from the gill pumping of tadpoles, which breathe water in with the glottis shut; another (howes 2012) says it pulls swallowed air out of a nursing baby's stomach.\nsource: Kahrilas & Shi, Gut 1997; Straus et al., BioEssays 2003; Howes, BioEssays 2012.",
      hashtags: ["hiccups", "biology"],
    },
  },
  sound: {
    // Sound plan (planning only; nothing generated). A hushed library groove: soft upright bass, brushed snare, a muted celesta
    // melody; every hic is a hard dry transient (a wooden 'clack' layered with a throat 'hk'), the librarian's 'shh' in b3,
    // frame-step clicks in b6, the music drops out at b6 so the number lands into near silence, then a brighter return in the pond.
    music: {
      style: "glass", key: "D", mode: "minor", progression: ["i", "iv", "VI", "V"], seed: 202, level: -1, drums: "soft",
      sections: [{ from: "b1", energy: 3 }, { from: "b4", energy: 3 }, { from: "b6", energy: 0 }, { from: "b8", energy: 2 }, { from: "b10", energy: 3 }, { from: "b11", energy: 4 }, { from: "b14", energy: 3 }],
    },
  },
};
