#!/usr/bin/env node
// What git does not carry, kept beside the repo: each film's master and its generated sound (voice lines, music,
// the mix) are git-ignored, so a film made on another machine cannot be rebuilt or watched from a clone alone.
// This tool stores them as assets on one GitHub release of this (private) repo and puts them back in place.
//
//   node toolkits/pixel-space/tools/film-assets.mjs push <film-dir> [--no-master]   upload <slug>.mp4 and <slug>-assets.tar.gz
//   node toolkits/pixel-space/tools/film-assets.mjs pull <film-dir> [<film-dir> ...] download into out/film.mp4 and audio/
//   node toolkits/pixel-space/tools/film-assets.mjs pull --all                      every film the release holds
//   node toolkits/pixel-space/tools/film-assets.mjs list
// --tag <name> picks another release (default film-assets). Needs the GitHub CLI (`gh auth status`), git and tar.
// The archive holds the film's git-ignored files under audio/ and publish/; nothing else, and no secrets.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const argv = process.argv.slice(2);
const flag = (n) => { const i = argv.indexOf(`--${n}`); if (i < 0) return null; const v = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv.splice(i + 1, 1)[0] : true; argv.splice(i, 1); return v; };
const TAG = flag("tag") || "film-assets", ALL = flag("all"), NO_MASTER = flag("no-master");
const [cmd, ...dirs] = argv;

function run(bin, a, opts = {}) {
  const r = spawnSync(bin, a, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26, ...opts });
  if (r.status !== 0) throw new Error(`${bin} ${a.slice(0, 3).join(" ")} failed: ${(r.stderr || r.stdout || "").trim().split("\n").pop()}`);
  return r.stdout;
}
const mb = (f) => `${(fs.statSync(f).size / 1e6).toFixed(1)} MB`;
const film = (d) => {
  const dir = path.resolve(d), rel = path.relative(ROOT, dir);
  if (!fs.existsSync(path.join(dir, "short.js")) && !fs.existsSync(path.join(dir, "film.js"))) throw new Error(`${d} is not a film directory`);
  return { dir, rel, slug: path.basename(dir) };
};
const assets = () => JSON.parse(run("gh", ["release", "view", TAG, "--json", "assets"])).assets.map((a) => ({ name: a.name, size: a.size }));

function ensureRelease() {
  if (spawnSync("gh", ["release", "view", TAG], { cwd: ROOT }).status === 0) return;
  run("gh", ["release", "create", TAG, "--prerelease", "--latest=false", "--title", "Film assets (not in git)",
    "--notes", "Masters and generated sound for films, kept out of git. Fetch with `node toolkits/pixel-space/tools/film-assets.mjs pull --all`."]);
}

function push(d) {
  const f = film(d), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "film-assets-")), up = [];
  const ignored = run("git", ["ls-files", "-o", "-i", "--exclude-standard", "--", `${f.rel}/audio`, `${f.rel}/publish`]).split("\n").filter(Boolean)
    .filter((p) => !/\/audio\/scratch\//.test(p)).map((p) => path.relative(f.rel, p));
  if (ignored.length) {
    const list = path.join(tmp, "list.txt"), tar = path.join(tmp, `${f.slug}-assets.tar.gz`);
    fs.writeFileSync(list, ignored.join("\n") + "\n");
    run("tar", ["-czf", tar, "-C", f.dir, "-T", list]);
    up.push(tar);
  }
  const master = path.join(f.dir, "out", "film.mp4");
  if (!NO_MASTER && fs.existsSync(master)) { const m = path.join(tmp, `${f.slug}.mp4`); fs.copyFileSync(master, m); up.push(m); }
  if (!up.length) throw new Error(`${f.slug}: nothing to push (no git-ignored audio and no out/film.mp4)`);
  ensureRelease();
  run("gh", ["release", "upload", TAG, ...up, "--clobber"]);
  for (const u of up) console.log(`pushed ${path.basename(u)} (${mb(u)}${u.endsWith(".gz") ? `, ${ignored.length} files` : ""})`);
  fs.rmSync(tmp, { recursive: true, force: true });
}

function pull(f, have) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "film-assets-")), names = [`${f.slug}-assets.tar.gz`, `${f.slug}.mp4`].filter((n) => have.has(n));
  if (!names.length) { console.log(`${f.slug}: nothing on release ${TAG}`); return; }
  run("gh", ["release", "download", TAG, "--dir", tmp, "--clobber", ...names.flatMap((n) => ["--pattern", n])]);
  const tar = path.join(tmp, names[0]);
  if (names[0].endsWith(".gz")) { run("tar", ["-xzf", tar, "-C", f.dir]); console.log(`${f.slug}: sound and publish files in place`); }
  const m = path.join(tmp, `${f.slug}.mp4`);
  if (fs.existsSync(m)) { fs.mkdirSync(path.join(f.dir, "out"), { recursive: true }); fs.copyFileSync(m, path.join(f.dir, "out", "film.mp4")); console.log(`${f.slug}: ${f.rel}/out/film.mp4 (${mb(m)})`); }
  fs.rmSync(tmp, { recursive: true, force: true });
}

try {
  if (cmd === "list") for (const a of assets()) console.log(`${a.name.padEnd(44)} ${(a.size / 1e6).toFixed(1)} MB`);
  else if (cmd === "push") { if (!dirs.length) throw new Error("push needs a film directory"); dirs.forEach(push); }
  else if (cmd === "pull") {
    const have = new Set(assets().map((a) => a.name));
    const slugs = ALL ? [...new Set([...have].map((n) => n.replace(/(-assets\.tar\.gz|\.mp4)$/, "")))] : null;
    const films = ALL
      ? slugs.map((s) => fs.readdirSync(path.join(ROOT, "films")).map((ch) => path.join(ROOT, "films", ch, s)).find((p) => fs.existsSync(p)) || (console.log(`${s}: no film directory in this checkout (merge its branch first)`), null)).filter(Boolean).map(film)
      : dirs.map(film);
    if (!films.length) throw new Error("pull needs film directories or --all");
    for (const f of films) pull(f, have);
  } else { console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 11).map((l) => l.replace(/^\/\/ ?/, "")).join("\n")); process.exit(cmd ? 1 : 0); }
} catch (e) { console.error(`film-assets: ${e.message}`); process.exit(1); }
