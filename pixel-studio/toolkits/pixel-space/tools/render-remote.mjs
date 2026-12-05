#!/usr/bin/env node
// The render pool's front door. render.mjs calls the remote fill on its own when
// render/remote.json says {"enabled": true}; this tool is for doing it by hand and for operating the pool's VMs.
//
//   node toolkits/pixel-space/tools/render-remote.mjs <film-dir>              fill the film's missing chunks on the pool (picks a VM)
//   node toolkits/pixel-space/tools/render-remote.mjs status                  every pool VM: exists, power, parity tag, lock, queue
//   node toolkits/pixel-space/tools/render-remote.mjs start|stop [--vm NAME]  start / deallocate one VM (stop refuses while it is busy; --force)
//   node toolkits/pixel-space/tools/render-remote.mjs setup [--vm NAME]       Node 20.19.4, ffmpeg, idle reaper (render/remote-setup.sh)
//   node toolkits/pixel-space/tools/render-remote.mjs parity <film-dir> [--vm NAME] [--n 8]
//        the same-pixels gate: hashes the same frames here and on the VM; on a full match tags the VM parity=ok-<date>,
//        which is what lets it join the pool (requireParity)
//   node toolkits/pixel-space/tools/render-remote.mjs ssh "<command>" [--vm NAME]
//   node toolkits/pixel-space/tools/render-remote.mjs create <vm-name>[@<region>][:<size>] ... [--film a,b] [--image URN]
//        owner only: create pool VMs like the first (OS image, disk, tags, auto-shutdown, idle reaper identity, both SSH keys;
//        in another region a copy of the NSG with the same rules and its own VNet), each in its own size (default the first
//        VM's; a non-confidential size gets Trusted Launch and the plain image), set them up, prove parity on two films,
//        tag them, deallocate them. Refuses without vCPU quota (regional and the size's family) in the region.
// `parity`, `setup` and `ssh` deallocate the VM again when they finish, unless --keep or someone is using it.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { args, loadFilm } from "../render/load.mjs";
import { plan } from "../render/render.mjs";
import { remoteConfig, vmConf, ensureRunning, deallocate, liveJobs, fillRemote, ssh, depsCommand, syncUp, poolStates, sharedVm, PRICES, parseVmSpec, confidentialSize } from "../render/remote.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const A = args();
const [cmd, arg] = A._;
const pool = remoteConfig();
const conf = vmConf(pool, A.vm ? String(A.vm) : pool.pool[0]);
if (A.vm && !pool.pool.includes(conf.vm)) console.warn(`note: ${conf.vm} is not in remote.json's pool (${pool.pool.join(", ")})`);

/** Someone's render, queue or transfer on this VM? (asked over SSH, so it sees every machine's jobs) */
const busyOn = async (c) => {
  const st = (await poolStates({ ...pool, pool: [c.vm] })).find((s) => s.name === c.vm);
  return !!st && (st.lockHeld || st.queued > 0 || st.transfer);
};
const done = async (c = conf) => {
  if (A.keep || sharedVm() || liveJobs(c.vm).length) return; // a shared VM stops itself when idle (its reaper)
  if (await busyOn(c)) { console.log(`${c.vm} is busy with someone's render; leaving it running (it deallocates itself when idle)`); return; }
  deallocate(c, "render-remote.mjs done");
};

function azq(argv, { allowFail = false } = {}) {
  // `az rest` carries the subscription in its URL and does not accept the
  // command-specific --subscription option appended for normal az commands.
  const full = [...argv, ...(pool.subscription && argv[0] !== "tag" && argv[0] !== "rest" ? ["--subscription", pool.subscription] : [])];
  for (let i = 0; i < 3; i++) {
    const r = spawnSync("az", full, { encoding: "utf8", maxBuffer: 1 << 26 });
    if (r.status === 0) return r.stdout;
    if (i === 2) { if (allowFail) return null; throw new Error(`az ${argv.slice(0, 3).join(" ")}: ${(r.stderr || "").split("\n").filter((l) => /ERROR/.test(l)).join(" ").slice(0, 400)}`); }
    spawnSync("sleep", ["5"]);
  }
}

