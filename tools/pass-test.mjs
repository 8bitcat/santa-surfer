// Provspelning av p4 (Tomtepasset): kortet i Lägen, rutan med 25 nivåer, poäng i ett lopp, «Hämta alla», guldstegen
// (testkop), Tomteglitter-spåret, Stjärnsläden på nivå 15 och att det ohämtade läggs in när säsongen är slut.
//   node tools/pass-test.mjs [sv|en] [390|430]      (servern: node tools/serve.mjs 8964)
// Skärmbilder i shots/t-*.png.
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844;
const out = `D:/GamesProjects/santa-surfer/shots/t-${lang}-${W}-`;
const URL = (d) => `http://localhost:8964/?lang=${lang}&api=http://127.0.0.1:1&snabb=2&testkop=1&idag=${d}`;
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ok = [], bad = [], errs = []; const check = (c, m) => (c ? ok : bad).push(m);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => {
  if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.clear(); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 4, sel: 3, coins: 1000, races: 9, up: { sled: 6 }, hints: { guide: 1, steer: 1, flip: 1, tackle: 1 } })); }
  window.__h = []; let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { real = { ...v, h: (n) => window.__h.push(n) }; } });
});
const load = async (d) => { await p.goto(URL(d)); await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])'); await p.waitForTimeout(1500); if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose'); await p.waitForTimeout(300); };
const S = () => p.evaluate(() => JSON.parse(JSON.stringify({ pass: window.__ss.save.pass, coins: window.__ss.save.coins, trails: window.__ss.save.trails, trail: window.__ss.save.trail, skin: window.__ss.save.skin, skins: window.__ss.save.skins, boost: window.__ss.save.boost })));
const openPass = async () => { await p.evaluate(() => document.getElementById('btnModes').click()); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector('#panel [data-mode="pass"]').click()); await p.waitForTimeout(500); };
const close = async () => { await p.click('#panelClose'); await p.waitForTimeout(300); };

// före säsongen: inget pass
await load('2026-12-17');
await p.evaluate(() => document.getElementById('btnModes').click()); await p.waitForTimeout(400);
check(await p.evaluate(() => !document.querySelector('#panel [data-mode="pass"]')), 'före 18 dec: inget passkort i Lägen');
await close();

// säsongen: kortet överst i Lägen
await load('2026-12-20');
await p.evaluate(() => document.getElementById('btnModes').click()); await p.waitForTimeout(400);
const card = await p.evaluate(() => { const x = document.querySelector('#panel .rcard.mode'); return { id: x?.dataset.mode, txt: x?.innerText.replace(/\n/g, ' | ') }; });
check(card.id === 'pass' && /0/.test(card.txt) && /43/.test(card.txt), `kortet överst i Lägen: «${card.txt}»`);
await p.screenshot({ path: out + 'lagen.png' });
await p.evaluate(() => document.querySelector('#panel [data-mode="pass"]').click()); await p.waitForTimeout(500);
let r = await p.evaluate(() => ({ rows: document.querySelectorAll('#panel .prow:not(.phead)').length, buy: !!document.querySelector('#panel [data-buy="pass1"]'), claim: !!document.getElementById('passClaim'), lock: document.querySelectorAll('#panel .prow span.lock').length, txt: document.querySelector('#panel .perk.pass')?.innerText.replace(/\n/g, ' | ') }));
check(r.rows === 25 && r.lock === 25, `rutan: 25 nivåer, guldstegen låst (${r.rows}/${r.lock})`);
check(r.buy && !r.claim, `guldstegen går att köpa, inget att hämta än: «${r.txt}»`);
check(await p.evaluate(() => window.__h.includes('pass_oppnad')), 'mätningen pass_oppnad');
await p.screenshot({ path: out + 'ruta.png' });
await close();
check(await p.evaluate(() => { document.getElementById('btnCoins').click(); return true; }) && await p.evaluate(() => new Promise((ok) => setTimeout(() => ok(!!document.getElementById('toPass')), 400))), 'butiken har raden Tomtepasset med «Visa»');
await p.evaluate(() => document.querySelector('#panel [data-ptab="workshop"]')?.click()); await p.waitForTimeout(300);
check(await p.evaluate(() => ![...document.querySelectorAll('#panel .trailc')].some((x) => x.dataset.tr === '14')), 'Verkstan visar inte Tomteglitter innan man fått det');
await close();

// ett lopp ger passpoäng
await p.evaluate(() => document.getElementById('btnPlay').click());
await p.waitForFunction(() => window.__ss.G.mode === 'run' && !window.__ss.G.me.drop, null, { timeout: 30000 });
await p.evaluate(() => { const G = window.__ss.G; window.__push = setInterval(() => { const R = G.me.R; if (G.mode === 'run' && !R.done && !R.air) R.v = Math.max(R.v, 26); }, 40); });
await p.waitForFunction(() => window.__ss.G.mode === 'end', null, { timeout: 150000 });
await p.evaluate(() => clearInterval(window.__push));
await p.waitForFunction(() => !document.getElementById('results').hidden, null, { timeout: 10000 }); await p.waitForTimeout(1200);
let s = await S(); const msgs = await p.evaluate(() => document.getElementById('resMsgs').innerText);
check(s.pass.pts >= 20 && /🎅 \+\d+/.test(msgs), `resultatet: «${(msgs.match(/🎅[^\n]*/) || [''])[0]}» (${s.pass.pts} poäng)`);
await p.screenshot({ path: out + 'res.png' });
await p.click('#btnMenu'); await p.waitForTimeout(800);

