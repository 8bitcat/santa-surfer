// Rivalerna på banorna: tolv egna figurer som åker släde precis som tomten – åtta julfigurer i Tomteland och
// fyra i Norrskensglaciären (Isbjörnen, Snöugglan, Norrskensälvan och bossen Frostjätten, se EXPANSION.md E2).
// rider(id, tier) ger samma form som santa() i models.js, så spelet kan använda dem om vartannat.
// Ramen är tomtens: framåt är -z, sitsen runt y≈0.52, axlarna y≈1.18, huvudet y≈1.66 (före figurens skala).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { sledModel } from './sleds.js';
import { furSurface } from './look.js';

// coat/trim fungerar som SUITS i models.js (prick i framstegsfältet m.m.), sled = släden färg.
// play = förslag på spelstil (1 = som tomten) för den som kopplar in botarna; används inte här.
export const CHARS = [
  { id: 'grums', name: { sv: 'Grumsen', en: 'Grumble' }, coat: 0x4f6d2c, trim: 0x7b5030, sled: 0x5e3a22, scale: 1.0,
    line: { sv: 'Hatar julen och knuffar alla', en: 'Hates Christmas, shoves everyone' },
    play: { weight: 1.15, accel: 0.95, top: 1.0, steer: 0.95, tackle: 1.6, tricks: 0.6, risk: 1.1 } },
  { id: 'pepparkaka', name: { sv: 'Pepparkakan', en: 'Gingerbread' }, coat: 0xc77b3a, trim: 0xfffaf2, sled: 0xe8334a, scale: 0.84,
    line: { sv: 'Liten, lätt och snabb – studsar iväg', en: 'Small, light and quick – bounces off' },
    play: { weight: 0.7, accel: 1.2, top: 0.97, steer: 1.15, tackle: 0.5, tricks: 1.2, risk: 1.0 } },
  { id: 'klumpen', name: { sv: 'Klumpen', en: 'Lumpy' }, coat: 0xf4f8ff, trim: 0xd8283b, sled: 0x2f6fd6, scale: 1.1,
    line: { sv: 'Tung och trög men går inte att stoppa', en: 'Heavy and slow to start, but unstoppable' },
    play: { weight: 1.6, accel: 0.75, top: 1.08, steer: 0.8, tackle: 1.3, tricks: 0.5, risk: 0.8 } },
  { id: 'nisse', name: { sv: 'Nissen', en: 'Tomte' }, coat: 0x8e949c, trim: 0xd32a36, sled: 0x8b4b2b, scale: 0.8,
    line: { sv: 'Smyger fram och tar alla paket', en: 'Sneaks along and grabs every gift' },
    play: { weight: 0.75, accel: 1.05, top: 0.98, steer: 1.1, tackle: 0.7, tricks: 0.9, risk: 0.9, coins: 1.4 } },
  { id: 'krampus', name: { sv: 'Krampus', en: 'Krampus' }, coat: 0x4b2f22, trim: 0xffc94a, sled: 0x3a2a3a, scale: 1.0,
    line: { sv: 'Vild och busig – jagar ledaren', en: 'Wild and naughty – hunts the leader' },
    play: { weight: 1.2, accel: 1.05, top: 1.02, steer: 1.0, tackle: 1.4, tricks: 1.3, risk: 1.4 } },
  { id: 'frost', name: { sv: 'Isdrottningen', en: 'Ice Queen' }, coat: 0x8fd3f5, trim: 0xf3f8ff, sled: 0x9fe3ff, scale: 0.95,
    line: { sv: 'Glider perfekt i varje kurva', en: 'Carves every turn perfectly' },
    play: { weight: 0.9, accel: 1.0, top: 1.06, steer: 1.2, tackle: 0.6, tricks: 1.1, risk: 0.7 } },
  { id: 'mor', name: { sv: 'Tomtemor', en: 'Mother Christmas' }, coat: 0xc9223a, trim: 0x2f8a52, sled: 0x2a8a4a, scale: 0.95,
    line: { sv: 'Snäll och jämn – knuffar aldrig', en: 'Kind and steady – never shoves' },
    play: { weight: 1.0, accel: 1.0, top: 1.0, steer: 1.0, tackle: 0.2, tricks: 0.8, risk: 0.6, boost: 1.3 } },
  { id: 'knackare', name: { sv: 'Nötknäpparen', en: 'Nutcracker' }, coat: 0xc61f2e, trim: 0xffc94a, sled: 0x2a4ea6, scale: 1.0,
    line: { sv: 'Stel och rak – kör rakt fram', en: 'Stiff and straight – never swerves' },
    play: { weight: 1.25, accel: 0.95, top: 1.04, steer: 0.75, tackle: 1.2, tricks: 0.4, risk: 0.7 } },
  // Norrskensglaciären (w: 2 i cast.js)
  { id: 'isbjorn', name: { sv: 'Isbjörnen', en: 'Polar Bear' }, coat: 0xf2f4f8, trim: 0x2e7dd1, sled: 0x1f5fa8, scale: 1.12,
    line: { sv: 'Tung och lurvig – går inte att tackla', en: 'Big and fluffy – impossible to tackle' },
    play: { weight: 2.1, accel: 0.72, top: 1.06, steer: 0.8, tackle: 1.4, tricks: 0.4, risk: 0.8 } },
  { id: 'uggla', name: { sv: 'Snöugglan', en: 'Snowy Owl' }, coat: 0xe9eef5, trim: 0xffc23a, sled: 0x4a5d8a, scale: 0.9,
    line: { sv: 'Lätt som en fjäder – svävar längst av alla', en: 'Light as a feather – glides the furthest' },
    play: { weight: 0.75, accel: 1.0, top: 1.0, steer: 1.05, tackle: 0.5, tricks: 1.0, risk: 0.8, glide: 1.6 } },
  { id: 'alva', name: { sv: 'Norrskensälvan', en: 'Aurora Sprite' }, coat: 0x3dffb0, trim: 0xa86bff, sled: 0x5a2ea6, scale: 0.78,
    line: { sv: 'Kvick på isen och gör volter i luften', en: 'Zips over ice and flips through the air' },
    play: { weight: 0.65, accel: 1.15, top: 1.03, steer: 1.2, tackle: 0.4, tricks: 1.4, risk: 1.1 } },
  { id: 'frostjatte', name: { sv: 'Frostjätten', en: 'Frost Giant' }, coat: 0x7fb8e6, trim: 0xdff4ff, sled: 0x2b4a78, scale: 1.2,
    line: { sv: 'Bossen – stor, tung och blockerar bakifrån', en: 'The boss – huge, heavy, blocks from behind' },
    play: { weight: 1.9, accel: 0.85, top: 1.08, steer: 0.85, tackle: 1.5, tricks: 0.5, risk: 0.9 } },
  // Pepparkaksbergen (w: 3 i cast.js)
  { id: 'marsipan', name: { sv: 'Marsipangrisen', en: 'Marzipan Pig' }, coat: 0xffb6c8, trim: 0xd8283b, sled: 0x5fb85a, scale: 1.05,
    line: { sv: 'Rund och tung – går inte att tackla', en: 'Round and heavy – impossible to tackle' }, play: { weight: 2.0 } },
  { id: 'polkagris', name: { sv: 'Polkagrisen', en: 'Candy Cane' }, coat: 0xfdfbf7, trim: 0xe2223a, sled: 0xe2223a, scale: 0.92,
    line: { sv: 'Snabb och spänstig – volter i varje hopp', en: 'Fast and springy – flips on every jump' }, play: { weight: 0.8 } },
  { id: 'sockerfe', name: { sv: 'Sockerfén', en: 'Sugar Fairy' }, coat: 0xff9ccf, trim: 0xfff0a8, sled: 0xff5aa0, scale: 0.82,
    line: { sv: 'Svävar som sockervadd', en: 'Floats like cotton candy' }, play: { weight: 0.7 } },
  { id: 'kakkung', name: { sv: 'Pepparkakskungen', en: 'Gingerbread King' }, coat: 0xb8692f, trim: 0xc81e3a, sled: 0xffc94a, scale: 1.2,
    line: { sv: 'Bossen – stor, tung och elak', en: 'The boss – big, heavy and mean' }, play: { weight: 2.2 } },  // Fjällvärlden (w: 4 i cast.js)
  { id: 'rav', name: { sv: 'Räven Rask', en: 'Rask the Fox' }, coat: 0xf07a26, trim: 0xfbf6ee, sled: 0x2f6fd6, scale: 0.86,
    line: { sv: 'Kvick och listig – tar innersvängen', en: 'Quick and cunning – takes the inside line' }, play: { weight: 0.8 } },
  { id: 'jarv', name: { sv: 'Järven', en: 'The Wolverine' }, coat: 0x4a2f22, trim: 0xc9a06a, sled: 0xe0303f, scale: 0.95,
    line: { sv: 'Liten men tuff – tacklar allt som rör sig', en: 'Small but tough – tackles anything that moves' }, play: { weight: 1.4 } },
  { id: 'stenbock', name: { sv: 'Stenbocken', en: 'The Ibex' }, coat: 0x9a8268, trim: 0xffcf3d, sled: 0x2f86e6, scale: 0.95,
    line: { sv: 'Hoppar högst och gör volter i varje hopp', en: 'Jumps highest and flips on every jump' }, play: { weight: 0.9 } },
  { id: 'myskoxe', name: { sv: 'Myskoxen', en: 'The Musk Ox' }, coat: 0x3a2a20, trim: 0xe8dcc4, sled: 0xffc94a, scale: 1.2,
    line: { sv: 'Bossen – enorm, lurvig och blockerar bakifrån', en: 'The boss – huge, shaggy, blocks from behind' }, play: { weight: 2.3 } },
];
const BY = Object.fromEntries(CHARS.map((c) => [c.id, c]));

// ---------- hjälpare ----------
const MATS = new Map();
// leksaksstil som tomten: mjuk blank yta. Materialen delas mellan alla åkare (färre shaderbyten).
function gl(c, o = {}) {
  const k = c + JSON.stringify(o); let m = MATS.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, ...o }); MATS.set(k, m); }
  return m;
}
const FURS = new Map();
const furM = (c) => { if (!FURS.has(c)) FURS.set(c, furSurface(new THREE.MeshStandardMaterial({ color: c, roughness: 0.92 }), 1.2)); return FURS.get(c); };   // mjuk päls med strån (look.js)
const glowM = (c, i = 1) => gl(c, { emissive: c, emissiveIntensity: i, roughness: 0.3 });
const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function M(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; return m;
}
const grp = (parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); parent.add(g); return g; };
const sph = (r, w = 16, h = 12, ...a) => new THREE.SphereGeometry(r, w, h, ...a);
const cap = (r, l, w = 10) => new THREE.CapsuleGeometry(r, l, 4, w);
const cyl = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);
const tor = (R, r, rs = 6, ts = 20, arc = PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc);
const tube = (pts, r, seg = 16, rad = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), closed), seg, r, rad, closed);

// knölig/lurvig yta: varje hörn flyttas radiellt efter en funktion av läget (hörn i samma läge följs åt)
function lumpy(geo, amt, seed = 1, f = 9) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const l = v.length(); if (l < 1e-6) continue;
    const n = Math.sin(v.x * f + seed) * Math.sin(v.y * f * 1.3 + seed * 1.7) * Math.sin(v.z * f * 0.9 + seed * 2.3) + 0.6 * Math.sin((v.x + v.y - v.z) * f * 2.1 + seed);
    v.setLength(l + amt * n); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); return geo;
}
const shag = (r, amt, seed, d = 2) => { const g = new THREE.IcosahedronGeometry(r, d + 2); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return lumpy(mergeVertices(g, 1e-4), amt, seed, 7 / r); };
// böj en geometri (bas i y=0, höjd H) bakåt mot +z, totalt `ang` radianer
function bend(geo, ang, H) {
  const p = geo.attributes.position, R = H / ang;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = ang * y / H, r = R - z;
    p.setXYZ(i, x, r * Math.sin(th), R - r * Math.cos(th));
  }
  geo.computeVertexNormals(); return geo;
}
// vågig glasyr: sluten slinga runt en ellips (rx, ry i xy-planet) som sicksackar ±amp längs z
function zigzag(rx, ry, amp, r, n = 22, seg = 88, outline = null) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * PI * 2, [x, y] = outline ? outline(a) : [Math.cos(a) * rx, Math.sin(a) * ry]; pts.push(V3(x, y, i % 2 ? amp : -amp)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5), seg, r, 4, true);
}
// slår ihop alla fasta delar med samma material i varje grupp (grupperna själva – armar, huvud, hatt – får röra sig)
function bakeTree(root) {
  const groups = []; root.traverse((o) => { if (!o.isMesh) groups.push(o); });
  for (const g of groups) {
    const by = new Map();
    for (const c of g.children) if (c.isMesh && !c.userData.keep) { const k = c.material.uuid; if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
    for (const list of by.values()) {
      if (list.length < 2) continue;
      const geos = list.map((m) => { m.updateMatrix(); const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const a of Object.keys(q.attributes)) if (a !== 'position' && a !== 'normal') q.deleteAttribute(a); return q.applyMatrix4(m.matrix); });
      const mesh = new THREE.Mesh(mergeGeometries(geos), list[0].material); mesh.castShadow = list.some((m) => m.castShadow);
      for (const m of list) { g.remove(m); m.geometry.dispose(); }
      g.add(mesh);
    }
  }
}
// armar som tomtens: grupp i axeln, armen hänger längs -y; spelet sätter rotation.z (arms[0] = vänster, -x)
function armPair(g, build, o = {}) {
  const { x = 0.4, y = 1.18, z = 0.08, rx = -0.45, spread = 0.35 } = o, arms = [];
  for (const sx of [-1, 1]) { const a = grp(g, sx * x, y, z, rx, 0, sx * spread); build(a, sx); arms.push(a); }
  return arms;
}
function legPair(g, leg, foot, o = {}) {
  const { x = 0.18, r = 0.13, y = 0.66, len = 0.4, fr = 0.15, fs = [1, 1.05, 1.35], fz = -0.74 } = o;
  for (const sx of [-x, x]) {
    if (leg) g.add(M(cap(r, len, 12).rotateX(PI / 2), leg, sx, y, -0.42));
    if (foot) g.add(M(sph(fr, 12, 9), foot, sx, y + 0.02, fz, ...fs));
  }
}
// ögon: vitt + pupill + glans
function eyes(h, x, y, z, r, iris, o = {}) {
  const { white = gl(0xfbfaf6, { roughness: 0.25 }), pr = r * 0.6, look = 0 } = o;
  for (const sx of [-1, 1]) {
    h.add(M(sph(r, 12, 9), white, sx * x, y, z, 1, 1.1, 0.6));
    h.add(M(sph(pr, 10, 8), iris, sx * x + look, y - r * 0.1, z - r * 0.45, 1, 1.1, 0.6));
    h.add(M(sph(pr * 0.32, 6, 4), gl(0xffffff, { roughness: 0.1 }), sx * x + pr * 0.35, y + pr * 0.35, z - r * 0.72));
  }
}
const smile = (r, t, arc = PI) => tor(r, t, 6, 12, arc).rotateZ(PI + (PI - arc) / 2);  // ∪
const frown = (r, t, arc = PI) => tor(r, t, 6, 12, arc).rotateZ((PI - arc) / 2);       // ∩
function holly(g, x, y, z, ry = 0, s = 1) {
  const h = grp(g, x, y, z, 0, ry, 0); h.scale.setScalar(s);
  const leaf = gl(0x2a8a3e, { roughness: 0.35 }), berry = gl(0xe0213a, { roughness: 0.2 });
  h.add(M(sph(0.07, 8, 6), leaf, -0.06, 0.02, 0, 1.5, 0.25, 0.65, 0, 0, 0.5));
  h.add(M(sph(0.07, 8, 6), leaf, 0.06, 0.03, 0.01, 1.5, 0.25, 0.65, 0, 0, -0.6));
  for (const [bx, by] of [[-0.02, 0.04], [0.025, 0.05], [0, 0.085]]) h.add(M(sph(0.032, 8, 6), berry, bx, by, -0.02));
  return h;
}
// platt band längs en kurva (norrskensband, hårslingor): bredden w smalnar till w·end, side = ungefärlig breddriktning, twist = vridning (rad)
function ribbon(pts, w, o = {}) {
  const { seg = 20, side = [1, 0, 0], end = 0.25, twist = 0 } = o;
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), S = V3(...side).normalize(), pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = curve.getPoint(u), tg = curve.getTangent(u);
    const b = S.clone().addScaledVector(tg, -S.dot(tg)).normalize().applyAxisAngle(tg, twist * u), h = w * (1 + (end - 1) * u) / 2;
    pos.push(p.x - b.x * h, p.y - b.y * h, p.z - b.z * h, p.x + b.x * h, p.y + b.y * h, p.z + b.z * h);
    if (i < seg) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
}
// femuddig stjärna (platt, tjocklek d) i xy-planet
function star(r, d, n = 5, inner = 0.45) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const a = PI / 2 + i * PI / n, rr = i % 2 ? r * inner : r; if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
}
// fläckar som ligger platt mot en ellips (mitt c, radier R): [a runt y där 0 = bakåt (+z), e höjdvinkel, s storlek]
function flecks(parent, list, mat, c, R, size, sq = [1.7, 0.75, 0.3]) {
  const Z = V3(0, 0, 1);
  for (const [a, e, s = 1] of list) {
    const d = V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), n = V3(d.x / R[0], d.y / R[1], d.z / R[2]).normalize();
    const m = M(new THREE.OctahedronGeometry(size * s, 0), mat, c[0] + d.x * R[0] + n.x * size * 0.08, c[1] + d.y * R[1] + n.y * size * 0.08, c[2] + d.z * R[2] + n.z * size * 0.08, ...sq);
    m.quaternion.setFromUnitVectors(Z, n); parent.add(m);
  }
}

