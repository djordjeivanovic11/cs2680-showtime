// why don't spiders stick to their webs?  (Why Arcade short, about 63 s). Beats on a 100 BPM grid (0.6 s a beat).
// Claims: research/ledger.md (L1-L10). Beat sheet only: no scenes, voice, music or effects exist yet.
// Voice: no lines are measured yet, so `durations` is empty and each line is estimated at `wps`. When the voice step
// has run, import its measurements here as the other films do:
//   import VOICE_D from "./audio/voice-durations.js";   ...   voice: { durations: VOICE_D.durations, ... }
//
// Planned clock (beats fixed below; a measured line that runs long will lengthen its beat):
//   b1 0.0 | b2 4.2 | b3 9.0 | b4 14.4 | b5 19.8 | b6 25.2 | b7 31.2 | b8 37.2 (number, 59%) | b9 44.4 (answer, 70%)
//   b10 50.4 (follow) | b11 53.4 | b12 59.4-63.0 (close, back to frame one)
// Annika: 11 lines, 154 words (estimated at 3.5 words a second, voice.speed 1.12).

export const BEATS = [
  { id: "b1", beats: 7, plate: ["why don't spiders", "stick to *their* webs?"],
    say: "That fly can't pull free. The spider sprints across the very same web.", sayAt: 0.3,
    scene: "frame one, deep violet dusk, warm light behind the web: a fly already caught on the glowing spiral, buzzing, gold glue beads trembling; the banded garden spider (adult female, eight eyes catching the light) turns her face to it at the hub; on 0.5 s she sprints down the web towards the fly, the camera low and racing with her; cut to her face arriving over the fly" },
  { id: "b2", beats: 8, plate: [], turn: true,
    say: "Here's the first surprise: most of these threads aren't sticky at all.", sayAt: 0.3,
    scene: "a raking light sweeps the whole web: the spokes and frame stay dry and dark, only the spiral lights up bead by bead in gold (labels: dry spoke, glue spiral); the spider, unbothered, sits on a spoke and cocks her head at camera" },
  { id: "b3", beats: 9, plate: [], reveal: true,
    say: "Spokes and frame are dry silk. The glue sits only on the spiral, in tiny beads.", sayAt: 0.3,
    scene: "macro dive along one turn of spiral: a row of evenly spaced glue droplets on the thread like a string of lit beads, a dust mote sticking to one; cut across to a dry spoke beside it, bare and taut (labels: dry frame, glue beads)" },
  { id: "b4", beats: 9, plate: [], turn: true,
    say: "So it tiptoes on the dry spokes? It can't. Laying that spiral means touching it.", sayAt: 0.3,
    scene: "the same spot, an empty frame and spokes: the spider starts a new web (the live number drops to 0, 'new web'); she walks the spokes, then cut close as she reaches back with a hind leg, draws fresh sticky line from her spinnerets and presses it onto a spoke; her face, mid-work" },
  { id: "b5", beats: 9, plate: ["*hundreds* to *thousands*", "of glue touches"],
    say: "As it builds, its legs press the sticky line again and again, and never get caught.", sayAt: 0.3,
    scene: "the build sped up from above: the spiral winds inwards turn by turn while a small spark marks every touch of a leg on glue, sparks multiplying across the web; cut low to her legs flicking on and off the glowing line" },
  { id: "b6", beats: 10, plate: [], reveal: true,
    say: "Trick one: footwork. Each leg goes down and lifts off so carefully, the glue barely grips.", sayAt: 0.3,
    scene: "slow motion on one foot meeting the sticky line: it sets down on a sliver of thread, the glue bead stretches a little and lets go as the leg lifts away cleanly; cut to the whole leg repeating it in rhythm (label: footwork)" },
  { id: "b7", beats: 10, plate: [], reveal: true,
    say: "Trick two: branching hairs on the legs, so very little leg ever meets the glue.", sayAt: 0.3,
    scene: "microscope zoom into the leg: a dense forest of branched hairs; a glue bead rests on a few hair tips, held off the leg's surface; cut out to the spider finishing the last turns of spiral (label: branched hairs)" },
  { id: "b8", beats: 12, plate: ["*23.2* metres", "of glue line"], src: "opell & stellwagen 2019 · one web, average",
    say: "That's one banded garden spider's web, on average. Nearly the length of a tennis court.", sayAt: 2.4,
    scene: "the number lands and the voice rests: the finished web, every turn of spiral lit gold at once, the spider settling head-down at the hub and looking at camera; then the spiral pulled out straight and laid along a tennis court beside her web, reaching nearly baseline to baseline as she watches from its end (label: 23.77 m court)" },
  { id: "b9", beats: 10, plate: ["light steps,", "hairy legs,", "*non-stick* coat"], answer: true, turn: true,
    say: "Trick three: a chemical coat. Scientists washed it off spiders' legs, and the legs stuck harder.", sayAt: 0.3,
    scene: "a lab bench under a warm lamp: a single spider leg (not the hero's) dipped in a clear wash, then touched to a sticky line: the glue clings and stretches long; side by side with an unwashed leg that lets go (labels: washed leg, unwashed leg); cut back to the hero at the hub, untouched" },
  { id: "b10", beats: 5, plate: [], follow: true,
    say: "I'm Annika. A new why every day.", sayAt: 0.3,
    scene: "the hero at the hub turns to camera, the whole web glowing behind her, one leg raised as if waving" },
  { id: "b11", beats: 10, plate: [], turn: true,
    say: "Old web? She eats it, then spins a new one for the next fly.", sayAt: 0.3,
    scene: "next evening, the web sagging and dusty: she rolls the old spiral into a ball and eats it (the number falls to 0, 'eaten'); fast build of the fresh web, spiral winding in and the number climbing back; a fly drifts towards the new web" },
  { id: "b12", beats: 6, plate: ["why don't spiders", "stick to *their* webs?"],
    scene: "the fly hits the new web and sticks; the spider at the hub turns her face to it, so the last frame is frame one" },
];

