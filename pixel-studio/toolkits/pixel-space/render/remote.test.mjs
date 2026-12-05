import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { remoteConfig, remoteEnabled, uploadSet, mergePrefixes, remoteRootFor, sharedVm, connectionRefused, pickVm, routeJob, parseProbe, vmConf,
  parseVmSpec, confidentialSize, PRICES } from "./remote.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

test("remote config: defaults filled, key path expanded, env switch turns it off", () => {
  const c = remoteConfig();
  assert.equal(typeof c.enabled, "boolean");
  assert.ok(c.resourceGroup && c.vm && c.user);
  assert.ok(!c.key.startsWith("~"));
  const old = process.env.PIXEL_RENDER_REMOTE;
  process.env.PIXEL_RENDER_REMOTE = "0";
  assert.equal(remoteEnabled(), false);
  if (old == null) delete process.env.PIXEL_RENDER_REMOTE; else process.env.PIXEL_RENDER_REMOTE = old;
});

test("upload set: toolkit, channels, lockfile, the film, and files it imports from elsewhere", () => {
  fs.mkdirSync(path.join(ROOT, "films", "tests"), { recursive: true }); // films/tests is git-ignored, so a fresh clone lacks it
  const tmp = fs.mkdtempSync(path.join(ROOT, "films", "tests", ".remote-test-"));
  try {
    const helperDir = fs.mkdtempSync(path.join(ROOT, "films", "tests", ".remote-helper-"));
    fs.writeFileSync(path.join(helperDir, "h.js"), "export const h = 1;\n");
    fs.writeFileSync(path.join(tmp, "film.js"), `import { h } from "../${path.basename(helperDir)}/h.js";\nexport default { h };\n`);
    fs.mkdirSync(path.join(tmp, "out"));
    fs.writeFileSync(path.join(tmp, "out", "x.js"), "import '../../nowhere.js';\n");
    const set = uploadSet(tmp);
    const rel = path.relative(ROOT, tmp);
    assert.ok(set.includes("toolkits/pixel-space") && set.includes("package-lock.json") && set.includes(rel));
    assert.ok(set.includes(path.relative(ROOT, path.join(helperDir, "h.js"))), set.join(", "));
    fs.rmSync(helperDir, { recursive: true, force: true });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  assert.ok(os.tmpdir());
});

test("SSH rule prefixes: additive, placeholder dropped, capped, own IP always kept", () => {
  assert.deepEqual(mergePrefixes(["192.0.2.1/32"], "1.1.1.1/32"), ["1.1.1.1/32"]);
  assert.deepEqual(mergePrefixes(["2.2.2.2/32"], "1.1.1.1/32"), ["1.1.1.1/32", "2.2.2.2/32"]);
  assert.deepEqual(mergePrefixes(["2.2.2.2/32", "1.1.1.1/32"], "1.1.1.1/32"), ["1.1.1.1/32", "2.2.2.2/32"]);
  const many = Array.from({ length: 20 }, (_, i) => `10.0.0.${i}/32`);
  const out = mergePrefixes(many, "1.1.1.1/32", 16);
  assert.equal(out.length, 16);
  assert.equal(out[0], "1.1.1.1/32");
});

test("remote folder: one per film for every job (the Mac's too), on every VM", () => {
  const conf = { remoteRoot: "showtime" };
  assert.equal(remoteRootFor(conf, "eel-volts", {}), "showtime-eel-volts");
  assert.equal(remoteRootFor(vmConf({ ...conf, vmSettings: {} }, "whyarcade-render-2"), "eel-volts", {}), "showtime-eel-volts");
  assert.equal(remoteRootFor(conf, "eel-volts", { PIXEL_RENDER_SSH_KEY_B64: "x" }), "showtime-eel-volts");
  assert.equal(remoteRootFor(conf, "a b/../c", { PIXEL_RENDER_SSH_KEY_B64: "x" }), "showtime-a-b-..-c");
  assert.equal(remoteRootFor(conf, "eel-volts", { PIXEL_RENDER_SSH_KEY_B64: "x", PIXEL_RENDER_REMOTE_ROOT: "review/eel" }), "review-eel");
});

test("shared VM: a job that brings the key in the environment never deallocates it", () => {
  assert.equal(sharedVm({}), false);
  assert.equal(sharedVm({ PIXEL_RENDER_SSH_KEY_B64: "x" }), true);
});

test("a connection the VM turned away before anything ran is retried; a failed command is not", () => {
  const reset = "rsync exited 255: Connection reset by 4.231.248.123 port 22";
  assert.equal(connectionRefused("rsync", reset), true);
  assert.equal(connectionRefused("ssh", "ssh exited 255: kex_exchange_identification: read: Connection reset by peer"), true);
  assert.equal(connectionRefused("ssh", "ssh exited 255: Connection reset by 1.2.3.4 port 22", { out: "frame 120" }), false);
  assert.equal(connectionRefused("ssh", "ssh exited 255: Connection reset by 1.2.3.4 port 22", { ms: 20 * 60e3 }), false);
  assert.equal(connectionRefused("ssh", "ssh exited 1: Cannot find module"), false);
  assert.equal(connectionRefused("ssh", "ssh exited 255: Permission denied (publickey)"), false);
  assert.equal(connectionRefused("ffmpeg", reset), false);
});

// ---- the pool ----
const vm = (name, o = {}) => ({ name, exists: true, parityOk: true, power: "running", lockHeld: false, queued: 0, ...o });

test("pool config: vms is the pool, vm stays a one-VM pool, vmConf targets one member", () => {
  const c = remoteConfig();
  assert.ok(Array.isArray(c.pool) && c.pool.length >= 1);
  assert.equal(c.vm, c.pool[0]);
  assert.equal(vmConf(c, "x").vm, "x");
  assert.equal(vmConf(c, "x").resourceGroup, c.resourceGroup);
});

test("pick: an idle running VM first, spread among several idle ones", () => {
  const st = [vm("a", { lockHeld: true }), vm("b"), vm("c"), vm("d", { power: "deallocated", lockHeld: null })];
  assert.deepEqual(pickVm(st, { spread: 0 }), { name: "b", tier: "idle", ahead: 0 });
  assert.equal(pickVm(st, { spread: 1 }).name, "c");
  assert.equal(pickVm(st, { spread: 7 }).name, "c");
});

test("pick: a waiting job or a fresh reservation makes a VM not idle", () => {
  const st = [vm("a", { queued: 1 }), vm("b", { power: "deallocated", lockHeld: null })];
  assert.deepEqual(pickVm(st), { name: "b", tier: "start", ahead: 0 });
});

test("pick: a starting VM before a deallocated one; then the shortest queue", () => {
  assert.equal(pickVm([vm("a", { lockHeld: true }), vm("b", { power: "deallocated" }), vm("c", { power: "starting" })]).name, "c");
  const busy = [vm("a", { lockHeld: true, queued: 3 }), vm("b", { lockHeld: true, queued: 1 }), vm("c", { lockHeld: true, queued: 1 })];
  assert.deepEqual(pickVm(busy), { name: "b", tier: "queue", ahead: 2 });
});

test("pick: missing VMs, untagged VMs and unreachable VMs are skipped", () => {
  const st = [{ name: "a", exists: false }, vm("b", { parityOk: false }), vm("c", { unreachable: true, lockHeld: undefined }), vm("d", { lockHeld: true })];
  assert.deepEqual(pickVm(st), { name: "d", tier: "queue", ahead: 1 });
  assert.equal(pickVm(st, { requireParity: false }).name, "b");
  assert.equal(pickVm([{ name: "a", exists: false }, vm("b", { parityOk: false })]), null);
});

test("pick: a pool of one VM behaves like the single machine", () => {
  assert.equal(pickVm([vm("only", { power: "deallocated" })]).tier, "start");
  assert.equal(pickVm([vm("only", { lockHeld: true, queued: 4 })]).ahead, 5);
  assert.equal(pickVm([vm("only", { power: "deallocating" })]).tier, "start");
});

test("route: minFrames floor, small jobs only to an idle VM, long queues keep big jobs remote", () => {
  const c = { minFrames: 1, localUnderFrames: 300, longQueue: 3, localFasterUnderFrames: 900 };
  assert.equal(routeJob(0, { name: "a", tier: "idle", ahead: 0 }, { ...c, minFrames: 1 }).remote, false);
  assert.equal(routeJob(150, { name: "a", tier: "idle", ahead: 0 }, c).remote, true);
  assert.equal(routeJob(150, { name: "a", tier: "queue", ahead: 1 }, c).remote, false);
  assert.equal(routeJob(150, { name: "a", tier: "start", ahead: 0 }, c).remote, false);
  assert.equal(routeJob(600, { name: "a", tier: "queue", ahead: 1 }, c).remote, true);
  assert.equal(routeJob(600, { name: "a", tier: "queue", ahead: 4 }, c).remote, false);
  const big = routeJob(3600, { name: "a", tier: "queue", ahead: 6 }, c);
  assert.equal(big.remote, true);
  assert.equal(big.long, true);
  assert.equal(routeJob(3600, null, c).remote, false);
});

test("probe line parsing", () => {
  assert.deepEqual(parseProbe("x\nPROBE lock=held queued=2 reserved=1 transfer=no\n"), { lockHeld: true, queued: 3, transfer: false });
  assert.deepEqual(parseProbe("PROBE lock=free queued=0 reserved=0"), { lockHeld: false, queued: 0, transfer: false });
  assert.equal(parseProbe("ssh: connect timed out"), null);
});

test("vmConf: per-VM settings (price, region, NSG) override the pool defaults", () => {
  const c = { ...remoteConfig(), pricePerHour: 4, nsg: "base", vmSettings: { b: { pricePerHour: 5, nsg: "nsg-b" } } };
  assert.equal(vmConf(c, "a").pricePerHour, 4);
  assert.equal(vmConf(c, "a").nsg, "base");
  assert.equal(vmConf(c, "b").pricePerHour, 5);
  assert.equal(vmConf(c, "b").nsg, "nsg-b");
  assert.equal(vmConf(c, "b").vm, "b");
});

test("pick: a running VM the probe cannot reach is the last resort, not a reason to render locally", () => {
  assert.deepEqual(pickVm([vm("only", { unreachable: true, lockHeld: undefined })]), { name: "only", tier: "queue", ahead: 0, unreachable: true });
  assert.equal(pickVm([vm("a", { unreachable: true, lockHeld: undefined }), vm("b", { power: "deallocated", lockHeld: null })]).name, "b");
});

test("route: with zero routing knobs, every job of minFrames or more goes to the VM, as before the pool", () => {
  const c = { ...remoteConfig(), localUnderFrames: 0, localFasterUnderFrames: 0 };
  assert.equal(c.localUnderFrames, 0);
  assert.equal(c.localFasterUnderFrames, 0);
  assert.equal(routeJob(150, { name: "a", tier: "queue", ahead: 1 }, c).remote, true);
  assert.equal(routeJob(150, { name: "a", tier: "queue", ahead: 9 }, c).remote, true);
  assert.equal(routeJob(30, { name: "a", tier: "start", ahead: 0 }, c).remote, true);
});

test("create specs: name[@region][:size], size defaults to the first VM's", () => {
  const d = { location: "northeurope", size: "Standard_EC64as_v5" };
  assert.deepEqual(parseVmSpec("whyarcade-render-2@northeurope:Standard_D64as_v5", d), { name: "whyarcade-render-2", location: "northeurope", size: "Standard_D64as_v5" });
  assert.deepEqual(parseVmSpec("whyarcade-render-3:D64ads_v5", d), { name: "whyarcade-render-3", location: "northeurope", size: "Standard_D64ads_v5" });
  assert.deepEqual(parseVmSpec("whyarcade-render-4@italynorth", d), { name: "whyarcade-render-4", location: "italynorth", size: "Standard_EC64as_v5" });
  assert.throws(() => parseVmSpec("bad name", d));
  assert.equal(confidentialSize("Standard_EC64as_v5"), true);
  assert.equal(confidentialSize("Standard_D64as_v5"), false);
  assert.equal(confidentialSize("Standard_D64ads_v5"), false);
  assert.equal(PRICES["Standard_D64as_v5@northeurope"], 3.072);
  assert.equal(PRICES["Standard_D64ads_v5@northeurope"], 3.68);
  assert.equal(PRICES["Standard_EC64as_v5@northeurope"], 4.064);
});
