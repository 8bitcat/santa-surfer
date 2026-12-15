// Prov av delningen och «Fler spel från 8bitcat» (Kontrolltornet 15 dec, flerspel8.js):
//  1. «Dela» vid vänkoden delar https://apps.apple.com/app/id6846173985 (inte 8bitcat.github.io) med koden i texten.
//  2. Fler spel visar listan från appar.8bitcat.io/flerspel (Apples ikoner, utan Santa Surfer).
//  3. Utan nät (appar.8bitcat.io blockerad, ingen sparad lista): den inbyggda reservlistan med egna ikoner.
//   node tools/serve.mjs 8971  &&  node tools/dela-test.mjs [sv|en] [port]
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', port = process.argv[3] || '8971', P = (n) => `D:/GamesProjects/santa-surfer/shots/dela-${lang}-${n}.png`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const fel = [];
const ok = (v, m) => { if (!v) fel.push(m); console.log((v ? '✓ ' : '✗ ') + m); };

async function sida(offline) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: lang === 'sv' ? 'sv-SE' : 'en-US' });
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  if (offline) await p.route(/appar\.8bitcat\.io|mzstatic\.com/, (r) => r.abort());
  await p.addInitScript(() => {
    localStorage.setItem('santasurfer.save', JSON.stringify({ level: 4, sel: 4, coins: 900, races: 12, hints: { guide: 1 } }));
    window.__delat = [];
    navigator.share = async (d) => { window.__delat.push(d); };
  });
  await p.goto(`http://localhost:${port}/?lang=${lang}&nog=1`);
  await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(2000);
  if (!(await p.locator('#panel').isHidden())) { await p.click('#panelClose'); await p.waitForTimeout(400); }
  return { c, p, errs };
}

// online: delning + listan från servern
{
  const { c, p, errs } = await sida(false);
  await p.click('[data-panel="friends"]');
  await p.waitForSelector('#btnShareCode', { timeout: 20000 }).catch(() => {});
  if (await p.locator('#btnShareCode').count()) {
    await p.click('#btnShareCode'); await p.waitForTimeout(500);
    const d = await p.evaluate(() => window.__delat[0]);
    console.log('  delat:', JSON.stringify(d));
    ok(d?.url === 'https://apps.apple.com/app/id6846173985', 'vänkoden delas med App Store-länken');
    ok(!/8bitcat\.(io|github)/.test(JSON.stringify(d)), 'ingen 8bitcat-webbadress i delningen');
    ok(/[A-Z0-9]{4,}/.test(d?.text || ''), 'vänkoden står i texten');
    await p.screenshot({ path: P('1-vanner') });
  } else ok(false, 'ingen vänkod (servern santasurfer.8bitcat.io svarade inte)');
  await p.click('#panelClose'); await p.waitForTimeout(300);
  await p.evaluate(() => document.getElementById('btnSettings').click()); await p.waitForTimeout(3500);
  const more = await p.$$eval('#moreGames a', (as) => as.map((a) => ({ n: a.textContent, img: a.querySelector('img').src, href: a.href })));
  console.log(`  fler spel (${more.length}):`, more.slice(0, 4).map((m) => m.n).join(', '), '…');
  ok(more.length >= 5 && more.some((m) => /mzstatic\.com/.test(m.img)), 'Fler spel visar listan från appar.8bitcat.io med Apples ikoner');
  ok(!more.some((m) => /6846173985/.test(m.href) || /Santa Surfer/.test(m.n)), 'Santa Surfer själv finns inte i listan');
  ok(more.every((m) => /^https:\/\/apps\.apple\.com\//.test(m.href)), 'alla länkar går till App Store');
  await p.locator('#moreGames').scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
  await p.screenshot({ path: P('2-flerspel') });
  ok(!errs.length, 'inga fel i konsolen' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await c.close();
}
// offline: reservlistan
{
  const { c, p, errs } = await sida(true);
  await p.evaluate(() => document.getElementById('btnSettings').click()); await p.waitForTimeout(6500);
  const more = await p.$$eval('#moreGames a', (as) => as.map((a) => ({ n: a.textContent, img: a.querySelector('img').getAttribute('src') })));
  ok(more.length >= 10 && more.every((m) => /^img\/more\//.test(m.img)), `utan nät: reservlistan med egna ikoner (${more.length})`);
  await p.locator('#moreGames').scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
  await p.screenshot({ path: P('3-flerspel-utan-nat') });
  ok(!errs.length, 'inga fel i konsolen (utan nät)' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await c.close();
}
await b.close();
console.log(fel.length ? `FEL: ${fel.length}` : 'ALLT GRÖNT');
process.exit(fel.length ? 1 : 0);
