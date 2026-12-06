// Single source of truth for timing. Scenes refer to beats by name only.
const BEATS = [
  { name: 'hook', dur: 4.0, text: "why don't spiders stick?" },
  { name: 'trap', dur: 4.5, text: 'a fly sticks fast' },
  { name: 'cross', dur: 4.5, text: 'she runs right across' },
  { name: 'spokes', dur: 5.5, text: 'trick one: dry spokes' },
  { name: 'kick', dur: 5.0, text: 'but she pushes the glue' },
  { name: 'again', dur: 4.0, text: 'before every single spoke' },
  { name: 'hairs', dur: 5.0, text: 'trick two: branched hairs' },
  { name: 'tips', dur: 5.5, text: 'glue slides to the tips' },
  { name: 'onebyone', dur: 4.5, text: 'one drop at a time' },
  { name: 'coat', dur: 5.0, text: 'trick three: a non-stick coat' },
  { name: 'shaved', dur: 5.5, text: 'shave the hairs: stuck' },
  { name: 'answer', dur: 7.0, text: 'pushes per leg, per web' },
];

let acc = 0;
for (const b of BEATS) { b.start = acc; acc += b.dur; b.end = acc; }
const TOTAL = acc;
const byName = Object.fromEntries(BEATS.map((b) => [b.name, b]));

function beatAt(t) {
  for (let i = 0; i < BEATS.length; i++) {
    const b = BEATS[i];
    if (t < b.end || i === BEATS.length - 1) {
      return { ...b, index: i, local: t - b.start, u: Math.min(1, Math.max(0, (t - b.start) / b.dur)) };
    }
  }
}
function B(name) { return byName[name]; }
// local time inside a named beat (can be negative / beyond dur)
function lt(t, name) { return t - byName[name].start; }

module.exports = { BEATS, TOTAL, beatAt, B, lt };
