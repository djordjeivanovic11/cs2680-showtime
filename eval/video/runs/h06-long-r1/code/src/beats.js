// Beat sheet: the single source of timing. Scenes refer to beats by name.
// Each beat: one new idea, <= 6 words on screen, what the picture does.
const BEATS = [
  { name: 'hook',   dur: 3.6, text: 'why do jams appear from nowhere?',
    pic: 'low chase of the hero car cruising an empty ring road at golden hour' },
  { name: 'lineup', dur: 4.8, text: 'scientists built a circular track',
    pic: 'camera rises; cars drop onto the ring one by one, corner counter climbs' },
  { name: 'count',  dur: 3.6, text: '22 cars on the track', big: '22',
    pic: 'overview of the full ring, counter lands on 22' },
  { name: 'cruise', dur: 3.4, text: 'everyone drives at a steady speed',
    pic: 'slow orbit, perfectly even spacing, no brake lights' },
  { name: 'tap',    dur: 3.6, text: 'one driver brakes, just slightly',
    pic: 'push in on one car ahead of the hero; its brake lights blink once' },
  { name: 'chain',  dur: 4.6, text: 'each one behind brakes harder',
    pic: 'camera slides backward along the line; red lights grow brighter car by car' },
  { name: 'stop',   dur: 4.6, text: 'until someone has to stop',
    pic: 'front three-quarter on the hero: it dips, stops dead, eyes go wide' },
  { name: 'wave',   dur: 5.6, text: 'the jam rolls backward',
    pic: 'rise to top view: the red cluster drifts backward while cars move forward' },
  { name: 'name',   dur: 4.6, text: 'no crash. no exit. a phantom jam.',
    pic: 'top view keeps turning; the cluster keeps travelling around' },
  { name: 'why',    dur: 4.8, text: 'we react late, then overreact',
    pic: 'low shot at the back edge of the jam: cars arrive and brake hard' },
  { name: 'fix',    dur: 6.8, text: 'leave a gap. coast, don\'t brake.',
    pic: 'chase the hero; it hangs back with a big gap, no brake lights, the jam ahead melts' },
  { name: 'flow',   dur: 4.6, text: 'the jam came from us',
    pic: 'rise to overview: evenly spaced cars flowing again' },
  { name: 'end',    dur: 5.0, text: 'sugiyama et al., 2008', small: true,
    pic: 'hero cruising, happy squint, camera drifts back' },
];

let acc = 0;
for (const b of BEATS) { b.start = acc; acc += b.dur; b.end = acc; }
const TOTAL = acc;
const byName = Object.fromEntries(BEATS.map((b) => [b.name, b]));

function beat(name) { const b = byName[name]; if (!b) throw new Error('no beat ' + name); return b; }
function beatAt(t) {
  for (const b of BEATS) if (t < b.end) return b;
  return BEATS[BEATS.length - 1];
}
// progress 0..1 within beat
function prog(name, t) { const b = beat(name); return Math.min(1, Math.max(0, (t - b.start) / b.dur)); }

module.exports = { BEATS, TOTAL, beat, beatAt, prog };
