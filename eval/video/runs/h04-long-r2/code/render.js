// Parallel renderer: node render.js [--from s] [--to s] [--out film.mp4] [--workers n]
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const FPS = 60, OW = 1080, OH = 1920, CHUNK = 150;

if (isMainThread) {
  const { TOTAL } = await import('./src/beats.js');
  const args = process.argv.slice(2);
  const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  const from = Math.round(parseFloat(opt('--from', '0')) * FPS);
  const to = Math.round(parseFloat(opt('--to', String(TOTAL))) * FPS);
  const out = opt('--out', 'film.mp4');
  const nW = parseInt(opt('--workers', String(Math.max(1, os.cpus().length - 1))));
  const dir = opt('--tmp', 'build/chunks');
  fs.mkdirSync(dir, { recursive: true });
  const chunks = [];
  const resume = args.includes('--resume');
  for (let f = from; f < to; f += CHUNK) chunks.push({ start: f, end: Math.min(to, f + CHUNK), file: path.join(dir, `c${String(f).padStart(5, '0')}.mp4`) });
  const todo = chunks.filter((c) => !(resume && fs.existsSync(c.file + '.ok')));
  console.log(`frames ${from}..${to}: ${todo.length}/${chunks.length} chunks to render on ${nW} workers`);
  const t0 = Date.now();
  let next = 0, done = 0;
  await new Promise((resolve, reject) => {
    const launch = () => {
      if (next >= todo.length) return;
      const c = todo[next++];
      const w = new Worker(new URL(import.meta.url), { workerData: c });
      w.on('message', (m) => { if (m === 'done') { done++; fs.writeFileSync(c.file + '.ok', ''); console.log(`chunk ${c.start} done (${done}/${todo.length}) ${((Date.now() - t0) / 1000).toFixed(0)}s`); } });
      w.on('error', reject);
      w.on('exit', (code) => { if (code !== 0) return reject(new Error('worker exit ' + code)); if (done === todo.length) resolve(); else launch(); });
    };
    if (todo.length === 0) return resolve();
    for (let i = 0; i < nW; i++) launch();
  });
  const list = path.join(dir, `list_${from}_${to}.txt`);
  fs.writeFileSync(list, chunks.map((c) => `file '${path.resolve(c.file)}'`).join('\n'));
  await new Promise((res, rej) => {
    const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' });
    p.on('exit', (c) => (c === 0 ? res() : rej(new Error('concat failed'))));
  });
  console.log(`wrote ${out} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
} else {
  const { renderFrame } = await import('./src/renderer.js');
  const { sceneAt } = await import('./src/scenes.js');
  const { compose } = await import('./src/overlay.js');
  const c = workerData;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${OW}x${OH}`, '-r', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(FPS), c.file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const exited = new Promise((res, rej) => ff.on('exit', (code) => (code === 0 ? res() : rej(new Error('ffmpeg ' + code)))));
  for (let f = c.start; f < c.end; f++) {
    const t = f / FPS;
    const rgba = renderFrame(sceneAt(t));
    const data = await compose(rgba, t, 'raw');
    const buf = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await exited;
  parentPort.postMessage('done');
}
