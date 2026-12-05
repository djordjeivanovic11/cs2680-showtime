// Cloud rendering is off by default (render/remote.json: enabled false) and needs your own render machine; ignore this file.
// Remote frame fill: a cloud render machine renders a film's missing chunks into the same frame cache
// (<film>/out/.cache/<key>-<f0>.mkv), they are synced back, and the local render.mjs run carries on as usual (every chunk
// cached -> it only encodes the master). The machine runs the same repo layout and Node v20.19.4, so the cache keys and
// the pixels are the same (proved with tools/parity.mjs --emit/--compare before remote.json was enabled). Orchestration only: nothing here changes what a frame computes.
//
// render/remote.json: {"enabled": true|false, "vms": [...], ...} (defaults below). PIXEL_RENDER_REMOTE=0 turns it off for one run.
// A pool: each job picks one VM (pickVm: an idle running one, else a deallocated one to start, else the shortest queue),
// asking every VM over SSH whether its render lock is held and how many jobs wait for it, so the Mac and many Devin
// sessions share the pool without knowing each other's jobs. VMs listed but not created yet are skipped; a VM joins only
// with its `parity` tag set (render-remote.mjs parity --vm). Per VM: each film registers a job (pid file); when this
// machine's last job on that VM ends and the VM reports no render, no queue and no transfer, it is deallocated. A
// detached watchdog does the same if a render process dies; the VM also deallocates itself when idle (remote-setup.sh)
// and Azure auto-shutdown runs at 06:00 UTC.

import fs from "node:fs";
import crypto from "node:crypto";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../..");
const SELF = fileURLToPath(import.meta.url);
export const CONF_FILE = path.join(HERE, "remote.json");
const DEFAULTS = {
  enabled: false,
  subscription: null,
  resourceGroup: "rg-whyarcade-render",
  vm: "whyarcade-render", // a pool of one when `vms` is not set
  vms: null, // ["whyarcade-render", "whyarcade-render-2", ...]: the pool, in preference order
  vmSettings: {}, // per VM overrides, e.g. {"whyarcade-render-2": {"pricePerHour": 3.072}} (price, NSG; VMs may differ in size and region)
  requireParity: true, // with two or more VMs, a VM joins the pool only with its Azure tag `parity` = "ok..." (render-remote.mjs parity)
  nsg: "whyarcade-render-nsg",
  nsgRule: "ssh-from-mac",
  user: "whyarcade",
  key: "~/.ssh/whyarcade-render",
  remoteRoot: "showtime",
  split: 8, // a chunk may be rendered as up to this many parts on the VM (render.mjs --split)
  minFrames: 1, // hard floor: fewer missing frames than this never use the pool
  // The routing knobs below are off by default, so a pool of one behaves exactly as the single VM always did (every job
  // with minFrames or more goes remote and queues). With several VMs, 300 / 3 / 900 works well.
  localUnderFrames: 0, // fewer missing frames than this go to the pool only if a VM is idle right now; else render locally
  slotsPerVm: 1, // renders a VM runs at once (each with all cores); 3 keeps a 64-core VM busy when jobs are small re-renders
  longQueue: 3, // jobs ahead on the best VM that count as a long queue (logged)
  localFasterUnderFrames: 0, // with a long queue, a job this small renders locally instead (the Mac is clearly faster)
  maxWaitMinutes: 240, // waiting for a VM's render lock longer than this fails the job loudly (then local)
  lingerMinutes: 0, // keep the VM up this long after the last job (0: deallocate at once)
  timeoutMinutes: 90, // the render itself, counted from when this job holds the VM's lock (queue time not included)
  transfer: "x264", // "x264": lossless x264 RGB on the wire (about 5x smaller, same pixels); "ffv1": the cache files as they are
  streams: 6, // parallel rsync downloads
  unpackJobs: 3, // parallel x264 -> FFV1 re-packs on this Mac (niced)
  pricePerHour: null, // USD, for the per-film cost line
  // what a chunks-only render needs; the film folder and files it imports from elsewhere are added per film
  upload: ["toolkits/pixel-space", "channels", "package.json", "package-lock.json"],
  exclude: ["out/", "node_modules/", ".cache/", "*.wav", "*.mp3", "*.m4a", "*.mp4", "*.mov", "*.mkv", ".DS_Store"],
};

/**
 * remote.json plus per-machine overrides from the environment, so each machine (the Mac, Devin's cloud machine) keeps its
 * own firewall rule and key: PIXEL_RENDER_NSG_RULE (default "ssh-from-mac"), PIXEL_RENDER_SSH_KEY (a path), or
 * PIXEL_RENDER_SSH_KEY_B64 (the private key itself, written to a 0600 file in a private temp folder for this process).
 */
export function remoteConfig() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(CONF_FILE, "utf8")); } catch {}
  const conf = { ...DEFAULTS, ...c };
  if (process.env.PIXEL_RENDER_NSG_RULE) conf.nsgRule = process.env.PIXEL_RENDER_NSG_RULE;
  if (process.env.PIXEL_RENDER_SSH_KEY) conf.key = process.env.PIXEL_RENDER_SSH_KEY;
  conf.key = conf.key.replace(/^~(?=\/)/, os.homedir());
  if (process.env.PIXEL_RENDER_SSH_KEY_B64) conf.key = keyFromB64(process.env.PIXEL_RENDER_SSH_KEY_B64);
  conf.knownHosts = `${conf.key}.known_hosts`;
  conf.pool = Array.isArray(conf.vms) && conf.vms.length ? [...conf.vms] : [conf.vm];
  conf.vm = conf.pool[0];
  return conf;
}

/**
 * The folder on the render machine a film is uploaded to and rendered in: one folder per film, for every job (the Mac's
 * too) and on every pool VM, so one job's mirror upload (rsync --delete on the shared toolkit folders) can never swap code
 * under another job's queued render. With one shared folder, a film queued behind others found the toolkit changed by
 * later uploads, the VM's cache keys no longer matched the plan ("32 of 32 names are not in this plan"), it rendered 0
 * frames and the pack failed (2026-11-14). The npm dependency lives once in ~/deps, so a folder per film costs only the
 * upload. PIXEL_RENDER_REMOTE_ROOT overrides.
 */
export function remoteRootFor(conf, slug, env = process.env) {
  const safe = (x) => String(x).replace(/[^A-Za-z0-9._-]/g, "-");
  if (env.PIXEL_RENDER_REMOTE_ROOT) return safe(env.PIXEL_RENDER_REMOTE_ROOT);
  return `${conf.remoteRoot}-${safe(slug)}`;
}

/** The config with `vm` set to one pool member and that VM's own settings (price, NSG); every per-VM call takes one. */
export const vmConf = (conf, name) => ({ ...conf, ...(conf.vmSettings?.[name] || {}), vm: name });

