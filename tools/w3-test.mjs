// Provspelning av 1.2 Pepparkaksbergen (EXPANSION-3.md): världsknappen, kartan med tre flikar, butiken (candy, sweetkit,
// coins4), händelsen Pepparkaksfesten, ett pepparkakslopp med bot mot guldhjärtat, och guiden (regel 1c) på en ny spelare.
//   node tools/serve.mjs 8971  &&  node tools/w3-test.mjs [sv|en|de|…] [port]
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', port = process.argv[3] || '8971', P = (n) => `D:/GamesProjects/santa-surfer/shots/w3-${lang}-${n}.png`;
const bara = process.argv[4] || '';   // 'meny' = bara skärmbilderna av menyerna (språkkoll), inget lopp
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [], fel = [];
const ok = (v, m) => { if (!v) fel.push(m); console.log((v ? '✓ ' : '✗ ') + m); };
const ctx = async () => b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const watch = (p) => { p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text()); }); };
const c = await ctx(); const p = await c.newPage(); watch(p);
// en spelare som klarat glaciärbana 6 (Pepparkaksbergen öppen, inte besökt)
await p.addInitScript(() => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 12, sel: 12, coins: 30000, up: { hill: 9, sled: 9, trail: 5, income: 4 }, stars: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 3, 6: 2 }, races: 60, wins: 20, w2: { level: 7, sel: 7, stars: { 1: 3, 2: 2, 3: 2, 4: 1, 5: 3, 6: 2 }, best: {}, orbs: [1, 2], seen: true }, hints: { guide: 1 }, streak: { n: 2, last: '2027-01-09', best: 8 }, daily: { step: 2, last: '2027-01-10' } })); } });
const go = async (q = '') => { await p.goto(`http://localhost:${port}/?lang=${lang}&testkop=1&idag=2027-01-10&snabb=6${q}`); await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(2200); if (!(await p.locator('#panel').isHidden())) { await p.click('#panelClose'); await p.waitForTimeout(400); } };
await go();
await p.screenshot({ path: P('1-start') });
ok((await p.locator('#btnWorld .newtag').count()) === 1, 'världsknappen har NY! (Pepparkaksbergen öppen)');
ok(!(await p.locator('#evBanner').isHidden()), 'händelsebanderollen syns (10 jan = Pepparkaksfesten)');
await p.click('#btnWorld'); await p.waitForTimeout(2000);
await p.screenshot({ path: P('2-meny') });
const st = await p.evaluate(() => ({ w: window.__ss.save.world, seen: window.__ss.save.w3.seen, theme: window.__ss.G.T.theme, wn: window.__ss.G.wn, wl: window.__ss.G.wl, heart: !!window.__ss.G.T.objs.find((o) => o.orb), obst: [...new Set(window.__ss.G.T.objs.map((o) => o.type).filter(Boolean))] }));
console.log(JSON.stringify(st));
ok(st.w === 3 && st.seen && st.theme === 'peppar' && st.wn === 3 && st.wl === 1 && st.heart, 'pepparkaksbana 1 laddad (tema peppar, hjärta finns, sedd)');
await p.click('#lvlRibbon'); await p.waitForTimeout(700); await p.screenshot({ path: P('3-karta') });
ok((await p.locator('.wtabs [data-w]').count()) === 3, 'kartan har tre flikar');
await p.click('#panelClose'); await p.waitForTimeout(400);
await p.click('#btnMissions'); await p.waitForTimeout(700); await p.screenshot({ path: P('4-uppdrag') });
await p.click('#panelClose'); await p.waitForTimeout(300);
await p.click('#evBanner'); await p.waitForTimeout(700); await p.screenshot({ path: P('5-handelse') });
ok(/🍪/.test(await p.textContent('#panelBody')), 'händelsepanelen visar Pepparkaksfesten');
await p.click('#panelClose'); await p.waitForTimeout(300);
await p.click('#btnCoins'); await p.waitForTimeout(700); await p.screenshot({ path: P('6-butik') });
ok((await p.locator('[data-buy="candy"]').count()) === 1 && (await p.locator('[data-buy="sweetkit"]').count()) === 1 && (await p.locator('[data-buy="coins4"]').count()) === 1, 'butiken har candy, sweetkit och coins4');
await p.locator('[data-buy="candy"]').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: P('6b-butik-peppar') });
if (bara === 'meny') { console.log(errs.length ? 'KONSOLFEL:\n' + [...new Set(errs)].join('\n') : 'inga konsolfel'); await b.close(); process.exit(fel.length || errs.length ? 1 : 0); }
await p.click('[data-buy="sweetkit"]'); await p.waitForTimeout(900);
ok(await p.evaluate(() => !!window.__ss.save.kop.sweetkit), 'köpet sweetkit ägt');
await p.screenshot({ path: P('6c-kopt') });
console.log('efter köpet:', JSON.stringify(await p.evaluate(() => ({ sy: scrollY, close: document.getElementById('panelClose').getBoundingClientRect().toJSON(), panel: !document.getElementById('panel').hidden }))));
await p.evaluate(() => document.getElementById('panelClose').click()); await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('.side-btn[data-panel="santas"]').click()); await p.waitForTimeout(700); await p.screenshot({ path: P('7-tomtar') });
await p.click('#panelClose'); await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('.side-btn[data-panel="rivals"]').click()); await p.waitForTimeout(700); await p.screenshot({ path: P('7b-rivaler') });
await p.click('#panelClose'); await p.waitForTimeout(300);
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
const r = await p.evaluate(() => { const { G, save } = window.__ss; return { res: G.results && { fin: G.results.fin, place: G.results.place }, w3: save.w3 }; });
console.log(JSON.stringify(r));
ok(r.res && r.res.fin, 'pepparkaksloppet gick i mål');
ok(r.w3.stars[1] >= 1 && r.w3.level === 2, 'pepparkaksbana 2 öppnad');
// guiden på en helt ny spelare (regel 1c): varje steg går vidare först när spelaren trycker på knappen
const c2 = await ctx(); const q = await c2.newPage(); watch(q);
await q.goto(`http://localhost:${port}/?lang=${lang}`); await q.waitForSelector('#guide .gcard', { timeout: 60000 });
await q.waitForTimeout(500); await q.screenshot({ path: P('g1') });
await q.click('#gNext'); await q.waitForTimeout(600); await q.screenshot({ path: P('g2-ups') });
await q.click('#ups .up.can', { timeout: 5000 }).catch((e) => fel.push('guide ups: ' + e.message.split('\n')[0])); await q.waitForTimeout(700); await q.screenshot({ path: P('g3-uppdrag') });
await q.click('#btnMissions', { timeout: 5000 }); await q.waitForTimeout(700); await q.screenshot({ path: P('g3b-panel') });
await q.click('#panelClose', { timeout: 5000 }); await q.waitForTimeout(700); await q.screenshot({ path: P('g4-varld') });
await q.click('#btnWorld', { timeout: 5000 }); await q.waitForTimeout(1500); await q.screenshot({ path: P('g5-play') });
ok((await q.locator('#guide').count()) === 1, 'guiden står kvar på sista steget (Kör!)');
await q.click('#btnPlay', { timeout: 5000 }); await q.waitForTimeout(800);
ok((await q.locator('#guide').count()) === 0, 'guiden stängd när spelaren tryckt Kör');
ok(await q.evaluate(() => !!window.__ss.save.hints.guide), 'guiden markerad som sedd');
console.log(errs.length ? 'KONSOLFEL:\n' + [...new Set(errs)].join('\n') : 'inga konsolfel');
if (errs.length) fel.push('konsolfel');
await b.close();
console.log(fel.length ? `✗ ${fel.length} fel` : '✓ ALLT GRÖNT');
process.exit(fel.length ? 1 : 0);
