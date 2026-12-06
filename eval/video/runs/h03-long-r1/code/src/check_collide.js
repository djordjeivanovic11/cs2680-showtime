'use strict';
// For every frame, sample points inside the boomerang and test them against the robot SDF.
const S = require('./scenes'); const C = require('./core'); const { BEATS } = require('./beats');
const pts = [];
for (let x = -0.26; x <= 0.26; x += 0.012) for (let z = -0.14; z <= 0.12; z += 0.012) for (const y of [-0.004, 0.004])
  if (C.boomSd(x, y, z) < 0) pts.push([x, y, z]);
let worst = 1e9, worstT = 0;
for (let f = 0; f < 3600; f += 2) {
  const t = f / 60; const sc = S.buildFrame(t);
  const rb = sc.objects.find(o => o.kind === C.K_ROBOT), bm = sc.objects.find(o => o.kind === C.K_BOOM);
  if (!rb || !bm) continue;
  let mn = 1e9;
  for (const p of pts) {
    const m = bm.m; const w = [bm.px + m[0] * p[0] + m[3] * p[1] + m[6] * p[2], bm.py + m[1] * p[0] + m[4] * p[1] + m[7] * p[2], bm.pz + m[2] * p[0] + m[5] * p[1] + m[8] * p[2]];
    mn = Math.min(mn, C.objSdPublic(rb, w[0], w[1], w[2]));
  }
  if (mn < 0.004) console.log('t', t.toFixed(2), sc.overlay.beat, 'min dist', mn.toFixed(3));
  if (mn < worst) { worst = mn; worstT = t; }
}
console.log('worst', worst.toFixed(4), 'at', worstT.toFixed(2));
