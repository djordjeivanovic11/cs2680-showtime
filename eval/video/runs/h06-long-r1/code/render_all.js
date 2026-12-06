// Render the whole film: worker threads render ~150-frame chunks, each piped to ffmpeg, then joined.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const FPS = 60, CHUNK = 150;
const CH_DIR = path.join(__dirname, 'chunks');

if (isMainThread) {
  const { TOTAL } = require('./src/beats');
  const F = Math.round(TOTAL * FPS);
  const n = Math.ceil(F / CHUNK);
  fs.mkdirSync(CH_DIR, { recursive: true });
  const only = process.env.CHUNKS ? process.env.CHUNKS.split(',').map(Number) : null;
  const queue = [];
  for (let c = 0; c < n; c++) {
    const file = path.join(CH_DIR, `c${String(c).padStart(3, '0')}.mp4`);
    if (only ? only.includes(c) : !fs.existsSync(file)) queue.push(c);
  }
  const NW = Number(process.env.WORKERS || 10);
  console.log(`frames ${F}, chunks ${n}, to render ${queue.length}, workers ${NW}`);
  const t0 = Date.now();
  let active = 0, done = 0;
  const finish = () => {
    const list = path.join(CH_DIR, 'list.txt');
    fs.writeFileSync(list, Array.from({ length: n }, (_, c) => `file 'c${String(c).padStart(3, '0')}.mp4'`).join('\n') + '\n');
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', path.join(__dirname, 'film.mp4')]);
    console.log(`film.mp4 written in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  };
  const next = () => {
    if (!queue.length) { if (active === 0) finish(); return; }
    const c = queue.shift(); active++;
    const f0 = c * CHUNK, f1 = Math.min(F, f0 + CHUNK);
    const w = new Worker(__filename, { workerData: { c, f0, f1 } });
    w.on('message', (m) => { if (m.done) { done++; console.log(`chunk ${c} done (${done}) ${((Date.now() - t0) / 1000).toFixed(0)}s`); } });
    w.on('error', (e) => { console.error('worker error', c, e); process.exit(1); });
    w.on('exit', () => { active--; next(); });
  };
  for (let k = 0; k < NW; k++) next();
} else {
  const { c, f0, f1 } = workerData;
  const { renderFrame } = require('./src/render');
  const { makeOverlay, W, H } = require('./src/overlay');
  const compose = makeOverlay();
  const tmp = path.join(CH_DIR, `c${String(c).padStart(3, '0')}.tmp.mp4`);
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-threads', '2', '-r', String(FPS), tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  (async () => {
    for (let f = f0; f < f1; f++) {
      const t = f / FPS;
      const data = compose(renderFrame(t), t);
      const ok = ff.stdin.write(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
      if (!ok) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    ff.on('close', (code) => {
      if (code !== 0) throw new Error('ffmpeg failed ' + code);
      fs.renameSync(tmp, tmp.replace('.tmp.mp4', '.mp4'));
      parentPort.postMessage({ done: true });
    });
  })();
}
