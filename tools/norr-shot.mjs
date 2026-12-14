// Skärmbilder av tools/norr-preview.html (glaciären i loppets kamera) till shots/.
//   node tools/norr-shot.mjs namn=query [namn=query ...]      t.ex.  e1-natt=theme=norr&s=140
//   Utan argument: e1-natt, e1-natt-langt, e1-natt-bana2, e1-natt-bana4, e1-natt-kula (gnistregnet), e1-jul-fore (incheckade world.js), e1-jul-efter (norr först, sedan jul) och e1-jul.
// Servern måste vara igång: node tools/serve.mjs
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process'; import fs from 'node:fs';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const out = 'D:/GamesProjects/santa-surfer/shots/';
const args = process.argv.slice(2);
const jobs = args.length ? args.map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]) : [
  // glaciärbana i = L 5+i; ställena är jämna backar utan hopp (riktiga glaciärbanor när track.js kan dem)
  ['e1-natt', 'theme=norr&L=12&s=150'], ['e1-natt-langt', 'theme=norr&L=12&s=150&look=far'], ['e1-natt-bana2', 'theme=norr&L=7&s=810'],
  ['e1-natt-bana4', 'theme=norr&L=9&s=960&show=0'], ['e1-natt-kula', 'theme=norr&L=12&s=150&take=1&freeze=24'], ['e1-natt-isbjorn', 'theme=norr&L=12&s=150&t=23.9'],
  ['e1-jul-fore', 'theme=jul&L=7&s=290&old=1&nosnow=1'], ['e1-jul-efter', 'theme=norr&back=jul&L=7&s=290&nosnow=1'], ['e1-jul', 'theme=jul&L=7&s=290&nosnow=1'],
];
// incheckade world.js som jämförelse (&old=1), tas bort när bilderna är tagna
const OLD = 'D:/GamesProjects/santa-surfer/js/world-old.js';
fs.writeFileSync(OLD, execSync('git show HEAD:js/world.js', { cwd: 'D:/GamesProjects/santa-surfer' }));
const b = await chromium.launch({ headless: true, channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
for (const [name, query] of jobs) {
  await p.goto(`http://localhost:8964/tools/norr-preview.html?${query}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.waitForTimeout(400);
  const f = out + name + '.png'; await p.screenshot({ path: f }); console.log(f);
}
fs.rmSync(OLD, { force: true });
// julen ska se ut precis som förut: jämför pixlarna (fast klocka, utan snöfall)
const jul = jobs.filter(([n]) => /^e1-jul/.test(n)).map(([n]) => n);
if (jul.includes('e1-jul-fore')) {
  const px = async (n) => { const q = await b.newPage(); await q.goto('http://localhost:8964/tools/norr-preview.html?show=0'); const d = await q.evaluate(async (src) => { const i = new Image(); i.src = src; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d'); x.drawImage(i, 0, 0); return Array.from(x.getImageData(0, 0, i.width, i.height).data); }, 'data:image/png;base64,' + fs.readFileSync(out + n + '.png').toString('base64')); await q.close(); return d; };
  const a = await px('e1-jul-fore');
  for (const n of jul.filter((n) => n !== 'e1-jul-fore')) { const d = await px(n); let k = 0, mx = 0; for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - d[i]); if (e > 8) k++; mx = Math.max(mx, e); } console.log(`${n} mot e1-jul-fore: ${k} värden skiljer mer än 8 (störst ${mx})`); }
}
if (errs.length) console.log('FEL:\n' + errs.join('\n'));
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 5000))]); process.exit(0);
