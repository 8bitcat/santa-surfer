// Alla modeller byggs i koden (lågpolygon, platta ytor). Ingen modell är hämtad utifrån.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sledModel } from './sleds.js';
import { furSurface } from './look.js';
import { snowCap } from './natur.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true, ...o });
export const MAT = {
  red: std(0xd8283b), dred: std(0x9e1527), white: std(0xf7f5f0), skin: std(0xf1bf98), black: std(0x24242c),
  gold: std(0xffc94a, { metalness: 0.55, roughness: 0.35 }), wood: std(0x8b4b2b), sack: std(0x9a6a3a),
  rock: std(0x8d97ab), carrot: std(0xff8a2a), snow: std(0xffffff, { roughness: 0.95 }), vcol: std(0xffffff, { vertexColors: true }),
  canew: std(0xffffff, { flatShading: false, roughness: 0.2 }), bow: std(0x2a9150, { flatShading: false, roughness: 0.35 }),
  soft: std(0xffffff, { vertexColors: true, flatShading: false, roughness: 0.9 }),   // mjuka drivor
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
  // Norrskensglaciären: Glaciär (glaciärbana 5), Norrsken (glaciärbana 12), Polarstjärnan (bara via köpet «aurora»)
  { coat: 0x5fb8ec, trim: 0xffffff, name: 'glaciär' }, { coat: 0x17a884, trim: 0xd2b0ff, name: 'norrsken' },
  { coat: 0xe9f0fa, trim: 0x7fb0ff, name: 'polarstjärna', metal: true, sled: 0xcfe6ff },
  // Pepparkaksbergen: Pepparkaka (pepparkaksbana 5), Polkagris (pepparkaksbana 12), Sockerkungen (bara via köpet «candy»)
  { coat: 0xb8692f, trim: 0xfffaf4, name: 'pepparkaka' }, { coat: 0xfdfbf7, trim: 0xe2223a, name: 'polkagris' },
  { coat: 0xff6fb5, trim: 0xffd34a, name: 'sockerkung', metal: true, sled: 0xffc94a },
  // Fjällvärlden: Slalom (fjällbana 5), Backhopp (fjällbana 12), Mästartomten (bara via köpet «fjall»)
  { coat: 0x1f5fd1, trim: 0xffcf3d, name: 'slalom' }, { coat: 0xf4f6fa, trim: 0xe0303f, name: 'backhopp' },
  { coat: 0xf2c440, trim: 0x2f86e6, name: 'mästare', metal: true, sled: 0xdfe6ef },
];
// rör som smalnar av: mössor, armar, skägg och hårslingor. rs = radie i varje punkt
export function taper(pts, rs, seg = 14, rad = 12, sq = 1) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), F = c.computeFrenetFrames(seg), pos = [], ix = [], v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, k = u * (rs.length - 1), a = Math.min(rs.length - 2, k | 0), f = k - a, r = rs[a] + (rs[a + 1] - rs[a]) * (f * f * (3 - 2 * f)), p = c.getPoint(u);
    for (let j = 0; j < rad; j++) { const w = j / rad * Math.PI * 2; v.copy(p).addScaledVector(F.normals[i], Math.cos(w) * r).addScaledVector(F.binormals[i], Math.sin(w) * r * sq); pos.push(v.x, v.y, v.z); if (i < seg) { const q = (j + 1) % rad, A = i * rad + j, B = i * rad + q; ix.push(A, A + rad, B, B, A + rad, B + rad); } }
  }
  const n = pos.length / 3; for (const u of [0, 1]) { const p = c.getPoint(u); pos.push(p.x, p.y, p.z); const o = u ? seg * rad : 0; for (let j = 0; j < rad; j++) { const q = (j + 1) % rad; u ? ix.push(n + 1, o + q, o + j) : ix.push(n, o + j, o + q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  // normalerna ska peka utåt oavsett kurvans riktning
  const N = g.attributes.normal; v.fromBufferAttribute(N, rad * 2); const pc = c.getPoint(2 / seg), o = new THREE.Vector3().fromBufferAttribute(g.attributes.position, rad * 2).sub(pc);
  if (v.dot(o) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); g.computeVertexNormals(); }
  return g;
}
// slår ihop delar med samma material i varje grupp (färre ritanrop)
export function fuse(root) {
  const G = []; root.traverse((o) => { if (!o.isMesh) G.push(o); });
  for (const g of G) {
    const by = new Map(); for (const c of g.children) if (c.isMesh && !c.userData.keep) { if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(c); }
    for (const [mat, L] of by) { if (L.length < 2) continue; const gs = L.map((m) => { m.updateMatrix(); const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q.applyMatrix4(m.matrix); }); const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = true; for (const x of L) { g.remove(x); x.geometry.dispose(); } g.add(m); }
  }
}
export function santa(suit = SUITS[0], tier = 5) {
  // leksaksstil: rund päronformad rock med söm och knappar, lockigt hår i nacken, mjuk mössa som viker sig och ett stort skägg
  const gl = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
  const root = new THREE.Group(), pivot = new THREE.Group(), body = new THREE.Group(); root.add(pivot); pivot.add(body);
  pivot.position.y = 0.8; body.position.y = -0.8;
  const dk = new THREE.Color(suit.coat).multiplyScalar(0.72).getHex(), M0 = suit.metal ? { metalness: 0.55, roughness: 0.28 } : {};
  const coat = gl(suit.coat, M0), coatD = gl(dk, M0), fur = furSurface(gl(suit.trim, { roughness: 0.95 }), 0.45), hair = gl(0xffffff, { roughness: 0.8 }), skin = gl(0xf8c9a4, { roughness: 0.6 }), boot = gl(0x2c2836, { roughness: 0.32 }), gold = gl(0xffc94a, { metalness: 0.6, roughness: 0.28 }), glove = gl(0x2a9150, { roughness: 0.7 }), ink = gl(0x1c1a24, { roughness: 0.12 }), rosa = gl(0xff9a94, { roughness: 0.8 }), white = gl(0xffffff, { roughness: 0.1 });
  const M = (geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; return m; };
  const sph = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h), tor = (R, r, n = 26) => new THREE.TorusGeometry(R, r, 8, n).rotateX(Math.PI / 2);
  // luddkant: en rulle med ojämn, tuvig yta (hör ihop runt om), i stället för ett slätt rör
  const furRing = (g, R, r, n, y, z, sx = 1, sz = 1, rx = 0) => {
    const q = new THREE.TorusGeometry(R, r, 9, n * 4).rotateX(Math.PI / 2), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Z, X), l = Math.hypot(X, Z), k = 1 + 0.13 * Math.sin(a * n) + 0.07 * Math.sin(a * n * 1.7 + 1 + Y * 20), cx = X / l * R, cz = Z / l * R; p.setXYZ(i, (cx + (X - cx) * k) * sx, Y * k, (cz + (Z - cz) * k) * sz); }
    q.computeVertexNormals(); { const N = q.attributes.normal, w = n * 4 + 1; for (let j = 0; j <= 9; j++) { const u = j * w, v = u + w - 1; N.setXYZ(v, N.getX(u), N.getY(u), N.getZ(u)); } } g.add(M(q, fur, 0, y, z, 1, 1, 1, rx));
  };
  // släden byggs i sleds.js (en modell per uppgraderingsnivå); tomtens kropp sitter i rider, som flyttas efter sitshöjden
  const S = sledModel(tier, suit); body.add(S.group); const sled = S.group, flame = S.flame, team = S.team;
  const rider = new THREE.Group(); rider.position.y = S.seatY - 0.55; body.add(rider);
  // rocken
  const prof = [[0.02, 0.6], [0.36, 0.6], [0.49, 0.72], [0.51, 0.9], [0.46, 1.1], [0.37, 1.28], [0.27, 1.42], [0.1, 1.5], [0.01, 1.51]].map(([r, y]) => new THREE.Vector2(r, y));
  rider.add(M(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(22), 26), coat, 0, 0, 0.08, 1, 1, 0.93));
  furRing(rider, 0.45, 0.1, 17, 0.66, 0.08, 1, 0.94);
  rider.add(M(tor(0.505, 0.058), boot, 0, 0.93, 0.08, 1, 1.25, 0.94), M(new THREE.BoxGeometry(0.23, 0.19, 0.05), gold, 0, 0.93, -0.42), M(new THREE.BoxGeometry(0.12, 0.09, 0.06), boot, 0, 0.93, -0.425));
  rider.add(M(new THREE.BoxGeometry(0.1, 0.17, 0.05), coatD, -0.2, 0.93, 0.55, 1, 1, 1, 0, -0.4), M(new THREE.BoxGeometry(0.1, 0.17, 0.05), coatD, 0.2, 0.93, 0.55, 1, 1, 1, 0, 0.4));   // hällor bak
  rider.add(M(taper([[0, 1.36, 0.36], [0, 1.16, 0.49], [0, 0.98, 0.545]], [0.016, 0.018, 0.016], 8, 6), coatD));                         // rygg-sömmen
  rider.add(M(taper([[0, 0.68, -0.39], [0, 0.9, -0.41], [0, 1.12, -0.35], [0, 1.36, -0.22]], [0.075, 0.085, 0.08, 0.07], 14, 9), fur));   // pälskanten fram
  for (const s of [-1, 1]) {                               // ben framåt och stövlar med pälskant och sula
    rider.add(M(taper([[s * 0.17, 0.68, -0.12], [s * 0.19, 0.7, -0.4], [s * 0.19, 0.67, -0.6]], [0.17, 0.155, 0.13], 8, 12), coat));
    const f = new THREE.Group(); f.position.set(s * 0.19, 0.67, -0.6); rider.add(f); furRing(f, 0.125, 0.055, 7, 0, 0, 1, 1, Math.PI / 2);
    rider.add(M(new THREE.CapsuleGeometry(0.125, 0.12, 5, 12), boot, s * 0.19, 0.68, -0.74, 1, 1, 1, Math.PI / 2), M(sph(0.135, 14, 10), boot, s * 0.19, 0.76, -0.84, 0.95, 1.3, 0.85), M(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12), coatD, s * 0.19, 0.74, -0.955, 0.95, 1, 1.45, Math.PI / 2));
  }
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * 0.37, 1.24, 0.08); rider.add(arm); arms.push(arm);
    arm.add(M(sph(0.15), coat, 0, 0, 0), M(taper([[0, 0, 0], [sx * 0.03, -0.24, -0.02], [0, -0.48, -0.08]], [0.145, 0.135, 0.115], 8, 12), coat));
    furRing(arm, 0.108, 0.058, 7, -0.51, -0.08);
    arm.add(M(sph(0.125, 14, 10), glove, 0, -0.63, -0.1, 1, 1.08, 0.92), M(sph(0.055, 9, 7), glove, -sx * 0.09, -0.6, -0.17, 0.9, 1.4, 0.9, 0.5, 0, sx * 0.4));
    arm.rotation.set(-0.45, 0, sx * 0.35);
  }
  furRing(rider, 0.22, 0.115, 9, 1.42, 0.09, 1.08, 1);     // pälskrage
  const head = new THREE.Group(); head.position.set(0, 1.68, 0.04); rider.add(head);
  head.add(M(sph(0.335, 24, 18), skin));
  // håret i nacken: lockar i två rader
  { // en hjälm av hår med lockar som rundar sig in mot nacken
    const q = new THREE.SphereGeometry(0.36, 44, 18), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Z, X), dn = Math.max(0, -Y / 0.36), k = 1 + (0.05 + 0.05 * dn) * Math.abs(Math.sin(a * 7 + Y * 7)) - 0.02; p.setXYZ(i, X * k, Y * (1 - 0.12 * dn) - 0.03 * dn * Math.sin(a * 14), Z * k); }
    q.computeVertexNormals(); head.add(M(q, hair, 0, -0.02, 0.07, 0.98, 0.94, 0.92)); }
  // ansiktet: glada ögon med glans, buskiga bryn, rund näsa och rosiga kinder
  for (const s of [-1, 1]) {
    head.add(M(sph(0.05, 12, 9), ink, s * 0.115, 0.07, -0.305, 1, 1.25, 0.6), M(sph(0.017, 6, 5), white, s * 0.115 + 0.018, 0.1, -0.335), M(sph(0.075, 12, 8), rosa, s * 0.2, -0.03, -0.25, 1, 0.75, 0.5), M(taper([[s * 0.05, 0.165, -0.32], [s * 0.12, 0.2, -0.31], [s * 0.2, 0.165, -0.265]], [0.028, 0.042, 0.02], 6, 7), hair));
    head.add(M(taper([[0, -0.07, -0.36], [s * 0.11, -0.1, -0.37], [s * 0.22, -0.07, -0.31], [s * 0.27, 0.0, -0.27]], [0.055, 0.075, 0.05, 0.015], 10, 9), hair));   // mustasch
  }
  head.add(M(sph(0.075, 12, 9), rosa, 0, 0.0, -0.37));
  for (const [x, y, z, r] of [[0, -0.22, -0.26, 0.17], [-0.16, -0.16, -0.21, 0.14], [0.16, -0.16, -0.21, 0.14], [-0.09, -0.34, -0.27, 0.13], [0.09, -0.34, -0.27, 0.13], [0, -0.45, -0.29, 0.1], [-0.26, -0.05, -0.1, 0.12], [0.26, -0.05, -0.1, 0.12]]) head.add(M(sph(r, 12, 9), hair, x, y, z, 1, 1.12, 0.9));
  // mössan: ludd runt om, mjuk topp som viker sig bakåt åt sidan och en tofs som dinglar
  furRing(head, 0.315, 0.11, 13, 0.235, 0.03);
  const hat = new THREE.Group(); hat.position.set(0, 0.26, 0.02); head.add(hat);
  hat.add(M(taper([[0, 0, 0], [0, 0.18, 0.01], [0.03, 0.36, 0.05], [0.12, 0.47, 0.15], [0.24, 0.42, 0.28], [0.3, 0.27, 0.35]], [0.33, 0.3, 0.22, 0.155, 0.1, 0.055], 20, 18), coat));
  { const q = new THREE.IcosahedronGeometry(0.15, 3), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), k = 1 + 0.07 * Math.sin(X * 50) * Math.sin(Y * 47 + 1) + 0.05 * Math.sin(Z * 55); p.setXYZ(i, X * k, Y * k, Z * k); } hat.add(M(q, fur, 0.31, 0.17, 0.37)); }
  root.scale.setScalar(1.1); fuse(rider);
  return { root, pivot, body, sled, head, hat, arms, coat, flame, team, rider };
}

