// Parallel render: workers draw chunks of ~150 frames, each piped into its own ffmpeg,
// then the chunks are joined into one H.264 MP4 at 60 fps.
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const CHUNK_DIR = path.join(ROOT, 'build', 'chunks');

if (isMainThread) {
  const { FRAMES, FPS } = require('./beats');
  const CH = 150;
  const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null; // optional chunk list
  fs.mkdirSync(CHUNK_DIR, { recursive: true });
  const chunks = [];
  for (let s = 0, k = 0; s < FRAMES; s += CH, k++) chunks.push({ k, s, e: Math.min(FRAMES, s + CH) });
  const todo = chunks.filter(c => only ? only.includes(c.k) : !fs.existsSync(path.join(CHUNK_DIR, `c${String(c.k).padStart(3, '0')}.mp4`)));
  const nW = Math.max(1, Math.min(os.cpus().length - 1, todo.length));
  console.log(`frames ${FRAMES}, chunks ${chunks.length}, to render ${todo.length}, workers ${nW}`);
  const t0 = Date.now();
  let next = 0, done = 0;
  const finish = () => {
    const list = chunks.map(c => `file '${path.join(CHUNK_DIR, `c${String(c.k).padStart(3, '0')}.mp4`)}'`).join('\n');
    fs.writeFileSync(path.join(ROOT, 'build', 'list.txt'), list);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(ROOT, 'build', 'list.txt'), '-c', 'copy', '-movflags', '+faststart', path.join(ROOT, 'film.mp4')]);
    console.log('wrote film.mp4 in', ((Date.now() - t0) / 1000).toFixed(0), 's');
  };
  if (!todo.length) { finish(); return; }
  const launch = () => {
    if (next >= todo.length) return;
    const c = todo[next++];
    const w = new Worker(__filename, { workerData: c });
    w.on('message', m => console.log(m));
    w.on('error', e => { console.error('worker error', e); process.exit(1); });
    w.on('exit', () => { done++; if (done === todo.length) finish(); else launch(); });
  };
  for (let i = 0; i < nW; i++) launch();
} else {
  const { renderFrame } = require('./render');
  const { compose, OW, OH } = require('./overlay');
  const { FPS } = require('./beats');
  const c = workerData;
  const out = path.join(CHUNK_DIR, `c${String(c.k).padStart(3, '0')}.mp4`);
  const tmpOut = out + '.part.mp4';
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${OW}x${OH}`, '-r', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), tmpOut], { stdio: ['pipe', 'inherit', 'inherit'] });
  (async () => {
    const t0 = Date.now();
    for (let f = c.s; f < c.e; f++) {
      const t = f / FPS;
      const { rgba, st } = renderFrame(t);
      const px = compose(rgba, t, st);
      const buf = Buffer.from(px.buffer, px.byteOffset, px.byteLength);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    ff.on('close', code => {
      if (code !== 0) { parentPort.postMessage(`chunk ${c.k} ffmpeg failed ${code}`); process.exit(1); }
      fs.renameSync(tmpOut, out);
      parentPort.postMessage(`chunk ${c.k} [${c.s}-${c.e}) done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    });
  })();
}