// ---------- 1 Grumsen: lurvigt mossgrönt troll, krokig näsa, ett buskigt ögonbryn, trasig lappad rock, tilltufsad hög hatt ----------
function grums(g) {
  const fur = furM(0x4f6d2c), furD = furM(0x3a5321), face = gl(0x86a64a, { roughness: 0.55 }), coat = gl(0x7b5030, { roughness: 0.75 }), coatD = gl(0x5e3a22, { roughness: 0.8 });
  const p1 = gl(0xc29a5a, { roughness: 0.8 }), p2 = gl(0x5d7190, { roughness: 0.8 }), p3 = gl(0x9a3b2c, { roughness: 0.8 }), rope = gl(0xc9a35a, { roughness: 0.9 });
  const pants = gl(0x5a4636, { roughness: 0.8 }), hatM = gl(0x26262e, { roughness: 0.55 }), ink = gl(0x15151b, { roughness: 0.15 }), tusk = gl(0xf4ecd2, { roughness: 0.3 }), mouth = gl(0x2a1a18, { roughness: 0.5 });
  // krum kropp: lutar framåt
  const t = grp(g, 0, 0.6, 0.14, -0.34);
  t.add(M(sph(0.47, 18, 14), coat, 0, 0.36, 0, 1.06, 1.0, 0.95));
  t.add(M(shag(0.3, 0.025, 3, 1), fur, 0, 0.36, -0.27, 0.9, 1.15, 0.55));            // pälsmagen syns i den öppna rocken
  for (const sx of [-1, 1]) t.add(M(cap(0.05, 0.6, 6), coatD, sx * 0.17, 0.36, -0.37, 1, 1, 0.8, -0.15, 0, sx * 0.12));  // rockens kanter
  t.add(M(tor(0.47, 0.035, 5, 22).rotateX(PI / 2), rope, 0, 0.22, 0, 1.02, 1, 0.95));  // repbälte
  t.add(M(sph(0.05, 6, 5), rope, 0.12, 0.2, -0.45), M(cap(0.025, 0.14, 5), rope, 0.15, 0.1, -0.45, 1, 1, 1, 0, 0, 0.3));
  // trasor längs fållen (bak och sidor)
  for (let i = 0; i < 11; i++) { const a = -0.55 * PI + i * 0.11 * PI, L = 0.16 + ((i * 7) % 3) * 0.06; t.add(M(new THREE.ConeGeometry(0.075, L, 4), coat, Math.sin(a) * 0.44, -0.08 - L / 2 + 0.06, Math.cos(a) * 0.42, 1, 1, 0.5, 0.25, a, PI)); }
  // lappar på ryggen och sidan
  t.add(M(new THREE.BoxGeometry(0.2, 0.17, 0.04), p1, 0.15, 0.48, 0.42, 1, 1, 1, -0.4, 0.33, 0.15));
  t.add(M(new THREE.BoxGeometry(0.15, 0.16, 0.04), p2, -0.17, 0.22, 0.43, 1, 1, 1, 0.2, -0.38, -0.2));
  t.add(M(new THREE.BoxGeometry(0.04, 0.14, 0.14), p3, -0.48, 0.34, 0.02, 1, 1, 1, 0.2, 0, 0.1));
  // lurviga axlar och tofsar på ryggen
  t.add(M(shag(0.36, 0.05, 5, 2), fur, 0, 0.72, 0.02, 1.35, 0.55, 1.1));
  for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.25; t.add(M(new THREE.ConeGeometry(0.07, 0.22, 4), furD, Math.sin(a) * 0.42, 0.82 - Math.abs(a) * 0.15, 0.2 + Math.cos(a) * 0.1, 1, 1, 1, 0.9, 0, -a * 1.4)); }
  // svans med tofs som hänger bakom släden
  const tail = grp(g, 0, 0.62, 0.42);
  tail.add(M(tube([[0, 0, 0], [0, -0.06, 0.25], [0.06, 0.06, 0.48], [0.12, 0.3, 0.52]], 0.04, 14, 5), fur));
  tail.add(M(shag(0.1, 0.03, 9, 1), furD, 0.13, 0.36, 0.52));
  // ben och stora lurviga fötter
  legPair(g, pants, null, { r: 0.13 });
  for (const sx of [-0.19, 0.19]) { g.add(M(shag(0.16, 0.03, 4 + sx * 10, 1), fur, sx, 0.68, -0.76, 1.05, 0.85, 1.4)); for (const cx of [-0.06, 0, 0.06]) g.add(M(new THREE.ConeGeometry(0.025, 0.07, 4), tusk, sx + cx, 0.64, -0.97, 1, 1, 1, -PI / 2)); }
  g.add(M(new THREE.BoxGeometry(0.12, 0.12, 0.02), p2, -0.19, 0.78, -0.42, 1, 1, 1, -PI / 2 + 0.2, 0, 0.3));  // lapp på knät
  const arms = armPair(g, (a, sx) => {
    a.add(M(cap(0.11, 0.3), coat, 0, -0.24, -0.04));
    for (let i = 0; i < 5; i++) { const an = i * 1.26; a.add(M(new THREE.ConeGeometry(0.045, 0.12, 4), coat, Math.sin(an) * 0.1, -0.46, -0.04 + Math.cos(an) * 0.1, 1, 1, 1, PI, 0, 0)); }
    a.add(M(shag(0.12, 0.02, 6 + sx, 1), fur, 0, -0.58, -0.08));
    for (const cx of [-0.05, 0, 0.05]) a.add(M(new THREE.ConeGeometry(0.02, 0.06, 4), tusk, cx, -0.66, -0.16, 1, 1, 1, -2.2));
  }, { x: 0.46, y: 1.12, z: -0.04, rx: -0.75 });
  // huvudet: lågt och framskjutet
  const head = grp(g, 0, 1.5, -0.2);
  head.add(M(shag(0.33, 0.03, 7, 2), fur));
  head.add(M(sph(0.24, 16, 12), face, 0, -0.1, -0.17, 1.05, 0.75, 0.72));
  head.add(M(cap(0.08, 0.1), face, 0.025, 0.0, -0.36, 1.1, 1, 1, 0.9, 0, 0.4));        // krokig näsa
  head.add(M(sph(0.105, 12, 9), face, 0.06, -0.07, -0.44, 1.05, 0.95, 1));
  head.add(M(sph(0.028, 6, 5), furD, 0.12, -0.02, -0.46));                                 // vårta
  eyes(head, 0.12, 0.08, -0.27, 0.06, ink, { pr: 0.033 });
  for (const sx of [-1, 1]) head.add(M(sph(0.072, 12, 6, 0, PI * 2, 0, PI / 2), fur, sx * 0.12, 0.085, -0.27, 1, 1, 0.75, -0.35, 0, sx * 0.4)); // tunga ögonlock
  for (const sx of [-1, 1]) head.add(M(lumpy(cap(0.055, 0.12, 8).rotateZ(PI / 2), 0.012, 3 + sx), furD, sx * 0.11, 0.17, -0.29, 1, 1, 0.8, 0, 0, sx * 0.38)); // ett enda buskigt ögonbryn
  head.add(M(sph(0.055, 8, 6), furD, 0, 0.13, -0.31));
  head.add(M(frown(0.09, 0.022), mouth, -0.01, -0.22, -0.3, 1, 1, 1, -0.3));
  for (const sx of [-1, 1]) head.add(M(new THREE.ConeGeometry(0.026, 0.09, 6), tusk, sx * 0.06, -0.21, -0.31, 1, 1, 1, -0.2, 0, -sx * 0.15));
  for (const sx of [-1, 1]) {
    head.add(M(new THREE.ConeGeometry(0.1, 0.3, 6), fur, sx * 0.36, 0.07, 0.02, 1, 1, 0.45, 0, 0, -sx * (PI / 2 - 0.45)));
    head.add(M(new THREE.ConeGeometry(0.06, 0.2, 6), face, sx * 0.38, 0.07, -0.01, 1, 1, 0.35, 0, 0, -sx * (PI / 2 - 0.45)));
  }
  // tilltufsad hög hatt, sned, med en kvist järnek
  const hat = grp(head, 0, 0.26, 0.03);
  const h2 = grp(hat, 0, 0, 0, -0.08, 0, 0.26);
  const brim = cyl(0.37, 0.37, 0.035, 22); { const p = brim.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x); p.setY(i, p.getY(i) + 0.025 * Math.sin(a * 3) - (x > 0.2 ? 0.03 : 0)); } brim.computeVertexNormals(); }
  h2.add(M(brim, hatM, 0, 0.02, 0));
  const crown = new THREE.CylinderGeometry(0.22, 0.245, 0.46, 16, 3); { const p = crown.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); const yy = y + 0.23; p.setX(i, x + 0.05 * (yy / 0.46) ** 2); if (y > 0.2 && x > -0.05) p.setY(i, y - 0.09 * (x + 0.05) / 0.27); } crown.computeVertexNormals(); }
  h2.add(M(crown, hatM, 0, 0.25, 0));
  h2.add(M(cyl(0.25, 0.25, 0.07, 16), coatD, 0.005, 0.08, 0));
  h2.add(M(new THREE.BoxGeometry(0.13, 0.13, 0.03), p2, -0.04, 0.3, 0.235, 1, 1, 1, 0, 0, 0.2));   // lapp bak på hatten
  h2.add(M(new THREE.BoxGeometry(0.11, 0.025, 0.13), hatM, 0.12, 0.42, -0.04, 1, 1, 1, 0.3, 0, -0.6)); // uppflikad trasa på toppen
  holly(h2, 0.21, 0.12, -0.12, -0.9, 1.15);
  return {
    head, hat, arms, coat,
    idle(t) { head.rotation.y = Math.sin(t * 1.1) * 0.09; head.rotation.z = Math.sin(t * 0.7) * 0.05; tail.rotation.y = Math.sin(t * 3) * 0.35; },
  };
}

// ---------- 2 Pepparkakan: platt kaka, vågig glasyr, gelébitar till knappar ----------
function pepparkaka(g) {
  const ck = gl(0xc77b3a, { roughness: 0.65 }), ice = gl(0xfffaf2, { roughness: 0.35 }), choc = gl(0x3a2016, { roughness: 0.2 });
  const drops = [gl(0xe8334a, { roughness: 0.2 }), gl(0x35b866, { roughness: 0.2 }), gl(0xffc23a, { roughness: 0.2 })], pink = gl(0xff9db0, { roughness: 0.45 });
  // kroppen: en tjock kaka (tillplattad kapsel) med glasyr runt kanten
  g.add(M(cap(0.3, 0.32, 18), ck, 0, 1.0, 0.06, 1.05, 1, 0.55));
  const L = 0.16, R = 0.315, body = (a) => { const s = Math.sin(a), c = Math.cos(a); return [c * R, s * 0.3 + Math.sign(s) * L * 1.05]; };
  g.add(M(zigzag(0, 0, 0.055, 0.022, 26, 104, body), ice, 0, 1.0, 0.06));
  for (const [i, y] of [[0, 1.2], [1, 1.02], [2, 0.84]]) g.add(M(sph(0.068, 12, 7, 0, PI * 2, 0, PI / 2).rotateX(-PI / 2), drops[i], 0, y, -0.09, 1, 1, 1.3));
  // rosett vid halsen
  for (const sx of [-1, 1]) g.add(M(new THREE.ConeGeometry(0.07, 0.13, 8), drops[0], sx * 0.07, 1.38, -0.07, 1, 1, 0.6, 0, 0, sx * PI / 2));
  g.add(M(sph(0.04, 8, 6), drops[0], 0, 1.38, -0.08));
  // ben framåt, platta, med glasyr vid anklarna
  for (const sx of [-0.18, 0.18]) {
    g.add(M(cap(0.15, 0.36, 14).rotateX(PI / 2), ck, sx, 0.64, -0.42, 1, 0.62, 1));
    g.add(M(zigzag(0.16, 0.1, 0.03, 0.02, 12, 48), ice, sx, 0.64, -0.68));
  }
  const arms = armPair(g, (a) => {
    a.add(M(cap(0.125, 0.36, 14), ck, 0, -0.28, -0.04, 1, 1, 0.6));
    const ring = zigzag(0.13, 0.08, 0.03, 0.018, 12, 48); ring.rotateX(PI / 2);
    a.add(M(ring, ice, 0, -0.5, -0.04));
  }, { x: 0.38, y: 1.24, z: 0.06, rx: -0.4 });
  // huvudet: en rund kaka med chokladögon och glasyrleende
  const head = grp(g, 0, 1.68, 0.06);
  head.add(M(cyl(0.34, 0.34, 0.18, 28).rotateX(PI / 2), ck));
  head.add(M(zigzag(0.345, 0.345, 0.06, 0.022, 24, 96), ice));
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.055, 12, 9), choc, sx * 0.11, 0.07, -0.09, 1, 1.15, 0.5));
    head.add(M(sph(0.016, 6, 4), gl(0xffffff, { roughness: 0.1 }), sx * 0.11 + 0.02, 0.1, -0.115));
    head.add(M(sph(0.045, 10, 6), pink, sx * 0.2, -0.05, -0.09, 1, 1, 0.3));
  }
  head.add(M(smile(0.12, 0.022), ice, 0, -0.06, -0.095));
  // "hatten": en liten glasyrlock på toppen
  const hat = grp(head, 0, 0.33, 0);
  hat.add(M(tor(0.05, 0.022, 6, 14).rotateX(PI / 2), ice, 0, 0.01, 0), M(new THREE.ConeGeometry(0.05, 0.11, 10), ice, 0, 0.06, 0, 1, 1, 1, 0, 0, -0.3));
  return { head, hat, arms, coat: ck, idle(t) { head.rotation.z = Math.sin(t * 2.2) * 0.08; } };
}

