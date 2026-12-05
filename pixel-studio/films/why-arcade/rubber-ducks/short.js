// "why did ducks cross the ocean?": the share-first cut (2026-11-17; the first version, 73 s, was never posted). 120 BPM (one music beat =
// 0.5 s). Annika tells it fast (voice.speed 1.12 + tempo, about 3.6 words a second, ~137 words); `*word*` marks the word the music hits.
// Route: frame one is the payoff picture (thousands of toys loose on the open ocean) with the question; by 5 s the twist is shown and said (a
// storm knocked their container off a ship); then the stakes (nobody went after them, months adrift, Alaska), the chart (Ebbesmeyer knew the
// night and the place, so every find mapped the water), the number at ~60% (28,800, the square hops), the answer by 70% (the water turns in a
// giant circle), the one reason to follow, then the second twist (still being found ten years on; thousands never found) and a last line that
// flows into frame one. No outro; the close is squeezed to about 1.1 s. Every claim is in research/ledger.md.
// Spine: bath toys lost in a storm look like they'd just be lost, but they washed up in Alaska, because the surface water of the North Pacific
// turns in a giant circle, and knowing when and where they fell in let Ebbesmeyer and Ingraham check a current model; thousands were never found.

import SFX from "./audio/sfx.js";

const VOICE = { durations: {},   // the old 73 s cut's measured lines are dropped (new lines, new pace); short-voice.mjs writes new ones
   lead: 0.12, gap: 0.12, wps: 3.7, speed: 1.12, tempo: 1.25 };
export const BEATS = [
  { id: "b1", beats: 7, plate: ["why did *ducks*", "cross the ocean?"], say: "Thousands of rubber *ducks*, adrift in the middle of the Pacific.", sayAt: 0.45, reveal: true,
    scene: "frame one: a crane over a slate-grey open sea at dawn where hundreds of toys, mostly yellow ducks, bob and spread across the swell, a duck and a frog close in the foreground; the months meter reads 0" },
  { id: "b2", beats: 7, plate: [], say: "A *storm* in January nineteen ninety-two knocked their container off a ship.", sayAt: 0.15, turn: true,
    scene: "a cargo ship broadside in a lightning storm; a container slides, tips off the stack and splashes into the sea; the toys pour out" },
  { id: "b3", beats: 7, plate: [], say: "They weren't all ducks. There were *beavers*, turtles and frogs too.", sayAt: 0.15, reveal: true,
    scene: "close on the water: a yellow duck bobs with a face; a red beaver, a blue turtle, a green frog pop up beside it on their words" },
  { id: "b4", beats: 9, plate: [], say: "Nobody went after them, so the wind and the water carried them off for *months*.", sayAt: 0.15, turn: true,
    scene: "riding beside one duck across the swell while days and nights pass; the months meter ticks up" },
  { id: "b5", beats: 6, plate: ["*sitka*, alaska"], say: "Then they started washing up on the beaches of *Alaska*.", sayAt: 0.15, reveal: true,
    scene: "a cold bright Alaskan beach, spruce and snowy peaks; a duck rides the wash in; a beachcomber in a red rain jacket spots it, picks it up, grins" },
  { id: "b6", beats: 9, plate: ["*jan 10*, 1992"], say: "Oceanographer Curtis Ebbesmeyer knew the night and place they fell in, so each find *mapped* the water.", sayAt: 0.15, turn: true,
    scene: "a warm paper chart of the North Pacific; an X at the spill, pins pop on the Alaska coast; a line draws from X to the pins" },
  { id: "b7", beats: 8, plate: ["*noaa* current model"], say: "Run a current model from the spill, and its paths *ended* on those same beaches.", sayAt: 0.15, reveal: true,
    scene: "dotted model paths run from the X along the current arrows and end on the real pins; each pin pings as a path arrives" },
  { id: "b8", beats: 7, plate: ["*28,800* toys", "guinness record"], reveal: true,
    scene: "the number: pull back to the whole North Pacific on the chart; the loop fills with 28,800 coloured dots; the square hops; the voice rests" },
  { id: "b9", beats: 10, plate: ["the toys *mapped*", "the currents"], say: "It's the water. It turns in a giant *circle* up there, and the toys rode it round and round.", sayAt: 0.15, answer: true, reveal: true,
    scene: "the whole loop of the North Pacific on the chart, current chevrons turning; a duck figurine rides it round, the camera chasing it" },
  { id: "b10", beats: 4, plate: [], say: "A new *why* every day.", sayAt: 0.1, follow: true, reveal: true,
    scene: "the figurine keeps riding the loop in the chase view" },
  { id: "b11", beats: 5, plate: [], say: "Ten years on, people were still *finding* them.", sayAt: 0.1, turn: true,
    scene: "the beach again, years later: the beachcomber, older, finds a faded white duck and laughs" },
  { id: "b12", beats: 8, plate: ["*plastic* dust"], say: "Thousands were never found, and out on the open ocean the sun keeps *breaking* them down.", sayAt: 0.1, turn: true,
    scene: "a calm sunny sea, a few faded toys far apart; one bleached duck cracks in the sun and crumbles into flecks that drift apart; the last picture cuts back to the open sea of frame one" },
  { id: "b13", beats: 2, plate: [], scene: "close (overlay): frame one again (the crane over the flock), collapsed into the square" },
];