/**
 * Pay-as-you-go Linux prices, USD an hour (Azure retail price API, prices.azure.com, read 2026-11-14), for the per-film cost
 * line (remote.json vmSettings[vm].pricePerHour). Keyed "<size>@<region>"; render-remote.mjs create prints the vmSettings line from it.
 */
export const PRICES = {
  "Standard_EC64as_v5@northeurope": 4.064,
  "Standard_D64as_v5@northeurope": 3.072,
  "Standard_D64ads_v5@northeurope": 3.68,
  "Standard_EC64as_v5@germanywestcentral": 4.384,
  "Standard_EC64as_v5@italynorth": 4.384,
  "Standard_EC64as_v5@eastus": 3.616,
};

/** "name[@region][:size]" -> { name, location, size }; size may drop its "Standard_" prefix. */
export function parseVmSpec(sp, defaults) {
  const m = String(sp).match(/^([A-Za-z0-9][A-Za-z0-9-]*)(?:@([a-z0-9]+))?(?::([A-Za-z0-9_]+))?$/);
  if (!m) throw new Error(`bad VM spec "${sp}" (want name[@region][:size], e.g. whyarcade-render-2@northeurope:Standard_D64as_v5)`);
  const size = m[3] ? (/^Standard_/i.test(m[3]) ? m[3] : `Standard_${m[3]}`) : defaults.size;
  return { name: m[1], location: m[2] || defaults.location, size };
}

/** Confidential sizes (DC/EC) need the CVM image and security type; every other size gets Trusted Launch. */
export const confidentialSize = (size) => /^Standard_(DC|EC)\d/i.test(size);

let b64Key = null;
function keyFromB64(b64) {
  if (b64Key && fs.existsSync(b64Key)) return b64Key;
  const dir = path.join(os.homedir(), ".ssh", "whyarcade-render-env");
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const body = Buffer.from(b64.trim(), "base64").toString("utf8");
  const file = path.join(dir, `key-${crypto.createHash("sha256").update(body).digest("hex").slice(0, 12)}`);
  if (!fs.existsSync(file)) fs.writeFileSync(file, body.endsWith("\n") ? body : body + "\n", { mode: 0o600 });
  fs.chmodSync(file, 0o600);
  return (b64Key = file);
}

export function remoteEnabled() {
  return process.env.PIXEL_RENDER_REMOTE !== "0" && remoteConfig().enabled === true;
}