// ---------- 3 Klumpen: stor snögubbe i tre kulor, kolögon, morotsnäsa, randig halsduk, hög hatt ----------
function klumpen(g) {
  const snow = gl(0xfdfeff, { roughness: 0.6 }), coal = gl(0x26262e, { roughness: 0.35 }), carrot = gl(0xff8a2a, { roughness: 0.45 }), stick = gl(0x6b4226, { roughness: 0.8 });
  const red = gl(0xd8283b, { roughness: 0.7 }), wht = gl(0xf2f2ea, { roughness: 0.8 }), hatM = gl(0x24242c, { roughness: 0.45 }), cheek = gl(0xffb3bf, { roughness: 0.7 });
  g.add(M(lumpy(sph(0.56, 22, 16), 0.012, 2, 7), snow, 0, 0.98, 0.12, 1.06, 0.92, 1.0));
  g.add(M(lumpy(sph(0.42, 20, 14), 0.01, 5, 8), snow, 0, 1.52, 0.08));
  for (const sx of [-0.23, 0.23]) g.add(M(lumpy(sph(0.17, 12, 9), 0.01, 7, 9), snow, sx, 0.62, -0.5, 1, 0.85, 1.15));
  for (const y of [1.66, 1.52, 1.38]) g.add(M(sph(0.045, 8, 6), coal, 0, y, 0.08 - Math.sqrt(0.42 ** 2 - (y - 1.52) ** 2) + 0.005, 1, 1, 0.6));
  for (const y of [1.18, 0.98]) g.add(M(sph(0.05, 8, 6), coal, 0, y, 0.12 - Math.sqrt(0.56 ** 2 - ((y - 0.98) / 0.92) ** 2) + 0.01, 1, 1, 0.6));
  // halsduk med rand och en flik som fladdrar bakåt
  g.add(M(tor(0.29, 0.085, 8, 24).rotateX(PI / 2), red, 0, 1.8, 0.07));
  g.add(M(tor(0.3, 0.04, 6, 24).rotateX(PI / 2), wht, 0, 1.8, 0.07));
  const tail = grp(g, 0.16, 1.78, 0.3, 0.5, 0, 0.15);
  [red, wht, red, wht, red].forEach((m, i) => tail.add(M(new THREE.BoxGeometry(0.17, 0.11, 0.05), m, 0, -0.06 - i * 0.11, 0)));
  for (let i = 0; i < 4; i++) tail.add(M(new THREE.BoxGeometry(0.025, 0.07, 0.03), red, -0.06 + i * 0.04, -0.62, 0));
  const arms = armPair(g, (a) => {
    a.add(M(cyl(0.03, 0.045, 0.72, 6), stick, 0, -0.34, 0));
    a.add(M(cyl(0.02, 0.025, 0.2, 5), stick, 0.05, -0.72, 0, 1, 1, 1, 0, 0, 0.5), M(cyl(0.02, 0.025, 0.2, 5), stick, -0.05, -0.72, 0, 1, 1, 1, 0, 0, -0.5));
    a.add(M(cyl(0.018, 0.022, 0.16, 5), stick, 0.06, -0.42, 0, 1, 1, 1, 0, 0, 0.7));
  }, { x: 0.38, y: 1.58, z: 0.08, rx: -0.3, spread: 0.35 });
  const head = grp(g, 0, 2.0, 0.06);
  head.add(M(lumpy(sph(0.31, 20, 14), 0.008, 9, 9), snow));
  for (const sx of [-1, 1]) { head.add(M(sph(0.05, 10, 8), coal, sx * 0.11, 0.08, -0.27, 1, 1.15, 0.6)); head.add(M(sph(0.05, 8, 6), cheek, sx * 0.19, -0.04, -0.24, 1, 0.8, 0.4)); }
  for (let i = 0; i < 5; i++) { const a = PI * (1.2 + i * 0.15); head.add(M(sph(0.028, 6, 5), coal, Math.cos(a) * 0.13, -0.06 + Math.sin(a) * 0.11, -0.28 + Math.abs(i - 2) * 0.012)); }
  head.add(M(new THREE.ConeGeometry(0.065, 0.36, 10).rotateX(-PI / 2), carrot, 0, 0, -0.44, 1, 1, 1, 0.1, 0, 0));
  const hat = grp(head, 0, 0.22, 0);
  const h2 = grp(hat, 0, 0, 0, 0, 0, -0.14);
  h2.add(M(cyl(0.33, 0.33, 0.045, 22), hatM, 0, 0.02, 0), M(cyl(0.215, 0.215, 0.44, 18), hatM, 0, 0.24, 0), M(cyl(0.222, 0.222, 0.08, 18), red, 0, 0.08, 0));
  return { head, hat, arms, coat: snow, idle(t) { tail.rotation.x = 0.5 + Math.sin(t * 7) * 0.18; tail.rotation.z = 0.15 + Math.sin(t * 5.3) * 0.1; } };
}

// ---------- 4 Nissen: liten, långt vitt skägg över ansiktet, enorm slokande röd luva, grå vadmal ----------
function nisse(g) {
  const wool = gl(0x8e949c, { roughness: 0.9 }), woolD = gl(0x6c727a, { roughness: 0.9 }), red = gl(0xd32a36, { roughness: 0.7 }), redD = gl(0xb0202c, { roughness: 0.75 });
  const beard = gl(0xf6f4ee, { roughness: 0.95 }), skin = gl(0xf3bf9c), nose = gl(0xf29a86, { roughness: 0.35 }), belt = gl(0x4a3020, { roughness: 0.6 }), brass = gl(0xd9b45a, { metalness: 0.5, roughness: 0.35 });
  const pants = gl(0x4f5560, { roughness: 0.85 }), boot = gl(0x6a4026, { roughness: 0.55 }), mitt = gl(0xc42a35, { roughness: 0.85 });
  g.add(M(lumpy(sph(0.45, 20, 14), 0.012, 3, 11), wool, 0, 0.98, 0.08, 1, 1.05, 0.92));
  g.add(M(tor(0.44, 0.08, 8, 24).rotateX(PI / 2), woolD, 0, 0.64, 0.08));
  g.add(M(tor(0.45, 0.05, 6, 24).rotateX(PI / 2), belt, 0, 0.86, 0.08));
  g.add(M(new THREE.BoxGeometry(0.15, 0.13, 0.05), brass, 0, 0.86, -0.36));
  legPair(g, pants, boot, { r: 0.12 });
  for (const sx of [-0.18, 0.18]) g.add(M(new THREE.ConeGeometry(0.07, 0.18, 8), boot, sx, 0.74, -0.92, 1, 1, 1, -1.0));  // uppvikta tår
  const arms = armPair(g, (a) => {
    a.add(M(lumpy(cap(0.1, 0.34), 0.008, 2, 14), wool, 0, -0.25, -0.04));
    a.add(M(tor(0.1, 0.045, 6, 14).rotateX(PI / 2), woolD, 0, -0.48, -0.06));
    a.add(M(sph(0.11, 12, 9), mitt, 0, -0.58, -0.08), M(sph(0.05, 8, 6), mitt, 0.08, -0.54, -0.12));
  });
  const head = grp(g, 0, 1.6, 0.04);
  head.add(M(sph(0.3, 18, 14), skin));
  head.add(M(lumpy(sph(0.31, 16, 12), 0.015, 4, 20), beard, 0, -0.06, 0.02, 1.08, 0.95, 1.02));  // hår och skägg runt om
  head.add(M(lumpy(sph(0.3, 16, 12), 0.02, 6, 18), beard, 0, -0.34, -0.14, 1.05, 1.5, 0.72));    // långa skägget ner på magen
  head.add(M(new THREE.ConeGeometry(0.16, 0.3, 8), beard, 0, -0.66, -0.26, 1, 1, 0.6, 0.25, 0, PI));
  for (const sx of [-1, 1]) head.add(M(lumpy(cap(0.075, 0.12, 8), 0.01, 2 + sx, 25), beard, sx * 0.1, -0.08, -0.3, 1, 1, 1, 0, 0, sx * 1.15));  // mustasch
  head.add(M(sph(0.1, 12, 9), nose, 0, -0.01, -0.33));
  head.add(M(tor(0.31, 0.075, 8, 24).rotateX(PI / 2), redD, 0, 0.06, 0, 1, 1, 1, -0.22, 0, 0));    // luvans kant ner över ögonen
  const hat = grp(head, 0, 0.08, 0.02);
  const h2 = grp(hat, 0, -0.02, 0, -0.12, 0, 0);
  const H = 1.45, cone = new THREE.ConeGeometry(0.36, H, 18, 14); cone.translate(0, H / 2, 0); bend(cone, 2.5, H); cone.rotateY(0.8);
  h2.add(M(cone, red));
  return { head, hat, arms, coat: wool, idle(t) { h2.rotation.z = Math.sin(t * 2.4) * 0.06; head.rotation.y = Math.sin(t * 0.9) * 0.1; } };
}

// ---------- 5 Krampus: snäll-busig. Mörkbrun päls, böjda horn, lång röd tunga, guldkedja, risknippa ----------
function krampus(g) {
  const fur = furM(0x4b2f22), furD = furM(0x33201a), tan = gl(0xc39a6e, { roughness: 0.6 }), horn = gl(0xeee0c2, { roughness: 0.45 }), hornD = gl(0xb89f78, { roughness: 0.5 });
  const hoof = gl(0x2a2126, { roughness: 0.35 }), tongue = gl(0xe8405e, { roughness: 0.3 }), ink = gl(0x15151b, { roughness: 0.15 }), gold = gl(0xffc94a, { metalness: 0.6, roughness: 0.3 });
  const birch = gl(0xf0ece2, { roughness: 0.6 }), twig = gl(0x6e4a30, { roughness: 0.8 }), ribbon = gl(0xd8283b, { roughness: 0.5 }), nose = gl(0x2b1b18, { roughness: 0.25 }), white = gl(0xfbfaf6, { roughness: 0.3 });
  g.add(M(shag(0.46, 0.035, 11, 2), fur, 0, 0.98, 0.08, 1, 1.02, 0.92));
  g.add(M(sph(0.3, 16, 12), tan, 0, 0.92, -0.17, 0.95, 1.1, 0.6));
  // guldkedja snett över bröstet och ryggen
  const c = V3(0, 0.98, 0.08), u = V3(Math.cos(0.75), Math.sin(0.75), 0), w = V3(0, 0, 1), N = 24, link = tor(0.05, 0.014, 4, 10);
  for (let i = 0; i < N; i++) {
    const a = i / N * PI * 2, p = c.clone().addScaledVector(u, Math.cos(a) * 0.5).addScaledVector(w, Math.sin(a) * 0.5);
    const tg = u.clone().multiplyScalar(-Math.sin(a)).addScaledVector(w, Math.cos(a)).normalize(), out = p.clone().sub(c).normalize();
    const y = i % 2 ? out : tg.clone().cross(out), z = tg.clone().cross(y);
    const m = M(link, gold, p.x, p.y, p.z, 1.35, 1, 1); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(tg, y, z)); g.add(m);
  }
  // getben med klövar
  legPair(g, fur, null, { r: 0.12 });
  for (const sx of [-0.18, 0.18]) { g.add(M(cyl(0.12, 0.13, 0.16, 12).rotateX(PI / 2), hoof, sx, 0.68, -0.74)); g.add(M(new THREE.BoxGeometry(0.02, 0.2, 0.05), fur, sx, 0.68, -0.82)); }
  // svans med tofs
  const tail = grp(g, 0, 0.66, 0.48);
  tail.add(M(tube([[0, 0, 0], [0.05, -0.08, 0.25], [0.15, 0.05, 0.45], [0.2, 0.28, 0.5]], 0.03, 14, 5), fur));
  tail.add(M(new THREE.ConeGeometry(0.08, 0.2, 6), furD, 0.21, 0.36, 0.5, 1, 1, 1, 0.2, 0, -0.3));
  const arms = armPair(g, (a, sx) => {
    a.add(M(cap(0.11, 0.34), fur, 0, -0.25, -0.04));
    a.add(M(shag(0.11, 0.015, 3, 1), furD, 0, -0.58, -0.08));
    for (const cx of [-0.05, 0, 0.05]) a.add(M(new THREE.ConeGeometry(0.018, 0.06, 4), horn, cx, -0.66, -0.15, 1, 1, 1, -2.2));
    if (sx > 0) { // risknippa av björk i högra handen
      const b = grp(a, 0, -0.6, -0.12, -0.25, 0, 0.15);
      b.add(M(cyl(0.045, 0.04, 0.2, 8), birch, 0, 0.02, 0));
      for (const [fx, fy] of [[0, 0.06], [0, 0.12], [0, 0.18]]) b.add(M(new THREE.BoxGeometry(0.03, 0.012, 0.01), ink, 0.02 - fx, fy - 0.08, -0.044));
      b.add(M(tor(0.048, 0.018, 5, 12).rotateX(PI / 2), ribbon, 0, 0.1, 0));
      b.add(M(sph(0.03, 6, 5), ribbon, 0.05, 0.1, -0.03, 1.5, 0.8, 0.8), M(sph(0.03, 6, 5), ribbon, -0.05, 0.1, -0.03, 1.5, 0.8, 0.8));
      for (let i = 0; i < 9; i++) { const an = i * 0.7, s = 0.05 + (i % 3) * 0.04; b.add(M(cyl(0.006, 0.012, 0.5, 4), twig, Math.cos(an) * 0.02 + Math.cos(an) * s * 0.8, 0.36, Math.sin(an) * 0.02 + Math.sin(an) * s * 0.8, 1, 1, 1, Math.sin(an) * s * 1.6, 0, -Math.cos(an) * s * 1.6)); }
    }
  });
  const head = grp(g, 0, 1.66, 0.03);
  head.add(M(shag(0.32, 0.025, 13, 2), fur));
  head.add(M(sph(0.21, 16, 12), tan, 0, -0.1, -0.2, 1.05, 0.78, 0.85));
  head.add(M(sph(0.06, 10, 8), nose, 0, -0.03, -0.38, 1.35, 0.85, 0.85));
  eyes(head, 0.12, 0.09, -0.25, 0.085, ink, { pr: 0.052, white });
  for (const sx of [-1, 1]) head.add(M(cap(0.03, 0.1, 6).rotateZ(PI / 2), furD, sx * 0.13, 0.2, -0.27, 1, 1, 1, 0, 0, -sx * 0.4));  // busiga ögonbryn
  head.add(M(smile(0.1, 0.018), nose, 0, -0.15, -0.35, 1, 1, 1, -0.4));
  for (const sx of [-1, 1]) head.add(M(new THREE.ConeGeometry(0.022, 0.06, 6), white, sx * 0.08, -0.2, -0.33, 1, 1, 1, PI));
  const tng = grp(head, 0.02, -0.21, -0.33);
  tng.add(M(tube([[0, 0, 0], [0.01, -0.1, -0.06], [0.04, -0.24, -0.08], [0.03, -0.36, -0.03]], 0.04, 12, 7), tongue, 0, 0, 0, 1.5, 1, 0.7));
  tng.add(M(sph(0.045, 10, 8), tongue, 0.03, -0.37, -0.03, 1.4, 0.8, 0.7));
  // böjda horn: uppåt och bakåt, något utåt
  for (const sx of [-1, 1]) {
    const hg = new THREE.ConeGeometry(0.085, 0.55, 12, 8); hg.translate(0, 0.275, 0); bend(hg, 1.9, 0.55);
    head.add(M(hg, horn, sx * 0.17, 0.2, 0.0, 1, 1, 1, -0.2, 0, -sx * 0.5));
    head.add(M(tor(0.085, 0.025, 6, 14).rotateX(PI / 2), hornD, sx * 0.175, 0.21, 0, 1, 1, 1, -0.2, 0, -sx * 0.5));
    head.add(M(cap(0.07, 0.16, 8), fur, sx * 0.33, 0.02, 0.04, 1, 1, 0.45, 0, 0, -(PI / 2 + sx * 0.38)));   // getöron
    head.add(M(cap(0.045, 0.12, 8), tan, sx * 0.34, 0.015, 0.02, 1, 1, 0.3, 0, 0, -(PI / 2 + sx * 0.38)));
  }
  const hat = grp(head, 0, 0.29, 0.02);
  for (const [x, z, r] of [[0, 0, 0], [-0.06, 0.04, 0.5], [0.06, 0.04, -0.5]]) hat.add(M(new THREE.ConeGeometry(0.06, 0.18, 5), furD, x, 0.06, z, 1, 1, 1, 0.5, 0, r));
  return { head, hat, arms, coat: fur, idle(t) { tail.rotation.y = Math.sin(t * 4) * 0.4; tng.rotation.z = Math.sin(t * 6) * 0.12; tng.rotation.x = Math.sin(t * 4.5) * 0.1; } };
}

