// Provspelning av p5 (Slädutseenden): butiken visar tre utseenden, köp (testkop), använda/byta, alla tio slädarna målas om,
// rivalerna får inte utseendet, och ett lopp med regnbågssläden.
//   node tools/skin-test.mjs [sv|en] [390|430]      (servern: node tools/serve.mjs 8964)
// Skärmbilder i shots/k-*.png.
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844;
const out = `D:/GamesProjects/santa-surfer/shots/k-${lang}-${W}-`;
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ok = [], bad = [], errs = []; const check = (c, m) => (c ? ok : bad).push(m);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => {
  if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.clear(); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 5, sel: 3, coins: 3000, races: 9, up: { sled: 4 }, hints: { guide: 1, steer: 1, flip: 1, tackle: 1 } })); }
  window.__h = []; let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { const P = (n) => window.__h.push(n), S = (x) => String(x || '').split('.').pop(); real = { ...v, h: P, butik: () => P('butik_oppnad'), kopStart: (k) => P('kop_start:' + S(k)), kop: (k) => P('kop:' + S(k)), kopAvbrutet: (k) => P('kop_avbrutet:' + S(k)), kopFel: (k) => P('kop_fel:' + S(k)), kopVantar: (k) => P('kop_vantar:' + S(k)), aterstall: () => P('aterstall'), flerSpel: () => P('fler_spel_tryck'), betyg: (x) => P('betyg_' + (x === 'visad' ? 'fragad' : x)) }; } });
});
await p.goto(`http://localhost:8964/?lang=${lang}&api=http://127.0.0.1:1&snabb=2&testkop=1`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])'); await p.waitForTimeout(1500);
if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
await p.waitForTimeout(300);
await p.screenshot({ path: out + 'fore.png' });

// butiken: tre utseenden med pris
await p.click('#btnCoins'); await p.waitForTimeout(500);
const sec = await p.evaluate(() => { const s = [...document.querySelectorAll('#panel .perk.skin')]; s[0]?.scrollIntoView({ block: 'center' }); return s.map((x) => ({ txt: x.innerText.replace(/\n/g, ' | '), buy: x.querySelector('[data-buy]')?.dataset.buy })); });
check(sec.length === 3 && sec.every((x) => /^skin/.test(x.buy || '')), `butiken: 3 utseenden med köpknapp (${sec.map((x) => x.buy).join(', ')})`);
check(sec.every((x) => !/undefined|skinN|skinD/.test(x.txt)), `texterna finns: ${sec.map((x) => x.txt).join(' // ')}`);
await p.waitForTimeout(300); await p.screenshot({ path: out + 'butik.png' });
// köp neon
await p.evaluate(() => document.querySelector('#panel [data-buy="skinneon"]').click()); await p.waitForTimeout(700);
let st = await p.evaluate(() => ({ skin: window.__ss.save.skin, kop: !!window.__ss.save.kop.skinneon, use: [...document.querySelectorAll('#panel .perk.skin.on')].length }));
check(st.skin === 'neon' && st.kop && st.use === 1, `köpt neon används direkt (${JSON.stringify(st)})`);
await p.evaluate(() => document.querySelector('#panel .perk.skin.on')?.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
await p.screenshot({ path: out + 'butik-kopt.png' });
const meshHex = () => p.evaluate(() => { const s = new Set(); window.__ss.G.me.m.root.traverse((o) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.color && s.add(m.color.getHexString())); }); return [...s]; });
check((await meshHex()).includes('29e6ff'), 'den egna släden är turkos');
const rivals = await p.evaluate(() => window.__ss.G.riders.filter((r) => r !== window.__ss.G.me).map((r) => { let n = 0; r.m.root.traverse((o) => { if (o.isMesh && o.material?.color?.getHexString() === '29e6ff') n++; }); return n; }));
check(rivals.every((n) => n === 0), `rivalerna har inte utseendet (${rivals.length} st)`);
await p.click('#panelClose'); await p.waitForTimeout(500);
await p.screenshot({ path: out + 'meny-neon.png' });

