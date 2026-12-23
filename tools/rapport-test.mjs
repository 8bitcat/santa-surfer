// Provspelning av rapportens förslag (16 dec): startskärm, paus, resultat, butik, erbjudande, mätning.
//   node tools/rapport-test.mjs [sv|en] [390|430] [ny|bana7]     (servern: node tools/serve.mjs)
// Skärmbilder i shots/r-*.png. Mätningens händelser fångas (stats8 skickar aldrig från tester) och skrivs ut.
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), who = process.argv[4] || 'bana7';
const H = W === 430 ? 932 : 844;
const out = 'D:/GamesProjects/santa-surfer/shots/r-';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const errs = [], ok = [], bad = [];
const check = (c, msg) => (c ? ok : bad).push(msg);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: lang === 'sv' ? 'sv-SE' : 'en-US' });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const SAVE = who === 'ny' ? {} : { level: 7, sel: 7, coins: 2400, up: { hill: 5, sled: 5, trail: 3, income: 2 }, stars: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 3, 6: 2 }, best: { 7: 820 }, races: 9, wins: 3, days: 3, sessions: 4, hints: { guide: 1, steer: 1, flip: 1 }, streak: { n: 3, last: '2000-01-01', best: 3 }, daily: { step: 2, last: '2099-01-01' } };
await p.addInitScript((s) => {
  localStorage.setItem('santasurfer.save', JSON.stringify(s));
  window.__h = [];
  let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { const P = (n) => window.__h.push(n), S = (x) => String(x || '').split('.').pop(); real = { ...v, h: P, butik: () => P('butik_oppnad'), kopStart: (k) => P('kop_start:' + S(k)), kop: (k) => P('kop:' + S(k)), kopAvbrutet: (k) => P('kop_avbrutet:' + S(k)), kopFel: (k) => P('kop_fel:' + S(k)), kopVantar: (k) => P('kop_vantar:' + S(k)), aterstall: () => P('aterstall'), flerSpel: () => P('fler_spel_tryck'), betyg: (x) => P('betyg_' + (x === 'visad' ? 'fragad' : x)) }; } });
}, SAVE);
await p.goto(`http://localhost:8964/?lang=${lang}&testkop=1`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 });
await p.waitForTimeout(2500);
if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
await p.waitForTimeout(500);
const tag = `${lang}-${W}-${who}`;
await p.screenshot({ path: out + `start-${tag}.png` });

// knapparna på startskärmen: helt inne på skärmen och inte bakom något annat
const geo = await p.evaluate(() => {
  const res = [];
  for (const el of document.querySelectorAll('#menu button')) {
    if (el.offsetParent === null) continue;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const hit = document.elementFromPoint(cx, cy), top = hit && (hit === el || el.contains(hit));
    res.push({ id: el.id || el.dataset.panel || el.className.split(' ')[0], inne: r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0 && r.bottom <= innerHeight + 0.5, top, w: Math.round(r.width), h: Math.round(r.height) });
  }
  return res;
});
for (const g of geo) check(g.inne && g.top, `knapp ${g.id} ${g.inne ? 'inne' : 'UTANFÖR'} ${g.top ? 'överst' : 'BAKOM'} (${g.w}×${g.h})`);
// telefonhöjd: notch + hemlinje (~93 punkter) som webbläsaren inte drar av
await p.setViewportSize({ width: W, height: H - 93 }); await p.waitForTimeout(600);
await p.screenshot({ path: out + `start-safe-${tag}.png` });
const geo2 = await p.evaluate(() => [...document.querySelectorAll('#menu button')].filter((el) => el.offsetParent).map((el) => { const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { id: el.id || el.dataset.panel || el.className.split(' ')[0], inne: r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0 && r.bottom <= innerHeight + 0.5, top: !!hit && (hit === el || el.contains(hit)) }; }));
for (const g of geo2) check(g.inne && g.top, `telefonhöjd: ${g.id} ${g.inne ? 'inne' : 'UTANFÖR'} ${g.top ? 'överst' : 'BAKOM'}`);
await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(400);

