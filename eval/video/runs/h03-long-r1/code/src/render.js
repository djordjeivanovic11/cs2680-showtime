'use strict';
// Parallel renderer: workers render chunks of ~150 frames, each piped into its own ffmpeg; chunks are joined at the end.
// usage: node src/render.js [out.mp4] [startFrame] [endFrame]
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os = require('os'), fs = require('fs'), path = require('path');
const { spawn, execFileSync } = require('child_process');

if (isMainThread) (function main() {
  const { TOTAL, FPS } = require('./beats');
  const out = path.resolve(process.argv[2] || 'film.mp4');
  const N = Math.round(TOTAL * FPS);
  const f0 = +(process.argv[3] || 0), f1 = +(process.argv[4] || N);
  const tmp = path.resolve('build/chunks'); fs.mkdirSync(tmp, { recursive: true });
  const CH = 150; const chunks = [];
  for (let a = f0; a < f1; a += CH) chunks.push([a, Math.min(f1, a + CH)]);
  const chunkFile = c => path.join(tmp, `c_${String(c[0]).padStart(5, '0')}_${c[1]}.mp4`);
  const todo = chunks.filter(c => !fs.existsSync(chunkFile(c)));
  const nW = Math.max(1, Math.min(os.cpus().length - 1, todo.length));
  let done = chunks.length - todo.length;
  let next = 0; const t0 = Date.now();
  console.log(`frames ${f0}-${f1}, ${chunks.length} chunks, ${nW} workers`);
  const finish = () => {
    const list = path.join(tmp, 'list.txt');
    fs.writeFileSync(list, chunks.map(c => `file '${chunkFile(c)}'`).join('\n'));
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out]);
    console.log('wrote', out, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  };
  if (todo.length === 0) { finish(); return; }
  for (let i = 0; i < nW; i++) {
    const w = new Worker(__filename, { workerData: { tmp } });
    const give = () => { if (next < todo.length) w.postMessage(todo[next++]); else w.postMessage(null); };
    w.on('message', m => { done++; console.log(`chunk ${m} done (${done}/${chunks.length}) ${((Date.now() - t0) / 1000).toFixed(0)}s`); if (done === chunks.length) finish(); give(); });
    w.on('error', e => { console.error(e); process.exit(1); });
    give();
  }
})(); else {
  const C = require('./core'), S = require('./scenes'), O = require('./overlay');
  parentPort.on('message', async (job) => {
    if (!job) { process.exit(0); }
    const [a, b] = job;
    const file = path.join(workerData.tmp, `c_${String(a).padStart(5, '0')}_${b}.mp4`);
    const part = file.replace('.mp4', '.part.mp4');
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${O.OW}x${O.OH}`, '-r', '60', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-r', '60', part], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise(r => ff.on('close', r));
    for (let f = a; f < b; f++) {
      const t = f / 60;
      const sc = S.buildFrame(t);
      const px = C.render(sc);
      const rgba = O.compose(px, sc.overlay);
      const buf = Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await closed;
    fs.renameSync(part, file);
    parentPort.postMessage(a);
  });
}
