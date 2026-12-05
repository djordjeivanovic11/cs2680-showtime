// "why do we hiccup?": the beat sheet and the live meter of the film (your body). 100 BPM (0.6 s a music beat).
// D-049: Annika tells the whole minute; the on-screen words are keys only (the question from frame one, the live number, a few labels
// drawn by the film's vector layer). `*word*` marks the word the music hits. Every claim is in research/ledger.md (L-numbers in the scene
// notes); "ours" marks our arithmetic. No voice is measured yet: line lengths are estimated at voice.wps until audio/voice-durations.js
// exists (then import it as the other films do and the beats hold).
// Constraint: no human face anywhere. The human is only a lit, faceless cross-section of a chest and throat (and, in turn 2, a fetus
// in silhouette); the only face in the film is the tadpole's.
// Route: frame one, a tadpole in a duckweed pond pumping its throat, and every pump makes your "hic" (impossible sound, the hook); the
// human chest where the diaphragm yanks (L1); the wrong idea, a gulp of air; turn 1, time freezes and the camera orbits the frozen
// throat as the vocal cords snap shut (L2, L3); the guess; the number, 35 ms, stepped frame by frame on the meter (two frames of this
// video, ours L5); almost no air gets in (L4); so why keep it? the chest dithers into the pond: the tadpole's gill pump with its glottis
// shut (L6, L7); the answer; the hedge (L8, L9); turn 2, the womb at about nine weeks with no air anywhere (L10); her sincere line;
// the loop back to the tadpole, frame one.
// Spine: a hiccup looks like a gulp of air, but your vocal cords slam shut 35 ms after the breath starts so almost nothing gets in,
// because it's probably the gill-breathing move a tadpole uses to keep water out of its lungs, still wired into you; you did it in the
// womb at nine weeks, with no air at all.
export const BEATS = [
  { id: "b1", beats: 7, plate: ["why do we *hiccup*?"], say: "Annika here. That's your hiccup, coming out of a *tadpole*.", sayAt: 0.5, reveal: true,
    scene: "frame one (L7): a lit tadpole, big as the frame's lower half, hanging in green-gold pond water under a lid of duckweed, sun shafts slanting through; its throat already pumping, and on every pump a tiny flap behind the gills snaps shut with a crisp human 'hic!' (frame 0 is mid-pump, the first 'hic' on frame 1); the tadpole's eyes jolt a little on each one, deadpan; camera locked, slight drift of duckweed; the live meter beside the square reads '0 ms' labelled 'pull to shut'" },
  { id: "b2", beats: 7, plate: [], say: "It starts down here: your diaphragm *yanks*, like you're about to gasp.", sayAt: 0.15, reveal: true,
    scene: "a Bayer dither cut to a lit, faceless 3D cross-section of a human torso and throat, side view, warm ink shadows; the dome of the diaphragm (label 'diaphragm', drawn when it moves, L1) jerks down hard on the music hit; the rib muscles flare; the camera tilts up the windpipe toward the throat, following the pull" },
  { id: "b3", beats: 5, plate: ["a gulp of *air*?"], say: "I'd have bet good money it's swallowed air.", sayAt: 0.15,
    scene: "the wrong idea, drawn: a fat bubble of air starts down the windpipe toward the lungs, the lungs beginning to swell to meet it; the camera holds on the throat" },
  { id: "b4", beats: 6, plate: ["*hic* = vocal cords", "snapping shut"], say: "Nope. Watch the *throat*.", sayAt: 0.6, turn: true,
    scene: "turn 1 (L2, L3): time FREEZES (the music cuts to one held note); the bubble hangs mid-windpipe; the camera orbits 180 degrees around the frozen larynx in SDF 3D (the frozen-time orbit is this film's camera move) while the two vocal cords, lit pink-gold, close on each other and seal; the bubble flattens against them; the 'hic' sound plays slowed and low as they meet; label 'glottis' on the gap a beat before it shuts" },
  { id: "b5", beats: 6, plate: ["pull to shut:", "how *long*?"], say: "Somebody actually timed that gap. Guess before the counter does.", sayAt: 0.15, reveal: true,
    scene: "the guess: the orbit settles side-on; three pencil-white tags swing in beside the throat, '1 second', '0.1 second', 'less' (no blink comparison: its length isn't in the ledger); the film steps backwards to the moment the diaphragm fires and starts to advance ONE FRAME AT A TIME, a film-frame counter ticking in the corner of the cross-section ('frame 1', 'frame 2'); the meter is ready at 0 ms" },
  { id: "b6", beats: 5, plate: ["*35* milliseconds"], src: "kahrilas & shi, gut, 1997",
    scene: "the number (L2, L2b): frame 1, the diaphragm fires, meter 0 -> 16.7; frame 2, the cords close, meter -> 33.3 -> 35 and stops; the tags '1 second' and '0.1 second' fall away, 'less' glows; voice rests; the square hops and the 'Whaaaat?' plays; music back in on one bright hit" },
  { id: "b7", beats: 5, plate: [], say: "That's two frames of this video. *Two*.", sayAt: 0.2,
    scene: "her reaction (ours, L5: 0.035 s x 60 fps = 2.1 frames): the two frames sit side by side like a contact sheet, frame 1 cords open, frame 2 cords shut; a tiny playhead taps between them twice" },
  { id: "b8", beats: 6, plate: [], say: "So almost no air gets in. A breath, cancelled mid-*sip*.", sayAt: 0.15,
    scene: "(L4) unfreeze: the bubble bounces off the shut cords and pops; down below the lungs give one tiny flicker and stay flat; label 'air in: almost none'; the diaphragm relaxes back up" },
  { id: "b9", beats: 5, plate: ["so why *keep* it?"], say: "Strange thing to keep. Unless you're a *tadpole*.", sayAt: 0.15, reveal: true,
    scene: "the second question; the torso cross-section turns side-on and dithers (Bayer 8x8) into the tadpole at the same angle and scale, the human throat landing exactly on the tadpole's throat" },
  { id: "b10", beats: 8, plate: [], say: "A tadpole pumps water over its gills, glottis shut, so its lungs stay *dry*.", sayAt: 0.15,
    scene: "the literal mechanism (L6, L7): the tadpole's lit cross-section, side view: a pulse of green water drawn in through the mouth and over the feathery gills (label 'gills'); at the same instant the flap at the top of its windpipe snaps shut (label 'glottis', the same name and picture as b4) and a slim lung behind it (label 'lungs') stays dry; the camera trucks along the water's path; the human 'hic' sound sits on each shut" },
  { id: "b11", beats: 8, plate: ["*gill* breathing, left over"], say: "Your hiccup is probably that same move, firing in a body with no *gills*.", sayAt: 0.15, reveal: true,
    scene: "the answer: a split frame, tadpole above, human chest below, same side view; their pulls and their shuts fire in sync on the music, gills highlighted above, an empty dotted outline where gills would be below; the plate is the literal statement of what the picture rhymes" },
  { id: "b12", beats: 8, plate: ["about *9* weeks"], say: "You did it in the womb, too, at nine weeks. With no *air*.", sayAt: 0.15, turn: true,
    scene: "turn 2 (L10): the pond dithers into warm amber fluid (the kept hue), a softly lit fetus in silhouette, no face, curled; on the downbeat its chest jerks, a single hiccup, then again about a second later; tiny suspended particles jolt with each one; the meter switches label to 'weeks in the womb' and counts 0 -> 9; camera pushes in slowly; no air bubble anywhere in the frame (the fetus breathes no air, L10); the picture never claims this settles the debate (L11)" },
  { id: "b13", beats: 10, plate: [], say: "That's a 2003 paper's best guess, and they spell it h-i-c-c-o-u-g-h. Rivals say it's for burping *babies*.", sayAt: 0.15,
    scene: "nerd footnote and hedge (L6, L8, L9, L11): over the amber the paper's title page draws itself in pencil-white, the word 'hiccough' underlined twice, source cue 'straus et al., bioessays, 2003'; on 'rivals' a second page draws itself beside it, 'howes, 2012', with a small pencil milk bottle and an air bubble rising from a stomach outline; the two pages hang level, neither wins" },
  { id: "b14", beats: 7, plate: ["hiccups: probably", "*tadpole* breathing"], say: "Me? I'm with the tadpole. The pond never quite *left*.", sayAt: 0.2,
    scene: "her opinion and her sincere line: the pages blow away; the amber fluid fades to green as duckweed drifts in overhead; the fetus silhouette and the tadpole's silhouette overlap for a moment at the same angle, the same jolt on the same beat, then the fetus fades and the tadpole remains" },
  { id: "b15", beats: 5, plate: [], say: "Bless you. Wrong reflex, I *know*.", sayAt: 0.9,
    scene: "the loop: the tadpole in the duckweed pond, same framing as frame one, throat pumping; it gives one 'hic!' at 0.3 s and the line answers it; meter returns to '0 ms', 'pull to shut'" },
  { id: "b16", beats: 4, plate: [], scene: "close (overlay); last frame equals frame one (mid-pump, before the first 'hic')" },
];

