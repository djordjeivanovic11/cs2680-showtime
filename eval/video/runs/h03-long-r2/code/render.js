'use strict';
// Parallel renderer: worker threads render chunks of ~150 frames, each piped into its own ffmpeg,
// then the chunks are joined (stream copy) into one H.264 MP4 at 60 fps.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const FPS = 60, CHUNK = 150;

if (isMainThread) {
  const { TOTAL } = require('./src/beats');
  const nFrames = Math.round(TOTAL * FPS);
  const outFile = process.argv[2] || 'film.mp4';
  const tmp = path.resolve(process.argv[3] || 'chunks');
  fs.mkdirSync(tmp, { recursive: true });
  const chunks = [];
  for (let a = 0, i = 0; a < nFrames; a += CHUNK, i++) chunks.push({ i, a, b: Math.min(nFrames, a + CHUNK), file: path.join(tmp, `c${String(i).padStart(3, '0')}.mp4`) });
  const todo = chunks.filter((c) => !fs.existsSync(c.file + '.done'));
  const nW = Math.min(Math.max(1, os.cpus().length - 1), todo.length);
  console.log(`${nFrames} frames, ${chunks.length} chunks (${todo.length} to render), ${nW} workers`);
  const t0 = Date.now();
  let next = 0, done = chunks.length - todo.length, active = 0;
  const finish = () => {
    const list = path.join(tmp, 'list.txt');
    fs.writeFileSync(list, chunks.map((c) => `file '${c.file}'`).join('\n') + '\n');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', outFile], { stdio: 'inherit' });
    console.log(`wrote ${outFile} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  };
  if (todo.length === 0) return finish();
  const launch = () => {
    if (next >= todo.length) return;
    const c = todo[next++];
    active++;
    const w = new Worker(__filename, { workerData: c });
    w.on('message', (m) => { if (m === 'done') { fs.writeFileSync(c.file + '.done', ''); done++; console.log(`chunk ${c.i} done (${done}/${chunks.length}) ${((Date.now() - t0) / 1000).toFixed(0)} s`); } });
    w.on('error', (e) => { console.error('worker error', c.i, e); process.exitCode = 1; });
    w.on('exit', () => { active--; if (next < todo.length) launch(); else if (active === 0) { if (done === chunks.length) finish(); else console.error('some chunks failed'); } });
  };
  for (let k = 0; k < nW; k++) launch();
} else {
  const { render } = require('./src/engine');
  const { sceneAt } = require('./src/scenes');
  const { compose, OW, OH } = require('./src/compose');
  const c = workerData;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${OW}x${OH}`, '-r', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-r', String(FPS), c.file], { stdio: ['pipe', 'inherit', 'inherit'] });
  (async () => {
    for (let f = c.a; f < c.b; f++) {
      const t = f / FPS;
      const fb = render(sceneAt(t));
      const px = compose(fb, t);
      const buf = Buffer.from(px.buffer, px.byteOffset, px.byteLength);
      if (!ff.stdin.write(Buffer.from(buf))) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    ff.on('close', (code) => { if (code === 0) parentPort.postMessage('done'); else throw new Error('ffmpeg exit ' + code); });
  })();
}