// ---------- 6 Isdrottningen: blekblå hy, vitt hår, iskristallkrona, fladdrande ljusblå mantel, frostgnistor ----------
function frost(g) {
  const skin = gl(0xe6f4fd, { roughness: 0.4 }), hair = gl(0xf3f8ff, { roughness: 0.5 }), dress = gl(0x8fd3f5, { roughness: 0.32 }), dressD = gl(0x4d9fdc, { roughness: 0.35 });
  const cape = gl(0xbfe7ff, { roughness: 0.3, side: THREE.DoubleSide }), ice = gl(0xbff2ff, { emissive: 0x6fcfff, emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.15 });
  const spark = glowM(0xffffff, 1.2), boot = gl(0xeaf5ff, { roughness: 0.3 }), eyeC = gl(0x2b4f9a, { roughness: 0.15 }), lip = gl(0x8fa2e8, { roughness: 0.3 }), blush = gl(0xb9d4ff, { roughness: 0.6 });
  g.add(M(sph(0.38, 18, 14), dress, 0, 1.02, 0.08, 0.95, 1.12, 0.85));
  g.add(M(tor(0.34, 0.04, 6, 22).rotateX(PI / 2), dressD, 0, 0.86, 0.08, 0.95, 1, 0.85));
  g.add(M(new THREE.ConeGeometry(0.12, 0.3, 4), ice, 0, 1.12, -0.24, 1, 1, 0.3, 0.12, 0, PI));  // kristall på bröstet
  g.add(M(cap(0.3, 0.32, 16).rotateX(PI / 2), dress, 0, 0.66, -0.3, 1.25, 0.6, 1));              // kjolen över benen
  for (let i = 0; i < 7; i++) g.add(M(new THREE.ConeGeometry(0.045, 0.13, 4), ice, -0.27 + i * 0.09, 0.62, -0.78, 1, 1, 1, -PI / 2 - 0.3, 0, 0));
  for (const sx of [-0.15, 0.15]) g.add(M(sph(0.12, 12, 9), boot, sx, 0.6, -0.8, 1, 0.9, 1.3));
  // manteln: en halv kon bakom ryggen som fladdrar ner över släden
  const cg = new THREE.CylinderGeometry(0.26, 0.66, 1.0, 22, 4, true, -2.0, 4.0); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = (0.5 - y); const r = 1 + 0.06 * k * Math.sin(a * 6); p.setXYZ(i, x * r, y, z * r + 0.12 * k * k); } cg.computeVertexNormals(); }
  const capeG = grp(g, 0, 1.0, 0.12);
  capeG.add(M(cg, cape));
  capeG.add(M(tor(0.27, 0.05, 6, 20, 4.0).rotateZ(PI / 2 - 2).rotateX(PI / 2), hair, 0, 0.5, 0));     // vit krage
  const flake = grp(capeG, 0, -0.06, 0.53, -0.38, 0, 0);
  for (let i = 0; i < 3; i++) { const b = grp(flake, 0, 0, 0, 0, 0, i * PI / 3); b.add(M(new THREE.BoxGeometry(0.4, 0.03, 0.015), spark)); for (const sx of [-1, 1]) for (const sy of [-1, 1]) b.add(M(new THREE.BoxGeometry(0.08, 0.022, 0.012), spark, sx * 0.14, sy * 0.03, 0, 1, 1, 1, 0, 0, sx * sy * 0.8)); }
  const sparks = grp(g);
  for (let i = 0; i < 11; i++) { const a = -1.6 + i * 0.32, y = 0.6 + ((i * 5) % 7) * 0.12, k = 0.5 - (y - 1.0), r = 0.26 + 0.4 * k + 0.03; const s = M(new THREE.OctahedronGeometry(0.035 + (i % 3) * 0.012), spark, Math.sin(a) * r, y, 0.12 + Math.cos(a) * r + 0.12 * k * k, 1, 1.6, 1, i, i * 0.7, 0); s.userData.keep = true; sparks.add(s); }
  const arms = armPair(g, (a, sx) => {
    a.add(M(cap(0.085, 0.36), dress, 0, -0.25, -0.04));
    a.add(M(new THREE.ConeGeometry(0.12, 0.16, 6, 1, true), ice, 0, -0.44, -0.05));
    a.add(M(sph(0.08, 12, 9), skin, 0, -0.56, -0.08));
    if (sx > 0) { // spira med iskristall
      const s = grp(a, 0, -0.56, -0.1, -1.2, 0, 0);
      s.add(M(cyl(0.018, 0.018, 0.7, 6), hair, 0, 0.12, 0), M(new THREE.OctahedronGeometry(0.09), ice, 0, 0.5, 0, 0.8, 1.5, 0.8));
    }
  }, { x: 0.36, y: 1.22 });
  const head = grp(g, 0, 1.66, 0.04);
  head.add(M(sph(0.3, 20, 16), skin));
  head.add(M(sph(0.315, 18, 14), hair, 0, 0.06, 0.07, 1.02, 1, 0.95));
  head.add(M(sph(0.16, 12, 8), hair, -0.1, 0.23, -0.17, 1.3, 0.5, 0.8, 0, 0, 0.3));           // lugg åt sidan
  for (const sx of [-1, 1]) head.add(M(cap(0.09, 0.34, 8), hair, sx * 0.27, -0.14, 0.06, 0.9, 1, 1, 0.15, 0, sx * 0.08));  // hår ner längs kinderna
  eyes(head, 0.11, 0.02, -0.25, 0.07, eyeC, { pr: 0.05 });
  for (const sx of [-1, 1]) { head.add(M(new THREE.BoxGeometry(0.08, 0.016, 0.02), eyeC, sx * 0.12, 0.12, -0.265, 1, 1, 1, 0, 0, -sx * 0.15)); head.add(M(sph(0.045, 8, 6), blush, sx * 0.18, -0.07, -0.23, 1, 0.7, 0.4)); }
  head.add(M(sph(0.035, 8, 6), lip, 0, -0.13, -0.28, 1.4, 0.7, 0.6));
  // kronan: iskristaller runt om, högst fram
  const crown = grp(head, 0, 0.25, 0.0, -0.2, 0, 0);
  crown.add(M(tor(0.19, 0.022, 5, 20).rotateX(PI / 2), ice));
  for (let i = 0; i < 9; i++) { const a = PI + i * PI * 2 / 9, h = i === 0 ? 0.34 : (i === 1 || i === 8) ? 0.24 : 0.15 + (i % 2) * 0.05; crown.add(M(new THREE.ConeGeometry(0.045, h, 4), ice, Math.sin(a) * 0.19, h / 2, Math.cos(a) * 0.19, 1, 1, 1, 0, a, 0)); }
  crown.add(M(new THREE.OctahedronGeometry(0.04), spark, 0, 0.36, -0.19, 1, 1.5, 1));
  // "hatten": långt hår som hänger ner på ryggen och lyfter i farten
  const hat = grp(head, 0, 0.12, 0.2), h2 = grp(hat, 0, 0, 0, -0.42, 0, 0);
  h2.add(M(cap(0.2, 0.42, 12), hair, 0, -0.34, 0.07, 1.05, 1, 0.42));
  h2.add(M(new THREE.ConeGeometry(0.19, 0.22, 10), hair, 0, -0.7, 0.07, 1.1, 1, 0.4, PI, 0, 0));
  for (const sx of [-1, 1]) h2.add(M(new THREE.ConeGeometry(0.09, 0.18, 8), hair, sx * 0.12, -0.68, 0.07, 1, 1, 0.5, PI, 0, -sx * 0.3));
  return { head, hat, arms, coat: dress, idle(t) { sparks.children.forEach((s, i) => s.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(t * 3 + i * 1.7)))); capeG.rotation.x = Math.sin(t * 5) * 0.025; } };
}

// ---------- 7 Tomtemor: röd klänning med vit pälskant, förkläde, grå hårknut, runda glasögon, rosiga kinder ----------
function mor(g) {
  const dress = gl(0xc9223a, { roughness: 0.5 }), fur = gl(0xf7f5f0, { roughness: 0.9 }), apron = gl(0xfffdf6, { roughness: 0.6 }), shawl = gl(0x2f8a52, { roughness: 0.8 });
  const skin = gl(0xf6c6a2), hair = gl(0xcfd0d6, { roughness: 0.6 }), metal = gl(0xffc94a, { metalness: 0.6, roughness: 0.3 }), boot = gl(0x2a2530), cheek = gl(0xff8f9c, { roughness: 0.8 });
  const ink = gl(0x2a1a1a, { roughness: 0.3 }), lens = gl(0xdff0ff, { roughness: 0.05, transparent: true, opacity: 0.35 });
  g.add(M(sph(0.45, 20, 16), dress, 0, 0.98, 0.08, 1.02, 1.02, 0.92));
  g.add(M(cap(0.29, 0.32, 16).rotateX(PI / 2), dress, 0, 0.66, -0.3, 1.32, 0.62, 1));          // kjolen över benen
  g.add(M(cap(0.075, 0.6, 8).rotateZ(PI / 2), fur, 0, 0.63, -0.66, 1, 1, 0.9));                // pälskant vid fållen
  for (const sx of [-0.15, 0.15]) g.add(M(sph(0.12, 12, 9), boot, sx, 0.6, -0.8, 1, 0.9, 1.3));
  // förkläde: bröstlapp, knälapp med spets, band med rosett bak
  g.add(M(new THREE.BoxGeometry(0.34, 0.3, 0.04), apron, 0, 1.12, -0.35, 1, 1, 1, 0.32, 0, 0));
  g.add(M(new THREE.BoxGeometry(0.5, 0.03, 0.42), apron, 0, 0.83, -0.39));
  for (let i = 0; i < 7; i++) g.add(M(sph(0.032, 6, 4), apron, -0.24 + i * 0.08, 0.81, -0.61, 1, 0.7, 1));
  g.add(M(new THREE.BoxGeometry(0.15, 0.025, 0.12), dress, 0.12, 0.85, -0.42));               // ficka
  g.add(M(tor(0.43, 0.025, 5, 26).rotateX(PI / 2), apron, 0, 0.86, 0.08, 1.02, 1, 0.94));
  for (const sx of [-1, 1]) { g.add(M(sph(0.08, 10, 8), apron, sx * 0.09, 0.88, 0.5, 1.2, 0.8, 0.5, 0, 0, sx * 0.4)); g.add(M(new THREE.BoxGeometry(0.06, 0.22, 0.02), apron, sx * 0.05, 0.76, 0.5, 1, 1, 1, 0.2, 0, sx * 0.25)); }
  g.add(M(sph(0.04, 8, 6), apron, 0, 0.88, 0.52));
  // grön sjal över axlarna med spets ner på ryggen
  g.add(M(new THREE.CylinderGeometry(0.27, 0.5, 0.3, 22, 1, true), gl(0x2f8a52, { roughness: 0.8, side: THREE.DoubleSide }), 0, 1.33, 0.08));
  g.add(M(new THREE.ConeGeometry(0.24, 0.42, 3), shawl, 0, 1.08, 0.45, 1, 1, 0.3, -0.35, 0, PI));
  g.add(M(tor(0.27, 0.04, 6, 22).rotateX(PI / 2), fur, 0, 1.48, 0.08));
  const arms = armPair(g, (a) => {
    a.add(M(cap(0.1, 0.36), dress, 0, -0.25, -0.04));
    a.add(M(tor(0.1, 0.05, 8, 16).rotateX(PI / 2), fur, 0, -0.5, -0.06));
    a.add(M(sph(0.09, 12, 9), skin, 0, -0.6, -0.08));
  });
  const head = grp(g, 0, 1.68, 0.04);
  head.add(M(sph(0.31, 20, 16), skin));
  head.add(M(sph(0.325, 18, 14), hair, 0, 0.07, 0.07, 1.02, 0.95, 0.95));
  for (const sx of [-1, 1]) head.add(M(sph(0.1, 10, 8), hair, sx * 0.26, -0.06, 0.04, 0.7, 1, 1));
  for (const sx of [-1, 1]) {
    head.add(M(tor(0.075, 0.013, 6, 18), metal, sx * 0.115, 0.04, -0.3));
    head.add(M(new THREE.CircleGeometry(0.07, 14), lens, sx * 0.115, 0.04, -0.305, 1, 1, 1, 0, PI, 0));
    head.add(M(sph(0.03, 8, 6), ink, sx * 0.115, 0.04, -0.28, 1, 1.2, 0.6));
    head.add(M(sph(0.06, 10, 8), cheek, sx * 0.19, -0.08, -0.25, 1, 0.75, 0.45));
    head.add(M(cyl(0.008, 0.008, 0.2, 4).rotateX(PI / 2), metal, sx * 0.19, 0.06, -0.2, 1, 1, 1, 0, sx * 0.4, 0));
  }
  head.add(M(cyl(0.008, 0.008, 0.07, 4).rotateZ(PI / 2), metal, 0, 0.05, -0.31));
  head.add(M(sph(0.055, 10, 8), skin, 0, -0.03, -0.31));
  head.add(M(smile(0.09, 0.016), ink, 0, -0.12, -0.28, 1, 1, 1, -0.3));
  // knuten (spelet lutar "hatten" bakåt i farten) med en järnekskvist
  const hat = grp(head, 0, 0.27, 0.1);
  hat.add(M(sph(0.15, 14, 10), hair, 0, 0.06, 0.02, 1, 0.9, 1));
  hat.add(M(tor(0.12, 0.025, 6, 16).rotateX(PI / 2), dress, 0, -0.01, 0.02));
  holly(hat, 0.1, 0.05, 0.08, 0.9, 1.0);
  return { head, hat, arms, coat: dress, idle(t) { head.rotation.z = Math.sin(t * 1.6) * 0.06; } };
}

// ---------- 8 Nötknäpparen: stel trädocka, röd jacka med guldknappar och epåletter, hög svart shako med plym, fyrkantig käke ----------
function knackare(g) {
  const jacket = gl(0xc61f2e, { roughness: 0.32 }), gold = gl(0xffc94a, { metalness: 0.6, roughness: 0.3 }), pants = gl(0x2a4ea6, { roughness: 0.35 }), black = gl(0x1d1d24, { roughness: 0.22 });
  const white = gl(0xf7f5f0, { roughness: 0.45 }), paint = gl(0xf4d2ad, { roughness: 0.3 }), cheek = gl(0xe8455a, { roughness: 0.35 }), beard = furM(0xf8f8f4), ink = gl(0x15151b, { roughness: 0.15 });
  g.add(M(cyl(0.34, 0.4, 0.66, 20), jacket, 0, 1.0, 0.08));
  g.add(M(sph(0.34, 20, 10, 0, PI * 2, 0, PI / 2), jacket, 0, 1.32, 0.08, 1, 0.42, 1));
  g.add(M(cyl(0.405, 0.41, 0.1, 20), black, 0, 0.78, 0.08), M(new THREE.BoxGeometry(0.13, 0.11, 0.04), gold, 0, 0.78, -0.33));
  for (const sx of [-1, 1]) for (const y of [0.92, 1.04, 1.16, 1.28]) { const r = 0.4 - (y - 0.67) * 0.06 / 0.66 * 1; g.add(M(sph(0.032, 8, 6), gold, sx * 0.11, y, 0.08 - Math.sqrt(r * r - 0.0121) - 0.005)); }
  g.add(M(new THREE.BoxGeometry(0.05, 0.5, 0.02), white, 0, 1.08, -0.32 + 0.01, 1, 1, 1, 0.06, 0, 0));  // vit list fram
  // vitt bandolär snett över bröstet och ryggen
  const sash = tor(0.385, 0.03, 4, 32).rotateX(PI / 2); sash.scale(1 / Math.cos(0.55), 1, 1.0); sash.rotateZ(0.55);
  g.add(M(sash, white, 0, 1.02, 0.08, 1, 1, 0.98));
  // rockskört bak
  for (const sx of [-1, 1]) g.add(M(new THREE.BoxGeometry(0.2, 0.32, 0.04), jacket, sx * 0.12, 0.62, 0.47, 1, 1, 1, 0.35, 0, sx * 0.08));
  // epåletter med frans
  for (const sx of [-1, 1]) {
    const e = grp(g, sx * 0.34, 1.37, 0.08, 0, 0, -sx * 0.25);
    e.add(M(cyl(0.13, 0.13, 0.05, 14), gold));
    for (let i = 0; i < 9; i++) { const a = sx * (PI / 2) - PI * 0.8 + i * PI * 1.6 / 8; e.add(M(cyl(0.012, 0.012, 0.1, 4), gold, Math.sin(a) * 0.12, -0.06, Math.cos(a) * 0.12)); }
  }
  legPair(g, pants, black, { r: 0.13, fs: [1, 1.1, 1.4] });
  for (const sx of [-0.18, 0.18]) g.add(M(cyl(0.15, 0.15, 0.06, 12).rotateX(PI / 2), gold, sx, 0.67, -0.6));
  const arms = armPair(g, (a) => {
    a.add(M(cyl(0.1, 0.09, 0.42, 12), jacket, 0, -0.24, -0.02));
    a.add(M(cyl(0.105, 0.105, 0.07, 12), gold, 0, -0.44, -0.02));
    a.add(M(sph(0.1, 12, 9), white, 0, -0.55, -0.03));
  }, { x: 0.43, y: 1.25, rx: -0.22, spread: 0.2 });
  const head = grp(g, 0, 1.72, 0.06);
  head.add(M(cyl(0.26, 0.27, 0.42, 18), paint));
  const jaw = grp(head, 0, -0.24, -0.02);
  jaw.add(M(new THREE.BoxGeometry(0.44, 0.18, 0.44), paint));
  jaw.add(M(new THREE.BoxGeometry(0.28, 0.07, 0.02), white, 0, 0.06, -0.225));
  for (const x of [-0.07, 0, 0.07]) jaw.add(M(new THREE.BoxGeometry(0.008, 0.07, 0.025), ink, x, 0.06, -0.225));
  jaw.add(M(lumpy(sph(0.2, 14, 10), 0.015, 3, 30), beard, 0, -0.12, 0, 1.25, 0.55, 1.15));    // vitt skägg under käken
  for (const sx of [-1, 1]) jaw.add(M(lumpy(sph(0.1, 10, 8), 0.01, 4, 30), beard, sx * 0.22, -0.02, 0.02, 0.6, 1.2, 1.6));
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.045, 10, 8), ink, sx * 0.1, 0.06, -0.25, 1, 1.3, 0.5));
    head.add(M(sph(0.015, 6, 4), white, sx * 0.1 + 0.015, 0.08, -0.27));
    head.add(M(cap(0.025, 0.08, 6).rotateZ(PI / 2), white, sx * 0.11, 0.14, -0.26, 1, 1, 1, 0, 0, -sx * 0.25));   // vita ögonbryn
    head.add(M(cyl(0.065, 0.065, 0.01, 14).rotateX(PI / 2), cheek, sx * 0.17, -0.06, -0.245, 1, 1, 1, 0, sx * 0.5, 0));
    head.add(M(cap(0.03, 0.1, 6).rotateZ(PI / 2), black, sx * 0.07, -0.08, -0.29, 1, 1, 1, 0, 0, sx * 0.3));   // mustasch
    head.add(M(lumpy(sph(0.09, 10, 8), 0.01, 5 + sx, 30), beard, sx * 0.22, 0.0, 0.12, 0.8, 1.3, 1.2));         // vitt hår bak
  }
  head.add(M(sph(0.055, 10, 8), paint, 0, -0.01, -0.29, 1, 1.2, 1));
  // shakon: hög svart, guldplåt fram, visir, plym
  const hat = grp(head, 0, 0.2, 0);
  hat.add(M(cyl(0.3, 0.27, 0.62, 20), black, 0, 0.31, 0));
  hat.add(M(cyl(0.305, 0.305, 0.05, 20), gold, 0, 0.6, 0), M(cyl(0.275, 0.275, 0.05, 20), gold, 0, 0.03, 0));
  hat.add(M(new THREE.CylinderGeometry(0.33, 0.33, 0.025, 18, 1, false, PI / 2, PI), black, 0, 0.0, -0.02, 1, 1, 1, -0.15, 0, 0));
  hat.add(M(new THREE.OctahedronGeometry(0.09), gold, 0, 0.32, -0.285, 1, 1.15, 0.35));
  hat.add(M(cyl(0.035, 0.035, 0.08, 8), gold, 0, 0.66, -0.14));
  hat.add(M(sph(0.08, 10, 8), white, 0, 0.82, -0.1, 0.9, 2.2, 0.9, 0.25, 0, 0), M(sph(0.05, 8, 6), jacket, 0, 0.98, -0.06, 0.9, 1.6, 0.9));
  return { head, hat, arms, coat: jacket, idle(t) { jaw.position.y = -0.24 - Math.max(0, Math.sin(t * 5)) ** 4 * 0.05; } };
}

