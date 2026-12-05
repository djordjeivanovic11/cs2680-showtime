// why do onions make you cry?  (Why Arcade short, about 60 s). Beats on a 120 BPM grid. Claims: research/ledger.md.
// No voice has been measured yet, so line lengths are estimated (voice.wps). After the free voice step writes
// audio/voice-durations.js, add `import VOICE_D from "./audio/voice-durations.js";` and `durations: VOICE_D.durations`.
// Estimated plan (words / 3.5 + 0.15 s a line): 14 beats, 60.0 s; answer b8 at 30.5 s (51%); the 40 lands at b10, 39.0 s (65%);
// follow b11 at 45.0 s; 157 spoken words; every beat 3-6 s, so a turn, a reveal or the number at least every 7 s.

export const BEATS = [
  { id: "b1", beats: 9, plate: ["why do", "*onions*", "make you cry?"], say: "Slice an onion and it fires a mist of tiny drops into the air.", sayAt: 0.3,
    scene: "frame one: low over the board, a golden onion with a face, mid-slice, wincing; a glittering burst of droplets sprays up past the knife toward the camera in warm kitchen light (meter at 40); at 0.9 s the picture snaps back to the blade just touching the skin and the cut plays again in slow motion, the onion's eyes on the blade" },
  { id: "b2", beats: 9, plate: [], turn: true, say: "On a high-speed camera, the blade squeezes the top layer until it bursts.", sayAt: 0.3,
    scene: "macro, slow motion (label: slow motion): the edge presses the shiny top layer, which bulges; it splits and a jet of mist shoots out, then threads of juice stretch and break into drops; cut wide as the drops hang in the light, the meter ticking up to the slowest ones" },
  { id: "b3", beats: 8, plate: [], turn: true, say: "So what's in those drops? Inside each cell, two chemicals are kept apart.", sayAt: 0.3,
    scene: "dive into one drop and through the cut face into the onion's tissue: a wall of brick-like cells (as in a light-microscope photo of onion skin); one cell up close: the big clear vacuole holding glowing amber enzymes (label: alliinase), a thin rim of cytoplasm along the wall holding small sulfur molecules (label: isoalliin)" },
  { id: "b4", beats: 9, plate: [], say: "Cut the cell and they mix: an enzyme snaps the sulfur one into pieces.", sayAt: 0.3,
    scene: "the knife edge comes through the cell wall like a falling cliff; the vacuole tears and the enzymes pour into the rim; one enzyme grabs a sulfur molecule and snaps it in two, then dozens at once" },
  { id: "b5", beats: 9, plate: [], turn: true, say: "Then a second enzyme, discovered only in 2002, turns one piece into a vapour.", sayAt: 0.3,
    scene: "a different, smaller enzyme bustles in (label: lachrymatory factor synthase · found 2002); it catches a broken piece and reshapes it, and the new molecule lifts off as vapour, then hundreds more rise out of the torn cells like steam" },
  { id: "b6", beats: 7, plate: [], reveal: true, say: "Chemists call it propanethial S-oxide. Your eyes call it a problem.", sayAt: 0.3,
    scene: "one molecule up close, turning, sulfur atom glowing yellow (label: propanethial S-oxide); pull back up out of the onion: the vapour and the mist drift up from the board, the onion looking smug" },
  { id: "b7", beats: 10, plate: [], say: "It reaches your eye, and nerves in the cornea read it as a burn.", sayAt: 0.3,
    scene: "a human eye fills the frame, cool blue against the warm kitchen; the vapour and a few drops land on the clear dome of the cornea; cut inside the surface: fine nerve endings under it flare one by one, a pulse running back along the nerve (label: corneal nerves)" },
  { id: "b8", beats: 11, plate: ["cut cells make", "*tear gas*"], answer: true, say: "That's why you cry: broken onion cells make a gas that stings, and tears rinse it off.", sayAt: 0.3,
    scene: "the eye waters: a tear wells along the lid and washes across the cornea, carrying the molecules away; cut to the onion, which looks up at the crying eye, a little sheepish" },
  { id: "b9", beats: 6, plate: [], turn: true, say: "And that first burst is the fast one.", sayAt: 0.3,
    scene: "back to the board, slow motion again: the blade breaks the top layer and the first jet of mist leaves, the fastest drops streaking ahead of the rest as the meter climbs" },
  { id: "b10", beats: 12, plate: ["*40* m/s", "first spray"], src: "wu et al. · pnas 2025", reveal: true, say: "That's about ninety miles an hour. From a vegetable.", sayAt: 2.6,
    scene: "the number lands and the voice rests: the burst from above, the fastest drops leaving speed streaks against the dark wood, the biggest spray of the film; then the onion's face, proud, as the voice gives the miles an hour" },
  { id: "b11", beats: 6, plate: [], follow: true, say: "I'm Annika. I read the papers for you.", sayAt: 0.3,
    scene: "the drops settle; the onion turns and pushes a printed paper across the board toward the camera (its first page drawn, no readable text)" },
  { id: "b12", beats: 10, plate: ["*sharp* blade", "slow cut"], turn: true, say: "Want less spray? A sharp blade and a slow cut throw fewer, slower drops.", sayAt: 0.3,
    scene: "split frame, two blades in slow motion: left, a dull blade slams down and a big fast spray bursts out; right, a sharp blade slides in slowly and only a few slow drops lift; the onion nervously eyes the sharp one" },
  { id: "b13", beats: 8, plate: [], say: "Because it all starts with the very first cut.", sayAt: 0.3,
    scene: "the camera drifts back to the low angle of frame one, the blade lifting over the onion, the onion's eyes following it" },
  { id: "b14", beats: 6, plate: ["why do", "*onions*", "make you cry?"],
    scene: "the blade comes down and the burst sprays toward the camera: the last frame is frame one" },
];

