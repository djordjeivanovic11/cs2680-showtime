// Content hashes for the render cache. A segment's key covers everything
// that can change its pixels: engine + kit sources, the film's shared files,
// the scene modules that draw in it, the timing, and the frame range.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

export const sha = (...parts) => {
  const h = crypto.createHash("sha256");
  for (const p of parts) h.update(typeof p === "string" ? p : JSON.stringify(p));
  return h.digest("hex");
};

function walk(dir, filter) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, filter));
    else if (filter(p)) out.push(p);
  }
  return out;
}

export function hashFiles(files) {
  const h = crypto.createHash("sha256");
  for (const f of files) {
    h.update(path.relative(ROOT, f));
    h.update(fs.readFileSync(f));
  }
  return h.digest("hex");
}

/**
 * Engine hash. Without a film: everything under toolkits/pixel-space/runtime and kit (the old key).
 * With a film dir: all of runtime/, every kit .json, and only the kit modules the film can reach
 * (followed transitively from runtime/, film.js and every .js in the film folder), so a new or edited
 * kit asset that this film never imports no longer invalidates its cache. A film that imports
 * kit/index.js reaches every module it re-exports, as before. (2026-11-13: many parallel builders
 * adding kit files had made every render cold.)
 */
export function engineHash(filmDir) {
  const js = (p) => /\.(m?js|json)$/.test(p);
  const runtime = walk(path.join(ROOT, "toolkits/pixel-space/runtime"), js);
  const kitDir = path.join(ROOT, "toolkits/pixel-space/kit");
  if (!filmDir) return hashFiles([...runtime, ...walk(kitDir, js)]);
  const kitJson = walk(kitDir, (p) => /\.json$/.test(p));
  const roots = [...runtime, ...walk(path.resolve(filmDir), (p) => /\.m?js$/.test(p) && !p.includes(`${path.sep}out${path.sep}`))];
  const seen = new Set(roots);
  const queue = [...roots];
  const kitMods = new Set();
  while (queue.length) {
    const cur = queue.shift();
    for (const d of refsOf(cur)) {
      if (seen.has(d) || !fs.existsSync(d) || !fs.statSync(d).isFile()) continue;
      seen.add(d);
      if (d.startsWith(kitDir + path.sep)) kitMods.add(d);
      queue.push(d);
    }
  }
  const kit = [...new Set([...kitJson, ...kitMods])].sort();
  return sha("engine-v2", hashFiles(runtime), hashFiles(kit));
}

