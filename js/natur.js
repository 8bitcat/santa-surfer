// Omritningen (december 2026): naturen och byn. Klippor med snöhyllor, granar med snötunga grenar, timrade stugor,
// lyktor, snögubben, stenen, paketen och snövallarna. Allt är geometri med färg per hörn (MAT.vcol), så att det kan instansieras.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const rng = (s) => { let a = s >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
// färg per hörn: en färg, eller fn(y01, ny, slump) per triangel. Överst ljusare än nederst, så att formen syns.
export function col(g, c, lo = 0.86, hi = 1.06) {
  g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.computeBoundingBox(); const { min, max } = g.boundingBox, p = g.attributes.position, H = max.y - min.y || 1, a = new Float32Array(p.count * 3), cc = new THREE.Color(c), w = new THREE.Color(0xffffff), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const f = lo + (hi - lo) * (p.getY(i) - min.y) / H; t.copy(cc); if (f > 1) t.lerp(w, (f - 1) * 1.6); else t.multiplyScalar(f); a.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const merge = (P) => { const g = mergeGeometries(P.flat(9)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
const box = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => col(at(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz), c, 0.92, 1.04);
const sph = (r, w, h, x, y, z, c, sx = 1, sy = 1, sz = 1) => col(at(new THREE.SphereGeometry(r, w, h), x, y, z, 0, 0, 0, sx, sy, sz), c, 0.86, 1.08);
const cyl = (a, b, h, n, x, y, z, c, rx = 0, ry = 0, rz = 0) => col(at(new THREE.CylinderGeometry(a, b, h, n), x, y, z, rx, ry, rz), c);
const tor = (R, r, x, y, z, c, rx = 0, ry = 0, rz = 0, n = 18, arc = TAU) => col(at(new THREE.TorusGeometry(R, r, 6, n, arc), x, y, z, rx, ry, rz), c);
// låda med fasade kanter: fångar ljus i kanten i stället för att bli en platt ruta
export function bevel(w, h, d, b = 0.06) {
  const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y - b); s.lineTo(x, -y - b); s.lineTo(x + b, -y); s.lineTo(x + b, y); s.lineTo(x, y + b); s.lineTo(-x, y + b); s.lineTo(-x - b, y); s.lineTo(-x - b, -y); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: 0, bevelSegments: 1, steps: 1 });
  g.translate(0, 0, -(d - 2 * b) / 2); return g;
}
const SN = 0xffffff, SNS = 0xdbe9fb;

