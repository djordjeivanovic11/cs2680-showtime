#!/usr/bin/env node
// Platform-policy hooks for every Claude agent in this repo (wired in .claude/settings.json).
//
//   node skills/platform-policy/scripts/platform-policy-hook.mjs session    # SessionStart: the compass
//   node skills/platform-policy/scripts/platform-policy-hook.mjs subagent   # SubagentStart: the same compass
//   node skills/platform-policy/scripts/platform-policy-hook.mjs edit       # PostToolUse Write|Edit: the stage checklist
//
// Reads the hook payload (JSON) on stdin and prints hook JSON with hookSpecificOutput.additionalContext.
// The text comes from skills/platform-policy/checklists.md (one "## <key>" section per stage), so editing
// the checklists never needs a code change. The edit hook fires for ideation, script and release files,
// once per session per stage. It never blocks and never fails the tool call: any error prints nothing.
// (Tooling, not film code, so the determinism rule doesn't apply.)

import { readFileSync, mkdirSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const CHECKLISTS = join(here, "..", "checklists.md");

// path pattern (relative to the repo, forward slashes) -> checklist section
export const STAGES = [
  [/^films\/[^/]+\/queue\.md$/, "stage: idea"],
  [/^films\/[^/]+\/[^/]+\.md$/, "stage: idea"], // course plans next to the queue
  [/^films\/[^/]+\/[^/]+\/(brief\.md|DIRECTION\.md|narration\/(packaging|outline)\.md)$/, "stage: idea"],
  [/^channels\/[^/]+\/(channel\.yaml|identity\.md|pillars\.md)$/, "stage: idea"],
  [/^films\/[^/]+\/[^/]+\/(script\.md|short\.js|captions\.md|beats?\.md)$/, "stage: script"],
  [/^films\/[^/]+\/[^/]+\/publish\/(?!.*\.(approval|receipt)\.).+\.json$/, "stage: release"],
];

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
  const dir = join(tmpdir(), "showtime-platform-policy-hook");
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
    return emit("PostToolUse", `PLATFORM POLICY, ${key} (skills/platform-policy/checklists.md):\n${sec[key]}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import("node:fs")).realpathSync(process.argv[1])) {
  try { main(); } catch { /* never break a tool call over a reminder */ }
}
