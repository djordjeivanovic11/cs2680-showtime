// Parallel renderer: worker threads render ~150-frame chunks, each piped as raw RGBA into ffmpeg,
// then chunks are joined into one H.264 MP4 at 60 fps.
// usage: node render.js [out.mp4] [workers] [startFrame] [endFrame]
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const CHUNK = 150;
const CHUNK_DIR = path.join(__dirname, 'chunks');

function encodeArgs(file) {
  return ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1080x1920', '-r', '60', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '60', '-g', '120', file];
}

if (isMainThread) {
  const out = process.argv[2] || 'film.mp4';
  const nw = +(process.argv[3] || Math.max(1, os.cpus().length - 1));
  const { FRAMES } = require('./src/film');
  const f0 = +(process.argv[4] || 0), f1 = +(process.argv[5] || FRAMES);
  fs.mkdirSync(CHUNK_DIR, { recursive: true });
  const chunks = [];
  for (let s = f0; s < f1; s += CHUNK) chunks.push({ s, e: Math.min(f1, s + CHUNK), file: path.join(CHUNK_DIR, `c_${String(s).padStart(5, '0')}.mp4`) });
  // skip chunks already done (resume)
  const todo = chunks.filter((c) => !(fs.existsSync(c.file) && fs.existsSync(c.file + '.done')));
  // heavy (macro) chunks first for better load balance
  const { B } = require('./src/beats');
  const heavy = (c) => (c.s / 60 >= B('hairs').start - 2.5 && c.s / 60 < B('shaved').end ? 0 : 1);
  todo.sort((a, b) => heavy(a) - heavy(b));
  console.log(`frames ${f0}-${f1}, ${chunks.length} chunks (${todo.length} to render), ${nw} workers`);
  const t0 = Date.now();
  let done = 0, next = 0, active = 0;
  const finish = () => {
    const list = path.join(CHUNK_DIR, 'list.txt');
    fs.writeFileSync(list, chunks.map((c) => `file '${c.file}'`).join('\n'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out]);
    console.log(`wrote ${out} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  };
  if (!todo.length) { finish(); return; }
  const launch = () => {
    if (next >= todo.length) { if (active === 0) finish(); return; }
    const c = todo[next++]; active++;
    const w = new Worker(__filename, { workerData: c });
    w.on('message', (m) => { if (m.done) { done++; console.log(`chunk ${c.s}-${c.e} ${m.sec}s  (${done}/${todo.length}, ${((Date.now() - t0) / 1000).toFixed(0)}s)`); } });
    w.on('error', (e) => { console.error('worker error', c.s, e); process.exitCode = 1; });
    w.on('exit', () => { active--; launch(); });
  };
  for (let i = 0; i < nw; i++) launch();
} else {
  const { s, e, file } = workerData;
  const { renderFrame } = require('./src/film');
  const ff = spawn('ffmpeg', encodeArgs(file), { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  (async () => {
    for (let f = s; f < e; f++) {
      const buf = Buffer.from(renderFrame(f).buffer.slice(0));
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    ff.on('close', (code) => {
      if (code === 0) fs.writeFileSync(file + '.done', '1');
      parentPort.postMessage({ done: true, sec: ((Date.now() - t0) / 1000).toFixed(0) });
    });
  })();
}