// ---------- 9 Isbjörnen: stor vit lurvig björn, svart nos, trampdynor, blå stickad mössa och halsduk ----------
function isbjorn(g) {
  const fur = furM(0xf2f4f8), furD = furM(0xc9d2de), cream = gl(0xf7f0de, { roughness: 0.75 }), nose = gl(0x1b1b24, { roughness: 0.18 }), ink = gl(0x15151b, { roughness: 0.12 });
  const pad = gl(0x3a3d4a, { roughness: 0.55 }), claw = gl(0x2a2a33, { roughness: 0.35 }), knit = gl(0x2e7dd1, { roughness: 0.9 }), knitL = gl(0xf3f6fb, { roughness: 0.9 });
  const pink = gl(0xffb3c4, { roughness: 0.7 }), mouth = gl(0x2a1a22, { roughness: 0.4 }), white = gl(0xffffff, { roughness: 0.1 });
  // stor rund kropp, krämvit mage, puckel bakom nacken
  g.add(M(shag(0.5, 0.03, 21, 2), fur, 0, 0.98, 0.12, 1.08, 1.04, 0.95));
  g.add(M(shag(0.3, 0.025, 25, 1), fur, 0, 1.34, 0.2, 1.3, 0.6, 1.0));
  // tjocka ben och stora tassar med trampdynor framåt
  legPair(g, fur, null, { r: 0.15, len: 0.34, x: 0.2 });
  for (const sx of [-0.21, 0.21]) {
    g.add(M(shag(0.17, 0.02, 7 + sx * 10, 1), fur, sx, 0.7, -0.76, 1.1, 1.0, 1.2));
    g.add(M(sph(0.075, 10, 8), pad, sx, 0.66, -0.95, 1.25, 1.0, 0.35));
    for (const cx of [-0.075, 0, 0.075]) { g.add(M(sph(0.034, 8, 6), pad, sx + cx, 0.79 - Math.abs(cx) * 0.4, -0.92, 1, 1, 0.45)); g.add(M(new THREE.ConeGeometry(0.018, 0.06, 5), claw, sx + cx, 0.86 - Math.abs(cx) * 0.4, -0.88, 1, 1, 1, -0.5)); }
  }
  g.add(M(shag(0.1, 0.015, 29, 1), fur, 0, 0.64, 0.6));                                   // liten svans
  const arms = armPair(g, (a, sx) => {
    a.add(M(cap(0.14, 0.3, 10), fur, 0, -0.24, -0.04));
    a.add(M(shag(0.15, 0.02, 30 + sx, 1), fur, 0, -0.56, -0.07, 1, 0.95, 1.05));
    a.add(M(sph(0.06, 8, 6), pad, 0, -0.6, -0.2, 1.2, 1, 0.4, -0.5));
    for (const cx of [-0.06, 0, 0.06]) a.add(M(new THREE.ConeGeometry(0.02, 0.07, 5), claw, cx, -0.69, -0.14, 1, 1, 1, -2.2));
  }, { x: 0.5, y: 1.2, z: 0.08, rx: -0.45, spread: 0.32 });
  // blå stickad halsduk med vit rand och en flik som fladdrar bakåt
  g.add(M(tor(0.27, 0.075, 8, 24).rotateX(PI / 2), knit, 0, 1.46, 0.08, 1.05, 1, 1));
  g.add(M(tor(0.28, 0.035, 6, 24).rotateX(PI / 2), knitL, 0, 1.46, 0.08, 1.06, 1, 1));
  const tail = grp(g, -0.14, 1.44, 0.4, -0.7, 0, -0.15);
  [knit, knitL, knit, knitL, knit].forEach((m, i) => tail.add(M(new THREE.BoxGeometry(0.17, 0.11, 0.05), m, 0, -0.06 - i * 0.11, 0)));
  for (let i = 0; i < 4; i++) tail.add(M(new THREE.BoxGeometry(0.025, 0.07, 0.03), knit, -0.06 + i * 0.04, -0.62, 0));
  // huvudet: runt och lurvigt, krämvit nos, små pärlögon, runda öron
  const head = grp(g, 0, 1.76, 0.02);
  head.add(M(shag(0.34, 0.022, 27, 2), fur, 0, 0, 0, 1.06, 0.96, 1));
  for (const sx of [-1, 1]) head.add(M(shag(0.14, 0.02, 28 + sx, 1), fur, sx * 0.24, -0.12, -0.08, 1, 0.9, 0.9));   // lurviga kinder
  head.add(M(sph(0.17, 16, 12), cream, 0, -0.1, -0.26, 1.08, 0.82, 1.05));
  head.add(M(sph(0.07, 12, 9), nose, 0, -0.04, -0.43, 1.45, 0.95, 0.9));
  head.add(M(sph(0.02, 6, 4), white, 0.03, -0.01, -0.49));
  head.add(M(cyl(0.01, 0.01, 0.06, 5), mouth, 0, -0.12, -0.43));
  head.add(M(smile(0.055, 0.013), mouth, 0, -0.13, -0.42, 1, 1, 1, -0.45));
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.05, 10, 8), ink, sx * 0.13, 0.06, -0.29, 1, 1.15, 0.6));
    head.add(M(sph(0.016, 6, 4), white, sx * 0.13 + 0.018, 0.08, -0.32));
    head.add(M(cap(0.022, 0.08, 6).rotateZ(PI / 2), furD, sx * 0.13, 0.14, -0.3, 1, 1, 1, 0, 0, sx * 0.32));   // bestämda ögonbryn
    head.add(M(sph(0.045, 8, 6), pink, sx * 0.2, -0.08, -0.26, 1, 0.7, 0.4));
    head.add(M(sph(0.1, 12, 9), fur, sx * 0.29, 0.17, 0.04, 1, 1, 0.6));                // öron
    head.add(M(sph(0.06, 10, 8), pink, sx * 0.29, 0.17, -0.005, 1, 1, 0.35));
  }
  // mössan med tofs (spelet lutar den bakåt i farten)
  const hat = grp(head, 0, 0.2, 0.03);
  const h2 = grp(hat, 0, 0, 0, -0.12, 0, 0.1);
  h2.add(M(sph(0.255, 18, 10, 0, PI * 2, 0, PI / 2), knit, 0, 0.0, 0, 1, 0.95, 1));
  h2.add(M(tor(0.25, 0.05, 6, 22).rotateX(PI / 2), knitL, 0, 0.02, 0));
  h2.add(M(tor(0.205, 0.02, 4, 20).rotateX(PI / 2), knitL, 0, 0.15, 0));
  h2.add(M(shag(0.085, 0.015, 31, 1), knitL, 0, 0.27, 0));
  return { head, hat, arms, coat: fur, idle(t) { head.rotation.y = Math.sin(t * 0.9) * 0.08; head.rotation.x = Math.max(0, Math.sin(t * 2.5)) ** 6 * -0.08; tail.rotation.x = -0.7 + Math.sin(t * 6) * 0.15; } };
}

// ---------- 10 Snöugglan: vit med mörka fläckar, stora gula ögon, vingar som glidflygplan, gula fluffiga fötter ----------
function uggla(g) {
  const wht = gl(0xf2f5fa, { roughness: 0.75 }), face = gl(0xfdfeff, { roughness: 0.7 }), spk = gl(0x4a4652, { roughness: 0.8 }), feather = gl(0xe4e9f1, { roughness: 0.75 });
  const eyeY = gl(0xffc81e, { emissive: 0xffa800, emissiveIntensity: 0.25, roughness: 0.2 }), ink = gl(0x101015, { roughness: 0.1 }), beak = gl(0x34343e, { roughness: 0.3 });
  const talon = gl(0x22222a, { roughness: 0.3 }), white = gl(0xffffff, { roughness: 0.08 });
  // päronformad kropp; fläckarna sitter tätt på ryggen och glest på bröstet
  const BC = [0, 1.04, 0.08], BR = [0.44, 0.53, 0.42];
  g.add(M(sph(0.44, 22, 16), wht, BC[0], BC[1], BC[2], 1, 1.2, 0.95));
  g.add(M(sph(0.3, 16, 12), face, 0, 0.98, -0.18, 1.0, 1.25, 0.6));
  const back = [];
  for (let r = 0; r < 7; r++) for (let k = 0; k < 9; k++) { if ((r * 7 + k * 3) % 3 === 0) continue; back.push([-1.95 + k * 0.49 + (r % 2) * 0.245, -0.6 + r * 0.21, 0.8 + ((r * 3 + k * 5) % 4) * 0.15]); }
  for (const [a, e] of [[2.75, -0.35], [-2.8, -0.15], [2.9, 0.05], [-2.6, -0.5], [2.5, 0.15], [-2.45, 0.3]]) back.push([a, e, 0.7]);
  flecks(g, back, spk, BC, BR, 0.034, [1.6, 0.7, 0.22]);
  // fötter: fluffiga ben och svarta klor framåt
  legPair(g, wht, null, { r: 0.12, len: 0.3, x: 0.17 });
  for (const sx of [-0.18, 0.18]) {
    g.add(M(lumpy(sph(0.13, 12, 9), 0.012, 3 + sx * 10, 20), face, sx, 0.66, -0.72, 1, 0.85, 1.2));
    for (const cx of [-0.06, 0, 0.06]) g.add(M(new THREE.ConeGeometry(0.02, 0.11, 6), talon, sx + cx, 0.62, -0.86, 1, 1, 1, -PI / 2 - 0.5, 0, 0));
  }
  // stjärten: en solfjäder av fjädrar över släden
  const tail = grp(g, 0, 0.74, 0.42, 1.2, 0, 0);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.22; tail.add(M(sph(0.08, 10, 6), i % 2 ? wht : feather, Math.sin(a) * 0.12, 0.22, 0, 1, 3.0, 0.3, 0, 0, -a)); }
  flecks(tail, [[0, 0.2], [0.25, 0.5], [-0.25, 0.5], [0, 0.75]], spk, [0, 0.22, 0], [0.16, 0.24, 0.03], 0.035, [1.7, 0.7, 0.3]);
  // vingarna: platta i yz-planet så de ligger mot sidorna och blir glidvingar när armarna lyfts
  const arms = armPair(g, (a, sx) => {
    const WC = [0, -0.32, 0.03], WR = [0.11, 0.4, 0.21];
    a.add(M(sph(0.2, 16, 12), wht, WC[0], WC[1], WC[2], 0.55, 2.0, 1.05));
    for (let i = 0; i < 5; i++) { const z = -0.12 + i * 0.07; a.add(M(sph(0.055, 8, 6), i % 2 ? feather : wht, 0, -0.66 + Math.abs(i - 1.5) * 0.03, z + 0.03, 0.45, 3.0, 1, 0.25 - i * 0.1, 0, 0)); }
    for (let i = 0; i < 4; i++) a.add(M(sph(0.03, 6, 4), spk, sx * 0.016, -0.86 + Math.abs(i - 1.5) * 0.03, -0.08 + i * 0.07, 0.5, 1.8, 0.9, 0.25 - i * 0.1, 0, 0));   // mörka vingspetsar
    const L = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) L.push([sx * (PI / 2 + (k - 1.5) * 0.45 + (r % 2) * 0.2), -0.75 + r * 0.42, 0.85 + ((r + k) % 3) * 0.15]);
    flecks(a, L, spk, WC, WR, 0.03, [1.6, 0.7, 0.22]);
  }, { x: 0.43, y: 1.3, z: 0.1, rx: -0.25, spread: 0.22 });
  // huvudet: runt utan hals, vit ansiktsskiva, stora gula ögon, liten näbb bland fjädrarna
  const head = grp(g, 0, 1.72, 0.04);
  head.add(M(sph(0.36, 22, 16), wht, 0, 0, 0, 1.08, 0.95, 1));
  head.add(M(sph(0.3, 20, 14), face, 0, -0.03, -0.15, 1.12, 0.92, 0.6));
  flecks(head, [[0, 0.2], [0.5, 0.35], [-0.5, 0.35], [0.9, 0.1], [-0.9, 0.1], [0.3, 0.7], [-0.3, 0.7], [0, 0.95], [1.2, 0.5], [-1.2, 0.5], [0.25, -0.15], [-0.25, -0.15]], spk, [0, 0, 0], [0.39, 0.34, 0.36], 0.03, [1.6, 0.7, 0.22]);
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.115, 16, 12), eyeY, sx * 0.14, 0.02, -0.3, 1, 1, 0.5));
    head.add(M(tor(0.115, 0.013, 5, 20), ink, sx * 0.14, 0.02, -0.305));
    head.add(M(sph(0.066, 12, 9), ink, sx * 0.14, 0.012, -0.335, 1, 1, 0.45));
    head.add(M(sph(0.025, 6, 4), white, sx * 0.14 + 0.035, 0.05, -0.362));
    head.add(M(sph(0.124, 14, 6, 0, PI * 2, 0, PI / 2), face, sx * 0.14, 0.1, -0.29, 1, 0.8, 0.55, -0.3, 0, -sx * 0.18));   // ögonlocken – en aning stränga
  }
  head.add(M(new THREE.ConeGeometry(0.04, 0.12, 8), beak, 0, -0.08, -0.36, 1, 1, 0.8, -2.55, 0, 0));
  for (const sx of [-1, 1]) head.add(M(sph(0.06, 8, 6), face, sx * 0.045, -0.06, -0.34, 1, 0.8, 0.6));   // fjäderborst kring näbben
  // "hatten": en liten fjädertofs som lyfts i farten
  const hat = grp(head, 0, 0.31, 0.06);
  for (const [x, r, s] of [[0, 0, 1], [-0.05, 0.35, 0.8], [0.05, -0.35, 0.8]]) hat.add(M(sph(0.05, 8, 6), feather, x, 0.07 * s, 0, 0.5, 2.0 * s, 0.35, -0.5, 0, r));
  return { head, hat, arms, coat: wht, idle(t) { head.rotation.y = Math.sin(t * 0.7) * 0.45 * Math.min(1, Math.abs(Math.sin(t * 0.35)) * 2); tail.rotation.z = Math.sin(t * 2) * 0.06; } };
}