// butiken från mynten och från menyn
await p.click('#btnCoins'); await p.waitForTimeout(600);
await p.screenshot({ path: out + `butik-${tag}.png` });
await p.click('#panelClose'); await p.waitForTimeout(300);
const h1 = await p.evaluate(() => window.__h.slice());
check(h1.includes('butik_oppnad') && h1.includes('butik_fran:mynt'), 'mätning: butik_oppnad + butik_fran:mynt');

// ett lopp: KÖR, starthopp, paus mitt i, fortsätt, sedan låt farten ta slut (ingen styrning)
await p.click('#btnPlay', { force: true }); await p.waitForTimeout(900);
await p.screenshot({ path: out + `torn-${tag}.png` });
await p.waitForFunction(() => window.__ss.G.mode === 'run', null, { timeout: 20000 });
await p.waitForTimeout(2500);
await p.screenshot({ path: out + `lopp-${tag}.png` });
const pb = p.locator('#btnPause');
if (await pb.count() && await pb.isVisible()) {
  await pb.click(); await p.waitForTimeout(500);
  await p.screenshot({ path: out + `paus-${tag}.png` });
  const s1 = await p.evaluate(() => window.__ss.G.me.R.s); await p.waitForTimeout(800); const s2 = await p.evaluate(() => window.__ss.G.me.R.s);
  check(Math.abs(s2 - s1) < 0.01, `paus: tomten står still (${s1.toFixed(1)} → ${s2.toFixed(1)})`);
  await p.click('#pResume'); await p.waitForTimeout(400);
  check(await p.evaluate(() => window.__ss.G.mode === 'run' && !window.__ss.G.paused), 'paus: Fortsätt åker vidare');
} else check(false, 'paus: ⏸ saknas i loppet');
await p.waitForFunction(() => window.__ss.G.mode === 'end' && !document.getElementById('results').hidden, null, { timeout: 120000 });
await p.waitForTimeout(1800);
await p.screenshot({ path: out + `resultat-${tag}.png` });
check(await p.locator('#resExtra .resup').count() > 0 || await p.evaluate(() => window.__ss.G.results.place === 1), 'resultat: uppgraderingen föreslås när man inte vann');
// erbjudandet (p2): låtsas vinna i tredje speltillfället
await p.evaluate(() => { const S = window.__ss; S.save.offer = null; S.save.kop = {}; S.G.results = { ...S.G.results, fin: true, place: 1, n: 6, stars: 3, extraShown: false, offer: S.fx.maybeStartOffer(true) }; S.fx.showResults(); });
await p.waitForTimeout(800);
await p.screenshot({ path: out + `erbjudande-${tag}.png` });
const firstSessions = who === 'ny';   // nya spelaren är i första speltillfället: inget erbjudande än (p2)
check((await p.locator('#resExtra .offer [data-buy="starter"]').count() === 1) !== firstSessions, firstSessions ? 'erbjudande: visas inte i första speltillfället' : 'erbjudande: startpaketet med köpknapp på resultatet');
await p.click('#btnMenu'); await p.waitForTimeout(900);
check(await p.locator('#offerTag').count() === 0, 'erbjudande: ingen nedräkning på Butik (balansrundan 23 dec)');
await p.screenshot({ path: out + `meny-erbjudande-${tag}.png` });
await p.evaluate(() => document.querySelector('.side-btn[data-panel="shop"]').click()); await p.waitForTimeout(700);
await p.screenshot({ path: out + `butik-erbjudande-${tag}.png` });
check(await p.evaluate(() => !!document.querySelector('#panelBody [data-buy="starter"]') && !document.querySelector('#panelBody [data-timer]')), 'butik: startpaketet ligger kvar, utan nedräkning');
const hm = await p.evaluate(() => window.__h.slice());
console.log('händelser:', hm.join(' '));
console.log(`${ok.length} gröna, ${bad.length} röda`);
for (const x of bad) console.log('✗ ' + x);
console.log(errs.length ? 'FEL:\n' + errs.join('\n') : 'inga fel i konsolen');
await b.close();