export default {
  title: "why don't spiders stick to their webs?",
  bpm: 100,
  // no measured lines yet: every line is estimated at wps (see the header); speed is read by the voice step only
  voice: { durations: {}, lead: 0.3, gap: 0.12, wps: 3.5, speed: 1.12 },
  question: "why don't spiders stick to their webs?",
  // one rich hue: deep violet dusk; warm gold kept for the glue beads and the backlight (tune at the world stage)
  grade: { hue: 268 },
  beats: BEATS,
  meter: {
    label: "glue line", unit: " m", start: 23.2, decimals: 1,
    segments: [
      // a new web starts: the count goes back to zero (b4)
      { at: "b4+0.2", over: 0.5, from: 23.2, to: 0, ease: "inOut", label: "new web" },
      // the spiral is laid through b4-b7: illustrative linear climb, not a measured rate (ledger notes)
      { at: "b4+1.0", over: 21.6, to: 20, ease: "linear", label: "GLUE LINE" },
      // the finished web: 23.2 m on average for an adult female A. trifasciata (ledger L3)
      { at: "b8", over: 0.6, to: 23.2, ease: "out", label: "one web" },
      // the old web is eaten (ledger L10), the new one is spun, and the loop closes on 23.2 m
      { at: "b11+0.6", over: 2.6, to: 0, ease: "inOut", label: "eaten" },
      { at: "b11+3.4", over: 2.4, to: 23.2, ease: "out", label: "new web" },
      { at: "b12", over: 0.01, to: 23.2, label: "one web" },
    ],
    payoffAt: "b8",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Briceño & Eberhard, Naturwissenschaften 2012 (leg movements, branched hairs, non-stick coating; washed legs stuck harder); Opell & Stellwagen, Scientific Reports 2019 (dry frame and spokes, glue only on the spiral, 23.2 m of capture thread per Argiope trifasciata web); ITF Rules of Tennis (23.77 m court); Opell, Journal of Arachnology 2020 (web recycling). See research/ledger.md.",
    instagram: {
      caption: "why don't spiders stick to their own webs? most of the web isn't sticky, and for the glue they have three tricks. source: briceño & eberhard 2012; opell & stellwagen 2019",
      hashtags: ["spiders", "animalfacts", "science", "nature"],
    },
    tiktok: {
      caption: "why don't spiders stick to their own webs? footwork, hairy legs and a non-stick coat. source: briceño & eberhard 2012",
      hashtags: ["spiders", "animalfacts", "science", "learnontiktok"],
    },
    youtube: {
      title: "why don't spiders stick to their webs?",
      description: "why don't spiders stick to their own webs? an orb web's frame and spokes are dry silk; only the spiral carries glue, about 23.2 m of it in an average banded garden spider web. while building, a spider still presses on the glue hundreds to thousands of times, and three traits keep it free: careful leg movements, dense branched hairs that cut the contact area, and a non-stick chemical coating (legs washed with hexane and water stuck harder).\nsources: Briceño & Eberhard, Naturwissenschaften 2012; Opell & Stellwagen, Scientific Reports 2019; ITF Rules of Tennis; Opell, Journal of Arachnology 2020.",
      hashtags: ["spiders", "science", "animals"],
    },
  },
  sound: {
    // a sketch for the score stage only: nothing composed or generated yet; effects are placed at the sound stage
    music: {
      style: "pluck", key: "A", mode: "minor", seed: 61, level: -1, drums: "full",
      progression: ["i", "VI", "III", "VII"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 1 }, { from: "b4", energy: 2 }, { from: "b6", energy: 3 },
        { from: "b8", energy: 4 }, { from: "b9", energy: 3 }, { from: "b10", energy: 2 }, { from: "b11", energy: 3 }, { from: "b12", energy: 2 },
      ],
    },
    sfx: [],
  },
};
