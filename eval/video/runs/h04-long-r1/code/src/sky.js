// Backlit golden forest background: function of ray direction only (+ time for drift).
'use strict';
const E = require('./engine');
const { clamp, mix, hash2, vnoise1, vnoise2, bayer, hex, norm, cross, dot } = E;

const C = {
  sun: hex('#fff2c8'), glow: hex('#ffcf7a'), mid: hex('#e39a44'), far: hex('#9c5420'), low: hex('#5a3014'),
  leaf0: hex('#2c180c'), leaf1: hex('#4a2c14'), leaf2: hex('#6e4420'), bokeh: hex('#ffd890'), bokeh2: hex('#ffeab8'),
};

function makeSky(sunDir, t) {
  const s = norm(sunDir);
  const a1 = norm(cross(s, [0, 1, 0])), a2 = cross(a1, s);
  const out = [0, 0, 0];
  return function bg(dx, dy, dz, px, py) {
    const cs = dx * s[0] + dy * s[1] + dz * s[2];
    const ang = Math.acos(clamp(cs, -1, 1));
    const yaw = Math.atan2(dx, -dz), pitch = Math.asin(clamp(dy, -1, 1));
    // base gradient by angle from sun and pitch
    let g = Math.exp(-ang * 1.6);
    let r = mix(C.far[0], C.mid[0], g), gg = mix(C.far[1], C.mid[1], g), b = mix(C.far[2], C.mid[2], g);
    const lowT = clamp(-pitch * 1.4 + 0.2, 0, 1);
    r = mix(r, C.low[0], lowT); gg = mix(gg, C.low[1], lowT); b = mix(b, C.low[2], lowT);
    // glow + sun disc
    const glow = Math.exp(-ang * 7);
    r += glow * 0.6; gg += glow * 0.45; b += glow * 0.2;
    if (ang < 0.045) { r = C.sun[0] * 1.3; gg = C.sun[1] * 1.3; b = C.sun[2] * 1.2; }
    // foliage silhouettes (soft, out of focus), quantized + dithered
    const n = vnoise2(yaw * 2.2 + 3, pitch * 2.6 + 1) * 0.65 + vnoise2(yaw * 5.1, pitch * 5.3 + 7) * 0.35;
    const fol = n + lowT * 0.35 - glow * 0.6 + (bayer(px, py) - 0.5) * 0.08;
    if (fol > 0.72) { r = mix(r, C.leaf0[0], 0.85); gg = mix(gg, C.leaf0[1], 0.85); b = mix(b, C.leaf0[2], 0.85); }
    else if (fol > 0.62) { r = mix(r, C.leaf1[0], 0.7); gg = mix(gg, C.leaf1[1], 0.7); b = mix(b, C.leaf1[2], 0.7); }
    else if (fol > 0.55) { r = mix(r, C.leaf2[0], 0.45); gg = mix(gg, C.leaf2[1], 0.45); b = mix(b, C.leaf2[2], 0.45); }
    // bokeh discs
    const cellS = 0.16;
    const cx = Math.floor(yaw / cellS), cy = Math.floor(pitch / cellS);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const ix = cx + ox, iy = cy + oy;
      const h = hash2(ix * 1.7, iy * 2.3);
      if (h > 0.42) continue;
      const bx = (ix + 0.2 + 0.6 * hash2(ix, iy + 5)) * cellS, by = (iy + 0.2 + 0.6 * hash2(ix + 9, iy)) * cellS;
      const br = cellS * (0.14 + 0.26 * hash2(ix + 3, iy + 3));
      const d = Math.sqrt((yaw - bx) * (yaw - bx) + (pitch - by) * (pitch - by)) / br;
      if (d < 1) {
        const bright = 0.35 + 0.65 * hash2(ix + 1, iy + 2);
        const edge = d > 0.82 ? 1.25 : 1;
        const k = 0.28 * bright * edge * (1 - lowT * 0.6);
        const tw = (bayer(px + ix, py + iy) < 0.85) ? 1 : 0;
        r += C.bokeh[0] * k * tw; gg += C.bokeh[1] * k * tw; b += C.bokeh[2] * k * tw;
      }
    }
    // light shafts from sun
    const sa = Math.atan2(dx * a1[0] + dy * a1[1] + dz * a1[2], dx * a2[0] + dy * a2[1] + dz * a2[2]);
    const sh = Math.pow(vnoise1(sa * 9 + t * 0.15), 3) * Math.exp(-ang * 1.2) * 0.35;
    if (sh > 0.04 + (bayer(px, py) - 0.5) * 0.05) { r += sh * 1.0; gg += sh * 0.8; b += sh * 0.45; }
    out[0] = r; out[1] = gg; out[2] = b;
    return out;
  };
}

// shafts overlay on the whole frame (screen space, from sun's projected position)
function shaftsOverlay(sunDir, t, amt = 0.12) {
  const s = norm(sunDir);
  const far = [E.cam.pos[0] + s[0] * 1000, E.cam.pos[1] + s[1] * 1000, E.cam.pos[2] + s[2] * 1000];
  const vis = E.project(far);
  const sx = E.PX, sy = E.PY;
  if (!vis) return;
  for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) {
    const a = Math.atan2(y - sy, x - sx);
    const d = Math.sqrt((x - sx) * (x - sx) + (y - sy) * (y - sy));
    const v = Math.pow(vnoise1(a * 14 + t * 0.2), 4) * Math.exp(-d / 500) * amt;
    if (v > 0.012 + bayer(x, y) * 0.03) {
      const i = (y * E.W + x) * 3;
      E.COL[i] += v * 1.0; E.COL[i + 1] += v * 0.78; E.COL[i + 2] += v * 0.42;
    }
  }
}

module.exports = { makeSky, shaftsOverlay };
