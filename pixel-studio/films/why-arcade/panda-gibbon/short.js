// "why did an ai call a panda a gibbon?": the share-first cut (2026-11-17; the first version, 73.8 s, was never posted). 112 BPM.
// Annika tells it fast (voice.speed 1.12 + tempo, about 3.6 words a second); `*word*` marks the word the music hits.
// The words on screen are keys only (the question plate, the live confidence, a few labels drawn in scenes/art.js). Every claim is in research/ledger.md.
// The route: frame one is the test (two photos you cannot tell apart, a panda tag under one and a gibbon tag under the other) and the viewer
// hunts for the difference; by 5 s the twist is said (it was the invisible noise: to you nothing changed, to the machine that was everything);
// then the because (it is a grid of numbers; every one nudged by the smallest step the file can store, each aimed so the pushes add up, said
// and on screen as the answer); the number lands at about 55% (99.3% sure: gibbon, the square hops); right after it the one reason to
// follow; then the second twist (a few stickers on a stop sign: a speed limit) and the share line, and a last line that flows into frame one.
// Spine: two photos look the same, but a computer called one a panda and one a gibbon, because to it a photo is a grid of numbers and every
// number was nudged a tiny step in the direction that hurt most, and the pushes add up (57.7% panda, 99.3% gibbon).
import VOICE_D from "./audio/voice-durations.js";
import SFX from "./audio/sfx.js";

const VOICE = { durations: VOICE_D.durations, lead: 0.12, gap: 0.12, wps: 3.7, speed: 1.12, tempo: 1.36 };
export const BEATS = [
  { id: "b1", beats: 10, plate: ["same photo.", "panda or *gibbon*?"], say: "Spot the *difference*. Go on, you *can't*. But a computer called one a panda and the other a *gibbon*.", sayAt: 0.3, reveal: true,
    scene: "frame one: a bamboo-green photo room; two framed photos of the same panda side by side on the wall, a tag under each: 'panda' and 'gibbon'; the panda itself sits under them chewing, a box machine with one lens eye stands beside it and looks from one photo to the other; the camera pushes in on the pair so the viewer hunts for a difference; at 3.6 s a cut closer on the two tags" },
  { id: "b2", beats: 8, plate: [], say: "Google researchers showed it the left photo, in twenty fourteen. *Panda*, fifty-eight percent sure.", sayAt: 0.2, turn: true,
    scene: "the machine and the first photo: its lens turns to the photo, a scan line runs down the picture, the bar on its front climbs and the tag reads 'panda'; the number counts to 57.7" },
  { id: "b3", beats: 7, plate: [], say: "To a computer, a photo is just a grid of *numbers*, one for every dot.", sayAt: 0.15, reveal: true,
    scene: "the camera dives into the photo: the picture breaks into square tiles on a board, each tile as tall as it is bright, a number on each" },
  { id: "b4", beats: 8, plate: [], say: "They nudged *every* number by the smallest step the file can store, too small for an eye to see.", sayAt: 0.15, turn: true,
    scene: "close on the tiles: each one moves one step up or one step down, its number ticking by one; a faint grey static sits on the board; labels 'one step up or down' and 'drawn larger'" },
  { id: "b5", beats: 9, plate: ["the nudge was", "*aimed* at gibbon"], say: "And it wasn't random, because each nudge was *aimed*, and all those tiny pushes *add up*.", sayAt: 0.15, answer: true, reveal: true,
    scene: "wide on the board with the machine beside it: a grey bead leaves every tile and they stream into the machine; its bar empties of green and starts to fill with grey" },
  // the number's beat has no spoken line: the voice rests while it lands, the square hops and "Whaaaat?" plays
  { id: "b6", beats: 5, plate: ["*99.3%* sure:", "gibbon"], src: "goodfellow et al., 2014",
    scene: "back on the wall: the second photo's tag flips to 'gibbon', the bar is full, the machine's lens goes wide; the panda's mouth drops open" },
  { id: "b7", beats: 3, plate: [], say: "A new *why* every day.", sayAt: 0.1, follow: true,
    scene: "the wall with the panda's puzzled face and the full bar, the camera easing out" },
  { id: "b8", beats: 8, plate: [], say: "To you, nothing changed, but the machine is *surer* of gibbon than it ever was of panda.", sayAt: 0.15, turn: true,
    scene: "close on the two photos, the camera sliding from the first to the second: the same picture, labels '57.7% panda' and '99.3% gibbon'; then the panda's face, which tilts, puzzled" },
  { id: "b9", beats: 8, plate: [], say: "Later, a team put stickers on a stop sign, and in tests a sign reader called it a *speed limit*.", sayAt: 0.15, turn: true,
    scene: "turn two, outside: a stop sign by a road with black and white stickers on it; the machine on its stand looks up at it and its tag reads 'speed limit 45'; label 'a sign classifier, in tests'" },
  { id: "b10", beats: 8, plate: [], say: "It never sees an animal. It adds up numbers, so a change *nobody* can see tips the sum.", sayAt: 0.15, reveal: true,
    scene: "the board again from above: the tiles sink flat into the picture of the panda and rise back into numbers while the camera turns round it; the machine watches" },
  { id: "b11", beats: 6, plate: [], say: "Would you let it read a stop sign, if you can't spot the *difference*?", sayAt: 0.1, turn: true,
    scene: "the camera eases back to frame one's wide shot of the wall while the panda looks up at the photos again" },
  { id: "b12", beats: 2, plate: [], scene: "close (overlay): the picture arrives in frame one's pose exactly, so the film loops into 'spot the difference'" },
];

