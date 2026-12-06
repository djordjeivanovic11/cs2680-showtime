// Beat sheet: the single source of timing. Scenes refer to beats by name only.
// Each beat: one new idea, the words on screen (max 6 incl. counter label), what the picture does.
export const BEATS = [
  { name: 'hook', dur: 4.5, words: ["why don't spiders stick", 'to their own webs?'],
    picture: 'golden silk spider walks a radius of its glinting orb at dawn; camera drifts in' },
  { name: 'trap', dur: 5.0, words: ['this web is a trap'],
    picture: 'a fly blunders into the spiral, sticks, struggles; the spider turns and lifts its front legs' },
  { name: 'beads', dur: 4.5, words: ['beads of glue'],
    picture: 'macro: camera slides along a sticky spiral thread strung with glistening glue beads' },
  { name: 'spokes', dur: 4.5, words: ['the spokes stay dry'],
    picture: 'pan to a smooth dry radial; the hairy clawed foot hooks onto it, not the glue' },
  { name: 'build', dur: 5.0, words: ['but building means', 'touching glue'],
    picture: 'spider lays the sticky spiral; hind leg thrusts against the glue line; counter starts ticking' },
  { name: 'count', dur: 4.5, words: ['again and again'],
    picture: 'pull back, time-lapse: the spiral fills in, counter races' },
  { name: 'hairs', dur: 5.5, words: ['1. a forest of hairs'],
    picture: 'macro of the foot: angled branched hairs; the glue line lands on hair tips, not skin' },
  { name: 'driptip', dur: 5.5, words: ['glue slides off the tips'],
    picture: 'the foot withdraws; droplets slide to the hair tips and pop free one by one' },
  { name: 'pullback', dur: 5.0, words: ['2. pull straight back'],
    picture: 'medium shot of the hind leg: thrust, then a quick withdrawal along its own axis; line barely moves' },
  { name: 'coat', dur: 5.0, words: ['3. a non-stick coat'],
    picture: 'macro: an oily sheen sweeps along the foot; droplets bead up and roll off' },
  { name: 'washed', dur: 5.0, words: ['wash it off:', 'it sticks'],
    picture: 'a washed, dull foot pulls away; glue clings to hair bases and the thread stretches into a V' },
  { name: 'answer', dur: 6.0, words: ['pushes per hind leg, one web', 'never once stuck'],
    picture: 'pull back to the finished orb, spider at the hub; counter lands on 1,500 and moves to centre' },
];

let acc = 0;
export const B = {};
for (const b of BEATS) { b.t0 = acc; acc += b.dur; b.t1 = acc; B[b.name] = b; }
export const TOTAL = acc; // seconds

export function beatAt(t) {
  for (const b of BEATS) if (t < b.t1) return b;
  return BEATS[BEATS.length - 1];
}
// progress 0..1 inside beat (unclamped outside)
export function prog(t, name) { const b = B[name]; return (t - b.t0) / b.dur; }
export function local(t, name) { return t - B[name].t0; }