const log = (m) => console.log(`remote render: ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- az (the CLI sometimes dies in its own threads; retry) ----
// Azure login without a person: with AZURE_CLIENT_ID, AZURE_CLIENT_SECRET and AZURE_TENANT_ID set and no az session, log in
// as that service principal (the secret goes through the environment, never the command line), then select the subscription.
// --allow-no-subscriptions: Devin's principal holds a role on the render group only, so it cannot list the subscription;
// every az call below passes --subscription explicitly, which works with the group-scoped role.
let azReady = false;
function ensureAzLogin(conf) {
  if (azReady) return;
  if (spawnSync("az", ["account", "show", "-o", "none"], { encoding: "utf8" }).status !== 0) {
    const { AZURE_CLIENT_ID: id, AZURE_CLIENT_SECRET: secret, AZURE_TENANT_ID: tenant } = process.env;
    if (!id || !secret || !tenant) throw new Error("az is not logged in (run az login, or set AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, AZURE_TENANT_ID)");
    const r = spawnSync("sh", ["-c", 'az login --service-principal --username "$AZURE_CLIENT_ID" --password="$AZURE_CLIENT_SECRET" --tenant "$AZURE_TENANT_ID" --allow-no-subscriptions -o none'], { encoding: "utf8", env: process.env });
    if (r.status !== 0) throw new Error(`az login --service-principal failed: ${(r.stderr || "").split("\n").filter((l) => /ERROR/.test(l)).join(" ").slice(0, 300)}`);
    const sub = process.env.AZURE_SUBSCRIPTION_ID || conf.subscription;
    if (sub) spawnSync("az", ["account", "set", "--subscription", sub], { encoding: "utf8" });
    log("logged in to Azure as the service principal");
  }
  azReady = true;
}

function az(conf, argv, { json = true, tries = 4 } = {}) {
  ensureAzLogin(conf);
  const full = [...argv, ...(conf.subscription ? ["--subscription", conf.subscription] : []), "-o", json ? "json" : "tsv"];
  let last = "";
  for (let i = 0; i < tries; i++) {
    const r = spawnSync("az", full, { encoding: "utf8", maxBuffer: 1 << 26 });
    if (r.status === 0) return json ? (r.stdout.trim() ? JSON.parse(r.stdout) : null) : r.stdout.trim();
    last = (r.stderr || "").split("\n").filter((l) => /ERROR|Error/.test(l)).slice(-2).join(" ") || r.stderr?.slice(-300);
    spawnSync("sleep", ["3"]);
  }
  throw new Error(`az ${argv.slice(0, 3).join(" ")} failed: ${last}`);
}

export function powerState(conf = remoteConfig()) {
  return az(conf, ["vm", "get-instance-view", "-g", conf.resourceGroup, "-n", conf.vm, "--query", "instanceView.statuses[?starts_with(code,'PowerState/')].code | [0]"], { json: false });
}

const POWER = { "VM running": "running", "VM deallocated": "deallocated", "VM deallocating": "deallocating", "VM starting": "starting", "VM stopped": "stopped", "VM stopping": "stopping" };
/**
 * Every VM of the resource group in one az call: existence, power, public IP, tags. Pool members that don't exist yet
 * are simply absent. Cached in $TMPDIR (vms.json): reused for 20 s, and as a fallback for 5 min if az fails.
 */
export function listVms(conf = remoteConfig(), { fresh = false } = {}) {
  const cache = stateFile("vms.json");
  let c = null;
  try { c = JSON.parse(fs.readFileSync(cache, "utf8")); } catch {}
  if (!fresh && c && Date.now() - c.t < 20e3) return c.vms;
  try {
    const rows = az(conf, ["vm", "list", "-g", conf.resourceGroup, "-d", "--query", "[].{name:name,power:powerState,ip:publicIps,tags:tags,size:hardwareProfile.vmSize}"]) || [];
    const vms = {};
    for (const r of rows) vms[r.name] = { name: r.name, power: POWER[r.power] || String(r.power || "unknown").replace(/^VM /, ""), ip: r.ip || null, parity: r.tags?.parity || null, size: r.size };
    fs.writeFileSync(cache, JSON.stringify({ t: Date.now(), vms }));
    for (const v of Object.values(vms)) if (v.ip) fs.writeFileSync(stateFile(`ip-${v.name}.json`), JSON.stringify({ vm: v.name, ip: v.ip }));
    return vms;
  } catch (e) {
    if (c && Date.now() - c.t < 5 * 60e3) return c.vms;
    throw e;
  }
}

function vmIp(conf) {
  const st = stateFile(`ip-${conf.vm}.json`);
  try { const s = JSON.parse(fs.readFileSync(st, "utf8")); if (s.vm === conf.vm && s.ip) return s.ip; } catch {}
  const ip = az(conf, ["vm", "list-ip-addresses", "-g", conf.resourceGroup, "-n", conf.vm, "--query", "[0].virtualMachine.network.publicIpAddresses[0].ipAddress"], { json: false });
  if (!ip) throw new Error(`${conf.vm} has no public IP`);
  fs.writeFileSync(st, JSON.stringify({ vm: conf.vm, ip }));
  return ip;
}

/** Start the VM (if needed) and wait until SSH answers. */
export async function ensureRunning(conf = remoteConfig()) {
  const t0 = Date.now();
  for (;;) {
    const s = powerState(conf);
    if (s === "PowerState/running") break;
    if (s === "PowerState/deallocated" || s === "PowerState/stopped") {
      log(`starting ${conf.vm} (${s.split("/")[1]})`);
      az(conf, ["vm", "start", "-g", conf.resourceGroup, "-n", conf.vm, "--no-wait"], { json: false });
    }
    if (Date.now() - t0 > 10 * 60e3) throw new Error(`${conf.vm} did not reach running in 10 min (last ${s})`);
    await sleep(10e3);
  }
  await ensureNsg(conf);
  const ip = vmIp(conf);
  for (let i = 0; ; i++) {
    const r = spawnSync("ssh", [...sshOpts(conf), "-o", "ConnectTimeout=8", `${conf.user}@${ip}`, "true"], { encoding: "utf8" });
    if (r.status === 0) break;
    if (i > 30) throw new Error(`ssh to ${ip} failed: ${r.stderr.trim()}`);
    await sleep(5e3);
  }
  return { ip, startS: (Date.now() - t0) / 1000 };
}

// Placeholder prefixes (TEST-NET-1, used when a rule is created before any machine has connected) are dropped first.
const NSG_PLACEHOLDER = /^192\.0\.2\./;
/** The source prefixes a rule allows now, as plain "a.b.c.d/32" strings. */
/**
 * The NSG guarding a VM, read from its NIC (VMs in other regions have their own regional NSG, with the same rule names).
 * Cached in $TMPDIR per VM; vmSettings[vm].nsg or conf.nsg if the NIC can't be read.
 */
function vmNsg(conf) {
  const st = stateFile(`nsg-${conf.vm}.json`);
  try { const s = JSON.parse(fs.readFileSync(st, "utf8")); if (s.nsg) return s.nsg; } catch {}
  try {
    const nic = az(conf, ["vm", "show", "-g", conf.resourceGroup, "-n", conf.vm, "--query", "networkProfile.networkInterfaces[0].id"], { json: false, tries: 2 });
    const id = az(conf, ["network", "nic", "show", "--ids", nic, "--query", "networkSecurityGroup.id"], { json: false, tries: 2 });
    const nsg = id.split("/").pop();
    if (nsg) { fs.writeFileSync(st, JSON.stringify({ vm: conf.vm, nsg })); return nsg; }
  } catch {}
  return conf.nsg;
}

function nsgPrefixes(conf) {
  const r = az(conf, ["network", "nsg", "rule", "show", "-g", conf.resourceGroup, "--nsg-name", conf.nsg, "-n", conf.nsgRule, "--query", "{one:sourceAddressPrefix,many:sourceAddressPrefixes}"]);
  return [...new Set([r?.one, ...(r?.many || [])].filter((p) => p && p !== "*").map((p) => (p.includes("/") ? p : `${p}/32`)))];
}
/** The new prefix list with `mine` added: placeholders dropped, at most `max` entries, `mine` always kept. */
export function mergePrefixes(cur, mine, max = 16) {
  const keep = cur.filter((p) => p !== mine && !NSG_PLACEHOLDER.test(p));
  return [mine, ...keep.slice(-(max - 1))];
}
/**
 * Make sure the SSH rule admits this machine's current public IP. Additive: several machines (the Mac, many Devin
 * sessions on separate VMs) share one rule, so an IP is added to the rule's list, never put in place of the others,
 * which would cut their next SSH or rsync connection. Read-modify-write can race between machines, so the write is
 * re-read and retried until this IP is in the list. Capped at PIXEL_RENDER_NSG_MAX entries (default 16); SSH still
 * needs the key, the list only narrows who can knock.
 */
export async function ensureNsg(conf = remoteConfig()) {
  conf = { ...conf, nsg: vmNsg(conf) };
  let mine = null;
  try {
    const res = await fetch("https://api.ipify.org", { signal: AbortSignal.timeout(8000) });
    mine = (await res.text()).trim();
  } catch {}
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(mine || "")) return;
  mine = `${mine}/32`;
  const max = Math.max(2, Number(process.env.PIXEL_RENDER_NSG_MAX) || 16);
  for (let attempt = 0; attempt < 5; attempt++) {
    const cur = nsgPrefixes(conf);
    if (cur.includes(mine)) {
      if (attempt) await sleep(10e3); // a write just landed; give the NSG a moment to apply it
      return;
    }
    const next = mergePrefixes(cur, mine, max);
    log(`SSH rule ${conf.nsgRule}: adding ${mine} (${cur.length} -> ${next.length} source IPs)`);
    try {
      az(conf, ["network", "nsg", "rule", "update", "-g", conf.resourceGroup, "--nsg-name", conf.nsg, "-n", conf.nsgRule, "--source-address-prefixes", ...next], { json: false });
    } catch (e) {
      log(`SSH rule update failed (${String(e.message || e).split("\n")[0]}); retrying`);
    }
    // another machine may have written at the same moment; wait a spread-out moment and check again
    await sleep(3e3 + (process.pid % 7) * 1e3 + attempt * 2e3);
  }
  log(`SSH rule ${conf.nsgRule}: could not confirm ${mine} after 5 tries; continuing (ssh retries for 2.5 min)`);
}

export function deallocate(conf = remoteConfig(), why = "") {
  const s = powerState(conf);
  if (/deallocat/.test(s)) return s;
  log(`deallocating ${conf.vm}${why ? ` (${why})` : ""}`);
  az(conf, ["vm", "deallocate", "-g", conf.resourceGroup, "-n", conf.vm, "--no-wait"], { json: false });
  for (let i = 0; i < 30; i++) {
    const t = powerState(conf);
    if (/deallocat/.test(t)) return t;
    spawnSync("sleep", ["5"]);
  }
  return powerState(conf);
}

// ---- jobs: one pid file per film per VM ($TMPDIR/pixel-space-remote/vmjobs/<vm>/<pid>); a mutex per VM around start/stop ----
// (Files directly in jobs/ are the single-VM layout of earlier versions; they count as jobs on the first pool VM.)
const STATE = path.join(os.tmpdir(), "pixel-space-remote");
const stateFile = (n) => { fs.mkdirSync(path.join(STATE, "jobs"), { recursive: true }); return path.join(STATE, n); };
const jobsDir = (vm) => { const d = path.join(STATE, "vmjobs", vm); fs.mkdirSync(d, { recursive: true }); return d; };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };

async function withMutex(fn, vm = "pool") {
  const lock = stateFile(`lock-${vm}`);
  for (let waited = 0; ; waited++) {
    try {
      fs.mkdirSync(lock);
      fs.writeFileSync(path.join(lock, "pid"), String(process.pid));
      break;
    } catch {
      let pid = 0;
      try { pid = Number(fs.readFileSync(path.join(lock, "pid"), "utf8")); } catch {}
      if ((pid && !alive(pid)) || (!pid && waited > 10)) fs.rmSync(lock, { recursive: true, force: true });
      await sleep(1000);
    }
  }
  try { return await fn(); } finally { fs.rmSync(lock, { recursive: true, force: true }); }
}

// A job is live while its file is fresh (the job touches it every 20 s) or its pid answers. Both, because a process in a
// sandbox may not see other users' or sessions' pids (kill(pid, 0) fails), and a pid alone can be reused.
const HEARTBEAT_MS = 20e3, STALE_MS = 120e3;
const jobFile = (vm, pid) => path.join(jobsDir(vm), String(pid));
const fresh = (f) => { try { return Date.now() - fs.statSync(f).mtimeMs < STALE_MS; } catch { return false; } };

/** This machine's live jobs on one VM (pids). */
export function liveJobs(vm = remoteConfig().vm) {
  const out = [];
  const scan = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!f.isFile()) continue;
      const pid = Number(f.name), file = path.join(dir, f.name);
      if (pid && (fresh(file) || alive(pid))) out.push(pid);
      else fs.rmSync(file, { force: true });
    }
  };
  scan(jobsDir(vm));
  if (vm === remoteConfig().pool[0]) scan(stateFile("jobs"));
  return out;
}

/**
 * A job that brings the key in the environment is one of many parallel sessions on other machines. It cannot see their
 * jobs, so it never deallocates the VM: the VM's own idle reaper does that after 30 idle minutes.
 */
export const sharedVm = (env = process.env) => !!env.PIXEL_RENDER_SSH_KEY_B64;

// The VM side of the queue. Jobs waiting for a VM's render lock are counted from its processes, so clients of every version
// count: a `flock 9` (this version, waiting until it holds the lock) or an older `flock <lock> node render.mjs ...` that
// has no child yet. (flock wakes waiters in no fixed order, so "jobs ahead" is a load measure, not a position.) A client
// that has just picked a VM leaves a reservation /dev/shm/whyarcade-queue/res-<client>-<pid>, counted for 2 minutes, so
// two clients probing at the same moment don't both see an idle VM; the probe clears old reservations.
const QUEUE_DIR = "/dev/shm/whyarcade-queue";
// A VM runs up to `slotsPerVm` renders at once (remote.json; 1 = the old one-at-a-time). Slot 0 is the original lock file,
// so clients of older versions (which block on that one file) still share the slots correctly.
export const slotLocks = (n = 1) => Array.from({ length: Math.max(1, n | 0) }, (_, i) => `/dev/shm/whyarcade-render.lock${i ? "." + i : ""}`);
// Waiting jobs are counted from their queue files (every client version writes one while it waits; its pid must be alive).
const probeCmd = (slots = 1) => `mkdir -p ${QUEUE_DIR}; r=0; for f in ${QUEUE_DIR}/res-*; do [ -e "$f" ] || continue; ` +
  `if [ $(( $(date +%s) - $(stat -c %Y "$f") )) -lt 120 ]; then r=$((r+1)); else rm -f "$f"; fi; done; ` +
  `find ${QUEUE_DIR} -type f ! -name 'res-*' -mmin +720 -delete 2>/dev/null; ` +
  `q=0; for f in ${QUEUE_DIR}/*; do case "$(basename "$f")" in res-*|'*') continue ;; esac; p=$(cat "$f" 2>/dev/null); ` +
  `[ -n "$p" ] && kill -0 "$p" 2>/dev/null && q=$((q+1)); done; ` +
  `fr=0; for s in ${slotLocks(slots).join(" ")}; do flock -n "$s" true 2>/dev/null && fr=$((fr+1)); done; ` +
  `if [ $fr -gt 0 ]; then l=free; else l=held; fi; ` +
  `if pgrep -f '[f]fmpeg -v error|[r]sync --server' >/dev/null; then x=yes; else x=no; fi; echo "PROBE lock=$l queued=$q reserved=$r transfer=$x free=$fr"`;
export const clientId = () => `${crypto.createHash("sha256").update(os.hostname()).digest("hex").slice(0, 8)}-${process.pid}`;

/** Parse the probe line. */
export function parseProbe(out) {
  const m = String(out || "").match(/PROBE lock=(free|held) queued=(\d+) reserved=(\d+)(?: transfer=(yes|no))?(?: free=(\d+))?/);
  if (!m) return null;
  const r = { lockHeld: m[1] === "held", queued: Number(m[2]) + Number(m[3]), transfer: m[4] === "yes" };
  if (m[5] != null) r.freeSlots = Number(m[5]); // with slots, "held" means every slot is busy
  return r;
}

function probeVm(conf, ip) {
  return new Promise((resolve) => {
    const p = spawn("ssh", [...sshOpts(conf), "-o", "ConnectTimeout=8", `${conf.user}@${ip}`, probeCmd(conf.slotsPerVm)], { stdio: ["ignore", "pipe", "ignore"] });
    let out = "";
    const t = setTimeout(() => p.kill("SIGTERM"), 20e3);
    p.stdout.on("data", (d) => (out += d));
    p.on("close", () => { clearTimeout(t); resolve(parseProbe(out)); });
    p.on("error", () => { clearTimeout(t); resolve(null); });
  });
}

/** Every pool VM's state: exists, parity, power, and (running ones, over SSH) its lock and queue. */
export async function poolStates(conf = remoteConfig(), { fresh = true } = {}) {
  const vms = listVms(conf, { fresh });
  return Promise.all(conf.pool.map(async (name) => {
    const v = vms[name];
    if (!v) return { name, exists: false };
    // a pool of one is the single VM it always was (proved before remote.json was enabled): no tag needed
    const st = { name, exists: true, power: v.power, ip: v.ip, parityOk: conf.pool.length === 1 || /^ok/.test(v.parity || ""), parity: v.parity };
    if (v.power === "running" && v.ip) Object.assign(st, (await probeVm(vmConf(conf, name), v.ip)) || { unreachable: true });
    return st;
  }));
}

/**
 * Choose a VM for a job (pure: tested in remote.test.mjs). Only VMs that exist and (with requireParity) carry the parity
 * tag count. In order:
 *   "idle"  a running VM whose lock is free and nobody waits (several: spread by `spread`, e.g. the pid);
 *   "start" a VM that is starting (someone else started it), else a deallocated or stopped one;
 *   "queue" the running VM with the fewest jobs ahead (lock holder + waiting), ties by pool order;
 *   last, a VM that is deallocating ("start": it is started again) or a running VM the probe could not reach ("queue",
 *   ahead unknown: sshd turns connections away under many sessions, and the job's own ssh calls retry).
 * Returns { name, tier, ahead } or null (no usable VM).
 */
export function pickVm(states, { spread = 0, requireParity = true } = {}) {
  const ok = states.filter((s) => s.exists && (!requireParity || s.parityOk));
  const up = ok.filter((s) => s.power === "running" && !s.unreachable && s.lockHeld != null);
  const ahead = (s) => (s.lockHeld ? 1 : 0) + (s.queued || 0);
  const idle = up.filter((s) => ahead(s) === 0);
  if (idle.length) { const s = idle[Math.abs(spread) % idle.length]; return { name: s.name, tier: "idle", ahead: 0 }; }
  const starting = ok.find((s) => s.power === "starting");
  if (starting) return { name: starting.name, tier: "start", ahead: 0 };
  const off = ok.find((s) => s.power === "deallocated" || s.power === "stopped");
  if (off) return { name: off.name, tier: "start", ahead: 0 };
  if (up.length) {
    const best = [...up].sort((a, b) => ahead(a) - ahead(b))[0];
    return { name: best.name, tier: "queue", ahead: ahead(best) };
  }
  const deallocating = ok.find((s) => s.power === "deallocating" || s.power === "stopping");
  if (deallocating) return { name: deallocating.name, tier: "start", ahead: 0 };
  const unreachable = ok.find((s) => s.power === "running");
  if (unreachable) return { name: unreachable.name, tier: "queue", ahead: 0, unreachable: true };
  return null;
}

/**
 * Local or pool for a job of `frames` missing frames, given the pick (pure: tested). minFrames is a hard floor;
 * under localUnderFrames the job goes to the pool only when a VM is idle right now; with a long queue (longQueue jobs
 * ahead) a job under localFasterUnderFrames renders locally, bigger ones still queue (logged).
 */
export function routeJob(frames, pick, conf) {
  if (frames < (conf.minFrames ?? 1)) return { remote: false, why: `${frames} missing frames, under minFrames ${conf.minFrames}` };
  if (!pick) return { remote: false, why: "no pool VM is available (none exists with the parity tag)" };
  if (frames < (conf.localUnderFrames ?? 0) && pick.tier !== "idle") return { remote: false, why: `${frames} missing frames, under localUnderFrames ${conf.localUnderFrames}, and no VM is idle (${pick.name}: ${pick.tier}${pick.ahead ? `, ${pick.ahead} ahead` : ""})` };
  if (pick.tier === "queue" && pick.ahead >= (conf.longQueue ?? 3)) {
    if (frames < (conf.localFasterUnderFrames ?? 0)) return { remote: false, why: `long queue (${pick.ahead} jobs ahead on ${pick.name}) and only ${frames} frames: local is clearly faster` };
    return { remote: true, long: true, why: `long queue: ${pick.ahead} jobs ahead on ${pick.name}; queueing anyway (${frames} frames)` };
  }
  return { remote: true, why: `${pick.name}: ${pick.tier}${pick.ahead ? `, ${pick.ahead} ahead` : ""}` };
}

/**
 * Is a render, a queued job, an ffmpeg pack or an rsync transfer running on the VM right now? Only a clear "idle" answer
 * counts as idle: an unreachable VM (sshd turning connections away under many sessions) counts as busy.
 */
function vmBusy(conf) {
  try {
    if (powerState(conf) !== "PowerState/running") return false;
    const r = spawnSync("ssh", [...sshOpts(conf), "-o", "ConnectTimeout=20", `${conf.user}@${vmIp(conf)}`, `pgrep -f '[r]ender/render.mjs|[f]fmpeg -v error|[r]sync --server' >/dev/null && echo busy || { ${probeCmd(conf.slotsPerVm)}; }`], { encoding: "utf8", timeout: 60e3 });
    if (r.stdout.trim() === "busy") return true;
    const p = parseProbe(r.stdout);
    return !p || p.lockHeld || p.queued > 0;
  } catch { return true; }
}

async function releaseVm(conf, why) {
  await withMutex(async () => {
    fs.rmSync(jobFile(conf.vm, process.pid), { force: true });
    const others = liveJobs(conf.vm);
    if (others.length) log(`${conf.vm} stays up for ${others.length} other job(s) of this machine`);
    else if (sharedVm()) log(`${conf.vm} is shared with other sessions; leaving it to its idle reaper`);
    else if (conf.lingerMinutes > 0) log(`${conf.vm} stays up ${conf.lingerMinutes} min for a next film, then the watchdog deallocates it`);
    else if (vmBusy(conf)) log(`${conf.vm} still busy with a job this machine does not see; it deallocates itself when idle (idle reaper, 06:00 UTC backstop)`);
    else deallocate(conf, why);
  }, conf.vm);
}

// ---- ssh / rsync ----
function sshOpts(conf) {
  return ["-i", conf.key, "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=accept-new", "-o", `UserKnownHostsFile=${conf.knownHosts}`, "-o", "ServerAliveInterval=30", "-o", "ServerAliveCountMax=6"];
}

/**
 * sshd turns new connections away when many arrive at once (MaxStartups; 15 sessions share this VM), and the client sees
 * "Connection reset" or "kex_exchange_identification" with exit 255 before anything has run. That is safe to try again.
 */
export const connectionRefused = (cmd, message, { out = "", ms = 0 } = {}) =>
  (cmd === "ssh" || cmd === "rsync") && / exited 255: /.test(message) &&
  /kex_exchange_identification|Connection reset by|Connection closed by|Connection refused|Connection timed out|banner exchange/i.test(message) &&
  (cmd === "rsync" || (!out && ms < 60e3));

async function runStream(cmd, argv, opts = {}) {
  for (let attempt = 0; ; attempt++) {
    const t0 = Date.now(), seen = { out: "" };
    try {
      return await runOnce(cmd, argv, opts, seen);
    } catch (e) {
      if (attempt >= 8 || !connectionRefused(cmd, String(e.message || e), { out: seen.out, ms: Date.now() - t0 })) throw e;
      const wait = 4e3 + (process.pid % 7) * 1e3 + attempt * 4e3;
      log(`${cmd}: the VM turned the connection away (${String(e.message).split(": ").pop().slice(0, 80)}); trying again in ${Math.round(wait / 1e3)} s`);
      await sleep(wait);
    }
  }
}

function runOnce(cmd, argv, { input = null, prefix = "  [vm] ", timeoutMs = 0, quiet = false, cwd = ROOT, onLine = null, onSpawn = null } = {}, seen = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, argv, { cwd, stdio: [input == null ? "ignore" : "pipe", "pipe", "pipe"] });
    if (onSpawn) onSpawn(p, reject);
    let out = "", err = "", buf = "", lbuf = "";
    const timer = timeoutMs ? setTimeout(() => { p.kill("SIGTERM"); reject(new Error(`${cmd} timed out after ${timeoutMs / 60e3} min`)); }, timeoutMs) : null;
    p.stdout.on("data", (d) => {
      out += d;
      seen.out = out;
      if (onLine) { lbuf += d; const ls = lbuf.split("\n"); lbuf = ls.pop(); for (const l of ls) onLine(l); }
      if (quiet) return;
      buf += d;
      const lines = buf.split("\n");
      buf = lines.pop();
      for (const l of lines) if (l.trim()) console.log(prefix + l);
    });
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => {
      if (timer) clearTimeout(timer);
      if (!quiet && buf.trim()) console.log(prefix + buf);
      code === 0 ? resolve(out) : reject(new Error(`${cmd} exited ${code}: ${err.trim().split("\n").slice(-3).join(" | ")}`));
    });
    if (input != null) p.stdin.end(input);
  });
}

