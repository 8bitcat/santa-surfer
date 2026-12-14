// Prov av Game Center-delen (js/gamecenter.js, EXPANSION.md E5): tyst inloggning, prestationerna och topplistorna ur en
// påhittad sparfil, att inget skickas två gånger, och webben/app 1.0 utan pluginet. Capacitor är en attrapp där
// GameCenter räknar anropen. Slutkod 0 = ALLT GRÖNT. Skärmbild i .smoke/gc-*.png. (Kopia av Imperiums prov.)
//   node app/tools/gamecenter-test.mjs        (servar repots rot som tools/serve.mjs; inget bygge behövs)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOTS = path.join(ROT, '.smoke');
const PW = process.env.PLAYWRIGHT || 'D:/Qisy/QISYFrontend/QISYFrontend-1/node_modules/playwright';
const { chromium } = createRequire(import.meta.url)(PW);
fs.mkdirSync(SHOTS, { recursive: true });

const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROT, p);
  if (!f.startsWith(ROT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': TYP[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(s);
});
await new Promise((r) => srv.listen(0, r));
const BAS = `http://localhost:${srv.address().port}`;
const browser = await chromium.launch();
let fel = 0;
const ok = (v, t) => { console.log(`${v ? '✓' : '✗'} ${t}`); if (!v) fel++; };

// sparfilen: 25 klarade banor (level 26), 8 stjärnor i glaciären, 4 GP-vinster, fyra klara uppdrag (två 'done', två 'claimed')
const SPAR = {
  level: 26, coins: 100, gp: { races: 9, wins: 4, podium: 6, best: 1 }, streak: { n: 3, last: '', best: 5 },
  w2: { level: 4, sel: 1, stars: { 1: 3, 2: 2, 3: 3 }, best: {}, orbs: [1, 2], seen: true },
  ach: { w2_enter: 'claimed', gp_win: 'done', flip3: 'done', level_25: 'claimed', orbs_5: 'nej' }, feat: { flip3: true },
};
// lage: 'inloggad' | 'utloggad' | 'gammal' (app 1.0: Capacitor utan pluginet) | 'webb' (ingen Capacitor)
const ATTRAPP = ({ lage, spar, vagra }) => {
  try { localStorage.setItem('santasurfer.save', JSON.stringify(spar)); localStorage.removeItem('santasurfer.gc'); } catch { /* */ }
  window.__gc = { signIn: 0, show: 0, ach: [], lb: [], vagrat: [] };
  if (lage === 'webb') return;
  const inloggad = lage === 'inloggad';
  let vagrad = false;
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'ios',
    isPluginAvailable: (n) => (n === 'GameCenter' ? lage !== 'gammal' : false),
    Plugins: lage === 'gammal' ? {} : {
      GameCenter: {
        signIn: () => { window.__gc.signIn++; return Promise.resolve({ inloggad }); },
        show: () => { window.__gc.show++; return Promise.resolve(inloggad ? { ok: true } : { ok: false, inloggad: false }); },
        // första rapporten av `vagra` misslyckas (t.ex. inget nät) – den ska komma igen nästa varv
        reportAchievement: (o) => {
          if (o.id === vagra && !vagrad) { vagrad = true; window.__gc.vagrat.push(o.id); return Promise.resolve({ ok: false }); }
          window.__gc.ach.push(o.id); return Promise.resolve({ ok: true });
        },
        submitScore: (o) => { window.__gc.lb.push([o.leaderboardId, o.score]); return Promise.resolve({ ok: true }); },
      },
    },
  };
};