// Ten alternative first beats (attention skill): different pictures, hook types and plates; BEATS[0] is the chosen one (the two photos and the test).
export const OPENINGS = [
  { id: "o1", beats: 10, plate: ["same photo.", "panda or *gibbon*?"], say: "Spot the *difference*. Go on, you *can't*. But a computer called one a panda and the other a *gibbon*.", sayAt: 0.3, scene: "two framed photos of one panda, a tag under each (chosen)" },
  { id: "o2", beats: 10, plate: ["an *ai* said gibbon.", "to a panda?"], say: "A computer looked at this panda and said *gibbon*. It was ninety-nine percent sure.", sayAt: 0.3, scene: "the machine's bar full over a panda photo, tag 'gibbon'" },
  { id: "o3", beats: 10, plate: ["panda or *gibbon*?", "find the difference"], say: "There are two of these photos. A computer says one is a panda and one is a *gibbon*.", sayAt: 0.3, scene: "the two photos, a magnifier sweeping them" },
  { id: "o4", beats: 10, plate: ["can you *see* the", "panda's change?"], say: "You can't see what changed. The computer can't see *anything else*.", sayAt: 0.3, scene: "the photo with a faint grey static pulsing over it" },
  { id: "o5", beats: 10, plate: ["a *panda*. why", "did it say gibbon?"], say: "That's a *panda*. And a computer is sure it isn't.", sayAt: 0.3, scene: "the panda's puzzled face, the machine's bar full" },
  { id: "o6", beats: 10, plate: ["one *invisible* change:", "panda to gibbon?"], say: "One change you can't see, and a panda became a *gibbon*.", sayAt: 0.3, scene: "the tag flipping from panda to gibbon" },
  { id: "o7", beats: 10, plate: ["99.3% *sure*: gibbon.", "it's a panda?"], say: "Ninety-nine percent sure it's a *gibbon*. It's a panda.", sayAt: 0.3, scene: "the full bar and the wrong tag" },
  { id: "o8", beats: 10, plate: ["two panda photos.", "one *gibbon*?"], say: "Two photos of the same panda. A computer gave them two *different* animals.", sayAt: 0.3, scene: "the two photos, two tags" },
  { id: "o9", beats: 10, plate: ["how to fool a", "computer: *panda*"], say: "Take a panda photo and change it a tiny bit, and a computer gets *fooled*.", sayAt: 0.3, scene: "the tiles on a board nudged one step" },
  { id: "o10", beats: 10, plate: ["is this a *panda*?", "it said no"], say: "Look at this panda. A computer said it was a *gibbon*, and it wasn't even unsure.", sayAt: 0.3, scene: "the panda looking at the machine" },
];