export function ssh(conf, ip, command, opts = {}) {
  return runStream("ssh", [...sshOpts(conf), `${conf.user}@${ip}`, command], opts);
}

const rshArg = (conf) => `ssh ${sshOpts(conf).map((a) => (/\s/.test(a) ? `'${a}'` : a)).join(" ")}`;

// Relative module references (static and dynamic imports, re-exports, new URL(..., import.meta.url) data files).
const REF_RES = [
  /(?:from|import)\s+["'](\.\.?\/[^"']+)["']/g,
  /import\s*\(\s*["'](\.\.?\/[^"']+)["']\s*\)/g,
  /new\s+URL\(\s*["'](\.\.?\/[^"']+)["']\s*,\s*import\.meta\.url/g,
];
function closure(roots) {
  const seen = new Set(roots), queue = [...roots];
  while (queue.length) {
    const f = queue.shift();
    if (!/\.(m?js|cjs)$/.test(f) || !fs.existsSync(f)) continue;
    const src = fs.readFileSync(f, "utf8");
    for (const re of REF_RES) for (const m of src.matchAll(re)) {
      const d = path.resolve(path.dirname(f), m[1].split(/[?#]/)[0]);
      if (!seen.has(d) && fs.existsSync(d) && fs.statSync(d).isFile()) { seen.add(d); queue.push(d); }
    }
  }
  return [...seen];
}

/**
 * Repo-relative paths a chunks-only render of this film needs: conf.upload (the toolkit, channels, package.json), the
 * film folder, and every file outside those that the film or the render code reaches through relative imports
 * (e.g. skills/voiceover/scripts/parse-script.mjs from render/draft-timing.mjs), plus the overlay fonts.
 */
export function uploadSet(filmDir, conf = remoteConfig(), fonts = []) {
  const rel = (p) => path.relative(ROOT, p);
  const film = rel(filmDir);
  const roots = [...conf.upload, film];
  const covered = (r) => roots.some((x) => r === x || r.startsWith(x + "/"));
  const jsFiles = [];
  const walk = (d) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== "out" && e.name !== "node_modules") walk(p); } else if (/\.m?js$/.test(e.name)) jsFiles.push(p); } };
  walk(filmDir);
  for (const d of ["render", "runtime", "kit"]) walk(path.join(ROOT, "toolkits/pixel-space", d));
  jsFiles.push(path.join(ROOT, "toolkits/pixel-space/tools/parity.mjs"));
  const extra = new Set();
  for (const f of [...closure(jsFiles), ...fonts]) { const r = rel(path.resolve(f)); if (!r.startsWith("..") && !covered(r)) extra.add(r); }
  return [...roots, ...[...extra].sort()];
}

