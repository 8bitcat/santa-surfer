// Alla modeller byggs i koden (lågpolygon, platta ytor). Ingen modell är hämtad utifrån.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true, ...o });
export const MAT = {
  red: std(0xd8283b), dred: std(0x9e1527), white: std(0xf7f5f0), skin: std(0xf1bf98), black: std(0x24242c),
  gold: std(0xffc94a, { metalness: 0.55, roughness: 0.35 }), wood: std(0x8b4b2b), sack: std(0x9a6a3a),
  rock: std(0x8d97ab), carrot: std(0xff8a2a), snow: std(0xffffff, { roughness: 0.95 }), vcol: std(0xffffff, { vertexColors: true }),
};

// färggeometri: sätter en färg på alla hörn så att många delar kan slås ihop till en mesh
function col(geo, c) {
  geo = geo.index ? geo.toNonIndexed() : geo; geo.deleteAttribute('uv');
  const cc = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
const at = (geo, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)); return geo.applyMatrix4(m); };
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };

// ---------- tomten på släden (tittar mot -z) ----------
export const SUITS = [
  { coat: 0xd8283b, trim: 0xf7f5f0, name: 'röd' }, { coat: 0x2a8a4a, trim: 0xf7f5f0, name: 'grön' }, { coat: 0x2f6fd6, trim: 0xf7f5f0, name: 'blå' },
  { coat: 0x8a3fd0, trim: 0xffe9a8, name: 'lila' }, { coat: 0xf08a1c, trim: 0xffffff, name: 'orange' }, { coat: 0x1f2a44, trim: 0xffc94a, name: 'natt' },
  { coat: 0xe24c9a, trim: 0xffffff, name: 'rosa' }, { coat: 0x15a3a3, trim: 0xffffff, name: 'turkos' },
  { coat: 0xe8b02a, trim: 0xffffff, name: 'guld', metal: true, sled: 0xf2c440 },   // guldtomten: bara via köp (startpaketet / alla tomtar)
];
export function santa(suit = SUITS[0]) {
  // leksaksstil: runda former, mjuk blank skuggning, stort huvud
  const gl = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, ...o });
  const root = new THREE.Group(), pivot = new THREE.Group(), body = new THREE.Group(); root.add(pivot); pivot.add(body);
  pivot.position.y = 0.8; body.position.y = -0.8;
  const coat = gl(suit.coat, suit.metal ? { metalness: 0.55, roughness: 0.28 } : {}), fur = gl(suit.trim, { roughness: 0.9 }), skin = gl(0xf6c6a2), boot = gl(0x2a2530), gold = gl(0xffc94a, { metalness: 0.6, roughness: 0.3 });
  const M = (geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m; };
  // släden: rundad röd balja på guldmedar, liten raket bak
  const sled = new THREE.Group(); body.add(sled);
  const tub = M(new THREE.CapsuleGeometry(0.46, 1.0, 6, 16).rotateX(Math.PI / 2), gl(suit.sled || 0xe0303f, suit.metal ? { metalness: 0.5, roughness: 0.3 } : {}), 0, 0.42, 0.05, 1.05, 0.34, 1); sled.add(tub);
  sled.add(M(new THREE.TorusGeometry(0.5, 0.06, 8, 24).rotateX(Math.PI / 2), gold, 0, 0.52, 0.05, 1, 1, 1.55));
  for (const sx of [-0.42, 0.42]) {
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.12, 0.85), new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(0, 0.1, -0.75), new THREE.Vector3(0, 0.38, -1.05), new THREE.Vector3(0, 0.62, -0.92), new THREE.Vector3(0, 0.56, -0.78)]);
    sled.add(M(new THREE.TubeGeometry(path, 24, 0.055, 8), gold, sx));
    for (const z of [-0.45, 0.45]) sled.add(M(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8), gold, sx, 0.24, z));
  }
  const rocket = new THREE.Group(); rocket.position.set(0, 0.62, 0.95); sled.add(rocket);
  rocket.add(M(new THREE.CylinderGeometry(0.17, 0.2, 0.45, 16).rotateX(Math.PI / 2), gl(0xf2f2f6, { metalness: 0.3 })));
  rocket.add(M(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 16).rotateX(Math.PI / 2), gl(0xe0303f), 0, 0, -0.1));
  rocket.add(M(new THREE.CylinderGeometry(0.13, 0.19, 0.12, 16).rotateX(Math.PI / 2), boot, 0, 0, 0.26));
  const flame = new THREE.Group(); flame.position.z = 0.36; rocket.add(flame);
  flame.add(M(new THREE.ConeGeometry(0.17, 0.7, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: 0.9 }), 0, 0, 0.3));
  flame.add(M(new THREE.ConeGeometry(0.09, 0.45, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }), 0, 0, 0.18));
  flame.visible = false;
  // kroppen: rund rock med ludd, bälte och guldspänne
  body.add(M(new THREE.SphereGeometry(0.46, 24, 18), coat, 0, 0.98, 0.08, 1, 1.02, 0.92));
  body.add(M(new THREE.TorusGeometry(0.44, 0.1, 10, 28).rotateX(Math.PI / 2), fur, 0, 0.66, 0.08));
  body.add(M(new THREE.TorusGeometry(0.455, 0.055, 8, 28).rotateX(Math.PI / 2), boot, 0, 0.9, 0.08));
  body.add(M(new THREE.BoxGeometry(0.17, 0.14, 0.06), gold, 0, 0.9, -0.38));
  body.add(M(new THREE.CapsuleGeometry(0.06, 0.4, 4, 8), fur, 0, 1.12, -0.36));
  for (const sx of [-0.18, 0.18]) { // ben framåt och stövlar
    body.add(M(new THREE.CapsuleGeometry(0.13, 0.4, 6, 12).rotateX(Math.PI / 2), coat, sx, 0.66, -0.42));
    body.add(M(new THREE.SphereGeometry(0.15, 14, 10), boot, sx, 0.68, -0.74, 1, 1.05, 1.35));
  }
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * 0.4, 1.18, 0.08); body.add(arm); arms.push(arm);
    arm.add(M(new THREE.CapsuleGeometry(0.1, 0.36, 6, 12), coat, 0, -0.25, -0.04));
    arm.add(M(new THREE.TorusGeometry(0.1, 0.05, 8, 16).rotateX(Math.PI / 2), fur, 0, -0.5, -0.06));
    arm.add(M(new THREE.SphereGeometry(0.11, 12, 10), gl(0x2a8a4a), 0, -0.6, -0.08));
    arm.rotation.set(-0.45, 0, sx * 0.35);
  }
  // huvudet: stort, med skägg som syns bakifrån som ludd
  const head = new THREE.Group(); head.position.set(0, 1.66, 0.04); body.add(head);
  head.add(M(new THREE.SphereGeometry(0.34, 24, 18), skin));
  head.add(M(new THREE.SphereGeometry(0.34, 20, 14), fur, 0, -0.16, -0.06, 1.12, 0.92, 1.05));      // skägg runt hakan
  head.add(M(new THREE.SphereGeometry(0.33, 20, 14), fur, 0, 0.04, 0.1, 1.06, 0.86, 0.9));          // hår bak
  head.add(M(new THREE.SphereGeometry(0.075, 12, 8), gl(0xf08a7a), 0, 0.02, -0.34));
  for (const sx of [-0.12, 0.12]) { head.add(M(new THREE.SphereGeometry(0.045, 10, 8), gl(0x1a1a22, { roughness: 0.2 }), sx, 0.1, -0.3)); head.add(M(new THREE.SphereGeometry(0.06, 10, 6), gl(0xff9aa0, { roughness: 0.8 }), sx * 1.6, -0.02, -0.27, 1, 0.6, 0.5)); }
  head.add(M(new THREE.CapsuleGeometry(0.05, 0.18, 4, 8).rotateZ(Math.PI / 2), fur, 0, -0.06, -0.33));
  // mössan: bred luddkant, böjd topp och tofs
  head.add(M(new THREE.TorusGeometry(0.33, 0.1, 10, 28).rotateX(Math.PI / 2), fur, 0, 0.2, 0));
  const hat = new THREE.Group(); hat.position.set(0, 0.24, 0); head.add(hat);
  hat.add(M(new THREE.ConeGeometry(0.33, 0.42, 20), coat, 0, 0.2, 0.02));
  const tip = new THREE.Group(); tip.position.set(0, 0.38, 0.04); tip.rotation.x = 0.9; hat.add(tip);
  tip.add(M(new THREE.ConeGeometry(0.17, 0.42, 16), coat, 0, 0.18, 0));
  tip.add(M(new THREE.SphereGeometry(0.12, 14, 10), fur, 0, 0.4, 0));
  root.scale.setScalar(1.1);
  return { root, pivot, body, sled, head, hat, arms, coat, flame };
}