// nivå 3: hämta alla (gratis)
await p.evaluate(() => { window.__ss.save.pass.pts = 650; });
check(await p.evaluate(async () => (await import('/js/pass.js')).passState().ready === 3), 'tre belöningar att hämta (pricken på Lägen)');
await openPass();
r = await p.evaluate(() => document.getElementById('passClaim')?.innerText);
check(/3/.test(r || ''), `knappen «${r}»`);
s = await S(); const c0 = s.coins;
await p.click('#passClaim'); await p.waitForTimeout(500);
s = await S();
check(s.coins - c0 === 220 + 240 + 260 && s.pass.got.join() === '1,2,3', `gratis nivå 1–3: +${s.coins - c0} mynt`);
await p.screenshot({ path: out + 'hamtat.png' });

// guldstegen: köp, hämta nivå 1–3 i guld (Tomteglitter + mynt)
await p.evaluate(() => document.querySelector('#panel [data-buy="pass1"]').click()); await p.waitForTimeout(700);
r = await p.evaluate(() => ({ own: !!document.querySelector('#panel .passown'), claim: document.getElementById('passClaim')?.innerText, lock: document.querySelectorAll('#panel .prow span.lock').length }));
check(r.own && /3/.test(r.claim || '') && r.lock === 0, `köpt: guldstegen öppen, «${r.claim}»`);
s = await S(); const c1 = s.coins;
await p.click('#passClaim'); await p.waitForTimeout(500);
s = await S();
check(s.trails.includes(14) && s.trail === 14 && s.coins - c1 === 580 + 620, `guld 1–3: Tomteglitter valt och +${s.coins - c1} mynt`);
await p.screenshot({ path: out + 'guld.png' });

// nivå 15: Stjärnsläden
await p.evaluate(() => { window.__ss.save.pass.pts = 15 * 200 + 40; }); await close(); await openPass();
await p.click('#passClaim'); await p.waitForTimeout(600);
s = await S();
check(s.skins.includes('stjarn') && s.skin === 'stjarn' && s.pass.gotP.length === 15 && s.pass.got.length === 15, `nivå 15: Stjärnsläden används (${s.skins}), alla 15 hämtade`);
check(s.boost.magnet >= 2 + 2 && s.boost.shield >= 2 + 2 && s.boost.turbo >= 2 + 2, `kraftsakerna från nivå 5/10/15 (${JSON.stringify(s.boost)})`);
const star = await p.evaluate(() => { let n = 0; window.__ss.G.me.m.root.traverse((o) => { if (o.isMesh && o.material.customProgramCacheKey?.() === 'skin-stjarn') n++; }); return n; });
check(star > 0, 'den egna släden är Stjärnsläden');
await p.evaluate(() => document.querySelector('#panel .prow.on:last-of-type')?.scrollIntoView({ block: 'center' }));
await p.screenshot({ path: out + 'niva15.png' });
await close(); await p.waitForTimeout(400);
await p.screenshot({ path: out + 'meny-stjarn.png' });
await p.evaluate(() => document.getElementById('btnCoins').click()); await p.waitForTimeout(400);
check(await p.evaluate(() => !document.getElementById('toPass') && !!document.querySelector('#panel .perk.skin.on')), 'butiken: passraden borta (köpt), Stjärnsläden står som «Används»');
await p.evaluate(() => document.querySelector('#panel .perk.skin.on')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
await p.screenshot({ path: out + 'butik-stjarn.png' });
await p.evaluate(() => document.querySelector('#panel [data-ptab="workshop"]')?.click()); await p.waitForTimeout(300);
check(await p.evaluate(() => [...document.querySelectorAll('#panel .trailc')].some((x) => x.dataset.tr === '14' && x.classList.contains('sel'))), 'Verkstan: Tomteglitter finns och är valt');
await close();

// loppet med Tomteglitter och Stjärnsläden
await p.evaluate(() => document.getElementById('btnPlay').click());
await p.waitForFunction(() => window.__ss.G.mode === 'run' && !window.__ss.G.me.drop, null, { timeout: 30000 });
await p.waitForTimeout(3000); await p.screenshot({ path: out + 'lopp.png' });
await p.evaluate(() => { window.__ss.G.me.R.s = 1e6; }); await p.waitForTimeout(300);

// säsongen slut: ohämtat läggs in
await p.evaluate(() => { const P = window.__ss.save.pass; P.pts = 25 * 200; localStorage.setItem('santasurfer.save', JSON.stringify(window.__ss.save)); });
const c2 = (await S()).coins;
await load('2027-02-03');
s = await S();
const fGot = [16, 17, 18, 19, 21, 22, 23, 24].reduce((a, i) => a + 200 + i * 20, 0) + 5000, gGot = [16, 17, 18, 19, 21, 22, 23, 24].reduce((a, i) => a + 500 + i * 40, 0) + 15000;
check(s.pass.s === '' && s.coins - c2 >= fGot + gGot, `efter säsongen: det ohämtade lades in (+${s.coins - c2} mynt, väntat ≥ ${fGot + gGot})`);
await p.evaluate(() => document.getElementById('btnModes').click()); await p.waitForTimeout(400);
check(await p.evaluate(() => !document.querySelector('#panel [data-mode="pass"]')), 'efter säsongen: inget passkort');

check(!errs.length, 'inga fel i sidan' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await b.close();
console.log(ok.map((x) => '✓ ' + x).join('\n')); if (bad.length) console.log(bad.map((x) => '✗ ' + x).join('\n'));
console.log(`${ok.length}/${ok.length + bad.length}`); process.exit(bad.length ? 1 : 0);
