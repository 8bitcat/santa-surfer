// Omritningen: samma scener före och efter. node tools/omr.mjs <fore|efter> [filter-regexp]
// Före = den frysta kopian i tools/out/fore, efter = arbetsmappen. Egen server på en port per process, så att delar kan köras samtidigt.
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/')('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fas = process.argv[2] || 'efter', re = new RegExp(process.argv[3] || '.'), port = 20000 + (process.pid % 20000);
const OUT = path.join(ROOT, 'tools/out/omritning/');
const srv = spawn(process.execPath, [path.join(ROOT, fas === 'fore' ? 'tools/out/fore/tools/serve.mjs' : 'tools/serve.mjs'), port], { stdio: 'ignore' });
const w = (l, o = {}) => ({ level: l, sel: Math.max(1, l - 1), stars: { 1: 3, 2: 2, 3: 3 }, best: {}, orbs: [1, 2, 3], seen: true, ...o });
const BAS = { level: 14, sel: 9, coins: 24800, races: 60, name: 'Du', plv: 8, xp: 300, up: { sled: 7, hill: 7, trail: 5, income: 5 }, stars: { 1: 3, 2: 3, 3: 2, 4: 3, 5: 3, 6: 2, 7: 3, 8: 1 }, world: 1, w2: w(9), w3: w(9), w4: w(7), boost: { magnet: 2, shield: 1, turbo: 3 },
  hints: { guide: 1, steer: 1, flip: 1, tackle: 1 }, daily: { step: 3, last: '2099-01-01' } };
