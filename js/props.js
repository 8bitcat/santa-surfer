// Fler saker att krocka med, levande saker (tåg, ren, älg) och alpin dekor. Allt byggs i koden, lågpolygon.
// Statiska saker = en sammanslagen geometri med färg per hörn (ritas med MAT.vcol, kan instansieras).
// Banan går längs z (framåt = -z), hindrets bredd ligger längs x. Botten i y=0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAT } from './models.js';

// ---------- hjälpare (samma mönster som i models.js) ----------
function col(geo, c) {
  geo = geo.index ? geo.toNonIndexed() : geo; if (geo.attributes.uv) geo.deleteAttribute('uv'); if (geo.attributes.uv1) geo.deleteAttribute('uv1');
  const cc = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
const at = (geo, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)); return geo.applyMatrix4(m); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const merge = (parts) => { const g = mergeGeometries(parts.flat()); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
// flytta/vrid en hel grupp delar
const xf = (parts, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => parts.flat().map((g) => at(g, x, y, z, rx, ry, rz, s));

function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const box = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => col(at(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), c);
const cyl = (rt, rb, h, seg, x, y, z, c, rx = 0, ry = 0, rz = 0, open = false) => col(at(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), x, y, z, rx, ry, rz), c);
const sph = (r, ws, hs, x, y, z, c, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { const g = new THREE.SphereGeometry(r, ws, hs); g.scale(sx, sy, sz); return col(at(g, x, y, z, rx, ry, rz), c); };
const cone = (r, h, seg, x, y, z, c, rx = 0, ry = 0, rz = 0) => col(at(new THREE.ConeGeometry(r, h, seg), x, y, z, rx, ry, rz), c);
// stav mellan två punkter (cylinder), och fyrkantig balk mellan två punkter
function rod(a, b, r, c, seg = 6, r2 = r) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length(), g = new THREE.CylinderGeometry(r2, r, L, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return col(g, c);
}
function beam(a, b, t, c, t2 = t) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length(), g = new THREE.BoxGeometry(t, t2, L);
  // håll balkens "upp" nära y så att platta balkar ligger rätt
  const m = new THREE.Matrix4().lookAt(V(0, 0, 0), d.clone().negate(), Math.abs(d.y) > 0.99 * L ? V(1, 0, 0) : V(0, 1, 0));
  g.applyMatrix4(m); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return col(g, c);
}
function ring(R, t, center, dir, c, rs = 5, ts = 12) {
  const g = new THREE.TorusGeometry(R, t, rs, ts); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir.clone().normalize()));
  g.translate(center.x, center.y, center.z); return col(g, c);
}
// trekantigt prisma: bas w längs x i y=0, topp i y=h, djup d längs z (centrerat)
function prism(w, h, d) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g;
}
// knöligt: flytta varje hörn lite (samma flytt för hörn som delar läge, så att ytan hänger ihop)
function noisy(geo, amt, seed = 1, ay = amt) {
  const p = geo.attributes.position, R = rng(seed), map = new Map();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 1000) + ',' + Math.round(y * 1000) + ',' + Math.round(z * 1000);
    let o = map.get(k); if (!o) { o = [(R() - 0.5) * 2 * amt, (R() - 0.5) * 2 * ay, (R() - 0.5) * 2 * amt]; map.set(k, o); }
    p.setXYZ(i, x + o[0], y + o[1], z + o[2]);
  }
  geo.computeVertexNormals(); return geo;
}
// facettskuggning: varje triangel får en egen ljushet (f<1 mörkare, f>1 mot `tint`/vitt)
function shade(geo, seed, lo = 0.9, hi = 1.1, tint = 0xffffff) {
  const c = geo.attributes.color, R = rng(seed), t = new THREE.Color(tint), tmp = new THREE.Color();
  for (let i = 0; i < c.count; i += 3) {
    const f = lo + (hi - lo) * R(); tmp.setRGB(c.getX(i), c.getY(i), c.getZ(i));
    if (f > 1) tmp.lerp(t, Math.min(1, f - 1)); else tmp.multiplyScalar(f);
    for (let j = 0; j < 3; j++) c.setXYZ(i + j, tmp.r, tmp.g, tmp.b);
  }
  return geo;
}
// färg per triangel efter läge och normal: fn(cx,cy,cz,nx,ny,nz) -> hex
function colourBy(geo, fn) {
  geo = col(geo, 0xffffff); const p = geo.attributes.position, c = geo.attributes.color, a = V(0, 0, 0), b = V(0, 0, 0), d = V(0, 0, 0), n = V(0, 0, 0), cc = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2);
    n.subVectors(d, b).cross(V(0, 0, 0).subVectors(a, b)).normalize();
    cc.set(fn((a.x + b.x + d.x) / 3, (a.y + b.y + d.y) / 3, (a.z + b.z + d.z) / 3, n.x, n.y, n.z));
    for (let j = 0; j < 3; j++) c.setXYZ(i + j, cc.r, cc.g, cc.b);
  }
  return geo;
}
const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

// palett
const RD = 0xd8283b, WH = 0xf7f5f0, GO = 0xffc94a, GR = 0x2f8f55, WD = 0x8b4b2b, DW = 0x6b3f22, SN = 0xffffff, CAP = 0xf4f8ff,
  ICE = 0x8fd3ff, RK = 0x8d97ab, DK = 0x24242c, WARM = 0xffd36b, BL = 0x2f6fd6;

// snöhög / drivor
const drift = (sx, sy, sz, x, y, z, seed = 1, c = SN) => shade(col(noisy(at((() => { const g = new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(sx, sy, sz); return g; })(), x, y, z), 0.04 * Math.min(sx, sz) + 0.02, seed, 0.02), c), seed, 0.94, 1.06, 0xe8f2ff);

// ---------- 1. hinder ----------
export const OBST = {
  isblock: { r: 1.0, hgt: 1.4 },
  paketstapel: { r: 1.1, hgt: 1.9 },
  vedtrave: { r: 1.8, hgt: 1.1 },
  staket: { r: 2.4, hgt: 1.0 },
  pepparkaka: { r: 1.4, hgt: 2.4 },
  slade: { r: 1.3, hgt: 1.5 },
  snoskulptur: { r: 1.2, hgt: 2.0 },
  // Norrskensglaciären (tema norr)
  iskristall: { r: 1.0, hgt: 2.2 },
  igloo: { r: 1.6, hgt: 1.8 },
  isgran: { r: 0.9, hgt: 3.0 },
};
// hinder som ska ritas med MAT_GLOW (lyser svagt i sin egen färg i natten)
export const GLOW_OBST = new Set(['iskristall', 'igloo']);
export function obstGeo(kind) {
  const f = { isblock: isblockGeo, paketstapel: giftStackGeo, vedtrave: woodpileGeo, staket: fenceGeo, pepparkaka: gingerGeo, slade: sleighGeo, snoskulptur: sculptureGeo, iskristall: crystalGeo, igloo: iglooGeo, isgran: frostPineGeo, ...PEP_OBST }[kind];
  if (!f) throw new Error('okänt hinder: ' + kind);
  return f();
}

// isblock: staplade isblock, ljusare facetter, snö ovanpå
function iceBlock(w, h, d, x, y, z, ry, seed) {
  const g = noisy(new THREE.BoxGeometry(w, h, d, 2, 2, 2), 0.045, seed, 0.03);
  const parts = [shade(col(g, ICE), seed, 0.86, 1.45, 0xeaf8ff)];
  // inre glans: ljusa sneda ränder på fram- och sidoytor
  parts.push(box(w * 0.5, 0.05, 0.02, -w * 0.08, 0.05, d / 2 + 0.025, 0xe9fbff, 0, 0, 0.55), box(w * 0.28, 0.04, 0.02, w * 0.22, -h * 0.18, d / 2 + 0.025, 0xd2f2ff, 0, 0, 0.55));
  parts.push(box(0.02, 0.04, d * 0.45, w / 2 + 0.025, h * 0.12, -d * 0.1, 0xe9fbff, 0.5));
  return xf(parts, x, y, z, 0, ry, 0);
}
function isblockGeo() {
  const P = [];
  P.push(iceBlock(0.95, 0.68, 0.95, -0.5, 0.33, 0.02, 0.06, 3), iceBlock(0.95, 0.66, 0.9, 0.5, 0.32, -0.03, -0.07, 5));
  P.push(iceBlock(1.0, 0.6, 0.85, 0.06, 0.95, 0, 0.14, 7));
  P.push(iceBlock(0.42, 0.36, 0.42, 0.72, 0.17, 0.62, 0.5, 9));         // litet block som ramlat ner
  // snö: lock på toppen och klickar på de nedre blocken
  P.push(xf([shade(col(noisy(new THREE.BoxGeometry(1.06, 0.13, 0.9, 2, 1, 2), 0.035, 12, 0.02), SN), 4, 0.92, 1.04, 0xe8f2ff)], 0.06, 1.31, 0, 0, 0.14, 0));
  P.push(sph(0.18, 7, 4, 0.3, 1.38, 0.1, SN, 1.4, 0.5, 1), sph(0.14, 7, 4, -0.25, 1.37, -0.15, CAP, 1.3, 0.5, 1));
  P.push(sph(0.2, 7, 4, -0.82, 0.67, 0.2, SN, 1, 0.45, 1.3), sph(0.18, 7, 4, 0.85, 0.66, -0.2, SN, 1, 0.45, 1.4), sph(0.14, 7, 4, 0.72, 0.37, 0.62, SN, 1.1, 0.45, 1.1));
  P.push(drift(1.05, 0.16, 0.75, 0, 0, 0.15, 21));
  return merge(P);
}

// paket: låda med korsande band och rosett
function gift(w, h, d, c, rc, bow = 1) {
  const P = [box(w, h, d, 0, h / 2, 0, c), box(w + 0.02, h + 0.02, 0.14, 0, h / 2, 0, rc), box(0.14, h + 0.02, d + 0.02, 0, h / 2, 0, rc)];
  if (bow) {
    const T = (sx) => col(at(new THREE.TorusGeometry(0.16 * bow, 0.05 * bow, 4, 9), sx * 0.13 * bow, h + 0.1 * bow, 0, 0, 0, -sx * 0.7), rc);
    P.push(T(-1), T(1), sph(0.065 * bow, 6, 4, 0, h + 0.04, 0, rc));
  }
  return P;
}
function giftStackGeo() {
  const P = [];
  P.push(xf(gift(1.05, 0.85, 1.0, RD, GO, 0), -0.5, 0, 0.06, 0, 0.1, 0));
  P.push(xf(gift(0.98, 0.95, 0.95, GR, RD, 0), 0.54, 0, -0.05, 0, -0.16, 0));
  P.push(xf(gift(0.95, 0.52, 0.88, WH, RD, 0), 0.02, 0.92, 0.0, 0, 0.36, 0));
  P.push(xf(gift(0.52, 0.34, 0.52, GO, GR, 0.7), 0.06, 1.44, 0.02, 0, -0.28, 0));
  // prickar på det vita paketet (polkagrismönster)
  for (const [x, y] of [[-0.3, 1.06], [0.28, 1.26], [-0.12, 1.32]]) P.push(xf([sph(0.07, 6, 4, x, y, 0.45, RD, 1, 1, 0.3)], 0, 0, 0, 0, 0.36, 0));
  P.push(sph(0.25, 7, 4, -0.5, 0.86, 0.1, SN, 1.6, 0.35, 1.5), sph(0.22, 7, 4, 0.6, 0.96, -0.1, SN, 1.4, 0.35, 1.4));
  P.push(drift(1.1, 0.16, 0.8, 0, 0, 0.1, 23));
  return merge(P);
}

// vedtrave: stockar längs z så att de sågade ändarna syns bakifrån, snö ovanpå
function woodpileGeo() {
  const P = [], R = rng(31), r = 0.19, L = 1.5;
  const rows = [[8, 0.19], [7, 0.52], [6, 0.85]];
  for (const [n, y] of rows) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.41 + (R() - 0.5) * 0.04, rr = r * (0.9 + R() * 0.2), dz = (R() - 0.5) * 0.12;
    P.push(cyl(rr, rr, L, 7, x, y, dz, R() < 0.5 ? WD : DW, Math.PI / 2, 0, 0, true));
    for (const s of [-1, 1]) {
      const end = s * (L / 2) + dz;
      P.push(col(at(new THREE.CircleGeometry(rr, 7), x, y, end, 0, s > 0 ? 0 : Math.PI, 0), 0xe0ac70));
      P.push(col(at(new THREE.CircleGeometry(rr * 0.45, 7), x, y, end + s * 0.006, 0, s > 0 ? 0 : Math.PI, 0), 0xc08048));
    }
  }
  for (const sx of [-1.74, 1.74]) for (const z of [-0.55, 0.55]) P.push(box(0.12, 1.05, 0.12, sx, 0.52, z, DW), sph(0.09, 6, 3, sx, 1.06, z, SN, 1, 0.6, 1));
  P.push(drift(1.32, 0.2, 0.86, 0, 0.96, 0, 33));                    // kuddig snö ovanpå
  P.push(sph(0.22, 7, 4, 0.5, 1.1, 0.2, CAP, 1.6, 0.35, 1.3), sph(0.2, 7, 4, -0.7, 1.1, -0.2, SN, 1.5, 0.3, 1.2));
  P.push(drift(1.8, 0.17, 0.95, 0, 0, 0.1, 35));
  return merge(P);
}

