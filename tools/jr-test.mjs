// Provspelning av s6 (Julklappsrundan) och Lägen-knappen: kort i Lägen, rutan, en runda där de flesta hus träffas perfekt,
// ett kast kommer för tidigt (miss) och ett hus hoppas över.
//   node tools/jr-test.mjs [sv|en] [390|430]      (servern: node tools/serve.mjs 8964)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844;
const out = `D:/GamesProjects/santa-surfer/shots/j-${lang}-${W}-`;
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ok = [], bad = [], errs = []; const check = (c, m) => (c ? ok : bad).push(m);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.clear(); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 5, sel: 4, coins: 300, races: 9, hints: { guide: 1, steer: 1, flip: 1, tackle: 1 } })); } window.__h = []; let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { real = { ...v, h: (n) => window.__h.push(n) }; } }); });
await p.goto(`http://localhost:8964/?lang=${lang}&api=http://127.0.0.1:1&snabb=2`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])'); await p.waitForTimeout(1500);
if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
await p.waitForTimeout(400);
const side = await p.evaluate(() => ['btnGp', 'btnModes'].map((id) => { const el = document.getElementById(id), r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.bottom <= innerHeight && !!hit && (hit === el || el.contains(hit)); }));
check(side.every(Boolean), 'högerspalten: Grand Prix och Lägen syns, Störtlopp och Lavinen ligger i Lägen');
check(await p.evaluate(() => !document.getElementById('btnLav') && !document.getElementById('btnDh')), 'de gamla knapparna är borta');
await p.click('#btnModes'); await p.waitForTimeout(500);
await p.screenshot({ path: out + 'lagen.png' });
check(await p.evaluate(() => document.querySelectorAll('#panel [data-mode]').length === 4 && !document.querySelector('#panel [data-mode="jr"]').classList.contains('locked')), 'Lägen: fyra kort (Veckoligan först) och Julklappsrundan är öppen på bana 5');
await p.click('#panel [data-mode="jr"]'); await p.waitForTimeout(500);
await p.screenshot({ path: out + 'ruta.png' });
await p.click('#jrGo');
await p.waitForFunction(() => window.__ss.G.mode === 'run' && !window.__ss.G.me.drop, null, { timeout: 30000 });
const tot = await p.evaluate(() => window.__ss.G.jrH.length);
check(tot >= 10, `byn har ${tot} hus`);
check(await p.evaluate(() => document.querySelector('#btnTackle span').textContent === '🎁' && !document.getElementById('btnTackle').hidden), 'knappen är 🎁 Kasta');
// styr: ingen bromsning, kasta perfekt vid de flesta, för tidigt vid hus 2, hoppa över hus 4
await p.evaluate(() => {
  const G = window.__ss.G; window.__shot = 0;
  window.__push = setInterval(() => {
    const R = G.me.R; if (G.mode !== 'run' || R.done) return; if (!R.air) R.v = Math.max(R.v, 17);
    const i = G.jrH.findIndex((x) => x.st === 0 && x.h.s - R.s > 28); if (i < 0) return; const x = G.jrH[i], d = x.h.s - R.s;
    if (i === 3) return;                                                   // hoppa över
    if (i === 1 ? d < 76 && d > 69 : d <= 50 && d >= 46) document.getElementById('btnTackle').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  }, 30);
});
await p.waitForFunction(() => { const G = window.__ss.G, x = G.jrH.find((y) => y.st === 0 && y.h.s - G.me.R.s > 28); return x && x.ring.visible && x.mat.color.getHex() === 0x4fe36a; }, null, { timeout: 60000 });
await p.screenshot({ path: out + 'ring.png' });
await p.waitForFunction(() => window.__ss.G.mode === 'end', null, { timeout: 150000 });
await p.evaluate(() => clearInterval(window.__push));
await p.waitForFunction(() => !document.getElementById('results').hidden, null, { timeout: 10000 }); await p.waitForTimeout(1500);
await p.screenshot({ path: out + 'res.png' });
const r = await p.evaluate(() => ({ st: window.__ss.G.jrH.map((x) => x.st), n: window.__ss.G.jrN, perf: window.__ss.G.jrPerf, title: document.getElementById('resTitle').innerText, sub: document.getElementById('resSub').innerText, msgs: document.getElementById('resMsgs').innerText, jr: window.__ss.save.jr, stars: document.querySelectorAll('#resStars i.on').length }));
check(r.st[1] === 2, `hus 2: för tidigt = miss (${r.st[1]})`);
check(r.st[3] === 3, `hus 4: överhoppat (${r.st[3]})`);
check(r.n === tot - 2 && r.perf >= tot - 3, `levererade ${r.n} av ${tot}, ${r.perf} perfekta`);
check(new RegExp(`${r.n}\\D+${tot}`).test(r.title) && r.jr.best === r.n && r.jr.runs === 1, `resultatet: «${r.title}» / «${r.sub}» / ${r.stars} stjärnor`);
const h = await p.evaluate(() => window.__h);
for (const e of ['runda_start', 'runda_perfekt', 'runda_slut:' + r.stars]) check(h.includes(e), `mätning: ${e}`);
// tackla-knappen är tillbaka i ett vanligt lopp
await p.click('#btnMenu'); await p.waitForTimeout(800);
check(await p.evaluate(() => document.querySelector('#btnTackle span').textContent === '💥'), 'knappen är 💥 igen på startskärmen/vanliga banor');
for (const x of ok) console.log('✓', x); for (const x of bad) console.log('✗', x);
console.log(`${ok.length} gröna, ${bad.length} röda`); if (errs.length) console.log('FEL:', errs.join(' | '));
await b.close();