// ---------- natur och föremål: ritas i natur.js ----------
export { pineGeo, snowmanGeo, rockGeo, giftGeo, ribbonGeo, houseGeo, lampGeo } from './natur.js';

// randig textur (polkagris): rött och vitt diagonalt
let stripeTex;
export function stripes() {
  if (stripeTex) return stripeTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#fffaf6'; x.fillRect(0, 0, 64, 64);
  for (const [w, o, f] of [[18, -1, '#f3b9bf'], [15, 0, '#e2263c'], [4, 3, '#ff5a68']]) { x.fillStyle = f; for (let i = -64; i < 128; i += 32) { x.beginPath(); x.moveTo(i + o, 0); x.lineTo(i + o + w, 0); x.lineTo(i + o + w + 64, 64); x.lineTo(i + o + 64, 64); x.fill(); } }
  stripeTex = new THREE.CanvasTexture(c); stripeTex.wrapS = stripeTex.wrapT = THREE.RepeatWrapping; stripeTex.colorSpace = THREE.SRGBColorSpace; return stripeTex;
}
export function candyCane(h = 3) {
  const t = stripes().clone(); t.repeat.set(1, h * 1.3); t.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.18 }), R = h > 4 ? 0.3 : 0.19, k = h > 4 ? 1.5 : 1;
  const pts = [[0, -0.2], [0, h * 0.5], [0, h], [0.12 * k, h + 0.38 * k], [0.45 * k, h + 0.56 * k], [0.8 * k, h + 0.38 * k], [0.92 * k, h], [0.92 * k, h - 0.18 * k]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const g = new THREE.Group(), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, R, 12), mat, 0, 0, 0); add(new THREE.SphereGeometry(R, 12, 8), MAT.canew, 0.92 * k, h - 0.18 * k, 0);
  for (const s of [-1, 1]) { const b = add(new THREE.SphereGeometry(0.17 * k, 12, 8), MAT.bow, s * 0.17 * k, h * 0.72, 0.12); b.scale.set(1.3, 0.8, 0.6); b.rotation.z = s * 0.35; }
  add(new THREE.SphereGeometry(0.085 * k, 10, 8), MAT.gold, 0, h * 0.72, 0.2); const d = add(snowCap(0.62 * k, 0.55 * k, 0.26 * k, 12, 5), MAT.soft, 0, -0.02, 0); d.castShadow = false;
  return g;
}