/** Hash the same frames here and on a VM; true when every logical and composited hash matches. */
async function parity(c, dir, n) {
  const rel = path.relative(ROOT, dir);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "parity-"));
  const { ip } = await ensureRunning(c);
  await syncUp(c, ip, dir);
  // Keep first-install status output away from stdout: stdout is the JSON
  // payload consumed by parity.mjs --compare.
  await ssh(c, ip, `touch /dev/shm/whyarcade-activity; cd ~/${c.remoteRoot} && export PATH=$HOME/node/bin:$PATH && (${depsCommand()}) >&2 && node toolkits/pixel-space/tools/parity.mjs '${rel}' --n ${n} --emit /dev/shm/parity-vm.json >&2 && cat /dev/shm/parity-vm.json`, { quiet: true })
    .then((out) => fs.writeFileSync(path.join(tmp, "vm.json"), out));
  const loc = spawnSync("nice", ["-n", "15", process.execPath, path.join(ROOT, "toolkits/pixel-space/tools/parity.mjs"), dir, "--n", String(n), "--emit", path.join(tmp, "mac.json")], { stdio: "inherit" });
  if (loc.status !== 0) throw new Error("local hashing failed");
  const cmp = spawnSync(process.execPath, [path.join(ROOT, "toolkits/pixel-space/tools/parity.mjs"), "--compare", path.join(tmp, "mac.json"), path.join(tmp, "vm.json")], { stdio: "inherit" });
  console.log(`hashes: ${tmp}`);
  return cmp.status === 0;
}

/** Mark a VM as proved (Azure tag parity=ok-<date>-node<version>); needs tag write (the owner's login). */
function tagParity(c) {
  const id = azq(["vm", "show", "-g", c.resourceGroup, "-n", c.vm, "--query", "id", "-o", "tsv"]).trim();
  const v = `ok-${new Date().toISOString().slice(0, 10)}-node${process.versions.node}`;
  azq(["tag", "update", "--resource-id", id, "--operation", "Merge", "--tags", `parity=${v}`, "-o", "none"]);
  console.log(`${c.vm}: tagged parity=${v}; it can join the pool`);
}

const REGION_ABBR = { germanywestcentral: "gwc", italynorth: "itn", northeurope: "ne", westeurope: "we", swedencentral: "sec", polandcentral: "plc" };

/** A regional copy of the first VM's NSG (same rule names, priorities, ports and source prefixes); returns its name. */
function ensureRegionalNsg(refNsg, location) {
  const name = `${refNsg.name}-${REGION_ABBR[location] || location}`;
  const have = JSON.parse(azq(["network", "nsg", "list", "-g", pool.resourceGroup, "--query", `[?name=='${name}'].name`, "-o", "json"]));
  if (!have.length) {
    console.log(`creating NSG ${name} in ${location}`);
    azq(["network", "nsg", "create", "-g", pool.resourceGroup, "-n", name, "-l", location, "--tags", ...Object.entries(refNsg.tags || {}).map(([k, v]) => `${k}=${v}`), "-o", "none"]);
  }
  for (const r of refNsg.securityRules.filter((r) => r.direction === "Inbound")) {
    const prefixes = r.sourceAddressPrefixes?.length ? r.sourceAddressPrefixes : [r.sourceAddressPrefix];
    const ports = r.destinationPortRanges?.length ? r.destinationPortRanges : [r.destinationPortRange];
    azq(["network", "nsg", "rule", "create", "-g", pool.resourceGroup, "--nsg-name", name, "-n", r.name, "--priority", String(r.priority),
      "--access", r.access, "--protocol", r.protocol, "--direction", "Inbound", "--source-address-prefixes", ...prefixes, "--destination-port-ranges", ...ports, "-o", "none"]);
  }
  return name;
}

/**
 * create <name>[@<region>][:<size>] ...: new pool VMs like the first (image family, disk, tags, keys, network), each in its
 * own size (default: the first VM's); refuses without vCPU quota (regional and the size's family) in each VM's region.
 */
