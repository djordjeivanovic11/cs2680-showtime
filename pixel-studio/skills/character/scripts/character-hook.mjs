#!/usr/bin/env node
// Character hooks for every Claude agent in this repo (wired in .claude/settings.json,
// next to the attention, human-voice and creativity hooks).
//
//   node skills/character/scripts/character-hook.mjs session    # SessionStart: the character compass
//   node skills/character/scripts/character-hook.mjs subagent   # SubagentStart: the same compass
//   node skills/character/scripts/character-hook.mjs edit       # PostToolUse Write|Edit
//
// Edit mode does two things:
//   1. The first time an agent writes a stage's file in a session, it injects that stage's
//      checklist from skills/character/checklists.md ("## stage: <key>").
//   2. Every time a beat sheet (short.js) is written, it runs scripts/character_check.py on it and,
//      when the report differs from the last one for that file, injects it: the tells of
//      an empty narrator (no take, no first person, no stance, no reaction, a line another film
//      also speaks), while the writer can still change them.
//
// It never blocks and never fails the tool call: any error prints nothing.
// (Tooling, not film code, so the determinism rule doesn't apply.)

import { readFileSync, mkdirSync, existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const CHECKLISTS = join(here, "..", "checklists.md");
const CHECK = join(here, "character_check.py");
const STATE = join(tmpdir(), "showtime-character-hook");

// path pattern (relative to the repo, forward slashes) -> checklist section
export const STAGES = [
  [/^films\/[^/]+\/[^/]+\/(brief\.md|idea\.md|research\/angles\.md)$/, "stage: idea"],
  [/^films\/[^/]+\/[^/]+\/short\.js$/, "stage: script"],
  [/^films\/[^/]+\/[^/]+\/audio\/(voice-plan\.md|voice-lines\.(txt|json))$/, "stage: voice"],
  [/^films\/[^/]+\/[^/]+\/(film\.js|scenes\/[^/]+\.js)$/, "stage: world"],
  [/^films\/[^/]+\/[^/]+\/audio\/sound\.json$/, "stage: world"],
  [/^films\/[^/]+\/[^/]+\/review\/.+\.md$/, "stage: review"],
];

export const SCANNED = [/^films\/[^/]+\/[^/]+\/short\.js$/];

const norm = (p) => p.split(sep).join("/");

export function stageFor(repoRelPath) {
  const p = norm(repoRelPath);
  if (p.startsWith("films/tests/")) return null; // engine fixtures and pipeline tests: no nagging
  for (const [re, key] of STAGES) if (re.test(p)) return key;
  return null;
}

export function scanned(repoRelPath) {
  const p = norm(repoRelPath);
  if (p.startsWith("films/tests/")) return false;
  return SCANNED.some((re) => re.test(p));
}

function emit(event, text) {
  if (!text) return;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }));
}

const safe = (s) => String(s).replace(/[^\w-]/g, "_");

function firstTime(sessionId, key) {
  if (!sessionId) return true;
  const mark = join(STATE, `${safe(sessionId)}--${safe(key)}`);
  if (existsSync(mark)) return false;
  mkdirSync(STATE, { recursive: true });
  writeFileSync(mark, "");
  return true;
}

function changed(sessionId, rel, report) {
  if (!sessionId) return true;
  const mark = join(STATE, `${safe(sessionId)}--scan--${safe(rel)}`);
  const digest = createHash("sha1").update(report).digest("hex");
  if (existsSync(mark) && readFileSync(mark, "utf8") === digest) return false;
  mkdirSync(STATE, { recursive: true });
  writeFileSync(mark, digest);
  return true;
}

function scan(absPath) {
  try {
    return execFileSync("python3", ["-I", CHECK, absPath, "--hook"], { encoding: "utf8", timeout: 8000 }).trim();
  } catch (e) {
    return (e.stdout || "").toString().trim(); // exits 1 when it finds errors
  }
}

function main() {
  const mode = process.argv[2];
  let payload = {};
  try { payload = JSON.parse(readFileSync(0, "utf8") || "{}"); } catch { payload = {}; }
  const sec = sections(readFileSync(CHECKLISTS, "utf8"));

  if (mode === "session") return emit("SessionStart", sec["compass"]);
  if (mode === "subagent") return emit("SubagentStart", sec["compass"]);
  if (mode !== "edit") return;

  const file = payload?.tool_input?.file_path || payload?.tool_response?.filePath;
  if (!file) return;
  const root = payload.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const rel = norm(relative(root, file));
  if (rel.startsWith("..")) return;

  const parts = [];
  const key = stageFor(rel);
  if (key && sec[key] && firstTime(payload.session_id, key)) {
    parts.push(`Character check for ${rel} (skills/character, ${key}):\n${sec[key]}`);
  }
  if (scanned(rel)) {
    const report = scan(join(root, rel));
    if (report && changed(payload.session_id, rel, report)) parts.push(report);
  }
  if (parts.length) emit("PostToolUse", parts.join("\n\n"));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import("node:fs")).realpathSync(process.argv[1])) {
  try { main(); } catch { /* never break a tool call over a reminder */ }
}