export const CHOICES = {
  default: "someone hiccups at a dinner table; an x-ray of the diaphragm spasming; the phrenic and vagus nerve reflex-arc diagram; a list of remedies (water upside down, a fright, sugar); 'scientists still don't know', with the tadpole as a last-line fun fact",
  collision: "a hiccup is a breath / that slams its own door 35 ms in and lets almost nothing through; and a human at a dinner table / running a tadpole's underwater breathing routine",
  ours: "the tadpole is frame one and the hero, making your 'hic'; time freezes and the camera orbits the frozen throat while the meter steps the film forward one frame at a time, so the number is counted in frames of the video you're watching; the chest dithers into the pond at the same angle so the throat lands on the tadpole's throat",
  constraint: "no human face in the whole film: the human is a faceless lit cross-section (and a fetus in silhouette); the only face is the tadpole's",
  risk: "the number is shown by stepping the film itself frame by frame (the picture stops moving for two frames' worth of attention), and the answer is said as 'probably', with a named rival idea, in a channel that usually lands certainties",
  cut: "beats: the remedy list, the phrenic and vagus nerve diagram, the 68-year hiccup record, a burp-vs-hiccup comparison; facts: hiccup rate 4-60 a minute, preterm babies' share of time hiccupping, CO2 and baclofen stopping both (reads as advice); lines: 'hold that thought' (a parked promise), 'the slam is the hic' (read the plate aloud), 'the oldest breath you know how to take' (a claim the ledger can't hold)",
  signature: "a tadpole that hiccups in your voice; and 'that's two frames of this video. Two.'",
};

