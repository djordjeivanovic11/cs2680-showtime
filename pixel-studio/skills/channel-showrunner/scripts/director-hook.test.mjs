import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";
import { STAGES, stagesFor } from "./director-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const hook = join(here, "director-hook.mjs");
const root = join(here, "..", "..", "..");
const run = (mode, payload) =>
  execFileSync("node", [hook, mode], { input: JSON.stringify(payload), encoding: "utf8" });

test("stagesFor routes each director stage file to its skill", () => {
  const one = (p) => stagesFor(p).map((x) => x.join(" / "));
  assert.deepEqual(one("films/somechan/queue.md"), ["channel-showrunner / stage: commission"]);
  assert.deepEqual(one("channels/somechan/learnings.md"), ["channel-showrunner / stage: learn"]);
  assert.deepEqual(one("films/somechan/film-a/review/production-state.md"), ["channel-showrunner / stage: production"]);
  assert.deepEqual(one("films/somechan/film-a/publish/manifest.json"), ["channel-showrunner / stage: release"]);
  assert.deepEqual(one("films/somechan/film-a/brief.md"), ["editorial-director / stage: idea"]);
  assert.deepEqual(one("films/somechan/film-a/script.md"), ["editorial-director / stage: script"]);
  assert.deepEqual(one("films/somechan/film-a/narration/editorial.md"), ["editorial-director / stage: script"]);
  assert.deepEqual(one("films/somechan/film-a/review/rough-cut/retell.md"), ["editorial-director / stage: rough-cut"]);
  assert.deepEqual(one("films/somechan/film-a/shots.md"), ["audiovisual-director / stage: shots"]);
  assert.deepEqual(one("films/somechan/film-a/review/animatic/audiovisual.md"), ["audiovisual-director / stage: animatic"]);
  assert.deepEqual(one("films/somechan/film-a/review/final/audiovisual.md"), ["audiovisual-director / stage: final"]);
  assert.deepEqual(one("films/somechan/film-a/audio/performance.md"), ["voice-performance / stage: plan"]);
  assert.deepEqual(one("films/somechan/film-a/audio/voice.json"), ["voice-performance / stage: plan"]);
});

test("stagesFor stays quiet for tests, scenes, code and other notes", () => {
  assert.deepEqual(stagesFor("films/tests/night-street-spike/script.md"), []);
  assert.deepEqual(stagesFor("films/somechan/film-a/scenes/s07-launch.js"), []);
  assert.deepEqual(stagesFor("films/somechan/film-a/research/ledger.md"), []);
  assert.deepEqual(stagesFor("channels/somechan/identity.md"), []);
  assert.deepEqual(stagesFor("toolkits/pixel-space/runtime/camera.js"), []);
});

test("every stage the hook can pick has a checklist section, and each skill has a compass", () => {
  for (const skill of new Set(STAGES.map(([, s]) => s))) {
    const sec = sections(readFileSync(join(root, "skills", skill, "checklists.md"), "utf8"));
    assert.ok(sec["compass"]?.length > 200, `${skill}: missing compass`);
  }
  for (const [, skill, key] of STAGES) {
    const sec = sections(readFileSync(join(root, "skills", skill, "checklists.md"), "utf8"));
    assert.ok(sec[key]?.length > 80, `${skill}: missing ${key}`);
  }
});

test("session and subagent modes inject nothing (these skills load at their stages)", () => {
  assert.equal(run("session", {}), "");
  assert.equal(run("subagent", {}), "");
});

test("edit mode fires once per session per skill stage, and stays quiet elsewhere", () => {
  const sid = `test-${process.pid}-${process.hrtime.bigint()}`;
  const p = (f) => ({ session_id: sid, cwd: root, tool_name: "Edit", tool_input: { file_path: join(root, f) } });
  const first = JSON.parse(run("edit", p("films/somechan/film-a/script.md"))).hookSpecificOutput;
  assert.equal(first.hookEventName, "PostToolUse");
  assert.match(first.additionalContext, /editorial-director check .*stage: script/);
  assert.equal(run("edit", p("films/somechan/film-a/script.md")), "");
  assert.equal(run("edit", p("films/somechan/film-a/narration/editorial.md")), "");
  assert.equal(run("edit", p("toolkits/pixel-space/runtime/camera.js")), "");
  assert.match(run("edit", p("films/somechan/film-a/shots.md")), /audiovisual-director check/);
  assert.match(run("edit", p("films/somechan/film-a/audio/performance.md")), /voice-performance check/);
});
