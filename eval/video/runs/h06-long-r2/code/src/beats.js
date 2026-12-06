// Beat sheet: the single source of timing. Scenes refer to beats by name.
// Each beat: one new idea, at most six words on screen, one thing the picture does.
const BEATS = [
  { name: 'hook',   dur: 3.5, text: 'why do jams appear from nowhere?', pic: 'chase cam beside the teal hero car in flowing traffic' },
  { name: 'ring',   dur: 3.5, text: 'a ring road. no exits.',           pic: 'crane up: reveal the whole circular track' },
  { name: 'count',  dur: 4.5, text: '22 cars on a 230\u00a0m ring',          pic: 'slow orbit over the ring; each car pulses as it is counted', number: true },
  { name: 'steady', dur: 3.5, text: 'everyone drives steady.',          pic: 'low side tracking shot, even gaps' },
  { name: 'tap',    dur: 3.5, text: 'one driver taps the brake.',       pic: 'push in on the hero; brake lights flare, nose dips' },
  { name: 'chain',  dur: 4.0, text: 'the next one brakes harder.',      pic: 'behind the platoon: brake lights cascade toward camera' },
  { name: 'grow',   dur: 4.0, text: 'every reaction grows a little.',   pic: 'gaps bunch; red light spreads down the line' },
  { name: 'stop',   dur: 4.0, text: 'until someone has to stop.',       pic: 'cars at a standstill, counter climbing' },
  { name: 'wave',   dur: 6.0, text: 'the jam drives backward.',         pic: 'high view: red cluster slides against the flow' },
  { name: 'caught', dur: 4.0, text: 'it comes back around.',            pic: 'the jam reaches the hero from behind; hero stops hard' },
  { name: 'cause',  dur: 4.0, text: 'no crash. no bottleneck. just us.', pic: 'pull back: every car has been stuck once' },
  { name: 'fix',    dur: 6.5, text: "leave a gap. don't stomp.",        pic: 'hero coasts with a wide gap; the wave fades' },
  { name: 'end',    dur: 5.0, text: 'jams are waves, not places.',      pic: 'crane up over smooth traffic at dusk' },
  { name: 'credit', dur: 3.5, text: 'sugiyama et al., new j. phys., 2008', pic: 'hold on the ring', small: true },
];

let acc = 0;
for (const b of BEATS) { b.start = acc; acc += b.dur; b.end = acc; }
const DURATION = acc;
const FPS = 60;
const FRAMES = Math.round(DURATION * FPS);
const byName = Object.fromEntries(BEATS.map(b => [b.name, b]));

function beat(name) { const b = byName[name]; if (!b) throw new Error('no beat ' + name); return b; }
function beatAt(t) {
  for (const b of BEATS) if (t < b.end) return b;
  return BEATS[BEATS.length - 1];
}
function beatIndex(name) { return BEATS.indexOf(beat(name)); }

module.exports = { BEATS, DURATION, FPS, FRAMES, beat, beatAt, beatIndex };