// mållinjen: valv med rutig banderoll
export function finishArch(text) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) { const c = candyCane(5.5); c.position.x = sx * 8.2; c.rotation.y = sx > 0 ? Math.PI : 0; g.add(c); }
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 208; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, 1024, 208, 34); x.fill(); x.save(); x.beginPath(); x.roundRect(10, 10, 1004, 188, 28); x.clip();
  for (let i = 0; i < 32; i++) for (let j = 0; j < 6; j++) { x.fillStyle = (i + j) % 2 ? '#1b2a55' : '#fff'; x.fillRect(i * 32, 8 + j * 32, 32, 32); } x.restore();
  const gr = x.createLinearGradient(0, 20, 0, 190); gr.addColorStop(0, '#ff5a66'); gr.addColorStop(1, '#c9182c'); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(232, 10, 560, 188, 40); x.fill(); x.fillStyle = gr; x.beginPath(); x.roundRect(246, 22, 532, 164, 32); x.fill();
  let f = 128; x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = `${f}px "Lilita One", system-ui, sans-serif`; f -= 6; } while (x.measureText(text).width > 480 && f > 40); x.fillStyle = '#8f0f20'; x.fillText(text, 512, 114); x.fillStyle = '#fff'; x.fillText(text, 512, 107);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const b = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 2.97), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, alphaTest: 0.4 })); b.position.y = 5.2; g.add(b);
  // granris runt överkanten med lampor och kulor
  const gn = [], li = [new THREE.Color(0xff5a5a), new THREE.Color(0xffd34a), new THREE.Color(0x5ad67a), new THREE.Color(0x5ab4ff)];
  for (let i = 0; i <= 26; i++) { const u = i / 26, X = -7.4 + 14.8 * u, Y = 6.78 - 0.26 * Math.abs(Math.sin(u * Math.PI * 4)); gn.push(col(at(new THREE.IcosahedronGeometry(0.36, 0), X, Y, 0, i, i * 2, 0), i % 2 ? 0x2a8a52 : 0x1f6b45)); }
  const gm = new THREE.Mesh(mergeGeometries(gn), MAT.vcol); gm.castShadow = true; g.add(gm);
  const lm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.15, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 52); const m4 = new THREE.Matrix4();
  for (let i = 0; i < 52; i++) { const k = i % 26, u = (k + 0.5) / 26, z = i < 26 ? 0.32 : -0.32; m4.makeTranslation(-7.4 + 14.8 * u, 6.72 - 0.26 * Math.abs(Math.sin(u * Math.PI * 4)), z); lm.setMatrixAt(i, m4); lm.setColorAt(i, li[k % 4]); } g.add(lm);
  const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), MAT.gold); st.scale.set(1, 1.25, 0.4); st.position.y = 7.35; g.add(st); const s2 = st.clone(); s2.rotation.z = Math.PI / 4; s2.scale.multiplyScalar(0.72); g.add(s2);
  return g;
}

