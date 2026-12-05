#!/usr/bin/env node
// Director hooks: the stage checklists of the four orchestration skills (wired in
// .claude/settings.json next to the attention, virality, teaching, continuity and human-voice hooks).
//
//   node skills/channel-showrunner/scripts/director-hook.mjs edit   # PostToolUse Write|Edit
//
// These skills own whole-film judgment (editorial-director, audiovisual-director,
// voice-performance) and the production loop (channel-showrunner). They are loaded on purpose
// at their stages, so unlike the five compass hooks this one injects nothing at session or
// subagent start. When an agent first writes a file that belongs to one of their stages in a
// session, it prints that skill's stage checklist (from skills/<skill>/checklists.md, one
// "## stage: <name>" section per stage) and a reminder to load the skill.
//
// It never blocks and never fails the tool call: any error prints nothing.
// (Tooling, not film code, so the determinism rule doesn't apply.)

import { readFileSync, mkdirSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const SKILLS = join(here, "..", "..");

const FILM = String.raw`^films\/[^/]+\/[^/]+\/`;
// path pattern (relative to the repo, forward slashes) -> [skill, checklist section]
export const STAGES = [
  [new RegExp(String.raw`^films\/[^/]+\/queue\.md$`), "channel-showrunner", "stage: commission"],
  [/^channels\/[^/]+\/learnings\.md$/, "channel-showrunner", "stage: learn"],
  [/^films\/[^/]+\/(batch|run)-[^/]+\.md$/, "channel-showrunner", "stage: commission"], // the day's batch plan and run briefs
  [new RegExp(FILM + String.raw`review\/production-state\.md$`), "channel-showrunner", "stage: production"],
  [new RegExp(FILM + String.raw`publish\/[^/]+\.(json|md)$`), "channel-showrunner", "stage: release"],
  [new RegExp(FILM + String.raw`brief\.md$`), "editorial-director", "stage: idea"],
  [new RegExp(FILM + String.raw`(script\.md|narration\/editorial\.md)$`), "editorial-director", "stage: script"],
  [new RegExp(FILM + String.raw`review\/(rough-cut|cut)\/.+\.md$`), "editorial-director", "stage: rough-cut"],
  [new RegExp(FILM + String.raw`shots\.md$`), "audiovisual-director", "stage: shots"],
  [new RegExp(FILM + String.raw`review\/animatic\/.+\.md$`), "audiovisual-director", "stage: animatic"],
  [new RegExp(FILM + String.raw`review\/final\/.+\.md$`), "audiovisual-director", "stage: final"],
  [new RegExp(FILM + String.raw`audio\/(performance\.md|voice\.json)$`), "voice-performance", "stage: plan"],
];

export function stagesFor(repoRelPath) {
  const p = repoRelPath.split(sep).join("/");
  if (p.startsWith("films/tests/")) return []; // engine fixtures and pipeline tests: no nagging
  return STAGES.filter(([re]) => re.test(p)).map(([, skill, key]) => [skill, key]);
}

function emit(text) {
  if (!text) return;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: text } }));
}

function firstTime(sessionId, key) {
  if (!sessionId) return true;
  const dir = join(tmpdir(), "showtime-director-hook");
  const mark = join(dir, `${String(sessionId).replace(/[^\w-]/g, "_")}--${key.replace(/[^\w-]/g, "_")}`);
  if (existsSync(mark)) return false;
  mkdirSync(dir, { recursive: true });
  writeFileSync(mark, "");
  return true;
}

function main() {
  if (process.argv[2] !== "edit") return;
  let payload = {};
  try { payload = JSON.parse(readFileSync(0, "utf8") || "{}"); } catch { payload = {}; }
  const file = payload?.tool_input?.file_path || payload?.tool_response?.filePath;
  if (!file) return;
  const root = payload.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const rel = relative(root, file);
  if (rel.startsWith("..")) return;
  const parts = [];
  for (const [skill, key] of stagesFor(rel)) {
    let sec;
    try { sec = sections(readFileSync(join(SKILLS, skill, "checklists.md"), "utf8")); } catch { continue; }
    if (!sec[key] || !firstTime(payload.session_id, `${skill}--${key}`)) continue;
    parts.push(`${skill} check for ${rel} (skills/${skill}, ${key}; load the \`${skill}\` skill with the Skill tool if it is not loaded):\n${sec[key]}`);
  }
  emit(parts.join("\n\n"));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import("node:fs")).realpathSync(process.argv[1])) {
  try { main(); } catch { /* never break a tool call over a reminder */ }
}
