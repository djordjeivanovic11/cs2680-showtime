import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { filmHashes, hashFiles } from "./hashing.mjs";
import { plan } from "./render.mjs";

function fixture(t, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "scene-hashes-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [name, content] of Object.entries({ "package.json": '{"type":"module"}', ...files })) {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  return dir;
}

async function definition(dir, entry = "film.js") {
  return (await import(pathToFileURL(path.join(dir, entry)).href)).default;
}

test("single default scenes retain their source hash without executing unrelated scripts", async (t) => {
  const dir = fixture(t, {
    "film.js": 'import scene from "./scenes/a.js"; export default {sequences:[scene]};',
    "scenes/a.js": 'export default {id:"a", draw(){}};',
    "scenes/review.mjs": 'throw new Error("A cache lookup must not execute review scripts");',
  });
  const hashes = await filmHashes(dir, await definition(dir));
  assert.equal(hashes.bySeq.a, hashFiles([path.join(dir, "scenes/a.js")]));
});

test("default groups cover every sequence, including id-preserving wrappers", async (t) => {
  const dir = fixture(t, {
    "film.js": 'import group from "./scenes/group.js"; export default {sequences:group.map(s=>({...s, wrapped:true}))};',
    "scenes/group.js": 'import {value} from "./helper.js"; export default [{id:"a", draw(){return value}}, {id:"b", draw(){return value}}];',
    "scenes/helper.js": 'export const value=1;',
  });
  const def = await definition(dir);
  const before = await filmHashes(dir, def);
  assert.equal(before.bySeq.a, before.bySeq.b);
  assert.notEqual(before.bySeq.a, "inline");
  fs.writeFileSync(path.join(dir, "scenes/helper.js"), 'export const value=2;');
  const after = await filmHashes(dir, def);
  assert.notEqual(after.bySeq.a, before.bySeq.a);
  assert.notEqual(after.bySeq.b, before.bySeq.b);
  assert.equal(after.shared, before.shared);
});

test("named sequence and array exports are recognized", async (t) => {
  const dir = fixture(t, {
    "film.js": 'import {a, group} from "./scenes/named.js"; export default {sequences:[a,...group]};',
    "scenes/named.js": 'export const a={id:"a"}; export const group=[{id:"b"},{id:"c"}];',
  });
  const hashes = await filmHashes(dir, await definition(dir));
  const expected = hashFiles([path.join(dir, "scenes/named.js")]);
  for (const id of ["a", "b", "c"]) assert.equal(hashes.bySeq[id], expected);
});

test("group cache keys change on transitive data edits, not unrelated scenes", async (t) => {
  const dir = fixture(t, {
    "film.js": 'import a from "./scenes/a.js"; import b from "./scenes/b.js"; export default {sequences:[...a,...b]};',
    "scenes/a.js": 'import {url} from "./helper.js"; export default [{id:"a", draw(){return url}}];',
    "scenes/helper.js": 'export const url=new URL("./data.json",import.meta.url);',
    "scenes/data.json": '{"value":1}',
    "scenes/b.js": 'export default [{id:"b"}];',
  });
  const def = await definition(dir);
  const loaded = { dir, def, timingSel: { production: false, json: { duration: 1 } },
    film: { frameCount: 2, sequencesAt: () => ["a"], W: 480, H: 270, fps: 30 } };
  const before = await filmHashes(dir, def);
  const key = (await plan(loaded)).segments[0].key;
  fs.writeFileSync(path.join(dir, "scenes/data.json"), '{"value":2}');
  const after = await filmHashes(dir, def);
  assert.notEqual(after.bySeq.a, before.bySeq.a);
  assert.equal(after.bySeq.b, before.bySeq.b);
  assert.equal(after.shared, before.shared);
  assert.notEqual((await plan(loaded)).segments[0].key, key);
});

test("inline sequences hash imported scene helpers instead of a constant", async (t) => {
  const dir = fixture(t, {
    "film.js": 'import {draw} from "./scenes/helper.js"; export default {sequences:[{id:"inline-a",draw}]};',
    "scenes/helper.js": 'export const draw=()=>1;',
  });
  const def = await definition(dir);
  const before = await filmHashes(dir, def);
  assert.notEqual(before.bySeq["inline-a"], "inline");
  fs.writeFileSync(path.join(dir, "scenes/helper.js"), 'export const draw=()=>2;');
  assert.notEqual((await filmHashes(dir, def)).bySeq["inline-a"], before.bySeq["inline-a"]);
});

test("an overlay module under scenes/ that only film.js imports changes the shared key", async (t) => {
  const dir = fixture(t, {
    "film.js": 'import a from "./scenes/a.js"; import {overlay} from "./scenes/art.js"; export default {sequences:[a],overlay};',
    "scenes/a.js": 'export default {id:"a",draw(){}};',
    "scenes/art.js": 'export const overlay=()=>"old label";',
  });
  const def = await definition(dir);
  const before = await filmHashes(dir, def);
  fs.writeFileSync(path.join(dir, "scenes/art.js"), 'export const overlay=()=>"new label";');
  const after = await filmHashes(dir, def);
  assert.notEqual(after.shared, before.shared);
  assert.equal(after.bySeq.a, before.bySeq.a);
});

test("a film whose film.js imports only sequence modules keeps its shared key", async (t) => {
  const dir = fixture(t, {
    "film.js": 'import a from "./scenes/a.js"; export default {sequences:[a]};',
    "scenes/a.js": 'import {k} from "./common.js"; export default {id:"a",draw(){return k;}};',
    "scenes/common.js": 'export const k=1;',
  });
  const def = await definition(dir);
  const { shared } = await filmHashes(dir, def);
  assert.equal(shared, hashFiles([path.join(dir, "film.js")]));
});

test("proof films hash imported groups outside their own scene directory", async (t) => {
  const root = fixture(t, {
    "proof/film.js": 'import group from "../scenes/group.js"; export default {sequences:group};',
    "scenes/group.js": 'import {value} from "./data.js"; export default [{id:"a",draw(){return value}},{id:"b"}];',
    "scenes/data.js": 'export const value=1;',
  });
  const dir = path.join(root, "proof");
  const def = await definition(dir);
  const before = await filmHashes(dir, def);
  fs.writeFileSync(path.join(root, "scenes/data.js"), 'export const value=2;');
  const after = await filmHashes(dir, def);
  for (const id of ["a", "b"]) assert.notEqual(after.bySeq[id], before.bySeq[id]);
});