export const CHARACTER = {
  take: "your body takes a breath and cancels it in two frames of video, and the best explanation is that you're running a tadpole's breathing routine with no pond",
  delight: "the 35 ms, counted in this video's own frames; and the 2003 paper insisting on 'hiccough' (spelled out, with relish)",
  joke: "b1 your hiccup coming out of a tadpole; b7 'Two.' (big picture, small sentence); b8 a breath cancelled mid-sip; b13 spelling out 'hiccough' (fine-print aside); b14 'I'm with the tadpole' (picking a side in a science fight, the tadpole's); b15 'Bless you. Wrong reflex, I know.' (the nerd's flat correction of herself)",
  after: "b7: 'That's two frames of this video. Two.' (her reaction, never the number read back; the voice rests through b6)",
  bit: "she answers the tadpole's hiccup with 'bless you' and corrects her own reflex; plain on purpose: b11 (the answer) and b14's 'The pond never quite left' (her leak)",
};

// No voice-durations.js yet (no voice generated): lines are estimated at wps until measured.
const VOICE = { lead: 0.15, gap: 0.15, wps: 3.1 };

export default {
  title: "why do we hiccup?",
  bpm: 100,
  voice: VOICE,
  question: "why do we hiccup?",
  close: { closeDur: 1.2, scale: 0.26 },
  // one dominant hue: duckweed green-gold (the pond, the tadpole, the light through water); warm ink shadows (never purple);
  // kept: the warm pinks and golds of the cross-section and the amber of the womb (turn 2)
  grade: { hue: 75, pull: 0.08, keep: [20, 38, 350], keepWidth: 28, satCap: 0.92, vibrance: 0.3, gamma: 0.94, shadow: 0.3, shadowEnd: 0.22, lift: 0.08 },
  beats: BEATS,
  meter: {
    // one meter: milliseconds from the pull to the shut (L2), stepped frame by frame (16.7 ms a frame at 60 fps, ours L5);
    // then weeks in the womb for turn 2 (L10); back to 0 ms for the loop
    label: "pull to shut", unit: " ms", start: 0, decimals: 0,
    segments: [
      { at: "b6+0.3", over: 0.05, from: 0, to: 17, ease: "linear" },
      { at: "b6+0.9", over: 0.05, from: 17, to: 33, ease: "linear" },
      { at: "b6+1.3", over: 0.3, from: 33, to: 35, ease: "out" },
      { at: "b12+0.6", over: 0.1, from: 0, to: 0, label: "weeks in the womb", unit: "", text: null },
      { at: "b12+1.4", over: 2.4, from: 0, to: 9, ease: "inOut", label: "weeks in the womb" },
      { at: "b15", over: 0.1, from: 0, to: 0, label: "pull to shut", unit: " ms", text: null },
    ],
    payoffAt: "b6",
  },
  cover: { at: 0.6 },
  // sound is the next stage (skills/score-and-sfx); intent only, nothing generated:
  // music: a light, bouncy pond groove at 100 BPM (plucked upright bass, marimba, a little clarinet), the "hic" as a recurring
  // percussion voice on the off-beat; one full stop at b4 (the freeze) and the number's bright hit at b6; quiet under the voice.
  // effects: the human 'hic' on every tadpole pump (b1, b10, b15), a slowed low 'hic' at the freeze (b4), a film-frame tick per
  // step (b5-b6), water swells on the dither cuts, a soft heartbeat-free amber swell in the womb (b13).
  publish: {
    source: "Kahrilas & Shi, Gut 41:712-713 (1997); Straus et al., BioEssays 25:182-188 (2003); Howes, BioEssays 34:451-453 (2012); de Vries, Visser & Prechtl, Early Human Development (1982). See research/ledger.md.",
  },
};