// staket: röd-vita spjälor mellan vita stolpar, snö på överliggaren, driva vid foten
function fenceGeo() {
  const P = [], posts = [-2.3, -1.15, 0, 1.15, 2.3];
  for (const x of posts) { P.push(box(0.16, 1.0, 0.16, x, 0.5, 0, WH), box(0.2, 0.08, 0.2, x, 1.0, 0, SN), sph(0.1, 6, 3, x, 1.04, 0, SN, 1.2, 0.6, 1.2)); }
  for (const y of [0.32, 0.72]) P.push(box(4.7, 0.11, 0.07, 0, y, -0.07, RD));
  let k = 0;
  for (let i = 0; i < 4; i++) {
    const a = posts[i] + 0.2, b = posts[i + 1] - 0.2;
    for (let j = 0; j < 4; j++, k++) {
      const x = a + (b - a) * (j / 3), c = k % 2 ? WH : RD;
      P.push(box(0.13, 0.78, 0.05, x, 0.43, 0.0, c), cone(0.095, 0.16, 4, x, 0.9, 0.0, c, 0, Math.PI / 4));
    }
  }
  P.push(box(4.72, 0.06, 0.13, 0, 0.8, -0.07, SN));
  P.push(drift(2.4, 0.26, 0.55, 0, 0, 0.06, 41));
  return merge(P);
}

// pepparkakshus: gavel mot +z, glasyr längs takfoten, gelégodis på nocken
function gingerGeo() {
  const P = [], GB = 0xb8692e, GD = 0x92501f, ICG = 0xfffdf7;
  P.push(box(2.2, 1.3, 1.8, 0, 0.65, 0, GB));
  P.push(col(at(prism(2.2, 0.9, 1.8), 0, 1.3, 0), GB));
  const ang = Math.atan2(1.02, 1.38), Ls = Math.hypot(1.38, 1.02) + 0.06;
  for (const s of [-1, 1]) {
    P.push(box(Ls, 0.14, 2.3, s * 0.69, 1.74, 0, GD, 0, 0, -s * ang));
    // vita "takpannor": glasyrränder parallellt med takfoten
    for (const t of [0.3, 0.62]) P.push(box(0.06, 0.03, 2.3, s * (1.38 - 1.38 * t), 1.21 + 1.02 * t + 0.1, 0, ICG, 0, 0, -s * ang));
    // glasyr längs takfoten med droppar
    P.push(cyl(0.07, 0.07, 2.34, 5, s * 1.42, 1.2, 0, ICG, Math.PI / 2, 0, 0));
    for (let i = 0; i < 6; i++) P.push(sph(0.06, 5, 3, s * 1.42, 1.1, -1.0 + i * 0.4 + (i % 2) * 0.08, ICG, 1, 1.6, 1));
  }
  P.push(cyl(0.08, 0.08, 2.34, 5, 0, 2.24, 0, ICG, Math.PI / 2));
  [RD, GR, GO, RD, GR].forEach((c, i) => P.push(sph(0.11, 6, 4, 0, 2.31, -0.8 + i * 0.4, c, 1, 0.85, 1)));
  // framsidan (+z): dörr, runda fönster, polkagrisar, pepparmintsgodis i gaveln
  const fz = 0.9;
  P.push(box(0.56, 0.86, 0.06, 0, 0.43, fz + 0.02, 0x5a2e14), box(0.66, 0.06, 0.08, 0, 0.88, fz + 0.03, ICG));
  for (const s of [-1, 1]) P.push(box(0.06, 0.86, 0.08, s * 0.31, 0.43, fz + 0.03, ICG));
  P.push(sph(0.04, 5, 3, 0.17, 0.42, fz + 0.07, GO));
  for (const s of [-1, 1]) {
    P.push(cyl(0.2, 0.2, 0.05, 10, s * 0.68, 0.82, fz + 0.02, WARM, Math.PI / 2), ring(0.21, 0.04, V(s * 0.68, 0.82, fz + 0.05), V(0, 0, 1), ICG, 4, 12));
    // polkagris bredvid dörren
    for (let i = 0; i < 5; i++) P.push(cyl(0.045, 0.045, 0.14, 6, s * 0.42, 0.07 + i * 0.14, fz + 0.12, i % 2 ? WH : RD));
    P.push(col(at(new THREE.TorusGeometry(0.08, 0.045, 4, 7, Math.PI), s * 0.42 - s * 0.08, 0.77, fz + 0.12, 0, s > 0 ? Math.PI : 0, 0), RD));
    // vita kantlister i hörnen
    P.push(box(0.06, 1.3, 0.06, s * 1.1, 0.65, fz, ICG), box(0.06, 1.3, 0.06, s * 1.1, 0.65, -fz, ICG));
  }
  P.push(cyl(0.22, 0.22, 0.05, 10, 0, 1.68, fz + 0.02, WH, Math.PI / 2));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; P.push(box(0.16, 0.08, 0.02, Math.cos(a) * 0.1, 1.68 + Math.sin(a) * 0.1, fz + 0.05, RD, 0, 0, a)); }
  P.push(box(2.24, 0.08, 1.84, 0, 0.05, 0, ICG));          // glasyrkant längs foten
  // skorsten
  P.push(box(0.3, 0.5, 0.3, 0.55, 1.98, -0.45, GD), box(0.36, 0.08, 0.36, 0.55, 2.25, -0.45, ICG));
  P.push(drift(1.3, 0.14, 1.1, 0, 0, 0.1, 51));
  return merge(P);
}

// släde: parkerad tvärs över banan, fören mot +x, säckar och ett paket
function sack(s, x, y, z, ry, seed) {
  const SK = 0x9a6a3a;
  const body = shade(col(noisy((() => { const g = new THREE.SphereGeometry(0.42, 8, 6); g.scale(1, 1.1, 0.9); return g; })(), 0.03, seed), SK), seed, 0.9, 1.05);
  return xf([body, cyl(0.1, 0.17, 0.22, 7, 0, 0.5, 0, SK), ring(0.12, 0.035, V(0, 0.45, 0), V(0, 1, 0), 0xd8b36a, 4, 9), cone(0.17, 0.16, 7, 0, 0.66, 0, 0xa87444, Math.PI)], x, y, z, 0, ry, 0, s);
}
function sleighGeo() {
  const P = [];
  for (const z of [-0.56, 0.56]) {
    const path = new THREE.CatmullRomCurve3([V(-1.28, 0.2, z), V(-1.12, 0.06, z), V(-0.4, 0.05, z), V(0.6, 0.05, z), V(1.08, 0.13, z), V(1.3, 0.42, z), V(1.2, 0.68, z), V(1.02, 0.62, z)]);
    P.push(col(new THREE.TubeGeometry(path, 18, 0.055, 5), GO));
    for (const x of [-0.8, 0, 0.7]) P.push(cyl(0.04, 0.04, 0.32, 5, x, 0.21, z, GO));
  }
  P.push(box(2.0, 0.55, 1.25, -0.1, 0.62, 0, RD));
  P.push(box(0.16, 0.8, 1.25, 0.95, 0.83, 0, RD, 0, 0, -0.45));
  P.push(col(at(new THREE.TorusGeometry(0.17, 0.06, 4, 8, Math.PI * 1.2), 1.18, 1.17, 0, 0, 0, -0.6, 1), GO).scale(1, 1, 1));
  P.push(box(0.2, 0.8, 1.25, -1.08, 0.98, 0, RD), cyl(0.1, 0.1, 1.3, 7, -1.06, 1.38, 0, GO, Math.PI / 2));
  for (const z of [-0.64, 0.64]) { P.push(box(2.0, 0.07, 0.04, -0.1, 0.9, z, GO), box(1.3, 0.05, 0.03, -0.15, 0.55, z, GO)); }
  P.push(box(0.5, 0.1, 1.15, -0.8, 0.92, 0, 0x1f6a3f));
  P.push(sack(0.98, -0.42, 0.8, 0.05, 0.3, 61), sack(0.85, 0.3, 0.78, 0.26, -0.5, 62));
  P.push(xf(gift(0.48, 0.42, 0.48, GR, GO, 0.8), 0.42, 0.86, -0.28, 0, 0.5, 0));
  P.push(sph(0.2, 7, 4, -0.42, 1.28, 0.05, SN, 1.2, 0.35, 1), sph(0.12, 6, 3, -1.08, 1.47, 0.2, SN, 1, 0.5, 2.2));
  P.push(drift(1.25, 0.12, 0.8, 0, 0, 0, 63));
  return merge(P);
}

// snöskulptur: sittande isbjörn i snö på en snösockel, med röd halsduk
function sculptureGeo() {
  const P = [], S1 = 0xffffff, S2 = 0xe9f1fa;
  const snowy = (g, seed, a = 0.03) => shade(col(noisy(g, a, seed), S1), seed, 0.9, 1.05, 0xdfeaf8);
  P.push(xf([snowy(new THREE.BoxGeometry(2.2, 0.42, 1.6, 3, 1, 2), 71, 0.04)], 0, 0.2, 0));
  P.push(box(2.24, 0.06, 1.64, 0, 0.36, 0, S2));
  const E = (r, x, y, z, sx, sy, sz, seed) => xf([snowy((() => { const g = new THREE.SphereGeometry(r, 10, 7); g.scale(sx, sy, sz); return g; })(), seed)], x, y, z);
  P.push(E(0.55, 0, 1.0, -0.1, 1.05, 1.08, 0.95, 72));               // kropp
  for (const s of [-1, 1]) {
    P.push(E(0.34, s * 0.42, 0.66, 0.05, 1, 0.85, 1.25, 73 + s));        // lår
    P.push(E(0.16, s * 0.5, 0.48, 0.5, 1, 0.6, 1.4, 75 + s));            // bakfötter
    P.push(xf([snowy(new THREE.CapsuleGeometry(0.13, 0.42, 3, 7), 77 + s)], s * 0.22, 0.75, 0.38, 0.12, 0, 0));
    P.push(E(0.15, s * 0.22, 0.5, 0.48, 1.05, 0.7, 1.2, 79 + s));        // framtassar
    P.push(E(0.1, s * 0.22, 1.86, 0.06, 1, 1, 0.7, 81 + s));             // öron
  }
  P.push(E(0.32, 0, 1.62, 0.12, 1.05, 0.95, 1.0, 83));                // huvud
  P.push(E(0.16, 0, 1.53, 0.42, 1, 0.85, 1.25, 84));                  // nos
  P.push(sph(0.06, 6, 4, 0, 1.57, 0.61, DK), sph(0.035, 5, 3, -0.12, 1.7, 0.39, DK), sph(0.035, 5, 3, 0.12, 1.7, 0.39, DK));
  for (const s of [-1, 1]) P.push(sph(0.05, 5, 3, s * 0.22, 1.86, 0.11, 0x2b2f3a, 1, 1, 0.4));
  P.push(ring(0.33, 0.085, V(0, 1.36, 0.05), V(0, 1, -0.2), RD, 5, 14));
  P.push(box(0.16, 0.42, 0.07, 0.2, 1.17, 0.38, RD, 0.25, 0, 0.12), box(0.17, 0.06, 0.075, 0.2, 1.0, 0.43, WH, 0.25, 0, 0.12));
  P.push(drift(1.15, 0.12, 1.0, 0, 0, 0, 85));
  return merge(P);
}