// ---------- 11 Norrskensälvan: liten lysande alv, gröna/lila norrskensband som hår och mantel, älvvingar, stjärnstav ----------
function alva(g) {
  const tunic = gl(0x3dffb0, { emissive: 0x16c98a, emissiveIntensity: 0.22, roughness: 0.35 }), violet = gl(0xa86bff, { emissive: 0x7a3df0, emissiveIntensity: 0.45, roughness: 0.3 });
  const skin = gl(0xeafff6, { emissive: 0x3dffb0, emissiveIntensity: 0.1, roughness: 0.45 }), hair = gl(0x7dffd6, { emissive: 0x2fe0a8, emissiveIntensity: 0.45, roughness: 0.35 });
  const legg = gl(0x5a3fb0, { roughness: 0.5 }), eyeC = gl(0x6a2fd6, { roughness: 0.15 }), blush = gl(0xff9ad8, { roughness: 0.6 }), lip = gl(0xff6ab8, { roughness: 0.3 });
  const spark = glowM(0xe8fff6, 1.3), starM = glowM(0xfff2a6, 1.1), wingM = gl(0xd6c2ff, { emissive: 0xa86bff, emissiveIntensity: 0.6, roughness: 0.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const band = [0x3dffb0, 0x2fd8e8, 0xa86bff, 0xff6ad5].map((c) => gl(c, { emissive: c, emissiveIntensity: 0.55, roughness: 0.3, side: THREE.DoubleSide }));
  // kroppen: kort tunika med bladfåll i grönt och lila, lila bälte med stjärnspänne
  g.add(M(sph(0.34, 18, 14), tunic, 0, 1.0, 0.08, 0.95, 1.15, 0.85));
  g.add(M(tor(0.31, 0.035, 6, 22).rotateX(PI / 2), violet, 0, 0.88, 0.08, 0.98, 1, 0.88));
  g.add(M(star(0.07, 0.03), starM, 0, 0.88, -0.22));
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; g.add(M(new THREE.ConeGeometry(0.09, 0.22, 4), i % 2 ? violet : tunic, Math.sin(a) * 0.3, 0.72, 0.08 + Math.cos(a) * 0.27, 1, 1, 0.35, PI - Math.cos(a) * 0.4, a, Math.sin(a) * 0.4)); }
  // ben med lila strumpbyxor och spetsiga uppvikta skor med en glödande pärla
  legPair(g, legg, null, { r: 0.09, len: 0.36, x: 0.15 });
  for (const sx of [-0.15, 0.15]) {
    g.add(M(sph(0.1, 12, 9), violet, sx, 0.64, -0.72, 1, 0.85, 1.3));
    g.add(M(new THREE.ConeGeometry(0.065, 0.2, 8), violet, sx, 0.72, -0.88, 1, 1, 1, -1.1));
    g.add(M(sph(0.03, 8, 6), spark, sx, 0.8, -0.94));
  }
  // krage av kronblad i lila och grönt
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; g.add(M(new THREE.ConeGeometry(0.07, 0.16, 4), i % 2 ? tunic : violet, Math.sin(a) * 0.16, 1.37, 0.08 + Math.cos(a) * 0.14, 1, 1, 0.3, PI - Math.cos(a) * 1.1, a, Math.sin(a) * 1.1)); }
  // manteln: tre breda norrskensband från axlarna som böljar ner över släden
  const capeG = grp(g, 0, 1.32, 0.22);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.15, w = 0.05 * (i - 1);
    capeG.add(M(ribbon([[x, 0.04, -0.03], [x * 1.2 + w, -0.14, 0.2], [x * 1.5, -0.36, 0.42], [x * 1.9 + w, -0.5, 0.68], [x * 2.2, -0.58, 0.98]], 0.22, { seg: 24, end: 0.45 }), band[[0, 2, 1][i]]));
  }
  // älvvingar på ryggen
  const wings = grp(g, 0, 1.3, 0.32);
  for (const sx of [-1, 1]) {
    wings.add(M(sph(0.28, 14, 8), wingM, sx * 0.26, 0.2, 0.06, 1.2, 0.48, 0.06, 0, -sx * 0.45, sx * 0.6));
    wings.add(M(sph(0.19, 12, 8), wingM, sx * 0.2, -0.08, 0.06, 1.2, 0.48, 0.06, 0, -sx * 0.45, -sx * 0.4));
  }
  const arms = armPair(g, (a, sx) => {
    a.add(M(cap(0.07, 0.32), tunic, 0, -0.24, -0.04));
    a.add(M(tor(0.075, 0.03, 6, 14).rotateX(PI / 2), violet, 0, -0.44, -0.05));
    a.add(M(sph(0.07, 12, 9), skin, 0, -0.52, -0.07));
    if (sx > 0) { // stjärnstav
      const s = grp(a, 0, -0.52, -0.09, -0.35, 0, -0.5);
      s.add(M(cyl(0.015, 0.015, 0.6, 6), violet, 0, 0.12, 0), M(star(0.11, 0.035), starM, 0, 0.48, 0), M(tor(0.14, 0.009, 4, 20), spark, 0, 0.48, 0));
    }
  }, { x: 0.33, y: 1.2, z: 0.08, rx: -0.4, spread: 0.32 });
  // huvudet: stort med stora lila ögon, spetsiga öron, glödande hår och diadem
  const head = grp(g, 0, 1.6, 0.04);
  head.add(M(sph(0.3, 20, 16), skin));
  head.add(M(sph(0.315, 18, 14), hair, 0, 0.07, 0.07, 1.03, 0.98, 0.95));
  head.add(M(sph(0.15, 12, 8), hair, 0.09, 0.22, -0.18, 1.4, 0.5, 0.8, 0, 0, -0.35));   // lugg åt sidan
  eyes(head, 0.11, 0.0, -0.25, 0.08, eyeC, { pr: 0.06 });
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.045, 8, 6), blush, sx * 0.19, -0.09, -0.23, 1, 0.7, 0.4));
    head.add(M(new THREE.ConeGeometry(0.07, 0.36, 8), skin, sx * 0.35, 0.06, 0.02, 1, 1, 0.45, 0, 0, -sx * (PI / 2 - 0.55)));   // spetsiga öron
    head.add(M(sph(0.022, 6, 4), spark, sx * 0.28, -0.04, -0.02));                                                              // glimtande örhängen
  }
  head.add(M(smile(0.06, 0.014), lip, 0, -0.12, -0.27, 1, 1, 1, -0.35));
  const tiara = grp(head, 0, 0.17, -0.02, -0.25, 0, 0);
  tiara.add(M(tor(0.27, 0.014, 4, 24).rotateX(PI / 2), violet));
  tiara.add(M(new THREE.OctahedronGeometry(0.045), spark, 0, 0.03, -0.27, 1, 1.5, 0.6));
  // "hatten": håret som norrskensband som fladdrar bakåt i farten
  const hat = grp(head, 0, 0.12, 0.15), h2 = grp(hat, 0, 0, 0, 0.1, 0, 0);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.1, w = 0.06 * (i % 2 ? 1 : -1);
    h2.add(M(ribbon([[x, 0.1, -0.08], [x * 1.3, 0.04, 0.18], [x * 1.6 + w, -0.06, 0.42], [x * 1.9 - w, -0.04, 0.66], [x * 2.3 + w, -0.16, 0.92]], 0.17, { seg: 24, end: 0.2, twist: 0.35 * (i % 2 ? 1 : -1) }), band[[0, 3, 1, 2][i]]));
  }
  // glitter runt älvan
  const sparks = grp(g);
  for (let i = 0; i < 10; i++) { const a = i * 2.4, y = 0.8 + ((i * 5) % 7) * 0.15, r = 0.5 + (i % 3) * 0.08; const s = M(new THREE.OctahedronGeometry(0.03 + (i % 3) * 0.01), i % 2 ? spark : band[(i >> 1) % 4], Math.sin(a) * r, y, 0.1 + Math.cos(a) * r, 1, 1.6, 1, i, i * 0.7, 0); s.userData.keep = true; sparks.add(s); }
  return {
    head, hat, arms, coat: tunic,
    idle(t) { sparks.children.forEach((s, i) => s.scale.setScalar(0.5 + 0.7 * Math.abs(Math.sin(t * 3.4 + i * 1.3)))); capeG.rotation.x = Math.sin(t * 4) * 0.05; wings.rotation.y = Math.sin(t * 14) * 0.12; h2.rotation.z = Math.sin(t * 3) * 0.06; },
  };
}

// ---------- 12 Frostjätten (bossen): stor isblå jätte, iskristallkrona, istappsskägg, ispansar på axlarna, pälsväst ----------
function frostjatte(g) {
  const skin = gl(0x7fb8e6, { roughness: 0.5, flatShading: true }), skinD = gl(0x5b93c8, { roughness: 0.5, flatShading: true }), vest = furM(0x2b4a78), furW = furM(0xe6f6ff);
  const ice = gl(0xbff2ff, { emissive: 0x6fcfff, emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.15 }), eyeG = glowM(0xd8fbff, 0.9), pupil = gl(0x123a7a, { roughness: 0.2 });
  const belt = gl(0x3a2e34, { roughness: 0.5 }), mouth = gl(0x1c2a4a, { roughness: 0.5 }), tooth = gl(0xf4fbff, { roughness: 0.25 }), gem = glowM(0x6fe6ff, 1.0);
  // bred bål: pälsväst över bar isblå bröstkorg
  g.add(M(shag(0.52, 0.03, 41, 2), vest, 0, 1.08, 0.12, 1.15, 1.08, 0.9));
  g.add(M(lumpy(sph(0.34, 16, 12), 0.012, 43, 9), skin, 0, 1.2, -0.17, 1.15, 1.05, 0.6));
  for (const sx of [-1, 1]) g.add(M(sph(0.17, 12, 9), skin, sx * 0.14, 1.28, -0.33, 1.1, 0.8, 0.45));   // bröstmuskler
  for (const sx of [-1, 1]) g.add(M(cap(0.055, 0.5, 6), furW, sx * 0.24, 1.2, -0.35, 1, 1, 0.8, -0.3, 0, -sx * 0.32));   // vit pälskant längs västen
  g.add(M(tor(0.5, 0.06, 6, 26).rotateX(PI / 2), belt, 0, 0.84, 0.12, 1.06, 1, 0.84));
  g.add(M(new THREE.OctahedronGeometry(0.1), ice, 0, 0.84, -0.32, 1.3, 1, 0.5));
  // ryggens istaggar (syns från spelkameran bakifrån)
  for (const [x, y, z, h, r] of [[0, 1.42, 0.6, 0.5, 0.7], [-0.22, 1.22, 0.62, 0.38, 0.95], [0.22, 1.24, 0.62, 0.4, 0.95], [0, 1.08, 0.68, 0.34, 1.05]]) g.add(M(new THREE.ConeGeometry(0.09, h, 5), ice, x, y, z, 1, 1, 1, r, 0, -x * 1.5));
  // axlarna: snöpäls och ispansar
  for (const sx of [-1, 1]) {
    g.add(M(shag(0.22, 0.025, 45 + sx, 1), furW, sx * 0.5, 1.5, 0.1, 1.15, 0.6, 1.05));
    for (const [dx, dz, h, r] of [[0, 0, 0.42, 0.35], [0.1, 0.12, 0.3, 0.75], [0.06, -0.12, 0.28, 0.6], [-0.1, 0.06, 0.24, 0.1]]) g.add(M(new THREE.ConeGeometry(0.075, h, 5), ice, sx * (0.52 + dx), 1.6 + h * 0.3, 0.1 + dz, 1, 1, 1, dz * 2, 0, -sx * r));
  }
  // tjocka ben och stora pälsstövlar
  legPair(g, vest, null, { r: 0.17, len: 0.36, x: 0.23 });
  for (const sx of [-0.24, 0.24]) {
    g.add(M(shag(0.2, 0.025, 47 + sx * 10, 1), furW, sx, 0.7, -0.8, 1.05, 0.95, 1.2));
    g.add(M(new THREE.ConeGeometry(0.05, 0.14, 4), ice, sx, 0.88, -0.86, 1, 1, 1, -0.3));
  }
  const arms = armPair(g, (a, sx) => {
    a.add(M(cap(0.15, 0.34, 10), skin, 0, -0.26, -0.04));
    a.add(M(cyl(0.165, 0.175, 0.2, 10), vest, 0, -0.5, -0.05));
    a.add(M(tor(0.17, 0.04, 5, 14).rotateX(PI / 2), furW, 0, -0.41, -0.05));
    for (const [y, an] of [[-0.48, 0], [-0.54, 0.9], [-0.54, -0.9]]) a.add(M(new THREE.ConeGeometry(0.04, 0.16, 4), ice, sx * Math.cos(an) * 0.17, y, -0.05 + Math.sin(an) * 0.17, 1, 1, 1, Math.sin(an) * 1.3, 0, -sx * Math.cos(an) * 1.3));
    a.add(M(lumpy(sph(0.17, 12, 9), 0.012, 49 + sx, 12), skin, 0, -0.7, -0.08, 1, 1.05, 1.05));
    for (const cx of [-0.075, -0.025, 0.025, 0.075]) a.add(M(sph(0.04, 6, 5), skinD, cx, -0.72, -0.24));
  }, { x: 0.6, y: 1.38, z: 0.08, rx: -0.45, spread: 0.3 });
  // huvudet: kantigt isblått, buskiga bryn, lysande ögon, stor näsa, skägg av is och snö
  const head = grp(g, 0, 1.94, 0.0);
  head.add(M(sph(0.3, 16, 12), skin, 0, 0, 0, 1.05, 1.08, 0.95));
  head.add(M(shag(0.28, 0.03, 51, 1), furW, 0, 0.06, 0.1, 1.15, 1.0, 1.0));             // vilt vitt hår bak
  head.add(M(lumpy(sph(0.27, 14, 10), 0.02, 53, 12), furW, 0, -0.27, -0.12, 1.2, 1.25, 0.82));
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.075, h = 0.2 + (3 - Math.abs(i - 3)) * 0.06 + (i % 2) * 0.03; head.add(M(new THREE.ConeGeometry(0.04, h, 5), ice, x, -0.52 - h / 2 + Math.abs(x) * 0.5, -0.2 + Math.abs(x) * 0.25, 1, 1, 1, PI + 0.15, 0, x * 0.6)); }
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.05, 10, 8), eyeG, sx * 0.11, 0.05, -0.26, 1.15, 0.85, 0.5));
    head.add(M(sph(0.024, 8, 6), pupil, sx * 0.105, 0.045, -0.285, 1, 1.1, 0.5));
    head.add(M(lumpy(cap(0.055, 0.14, 8).rotateZ(PI / 2), 0.012, 55 + sx, 25), furW, sx * 0.12, 0.13, -0.27, 1, 1, 0.8, 0, 0, sx * 0.35));   // arga buskiga bryn
    head.add(M(lumpy(cap(0.06, 0.14, 8), 0.01, 57 + sx, 25), furW, sx * 0.1, -0.14, -0.3, 1, 1, 0.9, 0, 0, sx * 1.15));                       // mustasch
    head.add(M(sph(0.07, 8, 6), skin, sx * 0.31, 0.0, 0.02, 0.5, 1, 0.8));                                                                     // öron
  }
  head.add(M(sph(0.085, 12, 9), skinD, 0, -0.04, -0.32, 1, 1.05, 1));
  head.add(M(frown(0.08, 0.02), mouth, 0, -0.22, -0.31, 1, 1, 1, -0.3));
  for (const sx of [-1, 1]) head.add(M(new THREE.ConeGeometry(0.02, 0.06, 5), tooth, sx * 0.05, -0.17, -0.32));
  // "hatten": iskristallkronan, högst fram, med en lysande sten
  const hat = grp(head, 0, 0.24, 0.0);
  const crown = grp(hat, 0, 0, 0, -0.1, 0, 0);
  crown.add(M(tor(0.24, 0.035, 5, 22).rotateX(PI / 2), ice));
  for (let i = 0; i < 9; i++) { const a = PI + i * PI * 2 / 9, f = Math.cos(i * PI * 2 / 9), h = 0.2 + 0.16 * (f + 1) / 2 + (i % 2) * 0.05; crown.add(M(new THREE.ConeGeometry(0.055, h, 4), ice, Math.sin(a) * 0.24, h / 2, Math.cos(a) * 0.24, 1, 1, 1, 0, a, 0)); }
  crown.add(M(new THREE.OctahedronGeometry(0.05), gem, 0, 0.06, -0.26, 1, 1.4, 0.6));
  return { head, hat, arms, coat: skin, idle(t) { head.rotation.y = Math.sin(t * 0.6) * 0.07; head.rotation.z = Math.sin(t * 0.45) * 0.03; } };
}