// Ten alternative first beats (attention skill): different pictures, hook types and plates; BEATS[0] is the chosen one (the crane over the flock).
export const OPENINGS = [
  { id: "o1", beats: 8, plate: ["why did *ducks*", "cross the ocean?"], say: "Thousands of rubber *ducks*, adrift in the middle of the Pacific.", sayAt: 0.45, scene: "crane over the flock on the open sea (chosen)" },
  { id: "o2", beats: 8, plate: ["28,800 bath toys", "lost at *sea*"], say: "A storm just dumped twenty-eight thousand bath toys into the Pacific.", sayAt: 0.45, scene: "the container tips off the ship in lightning, toys pour out" },
  { id: "o3", beats: 8, plate: ["a *duck* in a storm.", "alone?"], say: "This duck is about to drift for years.", sayAt: 0.45, scene: "close on one wide-eyed duck bobbing in the storm among a few toys" },
  { id: "o4", beats: 8, plate: ["ducks on an *alaska*", "beach. why?"], say: "Somebody in Alaska just found a rubber duck from the other side of the Pacific.", sayAt: 0.45, scene: "the beachcomber picks up a duck on a cold beach" },
  { id: "o5", beats: 8, plate: ["who lost *28,800*", "bath toys?"], say: "Somebody lost twenty-eight thousand bath toys, and the ocean kept every one.", sayAt: 0.45, scene: "the open container on the water, toys spilling" },
  { id: "o6", beats: 8, plate: ["the ocean *keeps*", "ducks. why?"], say: "Years later, the ocean was still handing them back.", sayAt: 0.45, scene: "a faded white duck in the wash on the beach" },
  { id: "o7", beats: 8, plate: ["one *duck*,", "three years afloat"], say: "One bath duck went around the Pacific more than once.", sayAt: 0.45, scene: "a duck figurine riding the current loop on the chart" },
  { id: "o8", beats: 8, plate: ["28,800 toys.", "no *plan*."], say: "Nobody planned this: twenty-eight thousand toys, one storm.", sayAt: 0.45, scene: "the ship in the storm, the container slides" },
  { id: "o9", beats: 8, plate: ["how did *ducks*", "reach alaska?"], say: "They floated all the way to Alaska, and a scientist was waiting.", sayAt: 0.45, scene: "the chart with an X and a line to Alaska" },
  { id: "o10", beats: 8, plate: ["the *duck* that", "crossed the ocean"], say: "This is the duck that crossed an ocean, and it wasn't alone.", sayAt: 0.45, scene: "the four toys popping up in the swell" },
];

