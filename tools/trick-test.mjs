// Provspelning av s8 (Trick): Trickparken från Lägen, volt + skruv + grepp i samma hopp (kombination ×2), ett grepp som
// hålls kvar till landningen (krasch med eget besked), tiden som tar slut efter 60 s och resultatet.
//   node tools/trick-test.mjs [sv|en] [390|430]      (servern: node tools/serve.mjs 8964)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844;
const out = `D:/GamesProjects/santa-surfer/shots/t-${lang}-${W}-`;
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ok = [], bad = [], errs = []; const check = (c, m) => (c ? ok : bad).push(m);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.clear(); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 5, sel: 4, coins: 300, races: 9, hints: { guide: 1, steer: 1, flip: 1, tackle: 1 } })); } window.__h = []; let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { real = { ...v, h: (n) => window.__h.push(n) }; } }); });
await p.goto(`http://localhost:8964/?lang=${lang}&api=http://127.0.0.1:1`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])'); await p.waitForTimeout(1500);
if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
await p.waitForTimeout(400);
await p.click('#btnModes'); await p.waitForTimeout(400);
check(await p.evaluate(() => { const el = document.querySelector('#panel [data-mode="park"]'); return !!el && !el.classList.contains('locked') && !!el.querySelector('.mdot'); }), 'Lägen: Trickparken är öppen på bana 5 och har en prick');
await p.click('#panel [data-mode="park"]'); await p.waitForTimeout(500);
check(await p.evaluate(() => document.querySelectorAll('.tricks li').length === 4), 'rutan förklarar volt, skruv, grepp och kombination');
await p.screenshot({ path: out + 'ruta.png' });
await p.click('#parkGo');
await p.waitForFunction(() => window.__ss.G.mode === 'run' && !window.__ss.G.me.drop, null, { timeout: 30000 });
check(await p.evaluate(() => window.__ss.G.park && window.__ss.G.riders.length === 1 && window.__ss.G.T.objs.filter((o) => o.k === 'ramp').length >= 25), 'parken: ensam i backen, många hopp');
// styr med tangenterna: i varje hopp volt + skruv i 0,2 s och grepp i 0,4 s; i hopp 3 hålls greppet kvar till landningen
await p.evaluate(() => {
  const G = window.__ss.G, key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
  window.__fl = []; new MutationObserver(() => { for (const f of document.querySelectorAll('#flashes .flash')) if (!window.__fl.includes(f.textContent)) window.__fl.push(f.textContent); }).observe(document.getElementById('flashes'), { childList: true });
  window.__jump = 0; window.__shotGrab = false; let wasAir = false;
  window.__drv = setInterval(() => {
    const R = G.me.R; if (G.mode !== 'run' || R.done) return;
    if (!R.air && R.v < 18) R.v = 18;
    if (R.air && !wasAir) window.__jump++;
    wasAir = R.air;
    const big = R.air && R.airT < 0.2, hold = window.__jump === 3 ? R.air : R.air && R.airT < 0.4;
    key('ArrowUp', big); key('KeyX', big); key('KeyG', hold);
  }, 16);
});
await p.waitForFunction(() => { const R = window.__ss.G.me.R; return R.grab && R.air && R.grabT > 0.15; }, null, { timeout: 30000 });
await p.screenshot({ path: out + 'grepp.png' });
await p.waitForFunction(() => window.__ss.G.mode === 'end', null, { timeout: 120000 });
await p.evaluate(() => clearInterval(window.__drv));
const run = await p.evaluate(() => { const R = window.__ss.G.me.R; return { t: R.finishT, pts: R.trickPts, flips: R.flips, spins: R.spins, grabs: R.grabs, combo: R.combo, jumps: window.__jump, fl: window.__fl }; });
check(Math.abs(run.t - 60) < 0.2, `tiden tar slut efter 60 s (${run.t.toFixed(1)} s, ${run.jumps} hopp)`);
check(run.spins >= 3 && run.grabs >= 3 && run.flips >= 3, `trick: ${run.flips} volter, ${run.spins} skruvar, ${run.grabs} grepp`);
const combo = run.fl.find((x) => /×\s?2/.test(x) && x.includes('+'));
check(!!combo, `kombinationen syns: «${combo || run.fl.slice(0, 4).join(' | ')}»`);
check(run.fl.some((x) => /greppet|grab before/i.test(x)), 'grepp kvar vid landningen ger eget besked');
check(run.fl.some((x) => /Tiden är ute|Time's up/.test(x)), '«Tiden är ute!» visas');
await p.waitForFunction(() => !document.getElementById('results').hidden, null, { timeout: 10000 }); await p.waitForTimeout(1500);
await p.screenshot({ path: out + 'res.png' });
const r = await p.evaluate(() => ({ title: document.getElementById('resTitle').innerText, sub: document.getElementById('resSub').innerText, msgs: document.getElementById('resMsgs').innerText, park: window.__ss.save.park, stars: document.querySelectorAll('#resStars i.on').length, next: document.getElementById('btnNext').hidden }));
check(r.park.best === run.pts && r.park.runs === 1 && new RegExp(run.pts.toLocaleString(lang === 'sv' ? 'sv-SE' : 'en-US').replace(/\s/g, '\\s')).test(r.title), `resultatet: «${r.title}» / «${r.sub}» / ${r.stars} stjärnor`);
check(/🏆/.test(r.msgs) && /🤸/.test(r.msgs) && r.next, 'ligapoäng och trickraden i resultatet, ingen «Nästa bana»');
const h = await p.evaluate(() => window.__h);
for (const e of ['park_start', 'trick_kombo3', 'trick_skruv', 'trick_grepp', 'park_slut:' + r.stars]) check(h.includes(e), `mätning: ${e}`);
for (const x of ok) console.log('✓', x); for (const x of bad) console.log('✗', x);
console.log(`${ok.length} gröna, ${bad.length} röda`); if (errs.length) console.log('FEL:', errs.join(' | '));
await b.close();
