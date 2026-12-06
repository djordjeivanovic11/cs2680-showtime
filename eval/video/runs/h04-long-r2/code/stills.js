// Render selected times to PNG: node stills.js out_dir t1 t2 ...
import { renderFrame } from './src/renderer.js';
import { sceneAt } from './src/scenes.js';
import { compose } from './src/overlay.js';
import { W, H } from './src/core.js';
import fs from 'fs';
const [dir, ...ts] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
for (const ts_ of ts) {
  const t = parseFloat(ts_);
  const f = Math.round(t * 60);
  const t0 = performance.now();
  const rgba = renderFrame(sceneAt(f / 60));
  const t1 = performance.now();
  const png = await compose(rgba, f / 60, 'png');
  fs.writeFileSync(`${dir}/f${String(f).padStart(4, '0')}.png`, png);
  console.log(`t=${t} render ${(t1 - t0).toFixed(0)}ms`);
}
