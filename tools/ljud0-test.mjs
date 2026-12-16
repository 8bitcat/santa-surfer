// Ljudet på iPhone: Capacitors filserver svarar ljudfiler med status 0 (ok = false) fast filen kom (APPLE-FEL.md).
// Provet låtsas vara den filservern: varje hämtning under /audio/ får ok = false och status 0, men samma bytes.
// Laddningen ska ändå avkoda ljuden (musik, effekter, slingor). Kör också LJUD0=404 för att se att ett riktigt fel
// fortfarande ger reservtonerna utan krasch. Slutkod 1 vid fel.
//   node tools/serve.mjs 18988  &&  node tools/ljud0-test.mjs [port]
import { createRequire } from 'node:module';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const port = process.argv[2] || '18988';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const fel = [], errs = [];
const ok = (v, m) => { if (!v) fel.push(m); console.log((v ? '✓ ' : '✗ ') + m); };
async function kor(lage) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await c.addInitScript((lage) => {
    const real = window.fetch.bind(window);
    window.__ljud = { hamtat: 0, finns: 0, avkodat: 0, saknas: [] };
    window.fetch = async (u, o) => {
      const r = await real(u, o);
      if (!/\/audio\//.test(String(u))) return r;
      window.__ljud.hamtat++;
      if (r.ok) window.__ljud.finns++; else window.__ljud.saknas.push(String(u).split('/audio/')[1]);  // finns inte än (GPU-kön)
      // som WebViewAssetHandler: ingen HTTP-status, ok = false, men kroppen finns (lage 404: ingen kropp alls)
      return { ok: false, status: lage === '404' ? 404 : 0, statusText: '', url: String(u), headers: r.headers,
        arrayBuffer: () => (lage === '404' ? Promise.reject(new Error('404')) : r.arrayBuffer()) };
    };
    const AC = window.AudioContext || window.webkitAudioContext, dec = AC.prototype.decodeAudioData;
    AC.prototype.decodeAudioData = function (ab, ...rest) {
      const p = dec.call(this, ab, ...rest);
      return p && p.then ? p.then((buf) => { window.__ljud.avkodat++; return buf; }) : p;
    };
  }, lage);
  const q = await c.newPage();
  q.on('pageerror', (e) => errs.push(lage + ': ' + e.message));
  await q.goto(`http://localhost:${port}/?lang=sv`); await q.waitForTimeout(2500);
  // första trycket på spelplanen låser upp ljudet (AU.unlock() i main.js) och startar laddningen
  await q.evaluate(() => document.querySelector('canvas').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  // vänta tills laddningen står still (alla filer hämtade och avkodade) – högst 30 s
  let forra = '', still = 0;
  for (let i = 0; i < 60 && still < 4; i++) { await q.waitForTimeout(500); const l = JSON.stringify(await q.evaluate(() => window.__ljud)); still = l === forra ? still + 1 : 0; forra = l; }
  const l = await q.evaluate(() => window.__ljud);
  await c.close();
  return l;
}
const s0 = await kor('0');
console.log(`status 0: hämtade ${s0.hamtat}, finns ${s0.finns}, avkodade ${s0.avkodat}; saknas än: ${s0.saknas.join(', ')}`);
ok(s0.hamtat >= 10, 'ljudladdningen startar efter första trycket');
ok(s0.avkodat >= 10 && s0.avkodat === s0.finns, 'ljudfiler med status 0 avkodas (spelas på iPhone)');
const s4 = await kor('404');
console.log(`status 404: hämtade ${s4.hamtat}, avkodade ${s4.avkodat}`);
ok(s4.avkodat === 0, 'ett riktigt fel (404) kastas bort, spelet faller tillbaka på reservtonerna');
ok(errs.length === 0, 'inga sidfel' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await b.close();
console.log(fel.length ? `✗ ${fel.length} fel` : '✓ alla kontroller');
process.exit(fel.length ? 1 : 0);
