// Provkörning av Grand Snow Prix: rutan, startfållan med 20 åkare, ett helt lopp (bot styr och svänger in i den
// bredvid för att knuffas), fartbonusen bakifrån, bildfrekvensen och resultatet. Skärmbilder i shots/gp-*.png.
//   GPU=1 node tools/gp-test.mjs [bana=9]
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const L = +(process.argv[2] || 9), out = 'D:/GamesProjects/santa-surfer/shots/gp-';
const b = await chromium.launch(process.env.GPU ? { headless: true, channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] } : { headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
const c = await b.newContext({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'sv-SE' });
const p = await c.newPage();
p.on('pageerror', (e) => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 4).join(' | ')));
p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
const up = Math.max(0, L - 2);
await p.addInitScript(([l, u]) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('santasurfer.save', JSON.stringify({ level: l, sel: l, coins: 6000, races: 3, up: { hill: u, sled: u, trail: 6, income: 2 }, hints: { steer: 1, flip: 1 }, streak: { n: 4, last: '' },
    plv: 3, xp: 120, trails: [0, 4], trail: 4, rivals: { grums: { met: 1, beat: 1 } }, daily: { step: 1, last: new Date().toISOString().slice(0, 10) } }));
}, [L, up]);
await p.goto('http://localhost:8964/?lang=sv');
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 });
await p.waitForTimeout(1500);
const closeP = () => p.evaluate(() => { if (!document.getElementById('panel').hidden) document.getElementById('panelClose').click(); });
await closeP(); await p.waitForTimeout(400);
await p.screenshot({ path: out + 'meny.png' });
await p.evaluate(() => document.querySelector('[data-panel="gp"]').click()); await p.waitForTimeout(700);
await p.screenshot({ path: out + 'ruta.png' });
await p.evaluate(() => document.getElementById('gpGo').click());
await p.waitForTimeout(900); await p.screenshot({ path: out + 'fallan.png' });
// spelaren: bot som styr, och svänger in i den som ligger precis bredvid
await p.evaluate(async () => {
  const { botInput } = await import('/js/bot.js'); const { G } = window.__ss;
  const press = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
  let held = new Set(), ram = 0, rdir = 0;
  window.__log = { cu: [], place: [], kmh: [], frames: 0, t0: 0 };
  const fr = () => { window.__log.frames++; requestAnimationFrame(fr); }; requestAnimationFrame(fr);
  setInterval(() => {
    if (G.mode !== 'run') return; const R = G.me.R;
    const bi = botInput(R, 0.9, Math.random, 0, { gifts: 1, ramps: 1, flips: 1, aggro: 0.8 }, G.riders.map((x) => x.R)); let s = bi.steer;
    const nb = G.riders.find((o) => o !== G.me && Math.abs(o.R.s - R.s) < 1.5 && Math.abs(o.R.dx - R.dx) < 3.2 && Math.abs(o.R.dx - R.dx) > 0.6 && o.R.crashT <= 0);
    if (ram <= 0 && nb && Math.random() < 0.08) { ram = 10; rdir = Math.sign(nb.R.dx - R.dx); }
    if (ram > 0) { ram--; s = rdir; }
    const want = new Set(); if (s < -0.3) want.add('ArrowLeft'); if (s > 0.3) want.add('ArrowRight'); if (bi.flip > 0) want.add('ArrowUp');
    for (const k of held) if (!want.has(k)) press(k, false); for (const k of want) if (!held.has(k)) press(k, true); held = want;
  }, 30);
  setInterval(() => { if (G.mode !== 'run') return; const l = window.__log, all = [...G.riders].sort((a, b) => b.R.s - a.R.s); l.place.push(all.indexOf(G.me) + 1); l.cu.push(+G.me.R.cu.toFixed(3)); l.kmh.push(Math.round(G.me.R.v * 3.6)); (l.gap ||= []).push(Math.round(all[0].R.s - G.me.R.s)); (l.spread ||= []).push(Math.round(all[0].R.s - all[all.length - 1].R.s)); (l.cr ||= []).push(G.me.R.crashT > 0 ? 1 : 0); }, 1000);
});
await p.waitForFunction(() => window.__ss.G.mode === 'run', null, { timeout: 30000 });
const f0 = await p.evaluate(() => window.__log.frames); const t0 = Date.now();
await p.waitForTimeout(2500); await p.screenshot({ path: out + 'start.png' });
const fps = await p.evaluate(() => window.__log.frames).then((f) => ((f - f0) / ((Date.now() - t0) / 1000)).toFixed(1));
const info = await p.evaluate(() => window.__ss.G.riders.map((r) => `${r.name}${r.rival ? '*' : ''}${r.char ? '(' + r.char + ')' : ''}`).join(', '));
console.log('fältet (' + (await p.evaluate(() => window.__ss.G.riders.length)) + '):', info, '\nbilder/s första sekunderna:', fps);
await p.waitForTimeout(9000); await p.screenshot({ path: out + 'mitt.png' });
await p.waitForFunction(() => { const { G } = window.__ss, R = G.me.R; return G.mode !== 'run' || G.riders.filter((o) => o !== G.me && Math.abs(o.R.s - R.s - 4) < 5 && Math.abs(o.R.dx - R.dx) < 6).length >= 3; }, null, { timeout: 60000, polling: 50 }).catch(() => {});
await p.screenshot({ path: out + 'klunga.png' });
await p.waitForSelector('#results:not([hidden])', { timeout: 240000 }).catch(() => {});
await p.waitForTimeout(900); await p.screenshot({ path: out + 'resultat.png' });
const st = await p.evaluate(() => {
  const { G, save } = window.__ss, l = window.__log;
  return { place: G.results?.place, n: G.results?.n, earned: G.results?.earned, ft: G.me.R.finishT?.toFixed(1), len: G.T.len, msgs: G.results?.msgs,
    me: { tackles: G.me.R.tackles, smart: G.me.R.smart }, fieldTackles: G.riders.reduce((a, r) => a + r.R.tackles, 0), fieldSmart: G.riders.reduce((a, r) => a + r.R.smart, 0),
    placeOverTime: l.place.join(','), gapToLeader: l.gap.join(','), fieldSpread: l.spread.join(','), crashedSamples: l.cr.join(''), finishTimes: G.riders.map((r) => (r.R.finishT || 0).toFixed(0)).join(','), kmh: l.kmh.join(','), cu: [Math.min(...l.cu), Math.max(...l.cu)], gp: save.gp };
});
console.log(JSON.stringify(st, null, 1));
console.log('fel', JSON.stringify(errs));
await b.close();
