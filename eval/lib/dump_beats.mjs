// Print a short.js beat list as JSON for blind transcripts and scoring. Imports the file (pure data plus a planner
// call in this repo's format); never touches audio, video or the network.
//   node eval/lib/dump_beats.mjs <film dir>
// On import failure prints {"ok": false, "error": ...}; transcript.py then falls back to a regex read.
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = path.resolve(process.argv[2]);
const asList = (p) => (Array.isArray(p) ? p : p ? [p] : []).map(String);
try {
  const m = await import(pathToFileURL(path.join(dir, "short.js")).href);
  const d = m.default || {};
  const beats = d.beats || m.BEATS || [];
  console.log(JSON.stringify({
    ok: true,
    title: d.title || null,
    beats: beats.map((b, i) => ({ id: b.id || `b${i + 1}`, plate: asList(b.plate), say: typeof b.say === "string" ? b.say : "",
      picture: typeof b.scene === "string" ? b.scene : "" })),
    exports: Object.keys(m).filter((k) => k !== "default"),
  }));
} catch (e) {
  console.log(JSON.stringify({ ok: false, error: String((e && e.message) || e).slice(0, 300) }));
}