async function create(specs) {
  if (!specs.length) throw new Error("usage: render-remote.mjs create <vm-name>[@<region>][:<size>] ...");
  const first = vmConf(pool, pool.pool[0]);
  const ref = JSON.parse(azq(["vm", "show", "-g", pool.resourceGroup, "-n", first.vm, "-o", "json"]));
  const existing = JSON.parse(azq(["vm", "list", "-g", pool.resourceGroup, "--query", "[].{n:name,l:location,s:hardwareProfile.vmSize}", "-o", "json"]));
  const todo = specs.map((sp) => parseVmSpec(sp, { location: ref.location, size: ref.hardwareProfile.vmSize })).filter((t) => !existing.some((e) => e.n === t.name));
  if (!todo.length) { console.log("nothing to create"); return; }
  // each size's family and vCPUs in its region, and whether this subscription may use it there
  const skus = new Map();
  const sku = (loc, size) => {
    const k = `${size}@${loc}`;
    if (!skus.has(k)) {
      // list-skus downloads the entire regional catalogue before filtering
      // and can hang for minutes. The Compute SKUs API applies the location
      // filter server-side and returns the same subscription restrictions.
      const sub = pool.subscription || azq(["account", "show", "--query", "id", "-o", "tsv"]).trim();
      const url = `https://management.azure.com/subscriptions/${sub}/providers/Microsoft.Compute/skus?api-version=2021-07-01&$filter=location%20eq%20%27${loc}%27`;
      const r = JSON.parse(azq(["rest", "--method", "get", "--url", url, "--query", `value[?name=='${size}'] | [0].{family:family, vcpus:capabilities[?name=='vCPUs'].value | [0], restrictions:restrictions[].reasonCode}`, "-o", "json"]) || "null");
      skus.set(k, r ? { family: r.family, vcpus: Number(r.vcpus) || 64, restricted: (r.restrictions || []).filter(Boolean) } : null);
    }
    return skus.get(k);
  };
  for (const t of todo) {
    const s = sku(t.location, t.size);
    if (!s) throw new Error(`${t.size} is not offered in ${t.location}: nothing created`);
    if (s.restricted.length) throw new Error(`${t.size} in ${t.location} is restricted for this subscription (${s.restricted.join(", ")}): nothing created`);
    Object.assign(t, s);
  }
  // quota per region: every VM there must be able to run at once (deallocated ones too), regionally and per family
  for (const loc of [...new Set(todo.map((t) => t.location))]) {
    const usage = JSON.parse(azq(["vm", "list-usage", "-l", loc, "-o", "json"]));
    const here = [...existing.filter((e) => e.l === loc).map((e) => ({ size: e.s, ...sku(loc, e.s) })), ...todo.filter((t) => t.location === loc)];
    const cores = usage.find((u) => u.name.value === "cores");
    const needAll = here.reduce((n, v) => n + v.vcpus, 0);
    let short = !cores || Number(cores.limit) < needAll;
    console.log(`quota ${loc}: regional vCPUs ${cores?.currentValue}/${cores?.limit}, needs a limit of at least ${needAll}`);
    for (const fam of [...new Set(todo.filter((t) => t.location === loc).map((t) => t.family))]) {
      const u = usage.find((x) => x.name.value.toLowerCase() === String(fam).toLowerCase());
      const need = here.filter((v) => v.family === fam).reduce((n, v) => n + v.vcpus, 0);
      console.log(`quota ${loc}: ${fam} ${u?.currentValue}/${u?.limit}, needs a limit of at least ${need}`);
      if (!u || Number(u.limit) < need) short = true;
    }
    if (short) {
      console.error(`not enough vCPU quota in ${loc}: nothing created. Raise the limits or use another region or size.`);
      process.exitCode = 3;
      return;
    }
  }
  const pubs = [`${os.homedir()}/.ssh/whyarcade-render.pub`, `${os.homedir()}/.ssh/whyarcade-render-devin.pub`].filter((f) => fs.existsSync(f));
  const tags = Object.entries(ref.tags || {}).filter(([k]) => k !== "parity").map(([k, v]) => `${k}=${v}`);
  const nic = JSON.parse(azq(["network", "nic", "show", "--ids", ref.networkProfile.networkInterfaces[0].id, "-o", "json"]));
  const refNsg = JSON.parse(azq(["network", "nsg", "show", "--ids", nic.networkSecurityGroup.id, "-o", "json"]));
  const films = (A.film ? String(A.film).split(",") : ["films/tests/parity-greenland-shark", "films/tests/parity-owl-head-270"]).map((f) => path.resolve(f));
  for (const f of films) if (!fs.existsSync(path.join(f, "film.js"))) throw new Error(`parity film ${f} not found (pass --film a,b)`);
  const img = ref.storageProfile.imageReference;
  const refCvm = confidentialSize(ref.hardwareProfile.vmSize);
  for (const t of todo) {
    const c = vmConf(pool, t.name);
    const sameRegion = t.location === ref.location;
    const nsg = sameRegion ? refNsg.name : ensureRegionalNsg(refNsg, t.location);
    const net = sameRegion ? ["--subnet", nic.ipConfigurations[0].subnet.id] : ["--vnet-name", `${t.name}VNET`, "--subnet", `${t.name}Subnet`];
    // same OS release as the first VM; a confidential first VM's "cvm" image becomes the plain gen2 "server" image of the
    // same offer for a non-confidential size (Trusted Launch: secure boot and vTPM, no disk encryption type)
    const cvm = confidentialSize(t.size);
    const imgSku = cvm || !refCvm ? img.sku : String(img.sku).replace(/cvm/i, "server");
    const image = A.image ? String(A.image) : `${img.publisher}:${img.offer}:${imgSku}:latest`;
    const security = cvm
      ? ["--security-type", "ConfidentialVM", "--os-disk-security-encryption-type", ref.storageProfile.osDisk.managedDisk?.securityProfile?.securityEncryptionType || "VMGuestStateOnly",
        "--enable-secure-boot", String(!!ref.securityProfile?.uefiSettings?.secureBootEnabled), "--enable-vtpm", String(!!ref.securityProfile?.uefiSettings?.vTpmEnabled)]
      : ["--security-type", "TrustedLaunch", "--enable-secure-boot", "true", "--enable-vtpm", "true"];
    console.log(`== ${t.name} (${t.location}): creating ${t.size} (${t.vcpus} vCPU, ${t.family}), image ${image}, ${cvm ? "confidential" : "Trusted Launch"}; NSG ${nsg}; SSH keys: ${pubs.map((p) => path.basename(p)).join(", ")}`);
    azq(["vm", "create", "-g", pool.resourceGroup, "-n", t.name, "-l", t.location, "--size", t.size, "--image", image, ...security,
      "--admin-username", pool.user, "--ssh-key-values", ...pubs, ...net, "--nsg", nsg, "--public-ip-address", `${t.name}-ip`, "--public-ip-sku", "Standard",
      "--os-disk-size-gb", String(ref.storageProfile.osDisk.diskSizeGb || 32), "--storage-sku", ref.storageProfile.osDisk.managedDisk?.storageAccountType || "StandardSSD_LRS",
      "--os-disk-delete-option", "Delete", "--nic-delete-option", "Delete", "--tags", ...tags, "--no-wait", "-o", "none"]);
    for (let i = 0; ; i++) {
      spawnSync("sleep", ["10"]);
      const st = (azq(["vm", "show", "-g", pool.resourceGroup, "-n", t.name, "--query", "provisioningState", "-o", "tsv"], { allowFail: true }) || "").trim();
      if (st === "Succeeded") break;
      if (st === "Failed" || i > 90) throw new Error(`${t.name}: provisioning ${st || "did not start"} (az vm get-instance-view shows why; az vm delete it before retrying)`);
    }
    // The schedule resource must live in the VM's region. Omitting -l only
    // worked while every pool VM shared the resource group's North Europe location.
    azq(["vm", "auto-shutdown", "-g", pool.resourceGroup, "-n", t.name, "-l", t.location, "--time", "0600", "-o", "none"]);
    const id = azq(["vm", "show", "-g", pool.resourceGroup, "-n", t.name, "--query", "id", "-o", "tsv"]).trim();
    azq(["vm", "identity", "assign", "-g", pool.resourceGroup, "-n", t.name, "--role", "Virtual Machine Contributor", "--scope", id, "-o", "none"]);
    const { ip } = await ensureRunning(c);
    await ssh(c, ip, "bash -s", { input: fs.readFileSync(path.join(ROOT, "toolkits/pixel-space/render/remote-setup.sh"), "utf8") });
    let ok = true;
    for (const f of films) ok = (await parity(c, f, Number(A.n || 8))) && ok;
    if (ok) tagParity(c);
    else console.error(`${t.name}: PARITY FAILED: not tagged, it stays out of the pool`);
    deallocate(c, "created");
    const price = PRICES[`${t.size}@${t.location}`];
    console.log(`${t.name}: done (${ok ? "parity tagged" : "NOT tagged: stays out of the pool"}); add it to remote.json "vms", and to "vmSettings": ` +
      JSON.stringify({ [t.name]: { size: t.size, location: t.location, pricePerHour: price ?? "<look up: prices.azure.com>" } }));
  }
}

