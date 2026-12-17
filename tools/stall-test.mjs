// Provspelning av s4 (Renstallet): knappen, rutan, renlav i ett lopp, mata, spannet, farten i starten och Stjärnans ljus i natten.
//   node tools/stall-test.mjs [sv|en] [390|430]      (servern: node tools/serve.mjs 8964)
// Skärmbilder i shots/s-*.png.
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844;
const out = `D:/GamesProjects/santa-surfer/shots/s-${lang}-${W}-`;
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ok = [], bad = [], errs = []; const check = (c, m) => (c ? ok : bad).push(m);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => {
  if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.clear(); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 6, sel: 3, coins: 300, races: 9, hints: { guide: 1, steer: 1, flip: 1, tackle: 1 } })); }
  window.__h = []; window.__fl = []; let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { real = { ...v, h: (n) => window.__h.push(n) }; } });
  addEventListener('DOMContentLoaded', () => new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.textContent) window.__fl.push(n.textContent); }).observe(document.getElementById('floaters'), { childList: true }));
});
await p.goto(`http://localhost:8964/?lang=${lang}&api=http://127.0.0.1:1&snabb=2`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])'); await p.waitForTimeout(1500);
if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
await p.waitForTimeout(400);
await p.screenshot({ path: out + 'meny.png' });
const g = await p.evaluate(() => { const el = document.getElementById('btnStall'), r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { inne: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, top: !!hit && (hit === el || el.contains(hit)), badge: !document.getElementById('stallBadge').hidden, w: Math.round(r.width), h: Math.round(r.height), txt: el.innerText.replace(/\n/g, ' ') }; });
check(g.inne && g.top, `knappen Renar inne och överst (${g.w}×${g.h}, «${g.txt}»)`);
check(g.badge, 'knappen har en prick (nya renar)');
await p.click('#btnStall'); await p.waitForTimeout(600);
await p.screenshot({ path: out + 'stall1.png' });
let st = await p.evaluate(() => ({ s: window.__ss.save.stall, cards: document.querySelectorAll('#panel .rcard.ren').length, locked: document.querySelectorAll('#panel .rcard.locked').length, feedDis: [...document.querySelectorAll('#panel [data-feed]')].every((x) => x.disabled) }));
check(st.cards === 3 && st.locked === 3, `rutan: 3 renar (Blixten, Kanel, Stjärnan) och 3 låsta (${st.cards}/${st.locked})`);
check(st.s.team.length === 3, `spannet: ${st.s.team.join(', ')}`);
check(st.feedDis, 'mata går inte utan renlav');
await p.click('#panelClose'); await p.waitForTimeout(300);
check(await p.evaluate(() => document.getElementById('stallBadge').hidden), 'pricken borta när renarna är sedda');

// ett lopp på bana 3: styr mot renlaven
await p.click('#btnPlay', { force: true });
await p.waitForFunction(() => window.__ss.G.mode === 'run', null, { timeout: 30000 });
const nLich = await p.evaluate(() => window.__ss.G.T.objs.filter((o) => o.lichen).length);
await p.evaluate(() => { const G = window.__ss.G; window.__push = setInterval(() => { const R = G.me.R; if (G.mode !== 'run' || R.done) return; if (!R.air) R.v = Math.max(R.v, 22); const o = G.T.objs.find((x) => x.lichen && x.s > R.s - 1 && x.s < R.s + 25 && !R.taken.has(x.id)); if (o) R.dx += (o.dx - R.dx) * 0.5; }, 30); });
await p.waitForFunction(() => window.__ss.G.T.objs.some((o) => o.lichen && window.__ss.G.me.R.s > o.s - 14 && window.__ss.G.me.R.s < o.s - 4), null, { timeout: 60000 });
await p.screenshot({ path: out + 'lav.png' });
await p.waitForFunction(() => window.__ss.G.mode === 'end', null, { timeout: 120000 });
await p.evaluate(() => clearInterval(window.__push));
await p.waitForFunction(() => !document.getElementById('results').hidden, null, { timeout: 10000 }); await p.waitForTimeout(1200);
await p.screenshot({ path: out + 'res.png' });
const r1 = await p.evaluate(() => ({ msgs: document.getElementById('resMsgs').innerText, lichen: window.__ss.save.stall.lichen, fl: window.__fl }));
check(nLich >= 2, `banan har ${nLich} renlav`);
check(r1.lichen >= 1 && /🌿/.test(r1.msgs), `renlav till stallet: ${r1.lichen} («${(r1.msgs.match(/.*🌿.*/) || [''])[0]}»)`);
check(r1.fl.some((x) => /🦌 \+3 km\/h/.test(x)), `farten i starten visas (${r1.fl.filter((x) => /🦌/.test(x)).join(', ')})`);
check(r1.fl.some((x) => /🌿 \+1/.test(x)), 'renlaven visas när den tas');

// mata och spannet
await p.click('#btnMenu'); await p.waitForTimeout(600);
await p.evaluate(() => { window.__ss.save.stall.lichen += 20; });
await p.click('#btnStall'); await p.waitForTimeout(500);
const before = await p.evaluate(() => window.__ss.save.stall.lichen);
await p.click('#panel [data-feed="blixt"]'); await p.waitForTimeout(400);
st = await p.evaluate(() => window.__ss.save.stall);
check(st.rens.blixt === 2 && st.lichen === before - 6, `matad: Blixten nivå ${st.rens.blixt}, renlav ${before} → ${st.lichen}`);
await p.click('#panel [data-team="kanel"]'); await p.waitForTimeout(300);
st = await p.evaluate(() => window.__ss.save.stall);
check(st.team.length === 2 && !st.team.includes('kanel'), `Kanel ut ur spannet (${st.team.join(', ')})`);
await p.screenshot({ path: out + 'stall2.png' });
await p.click('#panel [data-team="kanel"]'); await p.waitForTimeout(300);
st = await p.evaluate(() => window.__ss.save.stall);
check(st.team.length === 3, `Kanel tillbaka (${st.team.join(', ')}), bonus ${await p.evaluate(() => document.querySelector('.stalltop').innerText.replace(/\n/g, ' '))}`);
await p.click('#panelClose'); await p.waitForTimeout(300);

// Stjärnan på glaciärbana 1 (natt)
await p.evaluate(() => window.__ss.fx.toMenu(5, 1, 2)); await p.waitForTimeout(1200);
const light = await p.evaluate(() => { const m = window.__ss.G.me.m; return { theme: window.__ss.G.T.theme, star: !!m.renStar, lamp: m.root.children.some((x) => x.isPointLight) }; });
check(light.theme === 'norr' && light.star && light.lamp, `Stjärnan lyser på glaciären (${JSON.stringify(light)})`);
await p.click('#btnPlay', { force: true });
await p.waitForFunction(() => window.__ss.G.mode === 'run', null, { timeout: 30000 }); await p.waitForTimeout(1500);
await p.screenshot({ path: out + 'natt.png' });
const h = await p.evaluate(() => window.__h);
for (const e of ['renlav', 'ren_matad', 'ren_spann']) check(h.includes(e), `mätning: ${e}`);
for (const x of ok) console.log('✓', x); for (const x of bad) console.log('✗', x);
console.log(`${ok.length} gröna, ${bad.length} röda`); if (errs.length) console.log('FEL:', errs.join(' | '));
await b.close();