// ---------- 2. tåget ----------
export const RAIL_TOP = 0.2, GAUGE = 1.7;   // rälsens överkant och spårvidd (hjulen står på z = ±GAUGE/2)
function wheelGeo(r) {
  const P = [cyl(r, r, 0.12, 12, 0, 0, 0, DK, Math.PI / 2, 0, 0, true), cyl(r * 0.86, r * 0.86, 0.15, 12, 0, 0, 0, RD, Math.PI / 2), cyl(r * 0.24, r * 0.24, 0.2, 6, 0, 0, 0, GO, Math.PI / 2)];
  for (const a of [0, Math.PI / 3, 2 * Math.PI / 3]) P.push(box(r * 1.62, r * 0.16, 0.17, 0, 0, 0, WH, 0, 0, a));
  return merge(P);
}
let headMat;
export function train() {
  const group = new THREE.Group(), wheels = [], wG = new Map(), Z = GAUGE / 2;
  const add = (parts, mat = MAT.vcol) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = true; group.add(m); return m; };
  const wheel = (r, x) => { if (!wG.has(r)) wG.set(r, wheelGeo(r)); for (const z of [-Z, Z]) { const m = new THREE.Mesh(wG.get(r), MAT.vcol); m.position.set(x, RAIL_TOP + r, z); m.castShadow = true; group.add(m); wheels.push(m); } };
  const P = [], G = [];   // P = färgade delar, G = guld (metall)
  // --- loket: front i x=0 ---
  P.push(box(5.7, 0.3, 1.4, -3.1, 1.15, 0, DK));
  for (const z of [-1, 1]) { P.push(box(4.7, 0.1, 0.6, -3.05, 1.45, z * 0.95, RD)); G.push(box(4.7, 0.07, 0.04, -3.05, 1.43, z * 1.26, GO)); }
  P.push(cyl(0.75, 0.75, 3.5, 14, -2.25, 2.2, 0, GR, 0, 0, Math.PI / 2));
  for (const x of [-1.35, -2.45, -3.55]) G.push(cyl(0.78, 0.78, 0.09, 14, x, 2.2, 0, GO, 0, 0, Math.PI / 2, true));
  P.push(cyl(0.8, 0.8, 0.42, 14, -0.45, 2.2, 0, DK, 0, 0, Math.PI / 2));
  P.push(cyl(0.62, 0.66, 0.06, 14, -0.23, 2.2, 0, 0x3a3a46, 0, 0, Math.PI / 2));
  // julkrans på fronten
  P.push(ring(0.4, 0.12, V(-0.16, 2.12, 0), V(1, 0, 0), 0x1f7a44, 5, 14));
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; P.push(sph(0.06, 5, 3, -0.06, 2.12 + Math.sin(a) * 0.4, Math.cos(a) * 0.4, RD)); }
  P.push(col(at(new THREE.TorusGeometry(0.1, 0.04, 4, 8), -0.08, 1.72, -0.1, 0, Math.PI / 2, 0.6), RD), col(at(new THREE.TorusGeometry(0.1, 0.04, 4, 8), -0.08, 1.72, 0.1, 0, Math.PI / 2, -0.6), RD));
  G.push(sph(0.09, 7, 5, -0.12, 2.12, 0, GO));
  // strålkastare
  P.push(box(0.42, 0.42, 0.42, -0.5, 3.16, 0, DK), box(0.5, 0.06, 0.5, -0.5, 3.4, 0, DK));
  if (!headMat) headMat = new THREE.MeshStandardMaterial({ color: 0xfff6d0, emissive: 0xffe08a, emissiveIntensity: 1.6, roughness: 0.3 });
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12).rotateZ(Math.PI / 2), headMat); lamp.position.set(-0.27, 3.16, 0); group.add(lamp);
  G.push(ring(0.17, 0.035, V(-0.27, 3.16, 0), V(1, 0, 0), GO, 4, 12));
  // skorstenen: stor tratt med guldkant
  P.push(cyl(0.27, 0.32, 0.6, 10, -1.1, 3.12, 0, DK));
  P.push(cyl(0.56, 0.28, 0.42, 10, -1.1, 3.6, 0, RD));
  P.push(cyl(0.5, 0.5, 0.02, 10, -1.1, 3.8, 0, 0x14141a));
  G.push(ring(0.55, 0.06, V(-1.1, 3.8, 0), V(0, 1, 0), GO, 4, 14));
  const smoke = new THREE.Object3D(); smoke.position.set(-1.1, 3.86, 0); group.add(smoke);
  // domer och klocka
  G.push(col(at(new THREE.SphereGeometry(0.32, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), -2.35, 2.86, 0), GO));
  P.push(col(at(new THREE.SphereGeometry(0.27, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), -3.25, 2.88, 0), RD)); G.push(sph(0.07, 6, 4, -3.25, 3.16, 0, GO));
  G.push(cone(0.16, 0.22, 8, -1.75, 3.1, 0, GO), sph(0.04, 5, 3, -1.75, 3.24, 0, GO));
  // hytten
  P.push(box(1.9, 1.85, 2.4, -4.95, 2.38, 0, RD));
  for (const z of [-1, 1]) { P.push(box(0.75, 0.62, 0.03, -4.85, 2.85, z * 1.215, WARM), box(0.85, 0.06, 0.04, -4.85, 2.5, z * 1.22, GO)); }
  for (const z of [-0.88, 0.88]) P.push(box(0.03, 0.34, 0.4, -3.99, 3.05, z, WARM));
  G.push(box(1.93, 0.06, 2.43, -4.95, 2.08, 0, GO));
  P.push(box(2.35, 0.14, 2.75, -4.95, 3.37, 0, GR), shade(col(noisy(new THREE.BoxGeometry(2.15, 0.14, 2.5, 2, 1, 2), 0.03, 91, 0.02), CAP), 92, 0.95, 1.03).translate(-4.95, 3.5, 0));
  // plogen (kofångaren) och buffertbalk
  P.push(col(at((() => { const s = new THREE.Shape(); s.moveTo(-0.82, 0); s.lineTo(0.05, 0); s.lineTo(-0.82, 0.95); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: false }); g.translate(0, 0, -0.85); return g; })(), 0, 0.22, 0), RD));
  for (const z of [-0.62, -0.21, 0.21, 0.62]) G.push(beam(V(0.06, 0.26, z), V(-0.78, 1.2, z), 0.07, GO));
  P.push(box(0.22, 0.34, 2.5, -0.95, 1.2, 0, RD));
  for (const z of [-0.95, 0.95]) G.push(cyl(0.11, 0.11, 0.2, 8, -0.78, 1.2, z, GO, 0, 0, Math.PI / 2));
  // cylindrar och vevstakar
  for (const z of [-1, 1]) {
    P.push(cyl(0.25, 0.25, 0.72, 10, -1.42, 1.0, z * 1.02, GR, 0, 0, Math.PI / 2));
    G.push(cyl(0.27, 0.27, 0.06, 10, -1.06, 1.0, z * 1.02, GO, 0, 0, Math.PI / 2), cyl(0.27, 0.27, 0.06, 10, -1.78, 1.0, z * 1.02, GO, 0, 0, Math.PI / 2));
    G.push(box(2.3, 0.08, 0.05, -3.35, RAIL_TOP + 0.55, z * 1.0, GO), beam(V(-1.78, 1.0, z * 1.0), V(-2.3, RAIL_TOP + 0.6, z * 1.0), 0.06, GO));
  }
  P.push(box(0.4, 0.15, 0.15, -6.05, 0.95, 0, DK));
  for (const x of [-2.25, -3.35, -4.45]) wheel(0.55, x);
  wheel(0.33, -5.45);
  add(P); add(G, MAT.gold);

  // --- vagnar ---
  const chassis = (cx, L) => { const Q = [box(L - 0.2, 0.25, 1.5, cx, 1.02, 0, DK), box(0.5, 0.14, 0.14, cx + L / 2, 0.95, 0, DK), box(0.5, 0.14, 0.14, cx - L / 2, 0.95, 0, DK)]; for (const x of [cx - L / 2 + 0.85, cx + L / 2 - 0.85]) wheel(0.4, x); return Q; };
  // 1) paketvagn med en julgran
  let x0 = -6.5, L = 4.4, cx = x0 - L / 2;
  const F = chassis(cx, L), FG = [];
  F.push(box(L, 0.22, 2.4, cx, 1.27, 0, RD));
  for (const z of [-1.21, 1.21]) FG.push(box(L, 0.08, 0.03, cx, 1.27, z, GO));
  for (const x of [cx - L / 2 + 0.1, cx + L / 2 - 0.1]) for (const z of [-1.12, 1.12]) FG.push(cyl(0.05, 0.05, 0.5, 6, x, 1.6, z, GO));
  for (const [r, h, y] of [[0.95, 1.0, 1.95], [0.75, 0.9, 2.5], [0.5, 0.8, 3.0]]) { F.push(cone(r, h, 8, cx, y, 0, GR), cone(r * 0.6, h * 0.4, 7, cx, y + h * 0.32, 0, CAP)); }
  F.push(cyl(0.12, 0.15, 0.5, 6, cx, 1.55, 0, DW));
  FG.push(col(at(new THREE.OctahedronGeometry(0.2, 0), cx, 3.52, 0, 0, 0, 0), GO));
  F.push(sph(0.09, 6, 4, cx + 0.5, 2.05, 0.6, RD), sph(0.09, 6, 4, cx - 0.4, 2.35, -0.55, GO), sph(0.08, 6, 4, cx + 0.1, 2.75, 0.55, RD), sph(0.08, 6, 4, cx - 0.3, 2.0, 0.75, GO), sph(0.08, 6, 4, cx + 0.3, 2.6, -0.5, 0x2f6fd6));
  F.push(xf(gift(0.85, 0.75, 0.8, RD, GO, 0.9), cx - 1.45, 1.38, 0.55, 0, 0.2, 0), xf(gift(0.75, 0.6, 0.75, BL, WH, 0.85), cx - 1.5, 1.38, -0.55, 0, -0.3, 0));
  F.push(xf(gift(0.6, 0.5, 0.6, GO, RD, 0), cx - 1.45, 2.13, 0.45, 0, 0.6, 0));
  F.push(xf(gift(0.8, 0.7, 0.85, WH, GR, 0.9), cx + 1.45, 1.38, -0.5, 0, 0.15, 0), xf(gift(0.7, 0.55, 0.7, 0x8a3fd0, GO, 0.8), cx + 1.5, 1.38, 0.6, 0, -0.2, 0));
  add(F); add(FG, MAT.gold);
  // 2) personvagn: grön med krämfärgat fönsterband, varma fönster, girlang
  x0 -= L + 0.5; L = 4.6; cx = x0 - L / 2;
  const C = chassis(cx, L), CG = [];
  C.push(box(L, 0.85, 2.4, cx, 1.57, 0, GR), box(L, 0.78, 2.4, cx, 2.38, 0, 0xf4ecd6), box(L, 0.2, 2.4, cx, 2.87, 0, GR));
  for (const z of [-1, 1]) {
    for (let i = 0; i < 4; i++) C.push(box(0.68, 0.5, 0.03, cx - 1.65 + i * 1.1, 2.4, z * 1.215, WARM));
    CG.push(box(L, 0.06, 0.03, cx, 2.0, z * 1.215, GO));
    for (let i = 0; i < 4; i++) { const xa = cx - L / 2 + 0.15 + i * 1.075, xb = xa + 1.075, m = (xa + xb) / 2; C.push(beam(V(xa, 2.85, z * 1.24), V(m, 2.68, z * 1.24), 0.07, 0x1f7a44), beam(V(m, 2.68, z * 1.24), V(xb, 2.85, z * 1.24), 0.07, 0x1f7a44), sph(0.07, 5, 3, m, 2.62, z * 1.25, i % 2 ? GO : RD)); }
    C.push(box(0.03, 1.4, 0.7, cx + z * (L / 2 + 0.005), 2.0, 0, 0x1f6a3f));
  }
  C.push(box(L + 0.2, 0.08, 2.6, cx, 2.99, 0, GR));
  C.push(col((() => { const g = new THREE.CylinderGeometry(1.28, 1.28, L + 0.1, 12, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.scale(1, 0.32, 1); g.translate(cx, 3.02, 0); return g; })(), CAP));
  add(C); add(CG, MAT.gold);
  // 3) konduktörsvagn: röd med utkikstorn och röd baklykta
  x0 -= L + 0.5; L = 3.6; cx = x0 - L / 2;
  const K = chassis(cx, L), KG = [];
  K.push(box(L - 0.5, 1.6, 2.3, cx + 0.25, 2.0, 0, RD), box(0.5, 0.1, 2.3, cx - L / 2 + 0.25, 1.2, 0, DK));
  K.push(box(L, 0.12, 2.55, cx, 2.86, 0, GR), shade(col(noisy(new THREE.BoxGeometry(L - 0.2, 0.12, 2.35, 2, 1, 2), 0.03, 93, 0.02), CAP), 94, 0.95, 1.03).translate(cx, 2.98, 0));
  K.push(box(1.4, 0.7, 1.6, cx + 0.3, 3.3, 0, RD), box(1.65, 0.1, 1.85, cx + 0.3, 3.7, 0, GR), box(1.5, 0.1, 1.7, cx + 0.3, 3.78, 0, CAP));
  for (const z of [-1, 1]) { K.push(box(0.5, 0.5, 0.03, cx + 0.8, 2.3, z * 1.165, WARM), box(0.5, 0.5, 0.03, cx - 0.3, 2.3, z * 1.165, WARM), box(0.9, 0.3, 0.03, cx + 0.3, 3.32, z * 0.815, WARM)); KG.push(box(L - 0.5, 0.06, 0.03, cx + 0.25, 1.7, z * 1.165, GO)); }
  KG.push(box(0.04, 0.5, 2.2, cx - L / 2 + 0.02, 1.55, 0, GO), box(0.04, 0.04, 2.2, cx - L / 2 + 0.02, 1.8, 0, GO));
  K.push(box(0.03, 1.0, 0.6, cx - L / 2 + 0.49, 1.9, 0, 0x1f6a3f));
  K.push(box(0.14, 0.2, 0.14, cx - L / 2 + 0.45, 2.55, 0.85, DK), box(0.04, 0.12, 0.1, cx - L / 2 + 0.37, 2.55, 0.85, 0xff3a3a));
  add(K); add(KG, MAT.gold);
  const len = -(x0 - L) + 0.3;
  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group, len, wheels, smoke, lamp };
}

