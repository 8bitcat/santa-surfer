// Provkörning i Chromium (iPhone-storlek) med skärmbilder i shots/. En bot styr tomten.
//   node tools/shot.mjs [bana] [prefix]     (servern: node tools/serve.mjs)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const L = +(process.argv[2] || 1), pre = process.argv[3] || 's';
const out = 'D:/GamesProjects/santa-surfer/shots/';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'sv-SE' });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.addInitScript((l) => { localStorage.setItem('santasurfer.save', JSON.stringify({ level: l, sel: l, coins: 500, up: { hill: Math.max(0, l - 1), sled: Math.max(0, l - 1), income: 0 } })); }, L);
await p.goto('http://localhost:8964/?lang=sv');
await p.waitForSelector('#menu:not([hidden])', { timeout: 60000 });
await p.waitForTimeout(1500);
await p.screenshot({ path: out + pre + '0-meny.png' });
await p.click('#btnPlay');
await p.waitForTimeout(700); await p.screenshot({ path: out + pre + '1-nedfart.png' });
// tryck i rätt läge
await p.waitForFunction(() => { const d = window.__ss.G.me.drop; return !d || d.u > 0.85; }, null, { timeout: 10000 });
await p.keyboard.press('Space');
// bot styr
await p.evaluate(async () => {
  const { botInput } = await import('/js/bot.js');
  const { G } = window.__ss;
  setInterval(() => { if (G.mode !== 'run') return; const i = botInput(G.me.R, 1); const k = window.__keys || (window.__keys = new Set()); G.__bot = i; }, 50);
});
await p.evaluate(() => { const { G } = window.__ss; const orig = window.__ss; window.__botLoop = setInterval(() => { if (G.__bot) { const e = new KeyboardEvent('keydown'); } }, 1000); });
// enklare: skriv in botens styrning direkt i inp via ett globalt krok
await p.evaluate(async () => {
  const { botInput } = await import('/js/bot.js'); const { G } = window.__ss;
  const press = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
  let held = new Set();
  setInterval(() => { if (G.mode !== 'run') return; const i = botInput(G.me.R, 1); const want = new Set(); if (i.steer < -0.3) want.add('ArrowLeft'); if (i.steer > 0.3) want.add('ArrowRight'); if (i.flip > 0) want.add('ArrowUp');
    for (const k of held) if (!want.has(k)) press(k, false); for (const k of want) if (!held.has(k)) press(k, true); held = want; }, 30);
});
const times = [1.5, 4, 8, 13, 20];
let last = 0;
for (const t of times) { await p.waitForTimeout((t - last) * 1000); last = t; await p.screenshot({ path: out + pre + `-${t}.png` }); }
await p.waitForSelector('#results:not([hidden])', { timeout: 90000 }).catch(() => {});
await p.waitForTimeout(600); await p.screenshot({ path: out + pre + '9-resultat.png' });
const st = await p.evaluate(() => { const { G } = window.__ss; return { mode: G.mode, s: Math.round(G.me.R.s), coins: G.me.R.coins, res: G.results }; });
console.log(JSON.stringify(st), 'fel', JSON.stringify(errs));
await b.close();
