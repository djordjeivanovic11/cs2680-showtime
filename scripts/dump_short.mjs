// needs the author's machine; outputs are committed in data/
// Print one film's beat sheet facts as JSON, without rendering anything.
//   node scripts/dump_short.mjs films/why-arcade/<slug>
// Imports <film>/short.js (pure data plus a planner call); never touches audio, video or the network.
// On import failure prints {"ok": false, "error": ...} so harvest.py can fall back to a regex count.
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = path.resolve(process.argv[2]);
const words = (s) => (String(s || "").match(/[A-Za-z0-9][A-Za-z0-9'’.,%°$-]*/g) || []).length;
try {
  const m = await import(pathToFileURL(path.join(dir, "short.js")).href);
  const d = m.default || {};
  const beats = d.beats || m.BEATS || [];
  const says = beats.map((b) => b.say).filter((s) => typeof s === "string" && s.trim());
  const plates = beats.flatMap((b) => (Array.isArray(b.plate) ? b.plate : b.plate ? [b.plate] : []));
  const musicBeats = beats.reduce((a, b) => a + (Number(b.beats) || 0), 0);
  console.log(JSON.stringify({
    ok: true,
    title: d.title || null,
    bpm: d.bpm || null,
    beats: beats.length,
    music_beats: musicBeats,
    say_lines: says.length,
    says,
    say_words: says.reduce((a, s) => a + words(s), 0),
    plate_words: plates.reduce((a, s) => a + words(String(s).replace(/\*/g, "")), 0),
    has_choices: Boolean(m.CHOICES),
    has_character: Boolean(m.CHARACTER),
    has_openings: Array.isArray(m.OPENINGS) ? m.OPENINGS.length : 0,
    beats_exported: Array.isArray(m.BEATS),
  }));
} catch (e) {
  console.log(JSON.stringify({ ok: false, error: String(e && e.message || e).slice(0, 200) }));
}