// ---------- 3. järnvägsövergång ----------
let lampMats;
export const LAMP_ON = 0xff2a2a;
// tänd/släck en blinklykta: setLamp(crossing.lamps[0], true)
export function setLamp(mesh, on) { mesh.material.emissive.setHex(on ? LAMP_ON : 0x000000); }
export function crossing() {
  const group = new THREE.Group(), P = [];
  P.push(box(0.5, 0.25, 0.5, 0, 0.1, 0, 0x9aa0ab), cyl(0.07, 0.08, 3.4, 8, 0, 1.7, 0, 0xc9ced8));
  for (const y of [0.6, 1.2]) P.push(cyl(0.085, 0.085, 0.25, 8, 0, y, 0, RD));
  // kryssmärket: två brädor med röda och vita fält, mot +z
  for (const [rz, z] of [[0.62, 0.08], [-0.62, 0.12]]) {
    const B = [];
    for (let i = 0; i < 5; i++) B.push(box(0.34, 0.22, 0.04, -0.68 + i * 0.34, 0, 0, i % 2 ? WH : RD));
    B.push(box(1.74, 0.26, 0.03, 0, 0, -0.025, RD));
    P.push(xf(B, 0, 2.95, z, 0, 0, rz));
  }
  P.push(sph(0.05, 6, 4, 0, 2.95, 0.15, 0x9aa0ab));
  // lyktbalk och två runda lyktor med skärm
  P.push(box(1.15, 0.12, 0.08, 0, 2.15, 0.06, DK));
  for (const s of [-1, 1]) {
    P.push(cyl(0.25, 0.25, 0.08, 14, s * 0.48, 2.15, 0.1, DK, Math.PI / 2));
    P.push(cyl(0.255, 0.255, 0.012, 14, s * 0.48, 2.15, 0.145, WH, Math.PI / 2));
    P.push(col(at(new THREE.CylinderGeometry(0.21, 0.21, 0.22, 10, 1, true, -Math.PI / 2, Math.PI), s * 0.48, 2.17, 0.24, Math.PI / 2, 0, 0), DK));
  }
  P.push(box(0.36, 0.55, 0.3, 0, 0.9, -0.22, 0x6b7280));
  const base = new THREE.Mesh(merge(P), MAT.vcol); base.castShadow = true; group.add(base);
  if (!lampMats) lampMats = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0x5a0c10, emissive: 0x000000, emissiveIntensity: 2.4, roughness: 0.35 }));
  const lamps = [-1, 1].map((s, i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14).rotateX(Math.PI / 2), lampMats[i].clone());
    m.position.set(s * 0.48, 2.15, 0.17); group.add(m); return m;
  });
  // bom: vrids runt z vid stolpen; armen pekar längs +x. rotation.z = 0 nere (stängd), ≈1.45 uppe (öppen)
  const bar = new THREE.Group(); bar.position.set(0.25, 1.05, 0.0);
  const BP = [box(0.3, 0.3, 0.3, 0, 0, 0, DK)];
  for (let i = 0; i < 9; i++) BP.push(box(0.5, 0.12, 0.08, 0.35 + i * 0.5, 0, 0, i % 2 ? WH : RD));
  BP.push(box(0.7, 0.18, 0.18, -0.4, 0, 0, 0x55595f));   // motvikt
  const bm = new THREE.Mesh(merge(BP), MAT.vcol); bm.castShadow = true; bar.add(bm); bar.rotation.z = 1.45; group.add(bar);
  return { group, lamps, bars: [bar] };
}
// räls: två skenor + syllar längs x, centrerat i x=0, botten i y=0 (syllarna lite nedsjunkna i snön)
export function railsGeo(len) {
  const P = [], Z = GAUGE / 2;
  P.push(box(len, 0.05, 2.6, 0, 0.0, 0, 0xc9d3e2));         // grusbädd som sticker upp ur snön
  const n = Math.max(2, Math.round(len / 0.75));
  for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * (len / n); P.push(box(0.26, 0.1, 2.3, x, 0.05, 0, i % 2 ? DW : 0x5e371e)); }
  for (const z of [-Z, Z]) { P.push(box(len, 0.1, 0.1, 0, 0.13, z, 0x5a5f6b), box(len, 0.03, 0.12, 0, RAIL_TOP - 0.015, z, 0xb4bcc8)); }
  return merge(P);
}

// ---------- 4. djur ----------
// gemensam fyrbent: ben som vrids runt höften (rotation.z), huvudet åt +x
function beast(o) {
  const group = new THREE.Group(), legs = [];
  const bodyM = new THREE.Mesh(merge(o.body), MAT.vcol); bodyM.castShadow = true; group.add(bodyM);
  const head = new THREE.Group(); head.position.copy(o.headAt); group.add(head);
  const hm = new THREE.Mesh(merge(o.head), MAT.vcol); hm.castShadow = true; head.add(hm);
  const lg = merge(o.leg);
  for (const [x, z] of o.hips) { const p = new THREE.Group(); p.position.set(x, o.hipY, z); const m = new THREE.Mesh(lg, MAT.vcol); m.castShadow = true; p.add(m); group.add(p); legs.push(p); }
  return { group, legs, head };
}
export function reindeer() {
  const BR = 0x8a5a36, LB = 0xb98a5e, BE = 0xf3ece0, AN = 0xd9c29a, HF = 0x3a2a22;
  const body = [
    sph(0.32, 10, 7, 0, 0.88, 0, BR, 1.6, 0.86, 0.82),
    sph(0.28, 9, 6, 0.02, 0.78, 0, BE, 1.35, 0.62, 0.72),
    sph(0.21, 8, 6, 0.42, 0.98, 0, BE, 1, 1.1, 0.95),                // vit halskrage
    sph(0.09, 6, 4, -0.53, 0.98, 0, BE, 1, 1.2, 0.8),                // svans
    rod(V(0.36, 1.0, 0), V(0.6, 1.28, 0), 0.13, BR, 8, 0.11),       // hals
  ];
  // röd halsduk med bjällra
  body.push(ring(0.15, 0.06, V(0.47, 1.12, 0), V(0.62, 0.78, 0), RD, 5, 12));
  body.push(box(0.08, 0.24, 0.12, 0.46, 0.98, 0.15, RD, 0.2, 0, 0.3), box(0.085, 0.05, 0.125, 0.43, 0.87, 0.16, WH, 0.2, 0, 0.3));
  body.push(sph(0.07, 7, 5, 0.6, 0.98, 0, GO), cyl(0.03, 0.03, 0.04, 5, 0.6, 1.05, 0, GO));
  const head = [
    sph(0.15, 9, 7, 0.05, 0, 0, BR, 1.35, 0.95, 0.9),
    sph(0.1, 8, 6, 0.22, -0.05, 0, LB, 1.25, 0.85, 0.85),
    sph(0.045, 6, 4, 0.34, -0.03, 0, HF),
    sph(0.028, 5, 3, 0.12, 0.06, 0.1, DK), sph(0.028, 5, 3, 0.12, 0.06, -0.1, DK),
  ];
  for (const s of [-1, 1]) {
    head.push(cone(0.05, 0.16, 5, -0.03, 0.08, s * 0.15, BR, s * 1.1, 0, 0.3));
    // horn: stam bakåt-uppåt, med taggar framåt
    const a = V(-0.02, 0.1, s * 0.06), b = V(-0.08, 0.23, s * 0.15), c = V(-0.06, 0.35, s * 0.22), d = V(0.02, 0.41, s * 0.28);
    head.push(rod(a, b, 0.03, AN, 5, 0.028), rod(b, c, 0.028, AN, 5, 0.024), rod(c, d, 0.024, AN, 5, 0.015));
    head.push(rod(b, V(0.06, 0.29, s * 0.14), 0.022, AN, 4, 0.012), rod(c, V(0.07, 0.4, s * 0.19), 0.02, AN, 4, 0.01), rod(c, V(-0.15, 0.42, s * 0.27), 0.02, AN, 4, 0.01));
  }
  const leg = [cyl(0.07, 0.055, 0.34, 6, 0, -0.16, 0, BR), cyl(0.048, 0.042, 0.28, 6, 0, -0.46, 0, LB), cyl(0.05, 0.058, 0.07, 6, 0, -0.62, 0, HF)];
  return beast({ body, head, leg, headAt: V(0.62, 1.32, 0), hipY: 0.65, hips: [[0.3, 0.14], [0.3, -0.14], [-0.33, 0.14], [-0.33, -0.14]] });
}
export function moose() {
  const BR = 0x4a3222, DB = 0x3a2618, LG = 0x9a8670, AN = 0xd8c49a, HF = 0x2a1e18;
  const body = [
    sph(0.42, 10, 7, -0.05, 1.42, 0, BR, 1.75, 0.95, 0.85),
    sph(0.36, 9, 6, 0.42, 1.6, 0, DB, 1.0, 1.05, 0.9),              // puckel över bogen
    sph(0.07, 5, 3, -0.78, 1.5, 0, BR),
    rod(V(0.55, 1.55, 0), V(0.86, 1.72, 0), 0.2, DB, 8, 0.15),
  ];
  body.push(sph(0.3, 7, 4, -0.1, 1.8, 0, SN, 1.6, 0.18, 0.8));    // lite snö på ryggen
  const head = [
    sph(0.17, 9, 7, 0.12, -0.06, 0, BR, 1.9, 0.95, 0.85),
    sph(0.15, 8, 6, 0.4, -0.15, 0, DB, 1.15, 1.0, 0.95),            // hängande mule
    sph(0.035, 5, 3, 0.52, -0.12, 0.07, HF), sph(0.035, 5, 3, 0.52, -0.12, -0.07, HF),
    sph(0.03, 5, 3, 0.15, 0.04, 0.13, DK), sph(0.03, 5, 3, 0.15, 0.04, -0.13, DK),
    cone(0.06, 0.28, 5, 0.12, -0.34, 0, DB, Math.PI),                // skägg ("klocka")
  ];
  for (const s of [-1, 1]) {
    head.push(cone(0.07, 0.24, 5, -0.04, 0.12, s * 0.2, BR, s * 1.2, 0, 0.2));
    // skovelhorn: bred platta utåt-uppåt, med taggar längs kanten
    head.push(rod(V(-0.02, 0.12, s * 0.08), V(-0.02, 0.2, s * 0.24), 0.04, AN, 5));
    const plate = noisy(new THREE.BoxGeometry(0.42, 0.05, 0.5, 2, 1, 2), 0.02, 101 + s);
    head.push(col(at(plate, -0.03, 0.3, s * 0.48, s * -0.55, 0, 0.12), AN));
    for (let i = 0; i < 5; i++) { const t = i / 4, px = -0.2 + t * 0.36, pz = s * (0.66 + Math.sin(t * Math.PI) * 0.08); head.push(rod(V(px, 0.38 + t * 0.03, pz - s * 0.04), V(px + 0.04, 0.48 + Math.sin(t * 3.1) * 0.04, pz + s * 0.05), 0.03, AN, 4, 0.008)); }
  }
  const leg = [cyl(0.1, 0.075, 0.5, 6, 0, -0.24, 0, BR), cyl(0.06, 0.05, 0.5, 6, 0, -0.73, 0, LG), cyl(0.06, 0.07, 0.09, 6, 0, -1.02, 0, HF)];
  return beast({ body, head, leg, headAt: V(0.95, 1.76, 0), hipY: 1.06, hips: [[0.45, 0.2], [0.45, -0.2], [-0.55, 0.2], [-0.55, -0.2]] });
}