// ================= Pepparkaksbergen (w: 3 i cast.js, EXPANSION-3.md E2) =================
// ---------- 13 Marsipangrisen: rund rosa gris med chokladögon, röd rosett och en liten tomteluva ----------
function marsipan(g) {
  const pig = gl(0xffb6c8, { roughness: 0.55 }), pigD = gl(0xf28aa6, { roughness: 0.55 }), choc = gl(0x3a2216, { roughness: 0.25 }), white = gl(0xffffff, { roughness: 0.1 });
  const bow = gl(0xd8283b, { roughness: 0.4 }), green = gl(0x5fb85a, { roughness: 0.5 }), fur = gl(0xfff8ee, { roughness: 0.9 });
  g.add(M(sph(0.52, 20, 16), pig, 0, 0.98, 0.1, 1.08, 1.0, 1.05));                       // runda kroppen
  g.add(M(sph(0.3, 16, 12), pigD, 0, 0.86, -0.3, 1.1, 0.8, 0.5));                        // magen
  legPair(g, pig, null, { r: 0.13, len: 0.26, x: 0.22 });
  for (const sx of [-0.22, 0.22]) { g.add(M(cyl(0.12, 0.13, 0.12, 12), choc, sx, 0.68, -0.74, 1, 1, 1, PI / 2)); g.add(M(sph(0.12, 12, 9), pig, sx, 0.7, -0.66)); }
  // knorren: en spiral bak
  const tail = [], n = 14; for (let i = 0; i <= n; i++) { const a = i / n * PI * 3; tail.push([Math.cos(a) * 0.06 * (1 - i / n * 0.4), 1.0 + i * 0.012, 0.66 + Math.sin(a) * 0.06 + i * 0.01]); }
  g.add(M(tube(tail, 0.022, 30, 5), pigD));
  const arms = armPair(g, (a) => { a.add(M(cap(0.11, 0.3, 10), pig, 0, -0.26, -0.04)); a.add(M(cyl(0.11, 0.12, 0.1, 12), choc, 0, -0.5, -0.05)); }, { x: 0.5, y: 1.16, spread: 0.36 });
  // rosett i halsen
  g.add(M(tor(0.3, 0.05, 6, 22).rotateX(PI / 2), bow, 0, 1.42, 0.08, 1.05, 1, 1));
  for (const sx of [-1, 1]) g.add(M(sph(0.11, 10, 8), bow, sx * 0.13, 1.4, -0.24, 1.2, 0.8, 0.5, 0, 0, sx * 0.4));
  g.add(M(sph(0.06, 8, 6), bow, 0, 1.4, -0.27));
  const head = grp(g, 0, 1.74, 0.02);
  head.add(M(sph(0.36, 18, 14), pig, 0, 0, 0, 1.05, 0.95, 1));
  head.add(M(cyl(0.15, 0.16, 0.16, 16), pigD, 0, -0.06, -0.36, 1.15, 1, 1, PI / 2));     // trynet
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.035, 8, 6), choc, sx * 0.06, -0.06, -0.45, 1, 1.4, 0.5));            // näsborrar
    head.add(M(sph(0.06, 10, 8), choc, sx * 0.14, 0.1, -0.3, 1, 1.2, 0.6));               // chokladögon
    head.add(M(sph(0.018, 6, 4), white, sx * 0.14 + 0.02, 0.13, -0.34));
    head.add(M(sph(0.06, 8, 6), pigD, sx * 0.22, -0.12, -0.27, 1, 0.7, 0.4));             // kinder
    head.add(M(new THREE.ConeGeometry(0.12, 0.2, 8), pig, sx * 0.25, 0.3, -0.02, 1, 1, 0.5, -0.3, 0, -sx * 0.5));   // öron
  }
  head.add(M(smile(0.07, 0.015), choc, 0, -0.2, -0.33, 1, 1, 1, -0.3));
  head.add(M(sph(0.045, 8, 6), green, 0.2, 0.3, -0.1));                                  // marsipanblad
  const hat = grp(head, 0, 0.26, 0.04);
  const h2 = grp(hat, 0, 0, 0, -0.2, 0, 0.15);
  h2.add(M(new THREE.ConeGeometry(0.2, 0.42, 14), bow, 0, 0.2, 0.05, 1, 1, 1, 0.4));
  h2.add(M(tor(0.2, 0.05, 6, 18).rotateX(PI / 2), fur, 0, 0.0, 0));
  h2.add(M(sph(0.07, 10, 8), fur, 0, 0.36, 0.2));
  return { head, hat, arms, coat: pig, idle(t) { head.rotation.z = Math.sin(t * 1.6) * 0.06; head.rotation.x = Math.sin(t * 3.1) * 0.03; } };
}

// ---------- 14 Polkagrisen: lång vit och röd randig karamellstång med kroken som hatt ----------
function polkagris(g) {
  const wh = gl(0xfdfbf7, { roughness: 0.22 }), rd = gl(0xe2223a, { roughness: 0.22 }), mint = gl(0x3fcf8e, { roughness: 0.3 }), ink = gl(0x22161a, { roughness: 0.15 });
  const white = gl(0xffffff, { roughness: 0.1 }), glove = gl(0xffffff, { roughness: 0.6 }), boot = gl(0xe2223a, { roughness: 0.4 });
  // kroppen: en tjock stång med sneda röda ränder
  g.add(M(cap(0.3, 0.5, 18), wh, 0, 1.0, 0.1, 1, 1, 0.92));
  for (let i = 0; i < 5; i++) g.add(M(tor(0.3, 0.045, 6, 22).rotateX(PI / 2), i % 2 ? mint : rd, 0, 0.74 + i * 0.13, 0.1, 1.02, 1, 0.94, 0.35, 0, 0));
  legPair(g, wh, null, { r: 0.09, len: 0.38, x: 0.16 });
  for (const sx of [-0.16, 0.16]) g.add(M(sph(0.12, 12, 9), boot, sx, 0.66, -0.76, 1, 0.8, 1.35));
  const arms = armPair(g, (a) => {
    a.add(M(cap(0.075, 0.34, 8), wh, 0, -0.24, -0.04));
    for (let i = 0; i < 3; i++) a.add(M(tor(0.078, 0.02, 5, 12).rotateX(PI / 2), rd, 0, -0.14 - i * 0.12, -0.04, 1, 1, 1, 0.4));
    a.add(M(sph(0.085, 10, 8), glove, 0, -0.5, -0.06));
  }, { x: 0.38, y: 1.24, spread: 0.4 });
  const head = grp(g, 0, 1.7, 0.04);
  // ansiktet: en rund pepparmintskaramell (vit med röda tårtbitar)
  head.add(M(sph(0.3, 18, 14), wh, 0, 0, 0, 1, 1, 0.9));
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; head.add(M(new THREE.CylinderGeometry(0.001, 0.1, 0.24, 3), rd, Math.sin(a) * 0.16, Math.cos(a) * 0.16, 0.18, 1, 1, 0.2, PI / 2, 0, -a)); }
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.06, 10, 8), white, sx * 0.1, 0.05, -0.26, 1, 1.2, 0.5));
    head.add(M(sph(0.035, 8, 6), ink, sx * 0.1, 0.04, -0.29, 1, 1.2, 0.5));
    head.add(M(sph(0.012, 6, 4), white, sx * 0.1 + 0.012, 0.06, -0.31));
  }
  head.add(M(smile(0.09, 0.016), ink, 0, -0.1, -0.26, 1, 1, 1, -0.25));
  // "hatten": stångens krok som böjer sig fram över huvudet
  const hat = grp(head, 0, 0.22, 0.06);
  const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI * 1.1; pts.push([0, 0.05 + Math.sin(a) * 0.24, 0.12 - (1 - Math.cos(a)) * 0.24]); }
  hat.add(M(tube(pts, 0.07, 28, 10), wh));
  for (let i = 1; i < 12; i += 2) { const [x, y, z] = pts[i]; hat.add(M(tor(0.072, 0.022, 5, 12), rd, x, y, z, 1, 1, 1, i / 12 * PI * 1.1)); }
  return { head, hat, arms, coat: wh, idle(t) { head.rotation.y = Math.sin(t * 1.4) * 0.12; hat.rotation.x = Math.sin(t * 3) * 0.05; } };
}

// ---------- 15 Sockerfén: rosa sockervaddsklänning, sockerkristallkrona och skimrande vingar ----------
function sockerfe(g) {
  const dress = gl(0xff9ccf, { roughness: 0.6 }), cloud = gl(0xffd6ec, { roughness: 0.9, flatShading: true }), skin = gl(0xffe2d2, { roughness: 0.5 }), hair = gl(0xfff0a8, { roughness: 0.45 });
  const eyeC = gl(0x7a3fb0, { roughness: 0.15 }), white = gl(0xffffff, { roughness: 0.1 }), lip = gl(0xff5aa0, { roughness: 0.3 }), blush = gl(0xff9ab8, { roughness: 0.6 });
  const sugar = glowM(0xfff4fb, 0.6), gem = glowM(0x7fe8ff, 0.9);
  const wingM = gl(0xffe8f6, { emissive: 0xff9ccf, emissiveIntensity: 0.4, roughness: 0.2, transparent: true, opacity: 0.6, side: THREE.DoubleSide });
  g.add(M(sph(0.3, 16, 12), dress, 0, 1.08, 0.08, 0.9, 1.1, 0.85));
  // kjolen: sockervadd (knölig rosa kjol i två lager)
  g.add(M(lumpy(sph(0.44, 16, 10, 0, PI * 2, 0, PI / 2), 0.04, 61, 8), cloud, 0, 0.74, 0.08, 1.05, -0.55, 1.0));
  g.add(M(lumpy(sph(0.34, 14, 10), 0.04, 63, 9), cloud, 0, 0.86, 0.1, 1.1, 0.45, 1.0));
  legPair(g, skin, null, { r: 0.07, len: 0.34, x: 0.13 });
  for (const sx of [-0.13, 0.13]) g.add(M(sph(0.09, 10, 8), dress, sx, 0.64, -0.72, 1, 0.8, 1.4));
  const wings = grp(g, 0, 1.3, 0.3);
  for (const sx of [-1, 1]) {
    wings.add(M(sph(0.32, 14, 8), wingM, sx * 0.3, 0.22, 0.06, 1.15, 0.55, 0.05, 0, -sx * 0.45, sx * 0.55));
    wings.add(M(sph(0.2, 12, 8), wingM, sx * 0.22, -0.1, 0.06, 1.2, 0.5, 0.05, 0, -sx * 0.45, -sx * 0.4));
  }
  const arms = armPair(g, (a, sx) => {
    a.add(M(cap(0.06, 0.3), skin, 0, -0.22, -0.04));
    a.add(M(tor(0.07, 0.03, 6, 14).rotateX(PI / 2), cloud, 0, -0.08, -0.04));
    a.add(M(sph(0.065, 10, 8), skin, 0, -0.46, -0.06));
    if (sx > 0) { const s = grp(a, 0, -0.48, -0.08, -0.35, 0, -0.5); s.add(M(cyl(0.015, 0.015, 0.5, 6), white, 0, 0.22, 0)); s.add(M(sph(0.09, 10, 8), gl(0xff5aa0, { roughness: 0.25 }), 0, 0.5, 0)); s.add(M(tor(0.09, 0.02, 5, 16), white, 0, 0.5, 0)); }
  }, { x: 0.3, y: 1.24, spread: 0.4 });
  const head = grp(g, 0, 1.6, 0.04);
  head.add(M(sph(0.26, 18, 14), skin, 0, 0, 0));
  head.add(M(lumpy(sph(0.28, 16, 12), 0.03, 65, 10), hair, 0, 0.06, 0.07, 1.05, 1.0, 1.0));
  head.add(M(lumpy(sph(0.15, 12, 9), 0.02, 67, 12), hair, 0, 0.2, 0.26));                 // knut i nacken
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.055, 10, 8), white, sx * 0.09, 0.0, -0.22, 1, 1.25, 0.5));
    head.add(M(sph(0.035, 8, 6), eyeC, sx * 0.09, -0.01, -0.25, 1, 1.2, 0.5));
    head.add(M(sph(0.012, 6, 4), white, sx * 0.09 + 0.012, 0.015, -0.27));
    head.add(M(sph(0.04, 8, 6), blush, sx * 0.15, -0.08, -0.2, 1, 0.6, 0.4));
  }
  head.add(M(smile(0.05, 0.013), lip, 0, -0.1, -0.24, 1, 1, 1, -0.3));
  const hat = grp(head, 0, 0.22, 0.0);
  const crown = grp(hat, 0, 0, 0, -0.15, 0, 0);
  crown.add(M(tor(0.15, 0.025, 5, 18).rotateX(PI / 2), sugar));
  for (let i = 0; i < 7; i++) { const a = PI + i * PI * 2 / 7, h = 0.12 + (i === 0 ? 0.1 : (i % 2) * 0.05); crown.add(M(new THREE.OctahedronGeometry(0.05), i === 0 ? gem : sugar, Math.sin(a) * 0.15, h, Math.cos(a) * 0.15, 0.8, 1.8, 0.8)); }
  return { head, hat, arms, coat: dress, idle(t) { wings.rotation.y = Math.sin(t * 9) * 0.12; head.rotation.z = Math.sin(t * 1.2) * 0.07; } };
}

// ---------- 16 Pepparkakskungen: bossen – en stor pepparkaksgubbe med glasyr, gelébuttons, röd mantel och guldkrona ----------
function kakkung(g) {
  const kaka = gl(0xb8692f, { roughness: 0.7, flatShading: true }), kakaD = gl(0x8a4a1f, { roughness: 0.7, flatShading: true }), ice = gl(0xfffaf4, { roughness: 0.35 });
  const cape = gl(0xc81e3a, { roughness: 0.5, side: THREE.DoubleSide }), fur = gl(0xfff6ee, { roughness: 0.9, flatShading: true }), gold = gl(0xffc94a, { metalness: 0.65, roughness: 0.25 });
  const gumR = gl(0xff3b5c, { roughness: 0.2 }), gumG = gl(0x3fd27a, { roughness: 0.2 }), gumY = gl(0xffd13a, { roughness: 0.2 }), ink = gl(0x2a1408, { roughness: 0.2 }), white = gl(0xffffff, { roughness: 0.1 });
  const gemR = glowM(0xff3b5c, 0.7), gemB = glowM(0x4ad0ff, 0.7);
  // platt och bred kakkropp med glasyrkant
  g.add(M(cyl(0.5, 0.56, 0.3, 24), kaka, 0, 1.06, 0.12, 1, 1, 1.5, PI / 2));
  g.add(M(zigzag(0.47, 0.44, 0.03, 0.025, 20, 80), ice, 0, 1.06, -0.05, 1, 1.5, 1));
  [gumR, gumG, gumY].forEach((m, i) => g.add(M(sph(0.08, 10, 8), m, 0, 1.32 - i * 0.22, -0.06, 1, 1, 0.6)));
  legPair(g, kaka, null, { r: 0.17, len: 0.34, x: 0.24 });
  for (const sx of [-0.24, 0.24]) { g.add(M(sph(0.2, 12, 9), kaka, sx, 0.7, -0.78, 1, 0.8, 1.2)); g.add(M(zigzag(0.15, 0.1, 0.015, 0.015, 8, 32), ice, sx, 0.74, -0.98, 1, 1, 1, PI / 2)); }
  // mantel med hermelinkant
  const cg = grp(g, 0, 1.46, 0.32);
  cg.add(M(sph(0.62, 18, 10, 0, PI, 0, PI / 2), cape, 0, -0.62, 0.05, 1.05, 1.3, 0.45, 0, PI / 2, PI));
  cg.add(M(tor(0.4, 0.07, 6, 22, PI).rotateX(PI / 2), fur, 0, 0.0, -0.05, 1.2, 1, 0.8, 0, PI, 0));
  for (let i = 0; i < 6; i++) cg.add(M(sph(0.03, 6, 4), ink, -0.3 + i * 0.12, -0.04, -0.12));
  const arms = armPair(g, (a) => {
    a.add(M(cap(0.15, 0.34, 10), kaka, 0, -0.26, -0.04));
    a.add(M(zigzag(0.16, 0.16, 0.02, 0.016, 10, 40), ice, 0, -0.32, -0.04, 1, 1, 1, PI / 2));
    a.add(M(sph(0.17, 12, 9), kaka, 0, -0.62, -0.08));
  }, { x: 0.62, y: 1.36, spread: 0.3 });
  const head = grp(g, 0, 1.96, 0.04);
  head.add(M(cyl(0.34, 0.34, 0.22, 24), kaka, 0, 0, 0, 1, 1, 1, PI / 2));
  head.add(M(zigzag(0.32, 0.32, 0.02, 0.02, 18, 72), ice, 0, 0, -0.12));
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.06, 10, 8), white, sx * 0.12, 0.06, -0.12, 1, 1.1, 0.4));
    head.add(M(sph(0.035, 8, 6), ink, sx * 0.12, 0.04, -0.15, 1, 1, 0.4));
    head.add(M(cap(0.02, 0.1, 6).rotateZ(PI / 2), ice, sx * 0.12, 0.16, -0.12, 1, 1, 0.6, 0, 0, -sx * 0.35));   // stränga glasyrbryn
    head.add(M(sph(0.05, 8, 6), gumR, sx * 0.22, -0.08, -0.11, 1, 0.8, 0.4));
  }
  head.add(M(frown(0.1, 0.02), ice, 0, -0.16, -0.12, 1, 1, 1, 0));
  head.add(M(lumpy(sph(0.18, 12, 9), 0.02, 71, 12), fur, 0, -0.3, -0.05, 1.4, 0.7, 0.8));   // sockerskägg
  const hat = grp(head, 0, 0.3, 0.0);
  const crown = grp(hat, 0, 0, 0, -0.1, 0, 0);
  crown.add(M(cyl(0.26, 0.24, 0.16, 18, 1, true), gold, 0, 0.06, 0));
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; crown.add(M(new THREE.ConeGeometry(0.06, 0.18, 4), gold, Math.sin(a) * 0.25, 0.22, Math.cos(a) * 0.25)); crown.add(M(sph(0.035, 8, 6), white, Math.sin(a) * 0.25, 0.33, Math.cos(a) * 0.25)); }
  crown.add(M(new THREE.OctahedronGeometry(0.06), gemR, 0, 0.07, -0.25, 1, 1.3, 0.5));
  for (const sx of [-1, 1]) crown.add(M(new THREE.OctahedronGeometry(0.04), gemB, sx * 0.18, 0.07, -0.18, 1, 1.2, 0.5));
  return { head, hat, arms, coat: kaka, idle(t) { head.rotation.y = Math.sin(t * 0.7) * 0.08; cg.rotation.x = Math.sin(t * 2.2) * 0.06; } };
}

