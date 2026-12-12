// Skärmbilder av figurerna (js/chars.js): node tools/chars-shot.mjs [vy ...]   (servern: node tools/serve.mjs)
//   vyer: front → shots/chars-front.png, back → shots/chars-back.png, row, game, air (armarna uppe). Utan argument: front + back.
//   Q='&tier=9&only=grums' lägger till parametrar till sidan.
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const views = process.argv.slice(2).length ? process.argv.slice(2) : ['front', 'back'], extra = process.env.Q || '';
const b = await chromium.launch({ headless: true, channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1800, height: 1320 } });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errs.push(m.text()); });  // 404 syns via response nedan
p.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errs.push(r.status() + ' ' + r.url()); });
for (const v of views) {
  const page = v === 'air' ? 'front&air=1' : v;
  await p.goto(`http://localhost:8964/tools/chars-preview.html?view=${page}${extra}`);
  await p.waitForFunction(() => window.__done, null, { timeout: 30000 });
  await p.waitForTimeout(200);
  const out = `D:/GamesProjects/santa-surfer/shots/chars-${v}.png`;
  await p.locator('#wrap').screenshot({ path: out });
  console.log(out);
}
console.log(JSON.stringify(await p.evaluate(() => window.__info)));
console.log(errs.length ? 'FEL ' + JSON.stringify(errs) : 'inga fel');
await b.close();
