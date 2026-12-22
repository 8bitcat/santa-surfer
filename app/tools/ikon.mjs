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
<style>html,body{margin:0}#ruta{position:relative;width:1024px;height:1024px;overflow:hidden}canvas,svg{position:absolute;left:0;top:0;width:1024px;height:1024px}</style>
<div id="ruta"><canvas id="c"></canvas><svg viewBox="0 0 1024 1024" id="sno"></svg></div>
<script type="module">
// omritningen (dec 2026): ikonen är en riktig bild ur spelets värld – samma tomte, ljus, berg, granar och snö som i loppen
import * as THREE from 'three';
import * as LK from '/js/look.js';
import * as NA from '/js/natur.js';
import { santa, SUITS, MAT } from '/js/models.js';
const FART = ${FART};
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(2); r.setSize(1024, 1024, false); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const sc = new THREE.Scene(); LK.environment(r, sc); sc.environmentIntensity = 0.62;
// himlen: mättat blått upptill, ljust vid bergen
{ const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#1767d6'); g.addColorStop(0.42, '#3f9bf2'); g.addColorStop(0.72, '#a9dcff'); g.addColorStop(1, '#e8f6ff'); x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; sc.background = t; }
sc.add(new THREE.HemisphereLight(0xffffff, 0xcfe2fa, 1.25));
const m = santa(SUITS[${SUIT}]); sc.add(m.root);
m.root.rotation.y = Math.PI; m.pivot.rotation.x = FART ? -0.16 : ${LUT}; if (FART) m.root.rotation.z = -0.1;
for (const [i, a] of m.arms.entries()) { a.rotation.z = (i ? 1 : -1) * (FART ? 1.15 : 2.15); if (FART) a.rotation.x = 0.5; }
m.hat.rotation.set(FART ? -0.15 : -0.12, FART ? -0.7 : 2.3, FART ? -0.1 : -0.08); m.hat.scale.setScalar(1.12);      // luvan viker sig åt sidan så att tofsen syns
m.head.rotation.y = FART ? 0.35 : 0.12; m.head.rotation.x = FART ? 0.1 : 0.34; m.head.scale.setScalar(1.14);
m.flame.visible = false;
const mid = new THREE.Vector3(0, 1.32, 0), a = FART ? 0.95 : ${VINKEL}, d = 11;
const cam = new THREE.PerspectiveCamera(FART ? 17.5 : 18.2, 1, 0.1, 3000); cam.position.set(mid.x + Math.sin(a) * d, mid.y + 0.9, mid.z + Math.cos(a) * d); cam.lookAt(mid.x, mid.y + 0.1, mid.z); cam.updateMatrixWorld();
const hö = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), in_ = new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a));
const at = (o, x, y, z, k = 1) => { o.position.copy(mid).addScaledVector(hö, x).addScaledVector(in_, z).setY(y); o.scale.multiplyScalar(k); o.castShadow = o.receiveShadow = true; sc.add(o); return o; };
const sol = new THREE.DirectionalLight(0xfff2dc, 2.7); sol.position.copy(mid).addScaledVector(hö, -5).addScaledVector(in_, -7).setY(9); sol.target.position.copy(mid); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.02; sc.add(sol, sol.target);
const kant = new THREE.DirectionalLight(0xbfe2ff, 1.6); kant.position.copy(mid).addScaledVector(hö, 6).addScaledVector(in_, 5).setY(5); sc.add(kant);
// berg, granar och en snökulle
const M = MAT.vcol; at(new THREE.Mesh(NA.peakGeo(7), M), -5.6, -3.4, 30, 3.0); at(new THREE.Mesh(NA.peakGeo(12), M), 5.6, -3.4, 30, 3.5); at(new THREE.Mesh(NA.peakGeo(17), M), 0.4, -4.4, 40, 3.2);
for (const [x, y, z, k] of [[-3.0, -1.5, 11, 0.62], [-3.9, -1.7, 14, 0.8], [3.3, -1.5, 11, 0.66], [4.4, -1.8, 15, 0.82]]) at(new THREE.Mesh(NA.pineGeo(), M), x, y, z, k);
const sno = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }); const kulle = at(new THREE.Mesh(new THREE.SphereGeometry(9, 96, 48), sno), 0.9, -9.2, 1.2); kulle.scale.set(1.4, 1, 1);
// snöskum bakom medarna
const R = (i, n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }, puffG = new THREE.IcosahedronGeometry(1, 3);
for (let i = 0; i < 46; i++) { const u = R(i, 1), v = R(i, 2); at(new THREE.Mesh(puffG, sno), (FART ? 0.55 : 0.35) + u * 1.75, (FART ? 0.12 : 0.02) + u * 0.5 * v + (v - 0.5) * 0.45 - 0.1, 0.2 + R(i, 3) * 0.9, 0.06 + 0.17 * (1 - u) * (0.5 + R(i, 4))); }
r.render(sc, cam);
document.getElementById('sno').innerHTML = Array.from({ length: 44 }, (_, i) => '<circle cx="' + (R(i, 5) * 1024 | 0) + '" cy="' + (R(i, 6) * 640 | 0) + '" r="' + (4 + R(i, 7) * 10).toFixed(1) + '" fill="#fff" opacity="' + (0.55 + R(i, 8) * 0.4).toFixed(2) + '"/>').filter((_, i) => { const x = R(i, 5), y = R(i, 6) * 0.625; return x < 0.2 || x > 0.8 || y < 0.1; }).join('')
  + (FART ? Array.from({ length: 6 }, (_, i) => '<path d="M' + (690 + (i % 3) * 50) + ' ' + (250 + i * 74) + ' L' + (1000 - (i % 2) * 40) + ' ' + (236 + i * 74) + '" stroke="#fff" stroke-width="' + (12 + (i % 3) * 5) + '" stroke-linecap="round" opacity=".8"/>').join('') : '');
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
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
page.on('pageerror', (e) => console.log('FEL', e.message));
await page.goto(`http://localhost:${port}/ikon.html`);
await page.waitForFunction(() => window.klar === true, null, { timeout: 60000 });
const raw = path.join(OUT, 'ikon-rgba.png');
await page.locator('#ruta').screenshot({ path: raw });
srv.close(); setTimeout(() => process.exit(0), 20000).unref?.(); browser.close().catch(() => {});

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
console.log(`granska: ${path.join(OUT, 'ikon.png')}`); process.exit(0);
