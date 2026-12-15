// Guiden (grundregel 1c) på en helt ny spelare: varje steg med en knapp går vidare först när spelaren trycker på just den
// knappen (vanliga klick, utan force, så att nedtoningen verkligen släpper igenom trycket bara i hålet).
//   node tools/serve.mjs 18987  &&  node tools/guide-test.mjs [sv|en|…] [port]
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', port = process.argv[3] || '18987', P = (n) => `D:/GamesProjects/santa-surfer/shots/guide-${lang}-${n}.png`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [], fel = [];
const ok = (v, m) => { if (!v) fel.push(m); console.log((v ? '✓ ' : '✗ ') + m); };
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const q = await c.newPage();
q.on('pageerror', (e) => errs.push(e.message)); q.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text()); });
const stepNo = () => q.evaluate(() => (document.querySelector('#guide small')?.textContent || '').match(/(\d+)\/\d+/)?.[1] || '');
const tryClick = async (sel) => { try { await q.click(sel, { timeout: 3000 }); return true; } catch { return false; } };
// ett riktigt tryck mitt på knappen (KÖR! pulserar, så Playwrights «stabil»-koll går inte): träffar det som ligger överst där
const tap = async (sel) => { const r = await q.locator(sel).boundingBox(); await q.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await q.waitForTimeout(800); };
await q.goto(`http://localhost:${port}/?lang=${lang}`); await q.waitForSelector('#guide .gcard', { timeout: 60000 });
await q.waitForTimeout(500); await q.screenshot({ path: P('1') });
ok(await stepNo() === '1', 'guiden startar på steg 1');
await tap('#btnPlay'); ok(await stepNo() === '1' && await q.evaluate(() => window.__ss.G.mode === 'menu'), 'KÖR! går inte att trycka på under steg 1 (nedtonat)');
await q.click('#gNext'); await q.waitForTimeout(600); await q.screenshot({ path: P('2-ups') });
ok(await stepNo() === '2' && (await q.locator('#gNext').count()) === 0, 'steg 2 (uppgradering) har ingen Nästa-knapp');
ok(!(await tryClick('#btnMissions')), 'Uppdrag går inte att trycka på under steg 2');
const c0 = await q.evaluate(() => window.__ss.save.up);
ok(await tryClick('#ups .up.can'), 'den utpekade uppgraderingen går att trycka på'); await q.waitForTimeout(700);
ok(JSON.stringify(await q.evaluate(() => window.__ss.save.up)) !== JSON.stringify(c0), 'uppgraderingen köptes (guiden bjöd på mynten)');
await q.screenshot({ path: P('3-uppdrag') });
ok(await stepNo() === '3', 'steg 3 (Uppdrag) efter köpet');
ok(await tryClick('#btnMissions'), 'Uppdrag går att trycka på'); await q.waitForTimeout(700); await q.screenshot({ path: P('3b-panel') });
ok(await tryClick('#panelClose'), 'rutan går att stänga medan guiden väntar'); await q.waitForTimeout(700); await q.screenshot({ path: P('4-varld') });
ok(await stepNo() === '4', 'steg 4 (världsknappen) efter att rutan stängts');
ok(await tryClick('#btnWorld'), 'världsknappen går att trycka på'); await q.waitForTimeout(1500);
const panelOpen = await q.evaluate(() => !document.getElementById('panel').hidden);
if (panelOpen) { await q.screenshot({ path: P('4b-panel') }); await tryClick('#panelClose'); await q.waitForTimeout(700); }
await q.screenshot({ path: P('5-play') });
ok(await stepNo() === '5', 'steg 5 (KÖR!)');
await tap('#btnPlay'); ok(await q.evaluate(() => window.__ss.G.mode !== 'menu'), 'KÖR! går att trycka på (loppet startar)');
ok((await q.locator('#guide').count()) === 0, 'guiden stängd när spelaren tryckt KÖR!');
ok(await q.evaluate(() => !!window.__ss.save.hints.guide), 'guiden markerad som sedd');
console.log(errs.length ? 'KONSOLFEL:\n' + [...new Set(errs)].join('\n') : 'inga konsolfel');
if (errs.length) fel.push('konsolfel');
await b.close();
console.log(fel.length ? `✗ ${fel.length} fel` : '✓ ALLT GRÖNT');
process.exit(fel.length ? 1 : 0);
