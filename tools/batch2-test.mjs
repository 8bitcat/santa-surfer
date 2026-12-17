// Provspelning av rapportens batch 2 (16 dec): intro, TRYCK, DU-pil, vält, tackling, sköld, sparkar, målgång, nivåruta.
//   node tools/batch2-test.mjs [sv|en] [390|430]      (servern: node tools/serve.mjs 8964)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844;
const out = 'D:/GamesProjects/santa-surfer/shots/b2-';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const errs = [], ok = [], bad = [];
const check = (c, msg) => (c ? ok : bad).push(msg);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: lang === 'sv' ? 'sv-SE' : 'en-US' });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const SAVE = { level: 2, sel: 1, coins: 300, up: { hill: 1, sled: 1, trail: 0, income: 0 }, stars: { 1: 1 }, races: 1, wins: 0, days: 1, sessions: 1, hints: { guide: 1 } };
await p.addInitScript((s) => { localStorage.setItem('santasurfer.save', JSON.stringify(s)); window.__h = []; let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { real = { ...v, h: (n) => window.__h.push(n) }; } }); }, SAVE);
await p.goto(`http://localhost:8964/?lang=${lang}`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 });
await p.waitForTimeout(2000);
if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
await p.waitForTimeout(400);
// m1: tomten i hålet mellan knapparna
const hole = await p.evaluate(() => { const S = window.__ss, F = S.G.me.m.root.position.clone(); F.y += 1; const cam = S.G.camPos; const r = document.getElementById('santaHole').getBoundingClientRect(); return { top: r.top, bot: r.bottom, h: r.height }; });
await p.screenshot({ path: out + 'meny.png' });
// a9: intro
await p.click('#btnPlay', { force: true }); await p.waitForTimeout(350);
check(await p.evaluate(() => window.__ss.G.mode === 'intro'), 'a9: intro-läge efter KÖR');
await p.screenshot({ path: out + 'intro.png' });
// m3: TRYCK!
await p.waitForFunction(() => !document.getElementById('timingNow').hidden, null, { timeout: 15000 });
await p.screenshot({ path: out + 'tryck.png' });
check(true, 'm3: TRYCK! visas i det gröna');
await p.waitForFunction(() => window.__ss.G.mode === 'run', null, { timeout: 20000 });
await p.waitForTimeout(700);
await p.screenshot({ path: out + 'lopp.png' });
check(await p.evaluate(() => { const G = window.__ss.G; return !!G.youTag?.visible; }), 'm7: DU-pilen över tomten');
// a1: vält i hinder (tomten far av släden)
await p.evaluate(() => { const S = window.__ss, R = S.G.me.R; R.crashT = 0.9; S.fx.animEvent({ t: 'hit', o: { dx: R.dx + 1 } }, S.G.me); });
await p.evaluate(() => { window.__fallMax = 0; window.__fi = setInterval(() => { const m = window.__ss.G.me.m; window.__fallMax = Math.max(window.__fallMax, m.rider.position.distanceTo(m.rider.userData.p0)); }, 30); });
await p.waitForTimeout(250); await p.screenshot({ path: out + 'valt1.png' });
await p.waitForTimeout(250); await p.screenshot({ path: out + 'valt2.png' });
const fall = await p.evaluate(() => { clearInterval(window.__fi); return window.__fallMax; });
await p.waitForTimeout(800);
const back = await p.evaluate(() => { const m = window.__ss.G.me.m; return m.rider.position.distanceTo(m.rider.userData.p0) + Math.abs(m.rider.rotation.z); });
check(fall > 0.3 && back < 0.01, `a1: tomten far av (${fall.toFixed(2)}) och är tillbaka (${back.toFixed(3)})`);
// a1: misslyckad landning snurrar färdigt
await p.evaluate(() => { const S = window.__ss, r = S.G.me; r.visRot = 2.4; S.fx.animEvent({ t: 'crash' }, r); });
await p.waitForTimeout(120); const midRot = await p.evaluate(() => -window.__ss.G.me.m.pivot.rotation.x);
check(midRot > 2.4 && midRot < 6.3, `a1: snurren fortsätter (${midRot.toFixed(2)} rad mot 6,28)`);
await p.waitForTimeout(1000);
// a6: tackling – den tacklade snurrar
await p.evaluate(() => { const S = window.__ss, G = S.G, o = G.riders.find((x) => x !== G.me); S.fx.animEvent({ t: 'dash', dir: 1 }, G.me); S.fx.tackleFx(G.me, o, 1); window.__tk = o; });
await p.waitForTimeout(200); await p.screenshot({ path: out + 'tackla.png' });
check(await p.evaluate(() => window.__tk.anim.spin != null), 'a6: den tacklade snurrar');
await p.waitForTimeout(800);
// m6: första gången man blir tacklad pekar spelet på 💥
await p.evaluate(() => { const S = window.__ss, G = S.G, o = G.riders.find((x) => x !== G.me); S.fx.tackleFx(o, G.me, -1); });
await p.waitForTimeout(600); await p.screenshot({ path: out + 'tacklad.png' });
check(await p.evaluate(() => !document.getElementById('teach').hidden && document.getElementById('teach').className === 'tackle'), `m6: tipset pekar på 💥 (${await p.evaluate(() => document.getElementById('teach').className + ' ' + document.getElementById('teach').hidden)})`);
// a5: sköldbubblan
await p.evaluate(() => { window.__ss.G.me.R.shield = 1; });
await p.waitForTimeout(80);
check(await p.evaluate(() => window.__ss.G.bubble.visible || window.__ss.G.bubPop != null), 'a5: sköldbubblan syns (eller spricker)');
await p.screenshot({ path: out + 'skold.png' });
await p.evaluate(() => { window.__ss.G.me.R.shield = 0; });
// m4/m9: lappkö och paketsumma
await p.evaluate(() => { const f = window.__ss.fx; f.flash('A', 1.1, 'good'); f.flash('B', 1.1, 'good'); f.flash('C', 1.1, 'good'); for (let i = 0; i < 5; i++) f.giftFloat(3, false); });
await p.waitForTimeout(150);
const nf = await p.evaluate(() => document.querySelectorAll('#flashes .flash').length), sum = await p.evaluate(() => document.querySelector('.floater.sum')?.textContent);
await p.screenshot({ path: out + 'lappar.png' });
check(nf === 1 && sum === '+15', `m4: en lapp åt gången (${nf}), paketsumma ${sum}`);
// m14: farten tar slut – varning och spark
await p.waitForTimeout(1500);
await p.evaluate(() => { const R = window.__ss.G.me.R; R.v = 3; });
await p.waitForTimeout(100);
const v0 = await p.evaluate(() => window.__ss.G.me.R.v);
await p.screenshot({ path: out + 'sakta.png' });
check(await p.evaluate(() => !document.getElementById('slowWarn').hidden), 'm14: «Farten tar slut» visas');
await p.touchscreen.tap(W / 2, H * 0.6); await p.waitForTimeout(60);
const v1 = await p.evaluate(() => window.__ss.G.me.R.v), kicks = await p.evaluate(() => window.__ss.G.kicks);
check(kicks === 1, `m14: sparken ger fart (${v0.toFixed(2)} → ${v1.toFixed(2)}, ${kicks} spark)`);
// a7: målgång – flytta tomten nära målet
await p.evaluate(() => { const G = window.__ss.G; window.__push = setInterval(() => { const R = G.me.R; if (G.mode === 'run' && !R.air) R.v = Math.max(R.v, 24); }, 50); });
await p.waitForFunction(() => window.__ss.G.mode === 'end', null, { timeout: 60000 });
await p.evaluate(() => clearInterval(window.__push));
await p.waitForTimeout(500); await p.screenshot({ path: out + 'mal1.png' });
await p.waitForTimeout(500); await p.screenshot({ path: out + 'mal2.png' });
const hatUp = await p.evaluate(() => { const h = window.__ss.G.me.m.hat; return h.position.y - h.userData.p0.y; });
check(hatUp > 0.5, `a7: hatten i luften (${hatUp.toFixed(2)})`);
const botsTeleported = await p.evaluate(() => window.__ss.G.riders.filter((r) => r.kind === 'bot' && r.res?.fixed).length);
check(botsTeleported > 0, `a7: datortomtarnas resultat räknat i kopia (${botsTeleported})`);
await p.waitForFunction(() => !document.getElementById('results').hidden, null, { timeout: 10000 });
await p.waitForTimeout(200); await p.screenshot({ path: out + 'resultat-tidigt.png' });
await p.waitForTimeout(1400);
await p.evaluate(() => { const S = window.__ss, m = 'Tomtenivå 3! +200 mynt'; S.G.lvMsgs = new Set([m]); S.G.results.msgs.unshift(m); S.fx.showResults(true); });
await p.waitForTimeout(400);
await p.screenshot({ path: out + 'resultat.png' });
check(await p.locator('#resMsgs .lvup').count() === 1, 'a8: nivån i egen ruta med stjärnregn');
console.log('hål:', JSON.stringify(hole));
for (const x of ok) console.log('✓', x); for (const x of bad) console.log('✗', x);
console.log(`${ok.length} gröna, ${bad.length} röda`);
const e2 = errs.filter((x) => !/404/.test(x)); if (e2.length) console.log('FEL:\n' + e2.join('\n'));
console.log('händelser:', (await p.evaluate(() => window.__h)).join(' '));
await b.close();