const S = [{ n: 'zoom-ikoner', url: '/tools/ikoner.html', vp: [1500, 1200] }, { n: 'zoom-tomte', url: '/tools/chars-preview.html?view=trio&only=santa', vp: [1800, 440] }];
const ui = (n, o = {}) => S.push({ n: 'ui-' + n, ...o });
ui('meny-tomteland', { panel: '' });
for (const [k, wd] of [['norr', 2], ['peppar', 3], ['fjall', 4]]) ui('meny-' + k, { save: { world: wd }, panel: '' });
ui('meny-ny', { save: null, panel: '' });
for (const p of ['map', 'santas', 'shop', 'stall', 'gp', 'modes', 'friends', 'settings', 'daily', 'missions', 'event', 'streak', 'workshop', 'pass', 'liga', 'rivals', 'downhill', 'lavin', 'jr', 'park']) ui('ruta-' + p, { panel: p });
const lopp = (n, sv, s, o = {}) => S.push({ n: 'lopp-' + n, save: sv, s, ...o });
for (const s of [120, 420, 700]) { lopp('tomteland-' + s, { sel: 4 }, s); lopp('alp-' + s, { sel: 10 }, s); lopp('norr-' + s, { world: 2, w2: w(9, { sel: 5 }) }, s); lopp('peppar-' + s, { world: 3, w3: w(9, { sel: 5 }) }, s); lopp('fjall-' + s, { world: 4, w4: w(9, { sel: 5 }) }, s); }
lopp('tomteland-mal', { sel: 4 }, -28); lopp('hopp', { sel: 4 }, 'ramp'); lopp('resultat', { sel: 3 }, 'res'); lopp('paus', { sel: 4 }, 200, { paus: 1 });
for (const m of ['gp', 'lavin', 'jr', 'park']) S.push({ n: 'lage-' + m, save: {}, lage: m, s: m === 'jr' ? 150 : 260 });
for (const v of ['front', 'back']) S.push({ n: 'galleri-figurer-' + v, url: `/tools/chars-preview.html?view=${v}`, vp: [1800, 1500] });
S.push({ n: 'galleri-slador', url: '/tools/sleds-preview.html', vp: [1600, 1300] }, { n: 'galleri-saker', url: '/tools/props-preview.html', vp: [1600, 1300] }, { n: 'galleri-norr', url: '/tools/norr-preview.html', vp: [1600, 1300] });
const jobb = S.filter((x) => re.test(x.n)), errs = new Set();
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
await new Promise((r) => setTimeout(r, 400));
const T0 = Date.now(), logg = (j, m) => process.env.LOGG && console.log(((Date.now() - T0) / 1000).toFixed(1), j.n, m);
async function kor(j) {
  const c = await b.newContext({ viewport: j.vp ? { width: j.vp[0], height: j.vp[1] } : { width: 390, height: 844 }, hasTouch: !j.vp, isMobile: !j.vp, deviceScaleFactor: j.vp ? 1 : 2, locale: 'sv-SE' });
  const p = await c.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => errs.add(j.n + ': ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_|CORS/.test(m.text())) errs.add(j.n + ': ' + m.text().slice(0, 300)); });
  try {
    if (j.url) { await p.goto(`http://localhost:${port}${j.url}`); await p.waitForFunction(() => window.__done, null, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(400); await p.screenshot({ path: OUT + `${j.n}-${fas}.png`, fullPage: true }); return; }
    const sv = j.save === null ? { hints: { guide: 1 } } : { ...BAS, ...(j.save || {}) };
    await p.addInitScript((s) => { let a = 7; Math.random = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; localStorage.setItem('santasurfer.save', JSON.stringify(s)); }, sv);
    await p.goto(`http://localhost:${port}/?lang=sv&api=http://127.0.0.1:1&testkop=1&idag=2026-12-20`);
    logg(j, 'laddad'); await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])'); logg(j, 'meny'); await p.waitForTimeout(1500);
    if (await p.evaluate(() => !document.getElementById('panel').hidden)) await p.evaluate(() => document.getElementById('panelClose').click());
    if (j.panel) await p.evaluate((n) => window.__ss.fx.openPanel(n), j.panel);
    if (j.panel !== undefined) { await p.waitForTimeout(700); await p.screenshot({ path: OUT + `${j.n}-${fas}.png` }); return; }
    if (j.lage) { await p.evaluate((n) => window.__ss.fx.openPanel(n), j.lage); await p.waitForTimeout(300); await p.evaluate(() => (document.querySelector('#panelBody .btn.green, #panelBody .btn.red, #panelBody .btn.gold, #panelBody .btn')).click()); }
    else await p.evaluate(() => document.getElementById('btnPlay').click());
    await p.waitForFunction(() => window.__ss.G.mode === 'run' && !window.__ss.G.me.drop);
    await p.evaluate(async (s) => {
      const { G } = window.__ss, { groundY } = await import('/js/track.js'); const T = G.T; let S = s;
      if (s === 'ramp') { const r = T.ramps[1] || T.ramps[0]; S = r.s - 14; } else if (s === 'res') S = T.len - 30; else if (s < 0) S = T.len + s;
      G.riders.forEach((r, i) => { const R = r.R; R.s = S + (r === G.me ? 0 : 6 + i * 5); R.dx = r === G.me ? (s === 'ramp' ? (T.ramps[1] || T.ramps[0]).dx : 0) : [-4, 4, -2, 5, -6][i % 5]; R.y = groundY(T, R.s, R.dx); R.air = false; R.vy = 0; R.v = s === 'ramp' ? 34 : 24; R.landed = true; });
    }, j.s);
    logg(j, 'i loppet');
    if (j.s === 'res') { await p.waitForFunction(() => !document.getElementById('results').hidden); await p.waitForTimeout(1500); }
    else if (j.s === 'ramp') { await p.waitForFunction(() => window.__ss.G.me.R.air).catch(() => {}); await p.waitForTimeout(450); } else await p.waitForTimeout(j.s < 0 ? 350 : 900);
    if (j.paus) { await p.evaluate(() => document.getElementById('btnPause').click()); await p.waitForTimeout(400); }
    await p.screenshot({ path: OUT + `${j.n}-${fas}.png` });
  } catch (e) { errs.add(j.n + ': ' + String(e.message).slice(0, 160)); } finally { await c.close(); }
}
const ko = [...jobb]; await Promise.all(Array.from({ length: 2 }, async () => { while (ko.length) { const j = ko.shift(), n = errs.size; await kor(j); if (errs.size > n && !j.om) { j.om = 1; const e = [...errs].filter((x) => x.startsWith(j.n + ': ') && /Timeout/.test(x)); if (e.length) { e.forEach((x) => errs.delete(x)); ko.push(j); } } } }));
logg({ n: '' }, 'klart'); srv.kill(); console.log(jobb.length + ' scener', errs.size ? 'FEL\n' + [...errs].join('\n') : 'inga fel');
process.exit(0);
