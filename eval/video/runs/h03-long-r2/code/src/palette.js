'use strict';
const { hex } = require('./sdf');

// Named roles. One dominant hue: golden-hour amber.
const pal = {
  skyStops: [
    [-0.02, hex('#f7d08a')], // horizon: pale gold
    [0.06, hex('#f2b66a')],
    [0.2, hex('#e99550')],
    [0.45, hex('#d2733c')],
    [0.9, hex('#a9532e')], // zenith: deep rust (never purple)
  ],
  sun: hex('#fff6dc'),
  sunHalo: hex('#ffe3a0'),
  cloudLit: hex('#ffd9a0'),
  cloudShade: hex('#d98a55'),
  hillFar: hex('#dc9a62'),
  hillNear: hex('#c27d4a'),
  fog: hex('#f3c588'),
  groundD: hex('#7a5226'),
  groundM: hex('#a8742f'),
  groundL: hex('#cf9b48'),
  groundT: hex('#e8bd6a'),
  paper: hex('#fff4e0'),
  ink: hex('#2e1a10'),
  shaft: hex('#ffd690'),
  grade: { tint: [1.12, 0.98, 0.8], amt: 0.12, lo: hex('#24150d'), hi: hex('#fff6e6') },
};

// Materials: three hand-picked shades each (dark, mid, light), hue-shifted warm.
const M = (d, m, l, extra = {}) => Object.assign({ d: hex(d), m: hex(m), l: hex(l), spec: 0 }, extra);
const mats = [
  /*0 wood (hero)*/ M('#5e2412', '#a8441f', '#e0743a', { spec: 0.6, specPow: 50, ink: hex('#2a120a') }),
  /*1 stripe*/ M('#8c6a46', '#e2c193', '#fff0d2', { spec: 0.6, ink: hex('#2a120a') }),
  /*2 cut wood*/ M('#9a6a3c', '#d9a66a', '#f3cf94', { ink: hex('#2a120a') }),
  /*3 pip fur*/ M('#a87a54', '#e3bf94', '#fff0d8', { ink: hex('#3a2216') }),
  /*4 pip belly*/ M('#bf946c', '#f4dcb8', '#fff8ea', { ink: hex('#3a2216') }),
  /*5 pip inner ear / cheek*/ M('#9c4a32', '#e68a62', '#ffb48a', { ink: hex('#3a2216') }),
  /*6 eye white*/ M('#b9a48c', '#f6ecdc', '#fffaf0', { ink: hex('#2a1810') }),
  /*7 pupil*/ M('#1c100a', '#2a1810', '#4a2e1e', { spec: 1, specPow: 30, ink: hex('#140a06') }),
  /*8 nose*/ M('#2a1810', '#4a2a1c', '#7a4a32', { spec: 1, specPow: 30, ink: hex('#140a06') }),
  /*9 bark*/ M('#3e2616', '#6a4528', '#94663c', { ink: hex('#24140c') }),
  /*10 leaves (dry eucalypt olive, warmed)*/ M('#4a4422', '#78703a', '#a89c54', { ink: hex('#2a2412') }),
  /*11 rock*/ M('#6a4430', '#a06c4a', '#cf9a6c', { ink: hex('#2e1a10') }),
  /*12 ball*/ M('#8e3a2a', '#d8624a', '#ff9a72', { spec: 0.8, specPow: 40 }),
  /*13 glow arrow (bright)*/ M('#d27a2a', '#ffc26a', '#fff4d0', { emit: hex('#fff2c4'), glow: 0.45, noInk: true }),
  /*14 glow arrow (dim / slow)*/ M('#a0461e', '#e07a36', '#ffb070', { emit: hex('#ff9c50'), glow: 0.3, noInk: true }),
  /*15 axis rod*/ M('#c0602a', '#ffb060', '#fff0c0', { emit: hex('#ffe6a8'), glow: 0.45, noInk: true }),
  /*16 post (distance marker)*/ M('#5a3a22', '#9c6a3e', '#d6a066', { ink: hex('#2a160c') }),
  /*17 pip foot pad*/ M('#7a5236', '#c79a72', '#ebc49a', { ink: hex('#3a2216') }),
  /*18 glow arrow, close-up (less bloom)*/ M('#d27a2a', '#ffc26a', '#fff4d0', { emit: hex('#ffe09a'), glow: 0.05, noInk: true }),
];
const MAT = { wood: 0, stripe: 1, cut: 2, fur: 3, belly: 4, pink: 5, eye: 6, pupil: 7, nose: 8, bark: 9, leaf: 10, rock: 11, ball: 12, glow: 13, glowDim: 14, rod: 15, post: 16, pad: 17, glowSoft: 18 };

module.exports = { pal, mats, MAT };
