// Skärmbilder av det nya på en bana: tåget vid övergången, puckelpisten, snöhopp, polkagrisar, renar, portar.
// En bot styr. Tåget ställs så att det är mitt på banan när tomten kommer (bara för bilden).
//   node tools/feat-shot.mjs [bana] [prefix]      (servern: node tools/serve.mjs)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const L = +(process.argv[2] || 3), pre = process.argv[3] || 'f' + L;
const out = 'D:/GamesProjects/santa-surfer/shots/';
const b = await chromium.launch(process.env.GPU ? { headless: true, channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] } : { headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
const c = await b.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'sv-SE' });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 4).join(' | '))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const up = Math.max(0, L - 1);
await p.addInitScript(([l, u]) => { localStorage.setItem('santasurfer.save', JSON.stringify({ level: l, sel: l, coins: 500, races: 3, up: { hill: u, sled: +(new URLSearchParams(location.search).get('sled') ?? u), income: 0 }, hints: { steer: 1, flip: 1 }, streak: { n: 4, last: '' } })); }, [L, up]);
await p.goto(`http://localhost:8964/?lang=sv${process.env.SLED ? '&sled=' + process.env.SLED : ''}`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 });
await p.waitForTimeout(1500);
if (await p.evaluate(() => !document.getElementById('panel').hidden)) { await p.screenshot({ path: `${out}${pre}-0ruta.png` }); await p.evaluate(() => document.getElementById('panelClose').click()); await p.waitForTimeout(600); }
await p.screenshot({ path: `${out}${pre}-0meny.png` });
const feats = await p.evaluate(() => {
  const T = window.__ss.G.T, f = [];
  for (const o of T.objs) {
    if (o.k === 'mover' && o.kind === 'tag') f.push({ n: 'tag', s: o.s, lead: 16 });
    if (o.k === 'mover' && o.kind !== 'tag') f.push({ n: o.kind, s: o.s, lead: 12 });
    if (o.k === 'obst' && o.kind === 'polka') f.push({ n: 'polka', s: o.s, lead: 9 });
    if (o.k === 'ramp') f.push({ n: o.big ? 'storthopp' : 'hopp', s: o.s, lead: 4 });
    if (o.k === 'gate') f.push({ n: 'port', s: o.s, lead: 8 });
    if (o.k === 'obst' && o.kind !== 'polka') f.push({ n: 'hinder-' + o.kind, s: o.s, lead: 10 });
  }
  for (const z of T.moguls) f.push({ n: 'puckel', s: z.s0 + 25, lead: 0 });
  // en av varje sort, i ordning längs banan
  const seen = new Set(); return f.sort((a, b) => a.s - b.s).filter((x) => { const k = x.n.startsWith('hinder') ? x.n : x.n; if (seen.has(k)) return false; seen.add(k); return true; });
});
console.log('att fota:', feats.map((f) => `${f.n}@${Math.round(f.s)}`).join(' '));
await p.evaluate(() => document.getElementById('btnPlay').click());
await p.waitForFunction(() => { const d = window.__ss.G.me.drop; return !d || d.u > 0.85; }, null, { timeout: 15000 });
await p.keyboard.press('Space');
await p.evaluate(async () => {
  const { botInput } = await import('/js/bot.js'); const { moverPos, MOVER } = await import('/js/track.js'); const { G } = window.__ss;
  const press = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
  let held = new Set();
  setInterval(() => {
    if (G.mode !== 'run') return; const R = G.me.R;
    // tåget: ställ fasen så att loket är mitt på banan när tomten är 16 m före spåret
    for (const o of G.T.objs) if (o.k === 'mover' && o.kind === 'tag') { const d = o.s - R.s; if (d > 16 && d < 120 && R.v > 3) { const M = MOVER.tag, tA = R.t + (d - 16) / R.v; o.ph = (M.RX + M.len * 0.5) / M.v - tA; o.__set = true; } }
    const i = botInput(R, 1); const want = new Set(); if (i.steer < -0.3) want.add('ArrowLeft'); if (i.steer > 0.3) want.add('ArrowRight'); if (i.flip > 0) want.add('ArrowUp');
    for (const k of held) if (!want.has(k)) press(k, false); for (const k of want) if (!held.has(k)) press(k, true); held = want;
  }, 30);
});
await p.waitForFunction(() => window.__ss.G.mode === 'run', null, { timeout: 30000 });
for (const f of feats) {
  const ok = await p.waitForFunction((s) => window.__ss.G.mode !== 'run' || window.__ss.G.me.R.s >= s, f.s - f.lead, { timeout: 120000, polling: 50 }).then(() => true, () => false);
  if (!ok || (await p.evaluate(() => window.__ss.G.mode)) !== 'run') break;
  await p.screenshot({ path: `${out}${pre}-${f.n}.png` }); console.log('✓', f.n);
}
await p.waitForSelector('#results:not([hidden])', { timeout: 120000 }).catch(() => {});
await p.waitForTimeout(800); await p.screenshot({ path: `${out}${pre}-resultat.png` });
const st = await p.evaluate(() => { const { G } = window.__ss; return { mode: G.mode, s: Math.round(G.me.R.s), coins: Math.round(G.me.R.coins), tackles: G.me.R.tackles, gates: G.me.R.gates }; });
console.log(JSON.stringify(st), 'fel', JSON.stringify(errs));
await b.close();
