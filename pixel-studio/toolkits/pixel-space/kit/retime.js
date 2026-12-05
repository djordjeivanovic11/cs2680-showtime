// Retime a choreography made on one beat sheet onto another (pure). A short's scenes, effects and meter cues are often
// built on a first beat sheet; when the narration later lengthens or shortens beats, nothing needs re-animating: each beat
// of the new sheet maps onto the same beat of the old one. Within a beat the first `hold` seconds keep their speed (an
// action that must land on its frame: a catch, a number), the rest is stretched or squeezed to fill the new length.
//
//   const R = retimer(oldBeats, newPlan.beats, { hold: { b2: 1.3, b13: 2.1 } });
//   R.toOld(t)  new film time -> old film time (scenes:  τ = R.toOld(t) - R.oldStart("b6"))
//   R.toNew(t)  old film time -> new film time (effects and meter cues written on the old clock)
// oldBeats: [{ id, start, dur }] or { id: seconds } of lengths (in order); newBeats: [{ id, start, dur }] (planShort's beats).

export function retimer(oldBeats, newBeats, { hold = {} } = {}) {
  let old = oldBeats;
  if (!Array.isArray(old)) { let t = 0; old = Object.entries(old).map(([id, dur]) => { const b = { id, start: t, dur }; t += dur; return b; }); }
  const byId = new Map(old.map((b) => [b.id, b]));
  const pairs = newBeats.map((n) => {
    const o = byId.get(n.id);
    if (!o) throw new Error(`retimer: beat ${n.id} is not in the old sheet`);
    const k = Math.max(0, Math.min(hold[n.id] ?? 0, o.dur, n.dur));
    return { id: n.id, o0: o.start, od: o.dur, n0: n.start, nd: n.dur, k };
  });
  const lastN = pairs[pairs.length - 1], lastO = pairs[pairs.length - 1];
  const toOld = (t) => {
    let p = pairs[0];
    for (const q of pairs) { if (t >= q.n0) p = q; else break; }
    const u = t - p.n0;
    if (t >= lastN.n0 + lastN.nd) return lastO.o0 + lastO.od + (t - lastN.n0 - lastN.nd);
    if (u <= p.k) return p.o0 + u;
    return p.o0 + p.k + ((u - p.k) * (p.od - p.k)) / Math.max(1e-9, p.nd - p.k);
  };
  const toNew = (t) => {
    let p = pairs[0];
    for (const q of pairs) { if (t >= q.o0) p = q; else break; }
    const u = t - p.o0;
    if (t >= lastO.o0 + lastO.od) return lastN.n0 + lastN.nd + (t - lastO.o0 - lastO.od);
    if (u <= p.k) return p.n0 + u;
    return p.n0 + p.k + ((u - p.k) * (p.nd - p.k)) / Math.max(1e-9, p.od - p.k);
  };
  const oldStart = (id) => byId.get(id).start;
  return { toOld, toNew, oldStart, pairs };
}

export const meta = [{ id: "retime", note: "map a choreography made on one beat sheet onto another (per beat, with a held start for actions that must land on their frame)" }];
