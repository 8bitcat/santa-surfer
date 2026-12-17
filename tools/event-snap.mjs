// Bilder till App Store-händelsen Norrskensveckan (app/tools/asc-event.mjs): eventkortet 1920×1080 (kort.jpg) och
// detaljsidan 1080×1920 (sida.jpg). Ett riktigt glaciärlopp (bana 1, boten kör), utan knappar och text i bilden –
// App Store skriver händelsens namn själv. Bilderna har ingen text, så samma bild gäller båda språken.
//   node tools/serve.mjs 8964   (i ett annat fönster)
//   node tools/event-snap.mjs [port] [aurora|candy]   → app/store/event/<händelse>/kort-N.jpg + sida-N.jpg (kandidater)
//   candy = Pepparkaksfesten (1.2): ett lopp i Pepparkaksbergen, bana 4, med Pepparkakstomten
//   fjall = Vinterspelen (s5, feb 2027): ett lopp i Fjällvärlden, bana 4, med Slalomtomten
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/')('playwright');
const port = process.argv[2] || '8964', EV = process.argv[3] || 'aurora', UT = `D:/GamesProjects/santa-surfer/app/store/event/${EV}`;
const W = EV === 'fjall' ? 4 : EV === 'candy' ? 3 : 2, IDAG = EV === 'fjall' ? '2027-02-10' : EV === 'candy' ? '2027-01-10' : '2026-12-20';
fs.mkdirSync(UT, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=d3d11'] });
for (const [namn, vp, dsf] of [['kort', { width: 960, height: 540 }, 2], ['sida', { width: 360, height: 640 }, 3]]) {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: dsf, hasTouch: true, locale: 'en-US' });
  const p = await c.newPage();
  // en spelare mitt i glaciären (bana 4) med Norrskenstomten – så att bilden visar den nya världen
  await p.addInitScript((W) => { if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 9, sel: 9, coins: 30000, races: 50, world: W, suit: W === 4 ? 15 : W === 3 ? 12 : 10, up: { hill: 9, sled: 9, trail: 5, income: 4 }, stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 2, 8: 2 }, w2: { level: 13, sel: 4, stars: { 1: 3, 2: 3, 3: 2 }, best: {}, orbs: [1, 2], seen: true }, w3: { level: W === 4 ? 16 : 5, sel: 4, stars: { 1: 3, 2: 3, 3: 2 }, best: {}, orbs: [1, 2], seen: true }, w4: { level: 5, sel: 4, stars: { 1: 3, 2: 3, 3: 2 }, best: {}, orbs: [1, 2], seen: true }, daily: { step: 2, last: '2026-12-20' } })); } }, W);
  await p.goto(`http://localhost:${port}/?lang=en&testkop=1&idag=${IDAG}`);
  await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 }); await p.waitForTimeout(2000);
  if (!(await p.locator('#panel').isHidden())) { await p.click('#panelClose'); await p.waitForTimeout(400); }
  for (let k = 0; k < 3 && !(await p.evaluate((W) => window.__ss.save.world === W, W)); k++) { await p.evaluate(() => document.getElementById('btnWorld').click()); await p.waitForTimeout(1800); }
  if (!(await p.locator('#panel').isHidden())) { await p.click('#panelClose'); await p.waitForTimeout(400); }
  console.log(namn, JSON.stringify(await p.evaluate(() => ({ w: window.__ss.save.world, wn: window.__ss.G.wn, mode: window.__ss.G.mode, guide: !!document.getElementById('guide') }))));
  await p.evaluate(() => document.getElementById('btnPlay').click()); await p.waitForTimeout(500);
  await p.waitForFunction(() => { const d = window.__ss.G.me.drop; return !d || d.u > 0.85; }, null, { timeout: 60000 }).catch(async () => console.log('drop?', JSON.stringify(await p.evaluate(() => ({ mode: window.__ss.G.mode, drop: window.__ss.G.me.drop }))))); await p.keyboard.press('Space');
  await p.evaluate(async () => {
    const { botInput } = await import('/js/bot.js'); const { G } = window.__ss;
    const press = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); let held = new Set();
    setInterval(() => { if (G.mode !== 'run') return; const i = botInput(G.me.R, 1);
      const want = new Set(); if (i.steer < -0.3) want.add('ArrowLeft'); if (i.steer > 0.3) want.add('ArrowRight');
      for (const x of held) if (!want.has(x)) press(x, false); for (const x of want) if (!held.has(x)) press(x, true); held = want; }, 30);
    // bara 3D-bilden: göm allt som inte är eller innehåller spelets canvas
    const st = document.createElement('style'); st.textContent = '.snapdold{visibility:hidden!important}'; document.head.append(st);
    setInterval(() => { for (const e of document.querySelectorAll('body *')) if (e.tagName !== 'CANVAS' && !e.querySelector('canvas')) e.classList.add('snapdold'); for (const r of G.riders || []) if (r.m?.tag) r.m.tag.visible = false; }, 50);
  });
  for (let i = 1; i <= 6; i++) { await p.waitForTimeout(i === 1 ? 900 : 1300); await p.screenshot({ path: `${UT}/${namn}-${i}.jpg`, type: 'jpeg', quality: 92 }); }
  await c.close();
}
await b.close();
console.log('klart:', UT);