// snökudde: en rund, tung kupol med vågig kant som hänger ner. Används på klippor, tak och stolpar (och som glasyr).
export function snowCap(rx, rz, h, n = 14, seed = 1, drip = 0.35, c = SN, cs = SNS) {
  const R = rng(seed), rings = [[0, 1], [0.38, 0.93], [0.7, 0.72], [0.93, 0.36], [1.04, 0.0], [0.99, -0.22]], ph = R() * 9, pos = [], cl = [], A = new THREE.Color(c), B = new THREE.Color(cs), t = new THREE.Color();
  const v = rings.map(([r, y], k) => Array.from({ length: n }, (_, j) => { const a = j / n * TAU, w = 0.5 + 0.5 * Math.sin(a * 5 + ph) * Math.sin(a * 2 + ph * 2); return [Math.cos(a) * rx * r * (1 + 0.06 * Math.sin(a * 3 + ph)), y * h - (k > 3 ? w * drip * h * (k === 5 ? 1.5 : 0.7) : 0), Math.sin(a) * rz * r * (1 + 0.06 * Math.cos(a * 4 + ph))]; }));
  const T = (a, b, d, k) => { pos.push(...a, ...b, ...d); for (const q of [a, b, d]) { t.copy(B).lerp(A, clamp(q[1] / h * 1.3 + 0.45)); cl.push(t.r, t.g, t.b); } };
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < n; j++) { const q = (j + 1) % n; if (k) T(v[k][j], v[k][q], v[k + 1][j]); T(v[k][q], v[k + 1][q], v[k + 1][j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); return g;
}

// ---------- klippan: breda lager med hyllor, snö på varje hylla och en snömössa. Radie ≈ 1, höjd 0–1 (skalas i world.js) ----------
export const CLIFF = {
  jul: { c: [0xa07a62, 0xbb9274, 0xd0aa88, 0xad8568], snow: SN, sh: SNS },
  alp: { c: [0x6f7c94, 0x8b98ae, 0xa5b1c4, 0x5d6a82], snow: SN, sh: 0xd3e4fa },
  peppar: { c: [0x9a5425, 0xb8692f, 0xd08a4a, 0x7f421b], snow: 0xfffaf4, sh: 0xf8dcd2, icing: true },
  norr: { c: [0x3f74c0, 0x5d98dd, 0x8cc3f4, 0x3462a8], snow: 0xf2f7ff, sh: 0xbcd3f8 },
};
export function cliffGeo(seed = 1, pal = CLIFF.jul, o = {}) {
  const R = rng(seed), n = 11, steps = o.steps ?? 4, P = [], ph = R() * 9, spire = o.spire ?? 0;
  const lob = Array.from({ length: n }, (_, j) => 0.84 + 0.3 * R() + 0.1 * Math.sin(j / n * TAU * 2 + ph));
  const pos = [], cl = [], t = new THREE.Color(), t2 = new THREE.Color();
  const quad = (a, b, c, d, h, j) => { t.set(h).multiplyScalar(0.86 + 0.22 * R()); t2.copy(t).multiplyScalar(0.84); for (const [q, k] of [[a, t2], [b, t], [c, t2], [b, t], [d, t], [c, t2]]) { pos.push(...q); cl.push(k.r, k.g, k.b); } };
  let y = -0.35, rad = 1; const lean = [(R() - 0.5) * 0.3, (R() - 0.5) * 0.3], hs = Array.from({ length: steps }, () => 0.7 + R() * 0.6), sum = hs.reduce((a, b) => a + b, 0);
  const off = (yy) => [lean[0] * Math.max(0, yy), lean[1] * Math.max(0, yy)];
  for (let k = 0; k < steps; k++) {
    const h = hs[k] / sum * 1.35, r0 = rad, r1 = rad * (spire ? 0.86 : 0.93), mid = y + h * (0.4 + R() * 0.2), sub = [[y, r0], [mid, (r0 + r1) / 2 * (0.96 + R() * 0.12)], [y + h, r1]];
    const V = sub.map(([yy, rr], q) => { const [ox, oz] = off(yy); return lob.map((l, j) => { const a = j / n * TAU, w = l * rr * (0.95 + R() * 0.1); return [Math.cos(a) * w + ox, yy + (q === 2 ? 0 : (R() - 0.5) * 0.04), Math.sin(a) * w * 0.94 + oz]; }); });
    for (let q = 0; q < 2; q++) for (let j = 0; j < n; j++) { const i = (j + 1) % n; quad(V[q][j], V[q + 1][j], V[q][i], V[q + 1][i], pal.c[(k * 2 + q + (R() < 0.25 ? 1 : 0)) % 4], j); }
    y += h; const [ox, oz] = off(y), last = k === steps - 1, cap = snowCap(r1 * 1.06, r1 * 1.0, last ? 0.2 : 0.085, 13, seed * 7 + k, pal.icing ? 1.5 : 0.75, pal.snow, pal.sh); cap.translate(ox, y - 0.012, oz); P.push(cap);
    rad = r1 * (spire ? 0.62 + R() * 0.16 : 0.72 + R() * 0.16);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); P.push(g);
  return merge(P);
}
// alptoppen: brant tagg med åsar. Snö på det som lutar uppåt och i rännorna. Radie ≈ 1, höjd ≈ 1,75 (som förut)
export function peakGeo(seed = 7, pal = CLIFF.alp) {
  const R = rng(seed), P = [];
  const tagg = (x, z, r, H, sd) => {
    const n = 12, ys = [-0.1, 0.12, 0.3, 0.48, 0.66, 0.82, 0.93, 1], ph = R() * 9, pos = [], cl = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Color(), lx = (R() - 0.5) * 0.35 * r, lz = (R() - 0.5) * 0.35 * r;
    const V = ys.map((y, k) => Array.from({ length: n }, (_, j) => { const an = j / n * TAU + ph, as = j % 3 === 0 ? 1.2 : j % 3 === 1 ? 0.84 : 0.94, w = k === ys.length - 1 ? 0 : r * Math.pow(1 - Math.max(0, y), 0.8) * as * (0.88 + R() * 0.24); return [x + Math.cos(an) * w + lx * y, y * H + (k && k < 7 ? (R() - 0.5) * 0.07 * H : 0), z + Math.sin(an) * w + lz * y]; }));
    const T = (A, B, D, y) => {
      a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); b.set(D[0] - A[0], D[1] - A[1], D[2] - A[2]).cross(a).negate().normalize(); const ny = Math.abs(b.y), q = R();
      const snow = ny > 0.36 + q * 0.14 - y * 0.12 || y > 0.86; c.set(snow ? (q < 0.3 ? pal.sh : pal.snow) : pal.c[(q * 4) | 0]).multiplyScalar(snow ? 1 : 0.88 + y * 0.2);
      pos.push(...A, ...B, ...D); for (let i = 0; i < 3; i++) cl.push(c.r, c.g, c.b);
    };
    for (let k = 0; k < ys.length - 1; k++) for (let j = 0; j < n; j++) { const q = (j + 1) % n, y = (ys[k] + ys[k + 1]) / 2; T(V[k][j], V[k + 1][j], V[k][q], y); if (k < ys.length - 2) T(V[k][q], V[k + 1][j], V[k + 1][q], y); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); return g;
  };
  P.push(tagg(0, 0, 0.95, 1.75, 1), tagg(0.55, 0.3, 0.58, 1.12, 2), tagg(-0.55, -0.2, 0.55, 0.95, 3), tagg(0.05, 0.66, 0.46, 0.72, 4));
  return merge(P);
}
// snövall längs kanten: mjuk driva som lagts upp av pistmaskinen
export function bankGeo(seed = 3, c = SN, cs = 0xcfe2f8) { const g = snowCap(1, 1, 1, 12, seed, 0.1, c, cs); return g; }

