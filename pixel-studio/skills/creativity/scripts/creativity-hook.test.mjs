import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sections } from "../../attention/scripts/attention-hook.mjs";
import { stageFor, scanned } from "./creativity-hook.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const hook = join(here, "creativity-hook.mjs");
const run = (mode, payload) =>
  execFileSync("node", [hook, mode], { input: JSON.stringify(payload), encoding: "utf8" });

test("stageFor maps film files to stages and skips tests and toolkits", () => {
  assert.equal(stageFor("films/why-arcade/owl-head-270/brief.md"), "stage: idea");
  assert.equal(stageFor("films/why-arcade/owl-head-270/short.js"), "stage: script");
  assert.equal(stageFor("films/why-arcade/owl-head-270/scenes/shots.js"), "stage: world");
  assert.equal(stageFor("films/why-arcade/owl-head-270/review/final.md"), "stage: review");
  assert.equal(stageFor("films/tests/x/short.js"), null);
  assert.equal(stageFor("toolkits/pixel-space/kit/lit.js"), null);
});

test("only beat sheets get the live scan", () => {
  assert.equal(scanned("films/why-arcade/owl-head-270/short.js"), true);
  assert.equal(scanned("films/why-arcade/owl-head-270/brief.md"), false);
  assert.equal(scanned("films/tests/x/short.js"), false);
});

test("every stage the hook can pick has a checklist, and the compass exists", () => {
  const sec = sections(readFileSync(join(here, "..", "checklists.md"), "utf8"));
  assert.ok(sec["compass"]?.length > 400);
  for (const key of ["idea", "script", "world", "review"]) assert.ok(sec[`stage: ${key}`]?.length > 100, `missing stage: ${key}`);
});

test("session and subagent modes inject the compass", () => {
  for (const [mode, event] of [["session", "SessionStart"], ["subagent", "SubagentStart"]]) {
    const out = JSON.parse(run(mode, {}));
    assert.equal(out.hookSpecificOutput.hookEventName, event);
    assert.match(out.hookSpecificOutput.additionalContext, /CREATIVITY COMPASS/);
  }
});

test("edit mode: checklist once per stage, scan again only when the report changes", () => {
  const dir = mkdtempSync(join(tmpdir(), "creativity-hook-"));
  try {
    const film = join(dir, "films", "chan", "slug");
    mkdirSync(film, { recursive: true });
    const file = join(film, "short.js");
    const sid = `test-${process.pid}-${process.hrtime.bigint()}`;
    const p = () => ({ session_id: sid, cwd: dir, tool_name: "Write", tool_input: { file_path: file } });
    const beat = (id, say) => `  { id: "${id}", beats: 4, plate: [], say: "${say}" },\n`;
    const sheet = (extra) => "export const BEATS = [\n" +
      beat("b1", "The forest fell flat in one morning.") + beat("b2", "Eighty million trees went down.") +
      beat("b3", "The blast came from above the trees.") + beat("b4", "Nobody has found a piece of it.") +
      beat("b5", "Scientists still argue about the cause.") + extra + "];\n";
    writeFileSync(file, sheet(""));
    const first = JSON.parse(run("edit", p())).hookSpecificOutput.additionalContext;
    assert.match(first, /stage: script/);
    assert.match(first, /CREATIVITY SCAN/);
    assert.equal(run("edit", p()), ""); // same report, checklist already shown: quiet
    writeFileSync(file, sheet("") + 'export const CHOICES = { default: "the airburst explainer", cut: "" };\n');
    assert.match(run("edit", p()), /CREATIVITY SCAN/); // report changed: shown again
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
