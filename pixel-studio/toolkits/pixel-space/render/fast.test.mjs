import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { V8_FLAGS, flagsFor } from "./fast.mjs";

// Math.pow results computed on Node 20 (V8 11.3, fdlibm pow), as IEEE-754 bit patterns. Node 22+ with std::pow gives a
// different last bit for these inputs unless the parity flag is on.
const POW_NODE20 = [[0.8902, 3.2167999999999997, "3fe6031995d4f02a"], [1.0364, 3.7445999999999997, "3ff24ac7fcc08d58"], [3.5949, 0.20079999999999998, "3ff4afece818cbca"], [5.0569, 1.2187, "401cd525899edc86"], [5.3492999999999995, 2.2742999999999998, "4046a9f9311737fa"], [6.6651, 2.7643999999999997, "4067ac1e6806947e"]];
const powSrc = `const b=new Float64Array(1),u=new BigUint64Array(b.buffer);const r=${JSON.stringify(POW_NODE20)}.map(([x,y])=>{b[0]=Math.pow(x,y);const p=u[0].toString(16);b[0]=x**y;return p+"/"+u[0].toString(16)});process.stdout.write(JSON.stringify(r))`;

test("every render flag is accepted by this Node", () => {
  const r = spawnSync(process.execPath, [...flagsFor(), "-e", "process.stdout.write('ok')"], { encoding: "utf8" });
  assert.equal(r.stdout, "ok", r.stderr);
});

test("with the render flags this Node computes pow exactly like Node 20", () => {
  const got = JSON.parse(spawnSync(process.execPath, [...flagsFor(), "-e", powSrc], { encoding: "utf8" }).stdout);
  assert.deepEqual(got, POW_NODE20.map(([, , h]) => `${h}/${h}`));
});

test("the speed flags never change arithmetic: a float-heavy kernel gives the same bits with and without them", () => {
  const src = "let h=0;for(let i=1;i<200000;i++){const x=Math.sin(i*0.37)*Math.hypot(i,3,0.5)/Math.sqrt(i)+Math.pow(i%7+0.5,2.5)+(i%5+0.3)**0.35+Math.atan2(i,7)*Math.exp(-i*1e-5);h=(h*31+Math.round(x*1e9))%1000000007}process.stdout.write(String(h))";
  const parity = flagsFor().filter((f) => !V8_FLAGS.includes(f));
  const plain = spawnSync(process.execPath, [...parity, "-e", src], { encoding: "utf8" }).stdout;
  assert.equal(spawnSync(process.execPath, [...flagsFor(), "-e", src], { encoding: "utf8" }).stdout, plain);
});
