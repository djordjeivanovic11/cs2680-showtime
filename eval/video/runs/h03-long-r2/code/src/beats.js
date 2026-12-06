'use strict';
// The one place where timing lives. Scenes refer to beats by name.
const BEATS = [
  { name: 'hook', dur: 4.0, captions: [[0, 'why does a boomerang', 'come back?']] },
  { name: 'throw', dur: 5.5, captions: [[0.06, 'it flies a circle']] },
  { name: 'ball', dur: 4.0, captions: [[0.08, 'a ball just leaves']] },
  { name: 'wing', dur: 5.0, captions: [[0.06, 'each arm is a wing']] },
  { name: 'spin', dur: 4.0, captions: [[0.06, 'thrown upright,', 'spinning fast']] },
  { name: 'speed', dur: 5.5, captions: [[0.04, 'top arm: faster air'], [0.52, 'bottom arm: slower air']] },
  { name: 'lift', dur: 4.5, captions: [[0.06, 'faster air,', 'more lift']] },
  { name: 'twist', dur: 3.5, captions: [[0.06, 'uneven lift twists it']] },
  { name: 'gyro', dur: 5.5, captions: [[0.05, 'spin turns the twist'], [0.5, 'sideways']] },
  { name: 'steer', dur: 4.5, captions: [[0.06, 'so it keeps turning']] },
  { name: 'home', dur: 4.0, captions: [[0.06, 'all the way back']] },
  { name: 'record', dur: 6.0, captions: [[0.12, 'record returning throw, 1999']] },
  { name: 'catch', dur: 4.0, captions: [[0.1, 'spin + lift = return']] },
];
let acc = 0;
for (const b of BEATS) { b.start = acc; acc += b.dur; b.end = acc; }
const TOTAL = acc;
const byName = Object.fromEntries(BEATS.map((b) => [b.name, b]));

function beatAt(t) {
  for (const b of BEATS) if (t < b.end) return b;
  return BEATS[BEATS.length - 1];
}
// local progress 0..1 of a named beat at time t (may be <0 or >1)
const prog = (name, t) => (t - byName[name].start) / byName[name].dur;

module.exports = { BEATS, TOTAL, byName, beatAt, prog };
