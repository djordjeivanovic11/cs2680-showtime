#!/usr/bin/env node
// Set up a project (any repository) to make Why Arcade films with this plugin.
//
//   node <plugin>/scripts/init.mjs [--project <dir>] [--channel <id>] [--examples] [--force]
//
// In the project it creates:
//   toolkits/pixel-space  -> symlink to the plugin's toolkit (runtime, kit, render, tools)
//   skills                -> symlink to the plugin's skills (skipped, with a warning, if the project has its own skills/)
//   assets/sfx            -> symlink to the studio's effect library
//   channels/<id>/        -> a copy of channels/why-arcade (identity, format, pillars, brand, fonts, sound logo); yours to edit
//   channels/_persona/    -> a copy of the narrator settings (voices.json)
//   films/<id>/           -> empty, where films go (films/<id>/<slug>/short.js ...)
//   CLAUDE.md             -> the house rules and the skill-by-stage table (templates/CLAUDE.md), if the project has none
// and runs `npm install` in the plugin folder if node_modules is missing.
// --examples copies the five example films into films/why-arcade/ (they import channels/why-arcade) and decodes each audio/mix.flac to audio/mix.wav
// (the render reads mix.wav; FLAC is the lossless shipped copy).
//
// Node resolves symlinks to real paths, so a film's `../../../toolkits/pixel-space/...` imports and the tools'
// own imports are one module set (checked in the README's clean-install run).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const PLUGIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const project = path.resolve(opt("project", process.cwd()));
const channel = opt("channel", "why-arcade");
if (!/^[a-z0-9][a-z0-9-]*$/.test(channel)) { console.error(`bad channel id "${channel}" (lowercase letters, digits, dashes)`); process.exit(2); }
if (project === PLUGIN) { console.error("run init from the project that should get the studio, not from the plugin folder (or pass --project <dir>)"); process.exit(2); }
fs.mkdirSync(project, { recursive: true });
const rel = (p) => path.relative(project, p) || ".";
const log = (m) => console.log(m);

function link(name, target) {
  const dest = path.join(project, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  let st = null; try { st = fs.lstatSync(dest); } catch {}
  if (st) {
    if (st.isSymbolicLink() && path.resolve(path.dirname(dest), fs.readlinkSync(dest)) === target) return log(`ok      ${name} (already linked)`);
    if (st.isSymbolicLink() && flag("force")) fs.unlinkSync(dest);
    else return log(`WARN    ${name} exists and is not this plugin's link; left alone${st.isSymbolicLink() ? " (use --force to relink)" : ""}`);
  }
  fs.symlinkSync(path.relative(path.dirname(dest), target), dest, "dir");
  log(`link    ${name} -> ${path.relative(path.dirname(dest), target)}`);
}
function copyDir(src, dest, { skipExisting = true } = {}) {
  if (fs.existsSync(dest) && skipExisting) return log(`ok      ${rel(dest)} (exists, not overwritten)`);
  fs.cpSync(src, dest, { recursive: true, filter: (s) => !s.endsWith(".DS_Store") });
  log(`copy    ${rel(dest)}`);
}

link("toolkits/pixel-space", path.join(PLUGIN, "toolkits/pixel-space"));
if (fs.existsSync(path.join(project, "skills")) && !fs.lstatSync(path.join(project, "skills")).isSymbolicLink()) {
  log("WARN    skills/ already exists in the project; not linked. The tools use the plugin's skills by real path anyway; the plugin also");
  log("        offers them to Claude Code. Skill docs that say `skills/<name>/...` mean the plugin's skills folder.");
} else link("skills", path.join(PLUGIN, "skills"));
link("assets/sfx", path.join(PLUGIN, "assets/sfx"));
copyDir(path.join(PLUGIN, "channels/why-arcade"), path.join(project, "channels", channel));
copyDir(path.join(PLUGIN, "channels/_persona"), path.join(project, "channels/_persona"));
if (channel !== "why-arcade") {
  // the copied identity files name Why Arcade; the film code and brand object keep working, the words are yours to rewrite
  const y = path.join(project, "channels", channel, "channel.yaml");
  if (fs.existsSync(y)) fs.writeFileSync(y, fs.readFileSync(y, "utf8").replace(/^id: why-arcade/m, `id: ${channel}`));
  log(`note    channels/${channel} starts as a copy of Why Arcade: rewrite identity.md, format.md, pillars.md and brand/ for your channel`);
}
fs.mkdirSync(path.join(project, "films", channel), { recursive: true });
log(`ok      films/${channel}/`);
const claudeMd = path.join(project, "CLAUDE.md");
if (fs.existsSync(claudeMd)) log("ok      CLAUDE.md (exists, not overwritten; the house rules are in the plugin's templates/CLAUDE.md)");
else { fs.copyFileSync(path.join(PLUGIN, "templates/CLAUDE.md"), claudeMd); log("copy    CLAUDE.md (the house rules and which skills to load at each stage; yours to edit)"); }

if (!fs.existsSync(path.join(PLUGIN, "node_modules/@napi-rs/canvas"))) {
  log("npm     installing the toolkit's dependencies in the plugin folder (@napi-rs/canvas, pptxgenjs) ...");
  const r = spawnSync("npm", ["install", "--no-audit", "--no-fund"], { cwd: PLUGIN, stdio: "inherit" });
  if (r.status !== 0) { console.error("npm install failed"); process.exit(1); }
} else log("ok      node_modules present");

for (const t of ["ffmpeg", "ffprobe"]) {
  if (spawnSync(t, ["-version"], { stdio: "ignore" }).status !== 0) log(`WARN    ${t} not found on PATH (needed to encode and verify MP4s; brew install ffmpeg)`);
}

if (flag("examples")) {
  // the example films import channels/why-arcade/short-brand.mjs, so they live under films/why-arcade/ whatever --channel is
  copyDir(path.join(PLUGIN, "channels/why-arcade"), path.join(project, "channels/why-arcade"));
  fs.mkdirSync(path.join(project, "films/why-arcade"), { recursive: true });
  const exRoot = path.join(PLUGIN, "films/why-arcade");
  for (const slug of fs.readdirSync(exRoot).filter((f) => fs.statSync(path.join(exRoot, f)).isDirectory())) {
    const dest = path.join(project, "films/why-arcade", slug);
    if (fs.existsSync(dest)) { log(`ok      films/why-arcade/${slug} (exists, not overwritten)`); continue; }
    copyDir(path.join(exRoot, slug), dest);
    const flac = path.join(dest, "audio/mix.flac"), wav = path.join(dest, "audio/mix.wav");
    if (fs.existsSync(flac) && !fs.existsSync(wav)) {
      const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", flac, "-c:a", "pcm_s24le", wav], { stdio: "inherit" });
      log(r.status === 0 ? `decode  films/why-arcade/${slug}/audio/mix.wav` : `FAIL    could not decode ${rel(flac)} (is ffmpeg installed?)`);
    }
  }
  log(`done    examples are in films/why-arcade/. Render one:  node toolkits/pixel-space/tools/short.mjs films/why-arcade/rubber-ducks --only render,verify`);
} else log("done    add --examples to copy the five example films");
