// Provspelning av s9 (Dela hoppet): hoppen spelas in under en runda i Trickparken, efter 5 volter eller fler visar
// resultatet «Dela hoppet – Slå mig!», och knappen delar filmen med texten och vänlänken. Utan fildelning: text + länk.
// Filmen sparas i shots/ och en bild ur den tas ut med ffmpeg, så att den går att titta på.
//   node tools/hopp-test.mjs [sv|en] [390|430]      (servern: node tools/serve.mjs 8964)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const lang = process.argv[2] || 'sv', W = +(process.argv[3] || 390), H = W === 430 ? 932 : 844;
const out = `D:/GamesProjects/santa-surfer/shots/h-${lang}-${W}-`;
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const ok = [], bad = [], errs = []; const check = (c, m) => (c ? ok : bad).push(m);
const c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript(() => {
  if (!sessionStorage.getItem('init')) { sessionStorage.setItem('init', 1); localStorage.clear(); localStorage.setItem('santasurfer.save', JSON.stringify({ level: 5, sel: 4, coins: 300, races: 9, hints: { guide: 1, steer: 1, flip: 1, tackle: 1, grab: 1, spin: 1 } })); }
  window.__h = []; let real; Object.defineProperty(window, 'stats8', { configurable: true, get: () => real, set: (v) => { real = { ...v, h: (n) => window.__h.push(n) }; } });
  window.__shared = []; window.__blob = null;
  navigator.canShare = (d) => !!d?.files?.length;
  navigator.share = async (d) => { const f = d.files?.[0]; if (f) window.__blob = f; window.__shared.push({ file: f ? { name: f.name, size: f.size, type: f.type } : null, text: d.text, url: d.url }); };
});
await p.goto(`http://localhost:8964/?lang=${lang}&api=http://127.0.0.1:1`);
await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])'); await p.waitForTimeout(1500);
if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
await p.waitForTimeout(400);
await p.click('#btnModes'); await p.waitForTimeout(400); await p.click('#panel [data-mode="park"]'); await p.waitForTimeout(400); await p.click('#parkGo');
await p.waitForFunction(() => window.__ss.G.mode === 'run' && !window.__ss.G.me.drop, null, { timeout: 30000 });
await p.evaluate(() => {
  const G = window.__ss.G, key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
  window.__drv = setInterval(() => {
    const R = G.me.R; if (G.mode !== 'run' || R.done) return; if (!R.air && R.v < 18) R.v = 18;
    const big = R.air && R.airT < 0.2, hold = R.air && R.airT < 0.4; key('ArrowUp', big); key('KeyX', big); key('KeyG', hold);
  }, 16);
});
await p.waitForFunction(() => window.__ss.G.mode === 'end', null, { timeout: 120000 });
await p.evaluate(() => clearInterval(window.__drv));
await p.waitForFunction(() => !document.getElementById('results').hidden, null, { timeout: 10000 }); await p.waitForTimeout(1500);
const st = await p.evaluate(() => ({ flips: window.__ss.G.me.R.flips, btn: !document.getElementById('btnShareJump').hidden, txt: document.getElementById('btnShareJump').innerText }));
check(st.flips >= 5 && st.btn && /Slå mig|Beat me/.test(st.txt), `${st.flips} volter → knappen «${st.txt}» syns`);
await p.screenshot({ path: out + 'res.png' });
await p.click('#btnShareJump'); await p.waitForTimeout(800);
const sh = await p.evaluate(() => window.__shared[0] || null);
check(!!sh?.file && sh.file.size > 20000 && /^video\//.test(sh.file.type), `filmen delas: ${sh?.file?.name} ${Math.round((sh?.file?.size || 0) / 1024)} kB ${sh?.file?.type}`);
check(/Slå mig|Beat me/.test(sh?.text || '') && /santa-surfer\/\?van=/.test(sh?.text || ''), `texten: «${sh?.text}»`);
// spara filmen och ta ut en bild ur mitten
const b64 = await p.evaluate(async () => { const buf = await window.__blob.arrayBuffer(); let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); });
const vid = out + 'hopp.' + (sh.file.type.includes('mp4') ? 'mp4' : 'webm'); writeFileSync(vid, Buffer.from(b64, 'base64'));
try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vid, '-vf', 'select=eq(n\\,25)', '-vframes', '1', out + 'hopp-bild.png']); ok.push('bild ur filmen: ' + out + 'hopp-bild.png'); } catch (e) { bad.push('ffmpeg kunde inte läsa filmen: ' + String(e.message).slice(0, 120)); }
// utan fildelning: texten och länken delas i stället
await p.evaluate(() => { navigator.canShare = () => false; });
await p.click('#btnShareJump'); await p.waitForTimeout(800);
const sh2 = await p.evaluate(() => window.__shared[1] || null);
check(!!sh2 && !sh2.file && /Slå mig|Beat me/.test(sh2.text || ''), `utan fildelning: bara text + länk («${(sh2?.text || '').slice(0, 60)}…» ${sh2?.url || ''})`);
const h = await p.evaluate(() => window.__h);
for (const e of ['dela_hopp_visad', 'dela_hopp', 'dela_hopp_film', 'dela_hopp_text']) check(h.includes(e), `mätning: ${e}`);
for (const x of ok) console.log('✓', x); for (const x of bad) console.log('✗', x);
console.log(`${ok.length} gröna, ${bad.length} röda`); if (errs.length) console.log('FEL:', errs.join(' | '));
await b.close();
