// Appikonen och startbilden till Xcode-projektet: spelets egen tomte (js/models.js) i ett hopp mot den blå
// himlen, snöberg och yrande snö – samma figur och färger som i spelet. Renderad med three.js i Playwright, gjord
// till RGB med PIL (Apple nekar ikoner med alfakanal).
//   node app/tools/ikon.mjs [--suit 0] [--vinkel 0.55] [--lutning -0.35]
//   node app/tools/ikon.mjs --alt AppIcon-Fart --fart   andra ikonen (produktsidetestet p3): tomten i fart med fartstreck,
//     bara AppIcon-Fart.appiconset skrivs (huvudikonen och startbilden rörs inte). Bygget: ALT_IKONER=AppIcon-Fart.
//   - ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png   1024×1024 RGB
//   - Splash.imageset/splash-2732x2732*.png                               himmelsblå startbild
//   - app/out/ikon.png                                                    för granskning
import fs from 'fs';
import http from 'http';
import path from 'path';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(APP, '..');
const XC = path.join(APP, 'ios/App/App/Assets.xcassets'), OUT = path.join(APP, 'out');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const SUIT = +arg('suit', 0), VINKEL = +arg('vinkel', 0.55), LUT = +arg('lutning', -0.35), ALT = arg('alt', ''), FART = process.argv.includes('--fart');
fs.mkdirSync(OUT, { recursive: true });

const SIDA = `<!doctype html><meta charset="utf-8">
<script type="importmap">{"imports":{"three":"/vendor/three.module.js","three/addons/":"/vendor/addons/"}}</script>
<style>html,body{margin:0}#ruta{position:relative;width:1024px;height:1024px;overflow:hidden;background:linear-gradient(#2f7fe0 0%,#5aa7f0 38%,#9fd2fa 62%,#eef8ff 63%,#ffffff 100%)}
#berg{position:absolute;left:0;top:0}canvas#c{position:absolute;left:0;top:0}</style>
<div id="ruta"><svg id="berg" width="1024" height="1024">
<path d="M0 660 L130 470 L240 560 L380 380 L520 560 L650 420 L800 600 L930 450 L1024 540 L1024 1024 L0 1024Z" fill="#7eb3e6"/>
<path d="M330 450 L380 380 L432 452 L404 440 L382 462 L358 440Z M600 480 L650 420 L700 488 L672 476 L652 494 L628 476Z M88 530 L130 470 L170 528 L148 520 L130 536 L112 520Z" fill="#fff"/>
<path d="M0 650 L110 600 L230 660 L360 580 L500 660 L640 600 L780 670 L900 610 L1024 650 L1024 1024 L0 1024Z" fill="#eaf6ff"/>
<path d="M-40 1024 C 200 840, 520 760, 1080 700 L1080 1024Z" fill="#cfeaff"/>
<path d="M-40 1024 C 260 880, 560 800, 1080 760" stroke="#9fd2fa" stroke-width="18" fill="none" opacity=".7"/>
${Array.from({ length: 70 }, (_, i) => { const r = (n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }; return `<circle cx="${(r(1) * 1024) | 0}" cy="${(r(2) * 700) | 0}" r="${(3 + r(3) * 7) | 0}" fill="#fff" opacity="${(0.55 + r(4) * 0.45).toFixed(2)}"/>`; }).join('')}
${FART ? Array.from({ length: 9 }, (_, i) => `<path d="M${700 + (i % 4) * 30} ${250 + i * 62} L${990 - (i % 3) * 25} ${250 + i * 62 + 18}" stroke="#fff" stroke-width="${10 + (i % 3) * 4}" stroke-linecap="round" opacity="${0.55 + (i % 3) * 0.15}"/>`).join('') : ''}
</svg><canvas id="c" width="1024" height="1024"></canvas></div>
<script type="module">
import * as THREE from 'three';
import { santa, SUITS } from '/js/models.js';
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.setSize(1024, 1024, false); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping;
const sc = new THREE.Scene();
sc.add(new THREE.HemisphereLight(0xffffff, 0x9cc0e8, 1.7));
const sol = new THREE.DirectionalLight(0xfffaf0, 2.6); sol.position.set(-5, 9, 7); sc.add(sol);
const m = santa(SUITS[${SUIT}]); sc.add(m.root);
m.root.rotation.y = Math.PI; m.pivot.rotation.x = ${LUT};
for (const [i, a] of m.arms.entries()) a.rotation.z = (i ? 1 : -1) * (${FART} ? 0.5 : 1.9);   // armarna i luften: hoppet (i fart: bakåt)
m.flame.visible = true; m.flame.scale.setScalar(1.3);
m.hat.rotation.x = ${FART} ? 0.9 : 0.45; if (${FART}) { m.flame.scale.setScalar(2.2); m.root.rotation.z = -0.18; }
const box = new THREE.Box3().setFromObject(m.root), mid = box.getCenter(new THREE.Vector3()), stor = box.getSize(new THREE.Vector3()).length();
const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 200);
const d = stor * 2.2, a = ${VINKEL};
cam.position.set(mid.x + Math.sin(a) * d, mid.y + stor * 0.12, mid.z + Math.cos(a) * d);
cam.lookAt(mid); cam.updateMatrixWorld();
const ram = () => { let x0 = 1, x1 = -1, y0 = 1, y1 = -1; for (let i = 0; i < 8; i++) { const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(cam); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return { x0, x1, y0, y1 }; };
let b = ram(); cam.zoom = 1.62 / Math.max(b.x1 - b.x0, b.y1 - b.y0); cam.updateProjectionMatrix();
b = ram(); cam.setViewOffset(1024, 1024, ((b.x0 + b.x1) / 2) * 512, (-(b.y0 + b.y1) / 2 + 0.02) * 512, 1024, 1024);
r.render(sc, cam);
window.klar = true;
</script>`;

const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/ikon.html') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(SIDA); }
  const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' });
  res.end(fs.readFileSync(f));
}).listen(0);
const port = srv.address().port;
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
page.on('pageerror', (e) => console.log('FEL', e.message));
await page.goto(`http://localhost:${port}/ikon.html`);
await page.waitForFunction(() => window.klar === true, null, { timeout: 60000 });
const raw = path.join(OUT, 'ikon-rgba.png');
await page.locator('#ruta').screenshot({ path: raw });
await browser.close(); srv.close();

const py = `
import sys, os
from PIL import Image
src, xc, out = sys.argv[1:4]
im = Image.open(src).convert('RGB').resize((1024, 1024))
im.save(out + '/ikon.png')
alt = sys.argv[4] if len(sys.argv) > 4 else ''
if alt:
    d = xc + '/' + alt + '.appiconset'; os.makedirs(d, exist_ok=True)
    im.save(d + '/AppIcon-512@2x.png', optimize=True); im.save(out + '/' + alt + '.png')
    open(d + '/Contents.json', 'w').write('{"images":[{"filename":"AppIcon-512@2x.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}')
    print('andra ikonen klar:', d)
elif os.path.isdir(xc):
    im.save(xc + '/AppIcon.appiconset/AppIcon-512@2x.png', optimize=True)
    sp = Image.new('RGB', (2732, 2732), (159, 210, 250))
    for f in ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']:
        sp.save(xc + '/Splash.imageset/' + f, optimize=True)
    print('ikon + startbild klara')
else:
    print('bara app/out/ikon.png (iOS-projektet finns inte än)')
`;
execFileSync('python', ['-c', py, raw, XC, OUT, ALT], { stdio: 'inherit' });
console.log(`granska: ${path.join(OUT, 'ikon.png')}`);