export default {
  title: "why did 28,800 ducks cross the ocean?",
  bpm: 120,
  voice: VOICE,
  question: "why did ducks cross the ocean?",
  // the follow test: one true reason to follow on b10, right after the number and the answer
  follow: { arm: "line", line: "a new why every day" },
  // the close squeezed to about 1 s (close.scale = closeDur / 3.35 of the overlay's collapse), then frame one
  close: { closeDur: 1.0, scale: 0.299 },
  // one dominant hue: slate grey-blue of the sea and the cold beach; kept: the four toys' colours and the warm paper of the chart
  grade: { hue: 212, pull: 0.06, keep: [0, 50, 120, 225, 35], keepWidth: 40, satCap: 0.95, vibrance: 0.2, gamma: 1.0, shadow: 0.3, shadowEnd: 0.22, lift: 0.06 },
  beats: BEATS,
  meter: {
    label: "months adrift", unit: "", start: 0, decimals: 0,
    segments: [
      { at: "b2+0.5", over: 15.5, from: 0, to: 9, ease: "linear" },
      { at: "b5+0.5", over: 1.0, from: 9, to: 10, ease: "linear" },
      { at: "b8", over: 0.01, from: 0, to: 0, label: "toys overboard", unit: "" },
      { at: "b8+0.2", over: 1.8, from: 0, to: 28800, ease: "out" },
      { at: "b9", over: 0.01, from: 10, to: 10, label: "months adrift", unit: "" },
      { at: "b9+0.5", over: 4.5, from: 10, to: 45, ease: "inOut" },
      { at: "b13", over: 0.01, from: 0, to: 0 },
    ],
    payoffAt: "b8+2.1",
  },
  cover: { at: 0.2 },
  publish: {
    source: "Guinness World Records, 'Most bath toys lost at sea' (28,800); Ebbesmeyer and Ingraham, 'Pacific toy spill fuels ocean current pathways research', Eos 75(37):425 (1994); Ebbesmeyer, 'Beachcombing Science from Bath Toys' (Beachcombers' Alert); Ingraham and Miyahara, OSCURS, NOAA Technical Memorandum NMFS F/NWC-130, 1988; the ledger is in research/ledger.md.",
    instagram: {
      caption: "why did 28,800 rubber ducks end up on a beach in alaska?\na storm in january 1992 knocked a container of bath toys off a ship. they drifted for months, and because oceanographers knew when and where they fell in, every find showed where the water had carried them. thousands were never found.\nsource: guinness world records; ebbesmeyer & ingraham, eos 1994",
      hashtags: ["rubberducks", "ocean", "oceancurrents", "history"],
    },
    tiktok: {
      caption: "why did 28,800 rubber ducks cross the ocean? bath toys lost in a 1992 storm washed up in alaska and helped oceanographers check a current model. source: guinness world records, eos 1994",
      hashtags: ["rubberducks", "ocean", "history", "learnontiktok"],
    },
    youtube: {
      title: "why did 28,800 ducks cross the ocean?",
      description: "28,800 bath toys (yellow ducks, red beavers, blue turtles, green frogs) fell into the north pacific in a storm on 10 january 1992 and began washing up near sitka, alaska. because the time and place of the spill were known, curtis ebbesmeyer and jim ingraham used the finds to check ingraham's ocean surface current model. thousands of toys were never found; at sea, sunlight breaks the plastic into dust.\nsources: guinness world records; ebbesmeyer & ingraham, eos 75(37), 1994; ingraham & miyahara, noaa 1988.",
      hashtags: ["rubberducks", "ocean"],
    },
  },
  sound: {
    music: {
      // the score: a new ElevenLabs take on the new clock (not generated; section lengths re-cut from the measured beat starts when the voice is made).
      // Rollicking sea shanty, 120 BPM, D dorian. The composed score is the fallback.
      file: "audio/music/eleven-12ffc8b38496.mp3", fadeOut: 0.2,
      eleven: {
        take: 1, lengthMs: 46500,
        plan: {
          positive_global_styles: ["rollicking sea shanty", "120 BPM", "D minor (dorian)", "button accordion and fiddle carry the tune", "foot stomps and hand claps on the beat", "upright bass", "a bodhran frame drum", "tin whistle accents", "playful, salty, fast, like a crew stomping on a wooden deck", "clear on a phone speaker", "instrumental"],
          negative_global_styles: ["vocals", "singing", "choir", "chanting", "synthwave", "8-bit chiptune", "electronic", "epic orchestral", "funk", "brass section", "lo-fi muffled", "slow ballad"],
          sections: [
            { section_name: "the hook and the storm", positive_local_styles: ["starts instantly on the downbeat with heavy foot stomps and the full band", "fiddle and accordion play a driving minor riff", "rough seas energy"], negative_local_styles: ["intro", "fade in", "silence"], duration_ms: 8000, lines: [] },
            { section_name: "toys, drift, the beach", positive_local_styles: ["lighter and bouncy", "plucked fiddle and accordion chords", "playful tin whistle", "room in the middle range for talking"], negative_local_styles: ["loud", "heavy drums"], duration_ms: 11000, lines: [] },
            { section_name: "the chart", positive_local_styles: ["steady shanty groove", "soft accordion and bass", "the band builds slowly bar by bar", "a stomp-and-clap break in the last bar"], negative_local_styles: ["loud", "busy fiddle runs"], duration_ms: 9000, lines: [] },
            { section_name: "the number", positive_local_styles: ["one huge stomp and chord hit on the first beat", "then stop-time: single stomps with space between them"], negative_local_styles: ["busy", "continuous"], duration_ms: 3500, lines: [] },
            { section_name: "the because and the follow", positive_local_styles: ["bright, driving stomps return", "fiddle climbs", "room for a voice"], negative_local_styles: ["quiet", "drop"], duration_ms: 7500, lines: [] },
            { section_name: "years later and the loop", positive_local_styles: ["warm then thoughtful", "accordion melody softly", "then the opening riff returns and keeps playing to the last beat", "ends mid-phrase as if it loops back to the start"], negative_local_styles: ["final chord", "ritardando", "fade out", "silence", "ending"], duration_ms: 7500, lines: [] },
          ],
        },
      },
      style: "pluck", drums: "full", key: "D", mode: "minor", progression: ["i", "VII", "VI", "VII"], seed: 92, level: -1, swing: 0.15,
      sections: [{ from: "b1", energy: 4 }, { from: "b3", energy: 3 }, { from: "b6", energy: 3 }, { from: "b9", energy: 4 }, { from: "b11", energy: 2 }, { from: "b13", energy: 3 }],
      // fast format: hits on stressed words, never on the number's landing; the bed drops out before the number and slams back as it lands
      hits: [
        { at: "b1", word: "ducks", kind: "impact" },
        { at: "b2", word: "storm", kind: "impact" },
        { at: "b4", word: "months", kind: "bass" },
        { at: "b9", word: "circle", kind: "impact" },
        { at: "b12", word: "breaking", kind: "bass" },
      ],
      drops: [{ at: "b7+2.0", beats: 4, tail: "cut" }],
    },
    sfx: SFX,
  },
};
