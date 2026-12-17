// Provspelning av s7 (Veckoligan): kortet i Lägen, rutan med 20 i gruppen och zonerna, ligapoäng efter ett lopp,
// en vän i gruppen och veckoskiftet (uppflyttning, mynt, pricken och resultatrutan).
//   node tools/liga-test.mjs [sv|en] [390|430]      (servern: node tools/serve.mjs 8964)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844;
const out = `D:/GamesProjects/santa-surfer/shots/l-${lang}-${W}-`;
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ok = [], bad = [], errs = []; const check = (c, m) => (c ? ok : bad).push(m);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.clear(); localStorage.setItem('santasurfer.save', JSON.stringify({ name: 'Provtomte', level: 5, sel: 4, coins: 300, races: 9, hints: { guide: 1, steer: 1, flip: 1, tackle: 1 } })); } window.__h = []; let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { real = { ...v, h: (n) => window.__h.push(n) }; } }); });
await p.goto(`http://localhost:8964/?lang=${lang}&api=http://127.0.0.1:1&snabb=3`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])'); await p.waitForTimeout(1500);
if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
await p.waitForTimeout(400);
const openLiga = async () => { await p.click('#btnModes'); await p.waitForTimeout(400); await p.click('#panel [data-mode="liga"]'); await p.waitForTimeout(500); };
const rows = () => p.evaluate(() => [...document.querySelectorAll('.ligalist li:not(.sep)')].map((li) => ({ cls: li.className, txt: li.innerText.replace(/\s+/g, ' ') })));

// 1. kortet och rutan
await p.click('#btnModes'); await p.waitForTimeout(400);
const card = await p.evaluate(() => { const el = document.querySelector('#panel [data-mode]'); return { id: el.dataset.mode, txt: el.innerText.replace(/\s+/g, ' ') }; });
check(card.id === 'liga' && /20/.test(card.txt), `Lägen: Veckoligan är första kortet («${card.txt}»)`);
await p.screenshot({ path: out + 'lagen.png' });
await p.click('#panel [data-mode="liga"]'); await p.waitForTimeout(500);
let r = await rows();
check(r.length === 20 && r.filter((x) => x.cls.includes('me')).length === 1, `gruppen: ${r.length} rader, du finns en gång`);
check(r.slice(0, 5).every((x) => x.cls.includes('z-up')) && !r.some((x) => x.cls.includes('z-down')), 'Brons: topp 5 är gröna, ingen nedflyttning');
check(await p.evaluate(() => !!document.querySelector('.ligalist .sep.z-up') && !document.querySelector('.ligalist .sep.z-down')), 'Brons: strecket «Uppflyttning» finns, inget för nedflyttning');
check(await p.evaluate(() => !!document.getElementById('ligaFr')), 'utan vänner: knappen «Bjud in vänner»');
await p.screenshot({ path: out + 'ruta.png' });
await p.click('#panelClose'); await p.waitForTimeout(400);

// 2. ett vanligt lopp ger ligapoäng
await p.evaluate(() => document.getElementById('btnPlay').click());
await p.waitForFunction(() => window.__ss.G.mode === 'run' && !window.__ss.G.me.drop, null, { timeout: 30000 });
await p.evaluate(() => { const G = window.__ss.G; window.__push = setInterval(() => { const R = G.me.R; if (G.mode === 'run' && !R.done && !R.air) R.v = Math.max(R.v, 26); }, 40); });
await p.waitForFunction(() => window.__ss.G.mode === 'end', null, { timeout: 150000 });
await p.evaluate(() => clearInterval(window.__push));
await p.waitForFunction(() => !document.getElementById('results').hidden, null, { timeout: 10000 }); await p.waitForTimeout(1200);
const after = await p.evaluate(() => ({ msgs: document.getElementById('resMsgs').innerText, liga: window.__ss.save.liga }));
check(after.liga.pts >= 20 && after.liga.races === 1 && /🏆 \+\d+/.test(after.msgs), `resultatet: «${(after.msgs.match(/🏆[^\n]*/) || [''])[0]}» (${after.liga.pts} poäng)`);
await p.screenshot({ path: out + 'res.png' });
await p.click('#btnMenu'); await p.waitForTimeout(800);

// 3. en vän i gruppen
await p.evaluate(() => { window.__ss.save.liga.fr = [{ kod: 'ABCDEF', namn: 'Kompis', poang: 260 }]; });
await openLiga();
r = await rows();
await p.screenshot({ path: out + 'van.png' });
check(r.length === 20 && r.some((x) => x.cls.includes('friend') && /Kompis/.test(x.txt) && /🤝/.test(x.txt)), 'vännen Kompis syns med 🤝, gruppen är fortfarande 20');
await p.click('#panelClose'); await p.waitForTimeout(400);

// 4. veckoskiftet: förra veckan med 2 600 poäng → plats 1, upp till Silver, 500 mynt, pricken och resultatrutan
const coins0 = await p.evaluate(() => { const l = window.__ss.save.liga; l.wk = '2026-W40'; l.pts = 2600; l.fr = []; return window.__ss.save.coins; });
await p.evaluate(() => { document.getElementById('btnModes').click(); }); await p.waitForTimeout(300); await p.click('#panelClose'); await p.waitForTimeout(400);
const roll = await p.evaluate(() => ({ l: window.__ss.save.liga, coins: window.__ss.save.coins, badge: !document.getElementById('modesBadge').hidden }));
check(roll.l.div === 1 && roll.l.last?.rank === 1 && roll.l.last.to === 1 && roll.l.pts === 0 && roll.l.wk !== '2026-W40', `veckoskiftet: plats ${roll.l.last?.rank}, division ${roll.l.div} (Silver), poängen nollade`);
check(roll.coins - coins0 === 500, `belöning: +${roll.coins - coins0} mynt`);
check(roll.badge, 'pricken på Lägen visar att resultatet är nytt');
await p.click('#btnModes'); await p.waitForTimeout(400);
check(await p.evaluate(() => !!document.querySelector('#panel [data-mode="liga"] .mdot')), 'Veckoligan-kortet har pricken');
await p.click('#panel [data-mode="liga"]'); await p.waitForTimeout(500);
const res = await p.evaluate(() => document.querySelector('.ligares.z-up')?.innerText.replace(/\s+/g, ' ') || '');
check(/500/.test(res), `resultatrutan: «${res}»`);
check(await p.evaluate(() => !!document.querySelector('.ligalist .sep.z-up') && !!document.querySelector('.ligalist .sep.z-down')), 'Silver: både upp- och nedflyttningsstreck');
await p.screenshot({ path: out + 'skifte.png' });
await p.click('#panelClose'); await p.waitForTimeout(400);
check(await p.evaluate(() => window.__ss.save.liga.last.seen === true), 'resultatet är sett efter att rutan öppnats');

const h = await p.evaluate(() => window.__h);
for (const e of ['liga_oppnad', 'liga_lopp', 'liga_slut:topp5', 'liga_upp:silver']) check(h.includes(e), `mätning: ${e}`);
for (const x of ok) console.log('✓', x); for (const x of bad) console.log('✗', x);
console.log(`${ok.length} gröna, ${bad.length} röda`); if (errs.length) console.log('FEL:', errs.join(' | '));
await b.close();
