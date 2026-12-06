// "why does a boomerang come back?" Picture only (the brief: no voice, no music). 120 BPM grid (one beat = 0.5 s).
// Route: frame one is the boomerang already banking round, close to camera, with the question and the live "metres out"
// meter; at 3.5 s the overhead shows the loop close on the thrower's hand (the meter runs back to 0). Turn 1 (~9 s): it is
// not the bend, a four-arm cross comes back too. Then the mechanism, one idea a beat: each arm is a wing; thrown upright and
// spinning; the top tip meets faster air; faster air lifts more; that should tip it over; spinning things turn instead; so it
// steers in a circle. Turn 2 (~38 s): throw it harder and the circle stays the same size (Hunt's eq. 7), the boomerang sets
// it. The number (~43 s): the record long-distance throw, 238 m out and back, Manuel Schütz 1999, more than two football
// pitches. The share line, then the close collapses frame one into the square and loops. Every claim: research/ledger.md.
// Spine: a boomerang looks thrown away, but it flies a circle home, because its top arm meets faster air and lifts more, and
// a spinning thing turns instead of tipping; the boomerang, not your arm, sets the size of the circle.

export const BEATS = [
  { id: "b1", beats: 8, plate: ["why does a *boomerang*", "come back?"], reveal: true,
    scene: "frame one: chase cam beside a striped wooden boomerang banking round over a mown green field, close and huge, spinning; the thrower small in the distance; meter climbing" },
  { id: "b2", beats: 6, plate: ["you throw it *away*."], reveal: true,
    scene: "high overhead: the white trail closes its loop and the boomerang drops into the thrower's hand; meter runs back to 0" },
  { id: "b3", beats: 5, plate: ["is it the *bend*?"], turn: true,
    scene: "close, slow orbit round the boomerang held in the air, its elbow glinting" },
  { id: "b4", beats: 7, plate: ["a *cross* comes back too."], turn: true,
    scene: "overhead: a four-arm cross boomerang flies the same loop home" },
  { id: "b5", beats: 6, plate: ["each arm is a *wing*"], reveal: true,
    scene: "close on one arm: it slides apart to show its cut face, the wing profile, curved on top, flat below; air streaks bend over it" },
  { id: "b6", beats: 6, plate: ["thrown *upright*, spinning"], reveal: true,
    scene: "side view: the thrower releases it nearly upright; it spins away across the field" },
  { id: "b7", beats: 7, plate: ["the top tip meets", "*faster* air"], reveal: true,
    scene: "slow motion beside the upright spinning boomerang: a long yellow speed arrow at the top tip, a short one at the bottom" },
  { id: "b8", beats: 6, plate: ["faster air, *more lift*"], reveal: true,
    scene: "same view: pink lift arrows push sideways, big at the top, small at the bottom" },
  { id: "b9", beats: 5, plate: ["that should tip it *over*"], turn: true,
    scene: "a ghost of the boomerang tips over and falls; the real one keeps spinning" },
  { id: "b10", beats: 7, plate: ["spinning things *turn*", "instead"], reveal: true,
    scene: "the real boomerang's face swings slowly round (a curved arrow), its path bending to the side" },
  { id: "b11", beats: 8, plate: ["so it *steers*", "in a circle"], answer: true, reveal: true,
    scene: "overhead: the loop drawn whole, pink lift arrows at points round it all pointing to the middle" },
  { id: "b12", beats: 5, plate: ["throw it *harder*?"], turn: true,
    scene: "the thrower winds up; two launches at once, a fast one and a soft ghost" },
  { id: "b13", beats: 8, plate: ["*same* circle.", "the boomerang sets it"], src: "hugh hunt, cambridge, 2001", turn: true,
    scene: "overhead: the fast one and the soft one trace the very same circle; the fast one gets home first" },
  { id: "b14", beats: 10, plate: ["record: *238 m* out", "and back"], src: "guinness world records", reveal: true,
    scene: "the number: crane up over a long field; a long-distance boomerang flies out past chalk lines, the meter runs to 238; the square hops" },
  { id: "b15", beats: 6, plate: ["manuel schütz, *1999*"],
    scene: "the record loop comes all the way back to the thrower, who catches it" },
  { id: "b16", beats: 7, plate: ["more than 2", "*football pitches*"], reveal: true,
    scene: "top down: two football pitches end to end; the 238 m loop runs past both" },
  { id: "b17", beats: 8, plate: ["lopsided lift + spin", "= a *circle*"], answer: true,
    scene: "chase cam again: the boomerang banks home over the green, top arm flashing yellow" },
  { id: "b18", beats: 4, plate: [], scene: "close (overlay): frame one again, collapsed into the square" },
];

export const CHOICES = {
  default: "outback sunset, an Aboriginal hunter throws, arrows on a diagram, 'it's the shape', ends on 'and that's why it comes back'",
  collision: "you throw it away as hard as you like and the boomerang, not your arm, decides how far it goes",
  ours: "one mown sports field, one wooden boomerang seen huge from a chase cam, the physics drawn as arrows on the real thing; the turn is the same-size circle",
  constraint: "picture only: no voice, no music; every idea is a picture plus at most six words",
  risk: "putting precession ('spinning things turn instead') on screen in four words, trusting the picture",
  cut: "the history of boomerangs and hunting sticks; the bottom tip's slow-air arrow got its own beat and was folded into the top-tip beat",
  signature: "throw it harder and it comes back on the very same circle",
};

export default {
  title: "why does a boomerang come back?",
  bpm: 120,
  question: "why does a boomerang come back?",
  close: { closeDur: 2.0, scale: 0.55 },
  // one dominant hue: mown-grass green; kept: the warm wood of the boomerang, the yellow speed and pink lift arrows, the sky
  grade: { hue: 105, pull: 0.05, keep: [30, 50, 330, 205], keepWidth: 38, satCap: 0.95, vibrance: 0.15, gamma: 1.0, shadow: 0.28, shadowEnd: 0.22, lift: 0.05 },
  beats: BEATS,
  meter: {
    label: "metres out", unit: "m", start: 6, decimals: 0,
    segments: [
      { at: 0, over: 3.4, from: 6, to: 21, ease: "out" },
      { at: "b2", over: 2.6, from: 21, to: 0, ease: "inOut" },
      { at: "b4+0.3", over: 1.5, from: 0, to: 24, ease: "out" },
      { at: "b4+1.9", over: 1.4, from: 24, to: 0, ease: "in" },
      { at: "b11+0.4", over: 1.6, from: 0, to: 24, ease: "out" },
      { at: "b11+2.2", over: 1.4, from: 24, to: 0, ease: "in" },
      { at: "b13+0.2", over: 1.1, from: 0, to: 24, ease: "out" },
      { at: "b13+1.5", over: 1.0, from: 24, to: 0, ease: "in" },
      { at: "b14+0.4", over: 2.6, from: 0, to: 238, ease: "out" },
      { at: "b15+0.3", over: 2.0, from: 238, to: 0, ease: "in" },
      { at: "b18", over: 0.01, from: 6, to: 6 },
    ],
    payoffAt: "b14+3.0",
  },
  cover: { at: 0.4 },
  publish: {
    source: "Guinness World Records, 'Farthest Long Distance Boomerang throw (male)' (238 m, Manuel Schütz, 1999); Hugh Hunt, 'Boomerang Theory', University of Cambridge (2001); the ledger is in research/ledger.md.",
  },
};
