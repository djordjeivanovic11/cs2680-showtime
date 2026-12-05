// why do onions make you cry?  (Why Arcade short, about 66 s: 121 music beats). Beats on a 110 BPM grid (one music beat = 0.545 s).
// Hand-planned timeline (estimate at 3.2 words/s): number lands b7 at 33.3 s (50%), answer b8 at 39.8 s (60%), close in b11 from 62.2 s.
// Claims: research/ledger.md (L1-L13). Idea: brief.md.
//
// Voice: no line has been measured yet (no voice generated). Until the voice step runs, the planner estimates each
// line at voice.wps words a second. When skills/voiceover/scripts/short-voice.mjs writes audio/voice-durations.js,
// replace `durations: {}` below with its import, as every film does:
//   import VOICE_D from "./audio/voice-durations.js";   ...   voice: { durations: VOICE_D.durations, ... }
//
// Beat lengths are fixed (`beats: n`) so each line fits at about 3.2 words a second; the planner lengthens a beat
// on its own if a measured line runs long. Re-hook flags (turn / reveal / answer) follow channels/why-arcade/format.md 2a.

export const BEATS = [
  { id: "b1", beats: 9, plate: ["why do onions", "make you *cry*?"],
    say: "One cut, and you're crying over an onion that never did anything to you.", sayAt: 0.35,
    scene: "frame one, already moving: macro at board level, a knife edge (no hand in shot) has just broken the glossy red-violet skin of a halved red onion; a fan of fine droplets bursts toward the camera in slow motion, lit amber from the kitchen window behind; the meter reads 40 and falls as the droplets slow in the air; cut to the hero: a cook's face filling the frame, eyes already welling, one tear tipping over the lower lid, a blink and a wince (reference photos: cut red onion, watering eye)" },
  { id: "b2", beats: 12, plate: [], reveal: true,
    say: "I'm Annika. Every onion cell keeps a sulfur compound in its fluid, and an enzyme sealed in a sac.", sayAt: 0.35,
    scene: "the camera dives into the cut face of one onion layer, through the translucent wall of a single glowing cell: inside, small yellow sulfur molecules drift in the amber fluid; in the middle a big clear sac (the vacuole) holds a few violet enzyme shapes pressing at its skin (labels: sulfur compound, enzyme); cut to the cell from outside, a whole wall of them stacked like glass bricks, all calm" },
  { id: "b3", beats: 8, plate: [], turn: true,
    say: "Your knife rips both open, and the enzyme splits the sulfur compound apart.", sayAt: 0.35,
    scene: "the steel edge comes through the cell wall like a falling wall of light; the sac tears, the violet enzymes spill into the fluid and grab the yellow molecules; each one snaps in two with a spark (label: split); cut wider: a row of cells along the blade's path tearing open one after another" },
  { id: "b4", beats: 12, plate: ["*not* on", "its own"], src: "imai et al. · nature 2002", turn: true,
    say: "For decades, chemists thought the next step happened by itself. Then a Japanese team found a second enzyme doing it.", sayAt: 0.35,
    scene: "the split halves drift and nothing happens, the scene dimming a little; then a second, differently shaped enzyme (green, so it reads apart from the first) swims in out of the dark, catches a fragment and folds it; cut to close on it working, fragment after fragment (label: second enzyme)" },
  { id: "b5", beats: 11, plate: [], reveal: true,
    say: "It builds propanethial S-oxide, the chemical that makes you cry, and it drifts up as a gas.", sayAt: 0.35,
    scene: "each folded fragment lets go as a small glowing red-violet gas molecule; they rise out of the torn cells, up through the cut face and out into the kitchen air; cut out to real scale: a faint shimmering haze lifting off the board toward the cook's face above, the cook still blinking (label: propanethial S-oxide)" },
  { id: "b6", beats: 9, plate: [], turn: true,
    say: "But the blade does one more thing. The skin stretches, holds, then bursts.", sayAt: 0.35,
    scene: "high-speed look, side on at board level: the blade presses the onion's outer layer, the skin dimples and stretches, tight and shining; a held breath of stillness; it fails all at once: a fast jet of droplets fans out low and wide, then threads of juice stretch and break into a second, slower cloud of drops; the meter climbs from 0 as the jet leaves" },
  { id: "b7", beats: 12, plate: ["up to *40*", "metres a second"], src: "wu et al. · pnas 2025", reveal: true,
    say: "That's droplets of onion juice leaving the cut at nearly ninety miles an hour.", sayAt: 2.2,
    scene: "the number lands and the voice rests: the burst frozen at its widest, every droplet lit and trailing a short motion streak, the meter at 40; then the frame unfreezes and the mist climbs slowly upward past the camera toward the cook's face (labels: droplets)" },
  { id: "b8", beats: 14, plate: ["your eye", "*rinses* it out"], answer: true,
    say: "Meanwhile, the gas hits pain nerves on the surface of your eye, so your eye floods with tears to wash it away.", sayAt: 0.35,
    scene: "close on the cook's eye, huge in frame: the red-violet gas molecules settle on the clear front of the eye; under its surface a mesh of fine nerve endings lights up where they land (label: cornea); the light runs back along the nerve; cut to the lower lid filling, tears welling up and rolling, washing the molecules off the surface" },
  { id: "b9", beats: 11, plate: [], turn: true,
    say: "Want less spray? Use a sharp knife and cut slowly. Blunt, fast cuts throw far more droplets.", sayAt: 0.35,
    scene: "split frame side on at board level, the same high-speed look as b6: left, a dull knife chops fast and a thick fan of droplets erupts; right, a gleaming sharp knife slides slowly and only a few slow drops lift; cut to the sharp blade finishing its stroke clean (labels: blunt, sharp)" },
  { id: "b10", beats: 16, plate: ["*tearless*", "onion"], src: "kato et al. · sci rep 2016", turn: true,
    say: "Researchers in Japan even made an onion with about seven times less of that gas. Testers weren't moved to tears. You, sadly, still will be.", sayAt: 0.35,
    scene: "a pale gold tearless onion on its own board, cut in half: only a thin wisp of gas rises; the cook leans in, sniffs, raises an eyebrow, dry-eyed and smug; on 'You, sadly' the cook turns back to the ordinary red onion still waiting on the first board, blade already above it" },
  { id: "b11", beats: 7, plate: ["why do onions", "make you *cry*?"],
    scene: "the opening shot again: the blade comes down through the red onion's skin, the burst starts, the meter is back at 40, so the last frame is frame one" },
];

