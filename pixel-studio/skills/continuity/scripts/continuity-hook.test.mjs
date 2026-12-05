import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";
import { stageFor } from "./continuity-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const hook = join(here, "continuity-hook.mjs");
const root = join(here, "..", "..", "..");
const run = (mode, payload) =>
  execFileSync("node", [hook, mode], { input: JSON.stringify(payload), encoding: "utf8" });

test("stageFor maps idea, script, world, shots, packaging and review files", () => {
  assert.equal(stageFor("films/channel-a/queue.md"), "stage: idea");
  assert.equal(stageFor("films/channel-a/course-plan.md"), "stage: idea");
  assert.equal(stageFor("films/channel-a/course-plan-1-the-first/brief.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/narration/outline.md"), "stage: idea");
  assert.equal(stageFor("channels/channel-a/identity.md"), "stage: idea");
  assert.equal(stageFor("channels/channel-a/continuity.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/script.md"), "stage: script");
  assert.equal(stageFor("films/why-arcade/owl-head-270/short.js"), "stage: script");
  assert.equal(stageFor("films/why-arcade/owl-head-270/captions.md"), "stage: packaging");
  assert.equal(stageFor("films/lab/example-film/world.md"), "stage: world");
  assert.equal(stageFor("films/lab/example-film/shots.md"), "stage: shots");
  assert.equal(stageFor("films/lab/example-film/youtube.json"), "stage: packaging");
  assert.equal(stageFor("films/lab/example-film/thumbnail.js"), "stage: packaging");
  assert.equal(stageFor("films/lab/example-film/thumbnail-b.js"), "stage: packaging");
  assert.equal(stageFor("films/lab/example-film/review/final/screen-a.md"), "stage: review");
});

test("stageFor stays quiet for tests, scenes, code and notes", () => {
  assert.equal(stageFor("films/tests/night-street-spike/script.md"), null);
  assert.equal(stageFor("films/lab/example-film/scenes/s07-launch.js"), null);
  assert.equal(stageFor("films/lab/example-film/film.js"), null);
  assert.equal(stageFor("films/lab/example-film/research/ledger.md"), null);
  assert.equal(stageFor("toolkits/pixel-space/runtime/camera.js"), null);
});

test("every stage the hook can pick has a checklist, and the compass fits in 8 lines", () => {
  const sec = sections(readFileSync(join(here, "..", "checklists.md"), "utf8"));
  assert.ok(sec["compass"]?.length > 200);
  assert.ok(sec["compass"].split("\n").length <= 8, "compass is longer than 8 lines");
  assert.match(sec["compass"], /^CONTINUITY COMPASS \(Why Arcade; full method in skills\/continuity\/SKILL\.md\)/);
  assert.match(sec["compass"].split("\n").at(-1), /load the `continuity` skill with the Skill tool/);
  for (const key of ["idea", "script", "world", "shots", "packaging", "review"]) {
    assert.ok(sec[`stage: ${key}`]?.length > 100, `missing stage: ${key}`);
  }
});

test("session and subagent modes inject the compass", () => {
  for (const [mode, event] of [["session", "SessionStart"], ["subagent", "SubagentStart"]]) {
    const out = JSON.parse(run(mode, {}));
    assert.equal(out.hookSpecificOutput.hookEventName, event);
    assert.match(out.hookSpecificOutput.additionalContext, /CONTINUITY COMPASS/);
  }
});

test("edit mode fires once per session per stage, and stays quiet elsewhere", () => {
  const sid = `test-${process.pid}-${process.hrtime.bigint()}`;
  const p = (f) => ({ session_id: sid, cwd: root, tool_name: "Edit", tool_input: { file_path: join(root, f) } });
  assert.match(JSON.parse(run("edit", p("films/lab/example-film/script.md"))).hookSpecificOutput.additionalContext, /stage: script/);
  assert.equal(run("edit", p("films/lab/example-film/script.md")), "");
  assert.equal(run("edit", p("toolkits/pixel-space/runtime/camera.js")), "");
  assert.match(run("edit", p("films/lab/example-film/world.md")), /stage: world/);
  assert.match(run("edit", p("films/lab/example-film/youtube.json")), /stage: packaging/);
});