// ---------- Fjällvärlden (s5 Vinterspelen): fjällets djur i sportkläder ----------
// ögon i djurstil: svart pärla med glans
function beads(h, x, y, z, r = 0.05) { const ink = gl(0x15151b, { roughness: 0.12 }), wh = gl(0xffffff, { roughness: 0.1 }); for (const sx of [-1, 1]) { h.add(M(sph(r, 10, 8), ink, sx * x, y, z, 1, 1.15, 0.6)); h.add(M(sph(r * 0.32, 6, 4), wh, sx * x + r * 0.35, y + r * 0.4, z - r * 0.5)); } }
// skidglasögon: band runt huvudet och två glas (blå spegel)
function goggles(h, y, z, r, c = 0x2a6fd6) {
  const band = gl(0x22252e, { roughness: 0.6 }), lens = gl(c, { metalness: 0.6, roughness: 0.12, emissive: c, emissiveIntensity: 0.25 }), rim = gl(0xf2f4f8, { roughness: 0.4 });
  h.add(M(tor(r, 0.03, 6, 24).rotateX(PI / 2), band, 0, y, 0.02));
  h.add(M(cap(0.075, 0.2, 8).rotateZ(PI / 2), rim, 0, y, z, 1, 1, 0.55));
  h.add(M(cap(0.06, 0.18, 8).rotateZ(PI / 2), lens, 0, y, z - 0.02, 1, 1, 0.5));
}
// nummerlapp på bröstet (vit med färgad kant)
function bib(g, y, z, c) { const wh = gl(0xfbfaf6, { roughness: 0.6 }), cc = gl(c, { roughness: 0.6 }); g.add(M(new THREE.BoxGeometry(0.4, 0.3, 0.03), cc, 0, y, z)); g.add(M(new THREE.BoxGeometry(0.34, 0.24, 0.035), wh, 0, y, z - 0.005)); g.add(M(new THREE.BoxGeometry(0.06, 0.16, 0.04), cc, 0, y, z - 0.01)); }

// ---------- 17 Räven Rask: orange fjällräv med vit bringa, svarta strumpor, yvig svans och glasögon i pannan ----------
function rav(g) {
  const or = furM(0xf07a26), orD = furM(0xc75a14), wh = furM(0xfbf6ee), blk = gl(0x23202a, { roughness: 0.6 }), nose = gl(0x18151c, { roughness: 0.15 });
  g.add(M(shag(0.4, 0.02, 41, 2), or, 0, 0.98, 0.1, 0.95, 1.05, 0.95));
  g.add(M(shag(0.26, 0.02, 42, 1), wh, 0, 1.06, -0.18, 1.0, 1.2, 0.6));
  bib(g, 1.02, -0.32, 0x2f6fd6);
  legPair(g, or, blk, { r: 0.1, len: 0.3, x: 0.17, fr: 0.11 });
  const tail = grp(g, 0, 0.84, 0.48, 0.5);
  tail.add(M(shag(0.2, 0.02, 43, 1), or, 0, 0.1, 0.2, 0.9, 0.9, 1.6)); tail.add(M(shag(0.13, 0.02, 44, 1), wh, 0, 0.22, 0.52, 1, 1, 1.2));
  const arms = armPair(g, (a) => { a.add(M(cap(0.09, 0.3, 10), or, 0, -0.24, -0.04)); a.add(M(sph(0.1, 10, 8), blk, 0, -0.48, -0.06)); }, { x: 0.4, y: 1.18, spread: 0.36 });
  const head = grp(g, 0, 1.6, 0.0);
  head.add(M(shag(0.3, 0.018, 45, 2), or, 0, 0, 0, 1.05, 0.9, 1));
  head.add(M(new THREE.ConeGeometry(0.17, 0.36, 12), or, 0, -0.08, -0.3, 1, 0.8, 1, -PI / 2));      // spetsig nos
  head.add(M(sph(0.12, 12, 9), wh, 0, -0.14, -0.2, 1.3, 0.7, 1));
  head.add(M(sph(0.045, 10, 8), nose, 0, -0.07, -0.48));
  for (const sx of [-1, 1]) { head.add(M(sph(0.12, 10, 8), wh, sx * 0.2, -0.1, -0.08, 1, 0.8, 0.8)); const e = grp(head, sx * 0.17, 0.24, 0.02, 0, 0, -sx * 0.25); e.add(M(new THREE.ConeGeometry(0.1, 0.24, 4), or, 0, 0.1, 0)); e.add(M(new THREE.ConeGeometry(0.06, 0.16, 4), blk, 0, 0.16, -0.03)); }
  beads(head, 0.12, 0.06, -0.24, 0.045);
  head.add(M(smile(0.05, 0.012), nose, 0, -0.16, -0.36, 1, 1, 1, -0.4));
  const hat = grp(head, 0, 0.2, 0.02);
  goggles(hat, 0.0, -0.27, 0.27, 0xffa21a);
  return { head, hat, arms, coat: or, idle(t) { head.rotation.z = Math.sin(t * 2) * 0.06; tail.rotation.y = Math.sin(t * 5) * 0.35; } };
}
// ---------- 18 Järven: kompakt mörkbrun med ljust band längs sidorna, hjälm och morska tänder ----------
function jarv(g) {
  const br = furM(0x4a2f22), brD = furM(0x2f1d15), tan = furM(0xc9a06a), helm = gl(0xe0303f, { roughness: 0.3, metalness: 0.2 }), wh = gl(0xffffff, { roughness: 0.2 }), nose = gl(0x111014, { roughness: 0.15 });
  g.add(M(shag(0.48, 0.025, 51, 2), br, 0, 0.96, 0.12, 1.12, 0.95, 1.0));
  for (const sx of [-1, 1]) g.add(M(cap(0.08, 0.6, 8).rotateX(PI / 2), tan, sx * 0.42, 1.0, 0.16, 1, 1, 1, 0, 0, sx * 0.25));
  bib(g, 1.0, -0.36, 0xe0303f);
  legPair(g, brD, brD, { r: 0.14, len: 0.28, x: 0.22, fr: 0.15 });
  const tail = grp(g, 0, 0.8, 0.55, 0.8); tail.add(M(shag(0.12, 0.02, 52, 1), brD, 0, 0, 0.1, 0.9, 0.9, 1.5));
  const arms = armPair(g, (a) => { a.add(M(cap(0.13, 0.28, 10), br, 0, -0.22, -0.04)); a.add(M(sph(0.14, 10, 8), brD, 0, -0.48, -0.08)); for (const cx of [-0.06, 0, 0.06]) a.add(M(new THREE.ConeGeometry(0.02, 0.08, 5), wh, cx, -0.6, -0.16, 1, 1, 1, -2.2)); }, { x: 0.52, y: 1.2, spread: 0.3 });
  const head = grp(g, 0, 1.66, 0.02);
  head.add(M(shag(0.3, 0.02, 53, 2), br, 0, 0, 0, 1.15, 0.9, 1));
  head.add(M(sph(0.17, 12, 9), tan, 0, 0.06, -0.12, 1.5, 0.45, 0.9));                          // ljus panna
  head.add(M(sph(0.14, 12, 9), brD, 0, -0.1, -0.26, 1.1, 0.8, 1));
  head.add(M(sph(0.05, 10, 8), nose, 0, -0.06, -0.39, 1.3, 1, 1));
  for (const sx of [-1, 1]) { head.add(M(sph(0.08, 10, 8), br, sx * 0.25, 0.18, 0.02, 1, 1, 0.6)); head.add(M(new THREE.BoxGeometry(0.035, 0.05, 0.02), wh, sx * 0.035, -0.2, -0.35)); head.add(M(cap(0.02, 0.09, 6).rotateZ(PI / 2), brD, sx * 0.12, 0.14, -0.27, 1, 1, 1, 0, 0, sx * 0.4)); }
  beads(head, 0.12, 0.06, -0.27, 0.042);
  const hat = grp(head, 0, 0.12, 0.02);
  const h2 = grp(hat, 0, 0, 0, -0.1);
  h2.add(M(sph(0.33, 18, 10, 0, PI * 2, 0, PI / 2), helm, 0, 0, 0.02, 1.05, 0.85, 1.05));
  h2.add(M(new THREE.BoxGeometry(0.05, 0.05, 0.6), wh, 0, 0.27, 0.02));
  goggles(h2, 0.03, -0.31, 0.33, 0x2a6fd6);
  return { head, hat, arms, coat: br, idle(t) { head.rotation.y = Math.sin(t * 1.3) * 0.1; head.rotation.x = Math.max(0, Math.sin(t * 3)) ** 4 * -0.1; } };
}
// ---------- 19 Stenbocken: gråbrun stenbock med stora böjda horn, skägg och hoppdräkt ----------
function stenbock(g) {
  const fur = furM(0x9a8268), furL = furM(0xd9c8ae), furD = furM(0x5a4636), horn = gl(0x8a7a62, { roughness: 0.6, flatShading: true }), hoof = gl(0x2a2530, { roughness: 0.4 }), suit = gl(0x2f86e6, { roughness: 0.45 }), suitL = gl(0xffcf3d, { roughness: 0.45 });
  g.add(M(sph(0.42, 18, 14), suit, 0, 0.98, 0.1, 0.95, 1.08, 0.95));
  g.add(M(tor(0.4, 0.05, 6, 24).rotateX(PI / 2), suitL, 0, 1.05, 0.1, 1, 1, 1));
  bib(g, 1.0, -0.32, 0x2f86e6);
  legPair(g, suit, hoof, { r: 0.1, len: 0.34, x: 0.17, fr: 0.1 });
  const arms = armPair(g, (a) => { a.add(M(cap(0.09, 0.32, 10), suit, 0, -0.24, -0.04)); a.add(M(sph(0.09, 10, 8), hoof, 0, -0.5, -0.06)); }, { x: 0.42, y: 1.2, spread: 0.34 });
  const head = grp(g, 0, 1.66, -0.02);
  head.add(M(shag(0.26, 0.016, 61, 2), fur, 0, 0, 0, 0.95, 1.05, 1.05));
  head.add(M(sph(0.15, 12, 9), furL, 0, -0.12, -0.24, 1, 0.85, 1.2));
  head.add(M(sph(0.04, 8, 6), hoof, 0, -0.08, -0.4, 1.4, 1, 1));
  head.add(M(new THREE.ConeGeometry(0.07, 0.24, 8), furD, 0, -0.32, -0.2, 1, 1, 1, PI));        // skägg
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.07, 10, 8), fur, sx * 0.24, 0.06, 0.02, 1.4, 0.6, 0.6, 0, 0, sx * 0.3));   // öron
    const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI * 1.05; pts.push([sx * (0.1 + Math.sin(a) * 0.05), 0.14 + Math.sin(a) * 0.34, 0.02 + (1 - Math.cos(a)) * 0.26]); }
    head.add(M(tube(pts, 0.055, 24, 7), horn));
    for (let i = 1; i < 9; i += 2) { const p = pts[i]; head.add(M(tor(0.058, 0.012, 4, 10), horn, p[0], p[1], p[2], 1, 1, 1, PI / 2 - i * 0.15)); }
  }
  beads(head, 0.11, 0.06, -0.22, 0.042);
  head.add(M(smile(0.045, 0.011), hoof, 0, -0.17, -0.34, 1, 1, 1, -0.4));
  const hat = grp(head, 0, 0.24, 0.02); goggles(hat, -0.12, -0.24, 0.25, 0x3dffb0);
  return { head, hat, arms, coat: suit, idle(t) { head.rotation.x = Math.sin(t * 2.4) * 0.05; head.rotation.z = Math.sin(t * 1.2) * 0.05; } };
}
// ---------- 20 Myskoxen (bossen): enorm, lurvig och mörk med en kjol av långt hår och breda horn ----------
function myskoxe(g) {
  const fur = furM(0x3a2a20), furL = furM(0x6a5038), furW = furM(0xd8cbb4), horn = gl(0xe8dcc4, { roughness: 0.4 }), nose = gl(0x15121a, { roughness: 0.2 }), gold = gl(0xffc94a, { metalness: 0.65, roughness: 0.25 });
  g.add(M(shag(0.58, 0.04, 71, 2), fur, 0, 1.0, 0.14, 1.12, 1.0, 1.05));
  g.add(M(shag(0.36, 0.04, 72, 1), furL, 0, 1.42, 0.3, 1.4, 0.55, 1.1));                      // puckel
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.add(M(new THREE.ConeGeometry(0.12, 0.42, 5), fur, Math.sin(a) * 0.52, 0.62, 0.14 + Math.cos(a) * 0.5, 1, 1, 1, PI)); }   // hårkjol
  legPair(g, furW, null, { r: 0.14, len: 0.2, x: 0.24 });
  const arms = armPair(g, (a) => { a.add(M(shag(0.16, 0.03, 73, 1), fur, 0, -0.26, -0.04, 1, 1.4, 1)); a.add(M(sph(0.12, 10, 8), furW, 0, -0.56, -0.08)); }, { x: 0.62, y: 1.24, spread: 0.3 });
  // guldmedalj på bröstet
  g.add(M(cyl(0.12, 0.12, 0.04, 16), gold, 0, 1.22, -0.48, 1, 1, 1, PI / 2 - 0.2));
  const head = grp(g, 0, 1.78, -0.06);
  head.add(M(shag(0.32, 0.03, 74, 2), fur, 0, 0, 0, 1.1, 1, 1.05));
  head.add(M(sph(0.19, 12, 9), furL, 0, -0.14, -0.26, 1.1, 0.85, 1.1));
  head.add(M(sph(0.12, 12, 9), furW, 0, -0.12, -0.38, 1.2, 0.7, 0.6));
  for (const sx of [-1, 1]) {
    head.add(M(sph(0.035, 8, 6), nose, sx * 0.06, -0.1, -0.44, 1, 1.3, 0.5));
    // hornen: bred bas över pannan, böjer ner längs kinden och upp i spetsen
    head.add(M(sph(0.16, 12, 9), horn, sx * 0.13, 0.22, -0.02, 1.2, 0.55, 1));
    const pts = [[sx * 0.18, 0.22, 0], [sx * 0.36, 0.14, 0.02], [sx * 0.42, -0.08, -0.06], [sx * 0.38, -0.2, -0.16], [sx * 0.44, -0.12, -0.26]];
    head.add(M(tube(pts, 0.065, 20, 8), horn));
    head.add(M(cap(0.024, 0.1, 6).rotateZ(PI / 2), furW, sx * 0.13, 0.08, -0.29, 1, 1, 1, 0, 0, sx * 0.35));   // bryn
  }
  beads(head, 0.13, 0.03, -0.3, 0.045);
  head.add(M(frown(0.07, 0.014), nose, 0, -0.24, -0.4, 1, 1, 1, 0.2));
  const hat = grp(head, 0, 0.3, 0.0);
  goggles(hat, -0.06, -0.3, 0.34, 0xffc94a);
  return { head, hat, arms, coat: fur, idle(t) { head.rotation.y = Math.sin(t * 0.6) * 0.07; head.rotation.x = Math.sin(t * 1.8) * 0.03; } };
}

const BUILD = { grums, pepparkaka, klumpen, nisse, krampus, frost, mor, knackare, isbjorn, uggla, alva, frostjatte, marsipan, polkagris, sockerfe, kakkung, rav, jarv, stenbock, myskoxe };

// En figur på släde nivå `tier` (index i SLEDS). Samma fält som santa(): { root, pivot, body, sled, head, hat, arms, coat, flame, team }
// plus rider (kroppsgruppen), id, char (posten i CHARS), tagY (höjd för namnskylten) och idle(t) för små rörelser.
export function rider(id, tier = 5) {
  const C = BY[id] || CHARS[0];
  const root = new THREE.Group(), pivot = new THREE.Group(), body = new THREE.Group(); root.add(pivot); pivot.add(body);
  pivot.position.y = 0.8; body.position.y = -0.8;
  const S = sledModel(tier, { sled: C.sled, coat: C.coat, trim: C.trim }); body.add(S.group);
  const rid = new THREE.Group(); rid.position.y = S.seatY - 0.55; body.add(rid);
  const fig = new THREE.Group(); fig.scale.setScalar(C.scale); fig.position.y = 0.52 * (1 - C.scale); rid.add(fig);
  const P = BUILD[C.id](fig);
  bakeTree(fig);
  root.scale.setScalar(1.1);
  root.updateMatrixWorld(true);
  const top = new THREE.Box3().setFromObject(fig).max.y / 1.1;
  return { root, pivot, body, sled: S.group, head: P.head, hat: P.hat, arms: P.arms, coat: P.coat, flame: S.flame, team: S.team, rider: rid, id: C.id, char: C, tagY: Math.max(2.6, top + 0.3), idle: P.idle || (() => {}) };
}