// fartplatta: lysande gula pilar
let boostTex;
export function boostTexture() {
  if (boostTex) return boostTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, '#ff7a1a'); g.addColorStop(0.5, '#ffb52e'); g.addColorStop(1, '#ff7a1a'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  for (const [o, w, f] of [[7, 30, '#e2560a'], [0, 26, '#fff4bd']]) { x.fillStyle = f; for (const y of [-64, 0, 64]) { x.beginPath(); x.moveTo(20, y + 44 + o); x.lineTo(64, y + 6 + o); x.lineTo(108, y + 44 + o); x.lineTo(108, y + 44 + o + w); x.lineTo(64, y + 6 + o + w); x.lineTo(20, y + 44 + o + w); x.fill(); } }
  x.fillStyle = '#fff'; x.fillRect(0, 0, 6, 128); x.fillRect(122, 0, 6, 128);
  boostTex = new THREE.CanvasTexture(c); boostTex.wrapT = THREE.RepeatWrapping; boostTex.colorSpace = THREE.SRGBColorSpace; return boostTex;
}

// namnskylt över en annan åkare
export function nameTag(text, color = '#fff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.font = '900 33px Nunito, system-ui, sans-serif'; const w = Math.min(244, x.measureText(text).width + 28);
  x.fillStyle = 'rgba(18,48,110,0.82)'; x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 3; x.beginPath(); x.roundRect((256 - w) / 2, 8, w, 48, 24); x.fill(); x.stroke();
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
