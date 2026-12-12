// Provkörning av 0.4: menyn (tomtenivå, engångssaker, fyra uppgraderingar), rutorna Verkstan/Rivaler/Störtlopp,
// ett lopp med rivaler (bot styr, tacklar när någon är bredvid) och dagens störtlopp. Skärmbilder i shots/v4-*.png.
//   GPU=1 node tools/v4-test.mjs [bana=9]
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const L = +(process.argv[2] || 9), out = 'D:/GamesProjects/santa-surfer/shots/v4-';
const b = await chromium.launch(process.env.GPU ? { headless: true, channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] } : { headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
const c = await b.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'sv-SE' });
const p = await c.newPage();
p.on('pageerror', (e) => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 4).join(' | ')));
p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
const up = Math.max(0, L - 2);
await p.addInitScript(([l, u]) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('santasurfer.save', JSON.stringify({ level: l, sel: l, coins: 60000, races: 3, up: { hill: u, sled: u, trail: 8, income: 2 }, hints: { steer: 1, flip: 1 }, streak: { n: 4, last: '' },
    boost: { magnet: 2, shield: 1, turbo: 1 }, armed: { magnet: true, shield: true, turbo: true }, plv: 3, xp: 120, trails: [0, 4], trail: 4, rivals: { grums: { met: 1, beat: 3 }, mor: { met: 1, beat: 1 } }, daily: { step: 1, last: new Date().toISOString().slice(0, 10) } }));
}, [L, up]);
await p.goto('http://localhost:8964/?lang=sv');
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 });
await p.waitForTimeout(1500);
const closeP = () => p.evaluate(() => { if (!document.getElementById('panel').hidden) document.getElementById('panelClose').click(); });
await closeP(); await p.waitForTimeout(500);
await p.screenshot({ path: out + 'meny.png' });
for (const name of ['workshop', 'rivals', 'downhill', 'settings']) {
  await p.evaluate((n) => document.querySelector(`[data-panel="${n}"]`)?.click() ?? (n === 'settings' && document.getElementById('btnSettings').click()), name);
  await p.waitForTimeout(700); await p.screenshot({ path: out + 'ruta-' + name + '.png' }); await closeP(); await p.waitForTimeout(400);
}
// bot som styr spelaren och tacklar när någon är bredvid
const drive = () => p.evaluate(async () => {
  const { botInput } = await import('/js/bot.js'); const { G } = window.__ss;
  const press = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
  let held = new Set(); clearInterval(window.__drv);
  window.__drv = setInterval(() => {
    if (G.mode === 'drop' && G.me.drop && G.me.drop.u > 0.85) press('Space', true), press('Space', false);
    if (G.mode !== 'run') return; const R = G.me.R;
    const i = botInput(R, 1, Math.random, 0, { gifts: 1, ramps: 1, flips: 1, aggro: 0.8 }, G.riders.map((x) => x.R));
    const want = new Set(); if (i.steer < -0.3) want.add('ArrowLeft'); if (i.steer > 0.3) want.add('ArrowRight'); if (i.flip > 0) want.add('ArrowUp');
    if (R.tackleCD <= 0 && G.riders.some((o) => o !== G.me && Math.abs(o.R.s - R.s) < 1.4 && Math.abs(o.R.dx - R.dx) < 3 && Math.abs(o.R.dx - R.dx) > 0.6)) { press('KeyE', true); press('KeyE', false); }
    for (const k of held) if (!want.has(k)) press(k, false); for (const k of want) if (!held.has(k)) press(k, true); held = want;
  }, 30);
});
async function race(tag) {
  await drive();
  await p.waitForFunction(() => window.__ss.G.mode === 'run', null, { timeout: 30000 });
  await p.waitForTimeout(1200); await p.screenshot({ path: out + tag + '-start.png' });
  const info = await p.evaluate(() => window.__ss.G.riders.map((r) => `${r.name}${r.rival ? '*' : ''}(${r.char || 'tomte'})`).join(', '));
  console.log(tag, 'fältet:', info);
  // en bild i luften (glitter) och en när någon är nära
  await p.waitForFunction(() => { const R = window.__ss.G.me.R; return window.__ss.G.mode !== 'run' || (R.air && R.airT > 0.5); }, null, { timeout: 60000, polling: 50 }).catch(() => {});
  await p.screenshot({ path: out + tag + '-luft.png' });
  await p.waitForFunction(() => { const { G } = window.__ss, R = G.me.R; return G.mode !== 'run' || (R.t > 8 && G.riders.some((o) => o !== G.me && Math.abs(o.R.s - R.s - 5) < 4 && Math.abs(o.R.dx - R.dx) < 5)); }, null, { timeout: 60000, polling: 50 }).catch(() => {});
  await p.screenshot({ path: out + tag + '-nara.png' });
  await p.waitForSelector('#results:not([hidden])', { timeout: 200000 }).catch(() => {});
  await p.waitForTimeout(900); await p.screenshot({ path: out + tag + '-resultat.png' });
  const st = await p.evaluate(() => { const { G, save } = window.__ss; return { par: G.dhParV, tt: G.results?.tt, medal: G.results?.stars, place: G.results?.place, earned: G.results?.earned, msgs: G.results?.msgs, me: { tackles: G.me.R.tackles, smart: G.me.R.smart, pen: G.me.R.pen, miss: G.me.R.miss, shield: G.me.R.shield, magnet: G.me.R.magnet }, others: G.riders.filter((r) => r !== G.me).map((r) => `${r.name}:t${r.R.tackles}/s${r.R.smart}`).join(' '), plv: save.plv, xp: save.xp, boost: save.boost }; });
  console.log(tag, JSON.stringify(st));
}
await p.evaluate(() => document.getElementById('btnPlay').click());
await race('lopp');
// dagens störtlopp
await p.evaluate(() => document.getElementById('btnMenu').click()); await p.waitForTimeout(800);
await p.evaluate(() => document.querySelector('[data-panel="downhill"]').click()); await p.waitForTimeout(800);
await p.evaluate(() => document.getElementById('dhGo').click());
await race('dh');
console.log('fel', JSON.stringify(errs));
await b.close();