async function sida(lage, vagra = null, lang = 'sv') {
  const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: lang === 'sv' ? 'sv-SE' : 'en-US' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BAS) ? r.continue() : r.abort()));
  await ctx.addInitScript(ATTRAPP, { lage, spar: SPAR, vagra });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);
  const sidfel = [];
  page.on('pageerror', (e) => sidfel.push(e.message));
  await page.goto(`${BAS}/?lang=${lang}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.SSGC);
  await page.waitForTimeout(2500);   // starta() efter 1,5 s, sedan inloggning och första varvet
  return { ctx, page, sidfel };
}
const gc = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__gc)));
const varv = async (page) => { await page.evaluate(() => window.SSGC.vakt()); await page.waitForTimeout(200); };
const andraSpar = (page, fn) => page.evaluate((src) => {
  const s = JSON.parse(localStorage.getItem('santasurfer.save')); new Function('s', src)(s); localStorage.setItem('santasurfer.save', JSON.stringify(s));
}, fn);

{ // inloggad: prestationerna och topplistorna en gång, sedan bara det som blivit bättre
  const { ctx, page, sidfel } = await sida('inloggad', 'santasurfer.ach.flip3');
  ok(await page.evaluate(() => window.SSGC.available() === true), 'SSGC.available() = true i appen med pluginet');
  let a = await gc(page);
  ok(a.signIn >= 1, 'tyst inloggning vid start');
  const vantade = ['w2_enter', 'gp_win', 'level_25'].map((x) => 'santasurfer.ach.' + x);
  ok(vantade.every((x) => a.ach.includes(x)), `'done' och 'claimed' rapporteras: ${a.ach.join(', ')}`);
  ok(!a.ach.includes('santasurfer.ach.orbs_5') && !a.ach.some((x) => /w2_5|w2_all|w2_stars|orbs_all|ride_giant|rivals_all|dh_gold|streak_7/.test(x)),
    'inga andra prestationer (orbs_5 = "nej" räknas inte)');
  ok(a.vagrat.join() === 'santasurfer.ach.flip3', 'flip3 misslyckades första gången (attrappen vägrade)');
  const lb = Object.fromEntries(a.lb);
  ok(lb['santasurfer.lb.level'] === 25, `topplistan level = save.level − 1 = ${lb['santasurfer.lb.level']}`);
  ok(lb['santasurfer.lb.aurorastars'] === 8, `aurorastars = summan av w2.stars = ${lb['santasurfer.lb.aurorastars']}`);
  ok(lb['santasurfer.lb.gpwins'] === 4, `gpwins = gp.wins = ${lb['santasurfer.lb.gpwins']}`);
  ok(a.lb.length === 3, `tre topplisteresultat (${a.lb.length})`);
  await varv(page);
  a = await gc(page);
  ok(a.ach.filter((x) => x === 'santasurfer.ach.flip3').length === 1, 'flip3 kom med ett senare varv (efter felet), en gång');
  const fore = a.ach.length + a.lb.length;
  await varv(page); await varv(page);
  a = await gc(page);
  ok(a.ach.length + a.lb.length === fore, `inget skickas två gånger (${a.ach.length} prestationer, ${a.lb.length} resultat efter tre varv till)`);
  ok(new Set(a.ach).size === a.ach.length, 'varje prestation exakt en gång');
  // bättre resultat och ett nytt uppdrag
  await andraSpar(page, 's.gp.wins = 5; s.w2.stars["4"] = 3; s.ach.rivals_all = "done"; s.level = 26;');
  await varv(page);
  const b = await gc(page);
  const ny = b.lb.slice(a.lb.length);
  ok(ny.length === 2 && ny.some(([id, v]) => id === 'santasurfer.lb.gpwins' && v === 5) && ny.some(([id, v]) => id === 'santasurfer.lb.aurorastars' && v === 11),
    `bara förbättringarna skickas: ${JSON.stringify(ny)}`);
  ok(b.ach.slice(a.ach.length).join() === 'santasurfer.ach.rivals_all', `nytt uppdrag → bara rivals_all: ${b.ach.slice(a.ach.length)}`);
  await andraSpar(page, 's.gp.wins = 2;');   // sämre (t.ex. nollställt spel) → skickas inte
  await varv(page);
  ok((await gc(page)).lb.length === b.lb.length, 'sämre resultat skickas inte');
  const minne = await page.evaluate(() => JSON.parse(localStorage.getItem('santasurfer.gc')));
  ok(minne.klara.length === 5 && minne.basta['santasurfer.lb.gpwins'] === 5, `minnet santasurfer.gc: ${minne.klara.length} klara, gpwins ${minne.basta['santasurfer.lb.gpwins']}`);
  await page.evaluate(() => window.SSGC.show());
  ok((await gc(page)).show === 1, 'SSGC.show() öppnar Game Center');
  await page.screenshot({ path: path.join(SHOTS, 'gc-santa.png') });
  ok(!sidfel.length, `inga sidfel ${sidfel.join(' | ')}`);
  await ctx.close();
}
{ // ett nytt sidladdning med samma minne: inget skickas igen
  const ctx = await browser.newContext();
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BAS) ? r.continue() : r.abort()));
  const page = await ctx.newPage();
  await page.goto(`${BAS}/privacy.html`);
  await page.evaluate((spar) => {
    localStorage.setItem('santasurfer.save', JSON.stringify(spar));
    localStorage.setItem('santasurfer.gc', JSON.stringify({ klara: ['santasurfer.ach.w2_enter', 'santasurfer.ach.gp_win', 'santasurfer.ach.flip3', 'santasurfer.ach.level_25'], basta: { 'santasurfer.lb.level': 25, 'santasurfer.lb.aurorastars': 8, 'santasurfer.lb.gpwins': 4 } }));
  }, SPAR);
  await ctx.addInitScript(() => {
    window.__gc = { signIn: 0, show: 0, ach: [], lb: [] };
    window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: () => true, Plugins: { GameCenter: {
      signIn: () => { window.__gc.signIn++; return Promise.resolve({ inloggad: true }); }, show: () => Promise.resolve({ ok: true }),
      reportAchievement: (o) => { window.__gc.ach.push(o.id); return Promise.resolve({ ok: true }); },
      submitScore: (o) => { window.__gc.lb.push([o.leaderboardId, o.score]); return Promise.resolve({ ok: true }); } } } };
  });
  await page.goto(`${BAS}/?lang=sv`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !!window.SSGC);
  await page.waitForTimeout(2500);
  const a = await gc(page);
  ok(a.signIn >= 1 && !a.ach.length && !a.lb.length, `omstart: inget skickas igen (${a.ach.length} prestationer, ${a.lb.length} resultat)`);
  await ctx.close();
}
{ // inte inloggad: inget skickas, knappen säger var man loggar in
  const { ctx, page, sidfel } = await sida('utloggad');
  const a = await gc(page);
  ok(a.signIn >= 1 && !a.ach.length && !a.lb.length, 'utan inloggning skickas ingenting');
  const r = await page.evaluate(() => window.SSGC.show());
  await page.waitForTimeout(200);
  const msg = await page.evaluate(() => [...document.querySelectorAll('body > div')].map((d) => d.textContent).find((t) => /Game Center/.test(t)) || '');
  ok(r.ok === false && /Inställningar/.test(msg), `meddelandet om inloggning: «${msg}»`);
  ok(!sidfel.length, `inga sidfel ${sidfel.join(' | ')}`);
  await ctx.close();
}
for (const lage of ['gammal', 'webb']) { // app 1.0 utan pluginet och webben: tyst no-op
  const { ctx, page, sidfel } = await sida(lage);
  const r = await page.evaluate(async () => ({ av: window.SSGC.available(), show: await window.SSGC.show() }));
  const a = await gc(page);
  ok(r.av === false && r.show.ok === false && !a.signIn && !a.ach.length, `${lage === 'gammal' ? 'app 1.0 utan pluginet' : 'webben'}: available() false, show() gör ingenting`);
  ok(!sidfel.length, `inga sidfel ${sidfel.join(' | ')}`);
  await ctx.close();
}
await browser.close();
srv.close();
console.log(fel ? `${fel} FEL` : 'ALLT GRÖNT');
process.exit(fel ? 1 : 0);