// ---------- granen: fyra varv med hängande grenspetsar och snö som ligger på ----------
export function pineGeo(o = {}) {
  const { g1 = 0x1f6b45, g2 = 0x37935c, snow = SN, sh = 0xd2e4fa, bark = 0x6b4630, seed = 5, tiers = [[1.62, 1.35, 0.72], [1.32, 1.3, 1.5], [1.0, 1.2, 2.28], [0.66, 1.15, 3.0]], jul = false, far = false } = o;
  const R = rng(seed), P = [col(at(new THREE.CylinderGeometry(0.2, 0.28, 1.1, 7), 0, 0.45, 0), bark)], A = new THREE.Color(g1), B = new THREE.Color(g2), S = new THREE.Color(snow), D = new THREE.Color(sh), pos = [], cl = [], n = 12;
  const T = (a, b, c, ca, cb, cc) => { pos.push(...a, ...b, ...c); for (const k of [ca, cb, cc]) cl.push(k.r, k.g, k.b); };
  tiers.forEach(([r, h, y], i) => {
    const top = [0, y + h, 0], ph = i * 0.6 + R(), sista = i === tiers.length - 1;
    const rim = Array.from({ length: n }, (_, j) => { const a = j / n * TAU + ph, u = j % 2, w = r * (u ? 1.08 : 0.8) * (0.94 + R() * 0.12); return [Math.cos(a) * w, y - (u ? 0.2 : -0.02) - R() * 0.06, Math.sin(a) * w]; });
    const sn = rim.map((q, j) => { const f = (j % 2 ? 0.8 : 0.6) * (sista ? 1 : 0.94 + R() * 0.1); return [q[0] * f * 1.02, y + h * (1 - f) - (j % 2 ? 0.13 : 0.0) + 0.07, q[2] * f * 1.02]; });
    const inn = [0, y + h * 0.22, 0], dark = A.clone().multiplyScalar(0.62);
    for (let j = 0; j < n; j++) { const q = (j + 1) % n, L = j % 2 ? B : A.clone().lerp(B, 0.55); T(top, rim[q], rim[j], A, L, L); T(inn, rim[j], rim[q], dark, dark, dark); T([0, top[1] + 0.05, 0], sn[q], sn[j], S, D, D); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); P.push(g);
  if (jul) {                                               // julgran: kulor i varven och en stjärna
    const K = [0xe8334a, 0xffc94a, 0x3b8fe8, 0xffffff];
    tiers.forEach(([r, h, y], i) => { for (let k = 0; k < 6 - i; k++) { const a = k / (6 - i) * TAU + i * 0.9; P.push(col(at(far ? new THREE.TetrahedronGeometry(0.17, 0) : new THREE.IcosahedronGeometry(0.14, 0), Math.cos(a) * r * 0.88, y + 0.02, Math.sin(a) * r * 0.88), K[(k + i) % 4], 0.9, 1.25)); } });
    for (const ry of [0, PI / 2]) P.push(col(at(new THREE.OctahedronGeometry(0.3, 0), 0, 4.35, 0, 0, ry, 0, 1, 1.25, 0.45), 0xffd75a, 1, 1.3));
  }
  return merge(P);
}

// ---------- stugan: timrade väggar med vita knutar, tungt snötak, tända fönster och krans på dörren. Skorstenen står kvar på samma plats ----------
export function houseGeo(wall = 0xb5523b) {
  const P = [], W0 = new THREE.Color(wall), TR = 0xfff7ea, WD = 0x6b4026;
  P.push(box(4.3, 0.36, 3.9, 0, 0.1, 0, 0x8c8f9c));                       // stengrund
  for (let i = 0; i < 6; i++) { const c = W0.clone().multiplyScalar(i % 2 ? 1.05 : 0.9).getHex(); P.push(box(4.0, 0.42, 3.6, 0, 0.46 + i * 0.42, 0, c), box(4.1, 0.1, 3.7, 0, 0.29 + i * 0.42, 0, W0.clone().multiplyScalar(0.68).getHex())); }
  for (const x of [-2.02, 2.02]) for (const z of [-1.82, 1.82]) P.push(box(0.26, 2.6, 0.26, x, 1.5, z, TR));   // vita knutar
  // gavlarna mot fram- och baksidan (+z / -z), nocken längs z
  const gv = new THREE.Shape(); gv.moveTo(-2, 0); gv.lineTo(2, 0); gv.lineTo(0, 1.75); gv.closePath();
  P.push(col(at(new THREE.ExtrudeGeometry(gv, { depth: 3.6, bevelEnabled: false }), 0, 2.72, -1.8), W0.clone().multiplyScalar(0.92).getHex()));
  const an = Math.atan2(1.75, 2), L = Math.hypot(2, 1.75) + 0.55;
  for (const s of [-1, 1]) {
    const cx = s * 1.18, cy = 3.52; P.push(box(L, 0.16, 4.5, cx, cy, 0, WD, 0, 0, -s * an));
    const cap = bevel(L + 0.1, 0.36, 4.62, 0.15); P.push(col(at(cap, cx + s * 0.13, cy + 0.2, 0, 0, 0, -s * an), SN, 0.93, 1));
    for (let i = 0; i < 9; i++) P.push(sph(0.17, 7, 5, s * 2.44, 2.55 - (i % 3) * 0.05, -2.05 + i * 0.51, SN, 1, 0.9 + (i % 2) * 0.5, 1.35));   // snön buktar över takfoten
    for (const z of [2.28, -2.28]) P.push(box(L, 0.2, 0.1, cx, cy - 0.12, z, TR, 0, 0, -s * an));                                       // vindskivor
  }
  P.push(cyl(0.24, 0.24, 4.64, 8, 0, 4.72, 0, SN, PI / 2));
  // fönster och dörr på framsidan, ett fönster på varje sida
  const win = (x, y, z, ry) => [[1.0, 1.0, 0.1, 0, TR], [0.78, 0.78, 0.14, 0, 0xffcf5e], [0.09, 0.8, 0.18, 0, TR], [0.8, 0.09, 0.18, 0, TR]].map(([w, h, d, , c]) => at(box(w, h, d, 0, 0, 0, c), x, y, z, 0, ry)).concat([at(sph(0.12, 7, 4, 0, 0, 0, SN, 4.4, 0.9, 1.2), x, y - 0.5, z + (ry ? 0 : 0.1), 0, ry)]);
  P.push(win(-1.2, 1.6, 1.84, 0), win(1.2, 1.6, 1.84, 0), win(-2.04, 1.6, 0, PI / 2), win(2.04, 1.6, 0, PI / 2));
  P.push(box(1.0, 1.95, 0.12, 0, 1.2, 1.84, TR), box(0.8, 1.8, 0.16, 0, 1.14, 1.86, 0x2f7a52), tor(0.22, 0.075, 0, 1.55, 1.98, 0x2f9a56), sph(0.06, 6, 4, 0, 1.33, 2.04, 0xe8334a), sph(0.05, 6, 4, 0.28, 1.05, 1.97, 0xffc94a));
  P.push(cyl(0.34, 0.34, 0.1, 12, 0, 3.45, 1.84, TR, PI / 2), cyl(0.25, 0.25, 0.14, 12, 0, 3.45, 1.85, 0xffcf5e, PI / 2));
  // ljusslinga längs gaveln
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6; P.push(col(at(new THREE.IcosahedronGeometry(0.085, 0), s * 2.15 * (1 - f), 2.62 + 1.88 * f - 0.12, 2.38), [0xff5a5a, 0xffd34a, 0x5ad67a, 0x5ab4ff][i % 4], 1.05, 1.3)); }
  P.push(box(0.62, 1.5, 0.62, 1.1, 3.95, 0.4, 0x8f4a3a), box(0.74, 0.16, 0.74, 1.1, 4.66, 0.4, 0x6f362a), at(snowCap(0.42, 0.42, 0.2, 10, 3), 1.1, 4.74, 0.4));
  const drv = snowCap(2.9, 2.6, 0.5, 14, 9); drv.translate(0, -0.05, 0.1); P.push(drv);
  return merge(P);
}

// ---------- lyktan: svängd smidesstolpe med rött band och en lykta med snömössa. Glaset ritas för sig (lampGlowGeo, lyser) ----------
export function lampGeo({ far = false } = {}) {
  const P = [], K = 0x2b3350, G = 0xffc94a;
  if (far) return merge([cyl(0.09, 0.2, 2.8, 5, 0, 1.45, 0, K), box(0.3, 0.24, 0.1, 0, 2.12, 0.1, 0xe0303f), at(snowCap(0.42, 0.42, 0.34, 6, 4, 0.5), 0, 3.5, 0)]);
  P.push(cyl(0.2, 0.3, 0.26, 8, 0, 0.13, 0, K), cyl(0.065, 0.09, 2.7, 7, 0, 1.5, 0, K), sph(0.12, 8, 6, 0, 0.42, 0, G), sph(0.1, 8, 6, 0, 2.5, 0, G));
  for (const s of [-1, 1]) P.push(tor(0.17, 0.035, s * 0.2, 2.62, 0, K, 0, 0, s > 0 ? PI : 0, 10, PI));
  P.push(tor(0.13, 0.05, -0.1, 2.12, 0.1, 0xe0303f, 0, 0, 0.6, 8), tor(0.13, 0.05, 0.1, 2.12, 0.1, 0xe0303f, 0, 0, -0.6, 10));   // rosett
  P.push(cyl(0.3, 0.22, 0.12, 6, 0, 2.86, 0, K)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P.push(cyl(0.025, 0.025, 0.52, 4, Math.cos(a) * 0.27, 3.16, Math.sin(a) * 0.27, K)); }
  P.push(col(at(new THREE.ConeGeometry(0.42, 0.3, 6), 0, 3.55, 0), K), at(snowCap(0.4, 0.4, 0.26, 10, 4, 0.5), 0, 3.55, 0));
  P.push(at(snowCap(0.55, 0.5, 0.22, 10, 5), 0, -0.02, 0));
  return merge(P);
}
export function lampGlowGeo() { return at(new THREE.CylinderGeometry(0.24, 0.2, 0.46, 6), 0, 3.15, 0); }

// ---------- snögubben: tre mjuka kulor, halsduk som fladdrar, kolknappar, kvistarmar och hög hatt med järnek ----------
export function snowmanGeo() {
  const P = [], K = 0x2a2c3a, RD = 0xe0303f, WD = 0x6b4630;
  P.push(sph(0.68, 16, 12, 0, 0.56, 0, SN, 1.06, 0.94, 1), sph(0.49, 16, 12, 0, 1.36, 0, SN), sph(0.36, 16, 12, 0, 2.0, 0, SN));
  P.push(at(snowCap(0.95, 0.9, 0.2, 12, 6), 0, -0.02, 0));
  P.push(tor(0.33, 0.1, 0, 1.72, 0, RD, PI / 2), box(0.2, 0.6, 0.09, 0.24, 1.42, 0.36, RD, -0.25, 0.3, 0.12), box(0.21, 0.09, 0.1, 0.27, 1.22, 0.43, SN, -0.25, 0.3, 0.12), box(0.21, 0.09, 0.1, 0.21, 1.6, 0.34, SN, -0.25, 0.3, 0.12));
  P.push(col(at(new THREE.ConeGeometry(0.085, 0.5, 8), 0, 1.98, 0.55, PI / 2), 0xff8a2a, 0.9, 1.1));
  for (const x of [-0.13, 0.13]) P.push(sph(0.055, 8, 6, x, 2.1, 0.31, K), sph(0.018, 5, 4, x + 0.02, 2.12, 0.36, SN), sph(0.06, 7, 5, x * 1.75, 1.95, 0.28, 0xffb3bf, 1, 0.7, 0.4));
  for (let i = 0; i < 5; i++) { const a = PI * (1.22 + i * 0.14); P.push(sph(0.03, 6, 4, Math.cos(a) * 0.15, 1.92 + Math.sin(a) * 0.1, 0.335 - Math.abs(i - 2) * 0.012, K)); }
  for (const [y, z] of [[1.5, 0.47], [1.3, 0.485], [0.8, 0.65]]) P.push(sph(0.055, 7, 5, 0, y, z, K));
  for (const s of [-1, 1]) P.push(cyl(0.03, 0.045, 0.95, 5, s * 0.82, 1.62, 0, WD, 0, 0, -s * 1.05), cyl(0.02, 0.026, 0.26, 4, s * 1.24, 1.93, 0, WD, 0, 0, -s * 0.4), cyl(0.02, 0.026, 0.22, 4, s * 1.12, 1.9, 0.06, WD, 0.5, 0, s * 0.2));
  P.push(cyl(0.42, 0.42, 0.06, 18, 0, 2.27, 0, K, 0, 0, -0.1), cyl(0.27, 0.25, 0.46, 16, 0.02, 2.5, 0, K, 0, 0, -0.1), cyl(0.268, 0.268, 0.1, 16, 0.0, 2.36, 0, RD, 0, 0, -0.1), at(snowCap(0.27, 0.27, 0.1, 10, 7, 0.6), 0.045, 2.72, 0, 0, 0, -0.1));
  for (const s of [-1, 1]) P.push(sph(0.09, 6, 4, 0.12 + s * 0.08, 2.38, 0.25, 0x2f9a56, 1.3, 0.6, 0.4)); P.push(sph(0.045, 6, 4, 0.12, 2.4, 0.29, RD));
  return merge(P);
}
export function rockGeo() {
  const g = cliffGeo(21, { ...CLIFF.alp, c: [0x7b879e, 0x929eb4, 0xa8b3c6, 0x6b778f] }, { steps: 2 }); g.scale(1.05, 1.0, 0.95); g.translate(0, 0.12, 0); return merge([g, at(snowCap(1.35, 1.25, 0.24, 12, 8), 0, -0.03, 0)]);
}

// ---------- paketet: fasad låda med lock, band och en fluffig rosett (instansfärg: låda och band var för sig) ----------
const bare = (g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; };
export function giftGeo() { return mergeGeometries([bare(at(bevel(0.74, 0.58, 0.74, 0.05), 0, -0.08, 0)), bare(at(bevel(0.82, 0.2, 0.82, 0.05), 0, 0.28, 0))]); }
export function ribbonGeo() {
  const P = [at(new THREE.BoxGeometry(0.77, 0.6, 0.17), 0, -0.08, 0), at(new THREE.BoxGeometry(0.17, 0.6, 0.77), 0, -0.08, 0), at(new THREE.BoxGeometry(0.85, 0.22, 0.18), 0, 0.285, 0), at(new THREE.BoxGeometry(0.18, 0.22, 0.85), 0, 0.285, 0)];
  for (const [ry, s] of [[0.4, 1], [0.4 + PI, 1], [1.95, 0.8], [1.95 + PI, 0.8]]) { const g = new THREE.TorusGeometry(0.13, 0.055, 5, 9); g.scale(1.25 * s, 0.85 * s, 1.5); g.translate(0.17 * s, 0, 0); at(g, 0, 0, 0, 0, 0, 0.45); P.push(at(g, 0, 0.44, 0, 0, ry, 0)); }
  P.push(at(new THREE.SphereGeometry(0.085, 6, 4), 0, 0.46, 0));
  return mergeGeometries(P.map(bare));
}
