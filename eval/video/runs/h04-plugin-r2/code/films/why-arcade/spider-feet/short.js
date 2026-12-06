// "why don't spiders stick to their webs?" (Why Arcade short, picture only: no narrator, no music; brand sounds only).
// 120 BPM grid (one music beat = 0.5 s). Every claim is in research/ledger.md (primary source: Briceño & Eberhard 2012).
// Spine: a spider's web looks like it should glue her too (the usual answer is "she only walks the dry lines"), but her back
// leg pushes the glue line about 1,500 times per web, and she doesn't stick because her feet are hairy, coated and let go fast.
// Route: frame one is the spider laying her sticky spiral at dawn, back leg dabbing the line, the push counter already ticking;
// a fly sticks and she doesn't (question); the glue; the usual answer; turn 1 (her leg pushes the glue on every spoke); dive into
// the foot (hairs, tips, slow push / fast pull, the coat, the rinse test); the number at ~62% (1,500); the answer; turn 2 (shave
// the hairs: stuck); the share line; the close collapses back to frame one.

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why don't *spiders*", "stick to webs?"], reveal: true,
    scene: "frame one: low macro at dawn, the golden silk orb-weaver laying her sticky spiral, back leg thrusting the beaded line; amber backlight, glinting droplets; the push counter ticks" },
  { id: "b2", beats: 6, plate: ["a fly sticks.", "*she* doesn't."], turn: true,
    scene: "a fly hits the spiral beside her and stays, buzzing; she keeps walking" },
  { id: "b3", beats: 7, plate: ["the spiral is", "*beaded* with glue"], reveal: true,
    scene: "macro slide along the sticky spiral: glue beads strung on a thread, the stuck fly's wing pulling the line" },
  { id: "b4", beats: 7, plate: ["usual answer:", "she walks *dry* lines"], reveal: true,
    scene: "the web from the front; the spokes glow as dry lines, the spiral beaded; her feet step on spokes" },
  { id: "b5", beats: 8, plate: ["but her back leg", "*pushes* the glue"], turn: true,
    scene: "close on the back leg pressing the beaded line by the spinnerets, once per spoke; beads squash on the leg; the counter ticks" },
  { id: "b6", beats: 6, plate: ["every spoke.", "every *lap*."], reveal: true,
    scene: "she spirals inward fast, lap after lap, the leg dabbing at every spoke; the counter climbs" },
  { id: "b7", beats: 8, plate: ["so look at", "her *foot*"], turn: true,
    scene: "dive into the tip of the back leg: a thicket of branched hairs, each one lit, the glue line crossing them" },
  { id: "b8", beats: 7, plate: ["only hair *tips*", "touch the glue"], reveal: true,
    scene: "the line rests on hair tips; beads slide a little down a hair and snag on a branch, never reaching the skin" },
  { id: "b9", beats: 7, plate: ["slow push.", "*fast* pull."], reveal: true,
    scene: "the foot presses slowly, then flicks away along its length; the beads let go of the hair tips one by one" },
  { id: "b10", beats: 7, plate: ["and a *non-stick*", "coat"], reveal: true,
    scene: "an oily sheen slides along the hairs; beads bead up and roll off" },
  { id: "b11", beats: 7, plate: ["rinse it off:", "it sticks *harder*"], src: "lab test, isolated legs", turn: true,
    scene: "reconstruction: a rinsed leg on a lab line; the line stretches further before it lets go; a pull meter beside it doubles" },
  { id: "b12", beats: 9, plate: ["*1,500* pushes", "per leg, per web"], src: "briceño & eberhard 2012, about", reveal: true,
    scene: "the number: pull back to the whole web; every lap lights up as the counter rolls to 1,500; the square hops" },
  { id: "b13", beats: 8, plate: ["hairy, coated feet", "that *let go*"], answer: true, reveal: true,
    scene: "she walks across the spiral toward the fly, each foot touching glue and lifting clean" },
  { id: "b14", beats: 9, plate: ["shave the hairs:", "*stuck*"], src: "about 7x the grip", turn: true,
    scene: "reconstruction: a bare foot without hairs on the glue line; beads spread flat on the skin; the line stretches and holds" },
  { id: "b15", beats: 9, plate: ["sticky web.", "*non-stick* feet."], reveal: true,
    scene: "back on the web at dawn: she reaches the fly; the camera settles into frame one's angle" },
  { id: "b16", beats: 3, plate: [], scene: "close (overlay): frame one collapsed into the square" },
];

export const CHOICES = {
  default: "spider on a web, 'only the spokes are sticky, so she walks on those', cartoon spokes vs spiral, done",
  collision: "the usual answer says she avoids the glue, but her own back leg pushes the glue line about 1,500 times per web",
  ours: "the answer is in her feet, so the camera dives into one foot and stays there: hairs, tips, slow push, fast pull, the coat",
  constraint: "no words beyond 6 a plate, no narrator: the picture carries every step",
  risk: "spending a third of the film inside one foot",
  cut: "the old 'oil from her mouth' story (Fabre, Hingston) and the second species",
  signature: "the shaved foot that finally sticks",
};

export default {
  title: "why don't spiders stick to their webs?",
  bpm: 120,
  question: "why don't spiders stick to their webs?",
  close: { closeDur: 1.2, scale: 0.33 },
  // one dominant hue: dawn amber; kept: the spider's gold and the cool steel of the lab line
  grade: { hue: 34, pull: 0.07, keep: [50, 210], keepWidth: 30, satCap: 0.95, vibrance: 0.18, gamma: 1.0, shadow: 0.3, shadowEnd: 0.22, lift: 0.05 },
  beats: BEATS,
  meter: {
    label: "glue pushes, one leg", unit: "", start: 0, decimals: 0,
    segments: [
      { at: 0.0, over: 4.0, from: 0, to: 4, ease: "linear" },
      { at: "b2", over: 13.0, from: 4, to: 17, ease: "linear" },
      { at: "b6", over: 3.0, from: 17, to: 300, ease: "in" },
      { at: "b12+0.3", over: 2.3, from: 300, to: 1500, ease: "out" },
      { at: "b16", over: 0.01, from: 0, to: 0 },
    ],
    payoffAt: "b12+2.6",
  },
  cover: { at: 0.2 },
  sound: {
    // picture only (owner brief): no narrator and no music; the mix carries only the fixed brand sounds made in code
    music: { style: "pluck", key: "D", mode: "major", progression: ["I"], seed: 7, level: -60, sections: [{ from: "b1", energy: 0 }] },
    sfx: [],
  },
  publish: {
    source: "Briceño & Eberhard, 'Spiders avoid sticking to their webs', Naturwissenschaften 99:337-341 (2012)",
  },
};
