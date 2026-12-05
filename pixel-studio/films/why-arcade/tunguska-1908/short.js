// "what blew up over siberia in 1908?": the share-first cut (2026-11-17; the first version, 11 beats and 69 s, was never posted).
// Frame one is the blast itself (a 1908 reconstruction: the fireball, the white flash, the forest bending); by 5 s the twist is shown and said
// (no crater). Then the trees as the clue (all pointing away from one spot; at that spot they still stand), the butterfly and the one number
// (2,150 km², nearly three New York Cities), the follow line, the answer (most likely a space rock that burst in the air, so no crater), the
// mechanism, and the second twist (no piece of it found), ending on "one June morning", which flows into frame one: no outro.
// Every claim is in research/ledger.md. Annika at about 3.6 words a second; `*word*` marks the word the music hits.
import VOICE_D from "./audio/voice-durations.js";

// speed 1.12 is the paid take's delivery; tempo is the free atempo on top (tuned on the measured takes)
const VOICE = { durations: VOICE_D.durations, lead: 0.12, gap: 0.12, wps: 3.7, speed: 1.2, tempo: 1.35 };
export const BEATS = [
  { id: "b1", beats: 7, plate: ["what blew up over", "*siberia* in 1908?"], say: "In nineteen oh eight something *exploded* over Siberia, and flattened eighty million trees.", sayAt: 0.3, reveal: true,
    scene: "frame one: the airburst flash high over the 1908 forest (labelled reconstruction), the blast front sweeping out and the trees going down in a widening ring; the live km² meter reads 0 beside the square" },
  { id: "b2", beats: 3, plate: [], say: "And it left *no crater*.", sayAt: 0.1, turn: true,
    scene: "cut: the searcher stands on a huge fallen trunk in a sea of fallen grey trunks, honey morning mist, looking all round for something that is not there; label 'no crater'" },
  { id: "b3", beats: 9, plate: [], say: "Scientists dug there nineteen years later and found no *rock*, no hole.", sayAt: 0.15, reveal: true,
    scene: "1927, the camp: tent, fire, crates; the searcher digs between the trunks with a spade, dirt flying, then holds up an empty sieve" },
  { id: "b4", beats: 6, plate: [], say: "Just trees, every one of them pointing *away* from the same spot.", sayAt: 0.15, turn: true,
    scene: "the camera rises over the fallen forest: arrows run along the trunks, all pointing away from one place" },
  { id: "b5", beats: 8, plate: [], say: "And right at that spot, the trees are still *standing*, stripped bare.", sayAt: 0.15, reveal: true,
    scene: "the searcher walks against the arrows into the middle: bare poles standing straight up, no branches, no bark; from below, the searcher looks up between them" },
  { id: "b6", beats: 8, plate: [], say: "Mapped trunk by trunk, it's shaped like a *butterfly*.", sayAt: 0.15, reveal: true,
    scene: "from high above: the grey fallen area fills in from the middle, wings out like a butterfly, the standing middle a dark dot; label 'butterfly'; back to the searcher tapping the middle of the map" },
  { id: "b7", beats: 6, plate: ["*2,150 km²*", "of forest, flat"], src: "g. longo, 2007 · 830 square miles",
    scene: "the number: the searcher's map on a crate table at the camp, the fallen area inked in, complete; the searcher leans over it; held; the square hops" },
  { id: "b8", beats: 3, plate: [], say: "A new *why* every day.", sayAt: 0.0, follow: true,
    scene: "the map on the crate table, the searcher grins at it" },
  { id: "b9", beats: 9, plate: ["*most likely*: a", "space rock, mid-air"], say: "Most likely a *space rock* burst in the air, five to ten kilometres up, so there's no crater.", sayAt: 0.2, answer: true,
    scene: "the searcher in the middle looks straight up; the camera tilts up the bare trunks to the empty sky, where (labelled reconstruction) a bright body comes in and bursts; label 'about 5 to 10 km up'" },
  { id: "b10", beats: 7, plate: [], say: "The blast hit from straight *above*, so the middle stood, and the rest went flat.", sayAt: 0.15, reveal: true,
    scene: "the model forest from the side, 'reconstruction, not to scale': the blast comes down as a widening ring; under it the trees keep standing and lose their branches, further out they go over, pointing away; the searcher among the bare trunks" },
  { id: "b11", beats: 6, plate: [], say: "Nobody has found a *piece* of it, though, in fifteen thousand square kilometres.", sayAt: 0.15, turn: true,
    scene: "the searcher at the camp holds up an empty sample jar and shrugs; labels 'most likely an asteroid', 'not proven: no piece found'" },
  { id: "b12", beats: 7, plate: [], say: "Asteroid or comet, they still argue over one June *morning*.", sayAt: 0.1, turn: true,
    scene: "back to the 1908 forest: the fireball streaks in toward the horizon, arriving exactly as frame one" },
  { id: "b13", beats: 2, plate: [], scene: "close (overlay) over frame one" },
];