export default {
  title: "why do onions make you cry?",
  bpm: 120,
  voice: { lead: 0.3, gap: 0.12, wps: 3.5, speed: 1.12 },
  question: "why do onions make you cry?",
  // warm amber kitchen with the gold onion; blue kept for the eye and the tears; no purple (the house grade bans it)
  grade: { hue: 38, pull: 0.08, keep: [205, 14], keepWidth: 34, satCap: 1, vibrance: 0.22, gamma: 0.95, shadow: 0.34, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "spray speed", unit: " m/s", start: 40, decimals: 0,
    segments: [
      // the picture rewinds to the blade touching the skin: nothing has sprayed yet
      { at: "b1+0.9", over: 0.4, from: 40, to: 0, ease: "inOut", label: "SPRAY SPEED" },
      // the slow-motion burst: the slowest drops, 1.0 m/s (ledger S1)
      { at: "b2+1.6", over: 1.4, to: 1, decimals: 1, ease: "out", label: "slowest drops" },
      // the first burst again: the fastest drops climb to the record of the measured range
      { at: "b9+0.4", over: 2.4, to: 40, decimals: 0, ease: "in", label: "fastest drops" },
      { at: "b10", over: 0.01, to: 40, label: "first spray" },
    ],
    payoffAt: "b10",
  },
  cover: { at: 0.5 },
  publish: {
    source: "Wu et al., \"Droplet outbursts from onion cutting,\" PNAS 2025 (droplets 1-40 m/s; sharp, slow cuts throw fewer, slower drops); Imai et al., Nature 2002 (lachrymatory factor synthase); Brodnitz & Pascale 1971 (propanethial S-oxide); Lancaster & Collin 1981 (enzyme and substrate kept apart); Belmonte et al., TFOS DEWS II 2017 (corneal nerves). See research/ledger.md.",
    instagram: {
      caption: "why do onions make you cry? cutting breaks cells that keep two chemicals apart; they mix into a gas that stings your eyes, and the first cut sprays drops at up to 40 m/s. source: wu et al., pnas, 2025",
      hashtags: ["onions", "cooking", "science", "kitchenhacks"],
    },
    tiktok: {
      caption: "why do onions make you cry? the first cut sprays drops at up to 40 m/s. source: wu et al., pnas 2025",
      hashtags: ["onion", "cookingtips", "science", "learnontiktok"],
    },
    youtube: {
      title: "why do onions make you cry?",
      description: "why do onions make you cry? an onion cell keeps the enzyme alliinase apart from a sulfur compound. cutting mixes them, and a second enzyme, lachrymatory factor synthase (found in 2002), turns the product into propanethial S-oxide, a vapour that sets off nerves in the cornea, so tears rinse it away. a 2025 high-speed camera study found the first cut sprays droplets at up to 40 m/s, and that sharp blades and slow cuts throw fewer, slower drops.\nsources: Wu et al., PNAS 2025; Imai et al., Nature 2002; Brodnitz & Pascale, J. Agric. Food Chem. 1971; Lancaster & Collin, Plant Science Letters 1981; Belmonte et al., The Ocular Surface 2017.",
      hashtags: ["onions", "science", "cooking"],
    },
  },
  sound: {
    music: {
      style: "marimba", key: "G", mode: "major", seed: 61, level: -1, drums: "full",
      progression: ["I", "V", "vi", "IV"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b3", energy: 1 }, { from: "b5", energy: 2 }, { from: "b7", energy: 3 },
        { from: "b9", energy: 3 }, { from: "b10", energy: 4 }, { from: "b11", energy: 2 }, { from: "b12", energy: 3 }, { from: "b14", energy: 2 },
      ],
    },
    // library effects only, each on a picture event (no knife-cut effect exists in assets/sfx yet: brief.md); the overlay adds
    // the click, the thunk and the "Whaaaat?"
    sfx: [
      ...[0, 14, 28, 42].map((at) => ({ at, file: "ambience/kitchen-night", level: -18 })),
      // b1: the burst, then the snap back to the blade
      { at: 0.05, file: "transitions/whip-swish-air-t1", level: -8 }, { at: "b1+0.9", file: "transitions/whip-swish-air-t2", level: -10 },
      // b2: the layer bursts in slow motion; the drops hang
      { at: "b2+1.4", file: "impacts/wow-whomp-hit-t2", level: -9 }, { at: "b2+1.6", file: "foley/underwater-bubble-rise-t1", level: -11 },
      { at: "b2+3.0", file: "transitions/whip-swish-air-t3", level: -12 },
      // b3: the dive into a drop and the cell; two labels
      { at: "b3", file: "transitions/dive-whoosh", level: -7 }, { at: "b3+2.4", file: "ui/soft-blip", level: -10 }, { at: "b3+3.0", file: "ui/soft-blip", level: -10 },
      // b4: the wall breaks, the enzymes pour in, molecules snap
      { at: "b4+0.4", file: "impacts/wow-whomp-hit-t1", level: -10 },
      ...[1.8, 2.3, 2.7, 3.0, 3.3].map((o, i) => ({ at: "b4+" + o, file: "ui/tick-lamp-tink-t" + (1 + (i % 3)), level: -10 })),
      // b5: the second enzyme; vapour rises
      { at: "b5+0.4", file: "ui/soft-blip", level: -9 }, { at: "b5+2.2", file: "ui/lamp-column-rise-t1", level: -9 },
      // b6: the molecule; back up out of the onion
      { at: "b6", file: "ui/soft-blip", level: -10 }, { at: "b6+2.2", file: "transitions/surface-whoosh-up-t1", level: -9 },
      // b7: the eye; nerve endings flare
      { at: "b7", file: "transitions/soft-push-swell", level: -9 },
      ...[2.2, 2.6, 3.0, 3.4].map((o) => ({ at: "b7+" + o, file: "ui/pulse-tick-soft-t1", level: -9 })),
      // b8: the tear wells and runs
      { at: "b8+0.8", file: "foley/single-sad-drip-t1", level: -8 }, { at: "b8+2.6", file: "foley/single-sad-drip-t2", level: -9 },
      // b9: the first burst again, the meter climbing
      { at: "b9+0.4", file: "ui/lamp-column-rise-t1", level: -8 }, { at: "b9+1.0", file: "transitions/whip-swish-air-t1", level: -10 },
      // b10: the number lands; the biggest spray
      { at: "b10", file: "impacts/wow-whomp-hit-t1", level: -6 }, { at: "b10+0.4", file: "transitions/whip-swish-air-t2", level: -9 },
      // b11: the paper slides across the board
      { at: "b11+1.0", file: "transitions/whip-swish-air-t3", level: -12 },
      // b12: dull blade slams, sharp blade slides
      { at: "b12+0.8", file: "impacts/wow-whomp-hit-t2", level: -9 }, { at: "b12+2.6", file: "ui/soft-blip", level: -11 },
      // b14: home
      { at: "b14+2.6", file: "transitions/whip-swish-air-t1", level: -8 },
    ],
  },
};