// Relative module references a source file makes: static imports and
// re-exports (`from "./x.js"`, `import "./x.js"`), dynamic `import("./x.js")`,
// JSON imports, and `new URL("./data.json", import.meta.url)` data files.
const REF_RES = [
  /(?:from|import)\s+["'](\.\.?\/[^"']+)["']/g,
  /import\s*\(\s*["'](\.\.?\/[^"']+)["']\s*\)/g,
  /new\s+URL\(\s*["'](\.\.?\/[^"']+)["']\s*,\s*import\.meta\.url/g,
];
// The engine hash already covers runtime/ and kit/.
const ENGINE_DIRS = ["toolkits/pixel-space/runtime", "toolkits/pixel-space/kit"].map((d) => path.join(ROOT, d) + path.sep);
const isEngine = (p) => ENGINE_DIRS.some((d) => p.startsWith(d));

function refsOf(file) {
  if (!/\.(m?js|cjs)$/.test(file)) return [];
  const src = fs.readFileSync(file, "utf8");
  const out = [];
  for (const re of REF_RES) for (const m of src.matchAll(re)) out.push(path.resolve(path.dirname(file), m[1].split(/[?#]/)[0]));
  return out;
}

/**
 * Files reachable from `roots` through relative references, transitively
 * (roots excluded). `keep(p)` decides which files count; `stop(p)` files are
 * not followed further. Engine files and missing paths are skipped.
 */
export function moduleClosure(roots, { keep = () => true, stop = () => false } = {}) {
  const seen = new Set(roots);
  const queue = [...roots];
  const out = new Set();
  while (queue.length) {
    const cur = queue.shift();
    for (const d of refsOf(cur)) {
      if (seen.has(d) || isEngine(d) || !keep(d) || !fs.existsSync(d) || !fs.statSync(d).isFile()) continue;
      seen.add(d);
      out.add(d);
      if (!stop(d)) queue.push(d);
    }
  }
  return [...out].sort();
}

/**
 * Map sequence ids to the hash of their scene module (plus every module and
 * data file it references, transitively, wherever it lives), and hash the
 * film's other sources (film.js and shared helpers outside scenes/).
 *
 * Scene modules are found in <film>/scenes/, and also among the modules
 * film.js imports from anywhere (a proof film at <film>/proofs/hook/film.js
 * importing ../../scenes/s01-hook.js). Files outside the film folder that
 * film.js reaches without going through a scene module (a palette, a shared
 * helper) feed the shared hash.
 */
export async function filmHashes(filmDir, def) {
  filmDir = path.resolve(filmDir);
  const scenesDir = path.join(filmDir, "scenes");
  const filmFile = path.join(filmDir, "film.js");
  const inFilm = (p) => p.startsWith(filmDir + path.sep);
  const bySeq = {};
  const seqFile = new Map();
  const filmRoots = fs.existsSync(filmFile) ? [filmFile] : [];
  const fromFilm = moduleClosure(filmRoots);
  const reachable = new Set(fromFilm);
  const matchSeqs = async (f) => {
    const mod = await import(pathToFileURL(f).href);
    // Groups export arrays; wrappers may copy sequences while preserving ids.
    const candidates = Object.values(mod).flatMap((value) => Array.isArray(value) ? value : [value]);
    return def.sequences.filter((s) => candidates.some((d) => d && (s === d || (d.id != null && s.id === d.id))));
  };
  for (const f of walk(scenesDir, (p) => /\.m?js$/.test(p))) {
    if (!reachable.has(f)) continue;
    const sequences = await matchSeqs(f);
    if (!sequences.length) continue;
    // Follow relative imports transitively, so an edit to a shared module
    // (scenes/_label.js imported by scenes/_map-table.js imported by a scene)
    // invalidates every sequence that draws with it. Files inside the film
    // are followed as before; files outside it (../../ helpers, JSON) too.
    const hash = hashFiles([f, ...moduleClosure([f]).filter((d) => d !== f)]);
    for (const seq of sequences) bySeq[seq.id] = hash;
    seqFile.set(f, sequences.map((seq) => seq.id));
  }
  // Sequences not found under scenes/: look through what film.js imports.
  for (const f of fromFilm) {
    if (!/\.m?js$/.test(f) || f.startsWith(scenesDir + path.sep) || seqFile.has(f)) continue;
    let sequences = [];
    try {
      sequences = await matchSeqs(f);
    } catch {
      sequences = [];
    }
    sequences = sequences.filter((seq) => !bySeq[seq.id]);
    if (!sequences.length) continue;
    const hash = hashFiles([f, ...moduleClosure([f]).filter((d) => d !== f)]);
    for (const seq of sequences) bySeq[seq.id] = hash;
    seqFile.set(f, sequences.map((seq) => seq.id));
  }
  const inlineHash = hashFiles([...filmRoots, ...fromFilm]);
  for (const s of def.sequences) if (!bySeq[s.id]) bySeq[s.id] = inlineHash;
  const shared = walk(filmDir, (p) => /\.m?js$/.test(p) && !p.startsWith(scenesDir) && !p.includes(`${path.sep}out${path.sep}`) && path.basename(p) !== "thumbnail.js");
  // Outside-the-film files film.js actually reaches (directly or through
  // in-film helpers) without passing through a scene module. Empty for a
  // self-contained film, so its key is unchanged. (In-film tool scripts that
  // film.js never imports are not followed.)
  const viaFilm = moduleClosure(filmRoots, { stop: (p) => seqFile.has(p) }).filter((p) => !seqFile.has(p));
  const extra = viaFilm.filter((p) => !inFilm(p));
  // Files under scenes/ that film.js reaches itself and that hold no sequence (scenes/art.js, the film's overlay):
  // `shared` above skips scenes/, and no sequence's own hash is sure to cover them, so an edit to a label there used to
  // leave every chunk cached and the master came back with the old words. A film without such a file keeps its key.
  const direct = viaFilm.filter((p) => p.startsWith(scenesDir + path.sep));
  let sharedHash = hashFiles(shared);
  if (extra.length) sharedHash = sha(sharedHash, hashFiles(extra));
  if (direct.length) sharedHash = sha(sharedHash, "scenes-direct", hashFiles(direct));
  return { bySeq, shared: sharedHash };
}