// ---------- 5. alpin dekor ----------
export function chaletGeo() {
  const P = [], LW = 0x7a4126, LD = 0x5a2e19, SH = 0x2f8f55, W = 2.6, D = 2.2, wallTop = 4.6, ang = 0.52, span = 3.3;
  P.push(shade(col(noisy(new THREE.BoxGeometry(5.6, 0.7, 4.8, 3, 1, 3), 0.05, 111, 0.03), RK), 112, 0.85, 1.12).translate(0, 0.3, 0));
  P.push(box(W * 2, wallTop - 0.6, D * 2, 0, 0.6 + (wallTop - 0.6) / 2, 0, LW));
  for (let y = 0.95; y < wallTop; y += 0.42) P.push(box(W * 2 + 0.04, 0.05, D * 2 + 0.04, 0, y, 0, LD));
  const ridgeH = W * Math.tan(ang);
  P.push(col(at(prism(W * 2, ridgeH, D * 2), 0, wallTop, 0), 0x8c4e2e));
  for (let i = -3; i <= 3; i++) P.push(box(0.04, ridgeH * (1 - Math.abs(i) / 4), 0.03, i * 0.62, wallTop + ridgeH * (1 - Math.abs(i) / 4) / 2, D + 0.01, LD));
  // brett tak med tjock snö och istappar
  const sl = span / Math.cos(ang), ry = wallTop + ridgeH - span * Math.tan(ang) / 2, Lz = D * 2 + 1.4;
  for (const s of [-1, 1]) {
    P.push(box(sl + 0.1, 0.2, Lz, s * span / 2, ry + 0.02, 0, LD, 0, 0, -s * ang));
    const snow = shade(col(noisy(new THREE.BoxGeometry(sl, 0.34, Lz - 0.12, 4, 1, 4), 0.06, 113 + s, 0.05), SN), 115 + s, 0.93, 1.04, 0xe6effa);
    P.push(at(snow, s * (span / 2) - s * Math.sin(ang) * 0.24, ry + Math.cos(ang) * 0.26, 0, 0, 0, -s * ang));
    for (let i = 0; i < 8; i++) P.push(cone(0.05, 0.22 + (i * 37 % 5) * 0.06, 4, s * (span - 0.05), ry - span * Math.tan(ang) / 2 - 0.12, -Lz / 2 + 0.4 + i * (Lz - 0.8) / 7, 0xc7ecff, Math.PI));
  }
  P.push(cyl(0.22, 0.22, Lz - 0.1, 7, 0, wallTop + ridgeH + 0.22, 0, SN, Math.PI / 2));
  // framsidan (+z): dörr, fönster med luckor, balkong på övervåningen
  const win = (x, y, z, w = 0.8, h = 0.9, face = 1) => {
    const Q = [box(w, h, 0.04, 0, 0, 0, WARM), box(w + 0.14, 0.08, 0.08, 0, -h / 2 - 0.02, 0.02, WH), box(w + 0.14, 0.08, 0.06, 0, h / 2 + 0.02, 0.0, WH), box(0.05, h, 0.06, 0, 0, 0.02, LD), box(w, 0.05, 0.06, 0, 0, 0.02, LD)];
    Q.push(box(0.3, h + 0.05, 0.05, -w / 2 - 0.2, 0, 0.0, SH), box(0.3, h + 0.05, 0.05, w / 2 + 0.2, 0, 0.0, SH), box(w + 0.1, 0.05, 0.12, 0, -h / 2 - 0.1, 0.06, SN));
    return xf(Q, x, y, z, 0, face > 0 ? 0 : face < 0 ? Math.PI : 0, 0);
  };
  const fz = D + 0.03;
  P.push(win(-1.5, 1.7, fz), win(1.5, 1.7, fz), box(1.0, 1.85, 0.05, 0, 1.55, fz, LD), box(0.95, 0.05, 0.05, 0, 1.0, fz + 0.03, GO), cyl(0.06, 0.06, 0.04, 6, 0.3, 1.5, fz + 0.04, GO, Math.PI / 2));
  P.push(win(-1.5, 3.55, fz), win(1.5, 3.55, fz), box(0.9, 1.5, 0.05, 0, 3.5, fz, WARM), box(0.06, 1.5, 0.08, 0, 3.5, fz + 0.03, LD));
  P.push(cyl(0.3, 0.3, 0.06, 10, 0, wallTop + 0.75, D + 0.02, WARM, Math.PI / 2), ring(0.31, 0.05, V(0, wallTop + 0.75, D + 0.05), V(0, 0, 1), WH, 4, 10));
  for (const s of [-1, 1]) { P.push(xf(win(0, 1.7, 0), s * (W + 0.03), 0, -0.8, 0, s * Math.PI / 2, 0), xf(win(0, 3.55, 0), s * (W + 0.03), 0, -0.8, 0, s * Math.PI / 2, 0), xf(win(0, 1.7, 0), s * (W + 0.03), 0, 0.9, 0, s * Math.PI / 2, 0)); }
  // balkong
  const by = 2.75, bz = D + 0.55, bw = 4.6;
  P.push(box(bw, 0.14, 1.1, 0, by, bz, 0x9a5a35), box(bw + 0.1, 0.1, 0.12, 0, by + 0.95, bz + 0.5, 0x9a5a35), shade(col(noisy(new THREE.BoxGeometry(bw + 0.05, 0.1, 0.18, 6, 1, 1), 0.025, 117, 0.02), SN), 118, 0.95, 1.03).translate(0, by + 1.04, bz + 0.5));
  for (let i = 0; i <= 14; i++) P.push(box(0.17, 0.85, 0.04, -bw / 2 + 0.08 + i * (bw - 0.16) / 14, by + 0.5, bz + 0.5, i % 2 ? 0xc48a52 : 0xa8683c));
  for (const s of [-1, 1]) { P.push(box(0.1, 0.95, 1.05, s * bw / 2, by + 0.5, bz, 0x9a5a35)); P.push(beam(V(s * 1.9, by - 0.9, D), V(s * 1.9, by - 0.05, bz + 0.45), 0.12, LD)); }
  P.push(beam(V(0, by - 0.9, D), V(0, by - 0.05, bz + 0.45), 0.12, LD));
  // skorsten av sten
  P.push(box(0.6, 1.6, 0.6, 1.3, wallTop + ridgeH - 0.2, -0.9, 0x7d8698), box(0.72, 0.2, 0.72, 1.3, wallTop + ridgeH + 0.6, -0.9, SN));
  P.push(drift(3.4, 0.3, 2.9, 0, 0, 0.2, 119));
  return merge(P);
}
// slalomport: två käppar med flaggduk, duken mot +z
export function gateGeo(color = RD) {
  const P = [];
  for (const s of [-1, 1]) { P.push(cyl(0.045, 0.05, 1.8, 6, s * 0.5, 0.9, 0, color), cyl(0.05, 0.05, 0.1, 6, s * 0.5, 1.84, 0, WH), sph(0.12, 6, 3, s * 0.5, 0, 0, SN, 1.3, 0.6, 1.3)); }
  P.push(box(0.96, 0.66, 0.025, 0, 1.38, 0, color), box(0.96, 0.15, 0.03, 0, 1.38, 0, WH), box(0.98, 0.04, 0.04, 0, 1.05, 0, color));
  P.push(col(at(new THREE.CircleGeometry(0.06, 8), 0, 1.38, 0.017), color), col(at(new THREE.CircleGeometry(0.06, 8), 0, 1.38, -0.017, 0, Math.PI, 0), color));
  return merge(P);
}
// säkerhetsnät (B-nät): orange band med glipor, stolpar var 4:e meter, längs z
export function netGeo(len) {
  const P = [], n = Math.max(1, Math.round(len / 4));
  for (let i = 0; i <= n; i++) { const z = -len / 2 + i * len / n; P.push(cyl(0.05, 0.06, 2.15, 6, 0, 1.07, z, 0x3c4452), cyl(0.07, 0.07, 0.06, 6, 0, 2.15, z, 0xffffff)); }
  const bands = 6;
  for (let j = 0; j < bands; j++) { const y = 0.3 + j * 0.31; P.push(box(0.04, 0.22, len, 0.04, y, 0, j % 2 ? 0xff7a1f : 0xff5a10)); }
  P.push(box(0.05, 0.05, len, 0.04, 2.05, 0, 0x2a2a30), box(0.05, 0.05, len, 0.04, 0.13, 0, 0x2a2a30));
  P.push(shade(col(noisy(new THREE.BoxGeometry(0.9, 0.3, len, 2, 1, Math.max(2, Math.round(len / 3))), 0.06, 121, 0.04), SN), 122, 0.94, 1.04).translate(0.05, 0.02, 0));
  return merge(P);
}
// liftstolpe: fackverkstorn med tvärbalk (längs x) och linhjul; linan går längs z
export function pylonGeo(h = 12) {
  const P = [], ST = 0x8a939f, SD = 0x6d7684, bw = 0.85, tw = 0.35, top = h - 0.6;
  P.push(box(2.0, 0.45, 2.0, 0, 0.15, 0, 0xa7aebb), box(2.15, 0.1, 2.15, 0, 0.4, 0, SN));
  const C = (t) => { const w = bw + (tw - bw) * t; return [[-w, -w], [w, -w], [w, w], [-w, w]]; };
  for (let k = 0; k < 4; k++) { const [x0, z0] = C(0)[k], [x1, z1] = C(1)[k]; P.push(beam(V(x0, 0.35, z0), V(x1, top, z1), 0.14, SD)); }
  const nseg = Math.max(3, Math.round(h / 2));
  for (let i = 0; i <= nseg; i++) {
    const t0 = i / nseg, y0 = 0.35 + (top - 0.35) * t0, c0 = C(t0);
    for (let k = 0; k < 4; k++) { const a = c0[k], b = c0[(k + 1) % 4]; P.push(beam(V(a[0], y0, a[1]), V(b[0], y0, b[1]), 0.07, ST)); }
    if (i < nseg) {
      const t1 = (i + 1) / nseg, y1 = 0.35 + (top - 0.35) * t1, c1 = C(t1);
      for (let k = 0; k < 4; k++) { const a0 = c0[k], b0 = c0[(k + 1) % 4], a1 = c1[k], b1 = c1[(k + 1) % 4]; P.push(beam(V(a0[0], y0, a0[1]), V(b1[0], y1, b1[1]), 0.05, ST), beam(V(b0[0], y0, b0[1]), V(a1[0], y1, a1[1]), 0.05, ST)); }
    }
  }
  // tvärbalk och linhjul
  P.push(box(4.0, 0.34, 0.4, 0, top + 0.15, 0, ST), box(0.6, 0.6, 0.6, 0, top + 0.1, 0, SD));
  for (const s of [-1, 1]) {
    P.push(box(0.16, 0.2, 2.0, s * 1.75, top + 0.02, 0, SD));
    for (const z of [-0.7, 0, 0.7]) P.push(cyl(0.18, 0.18, 0.1, 10, s * 1.75, top - 0.1, z, 0x2f3540, 0, 0, Math.PI / 2));
    P.push(box(0.12, 0.08, 0.12, s * 1.75, top + 0.15, 0.95, RD));
  }
  P.push(box(0.5, 0.06, 0.5, 0, top + 0.43, 0, SN), cyl(0.04, 0.04, 0.6, 5, 0, top + 0.6, 0, SD), sph(0.08, 6, 4, 0, top + 0.92, 0, RD));
  return merge(P);
}
// gondol: origo i linans fäste, linan längs z, kabinen hänger under
export function gondola() {
  const group = new THREE.Group(), P = [], GL = 0xa8dcff, MET = 0x3c4452;
  P.push(box(0.26, 0.26, 0.7, 0, -0.05, 0, MET), cyl(0.07, 0.07, 0.2, 6, 0, 0.02, 0.3, 0x55606e, 0, 0, Math.PI / 2), cyl(0.07, 0.07, 0.2, 6, 0, 0.02, -0.3, 0x55606e, 0, 0, Math.PI / 2));
  P.push(rod(V(0, -0.15, 0), V(0, -0.75, 0), 0.06, MET), rod(V(0, -0.75, 0), V(0.35, -1.05, 0), 0.06, MET), rod(V(0.35, -1.05, 0), V(0.35, -1.45, 0), 0.06, MET));
  P.push(box(0.5, 0.1, 0.5, 0.35, -1.45, 0, MET));
  const cab = (rt, rb, h, y, c) => { const g = new THREE.CylinderGeometry(rt, rb, h, 8); g.rotateY(Math.PI / 8); g.scale(1, 1, 0.82); g.translate(0.35, y, 0); return col(g, c); };
  P.push(cab(0.55, 0.88, 0.28, -1.6, RD), cab(0.86, 0.88, 0.06, -1.76, WH));
  P.push(cab(0.88, 0.86, 0.72, -2.15, GL), cab(0.86, 0.72, 0.7, -2.86, RD), cab(0.7, 0.55, 0.14, -3.28, 0x9e1527));
  for (const y of [-1.79, -2.5]) P.push(cab(0.9, 0.9, 0.06, y, WH));
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8 + Math.PI / 8; P.push(box(0.07, 0.72, 0.07, 0.35 + Math.cos(a) * 0.86, -2.15, Math.sin(a) * 0.86 * 0.82, RD)); }
  P.push(sph(0.45, 8, 3, 0.35, -1.48, 0, SN, 1.2, 0.25, 1.0));
  P.push(box(0.5, 0.15, 0.04, 0.35, -2.9, 0.73, GO));
  const m = new THREE.Mesh(merge(P), MAT.vcol); m.castShadow = true; group.add(m);
  return group;
}
// alpin bergstopp: vass, grå, snö på övre halvan och på flacka ytor. Radie ≈ 1, botten i y=0
// ice = true: glaciärens istoppar (blå is i stället för grå sten)
export function peakGeo(seed = 7, ice = false) {
  const R = rng(seed);
  const lump = (r, x, z, hs, sd) => {
    const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let X = p.getX(i), Y = p.getY(i), Zz = p.getZ(i); Y = Y < 0 ? Y * 0.12 : Y * hs; const t = Math.max(0, Y) / (r * hs); X *= 1 - 0.55 * t; Zz *= 1 - 0.55 * t; p.setXYZ(i, X + x, Y, Zz + z); }
    return noisy(g, 0.11 * r, sd, 0.08 * r);
  };
  const parts = [lump(1, 0, 0, 1.75, seed), lump(0.55, 0.62, 0.3, 1.5, seed + 1), lump(0.5, -0.6, -0.25, 1.3, seed + 2), lump(0.42, 0.1, 0.72, 1.2, seed + 3)];
  const g = merge(parts.map((x) => { x = x.index ? x.toNonIndexed() : x; x.deleteAttribute('uv'); return x; }));
  g.deleteAttribute('color');
  const out = colourBy(g, (cx, cy, cz, nx, ny) => {
    const n = (Math.sin(cx * 7.1 + cz * 3.3) + Math.sin(cz * 5.7 - cx * 2.1)) * 0.12, r = R();
    if ((cy > 0.85 + n && ny > -0.1) || (cy > 0.5 + n && ny > 0.55)) return r < 0.5 ? 0xffffff : r < 0.8 ? CAP : 0xe3ecf7;
    if (ice) return r < 0.3 ? 0x5f9fe0 : r < 0.6 ? 0x7bb6ee : r < 0.85 ? 0x4b86cf : 0x9fd0f7;
    return r < 0.35 ? 0x7d8698 : r < 0.7 ? RK : r < 0.9 ? 0x6c7385 : 0x9ea8ba;
  });
  out.translate(0, -0.02, 0); out.computeBoundingSphere(); out.computeBoundingBox(); return out;
}
// målområdets flaggrad: flaggstänger var 4:e meter med fanor och vimplar emellan, längs z
export function bannerGeo(len) {
  const P = [], n = Math.max(1, Math.round(len / 4)), H = 4.0, cols = [RD, GO, GR, BL, WH], pen = [RD, WH, GO, GR, BL];
  const zs = []; for (let i = 0; i <= n; i++) zs.push(-len / 2 + i * len / n);
  zs.forEach((z, i) => {
    P.push(cyl(0.05, 0.06, H, 6, 0, H / 2, z, WH), sph(0.09, 6, 4, 0, H + 0.03, z, GO), sph(0.16, 6, 3, 0, 0, z, SN, 1.3, 0.6, 1.3));
    // fana som hänger från en arm mot +x, vänd mot +z så att den syns bakifrån när man åker mot den
    const c = cols[i % cols.length];
    P.push(box(0.8, 0.05, 0.05, 0.4, H - 0.15, z, WH), box(0.7, 1.6, 0.03, 0.45, H - 0.97, z, c), box(0.7, 0.2, 0.04, 0.45, H - 0.55, z, c === WH ? RD : WH));
    P.push(col(at(new THREE.CircleGeometry(0.13, 8), 0.45, H - 1.15, z + 0.021), c === GO ? RD : GO), col(at(new THREE.CircleGeometry(0.13, 8), 0.45, H - 1.15, z - 0.021, 0, Math.PI, 0), c === GO ? RD : GO));
  });
  // vimpelsnören mellan topparna
  const tri = [], tc = [], cc = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const za = zs[i], zb = zs[i + 1], y = (t) => H - 0.25 - Math.sin(Math.PI * t) * 0.55, k = 7;
    for (let j = 0; j < 6; j++) P.push(beam(V(0, y(j / 6), za + (zb - za) * j / 6), V(0, y((j + 1) / 6), za + (zb - za) * (j + 1) / 6), 0.025, 0x3a3a40));
    for (let j = 0; j < k; j++) {
      const t0 = (j + 0.15) / k, t1 = (j + 0.85) / k, tm = (t0 + t1) / 2, z0 = za + (zb - za) * t0, z1 = za + (zb - za) * t1, zm = (z0 + z1) / 2;
      const A = [0, y(t0), z0], B = [0, y(t1), z1], Cp = [0, y(tm) - 0.38, zm];
      tri.push(...A, ...B, ...Cp, ...A, ...Cp, ...B);
      cc.set(pen[(i * k + j) % pen.length]); for (let q = 0; q < 6; q++) tc.push(cc.r, cc.g, cc.b);
    }
  }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); tg.computeVertexNormals();
  P.push(tg);
  return merge(P);
}

