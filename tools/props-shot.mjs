// Skärmbilder av tools/props-preview.html till shots/.  node tools/props-shot.mjs [vy ...]
//   vyer: all (props.png), train (props-train.png), obst, anim, alpine, game. Utan argument: alla.
//   Q='&only=iskristall,igloo&night=1' lägger till i adressen, OUT=namn byter filnamnet till shots/<namn>-<vy>.png
// Servern måste vara igång: node tools/serve.mjs
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const out = 'D:/GamesProjects/santa-surfer/shots/';
const views = process.argv.slice(2).length ? process.argv.slice(2) : ['all', 'train', 'sheet', 'gamesheet'];
const extra = process.env.Q || '', name = process.env.OUT;   // OUT=e1-props: shots/e1-props-<vy>.png
const b = await chromium.launch({ headless: true, channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
for (const v of views) {
  await p.goto(`http://localhost:8964/tools/props-preview.html?view=${v}${extra}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 30000 });
  await p.waitForTimeout(300);
  const f = out + (name ? `${name}-${v}.png` : v === 'all' ? 'props.png' : `props-${v}.png`);
  await p.screenshot({ path: f }); console.log(f);
}
if (errs.length) console.log('FEL:\n' + errs.join('\n'));
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 5000))]); process.exit(0);
