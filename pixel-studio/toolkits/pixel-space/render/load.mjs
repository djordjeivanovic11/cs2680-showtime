// Node loader: import a film directory's film.js, read its timing, compile.

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { compileFilm } from "../runtime/film.js";
import { selectTiming } from "./draft-timing.mjs";

/**
 * opts.timing: undefined (audio/timing.json, the production default), "draft"
 * (estimated from script.md) or a timing JSON path; see draft-timing.mjs.
 * opts.timingSel: an already selected timing (workers get the parent's, so
 * every worker renders against the very same JSON).
 */
export async function loadFilm(dir, opts = {}) {
  const abs = path.resolve(dir);
  const filmFile = path.join(abs, "film.js");
  if (!fs.existsSync(filmFile)) throw new Error(`no film.js in ${abs}`);
  const def = (await import(pathToFileURL(filmFile).href)).default;
  const timingSel = opts.timingSel || selectTiming(abs, opts.timing ?? null);
  return { dir: abs, slug: path.basename(abs), def, timingSel, film: compileFilm(def, timingSel.json) };
}

/** Parse "--key value" and "--flag" arguments after positional ones. */
export function args(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const v = argv[i + 1];
      if (v != null && !v.startsWith("--")) {
        out[k] = v;
        i++;
      } else out[k] = true;
    } else out._.push(a);
  }
  return out;
}