// ---------- 6. rullande snöboll ----------
let ballMat;
export function snowball() {
  const R = rng(131), P = [];
  // huvudklotet med ett smutsigare bälte runt ena axeln, så att rullningen syns
  const ax = V(0.3, 0.2, 1).normalize();
  P.push(shade(colourBy(noisy(new THREE.IcosahedronGeometry(1, 2), 0.05, 132), (cx, cy, cz) => Math.abs(cx * ax.x + cy * ax.y + cz * ax.z) < 0.17 ? 0xc3cfdf : SN), 133, 0.88, 1.03, 0xdde9f7));
  const dir = () => { const v = V(R() - 0.5, R() - 0.5, R() - 0.5); return v.lengthSq() < 0.01 ? V(0, 1, 0) : v.normalize(); };
  for (let i = 0; i < 7; i++) { const d = dir(), g = noisy(new THREE.IcosahedronGeometry(0.22 + R() * 0.12, 0), 0.03, 140 + i); g.translate(d.x * 0.92, d.y * 0.92, d.z * 0.92); P.push(shade(col(g, i % 3 ? SN : CAP), 150 + i, 0.9, 1.04)); }
  for (let i = 0; i < 6; i++) { const d = dir(), a = d.clone().multiplyScalar(0.7), b = d.clone().multiplyScalar(1.32).add(V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.25)); P.push(rod(a, b, 0.055, i % 2 ? 0x4a2a16 : DW, 5, 0.03)); if (i < 3) P.push(rod(a.clone().lerp(b, 0.6), a.clone().lerp(b, 0.6).add(V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.5)), 0.025, DW, 4, 0.012)); }
  for (let i = 0; i < 3; i++) { const d = dir(), c = d.clone().multiplyScalar(1.05); const g = new THREE.ConeGeometry(0.12, 0.5, 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); g.translate(c.x, c.y, c.z); P.push(col(g, GR)); }
  for (let i = 0; i < 5; i++) { const d = dir().multiplyScalar(0.99); P.push(sph(i < 2 ? 0.14 : 0.08, 5, 3, d.x, d.y, d.z, i < 2 ? 0x6d7486 : RD)); }
  if (!ballMat) ballMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
  const m = new THREE.Mesh(merge(P), ballMat); m.castShadow = true; return m;
}

// ---------- 7. Norrskensglaciären (tema norr) ----------
// MAT_GLOW: som MAT.vcol, men mättade färger lyser lite av sig själva (vit snö lyser inte). Syns i natten.
export const MAT_GLOW = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.28, metalness: 0.05, flatShading: true });
MAT_GLOW.onBeforeCompile = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n  { vec3 vc = vColor.rgb; float sat = max(vc.r, max(vc.g, vc.b)) - min(vc.r, min(vc.g, vc.b)); totalEmissiveRadiance += vc * sat * 0.9; }');
};
MAT_GLOW.customProgramCacheKey = () => 'ss-glow-1';

// en sexkantig iskristall med spets, foten i origo (lutas runt foten), en ljus glanskant mot +z
function crystal(r, h, c, x, z, rx, rz, ry, seed) {
  const tip = r * 1.7;
  const P = [shade(col(at(new THREE.CylinderGeometry(r, r * 0.88, h, 6), 0, h / 2, 0), c), seed, 0.78, 1.3, 0xffffff),
    shade(col(at(new THREE.ConeGeometry(r, tip, 6), 0, h + tip / 2, 0), c), seed + 1, 0.85, 1.45, 0xffffff),
    box(0.035, h * 0.8, 0.035, 0, h * 0.5, r * 0.97, 0xffffff)];
  return xf(P, x, 0, z, rx, ry, rz);
}
// iskristall: en klunga kristaller i norrskensfärger på en isig fot
function crystalGeo() {
  const P = [], CY = 0x9fe9ff, VI = 0xb98cff, GN = 0x6ff5c8, PK = 0xe7a6ff, DB = 0x6cb8ff;
  P.push(crystal(0.34, 1.55, CY, 0, 0, 0, 0.04, 0.3, 201));
  P.push(crystal(0.25, 1.05, VI, -0.42, 0.12, 0.1, 0.42, 0.1, 203));
  P.push(crystal(0.23, 0.92, GN, 0.46, 0.08, -0.05, -0.45, 0.5, 205));
  P.push(crystal(0.18, 0.7, PK, 0.16, 0.42, 0.5, -0.15, 0.2, 207));
  P.push(crystal(0.17, 0.62, DB, -0.22, -0.4, -0.5, 0.2, 0.7, 209));
  P.push(crystal(0.13, 0.45, VI, 0.64, -0.22, -0.3, -0.7, 0.1, 211));
  P.push(crystal(0.12, 0.4, GN, -0.7, 0.32, 0.3, 0.75, 0.4, 213));
  for (const [x, z, s, sd] of [[0.1, 0.05, 1, 215], [-0.5, -0.1, 0.6, 216], [0.55, 0.25, 0.55, 217]]) {
    const g = noisy(new THREE.IcosahedronGeometry(0.5 * s, 0), 0.05, sd); g.scale(1.5, 0.5, 1.2); g.translate(x, 0.08, z); P.push(shade(col(g, ICE), sd, 0.85, 1.3, 0xeaf8ff));
  }
  P.push(drift(1.05, 0.16, 0.85, 0, 0, 0.05, 219));
  return merge(P);
}

// igloo: kupol av snöblock (fogar som ringar), ingång mot +z med varmt sken inifrån och en liten lykta
function iglooGeo() {
  const P = [], R = 1.42, HY = 1.2, ROWS = 6, NB = 12, tones = [0xf6f9ff, 0xe6eefb, 0xdbe7f8, 0xeef4fd];
  const brick = (cx, cy, cz) => {
    const th = Math.acos(Math.min(1, Math.max(0, cy / (R * HY)))), row = Math.min(ROWS - 1, Math.floor((Math.PI / 2 - th) / (Math.PI / 2) * ROWS));
    const b = Math.floor((Math.atan2(cx, cz) / (Math.PI * 2) + 1) * NB + (row % 2) * 0.5);
    return tones[(b * 7 + row * 3) % 4];
  };
  const dome = new THREE.SphereGeometry(R, NB * 2, ROWS * 2, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, HY, 1);
  P.push(colourBy(dome, brick));
  for (let k = 1; k < ROWS; k++) { const th = Math.PI / 2 - k * (Math.PI / 2) / ROWS; P.push(ring(R * Math.sin(th) + 0.005, 0.028, V(0, R * HY * Math.cos(th), 0), V(0, 1, 0), 0xb4c8e6, 3, 36)); }
  // ingången: en halv tunnel med blockfogar, mörkt varmt hål
  const tz = 1.45, tl = 0.8, TR = 0.62;
  const tun = new THREE.CylinderGeometry(TR, TR, tl, 14, 2, true, Math.PI / 2, Math.PI); tun.rotateX(Math.PI / 2); tun.translate(0, 0, tz);
  P.push(colourBy(tun, (cx, cy, cz) => tones[(Math.floor(Math.atan2(cy, cx) * 2.2) + Math.floor(cz * 3)) & 3]));
  P.push(col(at(new THREE.TorusGeometry(TR, 0.07, 4, 14, Math.PI), 0, 0, tz + tl / 2), 0xdfe9f8));
  P.push(col(at(new THREE.CircleGeometry(TR - 0.04, 14, 0, Math.PI), 0, 0, tz + tl / 2 - 0.05), 0xffb347));
  P.push(col(at(new THREE.CircleGeometry(TR * 0.62, 12, 0, Math.PI), 0, 0, tz + tl / 2 - 0.03), 0xffd98a));
  for (let i = 0; i < 5; i++) { const a = 0.35 + i * 0.6; P.push(cone(0.035, 0.12 + (i % 2) * 0.06, 4, Math.cos(a) * (TR + 0.04), Math.sin(a) * (TR + 0.04) - 0.08, tz + tl / 2 + 0.02, 0xc9f1ff, Math.PI)); }
  // snö på toppen, lösa block och en lykta vid ingången
  P.push(drift(0.75, 0.16, 0.7, 0, R * HY - 0.06, 0, 231));
  P.push(shade(box(0.42, 0.24, 0.3, -1.25, 0.12, 1.05, 0xe9f0fb, 0, 0.5), 232, 0.9, 1.05), shade(box(0.38, 0.22, 0.28, -1.0, 0.11, 1.45, 0xf6f9ff, 0, -0.3), 233, 0.9, 1.05));
  P.push(box(0.06, 0.75, 0.06, 0.92, 0.37, 1.55, 0x3a4458), box(0.2, 0.22, 0.2, 0.92, 0.85, 1.55, 0xffc35a), box(0.26, 0.05, 0.26, 0.92, 0.98, 1.55, 0x3a4458), sph(0.08, 6, 3, 0.92, 1.02, 1.55, SN, 1.6, 0.5, 1.6));
  P.push(drift(1.65, 0.18, 1.6, 0, 0, 0.15, 235));
  return merge(P);
}

// isgran: mörk blågrön gran tung av snö och rimfrost, istappar längs varven och en isstjärna i toppen
function frostPineGeo() {
  const P = [], ND = 0x1d5a62, NL = 0x2a7478;
  P.push(cyl(0.13, 0.18, 0.62, 6, 0, 0.31, 0, 0x4a3228));
  const tiers = [[0.95, 1.1, 0.95], [0.76, 0.95, 1.55], [0.56, 0.82, 2.08], [0.36, 0.64, 2.52]];
  tiers.forEach(([r, h, y], i) => {
    const t = noisy(new THREE.ConeGeometry(r, h, 9, 1), 0.03, 223 + i); t.translate(0, y, 0);
    P.push(shade(col(t, i % 2 ? NL : ND), 230 + i, 0.82, 1.12, 0x9fe0e0));
    // snötäcket: ett skal utanpå varvets synliga del (under nästa varv), med en vågig nederkant; toppvarvet får en hel snömössa
    const top = i === tiers.length - 1, z0 = h * 0.3, z1 = top ? h : h * 0.72, rr = (z) => r * (1 - z / h) * 1.07 + 0.025;
    const s = noisy(new THREE.CylinderGeometry(top ? 0.02 : rr(z1), rr(z0), z1 - z0, 9, 1, true), 0.04, 240 + i, 0.05); s.translate(0, y - h / 2 + (z0 + z1) / 2, 0);
    P.push(shade(col(s, SN), 250 + i, 0.9, 1.04, 0xd8f0ff));
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + i * 0.5; P.push(cone(0.035, 0.1 + ((k + i) % 3) * 0.05, 4, Math.sin(a) * r * 0.9, y - h / 2 - 0.04, Math.cos(a) * r * 0.9, 0xc9f1ff, Math.PI)); }
  });
  P.push(col(at(new THREE.OctahedronGeometry(0.15, 0), 0, 2.98, 0, 0, 0.4, 0), 0xbff6ff), col(at(new THREE.OctahedronGeometry(0.09, 0), 0, 2.98, 0, 0.8, 0, 0.8), 0xffffff));
  P.push(drift(1.0, 0.16, 0.9, 0, 0, 0, 259));
  return merge(P);
}
// dekor längs glaciärbanan: ispelare med en lysande kristall överst (kristallen ritas för sig, olitt, med lanternGlowGeo)
export function lanternGeo() {
  const P = [];
  P.push(shade(col(noisy(new THREE.CylinderGeometry(0.24, 0.3, 1.6, 6, 2), 0.025, 261), 0xbfe4fb), 262, 0.85, 1.2, 0xffffff).translate(0, 0.8, 0));
  P.push(shade(col(new THREE.CylinderGeometry(0.34, 0.3, 0.14, 6), 0xdff1ff), 263, 0.9, 1.1).translate(0, 1.66, 0));
  P.push(drift(0.5, 0.18, 0.5, 0, 0, 0, 264));
  return merge(P);
}
export function lanternGlowGeo() { const g = new THREE.OctahedronGeometry(0.26, 0); g.scale(1, 1.6, 1); g.translate(0, 2.05, 0); return g; }

