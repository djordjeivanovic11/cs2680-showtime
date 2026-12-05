#!/usr/bin/env node
// Attention hooks for every Claude agent in this repo (wired in .claude/settings.json).
// Why Arcade: the compass and checklists describe 60-second silent-text shorts; the
// beat sheet short.js is the "script" stage, captions.md and publish/ the packaging stage.
//
//   node skills/attention/scripts/attention-hook.mjs session    # SessionStart: the attention compass
//   node skills/attention/scripts/attention-hook.mjs subagent   # SubagentStart: the same compass
//   node skills/attention/scripts/attention-hook.mjs edit       # PostToolUse Write|Edit: the stage checklist
//
// Reads the hook payload (JSON) on stdin and prints hook JSON with
// hookSpecificOutput.additionalContext. The text comes from
// skills/attention/checklists.md (one "## <key>" section per stage), so editing
// the checklists never needs a code change.
//
// The edit hook fires only for viewer-facing film artefacts, and only once per
// session per stage, so a long script revision isn't flooded with reminders.
// It never blocks and never fails the tool call: any error prints nothing.
// (This file is tooling, not film code, so the determinism rule doesn't apply.)

import { readFileSync, mkdirSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const CHECKLISTS = join(here, "..", "checklists.md");

// path pattern (relative to the repo, forward slashes) -> checklist section
export const STAGES = [
  [/^films\/[^/]+\/[^/]+\/(brief\.md|narration\/packaging\.md)$/, "stage: idea"],
  [/^films\/[^/]+\/[^/]+\/(short\.js|script\.md|narration\/(outline|context)\.md)$/, "stage: script"],
  [/^films\/[^/]+\/[^/]+\/world\.md$/, "stage: world"],
  [/^films\/[^/]+\/[^/]+\/shots\.md$/, "stage: shots"],
  [/^films\/[^/]+\/[^/]+\/(film\.js|scenes\/[^/]+\.js)$/, "stage: scenes"],
  [/^films\/[^/]+\/[^/]+\/audio\/(sound|voice)\.json$/, "stage: sound"],
  [/^films\/[^/]+\/[^/]+\/(thumbnail\.js|youtube\.json|captions\.md|publish\/.+\.(json|md|ya?ml))$/, "stage: packaging"],
  [/^films\/[^/]+\/[^/]+\/(shorts\/.+|out\/shorts\/candidates\.md)$/, "stage: shorts"],
  [/^channels\/.+\.(md|ya?ml)$/, "stage: idea"],
];

export function sections(md) {
  const out = {};
  let key = null;
  for (const line of md.split("\n")) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) { key = m[1].toLowerCase(); out[key] = []; continue; }
    if (key) out[key].push(line);
  }
  for (const k of Object.keys(out)) out[k] = out[k].join("\n").trim();
  return out;
}

export function stageFor(repoRelPath) {
  const p = repoRelPath.split(sep).join("/");
  if (p.startsWith("films/tests/")) return null; // engine fixtures and pipeline tests: no nagging
  for (const [re, key] of STAGES) if (re.test(p)) return key;
  return null;
}

function emit(event, text) {
  if (!text) return;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }));
}

function firstTime(sessionId, key) {
  if (!sessionId) return true;
  const dir = join(tmpdir(), "showtime-attention-hook");
  const mark = join(dir, `${String(sessionId).replace(/[^\w-]/g, "_")}--${key.replace(/[^\w-]/g, "_")}`);
  if (existsSync(mark)) return false;
  mkdirSync(dir, { recursive: true });
  writeFileSync(mark, "");
  return true;
}

function main() {
  const mode = process.argv[2];
  let payload = {};
  try { payload = JSON.parse(readFileSync(0, "utf8") || "{}"); } catch { payload = {}; }
  const sec = sections(readFileSync(CHECKLISTS, "utf8"));

  if (mode === "session") return emit("SessionStart", sec["compass"]);
  if (mode === "subagent") return emit("SubagentStart", sec["compass"]);
  if (mode === "edit") {
    const file = payload?.tool_input?.file_path || payload?.tool_response?.filePath;
    if (!file) return;
    const root = payload.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const rel = relative(root, file);
    if (rel.startsWith("..")) return;
    const key = stageFor(rel);
    if (!key || !sec[key] || !firstTime(payload.session_id, key)) return;
    return emit("PostToolUse", `Attention check for ${rel} (skills/attention, ${key}):\n${sec[key]}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import("node:fs")).realpathSync(process.argv[1])) {
  try { main(); } catch { /* never break a tool call over a reminder */ }
}
