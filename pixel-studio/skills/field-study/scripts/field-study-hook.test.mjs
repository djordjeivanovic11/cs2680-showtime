import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";
import { stageFor, filmOf, missingNote } from "./field-study-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const hook = join(here, "field-study-hook.mjs");
const run = (mode, payload) =>
  execFileSync("node", [hook, mode], { input: JSON.stringify(payload), encoding: "utf8" });

test("stageFor maps briefs, outlines, field notes, scripts and reviews", () => {
  assert.equal(stageFor("films/lab/example-film/brief.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/narration/packaging.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/narration/outline.md"), "stage: idea");
  assert.equal(stageFor("films/lab/example-film/research/field.md"), "stage: idea");
  assert.equal(stageFor("channels/lab/field.md"), "stage: masters");
  assert.equal(stageFor("films/lab/example-film/script.md"), "stage: script");
  assert.equal(stageFor("films/lab/example-film/review/final/screen-a.md"), "stage: review");
});

test("stageFor stays quiet for tests, scenes, ledgers and other channel files", () => {
  assert.equal(stageFor("films/tests/night-street-spike/script.md"), null);
  assert.equal(stageFor("films/lab/example-film/scenes/s07-launch.js"), null);
  assert.equal(stageFor("films/lab/example-film/research/ledger.md"), null);
  assert.equal(stageFor("channels/lab/identity.md"), null);
  assert.equal(stageFor("films/lab/queue.md"), null);
});

test("filmOf and missingNote point at the film's field study", () => {
  assert.equal(filmOf("films/lab/example-film/script.md"), "films/lab/example-film");
  assert.equal(filmOf("channels/lab/field.md"), null);
  const root = mkdtempSync(join(tmpdir(), "field-hook-"));
  mkdirSync(join(root, "films/lab/a/research"), { recursive: true });
  assert.match(missingNote(root, "films/lab/a/brief.md", "stage: idea"), /No films\/lab\/a\/research\/field\.md/);
  assert.equal(missingNote(root, "films/lab/a/review/x.md", "stage: review"), "");
  writeFileSync(join(root, "films/lab/a/research/field.md"), "# field\n");
  assert.equal(missingNote(root, "films/lab/a/script.md", "stage: script"), "");
});

test("every stage has a checklist, and the compass fits in 8 lines", () => {
  const sec = sections(readFileSync(join(here, "..", "checklists.md"), "utf8"));
  assert.ok(sec["compass"]?.length > 200);
  assert.ok(sec["compass"].split("\n").length <= 8, "compass is longer than 8 lines");
  assert.match(sec["compass"], /^FIELD-STUDY COMPASS \(Why Arcade; full method in skills\/field-study\/SKILL\.md\)/);
  assert.match(sec["compass"].split("\n").at(-1), /load the `field-study` skill with the Skill tool/);
  for (const key of ["idea", "script", "review", "masters"]) assert.ok(sec[`stage: ${key}`]?.length > 100, `missing stage: ${key}`);
});

test("hook modes print hook JSON, once per session per stage", () => {
  const s = JSON.parse(run("session", {}));
  assert.equal(s.hookSpecificOutput.hookEventName, "SessionStart");
  assert.match(s.hookSpecificOutput.additionalContext, /FIELD-STUDY COMPASS/);
  const root = mkdtempSync(join(tmpdir(), "field-hook-"));
  const payload = { cwd: root, session_id: `t-${process.pid}-${Date.now()}`, tool_input: { file_path: join(root, "films/lab/a/script.md") } };
  const e = JSON.parse(run("edit", payload));
  assert.match(e.hookSpecificOutput.additionalContext, /overlap\.py/);
  assert.match(e.hookSpecificOutput.additionalContext, /No films\/lab\/a\/research\/field\.md/);
  assert.equal(run("edit", payload), "");
  assert.equal(run("edit", { ...payload, tool_input: { file_path: join(root, "films/tests/x/script.md") } }), "");
});