// ---------- 8. isbjörnen (samma gränssnitt som moose(): { group, legs, head }, huvudet åt +x) ----------
export function polarBear() {
  const FU = 0xf6f2e6, F2 = 0xe6dfcd, F3 = 0xd6cfbd, NO = 0x22222a, SC1 = 0x2fb8a8, SC2 = 0x9a6cf0;
  const fur = (r, x, y, z, sx, sy, sz, c, seed) => shade(sph(r, 12, 9, x, y, z, c, sx, sy, sz), seed, 0.93, 1.04);
  const body = [
    fur(0.56, -0.08, 1.08, 0, 1.65, 0.98, 1.0, FU, 271),            // kropp
    fur(0.48, 0.5, 1.16, 0, 1.0, 1.06, 1.0, FU, 272),               // bogen
    fur(0.46, -0.6, 1.06, 0, 1.0, 1.0, 1.02, F2, 273),              // bakdelen
    sph(0.1, 6, 4, -1.02, 1.22, 0, F2),                             // svans
    rod(V(0.78, 1.26, 0), V(1.05, 1.34, 0), 0.3, FU, 10, 0.27),      // hals
  ];
  // halsduk i norrskensfärger (turkos och lila) med en flik
  body.push(ring(0.3, 0.08, V(0.92, 1.31, 0), V(1, 0.35, 0), SC1, 5, 14));
  for (let i = 0; i < 4; i++) body.push(box(0.1, 0.11, 0.16, 0.86 - i * 0.02, 1.18 - i * 0.11, 0.3, i % 2 ? SC2 : SC1, 0.15, 0, 0.1));
  const head = [
    fur(0.33, 0, 0, 0, 1.08, 0.95, 1.0, FU, 274),
    fur(0.19, 0.32, -0.08, 0, 1.3, 0.82, 0.9, F2, 275),             // nos
    sph(0.075, 7, 5, 0.56, -0.05, 0, NO, 1, 0.8, 1.1),               // nostipp
    sph(0.042, 6, 4, 0.2, 0.1, 0.15, NO), sph(0.042, 6, 4, 0.2, 0.1, -0.15, NO),
    box(0.1, 0.02, 0.02, 0.4, -0.15, 0, F3),                         // munnen
  ];
  for (const s of [-1, 1]) head.push(sph(0.1, 7, 5, -0.06, 0.27, s * 0.2, FU, 1, 1, 0.6), sph(0.055, 6, 4, -0.03, 0.28, s * 0.22, F3, 1, 1, 0.5));
  const leg = [cyl(0.22, 0.18, 0.46, 8, 0, -0.18, 0, FU), cyl(0.18, 0.17, 0.26, 8, 0, -0.52, 0, F2), sph(0.2, 8, 5, 0.07, -0.68, 0, F2, 1.3, 0.5, 1.1), sph(0.07, 5, 3, 0.24, -0.72, 0, F3, 1.2, 0.4, 2)];
  return beast({ body, head, leg, headAt: V(1.2, 1.4, 0), hipY: 0.78, hips: [[0.5, 0.3], [0.5, -0.3], [-0.6, 0.3], [-0.6, -0.3]] });
}

