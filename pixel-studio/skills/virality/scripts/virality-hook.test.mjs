import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";
import { stageFor, EXTERNAL } from "./virality-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const hook = join(here, "virality-hook.mjs");
const root = join(here, "..", "..", "..");
const run = (mode, payload) =>
  execFileSync("node", [hook, mode], { input: JSON.stringify(payload), encoding: "utf8" });

test("stageFor maps ideation, script, packaging and shorts files", () => {
  assert.equal(stageFor("films/channel-a/queue.md"), "stage: idea");
  assert.equal(stageFor("films/channel-a/course-plan.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/brief.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/narration/packaging.md"), "stage: idea");
  assert.equal(stageFor("channels/channel-a/pillars.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/script.md"), "stage: script");
  assert.equal(stageFor("films/lab/example-film/thumbnail-b.js"), "stage: thumbnail");
  assert.equal(stageFor("films/channel-a/course-plan-2-the-chip/thumbnail-kit.js"), "stage: thumbnail");
  assert.equal(stageFor("films/lab/example-film/youtube.json"), "stage: packaging");
  assert.equal(stageFor("films/lab/example-film/shorts/s1/film.js"), "stage: shorts");
  assert.equal(stageFor("films/why-arcade/example/beats.md"), "stage: script");
  assert.equal(stageFor("films/why-arcade/example/cover.js"), "stage: thumbnail");
  assert.equal(stageFor("films/why-arcade/example/captions.md"), "stage: packaging");
  assert.equal(stageFor("films/lab/example-film/scenes/s07-launch.js"), null);
  assert.equal(stageFor("films/tests/night-street-spike/script.md"), null);
  assert.equal(stageFor("toolkits/pixel-space/runtime/camera.js"), null);
});

test("every stage the hook can pick has a checklist, and the compass exists", () => {
  const sec = sections(readFileSync(join(here, "..", "checklists.md"), "utf8"));
  assert.ok(sec["compass"]?.length > 200);
  for (const key of ["idea", "script", "packaging", "shorts"]) {
    assert.ok(sec[`stage: ${key}`]?.length > 100, `missing stage: ${key}`);
  }
  for (const [key, file] of Object.entries(EXTERNAL)) {
    assert.ok(sections(readFileSync(file, "utf8"))[key]?.length > 100, `missing ${key} in ${file}`);
  }
});

test("session and subagent modes inject the compass", () => {
  for (const [mode, event] of [["session", "SessionStart"], ["subagent", "SubagentStart"]]) {
    const out = JSON.parse(run(mode, {}));
    assert.equal(out.hookSpecificOutput.hookEventName, event);
    assert.match(out.hookSpecificOutput.additionalContext, /VIRALITY COMPASS/);
  }
});

test("edit mode fires once per session per stage, and stays quiet elsewhere", () => {
  const sid = `test-${process.pid}-${process.hrtime.bigint()}`;
  const p = (f) => ({ session_id: sid, cwd: root, tool_name: "Edit", tool_input: { file_path: join(root, f) } });
  assert.match(JSON.parse(run("edit", p("films/channel-a/queue.md"))).hookSpecificOutput.additionalContext, /stage: idea/);
  assert.equal(run("edit", p("films/lab/example-film/brief.md")), "");
  assert.equal(run("edit", p("toolkits/pixel-space/runtime/camera.js")), "");
  assert.match(run("edit", p("films/lab/example-film/youtube.json")), /stage: packaging/);
  const th = run("edit", p("films/lab/example-film/thumbnail.js"));
  assert.match(th, /Thumbnail check/);
  assert.match(th, /skills\/thumbnail/);
  assert.equal(run("edit", p("films/lab/example-film/thumbnail-b.js")), "");
});
