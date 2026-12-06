'use strict';
// The beat sheet. This is the ONLY place that knows about seconds.
// Scenes refer to beats by name.
const BEATS = [
  { name: 'hook',     dur: 4.5, words: 'why does a boomerang come back?',
    picture: 'Frame one: a spinning boomerang flies away from a low camera into a sunset desert sky, curves left, and swoops back past the lens.' },
  { name: 'throw',    dur: 6.0, words: 'it flies out, then home',
    picture: 'Small robot winds up, throws overhand. Boomerang flies out, curves left in a big loop, lies flat and floats back onto its hand. Robot eyes go happy.' },
  { name: 'wing',     dur: 4.0, words: 'each arm is a wing',
    picture: 'Hovering boomerang turns slowly, camera pushes in; one arm tip slides off along a cut to reveal the cross-section.' },
  { name: 'lift',     dur: 5.0, words: 'faster air, more lift',
    picture: 'Face-on aerofoil slice. Glowing air streaks flow over the curved top; when the flow doubles, the lift arrow grows four times.' },
  { name: 'spin',     dur: 4.0, words: 'it spins as it flies',
    picture: 'Side view tracking the whole boomerang: spinning in a vertical plane while it races forward over the desert.' },
  { name: 'topfast',  dur: 5.5, words: 'the top arm moves faster',
    picture: 'Slow motion. Speed arrows: long at the top, short (backwards) at the bottom; glowing tip trails stretch out on top.' },
  { name: 'lopsided', dur: 5.0, words: 'so more lift up top',
    picture: 'Camera orbits to look head-on: boomerang edge-on, big lift arrow at the top, small one at the bottom.' },
  { name: 'tip',      dur: 3.5, words: 'that should tip it over',
    picture: 'A curved roll arrow appears: the lopsided push tries to roll it over sideways.' },
  { name: 'gyro',     dur: 5.5, words: 'spin turns tipping into turning',
    picture: 'Camera rises above. A glowing spin axis appears; instead of tipping, the axis swings round and the flight path bends left.' },
  { name: 'circle',   dur: 5.0, words: 'steady turning draws a circle',
    picture: 'High aerial shot: robot throws, the boomerang traces a glowing circle on the sand and comes home; an inward lift arrow rides along.' },
  { name: 'record',   dur: 7.0, words: 'farthest return throw, 1999',
    picture: 'Chase camera rides the boomerang out over distance stakes; the corner counter runs to 238 m at the turn; camera rises to show the long loop home.' },
  { name: 'catch',    dur: 5.0, words: 'spin + lopsided lift = home',
    picture: 'Boomerang floats in flat and slowing, lands on the robot hand; robot hops with happy eyes.' },
];

let acc = 0;
const BY = {};
for (const b of BEATS) { b.t0 = acc; acc += b.dur; b.t1 = acc; BY[b.name] = b; }
const TOTAL = acc;

function beatAt(t) {
  for (const b of BEATS) if (t < b.t1) return b;
  return BEATS[BEATS.length - 1];
}
function B(name) { const b = BY[name]; if (!b) throw new Error('no beat ' + name); return b; }

module.exports = { BEATS, B, beatAt, TOTAL, FPS: 60 };
