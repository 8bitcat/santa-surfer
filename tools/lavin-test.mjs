// Provspelning av s3 (Lavinen): knappen på startskärmen, rutan, ett lopp där lavinen tar tomten och ett där tomten kommer undan.
//   node tools/lavin-test.mjs [sv|en] [390|430]      (servern: node tools/serve.mjs 8964)
// Skärmbilder i shots/l-*.png.
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844;
const out = `D:/GamesProjects/santa-surfer/shots/l-${lang}-${W}-`;
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ok = [], bad = [], errs = []; const check = (c, m) => (c ? ok : bad).push(m);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.clear(); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 4, sel: 3, coins: 300, races: 6, hints: { guide: 1, steer: 1, flip: 1, tackle: 1 } })); } window.__h = []; let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { real = { ...v, h: (n) => window.__h.push(n) }; } }); });
await p.goto(`http://localhost:8964/?lang=${lang}&api=http://127.0.0.1:1&snabb=3`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])'); await p.waitForTimeout(1500);
if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
await p.waitForTimeout(400);
await p.screenshot({ path: out + 'meny.png' });
// knappen: helt inne på skärmen och överst
const g = await p.evaluate(() => { const el = document.getElementById('btnModes'), r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { inne: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, top: !!hit && (hit === el || el.contains(hit)), badge: !document.getElementById('modesBadge').hidden, w: Math.round(r.width), h: Math.round(r.height), txt: el.innerText.replace(/\n/g, ' ') }; });
check(g.inne && g.top, `knappen Lägen inne och överst (${g.w}×${g.h}, «${g.txt}»)`);
check(g.badge, 'knappen har en prick före dagens första åk');
await p.click('#btnModes'); await p.waitForTimeout(500);
await p.screenshot({ path: out + 'lagen.png' });
check(await p.evaluate(() => document.querySelectorAll('#panel [data-mode]').length === 4 && !!document.querySelector('#panel [data-mode="lavin"] .mdot')), 'Lägen: fyra kort, Lavinen har en prick');
await p.click('#panel [data-mode="lavin"]'); await p.waitForTimeout(600);
await p.screenshot({ path: out + 'ruta.png' });
check(await p.locator('#lavGo').isVisible(), 'rutan har knappen för att åka');

const race = async (n, push) => {
  await p.waitForFunction(() => window.__ss.G.mode === 'run' && !window.__ss.G.me.drop, null, { timeout: 30000 });
  await p.evaluate((push) => { const G = window.__ss.G; window.__push = setInterval(() => { const R = G.me.R; if (G.mode === 'run' && !R.air && !R.done) R.v = push > 0 ? Math.max(R.v, push) : Math.min(R.v, -push); }, 40); }, push);
  await p.waitForTimeout(1500);
  const pill = await p.evaluate(() => { const el = document.getElementById('lavGap'); return { vis: !el.hidden, txt: el.textContent }; });
  await p.screenshot({ path: out + `lopp${n}.png` });
  let near = false;
  if (push < 0) {
    await p.waitForFunction(() => { const G = window.__ss.G; return G.mode !== 'run' || (G.me.R.s - G.av.s) < 9; }, null, { timeout: 60000 });
    near = await p.evaluate(() => document.getElementById('lavGap').classList.contains('near'));
    await p.screenshot({ path: out + `nara${n}.png` });
  }
  await p.waitForFunction(() => window.__ss.G.mode === 'end', null, { timeout: 120000 });
  await p.evaluate(() => clearInterval(window.__push));
  await p.waitForTimeout(500); await p.screenshot({ path: out + `tagen${n}.png` });
  await p.waitForFunction(() => !document.getElementById('results').hidden, null, { timeout: 10000 }); await p.waitForTimeout(1500);
  await p.screenshot({ path: out + `res${n}.png` });
  return { pill, near, title: await p.evaluate(() => document.getElementById('resTitle').innerText), sub: await p.evaluate(() => document.getElementById('resSub').innerText), msgs: await p.evaluate(() => document.getElementById('resMsgs').innerText), s: await p.evaluate(() => window.__ss.G.me.R.s), lav: await p.evaluate(() => window.__ss.save.lav) };
};
await p.click('#lavGo');
const r1 = await race(1, -9);
check(r1.pill.vis && /\d/.test(r1.pill.txt), `lopp 1: avståndet till lavinen syns («${r1.pill.txt}»)`);
check(r1.near, 'lopp 1: rött när lavinen är nära');
check(/🏔️/.test(r1.title) && /\d/.test(r1.sub), `lopp 1: tagen – «${r1.title}» / «${r1.sub}»`);
check(r1.lav.best === Math.round(r1.s) && r1.lav.runs === 1, `lopp 1: dagens längsta sparat (${r1.lav.best} m)`);
await p.click('#btnAgain'); await p.waitForTimeout(800);
const r2 = await race(2, 42);
check(/🎉/.test(r2.title), `lopp 2: kom undan – «${r2.title}» / «${r2.sub}» / ${r2.msgs.replace(/\n/g, ' | ').slice(0, 140)}`);
check(r2.lav.best === 4400 && r2.lav.ever === 4400 && r2.lav.runs === 2, `lopp 2: dagens och alla tiders längsta 4 400 m (${r2.lav.best}/${r2.lav.ever})`);
const gc = await p.evaluate(() => window.SSGC.lage().poang['santasurfer.lb.avalanche']);
check(gc === 4400, `Game Center: dagslistan får ${gc}`);
const h = await p.evaluate(() => window.__h);
for (const e of ['lavin_start', 'lavin_tagen', 'lavin_undan']) check(h.includes(e), `mätning: ${e}`);
await p.click('#btnMenu'); await p.waitForTimeout(800);
await p.click('#btnModes'); await p.waitForTimeout(500);
check(await p.evaluate(() => !document.querySelector('#panel [data-mode="lavin"] .mdot') && /4[\s,.]?400/.test(document.querySelector('#panel [data-mode="lavin"]').innerText)), 'Lavinens kort: ingen prick efter dagens åk och dagens längsta syns');
for (const x of ok) console.log('✓', x); for (const x of bad) console.log('✗', x);
console.log(`${ok.length} gröna, ${bad.length} röda`); if (errs.length) console.log('FEL:', errs.join(' | '));
await b.close();
