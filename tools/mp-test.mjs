// Två webbläsare tävlar i samma rum via santasurfer.8bitcat.io. Kollar att de ser varandra och får ett resultat.
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const out = 'D:/GamesProjects/santa-surfer/shots/';
const b = await chromium.launch(process.env.GPU ? { channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
async function player(name, suit) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, locale: 'sv-SE' });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(name + ': ' + e.message));
  await p.addInitScript(([n, s]) => localStorage.setItem('santasurfer.save', JSON.stringify({ level: 3, sel: 2, coins: 0, races: 3, hints: { steer: 1, flip: 1, guide: 1 }, name: n, suit: s, up: { hill: 2, sled: 2, income: 0 } })), [name, suit]);
  await p.goto('http://localhost:8964/?lang=sv&srv=' + encodeURIComponent(process.env.SRV || 'wss://santasurfer.8bitcat.io')); await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(1500);
  if (!(await p.locator('#panel').isHidden())) { await p.click('#panelClose'); await p.waitForTimeout(500); }   // dagens gåva
  return p;
}
const A = await player('Carl', 0), B = await player('Henry', 2);
await A.click('.side-btn[data-panel=friends]'); await A.click('#btnCreate');
await A.waitForFunction(() => window.__ss.G.online?.me > 0, null, { timeout: 20000 });
const code = await A.evaluate(() => window.__ss.G.online.code);
await B.click('.side-btn[data-panel=friends]'); await B.fill('#codeIn', code); await B.click('#btnJoin');
await A.waitForFunction(() => window.__ss.G.online.peers.size === 1 && [...window.__ss.G.online.peers.values()][0].name === 'Henry', null, { timeout: 20000 });
await A.screenshot({ path: out + 'mp-lobby.png' });
await A.click('#btnStart');
await B.waitForFunction(() => window.__ss.G.mode === 'count' || window.__ss.G.mode === 'drop', null, { timeout: 10000 });
for (const p of [A, B]) await p.evaluate(async () => { // botstyrning
  const { botInput } = await import('/js/bot.js'); const { G } = window.__ss;
  const press = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); let held = new Set();
  setInterval(() => { if (G.mode === 'drop' && G.me.drop?.u > 0.85) dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    if (G.mode !== 'run') return; const i = botInput(G.me.R, 1); const want = new Set(); if (i.steer < -0.3) want.add('ArrowLeft'); if (i.steer > 0.3) want.add('ArrowRight'); if (i.flip > 0) want.add('ArrowUp');
    for (const k of held) if (!want.has(k)) press(k, false); for (const k of want) if (!held.has(k)) press(k, true); held = want; }, 30); });
await A.waitForFunction(() => window.__ss.G.mode === 'run' && window.__ss.G.me.R.s > 60, null, { timeout: 240000 }); await A.waitForTimeout(3000);
await A.screenshot({ path: out + 'mp-A.png' }); await B.screenshot({ path: out + 'mp-B.png' });
const seen = await A.evaluate(() => { const r = window.__ss.G.riders.find((x) => x.kind === 'net'); const G = window.__ss.G; return { mode: G.mode, drop: G.me.drop, count: G.count, v: G.me.R.v, air: G.me.R.air, done: G.me.R.done, L: window.__ss.G.L, me: Math.round(window.__ss.G.me.R.s), friend: r && Math.round(r.R.s), name: r?.name }; });
console.log('A ser', JSON.stringify(seen));
await Promise.all([A, B].map((p) => p.waitForSelector('#results:not([hidden])', { timeout: 600000 })));
await A.waitForTimeout(1500);
await A.screenshot({ path: out + 'mp-res.png' });
const res = await Promise.all([A, B].map((p) => p.evaluate(() => [...document.querySelectorAll('#resList li')].map((l) => l.innerText.replace(/\s+/g, ' ')).join(' | '))));
console.log('A:', res[0]); console.log('B:', res[1]); console.log('fel', JSON.stringify(errs));
await b.close();