// Ten alternative first beats (attention skill); BEATS[0] is the chosen one (the blast over the 1908 forest).
export const OPENINGS = [
  { id: "o1", beats: 7, plate: ["what blew up over", "*siberia* in 1908?"], say: "In nineteen oh eight something *exploded* over Siberia, and flattened eighty million trees.", sayAt: 0.3, scene: "the blast over the 1908 forest, flash on the horizon, trees bending (chosen)" },
  { id: "o2", beats: 7, plate: ["80 million trees.", "no *crater*. why?"], say: "Eighty million trees fell flat in Siberia, and there's no crater.", sayAt: 0.3, scene: "the searcher on a fallen trunk in a sea of fallen trunks" },
  { id: "o3", beats: 7, plate: ["what *exploded* over", "siberia in 1908?"], say: "This is what a mystery looks like: a forest flattened, and nothing to blame.", sayAt: 0.3, scene: "the flattened forest from the air" },
  { id: "o4", beats: 7, plate: ["a *blast*, but", "no crater. why?"], say: "Something exploded over Siberia and left no crater at all.", sayAt: 0.3, scene: "the empty ground under the flash" },
  { id: "o5", beats: 7, plate: ["the 1908 *siberia*", "mystery"], say: "A flash brighter than the sun, and then the forest fell over.", sayAt: 0.3, scene: "the flash over the trees" },
  { id: "o6", beats: 7, plate: ["where's the *crater*?", "siberia, 1908"], say: "They looked for the crater for nineteen years, and there isn't one.", sayAt: 0.3, scene: "the searcher digging in the fallen forest" },
  { id: "o7", beats: 7, plate: ["*2,150 km²* flat.", "by what?"], say: "Two thousand square kilometres of forest, flattened in one morning, by what?", sayAt: 0.3, scene: "the flattened forest from the air with the meter running" },
  { id: "o8", beats: 7, plate: ["what hit *siberia*", "in 1908?"], say: "Nothing hit Siberia in nineteen oh eight, and still it flattened a forest.", sayAt: 0.3, scene: "the fireball above the horizon, nothing on the ground" },
  { id: "o9", beats: 7, plate: ["a *blast* with", "no crater"], say: "It was bright enough to be seen from far away, and it left no hole.", sayAt: 0.3, scene: "the flash over the forest" },
  { id: "o10", beats: 7, plate: ["the *tunguska*", "blast, 1908"], say: "In nineteen oh eight, Siberia's sky blew up.", sayAt: 0.3, scene: "the fireball bursting over the forest" },
];

