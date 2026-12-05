// Spot effects: library items (assets/sfx), each on a picture event, as beat-relative cues that short-mix.mjs resolves on the plan
// (so they follow the beats when the narrator's measured lines move them). level: dB against the music. The hallmark sounds (the
// click at the square's pop, the thunk and "Whaaaat?" at the number, the close) come from the overlay. No generated effects.
const E = [];
const add = (at, file, level) => E.push({ at, file, level });
// b1-b2: the lot
add("b1+0.0", "vehicles/small-car-start-drive", -8); add("b1+0.05", "ambience/flag-wind", -22); add("b1+1.9", "vehicles/small-car-skid-t1", -12);
add("b1+2.9", "transitions/whip-pan", -11); add("b1+3.1", "crowd/queue-murmur", -14);
add("b2+0.0", "transitions/whip-swish-air-t1", -11); add("b2+0.9", "crowd/crowd-cheer", -15); add("b2+2.6", "transitions/whip-swish-air-t2", -11); add("b2+2.8", "crowd/queue-murmur", -15);
// b3: the pump and the laughing
add("b3+0.0", "transitions/whip-pan", -11);
for (let i = 0; i < 8; i++) add(`b3+${(0.5 + i * 0.28).toFixed(2)}`, "ui/tick-lamp-tink-t" + (1 + (i % 3)), -13);
add("b3+2.95", "transitions/whip-swish-air-t3", -11); add("b3+3.5", "crowd/men-laughing-fire", -13);   // the swish on the cut to the head-on shot (T_HEAD 3.0)
add("b3+3.7", "ui/bubble-pop", -11); add("b3+4.2", "ui/bubble-pop", -11); add("b3+4.7", "ui/bubble-pop", -11); add("b3+5.3", "foley/cartoon-plop-t1", -10);
// b4-b5: the dock, the count, the number
add("b4+0.0", "vehicles/ship-horn", -10); add("b4+0.1", "ambience/adriatic-quay", -20); add("b4+0.6", "vehicles/ramp-clank", -11);
for (let i = 0; i < 12; i++) add(`b4+${(0.6 + i * 0.31).toFixed(2)}`, "ui/pulse-tick-soft-t1", -14 + Math.round(i / 3));
add("b4+2.2", "transitions/surface-whoosh-up-t1", -10); add("b5+0.0", "transitions/soft-push-swell", -9);
// b6-b7: the factory, the car taken apart
add("b6+0.0", "transitions/whip-pan", -11); add("b6+0.1", "ambience/factory-hall-busy", -19); add("b6+2.2", "foley/bolt-ratchet-zips-t1", -12);
add("b7+0.0", "transitions/whip-swish-air-t1", -11); add("b7+0.5", "foley/bolt-ratchet-zips-t2", -11); add("b7+1.0", "ui/soft-blip", -11); add("b7+2.6", "ui/soft-blip", -11); add("b7+4.4", "ui/soft-blip", -11);
// b8: the floor comes apart, the lamps go out
add("b8+0.0", "transitions/dive-whoosh", -10); add("b8+0.8", "impacts/enamel-board-crack-t1", -9); add("b8+0.2", "ambience/factory-hall-empty", -18);
add("b8+2.4", "impacts/enamel-board-crack-t2", -11); add("b8+4.6", "transitions/whip-swish-air-t2", -12);
for (let i = 0; i < 5; i++) add(`b8+${(5.2 + i * 0.7).toFixed(2)}`, "ui/paper-tv-switch-off-t1", -13);
// b9: the empty quay, the barrier
add("b9+0.0", "transitions/soft-push-swell", -11); add("b9+0.1", "ambience/harbour-dusk", -18); add("b9+3.6", "transitions/whip-swish-air-t1", -12); add("b9+6.4", "transitions/whip-swish-air-t3", -12);
add("b9+7.05", "impacts/flap-drum-stop-clunk-t1", -9); add("b9+7.1", "foley/border-snap", -11); // the arm lands at T_DROP + 0.45
// b10: Washington, 2010
add("b10+0.0", "transitions/surface-whoosh-up-t2", -10); add("b10+0.2", "vehicles/last-car-engine", -12); add("b10+3.2", "crowd/applause-light", -16);
add("b10+4.6", "transitions/whip-pan", -11); add("b10+5.0", "ui/enamel-glint-shimmer-t1", -11); add("b11+0.0", "transitions/soft-push-swell", -11);
export default E;