export default {
  title: "why do onions make you cry?",
  bpm: 110,
  voice: { durations: {}, lead: 0.35, gap: 0.12, wps: 3.2 },
  question: "why do onions make you cry?",
  // one rich red-violet (the onion's skin) with warm amber light against it; tune at build
  grade: { hue: 318, pull: 0.06, keep: [28, 40, 300], keepWidth: 34, satCap: 1, vibrance: 0.22, gamma: 0.95, shadow: 0.34, shadowEnd: 0.24, lift: 0.08 },
  beats: BEATS,
  meter: {
    label: "spray speed", unit: " m/s", start: 40, decimals: 0,
    segments: [
      // frame one: the spray is already in flight at its launch speed, up to 40 m/s (ledger L6); air drag slows it (ledger note 5)
      { at: "b1+0.6", over: 1.4, from: 40, to: 0, ease: "out", label: "slowing" },
      { at: "b1+2.1", over: 0.01, to: 0, label: "spray speed" },
      // b6: the skin bursts and the jet leaves the cut
      { at: "b6+2.6", over: 1.6, from: 0, to: 40, ease: "out", label: "spray speed" },
      // b7: the payoff, the top of the measured range 1.0-40 m/s (ledger L6)
      { at: "b7", over: 0.01, to: 40, label: "fastest drops" },
      // b11: back to frame one's label and value for the loop
      { at: "b11", over: 0.01, to: 40, label: "spray speed" },
    ],
    payoffAt: "b7",
  },
  cover: { at: 1.2 },
  publish: {
    source: "Wu et al., Droplet Outbursts from Onion Cutting, arXiv 2025 / PNAS 2025 (droplets up to 40 m/s); Imai et al., Nature 2002 (lachrymatory-factor synthase); Acosta et al., IOVS 2004 (corneal nerves and reflex tears); Kato et al., Scientific Reports 2016 (tearless onion). See research/ledger.md.",
    instagram: {
      caption: "why do onions make you cry? cutting breaks the cells, two enzymes turn a sulfur compound into a gas, and your eyes rinse it off. the cut also sprays juice at up to 40 metres a second. sources: imai et al., nature 2002; wu et al., pnas 2025",
      hashtags: ["onion", "cookingtips", "science", "chemistry"],
    },
    tiktok: {
      caption: "why do onions make you cry? two enzymes, one gas, and a spray at up to 40 m/s. source: wu et al. 2025; imai et al. 2002",
      hashtags: ["onion", "kitchenhacks", "science", "learnontiktok"],
    },
    youtube: {
      title: "why do onions make you cry?",
      description: "why do onions make you cry? cutting an onion breaks its cells, so the enzyme alliinase meets a sulfur compound it is normally kept apart from; a second enzyme, lachrymatory-factor synthase, turns the product into propanethial S-oxide, a gas that irritates nerves on the surface of the eye, which water to wash it off. the cut also bursts the onion's skin and sprays droplets of juice at up to 40 metres a second; sharper, slower cuts throw fewer and slower droplets.\nsources: Wu et al., PNAS 2025; Imai et al., Nature 2002; Acosta et al., IOVS 2004; Kato et al., Scientific Reports 2016.",
      hashtags: ["onion", "science", "cooking"],
    },
  },
  sound: {
    music: {
      style: "pluck", key: "D", mode: "minor", seed: 61, level: -1, drums: "full",
      progression: ["i", "VI", "III", "VII"],
      sections: [
        { from: "b1", energy: 2 }, { from: "b2", energy: 1 }, { from: "b3", energy: 2 }, { from: "b4", energy: 1 },
        { from: "b5", energy: 2 }, { from: "b6", energy: 3 }, { from: "b7", energy: 4 }, { from: "b8", energy: 3 },
        { from: "b9", energy: 2 }, { from: "b10", energy: 2 }, { from: "b11", energy: 3 },
      ],
    },
    // effects are placed at the sound stage, each on a picture event; the overlay adds the click, the thunk and the "Whaaaat?"
    sfx: [],
  },
};
