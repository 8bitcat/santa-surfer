// Provspelning av s5 (Fjällvärlden + Vinterspelen): låst värld och Fjällpaketet, världsknappen, kartfliken, ett lopp med
// guldmedaljen, nästa bana och dräkten, händelsen Vinterspelen och Tomtepassets säsong 2.
//   node tools/fjall-test.mjs [sv|en] [390|430]      (servern: node tools/serve.mjs 8964)
// Skärmbilder i shots/f-*.png.
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844;
const out = `D:/GamesProjects/santa-surfer/shots/f-${lang}-${W}-`;
const URL = (d) => `http://localhost:8964/?lang=${lang}&api=http://127.0.0.1:1&snabb=2&testkop=1${d ? '&idag=' + d : ''}`;
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ok = [], bad = [], errs = []; const check = (c, m) => (c ? ok : bad).push(m);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => {
  if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.clear(); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 18, sel: 18, coins: 2000, races: 60, up: { sled: 12, hill: 8, income: 4 }, world: 3, w2: { level: 16, sel: 15, stars: {}, best: {}, orbs: [], seen: true }, w3: { level: 5, sel: 5, stars: {}, best: {}, orbs: [], seen: true }, hints: { guide: 1, steer: 1, flip: 1, tackle: 1 } })); }
  window.__h = []; let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { real = { ...v, h: (n) => window.__h.push(n) }; } });
});
const load = async (d) => { await p.goto(URL(d)); await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])'); await p.waitForTimeout(1500); if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose'); await p.waitForTimeout(300); };
const close = async () => { if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose'); await p.waitForTimeout(300); };
const race = async (push = 26) => {
  await p.evaluate(() => document.getElementById('btnPlay').click());
  await p.waitForFunction(() => window.__ss.G.mode === 'run' && !window.__ss.G.me.drop, null, { timeout: 30000 });
  await p.evaluate((v) => { const G = window.__ss.G; window.__push = setInterval(() => { const R = G.me.R; if (G.mode === 'run' && !R.done && !R.air) R.v = Math.max(R.v, v); const o = G.T.objs.find((x) => x.orb && !R.taken.has(x.id)); if (o && Math.abs(o.s - R.s) < 40) R.dx += (o.dx - R.dx) * 0.4; }, 40); }, push);
  await p.waitForFunction(() => window.__ss.G.mode === 'end', null, { timeout: 180000 });
  await p.evaluate(() => clearInterval(window.__push));
  await p.waitForFunction(() => !document.getElementById('results').hidden, null, { timeout: 10000 }); await p.waitForTimeout(1200);
  return p.evaluate(() => document.getElementById('resMsgs').innerText);
};

// 1. låst: från Pepparkaksbergen visar kartan fliken Fjällvärlden med vad som krävs och Fjällpaketet
await load('2026-12-20');
await p.evaluate(() => document.getElementById('lvlRibbon').click()); await p.waitForTimeout(500);
let r = await p.evaluate(() => ({ tabs: [...document.querySelectorAll('#panel .wtabs button')].map((x) => x.innerText.replace(/\n/g, ' ')) }));
check(r.tabs.length === 4 && /🔒/.test(r.tabs[3]), `kartan har fyra flikar, Fjällvärlden låst: ${r.tabs.join(' | ')}`);
await p.evaluate(() => document.querySelector('#panel .wtabs [data-w="4"]').click()); await p.waitForTimeout(400);
r = await p.evaluate(() => ({ lock: document.querySelector('#panel .w4lock')?.innerText.replace(/\n/g, ' '), buy: !!document.querySelector('#panel [data-buy="fjall"]') }));
check(!!r.lock && /5/.test(r.lock) && r.buy, `låst: «${r.lock}» och Fjällpaketet går att köpa`);
await p.screenshot({ path: out + 'last.png' });
await close();

// 2. öppna med en sista pepparkaksbana (bana 5 → level 6)
await p.evaluate(() => { const s = window.__ss.save; s.w3.level = 6; s.w3.stars[5] = 1; localStorage.setItem('santasurfer.save', JSON.stringify(s)); });
check(await p.evaluate(async () => (await import('/js/save.js')).w4Open()), 'Fjällvärlden öppen efter pepparkaksbana 5');
await load('2026-12-20');
const wb = await p.evaluate(() => document.getElementById('btnWorld').innerText.replace(/\n/g, ' '));
check(/🏔️/.test(wb), `världsknappen: «${wb}»`);
await p.evaluate(() => document.getElementById('btnWorld').click()); await p.waitForTimeout(1200);
r = await p.evaluate(() => ({ w: window.__ss.G.wn, theme: window.__ss.G.T.theme, alp: window.__ss.G.T.alp, cls: document.getElementById('menu').classList.contains('w4'), name: document.getElementById('lvlName').innerText, goal: document.getElementById('goal').innerText, seen: window.__ss.save.w4.seen, kinds: [...new Set(window.__ss.G.T.objs.filter((o) => o.k === 'obst').map((o) => o.kind))], orb: !!window.__ss.G.T.objs.find((o) => o.orb) }));
check(r.w === 4 && r.theme === 'fjall' && r.alp && r.cls && r.seen, `i Fjällvärlden: tema ${r.theme}, ${r.name}, sedd`);
check(r.kinds.some((k) => k === 'snokanon' || k === 'flaggor') && r.orb, `hinder ${r.kinds.join(', ')} och en guldmedalj`);
check(/🥇/.test(r.goal), `nästa mål: «${r.goal}»`);
const riv = await p.evaluate(() => window.__ss.G.riders.filter((x) => x.cast).map((x) => x.cast.id + (x.rival ? '*' : '')));
check(riv.some((x) => x.startsWith('rav')) && riv.every((x) => ['rav', 'jarv', 'stenbock', 'myskoxe', 'pepparkaka', 'klumpen', 'frost', 'knackare', 'grums', 'krampus', 'nisse'].includes(x.replace('*', ''))), `fjällbana 1: Räven Rask är med (${riv.join(', ')})`);
await p.screenshot({ path: out + 'meny.png' });

// 3. ett lopp: mål, guldmedaljen (styr mot den), nästa bana öppnas
const msgs = await race();
const st = await p.evaluate(() => JSON.parse(JSON.stringify(window.__ss.save.w4)));
check(st.level === 2 && (st.stars[1] || 0) >= 1, `fjällbana 1 klar, bana 2 öppen (${JSON.stringify(st.stars)})`);
check(st.orbs.length ? /🥇/.test(msgs) : true, `medaljen: ${st.orbs.length ? 'tagen – «' + (msgs.match(/🥇[^\n]*/) || [''])[0] + '»' : 'missad i provloppet (tillåtet)'}`);
check(await p.evaluate(() => window.__h.includes('fjall1_klar') && window.__h.includes('fjall_sedd')), 'mätningen fjall_sedd och fjall1_klar');
await p.screenshot({ path: out + 'res.png' });
await p.evaluate(() => document.getElementById('btnMenu').click()); await p.waitForTimeout(800);

// 4. bana 5 ger dräkten Slalom
await p.evaluate(() => { const s = window.__ss.save.w4; s.level = 5; s.sel = 5; localStorage.setItem('santasurfer.save', JSON.stringify(window.__ss.save)); });
await load('2026-12-20');
await race(28);
r = await p.evaluate(() => ({ suit: window.__ss.save.suit, lvl: window.__ss.save.w4.level, msgs: document.getElementById('resMsgs').innerText }));
check(r.suit === 15 && r.lvl === 6, `fjällbana 5: dräkten Slalom (${r.suit}) – «${(r.msgs.match(/🎉[^\n]*/) || [''])[0]}»`);
await p.evaluate(() => document.getElementById('btnMenu').click()); await p.waitForTimeout(800);
// mitt i ett lopp: bild av fjället
await p.evaluate(() => document.getElementById('btnPlay').click());
await p.waitForFunction(() => window.__ss.G.mode === 'run' && !window.__ss.G.me.drop, null, { timeout: 30000 });
await p.evaluate(() => { const G = window.__ss.G; window.__push = setInterval(() => { const R = G.me.R; if (G.mode === 'run' && !R.done && !R.air) R.v = Math.max(R.v, 22); }, 40); });
await p.waitForTimeout(5000); await p.screenshot({ path: out + 'lopp1.png' });
await p.waitForTimeout(4000); await p.screenshot({ path: out + 'lopp2.png' });
await p.evaluate(() => clearInterval(window.__push));

// 5. Fjällpaketet: Mästartomten
await load('2026-12-20');
await p.evaluate(() => document.getElementById('btnCoins').click()); await p.waitForTimeout(400);
check(await p.evaluate(() => !!document.querySelector('#panel [data-buy="fjall"]')), 'butiken: Fjällpaketet under världarna');
await p.evaluate(() => document.querySelector('#panel [data-buy="fjall"]').click()); await p.waitForTimeout(700);
r = await p.evaluate(() => ({ kop: !!window.__ss.save.kop.fjall, suit: window.__ss.save.suit }));
check(r.kop && r.suit === 17, `Fjällpaketet köpt: Mästartomten (${r.suit})`);
await close();
await p.evaluate(() => document.querySelector('[data-panel="santas"]').click()); await p.waitForTimeout(500);
r = await p.evaluate(() => [...document.querySelectorAll('#panel .santa')].slice(15).map((x) => x.innerText.replace(/\n/g, ' ')));
check(r.length === 3 && !r.some((x) => /undefined/.test(x)), `tomtarna: ${r.join(' | ')}`);
await p.screenshot({ path: out + 'tomtar.png' });
await close();

// 6. Vinterspelen: händelsen 7 feb–8 mars och Tomtepassets säsong 2
await load('2027-02-10');
r = await p.evaluate(() => ({ ban: document.getElementById('evBanner').innerText, hid: document.getElementById('evBanner').hidden }));
check(!r.hid && /🏅/.test(r.ban), `händelsebannern: «${r.ban.replace(/\n/g, ' ')}»`);
await p.evaluate(() => document.getElementById('evBanner').click()); await p.waitForTimeout(500);
r = await p.evaluate(() => document.querySelector('#panel')?.innerText.replace(/\n+/g, ' | '));
check(/Vinterspelen|Winter Games/.test(r || ''), `händelsens ruta: «${(r || '').slice(0, 140)}»`);
await p.screenshot({ path: out + 'handelse.png' });
await close();
await p.evaluate(() => document.getElementById('btnModes').click()); await p.waitForTimeout(400);
await p.evaluate(() => document.querySelector('#panel [data-mode="pass"]').click()); await p.waitForTimeout(500);
r = await p.evaluate(() => ({ txt: document.querySelector('#panel .perk.pass')?.innerText.replace(/\n/g, ' | ') || document.querySelector('#panel .passown')?.innerText, row1: document.querySelector('#panel .prow:not(.phead) span:last-child')?.innerText, row15: [...document.querySelectorAll('#panel .prow:not(.phead)')][14]?.innerText.replace(/\n/g, ' '), d: document.querySelector('#panel .passd')?.innerText }));
check(/Sportlov|Winter break/.test(r.row1 || '') && /Silver/.test(r.row15 || ''), `säsong 2: nivå 1 «${r.row1}», nivå 15 «${r.row15}»`);
check(/(8 mars|March 8|8 March)/.test(r.d || ''), `slutdatum: «${(r.d || '').match(/[^.]*(8 mars|March 8|8 March)[^.]*/)?.[0]}»`);
await p.screenshot({ path: out + 'pass2.png' });

check(!errs.length, 'inga fel i sidan' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await b.close();
console.log(ok.map((x) => '✓ ' + x).join('\n')); if (bad.length) console.log(bad.map((x) => '✗ ' + x).join('\n'));
console.log(`${ok.length}/${ok.length + bad.length}`); process.exit(bad.length ? 1 : 0);