export default {
  title: "what blew up over siberia in 1908?",
  bpm: 112,
  voice: VOICE,
  question: "what blew up over siberia in 1908?",
  // the follow test: one true reason to follow on b8, right after the number
  follow: { arm: "line", line: "a new why every day" },
  // the close squeezed to about 1 s (close.scale = closeDur / 3.35 of the overlay's collapse), then frame one
  close: { closeDur: 1.1, scale: 0.328 },
  // one dominant hue: honey amber, from dark resin brown through honey to pale straw; kept: the young trees' green and the searcher's blue scarf
  grade: { hue: 28, pull: 0.1, keep: [110, 210, 8], keepWidth: 30, ban: [255, 330], banTo: 30, satCap: 1.0, vibrance: 0.3, gamma: 1.0, shadow: 0.3, shadowEnd: 0.22, lift: 0.05 },
  beats: BEATS,
  meter: {
    label: "km² flat", unit: "", start: 0, decimals: 0, maxWidth: 760,
    segments: [
      { at: "b1+0.6", over: 2.6, from: 0, to: 40, ease: "inOut" },
      { at: "b3", over: 4.0, from: 40, to: 360, ease: "linear" },
      { at: "b4", over: 4.0, from: 360, to: 1000, ease: "linear" },
      { at: "b5", over: 3.6, from: 1000, to: 1400, ease: "linear" },
      { at: "b6", over: 4.2, from: 1400, to: 2150, ease: "out" },
      { at: "b13", over: 1.0, from: 2150, to: 0, ease: "inOut" },
    ],
    payoffAt: "b7",
  },
  cover: { at: 0.6 },
  publish: {
    source: "G. Longo, \"The Tunguska Event\", in Comet/Asteroid Impacts and Human Society (Springer, 2007): 2,150 ± 50 km² of forest flattened; NASA, \"115 Years Ago: The Tunguska Asteroid Impact Event\" (2023) gives the same area as 830 square miles. See research/ledger.md.",
    instagram: {
      caption: "what blew up over siberia in 1908? something exploded and flattened 2,150 km² of forest, 830 square miles, and left no crater.\nthe fallen trees all point away from one spot, and at that spot they still stand, so the blast came from above. most likely a space rock burst in the air 5 to 10 km up. nobody has ever found a piece of it, so it isn't proven.\nsource: g. longo, 2007; nasa",
      hashtags: ["siberia", "tunguska", "asteroid", "mystery", "science"],
    },
    tiktok: {
      caption: "what blew up over siberia in 1908? 2,150 km² of forest flat, and no crater. most likely a space rock that burst in the air. nobody has found a piece. source: g. longo, 2007; nasa",
      hashtags: ["tunguska", "siberia", "mystery", "science", "learnontiktok"],
    },
    youtube: {
      title: "what blew up over siberia in 1908?",
      description: "on 30 june 1908 something exploded over the tunguska river in siberia and flattened 2,150 km² of forest (830 square miles, about 80 million trees). no crater and no piece of it were ever found. the fallen trees point away from one spot, and at that spot they still stand, stripped: the blast came from above. it most likely burst in the air, 5 to 10 km up, and was most likely an asteroid; that is not proven. the fireball and the blast in this film are reconstructions. sources: g. longo, \"the tunguska event\" (springer, 2007); nasa, \"115 years ago: the tunguska asteroid impact event\" (2023).",
      hashtags: ["tunguska", "science"],
    },
  },
  sound: {
    music: {
      // ElevenLabs score on the measured clock (sections cut from audio/timing.json beat starts: b1 0, b2 5.357, b3 6.964, b6 19.821, b8 27.321, b11 38.036, b13 end 45.536)
      eleven: {
        take: 1,
        plan: {
          positive_global_styles: ["dark cinematic mystery score", "low cello and double bass ostinato", "taiko and deep frame drums", "sparse piano and glass percussion", "112 BPM", "E minor", "tense, vast, Siberian wilderness", "clear on a phone speaker", "instrumental"],
          negative_global_styles: ["vocals", "singing", "choir", "humming", "synthwave", "8-bit chiptune", "dubstep", "comedy", "cartoon", "pop", "EDM", "lo-fi"],
          sections: [
            { section_name: "the blast", positive_local_styles: ["a huge deep boom and low brass swell on the very first beat", "taiko hits and a rising tense string tremolo", "loud, cinematic, startling"], negative_local_styles: ["intro", "fade in", "silence"], duration_ms: 5357, lines: [] },
            { section_name: "the search", positive_local_styles: ["the boom fades to a sparse low cello pulse with a slow heartbeat drum", "pizzicato and a single piano note now and then", "quiet, uneasy, curious, a mystery", "room for talking"], negative_local_styles: ["loud", "full drums", "busy", "solos"], duration_ms: 14464, lines: [] },
            { section_name: "the map", positive_local_styles: ["a slow rising string swell that builds", "then thins to one soft held chord and a long ring, almost silence", "awe"], negative_local_styles: ["drop", "heavy", "drums"], duration_ms: 7500, lines: [] },
            { section_name: "the answer", positive_local_styles: ["cinematic percussion kicks in, driving taiko and low cello", "a revelation, the pieces click together, powerful but not too loud", "room for talking"], negative_local_styles: ["solos", "busy melody", "choir"], duration_ms: 10715, lines: [] },
            { section_name: "the loop", positive_local_styles: ["the opening cello figure returns and keeps playing to the very last beat, tense and unresolved, ending mid-phrase as if it loops back to the start", "a rising tension"], negative_local_styles: ["final chord", "ritardando", "fade out", "silence", "ending"], duration_ms: 9650, lines: [] },
          ],
        },
      },
      file: "audio/music/eleven-dade892bce67.mp3", fadeOut: 0.2,
      style: "dark", key: "E", mode: "minor", progression: ["i", "VI", "III", "VII"], seed: 98, level: -2, drums: "soft",
      sections: [
        { from: "b1", energy: 3 }, { from: "b2", energy: 1 }, { from: "b3", energy: 1 }, { from: "b4", energy: 2 },
        { from: "b5", energy: 2 }, { from: "b6", energy: 2 }, { from: "b7", energy: 0 }, { from: "b8", energy: 2 },
        { from: "b9", energy: 3 }, { from: "b10", energy: 3 }, { from: "b11", energy: 2 }, { from: "b12", energy: 3 },
      ],
      hits: [
        { at: "b1", word: "exploded", kind: "impact" },
        { at: "b2", word: "crater", kind: "impact" },
        { at: "b4", word: "away", kind: "bass" },
        { at: "b5", word: "standing", kind: "bass" },
        { at: "b9", word: "rock", kind: "impact" },
        { at: "b11", word: "piece", kind: "bass" },
      ],
      // the bed drops out before the twist (no crater) and before the number, so each slams back as it lands
      drops: [{ at: "b1+4.2", beats: 2, tail: "cut" }, { at: "b7", beats: 3, tail: "cut" }],
    },
    // shared library only (assets/sfx), nothing generated: one sound on every picture change
    sfx: [
      { at: 0.0, file: "space/meteor-streak-whoosh-t1", level: -9 },                // the fireball, already arriving
      { at: 0.1, file: "impacts/old-cannon-boom", level: -5 },                      // frame one: the flash
      { at: "b1+2.2", file: "weather/toy-thunder-clap-t1", level: -10 },            // and then thunder
      { at: "b2+0.05", file: "transitions/whip-swish-air-t1", level: -9 },          // cut to the searcher
      { at: "b2+0.2", file: "nature/dawn-birds-mountain", level: -14 },
      { at: "b2+0.4", file: "ui/bubble-pop", level: -7 },                           // "no crater"
      { at: "b3+0.1", file: "ambience/mountain-campfire", level: -12 },             // 1927, the camp
      { at: "b3+0.5", file: "impacts/crash-thud-muffled", level: -11 },             // the spade
      { at: "b3+1.3", file: "impacts/crash-thud-muffled", level: -12 },
      { at: "b3+2.1", file: "impacts/crash-thud-muffled", level: -11 },
      { at: "b3+3.6", file: "foley/wooden-toy-rattle", level: -10 },                // the empty sieve
      { at: "b4+0.1", file: "transitions/surface-whoosh-up-t1", level: -8 },        // up over the trunks
      { at: "b4+1.5", file: "ui/tick-lamp-tink-t1", level: -9 },                    // the arrows
      { at: "b4+1.9", file: "ui/tick-lamp-tink-t2", level: -9 },
      { at: "b4+2.3", file: "ui/tick-lamp-tink-t3", level: -9 },
      { at: "b5+0.1", file: "foley/footsteps-away", level: -9 },                    // walking back along them
      { at: "b5+2.4", file: "transitions/soft-push-swell", level: -8 },             // the middle
      { at: "b5+3.2", file: "foley/ceiling-hatch-creak-t1", level: -10 },           // the bare trunks creak
      { at: "b6+0.1", file: "transitions/surface-whoosh-up-t2", level: -8 },        // high above
      { at: "b6+0.4", file: "ambience/flag-wind", level: -13 },
      { at: "b6+4.3", file: "foley/paper-slide", level: -9 },                       // back to the map
      { at: "b7+0.05", file: "foley/paper-scroll-unroll-t1", level: -7 },           // the map
      { at: "b7+2.3", file: "foley/pencil-scribble-t1", level: -9 },
      { at: "b8+0.2", file: "ui/soft-blip", level: -9 },
      { at: "b9+0.4", file: "transitions/surface-whoosh-up-t3", level: -9 },        // the look goes up
      { at: "b9+2.6", file: "space/meteor-streak-whoosh-t1", level: -6 },           // the body comes in (reconstruction)
      { at: "b9+3.6", file: "impacts/old-cannon-boom", level: -5 },                 // and bursts
      { at: "b9+4.0", file: "ui/bubble-pop", level: -8 },                           // "about 5 to 10 km up"
      { at: "b10+0.4", file: "impacts/old-cannon-boom", level: -6 },                 // the blast from above
      { at: "b10+0.6", file: "weather/toy-cloud-rumble-loop-t1", level: -8 },
      { at: "b10+2.0", file: "foley/wood-snap", level: -7 },                         // branches go
      { at: "b10+2.6", file: "foley/wood-snap", level: -8 },
      { at: "b10+3.1", file: "foley/wooden-stilt-clacks", level: -8 },               // the trees go over
      { at: "b11+0.2", file: "transitions/whip-swish-air-t2", level: -9 },          // the camp, the empty jar
      { at: "b11+0.4", file: "ui/tick-lamp-tink-t1", level: -8 },
      { at: "b11+0.8", file: "ui/bubble-pop", level: -8 },                          // "most likely an asteroid"
      { at: "b12+0.05", file: "transitions/whip-swish-air-t1", level: -9 },         // back to 1908
      { at: "b12+1.4", file: "space/meteor-streak-whoosh-t1", level: -9 },          // the fireball comes in again, into frame one
    ],
  },
};
