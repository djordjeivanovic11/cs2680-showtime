import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";
import { stageFor } from "./teaching-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const hook = join(here, "teaching-hook.mjs");
const root = join(here, "..", "..", "..");
const run = (mode, payload) =>
  execFileSync("node", [hook, mode], { input: JSON.stringify(payload), encoding: "utf8" });

test("stageFor maps idea, script, shots, scene and review files", () => {
  assert.equal(stageFor("films/lab/example-film/brief.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/narration/outline.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/script.md"), "stage: script");
  assert.equal(stageFor("films/why-arcade/owl-head-270/short.js"), "stage: script");
  assert.equal(stageFor("films/lab/example-film/shots.md"), "stage: shots");
  assert.equal(stageFor("films/lab/example-film/scenes/s07-launch.js"), "stage: scenes");
  assert.equal(stageFor("films/lab/example-film/review/final/screen-a.md"), "stage: review");
  assert.equal(stageFor("films/lab/example-film/youtube.json"), null);
  assert.equal(stageFor("films/tests/night-street-spike/script.md"), null);
  assert.equal(stageFor("toolkits/pixel-space/runtime/camera.js"), null);
});

test("every stage the hook can pick has a checklist, and the compass exists", () => {
  const sec = sections(readFileSync(join(here, "..", "checklists.md"), "utf8"));
  assert.ok(sec["compass"]?.length > 200);
  for (const key of ["idea", "script", "shots", "scenes", "review"]) {
    assert.ok(sec[`stage: ${key}`]?.length > 100, `missing stage: ${key}`);
  }
});

test("session and subagent modes inject the compass", () => {
  for (const [mode, event] of [["session", "SessionStart"], ["subagent", "SubagentStart"]]) {
    const out = JSON.parse(run(mode, {}));
    assert.equal(out.hookSpecificOutput.hookEventName, event);
    assert.match(out.hookSpecificOutput.additionalContext, /TEACHING COMPASS/);
  }
});

test("edit mode fires once per session per stage, and stays quiet elsewhere", () => {
  const sid = `test-${process.pid}-${process.hrtime.bigint()}`;
  const p = (f) => ({ session_id: sid, cwd: root, tool_name: "Edit", tool_input: { file_path: join(root, f) } });
  assert.match(JSON.parse(run("edit", p("films/lab/example-film/script.md"))).hookSpecificOutput.additionalContext, /stage: script/);
  assert.equal(run("edit", p("films/lab/example-film/script.md")), "");
  assert.equal(run("edit", p("toolkits/pixel-space/runtime/camera.js")), "");
  assert.match(run("edit", p("films/lab/example-film/shots.md")), /stage: shots/);
});
