#!/usr/bin/env node
// Human-voice hooks for every Claude agent in this repo (wired in .claude/settings.json,
// next to the attention, virality, teaching and continuity hooks).
//
//   node skills/human-voice/scripts/human-voice-hook.mjs session    # SessionStart: the human-voice compass
//   node skills/human-voice/scripts/human-voice-hook.mjs subagent   # SubagentStart: the same compass
//   node skills/human-voice/scripts/human-voice-hook.mjs edit       # PostToolUse Write|Edit
//
// Edit mode does two things:
//   1. The first time an agent writes a stage's file in a session, it injects that stage's
//      checklist from skills/human-voice/checklists.md ("## stage: <key>").
//   2. Every time a script or Shorts file is written, it runs scripts/tells.py on it and,
//      when the hits differ from the last report for that file, injects the top hits.
//      So an agent sees its tells while it is still writing, not at the review gate.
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
const TELLS = join(here, "tells.py");
const STATE = join(tmpdir(), "showtime-human-voice-hook");

// path pattern (relative to the repo, forward slashes) -> checklist section
export const STAGES = [
  [/^films\/[^/]+\/[^/]+\/(brief\.md|packaging\.md|narration\/(outline|context|packaging)\.md)$/, "stage: idea"],
  [/^films\/[^/]+\/[^/]+\/(short\.js|script\.md)$/, "stage: script"],
  [/^films\/[^/]+\/[^/]+\/shots\.md$/, "stage: shots"],
  [/^films\/[^/]+\/[^/]+\/(captions[^/]*\.md|shorts[^/]*\.md|shorts\/[^/]+\.md|youtube\.json|publish\/[^/]+\.md)$/, "stage: packaging"],
  [/^films\/[^/]+\/[^/]+\/(review\/.+\.md|narration\/review\.md)$/, "stage: review"],
];

// files whose spoken or viewer-facing text gets a live tell scan on every write
export const SCANNED = [
  /^films\/[^/]+\/[^/]+\/(script\.md|short\.js|captions[^/]*\.md)$/,
  /^films\/[^/]+\/[^/]+\/(shorts[^/]*\.md|shorts\/[^/]+\.md)$/,
];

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

// true when this report differs from the last one shown for this file in this session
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
    return execFileSync("python3", [TELLS, absPath, "--hook"], { encoding: "utf8", timeout: 8000 }).trim();
  } catch (e) {
    return (e.stdout || "").toString().trim(); // tells.py exits 1 when it finds errors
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
    parts.push(`Human-voice check for ${rel} (skills/human-voice, ${key}):\n${sec[key]}`);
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
