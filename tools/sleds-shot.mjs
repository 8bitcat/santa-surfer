// Skärmbilder av slädarna: node tools/sleds-shot.mjs [suit] [tier ...]   (servern: node tools/serve.mjs)
//   utan tier → shots/sleds.png (alla tio i ett rutnät); med tier → shots/sleds-<tier>.png (en nivå, tre stora vyer)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const suit = process.argv[2] || '0', tiers = process.argv.slice(3), list = tiers.length ? tiers : [null];
const b = await chromium.launch({ headless: true, channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1800, height: 1150 } });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errs.push(r.status() + ' ' + r.url()); });
for (const t of list) {
  const out = 'D:/GamesProjects/santa-surfer/shots/' + (t != null ? `sleds-${t}` : 'sleds') + (suit !== '0' ? `-s${suit}` : '') + '.png';
  await p.goto(`http://localhost:8964/tools/sleds-preview.html?suit=${suit}` + (t != null ? `&tier=${t}` : ''));
  await p.waitForFunction(() => window.__done, null, { timeout: 30000 });
  await p.waitForTimeout(200);
  await p.locator('#wrap').screenshot({ path: out });
  console.log(out, await p.evaluate(() => [...document.querySelectorAll('.lab')].map((l) => l.textContent).join(' | ')));
}
console.log(errs.length ? 'FEL ' + JSON.stringify(errs) : 'inga fel');
await b.close();
