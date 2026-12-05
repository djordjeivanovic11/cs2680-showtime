#!/usr/bin/env node
// Field-study hooks for every Claude agent in this repo (wired in .claude/settings.json,
// next to the attention, virality, teaching, continuity and human-voice hooks).
//
//   node skills/field-study/scripts/field-study-hook.mjs session    # SessionStart: the field-study compass
//   node skills/field-study/scripts/field-study-hook.mjs subagent   # SubagentStart: the same compass
//   node skills/field-study/scripts/field-study-hook.mjs edit       # PostToolUse Write|Edit: the stage checklist
//
// Reads the hook payload (JSON) on stdin and prints hook JSON with
// hookSpecificOutput.additionalContext. The text comes from skills/field-study/checklists.md
// (one "## <key>" section per stage), so editing the checklists never needs a code change.
//
// The edit hook fires for idea, script, review and channel masters-study files, once per session per stage. At the idea
// and script stages it also says when the film has no research/field.md yet. It never blocks and
// never fails the tool call: any error prints nothing. (Tooling, not film code.)

import { readFileSync, mkdirSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const CHECKLISTS = join(here, "..", "checklists.md");

// path pattern (relative to the repo, forward slashes) -> checklist section
export const STAGES = [
  [/^films\/[^/]+\/[^/]+\/(brief\.md|narration\/(packaging|outline)\.md|research\/field\.md)$/, "stage: idea"],
  [/^channels\/[^/]+\/field\.md$/, "stage: masters"],
  [/^films\/[^/]+\/[^/]+\/script\.md$/, "stage: script"],
  [/^films\/[^/]+\/[^/]+\/review\/.+\.md$/, "stage: review"],
];

export function stageFor(repoRelPath) {
  const p = repoRelPath.split(sep).join("/");
  if (p.startsWith("films/tests/")) return null; // engine fixtures and pipeline tests: no nagging
  for (const [re, key] of STAGES) if (re.test(p)) return key;
  return null;
}

/** The film folder (films/<channel>/<slug>) a repo-relative path belongs to, or null. */
export function filmOf(repoRelPath) {
  const m = repoRelPath.split(sep).join("/").match(/^(films\/[^/]+\/[^/]+)\//);
  return m ? m[1] : null;
}

/** A one-line warning when a film at the idea or script stage has no field study yet. */
export function missingNote(root, repoRelPath, key) {
  if (key !== "stage: idea" && key !== "stage: script") return "";
  const film = filmOf(repoRelPath);
  if (!film || existsSync(join(root, film, "research", "field.md"))) return "";
  return `\nNo ${film}/research/field.md yet: run the topic scan (skills/field-study/SKILL.md) before research starts and before the script is drafted.`;
}

function emit(event, text) {
  if (!text) return;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }));
}

function firstTime(sessionId, key) {
  if (!sessionId) return true;
  const dir = join(tmpdir(), "showtime-field-study-hook");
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
    return emit("PostToolUse", `Field-study check for ${rel} (skills/field-study, ${key}):\n${sec[key]}${missingNote(root, rel, key)}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import("node:fs")).realpathSync(process.argv[1])) {
  try { main(); } catch { /* never break a tool call over a reminder */ }
}
