// Skärmbilder av startskärmen och alla rutor (iPhone-storlek) i shots/m-*.png, och fel i konsolen.
//   node tools/menushot.mjs [sv|en] [query]      (servern: node tools/serve.mjs)
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', extra = process.argv[3] || '';
const out = 'D:/GamesProjects/santa-surfer/shots/';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: lang === 'sv' ? 'sv-SE' : 'en-US' });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.addInitScript(() => { localStorage.setItem('santasurfer.save', JSON.stringify({ level: 6, sel: 6, coins: 2400, up: { hill: 5, sled: 4, income: 2 }, stars: { 1: 3, 2: 3, 3: 2, 4: 1, 5: 3 }, best: { 6: 820 }, races: 7, daily: { step: 2, last: '2000-01-01' } })); });
await p.goto(`http://localhost:8964/?lang=${lang}&testkop=1${extra}`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 });
await p.waitForTimeout(2500);
await p.screenshot({ path: out + 'm-0-daily-auto.png' });
if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
await p.waitForTimeout(600);
await p.screenshot({ path: out + 'm-1-start.png' });
for (const [i, name] of ['map', 'santas', 'shop', 'friends', 'settings', 'daily'].entries()) {
  await p.evaluate((n) => { const b = [...document.querySelectorAll('.side-btn')].find((x) => x.dataset.panel === n); if (b) b.click(); else document.getElementById(n === 'settings' ? 'btnSettings' : 'btnDaily').click(); }, name);
  await p.waitForTimeout(700);
  await p.screenshot({ path: out + `m-${i + 2}-${name}.png` });
  await p.click('#panelClose'); await p.waitForTimeout(300);
}
// köp startpaketet (testköp) och visa att guldtomten är vald
await p.click('#btnCoins'); await p.waitForTimeout(400);
await p.click('[data-buy="starter"]'); await p.waitForTimeout(800);
await p.screenshot({ path: out + 'm-8-kopt.png' });
await p.click('#panelClose'); await p.waitForTimeout(600);
await p.screenshot({ path: out + 'm-9-guld.png' });
console.log(JSON.stringify(await p.evaluate(() => ({ coins: window.__ss.save.coins, suit: window.__ss.save.suit, kop: window.__ss.save.kop }))));
console.log(errs.length ? 'FEL:\n' + errs.join('\n') : 'inga fel');
await b.close();
