// Skärmbilder av figurerna (js/chars.js): node tools/chars-shot.mjs [vy ...]   (servern: node tools/serve.mjs)
//   vyer: front → shots/chars-front.png, back → shots/chars-back.png, row, game, air (armarna uppe). Utan argument: front + back.
//   Q='&tier=9&only=grums' lägger till parametrar till sidan. OUT=e2-isbjorn sparar som shots/e2-isbjorn.png (fler vyer: e2-isbjorn-<vy>.png).
//   trio = en figur framifrån, från sidan och bakifrån (Q='&only=isbjorn'). PORT=8965 om servern går på en annan port.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const npm = ['D:/GamesProjects/sifferkriget/tools/_npm/', 'D:/Qisy/QISYFrontend/QISYFrontend-1/'].find((d) => fs.existsSync(d + 'node_modules/playwright'));
const { chromium } = createRequire(npm)('playwright');
const views = process.argv.slice(2).length ? process.argv.slice(2) : ['front', 'back'], extra = process.env.Q || '', port = process.env.PORT || 8964, name = process.env.OUT;
const b = await chromium.launch({ headless: true, channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1800, height: 1320 } });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errs.push(m.text()); });  // 404 syns via response nedan
p.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errs.push(r.status() + ' ' + r.url()); });
for (const v of views) {
  const page = v === 'air' ? 'front&air=1' : v;
  await p.goto(`http://localhost:${port}/tools/chars-preview.html?view=${page}${extra}`);
  await p.waitForFunction(() => window.__done, null, { timeout: 30000 });
  await p.waitForTimeout(200);
  const out = `D:/GamesProjects/santa-surfer/shots/${name ? name + (views.length > 1 ? '-' + v : '') : 'chars-' + v}.png`;
  await p.locator('#wrap').screenshot({ path: out });
  console.log(out);
}
console.log(JSON.stringify(await p.evaluate(() => window.__info)));
console.log(errs.length ? 'FEL ' + JSON.stringify(errs) : 'inga fel');
await b.close();