// alla tio slädarna × tre utseenden: kroppen byts (modulen är samma som spelets)
const all = await p.evaluate(async () => {
  const S = await import('/js/sleds.js'); const r = [];
  for (const sk of ['neon', 'cane', 'rainbow']) for (let i = 0; i < 10; i++) {
    const plain = S.sledModel(i, {}), m = S.sledModel(i, { skin: sk }); const n = { plain: 0, skin: 0 };
    const isSkin = (x) => sk === 'neon' ? x.color?.getHexString() === '29e6ff' : sk === 'cane' ? x.customProgramCacheKey?.() === 'skin-cane' : x.emissiveIntensity === 0.45 && !x.metalness === false;
    m.group.traverse((o) => { if (o.isMesh && isSkin(o.material)) n.skin++; });
    plain.group.traverse((o) => { if (o.isMesh) n.plain++; });
    r.push({ sk, i, ...n });
  }
  return r;
});
const miss = all.filter((x) => !x.skin);
check(!miss.length, `alla 10 slädar × 3 utseenden målas om${miss.length ? ' – saknas: ' + miss.map((x) => x.sk + x.i).join(' ') : ''}`);

// köp polkagris och regnbåge, byt, och tillbaka till vanlig
await p.click('#btnCoins'); await p.waitForTimeout(400);
await p.evaluate(() => document.querySelector('#panel [data-buy="skincane"]').click()); await p.waitForTimeout(500);
await p.evaluate(() => document.querySelector('#panel [data-buy="skinrainbow"]').click()); await p.waitForTimeout(500);
check(await p.evaluate(() => window.__ss.save.skin === 'rainbow'), 'regnbåge används efter köpet');
await p.evaluate(() => document.querySelector('#panel [data-skin="cane"]').click()); await p.waitForTimeout(400);
check(await p.evaluate(() => window.__ss.save.skin === 'cane' && window.__h.includes('slade_utseende:cane')), 'byta till polkagris (och mätningen slade_utseende:cane)');
await p.click('#panelClose'); await p.waitForTimeout(500);
await p.screenshot({ path: out + 'meny-cane.png' });
await p.click('#btnCoins'); await p.waitForTimeout(400);
await p.evaluate(() => document.querySelector('#panel .perk.skin.on [data-skin]').click()); await p.waitForTimeout(400);
check(await p.evaluate(() => window.__ss.save.skin === '' && !document.querySelector('#panel .perk.skin.on')), 'trycka på «Används» tar av utseendet (vanlig släde)');
await p.evaluate(() => document.querySelector('#panel [data-skin="rainbow"]').click()); await p.waitForTimeout(300);
check(await p.evaluate(() => window.__h.filter((x) => /^kop_start:skin/.test(x)).length === 3), 'mätningen kop_start för alla tre');

// högsta släden (raket/guld) med regnbåge, och ett lopp
await p.evaluate(() => { window.__ss.save.up.sled = 30; }); await p.evaluate(() => document.querySelector('#panel [data-skin="rainbow"]')?.click() || document.querySelector('#panel .perk.skin.on [data-skin]').click());
await p.evaluate(() => { if (window.__ss.save.skin !== 'rainbow') document.querySelector('#panel [data-skin="rainbow"]').click(); }); await p.waitForTimeout(300);
await p.click('#panelClose'); await p.waitForTimeout(500);
await p.screenshot({ path: out + 'meny-regnbage-topp.png' });
await p.evaluate(() => document.getElementById('btnPlay').click());
await p.waitForFunction(() => window.__ss.G.mode === 'run', null, { timeout: 30000 });
await p.waitForTimeout(2600); await p.screenshot({ path: out + 'lopp1.png' });
const h1 = await p.evaluate(() => { let h; window.__ss.G.me.m.root.traverse((o) => { if (o.isMesh && o.material?.emissiveIntensity === 0.45) h = o.material.color.getHSL({}).h; }); return h; });
await p.waitForTimeout(1500); await p.screenshot({ path: out + 'lopp2.png' });
const h2 = await p.evaluate(() => { let h; window.__ss.G.me.m.root.traverse((o) => { if (o.isMesh && o.material?.emissiveIntensity === 0.45) h = o.material.color.getHSL({}).h; }); return h; });
check(h1 != null && h2 != null && Math.abs(h1 - h2) > 0.05, `regnbågen byter färg under loppet (${h1?.toFixed(2)} → ${h2?.toFixed(2)})`);

check(!errs.length, 'inga fel i sidan' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await b.close();
console.log(ok.map((x) => '✓ ' + x).join('\n')); if (bad.length) console.log(bad.map((x) => '✗ ' + x).join('\n'));
console.log(`${ok.length}/${ok.length + bad.length}`); process.exit(bad.length ? 1 : 0);