// ---------- natur och föremål ----------
export function pineGeo() {
  const parts = [col(at(new THREE.CylinderGeometry(0.18, 0.25, 1.0, 6), 0, 0.5, 0), 0x6b3f22)];
  const tiers = [[1.6, 1.8, 1.4], [1.25, 1.6, 2.3], [0.85, 1.4, 3.1]];
  for (const [r, h, y] of tiers) { parts.push(col(at(new THREE.ConeGeometry(r, h, 8), 0, y, 0), 0x2f8f55)); parts.push(col(at(new THREE.ConeGeometry(r * 0.62, h * 0.42, 7), 0, y + h * 0.33, 0), 0xf4f8ff)); }
  return mergeGeometries(parts);
}
export function snowmanGeo() {
  return mergeGeometries([
    col(at(new THREE.SphereGeometry(0.65, 10, 8), 0, 0.55, 0), 0xffffff), col(at(new THREE.SphereGeometry(0.47, 10, 8), 0, 1.35, 0), 0xffffff),
    col(at(new THREE.SphereGeometry(0.33, 10, 8), 0, 1.95, 0), 0xffffff), col(at(new THREE.ConeGeometry(0.07, 0.38, 6), 0, 1.95, 0.45, Math.PI / 2), 0xff8a2a),
    col(at(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 10), 0, 2.2, 0), 0x24242c), col(at(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 10), 0, 2.38, 0), 0x24242c),
    col(at(new THREE.TorusGeometry(0.3, 0.07, 6, 12), 0, 1.68, 0, Math.PI / 2), 0xd8283b),
    col(at(new THREE.SphereGeometry(0.04, 6, 4), -0.11, 2.03, 0.29), 0x24242c), col(at(new THREE.SphereGeometry(0.04, 6, 4), 0.11, 2.03, 0.29), 0x24242c),
    col(at(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), 0.62, 1.45, 0, 0, 0, 1.0), 0x6b3f22), col(at(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), -0.62, 1.45, 0, 0, 0, -1.0), 0x6b3f22),
  ]);
}
export function rockGeo() {
  const g = new THREE.IcosahedronGeometry(1, 0); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.1, Math.max(-0.2, p.getY(i)) * 0.75 + 0.3, p.getZ(i) * 0.9);
  g.computeVertexNormals();
  return mergeGeometries([col(g, 0x8d97ab), col(at(new THREE.SphereGeometry(0.55, 7, 5, 0, 6.3, 0, 1.2), 0, 0.85, 0), 0xffffff)]);
}
export function giftGeo() { return new THREE.BoxGeometry(0.75, 0.75, 0.75); }
export function ribbonGeo() {
  return mergeGeometries([new THREE.BoxGeometry(0.8, 0.8, 0.16), new THREE.BoxGeometry(0.16, 0.8, 0.8), at(new THREE.TorusGeometry(0.14, 0.05, 5, 10), -0.1, 0.48, 0, 0, 0, 0.6), at(new THREE.TorusGeometry(0.14, 0.05, 5, 10), 0.1, 0.48, 0, 0, 0, -0.6)].map((g) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; }));
}
export function houseGeo(wall = 0xb5523b) {
  const roof = new THREE.CylinderGeometry(0.01, 3.3, 2.2, 4, 1); roof.rotateY(Math.PI / 4);
  const parts = [col(at(new THREE.BoxGeometry(4, 2.6, 3.6), 0, 1.3, 0), wall), col(at(roof, 0, 3.7, 0, 0, 0, 0, 1), 0xf4f8ff),
    col(at(new THREE.BoxGeometry(0.5, 1.2, 0.5), 1.1, 4.0, 0.4), 0x7a3a2a)];
  for (const x of [-1.1, 1.1]) parts.push(col(at(new THREE.BoxGeometry(0.8, 0.8, 0.08), x, 1.5, 1.82), 0xffd36b));
  parts.push(col(at(new THREE.BoxGeometry(0.8, 1.5, 0.08), 0, 0.75, 1.82), 0x5a2a1a));
  return mergeGeometries(parts);
}
export function lampGeo() {
  return mergeGeometries([col(at(new THREE.CylinderGeometry(0.07, 0.09, 3, 6), 0, 1.5, 0), 0x2a2a35), col(at(new THREE.BoxGeometry(0.4, 0.45, 0.4), 0, 3.15, 0), 0x2a2a35), col(at(new THREE.BoxGeometry(0.3, 0.3, 0.42), 0, 3.15, 0), 0xffe08a), col(at(new THREE.ConeGeometry(0.34, 0.3, 4), 0, 3.52, 0, 0, Math.PI / 4), 0xffffff)]);
}