/**
 * Upload. Each directory is mirrored on its own (rsync --delete inside that directory only, so a stale .js cannot change a
 * cache key); single files go without --delete. Never `-R --delete` over several roots: macOS's openrsync then deletes
 * sibling folders under the implied parents (other films being rendered on the VM at the same time).
 */
export async function syncUp(conf, ip, filmDir, fonts = []) {
  const set = uploadSet(filmDir, conf, fonts);
  const isDir = (p) => fs.statSync(path.join(ROOT, p)).isDirectory();
  const dirs = set.filter(isDir), files = set.filter((p) => !isDir(p));
  const q = (x) => `'${x.replace(/'/g, "'\\''")}'`;
  await ssh(conf, ip, `mkdir -p ~/${conf.remoteRoot} && cd ~/${conf.remoteRoot} && mkdir -p ${dirs.map(q).join(" ")}`, { quiet: true });
  const ex = conf.exclude.map((x) => `--exclude=${x}`);
  const dest = (p) => `${conf.user}@${ip}:${conf.remoteRoot}/${p}`;
  const jobs = dirs.map((d) => ["-a", "-z", "--delete", "-e", rshArg(conf), ...ex, `./${d}/`, dest(d) + "/"]);
  if (files.length) jobs.push(["-a", "-z", "-R", "-e", rshArg(conf), ...files.map((p) => `./${p}`), dest("")]);
  await Promise.all(jobs.map((argv) => runStream("rsync", argv, { quiet: true, timeoutMs: 15 * 60e3 }))).catch((e) => { throw new Error(`upload: ${e.message}`); });
  return set;
}

