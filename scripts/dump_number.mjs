// needs the author's machine; outputs are committed in data/
// Print the plate and meter facts a film shows when its number lands, as JSON, without rendering anything.
//   node scripts/dump_number.mjs films/why-arcade/<slug>
// Imports <film>/short.js (pure data plus a planner call). Used by number_ledger.py.
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = path.resolve(process.argv[2]);
try {
  const m = await import(pathToFileURL(path.join(dir, "short.js")).href);
  const d = m.default || {};
  const beats = d.beats || m.BEATS || [];
  const meter = d.meter || null;
  const payoffAt = meter && typeof meter.payoffAt === "string" ? meter.payoffAt : null;
  const payoffBeat = payoffAt ? payoffAt.split(/[+-]/)[0] : null;
  const b = beats.find((x) => x.id === payoffBeat) || null;
  const plates = b ? (Array.isArray(b.plate) ? b.plate : b.plate ? [b.plate] : []) : [];
  const segs = meter && Array.isArray(meter.segments) ? meter.segments : [];
  console.log(JSON.stringify({
    ok: true,
    payoff_at: payoffAt,
    payoff_plates: plates.map(String),
    payoff_src: b && b.src ? String(b.src) : null,
    meter_label: meter ? meter.label || null : null,
    meter_decimals: meter ? meter.decimals ?? null : null,
    meter_tos: segs.map((s) => s.to).filter((x) => typeof x === "number"),
    all_plates: beats.flatMap((x) => (Array.isArray(x.plate) ? x.plate : x.plate ? [x.plate] : [])).map(String),
  }));
} catch (e) {
  console.log(JSON.stringify({ ok: false, error: String((e && e.message) || e).slice(0, 200) }));
}