export default {
  title: "why did an ai call a panda a gibbon?",
  bpm: 112,
  voice: VOICE,
  question: "why did an ai call a panda a gibbon?",
  // the follow test: one true reason to follow on b7, right after the number
  follow: { arm: "line", line: "a new why every day" },
  // the close squeezed to about 1 s, then frame one
  close: { closeDur: 1.071, scale: 0.32 },
  // one dominant hue: bamboo green, from warm ink to paper; kept: the square's vermilion and the stop sign's red, the wood's honey
  grade: { hue: 140, pull: 0.04, keep: [8, 32, 175], keepWidth: 32, satCap: 1, vibrance: 0.5, gamma: 0.94, shadow: 0.3, shadowEnd: 0.22, lift: 0.02 },
  beats: BEATS,
  meter: {
    // the machine's confidence in its answer: "?" until it reads the photo, a count to 57.7% (panda), then, as the pushes add
    // up, a new count from 0 to 99.3% (gibbon) that lands as b6's plate arrives. Two separate counts, cut not slid.
    label: "sure", unit: "%", start: 0, decimals: 1, text: "?",
    segments: [
      { at: "b2+3.2", over: 0.1, from: 0, to: 0, text: null, label: "sure: panda" },
      { at: "b2+3.3", over: 1.25, from: 0, to: 57.7, ease: "inOut", label: "sure: panda" },
      { at: "b5+2.6", over: 0.1, from: 0, to: 0, label: "sure: gibbon" },
      { at: "b5+2.7", over: 2.6, from: 0, to: 99.3, ease: "inOut", label: "sure: gibbon" },
      // the stop sign is another test: the corner number says which photo it belongs to (fresh review, 2026-11-14)
      { at: "b9", over: 0.01, from: 99.3, to: 99.3, label: "panda photo: gibbon" },
      { at: "b10", over: 0.01, from: 99.3, to: 99.3, label: "sure: gibbon" },
    ],
    payoffAt: "b6+0.5",
  },
  cover: { at: 1.4 },
  publish: {
    source: "Goodfellow, Shlens and Szegedy, Explaining and Harnessing Adversarial Examples, arXiv:1412.6572 (ICLR 2015), figure 1. See research/ledger.md.",
    instagram: {
      caption: "two panda photos you can't tell apart. a computer called one a panda and the other a gibbon.\nin 2014, google researchers showed an image recogniser a photo and it was 57.7% sure: panda. they nudged every number in the photo by the smallest step the file can store, each one aimed at the wrong answer, and it was 99.3% sure: gibbon.\nsource: goodfellow, shlens & szegedy, 2014",
      hashtags: ["panda", "machinelearning", "computervision", "science"],
    },
    tiktok: {
      caption: "why did a computer call a panda a gibbon? change a photo by less than you can see and it went from 57.7% panda to 99.3% gibbon. source: goodfellow et al. 2014",
      hashtags: ["panda", "machinelearning", "computervision", "learnontiktok"],
    },
    youtube: {
      title: "why a computer called a panda a gibbon",
      description: "why did a computer call a panda a gibbon? an image recogniser was 57.7% sure a photo showed a panda. after every pixel value was moved by about the smallest step the file can store, each in the direction that hurt the right answer most, it was 99.3% sure the same-looking photo showed a gibbon.\nsource: Goodfellow, Shlens and Szegedy, Explaining and Harnessing Adversarial Examples, arXiv:1412.6572 (ICLR 2015), figure 1. stop sign: Eykholt et al., CVPR 2018, arXiv:1707.08945.",
      hashtags: ["panda", "machinelearning"],
    },
  },
  sound: {
    music: {
      // the score: an ElevenLabs take on the measured clock (sections re-cut from the beat starts of audio/timing.json). Playful plucked
      // marimba and glockenspiel, 112 BPM, G major. The composed score below is the fallback.
      eleven: {
        take: 1, lengthMs: 50900,
        plan: {
          positive_global_styles: ["playful plucked marimba and soft glockenspiel", "light pizzicato strings and a soft bass", "brushed percussion very quiet", "112 BPM", "G major", "curious, a little mischievous, a puzzle being solved", "clear on a phone speaker", "instrumental"],
          negative_global_styles: ["vocals", "singing", "choir", "humming", "synthwave", "8-bit chiptune", "epic orchestral", "trailer", "dubstep", "heavy drums", "robotic", "sci-fi"],
          sections: [
            { section_name: "the test", positive_local_styles: ["a playful marimba riff from the very first beat", "bright and bouncy, a quick hunt for something"], negative_local_styles: ["intro", "fade in", "silence"], duration_ms: 5900, lines: [] },
            { section_name: "the machine reads", positive_local_styles: ["the riff thins to single marimba notes", "light curious ticking, room for talking"], negative_local_styles: ["loud", "full drums"], duration_ms: 9600, lines: [] },
            { section_name: "the push", positive_local_styles: ["quietly building, pizzicato notes stacking up one by one, getting more insistent", "room for talking"], negative_local_styles: ["loud", "solos", "full drums"], duration_ms: 10200, lines: [] },
            { section_name: "the number", positive_local_styles: ["a rising glockenspiel run, then one warm bright chord hit and a long ring"], negative_local_styles: ["heavy"], duration_ms: 4800, lines: [] },
            { section_name: "the stop sign", positive_local_styles: ["the playful riff returns, quicker and a bit cheeky", "room for talking"], negative_local_styles: ["loud", "busy"], duration_ms: 10200, lines: [] },
            { section_name: "the loop", positive_local_styles: ["the opening riff returns and keeps playing to the last beat, ending mid-phrase as if it loops back to the start"], negative_local_styles: ["final chord", "ritardando", "fade out", "silence", "ending"], duration_ms: 10200, lines: [] },
          ],
        },
      },
      file: "audio/music/eleven-bd41bc6c5cd1.mp3",
      fadeOut: 0.2,
      gains: [{ at: "b6+0.3", to: "b8", db: -6, ramp: 0.3 }],
      style: "glass", key: "G", mode: "major", progression: ["I", "vi", "IV", "V"], seed: 94, level: -2, drums: "soft",
      sections: [{ from: "b1", energy: 2 }, { from: "b3", energy: 1 }, { from: "b5", energy: 2 }, { from: "b6", energy: 3 }, { from: "b8", energy: 2 }, { from: "b10", energy: 3 }, { from: "b11", energy: 2 }],
      hits: [
        { at: "b1", word: "gibbon", kind: "impact" },
        { at: "b4", word: "every", kind: "bass" },
        { at: "b5", word: "aimed", kind: "impact" },
        { at: "b9", word: "speed", kind: "bass" },
        { at: "b10", word: "nobody", kind: "impact" },
      ],
      drops: [{ at: "b5+3.9", beats: 2, tail: "cut" }],
    },
    sfx: SFX,
  },
};