// The one npm package the render path loads is @napi-rs/canvas (the overlay compositor); the VM gets exactly the version
// installed here, in ~/deps (the repo's lockfile is not needed for a render).
export const canvasVersion = () => JSON.parse(fs.readFileSync(path.join(ROOT, "node_modules/@napi-rs/canvas/package.json"), "utf8")).version;
export const depsCommand = (v = canvasVersion()) =>
  `{ [ "$(cat ~/deps/.canvas 2>/dev/null)" = "${v}" ] || { echo "installing @napi-rs/canvas@${v}"; mkdir -p ~/deps && cd ~/deps && ` +
  `echo '{"private":true,"dependencies":{"@napi-rs/canvas":"${v}"}}' > package.json && npm install --no-audit --no-fund --loglevel=error >/dev/null && echo ${v} > .canvas && cd - >/dev/null; }; } && ` +
  `ln -sfn ~/deps/node_modules node_modules`;

/**
 * Fill the missing chunks of a planned film on the render machine. loaded: loadFilm(); P: plan(). Returns a report;
 * throws on any failure (render.mjs then renders locally whatever is still missing).
 */
export async function fillRemote(loaded, P, { chunk = 150 } = {}) {
  const pool = remoteConfig();
  const missing = P.chunks.filter((c) => !c.cached);
  const frames = missing.reduce((n, c) => n + c.f1 - c.f0, 0);
  if (!missing.length) return null;
  if (frames < pool.minFrames) { log(`${frames} missing frames, under minFrames ${pool.minFrames}: local`); return null; }
  const filmRel = path.relative(ROOT, loaded.dir);
  if (filmRel.startsWith("..")) throw new Error(`film ${loaded.dir} is outside the repo`);
  const T0 = Date.now();
  // pick a VM: a short pid-based spread first, so clients starting together don't probe at the same instant
  await sleep((process.pid % 5) * 500);
  let pick = null, route;
  let conf = pool;
  await withMutex(async () => {
    const states = await poolStates(pool);
    pick = pickVm(states, { spread: process.pid, requireParity: pool.requireParity });
    route = routeJob(frames, pick, pool);
    if (!route.remote) return;
    conf = vmConf(pool, pick.name);
    conf.remoteRoot = remoteRootFor(conf, loaded.slug);
    fs.writeFileSync(jobFile(conf.vm, process.pid), loaded.slug);
  });
  if (!route.remote) { log(`${route.why}: rendering locally`); return null; }
  const rep = { film: loaded.slug, vm: conf.vm, pick: pick.tier, aheadAtPick: pick.ahead, chunks: missing.length, frames };
  log(`${missing.length} chunks (${frames} frames) of ${loaded.slug} -> ${conf.vm} (${route.why})`);
  const hb = setInterval(() => { try { const t = new Date(); fs.utimesSync(jobFile(conf.vm, process.pid), t, t); } catch {} }, HEARTBEAT_MS);
  hb.unref();
  // watchdog: deallocates this VM if this process dies without releasing (SIGKILL, crash) or after lingerMinutes
  const wd = spawn(process.execPath, [SELF, "--watchdog", String(process.pid), conf.vm], { detached: true, stdio: "ignore" });
  wd.unref();
  const me = clientId();
  try {
    const started = await withMutex(() => ensureRunning(conf), conf.vm);
    const ip = started.ip;
    rep.startS = +started.startS.toFixed(1);
    // reserve a place in the VM's queue at once, so a client probing in the next 2 minutes sees this job coming
    await ssh(conf, ip, `mkdir -p ${QUEUE_DIR} && touch ${QUEUE_DIR}/res-${me}`, { quiet: true }).catch(() => {});
    const t1 = Date.now();
    const fonts = (loaded.film.overlay?.fonts || []).map((f) => f.path).filter(Boolean);
    await syncUp(conf, ip, loaded.dir, fonts);
    rep.uploadS = +((Date.now() - t1) / 1000).toFixed(1);
    const names = missing.map((c) => path.basename(c.file));
    const shm = `/dev/shm/whyarcade-cache/${loaded.slug}`;
    const q = (s) => `'${s.replace(/'/g, "'\\''")}'`;
    const listFile = `/dev/shm/whyarcade-lists/${loaded.slug}-${process.pid}.txt`;
    // The render waits for the VM's lock (one render at a time, all cores). While waiting, the job's shell pid sits in
    // the VM's queue folder; LOCK-ACQUIRED marks the end of the wait, so the wait and the render are timed apart and only
    // the render counts against timeoutMinutes.
    const qf = `${QUEUE_DIR}/${me}`;
    // if this client goes away (killed, network lost), the VM-side shell, its lock wait and its render go too: a watcher
    // follows the sshd session process and kills the job's process group when it ends
    const watch = 'P=$PPID; ( while kill -0 $P 2>/dev/null; do sleep 5; done; /bin/kill -TERM -- -$$ ) >/dev/null 2>&1 </dev/null &';
    const cmd = watch + " " + [
      "set -e",
      `cd ~/${conf.remoteRoot}`,
      "export PATH=$HOME/node/bin:$PATH",
      "touch /dev/shm/whyarcade-activity",
      depsCommand(),
      // the VM keeps rendered chunks in RAM for 3 hours (a second run of the same film just downloads them); deallocation clears it all
      // (90 minutes when many sessions share the VM: at about ten films an hour, three hours of chunks nearly fill the RAM disk)
      `find /dev/shm/whyarcade-cache -type f -mmin +${sharedVm() ? 90 : 180} -delete 2>/dev/null || true`,
      `mkdir -p ${q(shm)} /dev/shm/whyarcade-lists ${QUEUE_DIR} ${q(filmRel + "/out")}`,
      `[ -L ${q(filmRel + "/out/.cache")} ] || { rm -rf ${q(filmRel + "/out/.cache")}; ln -s ${q(shm)} ${q(filmRel + "/out/.cache")}; }`,
      `cat > ${listFile}`,
      `echo $$ > ${qf}`,
      `rm -f ${QUEUE_DIR}/res-${me}`,
      "echo QUEUE-WAIT",
      // take the first free slot; poll every 3 s (flock -n never blocks, so a free slot is taken whichever one frees)
      `while :; do for s in ${slotLocks(conf.slotsPerVm).join(" ")}; do exec 9>"$s"; if flock -n 9; then break 2; fi; done; sleep 3; done`,
      `rm -f ${qf}`,
      "echo LOCK-ACQUIRED",
      "touch /dev/shm/whyarcade-activity",
      `PIXEL_RENDER_NO_SLOT=1 node toolkits/pixel-space/render/render.mjs ${q(filmRel)} --chunks-only --no-remote --chunk ${chunk} --chunk-list ${listFile} --split ${conf.split} --jobs $(nproc)`,
      "touch /dev/shm/whyarcade-activity",
      `rm -f ${listFile}`,
    ].join(" && ");
    const t2 = Date.now();
    let tLock = null, waitLog = null, renderTimer = null, child = null, fail = null;
    const out = await ssh(conf, ip, cmd, {
      input: names.join("\n") + "\n",
      onSpawn: (c, reject) => {
        child = c; fail = reject;
        clearInterval(waitLog); // a retried connection (sshd turned the first away) spawns again
        waitLog = setInterval(() => {
          const min = (Date.now() - t2) / 60e3;
          if (tLock) return;
          log(`${loaded.slug}: waiting ${min.toFixed(0)} min for ${conf.vm}'s render lock`);
          if (min > conf.maxWaitMinutes) { child.kill("SIGTERM"); fail(new Error(`waited over maxWaitMinutes (${conf.maxWaitMinutes}) for ${conf.vm}`)); }
        }, 5 * 60e3);
      },
      onLine: (l) => {
        if (l.trim() === "LOCK-ACQUIRED" && !tLock) {
          tLock = Date.now();
          renderTimer = setTimeout(() => { child?.kill("SIGTERM"); fail?.(new Error(`render on ${conf.vm} passed timeoutMinutes (${conf.timeoutMinutes})`)); }, conf.timeoutMinutes * 60e3);
          if (tLock - t2 > 5e3) log(`${loaded.slug}: ${conf.vm} is ours after ${((tLock - t2) / 1000).toFixed(0)} s in its queue`);
        }
      },
    }).finally(() => { clearInterval(waitLog); clearTimeout(renderTimer); });
    rep.waitS = +(((tLock ?? Date.now()) - t2) / 1000).toFixed(1);
    rep.renderS = +((Date.now() - (tLock ?? t2)) / 1000).toFixed(1);
    const m = out.match(/CHUNKS-ONLY-REPORT (\{.*\})/);
    if (m) rep.remote = JSON.parse(m[1]);
    // Transfer. The FFV1 chunks are large (about 170 MB per 150 frames at 1080x1920) and the link to the VM is the
    // bottleneck, so the VM re-packs each chunk losslessly as x264 RGB (qp 0: the decoded pixels are bit-identical, about
    // 5x smaller), several rsync streams bring them here, and they are re-packed into FFV1 under the cache's own name
    // (written to a temp name, then renamed: a partial file never shows). transfer: "ffv1" sends the cache files as they are.
    const t3 = Date.now();
    const x264 = conf.transfer !== "ffv1";
    const sfx = x264 ? ".x264.mkv" : "";
    if (x264) {
      const pack = `cd ${q(shm)} && printf '%s\\n' ${names.map(q).join(" ")} | xargs -P 32 -I{} sh -c '[ -f {}.x264.mkv ] || { ffmpeg -v error -y -threads 2 -i {} -c:v libx264rgb -qp 0 -preset veryfast -pix_fmt bgr24 {}.x264.part.mkv && mv {}.x264.part.mkv {}.x264.mkv; }'`;
      await ssh(conf, ip, `touch /dev/shm/whyarcade-activity && ${pack}`, { timeoutMs: 20 * 60e3 }).catch((e) => { throw new Error(`pack: ${e.message}`); });
    }
    fs.mkdirSync(P.cacheDir, { recursive: true });
    const streams = Math.max(1, Math.min(Number(conf.streams || 6), names.length));
    const groups = Array.from({ length: streams }, (_, i) => names.filter((_, k) => k % streams === i));
    await Promise.all(groups.map(async (g, i) => {
      const fl = path.join(STATE, `files-${process.pid}-${i}.txt`);
      fs.writeFileSync(fl, g.map((n) => n + sfx).join("\n") + "\n");
      try {
        await runStream("rsync", ["-a", `--files-from=${fl}`, "-e", rshArg(conf), `${conf.user}@${ip}:${shm}/`, P.cacheDir + "/"], { quiet: true, timeoutMs: 60 * 60e3 });
      } catch (e) { throw new Error(`download: ${e.message}`); } finally { fs.rmSync(fl, { force: true }); }
    }));
    rep.transferBytes = names.reduce((n, nm) => { try { return n + fs.statSync(path.join(P.cacheDir, nm + sfx)).size; } catch { return n; } }, 0);
    if (x264) {
      const t4 = Date.now();
      const todo = names.filter((n) => fs.existsSync(path.join(P.cacheDir, n + sfx)));
      let next = 0;
      const unpack = async () => {
        while (next < todo.length) {
          const n = todo[next++], src = path.join(P.cacheDir, n + sfx), dst = path.join(P.cacheDir, n);
          try {
            await runStream("nice", ["-n", "10", "ffmpeg", "-v", "error", "-y", "-threads", "4", "-i", src, "-vf", `setpts=N/(${loaded.film.fps}*TB)`, "-fps_mode", "passthrough", "-c:v", "ffv1", "-level", "3", "-pix_fmt", "bgr0", `${dst}.part.mkv`], { quiet: true });
            fs.renameSync(`${dst}.part.mkv`, dst);
          } finally { fs.rmSync(src, { force: true }); fs.rmSync(`${dst}.part.mkv`, { force: true }); }
        }
      };
      await Promise.all(Array.from({ length: Math.max(1, Number(conf.unpackJobs || 3)) }, unpack));
      rep.unpackS = +((Date.now() - t4) / 1000).toFixed(1);
    }
    rep.downloadS = +((Date.now() - t3) / 1000).toFixed(1);
    const got = missing.filter((c) => fs.existsSync(c.file));
    rep.filled = got.length;
    rep.bytes = got.reduce((n, c) => n + fs.statSync(c.file).size, 0);
    log(`filled ${got.length}/${missing.length} chunks on ${conf.vm} (${(rep.transferBytes / 1e9).toFixed(2)} GB over the wire): start ${rep.startS}s, upload ${rep.uploadS}s, queue ${rep.waitS}s, render ${rep.renderS}s, download ${rep.downloadS}s${rep.unpackS != null ? ` (unpack ${rep.unpackS}s)` : ""}`);
    if (got.length < missing.length) log(`${missing.length - got.length} chunks did not come back (sources differ between this Mac and the VM?); they render locally`);
    return rep;
  } finally {
    clearInterval(hb);
    await releaseVm(conf, "job done");
    rep.wallS = +((Date.now() - T0) / 1000).toFixed(1);
    if (conf.pricePerHour) rep.vmCostUsd = +((rep.wallS / 3600) * conf.pricePerHour).toFixed(3);
    try {
      fs.mkdirSync(path.join(loaded.dir, "out"), { recursive: true });
      fs.writeFileSync(path.join(loaded.dir, "out", "remote-report.json"), JSON.stringify(rep, null, 1));
    } catch {}
  }
}

// ---- watchdog process: node remote.mjs --watchdog <pid> <vm> ----
async function watchdog(pid, vm) {
  const conf = vmConf(remoteConfig(), vm || remoteConfig().pool[0]);
  while (alive(pid) || fresh(jobFile(conf.vm, pid))) await sleep(15e3);
  await sleep(conf.lingerMinutes * 60e3);
  await withMutex(async () => {
    fs.rmSync(jobFile(conf.vm, pid), { force: true });
    const note = (m) => fs.appendFileSync(stateFile("watchdog.log"), `${new Date().toISOString()} ${m}\n`);
    if (!sharedVm() && !liveJobs(conf.vm).length && !/deallocat/.test(powerState(conf)) && !vmBusy(conf)) {
      note(`job ${pid} on ${conf.vm} ended without releasing it: deallocating`);
      deallocate(conf, `watchdog: job ${pid} ended`);
    }
  }, conf.vm);
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF && process.argv[2] === "--watchdog") {
  watchdog(Number(process.argv[3]), process.argv[4]).catch(() => process.exit(1));
}