// randig textur (polkagris): rött och vitt diagonalt
let stripeTex;
export function stripes() {
  if (stripeTex) return stripeTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#d8283b';
  for (let i = -64; i < 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 16, 0); x.lineTo(i + 16 + 64, 64); x.lineTo(i + 64, 64); x.fill(); }
  stripeTex = new THREE.CanvasTexture(c); stripeTex.wrapS = stripeTex.wrapT = THREE.RepeatWrapping; stripeTex.colorSpace = THREE.SRGBColorSpace; return stripeTex;
}
export function candyCane(h = 3) {
  const t = stripes().clone(); t.repeat.set(1, h * 1.5); t.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 });
  const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, h, 0), new THREE.Vector3(0.15, h + 0.45, 0), new THREE.Vector3(0.55, h + 0.55, 0), new THREE.Vector3(0.85, h + 0.3, 0), new THREE.Vector3(0.9, h - 0.05, 0)];
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.16, 8), mat); m.castShadow = true; g.add(m); return g;
}

// mållinjen: valv med rutig banderoll
export function finishArch(text) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) { const c = candyCane(5.5); c.position.x = sx * 8.2; c.rotation.y = sx > 0 ? Math.PI : 0; g.add(c); }
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const x = cv.getContext('2d');
  for (let i = 0; i < 32; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); }
  x.fillStyle = '#d8283b'; x.fillRect(136, 8, 240, 80); x.fillStyle = '#fff'; x.font = 'bold 58px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 50);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const b = new THREE.Mesh(new THREE.PlaneGeometry(16, 3), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })); b.position.y = 5.2; g.add(b);
  return g;
}

