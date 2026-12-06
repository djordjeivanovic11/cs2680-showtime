// Shared timing curves (scenes + overlay), all by beat name.
import { B, prog, local } from './beats.js';
import { sat, easeInOut, easeOut } from './core.js';

export const BUILD_N0 = 150;       // spiral attachments already laid when 'build' starts
export const PUSH_PERIOD = 0.72;   // seconds per attachment in 'build' (real time)
export const COUNT_N1 = 640;       // spiral index at the end of 'count' (time-lapse)
export const ANSWER = 1500;        // Briceño & Eberhard 2012: ~1,500 pushes per leg IV per N. clavipes orb

// fractional spiral index being laid at time t
export function spiralIndexAt(t) {
  if (t < B.build.t0) return BUILD_N0;
  if (t < B.count.t0) return BUILD_N0 + local(t, 'build') / PUSH_PERIOD;
  const nb = BUILD_N0 + B.build.dur / PUSH_PERIOD;
  if (t < B.count.t1) return nb + (COUNT_N1 - nb) * easeInOut(prog(t, 'count'));
  return COUNT_N1;
}

export function counterAt(t) {
  const r = { visible: 0, value: 0, move: 0, label: 1, credit: 0 };
  if (t < B.build.t0 + 0.2) return r;
  r.visible = sat((t - B.build.t0 - 0.2) / 0.3);
  const endCount = Math.floor(spiralIndexAt(B.count.t1 - 1e-6) - BUILD_N0);
  if (t < B.count.t1) { r.value = Math.floor(spiralIndexAt(t) - BUILD_N0); return r; }
  const preA = 1380;
  if (t < B.answer.t0) {
    const u = (t - B.count.t1) / (B.answer.t0 - B.count.t1);
    r.value = endCount + (preA - endCount) * u;
    return r;
  }
  const la = local(t, 'answer');
  r.value = preA + (ANSWER - preA) * easeOut(la / 2.2);
  if (la >= 2.2) r.value = ANSWER;
  r.move = easeInOut((la - 0.2) / 0.8);
  r.label = 1 - sat((la - 0.2) / 0.3);
  r.credit = sat((la - 3.5) / 0.3);
  return r;
}
