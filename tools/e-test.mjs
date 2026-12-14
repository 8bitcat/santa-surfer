// Provspelning av utbyggnaden Norrskensglaciären (EXPANSION.md): världsknappen, kartan, uppdragen, händelsen, butiken,
// köpet «aurora», ett glaciärlopp med bot och resultatet. Skärmbilder i shots/e-*.png. Slutkod 1 vid fel.
//   node tools/serve.mjs 8971  &&  node tools/e-test.mjs [sv|en] [port]
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', port = process.argv[3] || '8971', P = (n) => `D:/GamesProjects/santa-surfer/shots/e-${lang}-${n}.png`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [], fel = [];
const ok = (v, m) => { if (!v) fel.push(m); console.log((v ? '✓ ' : '✗ ') + m); };
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: lang === 'sv' ? 'sv-SE' : 'en-US' });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); }); p.on('response', (r) => { if (r.status() === 404 && !/\/audio\//.test(r.url())) errs.push('404 ' + r.url()); });
// en spelare som klarat bana 6 (glaciären öppen men inte besökt), svit 8 dagar, vunnit ett Grand Snow Prix
await p.addInitScript(() => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 7, sel: 7, coins: 24000, up: { hill: 7, sled: 7, trail: 4, income: 3 }, stars: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 3, 6: 2 }, races: 30, wins: 9, streak: { n: 8, last: '2026-12-19', best: 8 }, gp: { races: 3, wins: 1, podium: 2, best: 1 }, daily: { step: 2, last: '2026-12-20' } })); } });
const go = async (q = '') => { await p.goto(`http://localhost:${port}/?lang=${lang}&testkop=1&idag=2026-12-20&snabb=6${q}`); await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(2200); if (!(await p.locator('#panel').isHidden())) { await p.click('#panelClose'); await p.waitForTimeout(400); } };
await go();
await p.screenshot({ path: P('1-start') });
ok(/Norrsken|Aurora/.test(await p.textContent('#btnWorld')) && (await p.locator('#btnWorld .newtag').count()) === 1, 'världsknappen visar glaciären med NY!');
ok(!(await p.locator('#evBanner').isHidden()), 'Norrskensveckan syns på startskärmen (20 dec)');
ok(!(await p.locator('#missionBadge').isHidden()), 'uppdragsmärket syns (svit 7 och GP-vinst redan klara)');
// glaciären
await p.click('#btnWorld'); await p.waitForTimeout(1800);
await p.screenshot({ path: P('2-glaciar-meny') });
const st = await p.evaluate(() => ({ w: window.__ss.save.world, seen: window.__ss.save.w2.seen, theme: window.__ss.G.T.theme, w2: window.__ss.G.w2, orb: !!window.__ss.G.T.objs.find((o) => o.orb) }));
ok(st.w === 2 && st.seen && st.theme === 'norr' && st.w2 === 1 && st.orb, 'glaciärbana 1 laddad (tema norr, kula finns, sedd)');
await p.click('#lvlRibbon'); await p.waitForTimeout(700); await p.screenshot({ path: P('3-karta-glaciar') });
await p.click('.wtabs [data-w="1"]'); await p.waitForTimeout(500); await p.screenshot({ path: P('3b-karta-tomteland') });
await p.click('#panelClose'); await p.waitForTimeout(400);
// uppdragen
await p.click('#btnMissions'); await p.waitForTimeout(700); await p.screenshot({ path: P('4-uppdrag') });
const c0 = await p.evaluate(() => window.__ss.save.coins);
const n = await p.locator('[data-claim]').count(); ok(n >= 2, `uppdrag att hämta: ${n}`);
await p.click('[data-claim]'); await p.waitForTimeout(400);
ok((await p.evaluate(() => window.__ss.save.coins)) > c0, 'Hämta ger mynt');
await p.click('#panelClose'); await p.waitForTimeout(300);
// händelsen
await p.click('#evBanner'); await p.waitForTimeout(700); await p.screenshot({ path: P('5-handelse') });
const c1 = await p.evaluate(() => window.__ss.save.coins); await p.click('#evGift'); await p.waitForTimeout(400);
ok((await p.evaluate(() => window.__ss.save.coins)) - c1 === 1500, 'händelsens gåva dag 3 = 1 500 mynt');
await p.click('#panelClose'); await p.waitForTimeout(300);
// butiken + köp aurora (testköp)
await p.click('#btnCoins'); await p.waitForTimeout(700); await p.screenshot({ path: P('6-butik') });
await p.click('[data-buy="aurora"]'); await p.waitForTimeout(900);
const k = await p.evaluate(() => ({ kop: window.__ss.save.kop.aurora, suit: window.__ss.save.suit }));
ok(k.kop && k.suit === 11, 'köpet aurora: ägt och Polarstjärnetomten vald');
await p.click('#panelClose'); await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('.side-btn[data-panel="santas"]').click()); await p.waitForTimeout(700); await p.screenshot({ path: P('7-tomtar') });
await p.click('#panelClose'); await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('.side-btn[data-panel="rivals"]').click()); await p.waitForTimeout(700); await p.screenshot({ path: P('7b-rivaler') });
await p.click('#panelClose'); await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('.side-btn[data-panel="workshop"]').click()); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('#panelBody').scrollTo(0, 400)); await p.waitForTimeout(300); await p.screenshot({ path: P('7c-verkstan') });
await p.click('#panelClose'); await p.waitForTimeout(300);
// ett glaciärlopp med bot som styr mot kulan
await p.evaluate(() => document.getElementById('btnPlay').click()); await p.waitForTimeout(500);
await p.waitForFunction(() => { const d = window.__ss.G.me.drop; return !d || d.u > 0.85; }, null, { timeout: 15000 }); await p.keyboard.press('Space');
await p.evaluate(async () => {
  const { botInput } = await import('/js/bot.js'); const { G } = window.__ss; const orb = G.T.objs.find((o) => o.orb);
  const press = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); let held = new Set();
  setInterval(() => { if (G.mode !== 'run') return; const i = botInput(G.me.R, 1); const d = orb.s - G.me.R.s; if (d > 0 && d < 60 && !G.me.R.air) i.steer = Math.max(-1, Math.min(1, (orb.dx - G.me.R.dx) * 0.8));
    const want = new Set(); if (i.steer < -0.3) want.add('ArrowLeft'); if (i.steer > 0.3) want.add('ArrowRight'); if (i.flip > 0) want.add('ArrowUp');
    for (const x of held) if (!want.has(x)) press(x, false); for (const x of want) if (!held.has(x)) press(x, true); held = want; }, 30);
});
for (const t of [3, 9, 16]) { await p.waitForTimeout(t === 3 ? 3000 : 6500); await p.screenshot({ path: P(`8-lopp-${t}`) }); }
await p.waitForSelector('#results:not([hidden])', { timeout: 200000 }).catch(() => {});
await p.waitForTimeout(800); await p.screenshot({ path: P('9-resultat') });
const r = await p.evaluate(() => { const { G, save } = window.__ss; return { res: G.results, w2: save.w2, ev: save.ev, title: document.getElementById('levelTitle').textContent }; });
console.log(JSON.stringify(r));
ok(r.res && r.res.fin, 'glaciärloppet gick i mål');
ok(r.w2.stars[1] >= 1 && r.w2.level === 2, 'glaciärbana 2 öppnad');
console.log(errs.length ? 'KONSOLFEL:\n' + [...new Set(errs)].join('\n') : 'inga konsolfel');
if (errs.length) fel.push('konsolfel');
await b.close();
console.log(fel.length ? `✗ ${fel.length} fel` : '✓ ALLT GRÖNT');
process.exit(fel.length ? 1 : 0);