// fartplatta: lysande gula pilar
let boostTex;
export function boostTexture() {
  if (boostTex) return boostTex;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#ff9f1a'; x.fillRect(0, 0, 64, 128); x.fillStyle = '#fff3b0';
  for (let y = 8; y < 128; y += 40) { x.beginPath(); x.moveTo(8, y + 26); x.lineTo(32, y); x.lineTo(56, y + 26); x.lineTo(56, y + 36); x.lineTo(32, y + 12); x.lineTo(8, y + 36); x.fill(); }
  boostTex = new THREE.CanvasTexture(c); boostTex.wrapT = THREE.RepeatWrapping; boostTex.colorSpace = THREE.SRGBColorSpace; return boostTex;
}

// namnskylt över en annan åkare
export function nameTag(text, color = '#fff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = 'bold 34px system-ui, sans-serif'; const w = Math.min(244, x.measureText(text).width + 28);
  x.fillStyle = 'rgba(20,30,60,0.72)'; x.beginPath(); x.roundRect((256 - w) / 2, 8, w, 48, 22); x.fill();
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false })); s.scale.set(0.2, 0.05, 1); s.renderOrder = 10; return s;
}

// ---------- starttornet: en hoppbacke som blir högre för varje uppgradering ----------
// Lokalt: framåt är -z. Hoppkanten ligger i z=0 (höjd lip), toppen i z=+Lr (höjd H+lip). at(u): u=0 toppen, u=1 kanten.
export function startTower(H, lip = 0.9) {
  const g = new THREE.Group(), Lr = H / 0.72 + 3, N = Math.max(12, Math.round(Lr / 1.5));
  const yAt = (z) => lip + H * Math.pow(Math.max(0, z) / Lr, 1.6);
  const p = [], c = [], ix = [], red = new THREE.Color(0xd8283b), white = new THREE.Color(0xf7f5f0), W2 = 1.15;
  for (let i = 0; i <= N; i++) {
    const z = Lr * i / N, y = yAt(z), cc = (i >> 1) % 2 ? red : white;
    p.push(-W2, y, z, W2, y, z); c.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b);
    if (i) { const a = (i - 1) * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const deck = new THREE.BufferGeometry(); deck.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); deck.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); deck.setIndex(ix); deck.computeVertexNormals();
  const dm = new THREE.Mesh(deck, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })); dm.castShadow = dm.receiveShadow = true; g.add(dm);
  // räcken i guld längs ansatsen
  for (const sx of [-W2, W2]) { const pts = []; for (let i = 0; i <= N; i++) { const z = Lr * i / N; pts.push(new THREE.Vector3(sx, yAt(z) + 0.35, z)); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 2, 0.06, 5), MAT.gold)); }
  // ben av trä och kryss
  const legs = [];
  for (let z = 2; z < Lr; z += 3.2) { const y = yAt(z); for (const sx of [-W2 + 0.15, W2 - 0.15]) legs.push(col(at(new THREE.BoxGeometry(0.25, y + 1, 0.25), sx, (y - 1) / 2, z), 0x8b4b2b)); if (y > 3) legs.push(col(at(new THREE.BoxGeometry(2.3, 0.18, 0.18), 0, y * 0.5, z), 0x6b3a20)); }
  // toppen: plattform, polkagrisflagga
  legs.push(col(at(new THREE.BoxGeometry(3.2, 0.3, 3), 0, H + lip - 0.15, Lr + 1.3), 0x8b4b2b), col(at(new THREE.BoxGeometry(3.4, 0.12, 3.2), 0, H + lip + 0.06, Lr + 1.3), 0xffffff));
  for (const sx of [-1.4, 1.4]) legs.push(col(at(new THREE.BoxGeometry(0.3, H + lip + 1, 0.3), sx, (H + lip - 1) / 2, Lr + 2.5), 0x8b4b2b));
  g.add(new THREE.Mesh(mergeGeometries(legs), MAT.vcol));
  const pole = candyCane(2.2); pole.position.set(-1.5, H + lip, Lr + 2.6); g.add(pole);
  const flag = mesh(new THREE.PlaneGeometry(0.7, 0.45), new THREE.MeshStandardMaterial({ color: 0xffc94a, side: THREE.DoubleSide }), -1.0, H + lip + 2.3, Lr + 2.6); g.add(flag);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const at2 = (u) => { const z = Lr * (1 - u), y = yAt(z), d = 1.6 * H / Lr * Math.pow(Math.max(0.001, z) / Lr, 0.6); return { z, y, pitch: -Math.atan(d) }; };
  return { group: g, H, Lr, at: at2, top: new THREE.Vector3(0, H + lip, Lr) };
}