// ---------- 9. norrskenskulan: glödande julgranskula med norrskensband, gloria och gnistor som kretsar ----------
let orbTex, haloTex, sparkTex, ballMatOrb, capMatOrb;
function orbTexture() {
  if (orbTex) return orbTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), R = rng(301);
  const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#3a167a'); g.addColorStop(0.35, '#6a34c8'); g.addColorStop(0.62, '#1d93a0'); g.addColorStop(1, '#0d4a6a');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  // vågiga band (heltal vågor runt kulan, så att sömmen inte syns)
  for (const [y0, amp, colr, w, k] of [[40, 8, 'rgba(215,160,255,0.95)', 9, 3], [58, 10, 'rgba(110,255,180,0.95)', 15, 4], [72, 7, 'rgba(190,255,225,0.8)', 5, 4], [94, 8, 'rgba(90,235,255,0.75)', 9, 5]]) {
    x.strokeStyle = colr; x.lineWidth = w; x.lineCap = 'round'; x.beginPath();
    for (let i = 0; i <= 256; i += 4) { const y = y0 + Math.sin(i / 256 * Math.PI * 2 * k) * amp + Math.sin(i / 256 * Math.PI * 2 * (k + 5)) * amp * 0.3; i ? x.lineTo(i, y) : x.moveTo(i, y); }
    x.stroke();
  }
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${0.5 + R() * 0.5})`; const s = R() < 0.2 ? 3 : 2; x.fillRect(R() * 256, R() * 128, s, s); }
  orbTex = new THREE.CanvasTexture(c); orbTex.colorSpace = THREE.SRGBColorSpace; orbTex.wrapS = THREE.RepeatWrapping; orbTex.anisotropy = 4; return orbTex;
}
function haloTexture() {
  if (haloTex) return haloTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.15)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); haloTex = new THREE.CanvasTexture(c); return haloTex;
}
function sparkTexture() {
  if (sparkTex) return sparkTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 12); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  x.fillStyle = 'rgba(255,255,255,0.95)';
  for (const [w, h] of [[3, 30], [30, 3]]) { x.beginPath(); x.ellipse(32, 32, w, h, 0, 0, Math.PI * 2); x.fill(); }
  sparkTex = new THREE.CanvasTexture(c); return sparkTex;
}
const glowSprite = (tex, color, s, opacity) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.scale.setScalar(s); return m; };
// { group, ball, halos, ring }: world.js snurrar group/ring och pulserar halos. Kulans mitt i origo, radie 0.5.
export function orb() {
  const group = new THREE.Group();
  if (!ballMatOrb) {
    const t = orbTexture();
    ballMatOrb = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.16, metalness: 0.35 });
    capMatOrb = new THREE.MeshStandardMaterial({ color: 0xffd25a, emissive: 0x7a5410, emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.3 });
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), ballMatOrb); ball.rotation.z = 0.25; group.add(ball);
  const cap = new THREE.Mesh(merge([cyl(0.13, 0.15, 0.13, 12, 0, 0.53, 0, 0xffffff), cyl(0.15, 0.15, 0.03, 12, 0, 0.47, 0, 0xffffff), col(at(new THREE.TorusGeometry(0.085, 0.025, 6, 14), 0, 0.68, 0), 0xffffff)]), capMatOrb);
  ball.add(cap);
  const halos = [glowSprite(haloTexture(), 0x7dffc8, 2.3, 0.6), glowSprite(haloTexture(), 0xb07cff, 3.6, 0.42)];
  halos.forEach((h) => group.add(h));
  const ring = new THREE.Group(); ring.rotation.set(0.45, 0, 0.2); group.add(ring);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, s = glowSprite(sparkTexture(), i % 2 ? 0xd9b8ff : 0xb8ffe0, i % 3 ? 0.32 : 0.45, 0.95); s.position.set(Math.cos(a) * 0.92, 0, Math.sin(a) * 0.92); ring.add(s); }
  return { group, ball, halos, ring };
}
// gnistregn när kulan tas: { group, update(dt) -> lever fortfarande? }. Lägg group i scenen vid kulans läge.
export function orbBurst(C = [0x7dffc4, 0xc59bff, 0xffffff, 0x8fe6ff]) {
  const group = new THREE.Group(), parts = [];
  const flash = glowSprite(haloTexture(), C[2] === 0xffffff ? 0xd8ffee : C[2], 1.5, 1); group.add(flash);
  for (let i = 0; i < 22; i++) {
    const s = glowSprite(sparkTexture(), C[i % 4], 0.5 + Math.random() * 0.4, 1), d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 - 0.2, Math.random() - 0.5).normalize();
    group.add(s); parts.push({ s, v: d.multiplyScalar(4 + Math.random() * 4), k: s.scale.x });
  }
  let t = 0;
  return { group, update(dt) {
    t += dt; const f = Math.max(0, 1 - t / 0.9);
    flash.scale.setScalar(1.5 + t * 9); flash.material.opacity = Math.max(0, 1 - t * 3);
    for (const p of parts) { p.v.y -= 5 * dt; p.v.multiplyScalar(1 - dt * 1.5); p.s.position.addScaledVector(p.v, dt); p.s.material.opacity = f; p.s.scale.setScalar(p.k * (0.5 + f * 0.5)); p.s.material.rotation += dt * 4; }
    return t < 0.9;
  }, dispose() { group.traverse((o) => o.material?.dispose()); } };
}

// ---------- 10. Pepparkaksbergen (tema peppar, EXPANSION-3.md) ----------
const KAKA = 0xb8692f, KAKAD = 0x8a4a1f, GLAS = 0xfffaf4, GUMS = [0xff3b5c, 0x3fd27a, 0xffd13a, 0x9a5cff, 0xff8a2a, 0x3fb8ff];
// sockrat: ljusa prickar (socker) på en färg via facettskuggning mot vitt
const sugared = (geo, c, seed) => shade(col(geo, c), seed, 0.9, 1.35, 0xffffff);
// klubba: vit pinne och en tjock rund skiva med spiral av två färger, rosett vid skivan
function lollipop(R, H, cA, cB, seed) {
  const P = [cyl(0.07, 0.08, H, 6, 0, H / 2, 0, 0xfdfbf7)];
  const n = 5; for (let i = n; i >= 1; i--) P.push(cyl(R * i / n, R * i / n, 0.22 - i * 0.004, 18, 0, H + R * 0.95, 0, i % 2 ? cA : cB, Math.PI / 2));
  P.push(cyl(R * 1.02, R * 1.02, 0.16, 18, 0, H + R * 0.95, 0, 0xffffff, Math.PI / 2));
  P.push(sph(0.13, 6, 4, -0.12, H - 0.05, 0.03, 0xe2223a, 1.2, 0.7, 0.6), sph(0.13, 6, 4, 0.12, H - 0.05, 0.03, 0xe2223a, 1.2, 0.7, 0.6));
  return shade(merge(P), seed, 0.93, 1.08);
}
function klubbaGeo() {
  const P = [lollipop(0.62, 1.25, 0xff4f8b, 0xfff3fa, 401), xf([lollipop(0.36, 0.75, 0x3fd27a, 0xfffbe8, 403)], 0.55, 0, 0.25, 0, 0, -0.18)];
  P.push(drift(0.9, 0.16, 0.8, 0, 0, 0.05, 405));
  return merge(P);
}
// gelégodis: en hög sockrade geléknappar i alla färger
function geleGeo() {
  const P = [], R = rng(411);
  for (const [x, z, y, s] of [[0, 0, 0, 1], [-0.62, 0.18, 0, 0.8], [0.6, -0.12, 0, 0.85], [0.18, 0.55, 0, 0.7], [-0.25, -0.5, 0, 0.75], [-0.18, 0.05, 0.62, 0.72], [0.36, 0.2, 0.55, 0.6]]) {
    const c = GUMS[(R() * GUMS.length) | 0], g = new THREE.SphereGeometry(0.42 * s, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62); g.scale(1, 1.15, 1);
    P.push(at(sugared(noisy(g, 0.012, 412 + x * 10), c, 413 + z * 10), x, y, z));
  }
  P.push(drift(1.15, 0.14, 0.95, 0, 0, 0, 419));
  return merge(P);
}
// pepparkakshus: bruna väggar med glasyrkanter, vitt glasyrtak med istappar, gelégodis på nocken, gult ljus i fönstren
function pepparhusGeo() {
  const P = [], w = 2.2, d = 1.8, h = 1.3;
  P.push(shade(box(w, h, d, 0, h / 2, 0, KAKA), 421, 0.88, 1.06));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.push(box(0.08, h, 0.08, sx * w / 2, h / 2, sz * d / 2, GLAS));
  P.push(box(w + 0.06, 0.08, d + 0.06, 0, h, 0, GLAS), box(w + 0.06, 0.08, d + 0.06, 0, 0.04, 0, GLAS));
  // taket: två plattor av pepparkaka med tjock glasyr ovanpå
  const roof = (sd) => { const g = new THREE.BoxGeometry(w + 0.4, 0.14, d * 0.72); g.rotateX(sd * 0.72); g.translate(0, h + 0.47, sd * d * 0.26); return g; };
  for (const sd of [-1, 1]) { P.push(shade(col(roof(sd), KAKAD), 422 + sd, 0.9, 1.05)); const s = roof(sd); s.translate(0, 0.07, 0); s.scale(1.0, 1, 1); P.push(sugared(noisy(s, 0.02, 424 + sd), GLAS, 425 + sd)); }
  P.push(col(at(prism(d * 1.0, 0.86, 0.12), 0, h, w / 2 - 0.04, 0, Math.PI / 2, 0), KAKA), col(at(prism(d * 1.0, 0.86, 0.12), 0, h, -w / 2 + 0.04, 0, Math.PI / 2, 0), KAKA));
  for (let i = 0; i < 7; i++) P.push(sph(0.1, 7, 5, -w / 2 + 0.2 + i * (w - 0.4) / 6, h + 0.95, 0, GUMS[i % GUMS.length], 1, 0.9, 1));
  for (const sd of [-1, 1]) for (let i = 0; i < 9; i++) P.push(cone(0.035, 0.12 + (i % 3) * 0.05, 4, -w / 2 - 0.1 + i * (w + 0.2) / 8, h - 0.02, sd * (d / 2 + 0.22), GLAS, Math.PI));
  // dörr och fönster mot +z
  P.push(box(0.5, 0.8, 0.04, 0, 0.42, d / 2 + 0.02, 0xd8283b), sph(0.04, 6, 4, 0.15, 0.42, d / 2 + 0.05, GO));
  for (const sx of [-1, 1]) { P.push(box(0.44, 0.4, 0.04, sx * 0.72, 0.8, d / 2 + 0.02, 0xffd36b)); P.push(box(0.5, 0.05, 0.05, sx * 0.72, 0.8, d / 2 + 0.04, GLAS), box(0.05, 0.46, 0.05, sx * 0.72, 0.8, d / 2 + 0.04, GLAS)); }
  // polkagrisar vid dörren och en skorsten
  for (const sx of [-1, 1]) { P.push(cyl(0.06, 0.06, 0.9, 6, sx * 0.42, 0.45, d / 2 + 0.25, 0xfdfbf7)); for (let k = 0; k < 4; k++) P.push(cyl(0.065, 0.065, 0.07, 6, sx * 0.42, 0.15 + k * 0.22, d / 2 + 0.25, 0xe2223a)); }
  P.push(box(0.3, 0.6, 0.3, 0.6, h + 0.75, -0.25, KAKAD), box(0.36, 0.1, 0.36, 0.6, h + 1.08, -0.25, GLAS));
  P.push(drift(1.6, 0.18, 1.4, 0, 0, 0.1, 429));
  return merge(P);
}
// polkastänger: tre randiga karamellstänger med krok, i olika höjd
function candyPole(hgt, x, z, ry, seed) {
  const P = []; const n = Math.round(hgt / 0.2);
  for (let i = 0; i < n; i++) P.push(cyl(0.11, 0.11, 0.2, 8, 0, 0.1 + i * 0.2, 0, i % 2 ? 0xe2223a : 0xfdfbf7));
  // kroken: halvcirkel ovanpå, med en kula i varje led så att den ser hel ut
  const hook = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; hook.push(V(-(1 - Math.cos(a)) * 0.22, hgt + Math.sin(a) * 0.22, 0)); }
  for (let i = 0; i < 8; i++) { const c = i % 2 ? 0xe2223a : 0xfdfbf7; P.push(rod(hook[i], hook[i + 1], 0.11, c, 8), sph(0.11, 8, 6, hook[i + 1].x, hook[i + 1].y, 0, c)); }
  return xf([shade(merge(P), seed, 0.94, 1.12)], x, 0, z, 0, ry, 0);
}
function polkastangGeo() {
  const P = [candyPole(2.4, 0, 0, 0.3, 431), candyPole(1.8, -0.45, 0.3, 2.2, 433), candyPole(1.4, 0.42, 0.2, 4.1, 435)];
  P.push(drift(0.85, 0.16, 0.75, 0, 0, 0, 437));
  return merge(P);
}
export const PEP_OBST = { klubba: klubbaGeo, gele: geleGeo, pepparhus: pepparhusGeo, polkastang: polkastangGeo };

// marsipangrisen som travar över banan (samma gränssnitt som moose(): { group, legs, head }, huvudet åt +x)
export function marzipanPig() {
  const PK = 0xffb6c8, PD = 0xf28aa6, CH = 0x3a2216, RD = 0xd8283b;
  const body = [
    shade(sph(0.5, 12, 9, 0, 0.82, 0, PK, 1.5, 1.0, 1.0), 441, 0.95, 1.05),
    sph(0.12, 6, 4, -0.78, 0.98, 0, PD, 1, 1, 1),                             // knorr
    ring(0.34, 0.05, V(0.55, 0.95, 0), V(1, 0.2, 0), RD, 5, 14),               // rosett runt halsen
    sph(0.1, 6, 4, 0.62, 0.98, 0.3, RD, 0.6, 1, 1.4), sph(0.1, 6, 4, 0.62, 0.98, -0.3, RD, 0.6, 1, 1.4),
  ];
  const head = [
    shade(sph(0.36, 10, 8, 0, 0, 0, PK, 1.0, 0.95, 1.0), 442, 0.95, 1.05),
    cyl(0.15, 0.16, 0.16, 12, 0.36, -0.06, 0, PD, 0, 0, Math.PI / 2),
    sph(0.035, 5, 4, 0.45, -0.03, 0.06, CH), sph(0.035, 5, 4, 0.45, -0.03, -0.06, CH),
    sph(0.05, 6, 4, 0.27, 0.1, 0.14, CH), sph(0.05, 6, 4, 0.27, 0.1, -0.14, CH),
    cone(0.11, 0.2, 6, 0.02, 0.32, 0.2, PK, -0.4, 0, 0.3), cone(0.11, 0.2, 6, 0.02, 0.32, -0.2, PK, 0.4, 0, 0.3),
  ];
  const leg = [cyl(0.11, 0.1, 0.36, 8, 0, -0.16, 0, PK), cyl(0.11, 0.11, 0.1, 8, 0, -0.38, 0, CH)];
  return beast({ body, head, leg, headAt: V(0.82, 1.0, 0), hipY: 0.46, hips: [[0.42, 0.24], [0.42, -0.24], [-0.45, 0.24], [-0.45, -0.24]] });
}

// guldhjärtat (samlingen i Pepparkaksbergen): ett glänsande pepparkakshjärta med glasyrkant, samma form som orb()
let heartMat, heartIce;
export function heart() {
  const group = new THREE.Group();
  if (!heartMat) {
    heartMat = new THREE.MeshStandardMaterial({ color: 0xffc23a, emissive: 0xb86a10, emissiveIntensity: 0.55, metalness: 0.55, roughness: 0.25 });
    heartIce = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd6ec, emissiveIntensity: 0.5, roughness: 0.3 });
  }
  const s = new THREE.Shape(); s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.15, -0.32, -0.55, -0.1, -0.55, 0.18); s.bezierCurveTo(-0.55, 0.46, -0.18, 0.56, 0, 0.32);
  s.bezierCurveTo(0.18, 0.56, 0.55, 0.46, 0.55, 0.18); s.bezierCurveTo(0.55, -0.1, 0.15, -0.32, 0, -0.5);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 }); geo.translate(0, 0, -0.09);
  const ball = new THREE.Mesh(geo, heartMat); group.add(ball);
  const pts = s.getSpacedPoints(48).map((p) => V(p.x * 0.8, p.y * 0.8 + 0.01, 0.17));
  const ice = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.03, 5, true), heartIce); ball.add(ice);
  const ice2 = ice.clone(); ice2.position.z = -0.34; ball.add(ice2);
  const halos = [glowSprite(haloTexture(), 0xffd36b, 2.3, 0.6), glowSprite(haloTexture(), 0xff8ac8, 3.6, 0.4)];
  halos.forEach((h) => group.add(h));
  const ringG = new THREE.Group(); ringG.rotation.set(0.45, 0, 0.2); group.add(ringG);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, sp = glowSprite(sparkTexture(), i % 2 ? 0xffe6a0 : 0xffb6e0, i % 3 ? 0.32 : 0.45, 0.95); sp.position.set(Math.cos(a) * 0.92, 0, Math.sin(a) * 0.92); ringG.add(sp); }
  return { group, ball, halos, ring: ringG };
}

// antal trianglar i en geometri eller ett objekt (för förhandsvisningen)
export function triCount(o) { if (o.isBufferGeometry) return tris(o); let n = 0; o.traverse((c) => { if (c.isMesh) n += tris(c.geometry); }); return n; }

// ---------- s5 Fjällvärlden: snökanon, flaggrad och guldmedaljen (samlingen) ----------
// snökanon: medar, en stolpe och ett stort fläkthus som blåser snö snett uppåt, gult med svart galler
function snokanonGeo() {
  const Y = 0xf2b632, Yd = 0xc98a1c, G = 0x5a6270, K = 0x2a2530, P = [];
  for (const x of [-0.55, 0.55]) P.push(box(0.12, 0.08, 1.6, x, 0.05, 0, G), box(0.1, 0.5, 0.1, x, 0.3, 0.25, G), box(0.1, 0.5, 0.1, x, 0.3, -0.25, G));
  P.push(box(1.2, 0.12, 0.7, 0, 0.55, 0, G), rod(V(0, 0.6, 0), V(0, 1.45, 0), 0.09, G));
  const tilt = -0.55;
  P.push(cyl(0.75, 0.75, 1.0, 14, 0, 1.75, 0, Y, Math.PI / 2 + tilt), cyl(0.78, 0.78, 0.12, 14, 0, 1.75 + Math.sin(-tilt) * 0.52, -Math.cos(-tilt) * 0.52, Yd, Math.PI / 2 + tilt));
  P.push(cyl(0.62, 0.62, 0.04, 14, 0, 1.75 + Math.sin(-tilt) * 0.56, -Math.cos(-tilt) * 0.56, K, Math.PI / 2 + tilt));
  for (let i = 0; i < 4; i++) P.push(box(1.24, 0.05, 0.05, 0, 1.75 + Math.sin(-tilt) * 0.6, -Math.cos(-tilt) * 0.6, WH, tilt, 0, i * Math.PI / 4));
  P.push(cone(0.3, 0.3, 10, 0, 1.75 - Math.sin(-tilt) * 0.62, Math.cos(-tilt) * 0.62, G, -Math.PI / 2 + tilt));
  P.push(drift(1.3, 0.22, 0.6, 0, 0, 0, 77));
  return merge(P);
}
// flaggrad: tre stänger med flaggor i blått, gult och rött över en snödriva
function flaggorGeo() {
  const P = [], C = [0x2f6fd6, 0xffcf3d, 0xe0303f];
  [-1.2, 0, 1.2].forEach((x, i) => {
    P.push(rod(V(x, 0, 0), V(x, 2.25, 0), 0.05, 0xe9eef5), sph(0.08, 6, 4, x, 2.28, 0, 0xffcf3d));
    P.push(box(0.04, 0.55, 0.85, x, 1.88, 0.45, C[i]), box(0.045, 0.12, 0.86, x, 1.88, 0.45, WH));
  });
  P.push(drift(1.9, 0.28, 0.6, 0, 0, 0, 91));
  return merge(P);
}
Object.assign(PEP_OBST, { snokanon: snokanonGeo, flaggor: flaggorGeo });
// guldmedaljen: guldskiva med präglad stjärna och blågult band, glimmar och snurrar som guldhjärtat
let medalMat, medalRib;
export function medal() {
  const group = new THREE.Group();
  if (!medalMat) {
    medalMat = new THREE.MeshStandardMaterial({ color: 0xffc23a, emissive: 0xb86a10, emissiveIntensity: 0.55, metalness: 0.6, roughness: 0.25 });
    medalRib = new THREE.MeshStandardMaterial({ color: 0x2f86e6, emissive: 0x123d7a, emissiveIntensity: 0.4, roughness: 0.5 });
  }
  const disc = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24); disc.rotateX(Math.PI / 2);
  const ball = new THREE.Mesh(disc, medalMat); group.add(ball);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 6, 28), medalMat); ball.add(rim);
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.12 : 0.28; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  for (const z of [0.065, -0.065]) { const sg = new THREE.Mesh(new THREE.ExtrudeGeometry(st, { depth: 0.03, bevelEnabled: false }), medalMat); sg.position.z = z > 0 ? z : z - 0.03; ball.add(sg); }
  for (const sd of [-1, 1]) { const rb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.03), medalRib); rb.position.set(sd * 0.16, 0.66, 0); rb.rotation.z = sd * 0.42; ball.add(rb); }
  const halos = [glowSprite(haloTexture(), 0xffd36b, 2.3, 0.6), glowSprite(haloTexture(), 0x8fd3ff, 3.6, 0.4)];
  halos.forEach((h) => group.add(h));
  const ringG = new THREE.Group(); ringG.rotation.set(0.45, 0, 0.2); group.add(ringG);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, sp = glowSprite(sparkTexture(), i % 2 ? 0xffe6a0 : 0xbfe3ff, i % 3 ? 0.32 : 0.45, 0.95); sp.position.set(Math.cos(a) * 0.92, 0, Math.sin(a) * 0.92); ringG.add(sp); }
  return { group, ball, halos, ring: ringG };
}