if (cmd === "status") {
  const states = await poolStates(pool);
  for (const s of states) {
    if (!s.exists) { console.log(`${s.name}: not created`); continue; }
    const q = s.power === "running" ? (s.unreachable ? "ssh unreachable" : `lock ${s.lockHeld ? "held" : "free"}, ${s.queued} waiting${s.transfer ? ", transfer running" : ""}`) : "";
    console.log(`${s.name}: ${s.power}${q ? `, ${q}` : ""}; parity ${s.parity || "NOT TAGGED (not in the pool)"}; this machine's jobs ${liveJobs(s.name).length}`);
  }
  console.log(`enabled ${pool.enabled}; per running VM: ${pool.pool.map((n) => `${n} $${vmConf(pool, n).pricePerHour ?? "?"}/h`).join(", ")}`);
} else if (cmd === "start") {
  console.log(await ensureRunning(conf));
} else if (cmd === "stop") {
  if (sharedVm() && !A.force) { console.log("not stopping: this VM is shared with other sessions and stops itself when idle (--force to override)"); process.exit(1); }
  if (!A.force && (await busyOn(conf))) { console.error(`${conf.vm} is rendering or has a queue; not stopping it (--force to override)`); process.exit(1); }
  console.log(deallocate(conf, "render-remote.mjs stop"));
} else if (cmd === "setup") {
  const { ip } = await ensureRunning(conf);
  try { await ssh(conf, ip, "bash -s", { input: fs.readFileSync(path.join(ROOT, "toolkits/pixel-space/render/remote-setup.sh"), "utf8") }); } finally { await done(); }
} else if (cmd === "ssh") {
  const { ip } = await ensureRunning(conf);
  try { await ssh(conf, ip, `touch /dev/shm/whyarcade-activity; cd ~/${conf.remoteRoot} && export PATH=$HOME/node/bin:$PATH && ${arg}`); } finally { await done(); }
} else if (cmd === "parity") {
  try {
    const ok = await parity(conf, path.resolve(arg), Number(A.n || 8));
    if (ok && !A["no-tag"]) tagParity(conf);
    process.exitCode = ok ? 0 : 1;
  } finally { await done(); }
} else if (cmd === "create") {
  await create(A._.slice(1));
} else if (cmd && fs.existsSync(path.join(path.resolve(cmd), "film.js"))) {
  const loaded = await loadFilm(cmd);
  const P = await plan(loaded, { chunk: Number(A.chunk || 150) });
  const rep = await fillRemote(loaded, P, { chunk: Number(A.chunk || 150) });
  console.log(JSON.stringify(rep, null, 1));
} else {
  console.error("usage: render-remote.mjs <film-dir> | status | start|stop [--vm N] | setup [--vm N] | parity <film-dir> [--vm N] | ssh \"<cmd>\" [--vm N] | create <vm>[@region][:size] ...  [--keep]");
  process.exit(2);
}
