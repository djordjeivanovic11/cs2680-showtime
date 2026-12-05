import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";
import { stageFor } from "./platform-policy-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const hook = join(here, "platform-policy-hook.mjs");
const root = join(here, "..", "..", "..");
const run = (mode, payload) =>
  execFileSync("node", [hook, mode], { input: JSON.stringify(payload), encoding: "utf8" });

test("stageFor maps ideation, script and release files", () => {
  assert.equal(stageFor("films/channel-a/queue.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/brief.md"), "stage: idea");
  assert.equal(stageFor("channels/channel-a/identity.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/script.md"), "stage: script");
  assert.equal(stageFor("films/lab/example-film/publish/example-film.json"), "stage: release");
  assert.equal(stageFor("films/lab/example-film/publish/social/tt-01.json"), "stage: release");
  assert.equal(stageFor("films/lab/example-film/publish/example-film.approval.json"), null);
  assert.equal(stageFor("films/lab/example-film/publish/example-film.receipt.json"), null);
  assert.equal(stageFor("films/lab/example-film/scenes/s01.js"), null);
  assert.equal(stageFor("films/tests/sound-test/script.md"), null);
  assert.equal(stageFor("channels/lab/learnings.md"), null);
});

test("every stage has a checklist, and the compass exists", () => {
  const sec = sections(readFileSync(join(here, "..", "checklists.md"), "utf8"));
  assert.ok(sec["compass"]?.length > 200);
  for (const key of ["idea", "script", "release"]) assert.ok(sec[`stage: ${key}`]?.length > 100, `missing stage: ${key}`);
});

test("session and subagent modes inject the compass", () => {
  for (const [mode, event] of [["session", "SessionStart"], ["subagent", "SubagentStart"]]) {
    const out = JSON.parse(run(mode, {}));
    assert.equal(out.hookSpecificOutput.hookEventName, event);
    assert.match(out.hookSpecificOutput.additionalContext, /PLATFORM POLICY COMPASS/);
  }
});

test("edit mode fires once per session per stage, and stays quiet elsewhere", () => {
  const sid = `test-${process.pid}-${process.hrtime.bigint()}`;
  const p = (f) => ({ session_id: sid, cwd: root, tool_name: "Edit", tool_input: { file_path: join(root, f) } });
  assert.match(JSON.parse(run("edit", p("films/lab/example-film/publish/x.json"))).hookSpecificOutput.additionalContext, /stage: release/);
  assert.equal(run("edit", p("films/lab/example-film/publish/y.json")), "");
  assert.match(run("edit", p("films/channel-a/queue.md")), /stage: idea/);
  assert.equal(run("edit", p("toolkits/pixel-space/runtime/camera.js")), "");
});
