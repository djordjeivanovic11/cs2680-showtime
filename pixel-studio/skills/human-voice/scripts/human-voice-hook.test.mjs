import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";
import { stageFor, scanned } from "./human-voice-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const hook = join(here, "human-voice-hook.mjs");
const root = join(here, "..", "..", "..");
const run = (mode, payload) =>
  execFileSync("node", [hook, mode], { input: JSON.stringify(payload), encoding: "utf8" });

test("stageFor maps idea, script, shots, packaging and review files", () => {
  assert.equal(stageFor("films/lab/example-film/brief.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/narration/outline.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/script.md"), "stage: script");
  assert.equal(stageFor("films/lab/example-film/shots.md"), "stage: shots");
  assert.equal(stageFor("films/channel-a/x/shorts.md"), "stage: packaging");
  assert.equal(stageFor("films/lab/example-film/youtube.json"), "stage: packaging");
  assert.equal(stageFor("films/lab/example-film/review/final/screen-a.md"), "stage: review");
  assert.equal(stageFor("films/why-arcade/owl-head-270/short.js"), "stage: script");
  assert.equal(stageFor("films/why-arcade/owl-head-270/captions.md"), "stage: packaging");
  assert.equal(stageFor("films/tests/night-street-spike/script.md"), null);
  assert.equal(stageFor("toolkits/pixel-space/runtime/camera.js"), null);
});

test("only scripts and Shorts plans get the live scan", () => {
  assert.equal(scanned("films/lab/example-film/script.md"), true);
  assert.equal(scanned("films/channel-a/x/shorts.md"), true);
  assert.equal(scanned("films/why-arcade/owl-head-270/short.js"), true);
  assert.equal(scanned("films/why-arcade/owl-head-270/captions.md"), true);
  assert.equal(scanned("films/lab/example-film/shots.md"), false);
  assert.equal(scanned("films/tests/x/script.md"), false);
});

test("every stage the hook can pick has a checklist, and the compass exists", () => {
  const sec = sections(readFileSync(join(here, "..", "checklists.md"), "utf8"));
  assert.ok(sec["compass"]?.length > 200);
  for (const key of ["idea", "script", "shots", "packaging", "review"]) {
    assert.ok(sec[`stage: ${key}`]?.length > 100, `missing stage: ${key}`);
  }
});

test("session and subagent modes inject the compass", () => {
  for (const [mode, event] of [["session", "SessionStart"], ["subagent", "SubagentStart"]]) {
    const out = JSON.parse(run(mode, {}));
    assert.equal(out.hookSpecificOutput.hookEventName, event);
    assert.match(out.hookSpecificOutput.additionalContext, /HUMAN VOICE COMPASS/);
  }
});

test("edit mode: checklist once per stage, live scan whenever the hits change", () => {
  const dir = mkdtempSync(join(tmpdir(), "hv-hook-"));
  try {
    const film = join(dir, "films", "chan", "slug");
    mkdirSync(film, { recursive: true });
    const script = join(film, "script.md");
    const sid = `test-${process.pid}-${process.hrtime.bigint()}`;
    const p = () => ({ session_id: sid, cwd: dir, tool_name: "Write", tool_input: { file_path: script } });
    const bad = "## Narration\n\n[b1] {x} " +
      "Memory has a door. Every token. Every time. So what limits it? The door. Not the shelf. That's it. ".repeat(4);
    writeFileSync(script, bad);
    const first = JSON.parse(run("edit", p())).hookSpecificOutput.additionalContext;
    assert.match(first, /stage: script/);
    assert.match(first, /Human-voice tell scan/);
    assert.equal(run("edit", p()), ""); // same hits, checklist already shown: quiet
    writeFileSync(script, bad + "Here's where it gets interesting. ");
    assert.match(run("edit", p()), /Human-voice tell scan/); // hits changed: report again
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

