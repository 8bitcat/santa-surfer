// Slädarna: tio nivåer, från en enkel träkälke till ett renspann. Allt byggs i koden.
// Ramen är tomtens kroppsram: framåt är -z, marken y=0, sitsen runt y≈0.55, fötterna når z≈-0.94.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const SLEDS = [
  { at: 0, sv: 'Träkälke', en: 'Wooden sledge' },
  { at: 2, sv: 'Plastpulka', en: 'Plastic pulka' },
  { at: 4, sv: 'Snowracer', en: 'Snowracer' },
  { at: 6, sv: 'Tomteläde', en: 'Santa sleigh' },
  { at: 8, sv: 'Bobb', en: 'Bobsleigh' },
  { at: 11, sv: 'Raketsläde', en: 'Rocket sled' },
  { at: 13, sv: 'Isjet', en: 'Ice jet' },
  { at: 16, sv: 'Guldsläde', en: 'Golden sleigh' },
  { at: 19, sv: 'Norrskenssläde', en: 'Aurora sled' },
  { at: 23, sv: 'Renspann', en: 'Reindeer sleigh' },
];
export function sledTier(level) { let i = 0; for (let k = 0; k < SLEDS.length; k++) if (SLEDS[k].at <= level) i = k; return i; }

// ---------- hjälpare ----------
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const gl = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, ...o });
const glow = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false, ...o });
const shine = (c, i = 1, o = {}) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.3, ...o });
const GOLD = () => gl(0xffc94a, { metalness: 0.6, roughness: 0.3 });
function M(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = !mat.isMeshBasicMaterial; return m;
}
const curve = (pts, closed = false) => new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), closed);
const tube = (pts, r, seg = 24, rad = 8, closed = false) => new THREE.TubeGeometry(curve(pts, closed), seg, r, rad, closed);
const alongZ = (g) => g.rotateX(Math.PI / 2); // cylinder/kapsel längs z (toppen bakåt)

// rundad låda: mjuka kanter med jämna normaler
function rbox(w, h, d, r, k = 2) {
  const N = 2 * k + 1, g = new THREE.BoxGeometry(1, 1, 1, N, N, N), p = g.attributes.position, n = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2], rr = Math.min(r, ...half), c = [0, 0, 0], inn = [0, 0, 0], dir = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    c[0] = p.getX(i); c[1] = p.getY(i); c[2] = p.getZ(i);
    for (let a = 0; a < 3; a++) {
      const idx = Math.round((c[a] + 0.5) * N), f = half[a] - rr;
      c[a] = idx <= k ? -f - rr * (1 - idx / k) : f + rr * ((idx - k - 1) / k);
      inn[a] = Math.max(-f, Math.min(f, c[a]));
    }
    dir.set(c[0] - inn[0], c[1] - inn[1], c[2] - inn[2]);
    if (dir.lengthSq() > 1e-10) { dir.normalize(); n.setXYZ(i, dir.x, dir.y, dir.z); dir.multiplyScalar(rr); p.setXYZ(i, inn[0] + dir.x, inn[1] + dir.y, inn[2] + dir.z); }
    else p.setXYZ(i, c[0], c[1], c[2]);
  }
  return g;
}

// slår ihop alla fasta delar med samma material till en mesh (färre ritanrop när åtta åkare syns).
// Delar som rör sig (lågan, spannet, renarnas huvud och ben) märks userData.keep och lämnas orörda.
const matKey = (m) => [m.type, m.color.getHex(), m.emissive ? m.emissive.getHex() : '', m.emissiveIntensity, m.metalness, m.roughness, m.opacity, m.transparent, m.side, m.vertexColors].join('|');
function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), groups = new Map();
  const walk = (o) => { for (const c of o.children) { if (c.userData.keep) continue; if (c.isMesh) { const k = matKey(c.material); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); } else walk(c); } };
  walk(root);
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map((m) => { let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.deleteAttribute('uv'); return g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); });
    const mesh = new THREE.Mesh(mergeGeometries(geos), list[0].material); mesh.castShadow = list[0].castShadow;
    for (const m of list) { m.parent.remove(m); m.geometry.dispose(); }
    root.add(mesh);
  }
  return root;
}

// skrov som svarvas runt z-axeln: profile = [[z, radie], ...] från nos till akter, sy plattar till höjden
function hull(profile, sy, seg = 16) {
  const g = new THREE.LatheGeometry(profile.map(([z, r]) => new THREE.Vector2(r, z)), seg);
  g.rotateX(Math.PI / 2); g.scale(1, sy, 1); return g;
}
// punkt på skrovets sida: höjd dy över mittlinjen, sida sx
function hullSide(profile, sy, z, dy, sx) {
  let r = 0;
  for (let i = 1; i < profile.length; i++) { const [z0, r0] = profile[i - 1], [z1, r1] = profile[i]; if (z >= z0 && z <= z1) { r = r0 + (r1 - r0) * ((z - z0) / (z1 - z0 || 1)); break; } }
  const q = dy / (sy * r || 1); return sx * r * Math.sqrt(Math.max(0, 1 - q * q));
}
const sideLine = (profile, sy, y0, dy, sx, z0, z1, n = 10, wave = null) => {
  const pts = [];
  for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, d = dy + (wave ? wave(z) : 0); pts.push([hullSide(profile, sy, z, d, sx) + sx * 0.012, y0 + d, z]); }
  return pts;
};

// ---------- boost: raketlåga eller glittrigt snömoln (origo vid munstycket, lågan bakåt +z) ----------
function jet(r, len, outer, inner, x = 0) {
  const f = new THREE.Group(); f.position.x = x;
  f.add(M(alongZ(new THREE.ConeGeometry(r, len, 12)), glow(outer, { opacity: 0.85 }), 0, 0, len / 2));
  f.add(M(alongZ(new THREE.ConeGeometry(r * 0.55, len * 0.62, 10)), glow(inner, { opacity: 1 }), 0, 0, len * 0.31));
  return f;
}
function sparkles(f, color, s = 1, n = 7) {
  const m = glow(color, { opacity: 1 });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, rr = (0.18 + (i % 3) * 0.08) * s;
    const o = M(new THREE.OctahedronGeometry(0.05 * s * (1 + (i % 2) * 0.5)), m, Math.cos(a) * rr, Math.sin(a) * rr * 0.8 + 0.05 * s, (0.15 + i * 0.1) * s);
    o.rotation.set(i, i * 0.7, 0); o.scale.y = 1.6; f.add(o);
  }
  return f;
}
function puff(snow = 0xd6ecff, spark = 0xffd75a, s = 1) {
  const f = new THREE.Group(), m = glow(snow, { opacity: 0.9 });
  for (const [x, y, z, r] of [[0, 0, 0.12, 0.17], [0.13, 0.06, 0.3, 0.13], [-0.14, 0.04, 0.33, 0.12], [0, 0.11, 0.48, 0.1], [0.07, -0.03, 0.63, 0.07]])
    f.add(M(new THREE.IcosahedronGeometry(r * s, 1), m, x * s, y * s, z * s));
  return sparkles(f, spark, s);
}

// ---------- 0 träkälke ----------
function wooden() {
  const g = new THREE.Group(), light = gl(0xc0834a, { roughness: 0.6 }), dark = gl(0x8b4b2b, { roughness: 0.6 }), steel = gl(0x6a7080, { metalness: 0.5, roughness: 0.35 }), rope = gl(0xe6cf98, { roughness: 0.85 });
  for (const sx of [-0.4, 0.4]) {
    g.add(M(tube([[0, 0.13, 0.95], [0, 0.08, 0.62], [0, 0.08, -0.5], [0, 0.14, -0.86], [0, 0.32, -1.05], [0, 0.5, -1.0], [0, 0.52, -0.86]], 0.05, 28, 6), dark, sx));
    g.add(M(tube([[0, 0.09, 0.9], [0, 0.035, 0.6], [0, 0.035, -0.5], [0, 0.1, -0.86]], 0.022, 16, 5), steel, sx));
    for (const z of [-0.55, 0.05, 0.65]) g.add(M(rbox(0.08, 0.38, 0.1, 0.02, 1), dark, sx, 0.28, z));
    g.add(M(rbox(0.1, 0.07, 1.62, 0.03, 1), dark, sx, 0.47, 0.05));
  }
  for (let z = -0.62; z < 0.9; z += 0.18) g.add(M(rbox(0.94, 0.05, 0.14, 0.02, 1), light, 0, 0.51, z));
  g.add(M(tube([[-0.4, 0.5, -0.92], [-0.26, 0.28, -1.08], [0, 0.2, -1.14], [0.26, 0.28, -1.08], [0.4, 0.5, -0.92]], 0.022, 20, 5), rope));
  const flame = puff(); flame.position.set(0, 0.3, 1.0); g.add(flame);
  return { group: g, flame };
}

// ---------- 1 plastpulka ----------
function pulka(s) {
  const g = new THREE.Group(), c = s.sled || 0x2f86e0;
  const shell = gl(c, { side: THREE.DoubleSide, ...(s.metal ? { metalness: 0.5, roughness: 0.28 } : { roughness: 0.3 }) });
  g.add(M(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shell, 0, 0.48, -0.04, 0.54, 0.43, 1.06));
  const ell = (rx, rz, y) => { const p = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; p.push([Math.cos(a) * rx, y, Math.sin(a) * rz - 0.04]); } return p; };
  g.add(M(tube(ell(0.54, 1.06, 0.48), 0.05, 48, 8, true), shell));
  g.add(M(tube(ell(0.527, 1.035, 0.38), 0.02, 48, 5, true), gl(0xf7f5f0)));
  for (const sx of [-1, 1]) g.add(M(alongZ(new THREE.CapsuleGeometry(0.03, 0.2, 3, 6)), gl(0x2a2530), sx * 0.535, 0.41, 0.45));
  g.add(M(tube([[-0.12, 0.5, -1.07], [-0.16, 0.32, -1.2], [0, 0.24, -1.26], [0.16, 0.32, -1.2], [0.12, 0.5, -1.07]], 0.024, 20, 5), gl(0xffd23a, { roughness: 0.8 })));
  const flame = puff(); flame.position.set(0, 0.3, 1.0); g.add(flame);
  return { group: g, flame, seatY: 0.47 };
}

// ---------- 2 snowracer ----------
function snowracer(s) {
  const g = new THREE.Group(), body = gl(s.sled || 0xe0303f, s.metal ? { metalness: 0.5, roughness: 0.3 } : { roughness: 0.32 }), black = gl(0x2a2530, { roughness: 0.5 }), white = gl(0xf7f5f0);
  const ski = (pts) => tube(pts, 0.035, 20, 8).scale(3.4, 1, 1);
  for (const sx of [-0.34, 0.34]) {
    g.add(M(ski([[0, 0.08, 0.95], [0, 0.045, 0.75], [0, 0.045, -0.1], [0, 0.13, -0.3]]), black, sx));
    for (const z of [0.05, 0.7]) g.add(M(rbox(0.1, 0.26, 0.16, 0.03, 1), black, sx * 0.94, 0.2, z));
  }
  g.add(M(ski([[0, 0.045, -0.3], [0, 0.045, -0.85], [0, 0.1, -1.05], [0, 0.24, -1.15]]), black));
  g.add(M(rbox(0.66, 0.22, 1.1, 0.1), body, 0, 0.38, 0.38));
  g.add(M(rbox(0.52, 0.07, 0.72, 0.035, 1), black, 0, 0.51, 0.3));
  g.add(M(rbox(0.26, 0.13, 0.78, 0.06), body, 0, 0.3, -0.5));
  g.add(M(rbox(0.3, 0.18, 0.26, 0.07), body, 0, 0.22, -0.9));
  for (const sx of [-1, 1]) g.add(M(rbox(0.02, 0.05, 0.9, 0.01, 1), white, sx * 0.335, 0.4, 0.38));
  g.add(M(tube([[0, 0.28, -0.92], [0, 0.74, -1.07]], 0.03, 2, 6), black));
  const wheel = new THREE.Group(); wheel.position.set(0, 0.76, -1.07); wheel.rotation.x = -0.45; g.add(wheel);
  wheel.add(M(new THREE.TorusGeometry(0.16, 0.032, 6, 18), black));
  wheel.add(M(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10).rotateX(Math.PI / 2), body));
  for (const a of [0, 2.1, 4.2]) { const b = M(new THREE.BoxGeometry(0.02, 0.15, 0.02), black, Math.sin(a) * 0.08, Math.cos(a) * 0.08, 0); b.rotation.z = -a; wheel.add(b); }
  g.add(M(tube([[-0.24, 0.45, 0.9], [-0.24, 0.6, 1.0], [0.24, 0.6, 1.0], [0.24, 0.45, 0.9]], 0.03, 16, 6), black));
  const flame = puff(0xd6ecff, 0xffd75a, 1.1); flame.position.set(0, 0.35, 1.04); g.add(flame);
  return { group: g, flame };
}

// ---------- 3, 7, 9 klassiska slädar: utsågad sida, svängda medar ----------
function sleighShape(curl, back) {
  const p = new THREE.Shape();
  p.moveTo(0.92, 0.3); p.lineTo(-0.55, 0.3);
  p.bezierCurveTo(-0.86, 0.3, -1.04, 0.44, -1.0, 0.64);
  p.bezierCurveTo(-0.97, 0.8, -0.88, curl, -0.76, curl);
  p.bezierCurveTo(-0.68, curl, -0.66, 0.64, -0.48, 0.63);
  p.lineTo(0.42, 0.63);
  p.bezierCurveTo(0.66, 0.63, 0.7, back, 0.88, back);
  p.bezierCurveTo(1.0, back, 1.02, 0.42, 0.92, 0.3);
  return p;
}
function sleigh(o) {
  const g = new THREE.Group(), shape = sleighShape(o.curl, o.back);
  const side = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 6 });
  side.rotateY(-Math.PI / 2).translate(0.025, 0, 0);
  const top = shape.getSpacedPoints(90).filter((q) => q.y >= 0.6).map((q) => [0, q.y, q.x]);
  for (const sx of [-1, 1]) {
    g.add(M(side, o.body, sx * 0.55));
    g.add(M(tube(top, 0.035, 48, 6), o.trim, sx * 0.55));
    g.add(M(tube([[0, 0.13, 0.98], [0, 0.06, 0.6], [0, 0.06, -0.6], [0, 0.14, -0.98], [0, 0.3, -1.18], [0, 0.48, -1.14], [0, 0.5, -1.02], [0, 0.41, -0.98], [0, 0.37, -1.06]], 0.045, 34, 6), o.runner, sx * 0.44));
    for (const z of [-0.55, 0, 0.55]) g.add(M(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8), o.runner, sx * 0.44, 0.18, z));
  }
  g.add(M(rbox(1.04, 0.08, 1.7, 0.03, 1), o.body, 0, 0.33, -0.02));
  g.add(M(rbox(1.04, 0.22, 0.06, 0.02, 1), o.body, 0, 0.42, -0.97));
  g.add(M(rbox(1.04, o.back - 0.35, 0.07, 0.03, 1), o.body, 0, (o.back + 0.3) / 2, 0.86));
  g.add(M(rbox(0.98, 0.12, 1.1, 0.05), o.cushion, 0, 0.43, 0.25));
  g.add(M(rbox(0.9, o.back - 0.52, 0.1, 0.05), o.cushion, 0, (o.back + 0.5) / 2 + 0.01, 0.8));
  g.add(M(new THREE.CapsuleGeometry(0.075, 1.0, 5, 12).rotateZ(Math.PI / 2), o.roll, 0, o.back, 0.86));
  { // ryggtavlan syns hela loppet: guldlist runt om och en snöstjärna i mitten
    const h = o.back - 0.42, y = (o.back + 0.27) / 2, z = 0.905; for (const sy of [-1, 1]) g.add(M(rbox(0.92, 0.035, 0.03, 0.012, 1), o.trim, 0, y + sy * h / 2, z)); for (const sx of [-1, 1]) g.add(M(rbox(0.035, h, 0.03, 0.012, 1), o.trim, sx * 0.46, y, z), M(new THREE.SphereGeometry(0.035, 8, 6), o.trim, sx * 0.33, y, z));
    for (let k = 0; k < 3; k++) { const b = M(rbox(0.32, 0.03, 0.026, 0.01, 1), o.roll, 0, y, z + 0.006); b.rotation.z = k * Math.PI / 3; g.add(b); } g.add(M(new THREE.SphereGeometry(0.04, 10, 8), o.trim, 0, y, z + 0.012)); }
  return g;
}

function santaSleigh(s) {
  const gold = GOLD(), o = { body: gl(s.sled || 0xd8283b, s.metal ? { metalness: 0.5, roughness: 0.3 } : {}), trim: gold, runner: gold, cushion: gl(0x2a8a4a, { roughness: 0.8 }), roll: gl(0xf7f5f0, { roughness: 0.9 }), curl: 0.86, back: 0.86 };
  const g = sleigh(o);
  for (const sx of [-1, 1]) { // bjällror vid krumelurerna och en guldstjärna på sidan
    g.add(M(new THREE.SphereGeometry(0.065, 10, 8), gold, sx * 0.65, 0.7, -0.78));
    g.add(M(new THREE.SphereGeometry(0.02, 6, 4), gl(0x2a2530), sx * 0.65, 0.64, -0.78));
    const st = M(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 5).rotateZ(Math.PI / 2), gold, sx * 0.605, 0.47, 0.2); g.add(st);
  }
  const flame = puff(0xffe9a8, 0xffc94a, 1.1); flame.position.set(0, 0.4, 1.02); g.add(flame);
  return { group: g, flame };
}

function goldSleigh() {
  const gold = gl(0xffcf4f, { metalness: 0.4, roughness: 0.3 }), red = gl(0x9e1527, { roughness: 0.75 });
  const g = sleigh({ body: gold, trim: gl(0xf7f5f0, { roughness: 0.3 }), runner: gl(0xe8a824, { metalness: 0.55, roughness: 0.28 }), cushion: red, roll: gl(0xd8283b, { roughness: 0.5 }), curl: 0.98, back: 0.95 });
  const gem = [shine(0xff2a4a, 0.35, { metalness: 0.2, roughness: 0.1 }), shine(0x2adf7a, 0.35, { metalness: 0.2, roughness: 0.1 })];
  for (const sx of [-1, 1]) {
    [-0.45, 0.05, 0.5].forEach((z, i) => { const m = M(new THREE.OctahedronGeometry(0.065), gem[i % 2], sx * 0.615, 0.46, z, 0.6, 1, 1); g.add(m); });
    g.add(M(new THREE.OctahedronGeometry(0.08), gem[0], sx * 0.55, 1.03, -0.76));
    // två guldraketer bakom ryggstödet
    const r = new THREE.Group(); r.position.set(sx * 0.3, 0.62, 0.98); g.add(r);
    r.add(M(alongZ(new THREE.CylinderGeometry(0.12, 0.13, 0.3, 14)), gold));
    r.add(M(alongZ(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 14)), red, 0, 0, -0.05));
    r.add(M(alongZ(new THREE.CylinderGeometry(0.11, 0.09, 0.08, 14)), gl(0x2a2530), 0, 0, 0.17));
  }
  const flame = new THREE.Group(); flame.position.set(0, 0.62, 1.2); g.add(flame);
  for (const sx of [-0.3, 0.3]) flame.add(jet(0.11, 0.75, 0xffa81e, 0xfff3b0, sx));
  sparkles(flame, 0xffe27a, 1.2, 8);
  return { group: g, flame };
}

// ---------- 4 bobb ----------
const BOB = [[-1.12, 0], [-1.06, 0.14], [-0.9, 0.3], [-0.6, 0.44], [-0.2, 0.5], [0.5, 0.5], [0.82, 0.46], [0.96, 0.36], [0.99, 0.15], [1.0, 0]];
function bob(s) {
  const g = new THREE.Group(), c = s.sled || 0x2f6fd6, shell = gl(c, s.metal ? { metalness: 0.5, roughness: 0.28 } : { roughness: 0.28 }), white = gl(0xf7f5f0), steel = gl(0xb8c0cc, { metalness: 0.6, roughness: 0.3 }), gold = GOLD(), Y = 0.4, SY = 0.6;
  g.add(M(hull(BOB, SY), shell, 0, Y, 0));
  for (const sx of [-1, 1]) {
    g.add(M(tube(sideLine(BOB, SY, Y, 0.02, sx, -1.0, 0.95, 14), 0.028, 40, 6), white));
    g.add(M(tube(sideLine(BOB, SY, Y, 0.1, sx, -0.85, 0.85, 12), 0.018, 36, 5), gold));
    const disk = M(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16).rotateZ(Math.PI / 2), white, hullSide(BOB, SY, -0.5, 0.04, sx) + sx * 0.005, Y + 0.04, -0.5); disk.rotation.y = sx * 0.12; g.add(disk);
    g.add(M(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 12).rotateZ(Math.PI / 2), gl(0xe0303f), disk.position.x + sx * 0.004, Y + 0.04, -0.5));
    for (const z of [-0.6, 0.55]) { g.add(M(rbox(0.045, 0.07, 0.55, 0.02, 1), steel, sx * 0.32, 0.075, z)); g.add(M(rbox(0.07, 0.16, 0.12, 0.03, 1), gl(0x2a2530), sx * 0.32, 0.17, z)); }
    g.add(M(tube([[sx * 0.4, 0.45, 0.6], [sx * 0.43, 0.58, 0.88], [sx * 0.43, 0.68, 0.98]], 0.025, 10, 6), steel));
    g.add(M(new THREE.SphereGeometry(0.04, 8, 6), gl(0x2a2530), sx * 0.43, 0.68, 0.98));
  }
  g.add(M(rbox(0.04, 0.24, 0.3, 0.02, 1), shell, 0, 0.72, 0.82));
  const flame = puff(0xc4e6ff, 0x5fc4ff, 1.15); flame.position.set(0, 0.4, 1.03); g.add(flame);
  return { group: g, flame, seatY: 0.47 };
}

// ---------- 5 raketsläde (spelets ursprungliga släde) ----------
function rocket(s) {
  const g = new THREE.Group(), gold = GOLD(), boot = gl(0x2a2530);
  g.add(M(new THREE.CapsuleGeometry(0.46, 1.0, 6, 16).rotateX(Math.PI / 2), gl(s.sled || 0xe0303f, s.metal ? { metalness: 0.5, roughness: 0.3 } : {}), 0, 0.42, 0.05, 1.05, 0.34, 1));
  g.add(M(new THREE.TorusGeometry(0.5, 0.06, 8, 24).rotateX(Math.PI / 2), gold, 0, 0.52, 0.05, 1, 1, 1.55));
  for (const sx of [-0.42, 0.42]) {
    const path = new THREE.CatmullRomCurve3([V3(0, 0.12, 0.85), V3(0, 0.06, 0), V3(0, 0.1, -0.75), V3(0, 0.38, -1.05), V3(0, 0.62, -0.92), V3(0, 0.56, -0.78)]);
    g.add(M(new THREE.TubeGeometry(path, 24, 0.055, 8), gold, sx));
    for (const z of [-0.45, 0.45]) g.add(M(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8), gold, sx, 0.24, z));
  }
  const r = new THREE.Group(); r.position.set(0, 0.62, 0.95); g.add(r);
  r.add(M(new THREE.CylinderGeometry(0.17, 0.2, 0.45, 16).rotateX(Math.PI / 2), gl(0xf2f2f6, { metalness: 0.3 })));
  r.add(M(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 16).rotateX(Math.PI / 2), gl(0xe0303f), 0, 0, -0.1));
  r.add(M(new THREE.CylinderGeometry(0.13, 0.19, 0.12, 16).rotateX(Math.PI / 2), boot, 0, 0, 0.26));
  const flame = new THREE.Group(); flame.position.z = 0.36; r.add(flame);
  flame.add(M(new THREE.ConeGeometry(0.17, 0.7, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: 0.9 }), 0, 0, 0.3));
  flame.add(M(new THREE.ConeGeometry(0.09, 0.45, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }), 0, 0, 0.18));
  return { group: g, flame };
}

// ---------- 6 isjet ----------
const JET = [[-1.15, 0], [-1.0, 0.12], [-0.7, 0.3], [-0.3, 0.44], [0.3, 0.48], [0.7, 0.45], [0.95, 0.32], [1.0, 0]];
function icejet() {
  const g = new THREE.Group(), Y = 0.36, SY = 0.5, white = gl(0xf7f5f0, { metalness: 0.2, roughness: 0.25 }), blue = shine(0x8fd3ff, 0.35, { roughness: 0.2 });
  const ice = gl(0xbfeaff, { transparent: true, opacity: 0.5, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const silver = gl(0xdfe6ee, { metalness: 0.65, roughness: 0.22 }), dark = gl(0x2a2530);
  g.add(M(hull(JET, SY), white, 0, Y, 0));
  for (const sx of [-1, 1]) {
    g.add(M(tube(sideLine(JET, SY, Y, 0.06, sx, -1.05, 0.95, 14), 0.03, 40, 6), blue));
    g.add(M(rbox(0.05, 0.07, 1.6, 0.025, 1), shine(0x6fd0ff, 0.7), sx * 0.3, 0.075, -0.05));
    for (const z of [-0.5, 0.45]) g.add(M(rbox(0.06, 0.12, 0.1, 0.02, 1), silver, sx * 0.3, 0.16, z));
    const w = M(rbox(0.62, 0.05, 0.36, 0.025, 1), blue, sx * 0.6, 0.38, 0.45); w.rotation.set(0, sx * 0.55, sx * 0.2); g.add(w);
    g.add(M(new THREE.OctahedronGeometry(0.13), ice, sx * 0.86, 0.55, 0.62, 0.6, 1.9, 0.6));
    g.add(M(new THREE.OctahedronGeometry(0.08), ice, sx * 0.74, 0.5, 0.5, 0.6, 1.6, 0.6));
    // två jetmotorer bakom sitsen
    const e = new THREE.Group(); e.position.set(sx * 0.26, 0.5, 0.8); g.add(e);
    e.add(M(alongZ(new THREE.CylinderGeometry(0.15, 0.14, 0.4, 14)), silver));
    e.add(M(new THREE.TorusGeometry(0.14, 0.03, 6, 16), blue, 0, 0, -0.2));
    e.add(M(alongZ(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 14)), dark, 0, 0, 0.23));
  }
  const ws = M(new THREE.CylinderGeometry(0.5, 0.5, 0.28, 12, 1, true, Math.PI - 0.75, 1.5), ice, 0, 0.64, -0.55); ws.rotation.x = -0.15; g.add(ws);
  g.add(M(tube([[-0.34, 0.5, -0.92], [0, 0.5, -1.06], [0.34, 0.5, -0.92]], 0.02, 10, 5), blue));
  const flame = new THREE.Group(); flame.position.set(0, 0.5, 1.07); g.add(flame);
  for (const sx of [-0.26, 0.26]) flame.add(jet(0.11, 0.85, 0x5fe0ff, 0xffffff, sx));
  sparkles(flame, 0xcff4ff, 1.1, 6);
  return { group: g, flame };
}

// ---------- 8 norrskenssläde ----------
const AUR = [[-1.1, 0], [-0.98, 0.16], [-0.7, 0.34], [-0.2, 0.48], [0.4, 0.5], [0.8, 0.44], [0.98, 0.28], [1.02, 0]];
function aurora() {
  const g = new THREE.Group(), Y = 0.4, SY = 0.55, night = gl(0x1f2a44, { metalness: 0.4, roughness: 0.25 }), cols = [0x3dffb0, 0x41d8ff, 0xb36bff];
  g.add(M(hull(AUR, SY), night, 0, Y, 0));
  // segel av norrsken: färgskiftande blad som reser sig bakåt
  const fin = new THREE.Shape(); fin.moveTo(-0.1, 0.42); fin.bezierCurveTo(0.4, 0.45, 0.55, 0.9, 0.9, 1.42); fin.bezierCurveTo(0.8, 1.0, 0.95, 0.75, 1.04, 0.42); fin.lineTo(-0.1, 0.42);
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }).rotateY(-Math.PI / 2).translate(0.015, 0, 0);
  const pc = fg.attributes.position, ca = new Float32Array(pc.count * 3), c0 = new THREE.Color(0x3dffb0), c1 = new THREE.Color(0xb36bff), cc = new THREE.Color();
  for (let i = 0; i < pc.count; i++) { cc.copy(c0).lerp(c1, Math.min(1, Math.max(0, (pc.getY(i) - 0.45) / 0.9))); ca.set([cc.r, cc.g, cc.b], i * 3); }
  fg.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  const finMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
  for (const sx of [-1, 1]) {
    cols.forEach((c, k) => g.add(M(tube(sideLine(AUR, SY, Y, -0.08 + k * 0.07, sx, -0.95, 0.95, 16, (z) => 0.035 * Math.sin(z * 5 + k * 1.3)), 0.02, 48, 5), shine(c, 1.1))));
    g.add(M(tube([[0, 0.1, 0.95], [0, 0.06, 0.6], [0, 0.06, -0.6], [0, 0.14, -0.98], [0, 0.34, -1.12], [0, 0.46, -1.02]], 0.04, 32, 6), shine(0x5fffd0, 0.9), sx * 0.36));
    for (const z of [-0.5, 0.45]) g.add(M(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), night, sx * 0.36, 0.16, z));
    const f = M(fg, finMat, sx * 0.5, 0, 0); f.rotation.z = -sx * 0.3; f.castShadow = false; g.add(f);
    for (const [z, dy] of [[-0.6, 0.2], [-0.15, 0.24], [0.35, 0.22]]) g.add(M(new THREE.OctahedronGeometry(0.035), shine(0xffffff, 1.2), hullSide(AUR, SY, z, dy, sx) * 0.9, Y + dy, z, 1, 1.5, 1));
  }
  g.add(M(alongZ(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 16)), gl(0x2a2530), 0, 0.42, 1.0));
  g.add(M(new THREE.TorusGeometry(0.17, 0.03, 6, 18), shine(0x3dffb0, 1.2), 0, 0.42, 1.04));
  const flame = new THREE.Group(); flame.position.set(0, 0.42, 1.06); g.add(flame);
  flame.add(jet(0.22, 1.05, 0xb36bff, 0x3dffb0));
  flame.add(M(alongZ(new THREE.ConeGeometry(0.06, 0.45, 8)), glow(0xffffff, { opacity: 1 }), 0, 0, 0.22));
  sparkles(flame, 0x9fffe0, 1.4, 8);
  return { group: g, flame };
}

// ---------- 9 renspann: vit kungasläde och fyra springande renar ----------
// en ren: allt fast har hörnfärger i ett gemensamt material, så kropp, huvud och varje ben blir en mesh var
const tint = (geo, c) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.deleteAttribute('uv'); const cc = new THREE.Color(c), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
function deer(vc, nose) {
  const FUR = 0x8a5a3a, CREAM = 0xead6b4, DARK = 0x2a2530, HORN = 0xd9b98a, STRAP = 0xc4202f, BELL = 0xffc94a;
  const P = (geo, c, ...r) => M(tint(geo, c), vc, ...r);
  const d = new THREE.Group();
  d.add(P(alongZ(new THREE.CapsuleGeometry(0.2, 0.5, 2, 9)), FUR, 0, 0.82, 0, 0.95, 1, 1));
  d.add(P(new THREE.SphereGeometry(0.17, 7, 4), CREAM, 0, 0.8, -0.3, 0.95, 1, 0.8));
  const neck = P(new THREE.CapsuleGeometry(0.1, 0.24, 1, 7), FUR, 0, 1.02, -0.4); neck.rotation.x = -0.6; d.add(neck);
  d.add(P(new THREE.SphereGeometry(0.07, 5, 3), CREAM, 0, 0.92, 0.38));
  const collar = P(new THREE.TorusGeometry(0.15, 0.035, 3, 9), STRAP, 0, 0.97, -0.33); collar.rotation.x = -0.9; d.add(collar);
  d.add(P(new THREE.SphereGeometry(0.045, 5, 3), BELL, 0, 0.86, -0.47));
  d.add(P(new THREE.TorusGeometry(0.215, 0.03, 3, 10), STRAP, 0, 0.82, -0.04));
  const head = new THREE.Group(); head.position.set(0, 1.2, -0.52); head.userData.keep = true; d.add(head); d.userData.head = head;
  head.add(P(new THREE.SphereGeometry(0.15, 8, 5), FUR, 0, 0, 0, 0.9, 0.95, 1.1));
  head.add(P(alongZ(new THREE.CapsuleGeometry(0.085, 0.1, 1, 7)), CREAM, 0, -0.05, -0.16));
  if (nose) { head.add(M(new THREE.SphereGeometry(0.06, 6, 4), shine(0xff2a2a, 1.4), 0, -0.03, -0.29)); head.add(M(new THREE.SphereGeometry(0.1, 6, 4), glow(0xff5a4a, { opacity: 0.35 }), 0, -0.03, -0.29)); }
  else head.add(P(new THREE.SphereGeometry(0.045, 5, 3), DARK, 0, -0.03, -0.29));
  for (const sx of [-1, 1]) {
    head.add(P(new THREE.SphereGeometry(0.03, 4, 3), DARK, sx * 0.075, 0.04, -0.12));
    const ear = P(new THREE.ConeGeometry(0.045, 0.13, 4), FUR, sx * 0.13, 0.07, 0.03); ear.rotation.z = -sx * 1.2; head.add(ear);
    head.add(P(tube([[sx * 0.05, 0.1, 0.02], [sx * 0.12, 0.24, 0.05], [sx * 0.15, 0.38, -0.01]], 0.022, 4, 4), HORN));
    head.add(P(tube([[sx * 0.11, 0.21, 0.04], [sx * 0.22, 0.28, 0.02]], 0.016, 1, 4), HORN));
    head.add(P(tube([[sx * 0.14, 0.32, 0.01], [sx * 0.14, 0.4, -0.09]], 0.015, 1, 4), HORN));
  }
  const legs = [];
  for (const [front, z, y] of [[1, -0.28, 0.74], [0, 0.28, 0.76]]) for (const sx of [-1, 1]) {
    const L = new THREE.Group(); L.position.set(sx * 0.11, y, z); d.add(L); legs.push(L);
    L.userData = { front: !!front, sx, keep: true };
    L.add(P(new THREE.SphereGeometry(0.1, 5, 3), FUR, 0, -0.03, 0, 1, 1.3, 1.2));
    L.add(P(new THREE.CylinderGeometry(0.06, 0.04, y - 0.1, 5, 1, true), FUR, 0, -(y - 0.1) / 2 - 0.02, 0));
    L.add(P(new THREE.CylinderGeometry(0.048, 0.055, 0.08, 5), DARK, 0, -y + 0.04, 0));
    bake(L);
  }
  bake(head); bake(d); d.userData.keep = true;
  return { d, legs };
}

function reindeerSleigh() {
  const gold = gl(0xffc94a, { metalness: 0.7, roughness: 0.25 }), red = gl(0xb01c2e, { roughness: 0.7 });
  const g = sleigh({ body: gl(0xfbfaf6, { metalness: 0.05, roughness: 0.25 }), trim: gold, runner: gold, cushion: red, roll: gl(0xffffff, { roughness: 0.95 }), curl: 1.0, back: 0.92 });
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.06 : 0.14; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const sg = new THREE.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: false });
  g.add(M(sg, shine(0xffd75a, 0.6, { metalness: 0.4 }), 0, 0.98, 0.9));
  for (const sx of [-1, 1]) { const s = M(sg, shine(0xffd75a, 0.5, { metalness: 0.4 }), sx * 0.61, 0.48, 0.15); s.rotation.y = sx * Math.PI / 2; g.add(s); }
  // spannet: draget av guld, två par renar, tömmar till tomtens händer
  const team = new THREE.Group(); team.userData.keep = true; g.add(team);
  const vc = gl(0xffffff, { vertexColors: true, roughness: 0.6 }), legs = [], herd = [], pairs = [[-2.0, -1.45], [-3.6, -3.0]];
  pairs.forEach(([z, barZ], p) => {
    team.add(M(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8).rotateZ(Math.PI / 2), gold, 0, 0.62, barZ));
    for (const sx of [-1, 1]) {
      const { d, legs: L } = deer(vc, p === 1 && sx < 0); d.position.set(sx * 0.42, 0, z); team.add(d); herd.push(d); legs.push(...L);
      d.userData.y = 0; d.userData.ph = p * 0.9 + (sx > 0 ? 0.35 : 0);
      for (const tx of [-0.2, 0.2]) team.add(M(tube([[sx * 0.42 + tx, 0.8, z - 0.02], [sx * 0.42 + tx * 1.2, 0.68, (z + barZ) / 2], [sx * 0.42 + tx * 1.3, 0.62, barZ]], 0.014, 6, 4), gl(0x5a2a1a)));
    }
  });
  team.add(M(tube([[0, 0.36, -0.98], [0, 0.52, -1.4], [0, 0.62, -2.6], [0, 0.66, -3.75]], 0.032, 20, 6), gold));
  for (const sx of [-1, 1]) team.add(M(tube([[sx * 0.56, 0.68, -0.3], [sx * 0.5, 0.74, -1.1], [sx * 0.43, 0.96, -2.3], [sx * 0.43, 0.9, -3.1], [sx * 0.43, 0.97, -3.92]], 0.014, 32, 4), gl(0x9e1527, { roughness: 0.6 })));
  const flame = puff(0xffe9a8, 0xffd75a, 1.35); flame.position.set(0, 0.45, 1.02); g.add(flame);
  sparkles(flame, 0xffffff, 1.6, 6);
  bake(team);
  for (const L of legs) { const d = L.parent; L.userData.ph = d.userData.ph + (L.userData.front ? Math.PI : 0) + (L.userData.sx > 0 ? 0.45 : 0); }
  return { group: g, flame, team: { legs, deer: herd, group: team } };
}

// Renarnas galopp: t = tid i sekunder, speed = fart (m/s). Vid fart 0 står de still.
export function gallop(team, t, speed = 12) {
  if (!team) return;
  const run = Math.min(1, Math.max(0, speed) / 5), w = (1.6 + Math.min(speed, 40) * 0.035) * Math.PI * 2;
  for (const d of team.deer) {
    const ph = t * w + d.userData.ph;
    d.position.y = d.userData.y + run * Math.max(0, Math.sin(ph + 0.6)) * 0.1;
    d.rotation.x = run * Math.cos(ph) * 0.08;
    if (d.userData.head) d.userData.head.rotation.x = run * Math.sin(ph + 1.2) * 0.14;
  }
  for (const L of team.legs) {
    const u = L.userData, s = Math.sin(t * w + u.ph);
    L.rotation.x = run * (s * (u.front ? 0.7 : 0.6) + (u.front ? 0.12 : -0.12));
  }
}

const BUILD = [wooden, pulka, snowracer, santaSleigh, bob, rocket, icejet, goldSleigh, aurora, reindeerSleigh];
// p5 Slädutseenden (köp): samma släde som uppgraderingen ger, men kroppen målas om. Släden byggs med en märkfärg och
// alla material med märkfärgen byts mot utseendets material innan den bakas ihop (gäller alla tio slädarna).
export const SKINS = {
  neon: { sv: 'Neonsläde', en: 'Neon sled', icon: '💠' },
  cane: { sv: 'Polkagrissläde', en: 'Candy cane sled', icon: '🍬' },
  rainbow: { sv: 'Regnbågssläde', en: 'Rainbow sled', icon: '🌈' },
  stjarn: { sv: 'Stjärnsläden', en: 'Star sled', icon: '⭐', pass: true, tk: 'passSled' },     // p4: Tomtepassets guldstege säsong 1 (nivå 15)
  silver: { sv: 'Silversläden', en: 'Silver sled', icon: '🥈', pass: true, tk: 'passSled2' },  // s5: guldstegen säsong 2 (Vinterspelen)
};
const MARK = 0x13a5e7, RAINBOW = [], STAR = [];
const SPARK = 'vec3 sgC = floor(vSkinP * 9.0); float sgH = fract(sin(dot(sgC, vec3(12.9898, 78.233, 37.719))) * 43758.5453); float sgD = step(0.9, sgH) * step(length(fract(vSkinP * 9.0) - 0.5), 0.3); vec4 diffuseColor = vec4( mix(diffuse, vec3(1.0), sgD), opacity );';
// läget i släden till fragmentskuggningen (bake tar bort uv), för ränder och gnistor
const withPos = (m, key, frag) => { m.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkinP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkinP = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkinP;').replace('vec4 diffuseColor = vec4( diffuse, opacity );', frag);
}; m.customProgramCacheKey = () => key; return m; };
// slädarna som inte målas med s.sled: kroppens egen färg (träkälkens plankor och ram, guldslädens guld, isjetens skrov, norrskensslädens skrov, renspannets släde)
const BODY = { 0: [0xc0834a, 0x8b4b2b], 6: 0xf7f5f0, 7: 0xffcf4f, 8: 0x1f2a44, 9: 0xfbfaf6 };
function skinMat(k) {
  if (k === 'neon') return shine(0x29e6ff, 0.85);
  if (k === 'rainbow') { const m = new THREE.MeshStandardMaterial({ color: 0xff4f6a, emissive: 0xff4f6a, emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.2 }); RAINBOW.push(m); if (RAINBOW.length > 6) RAINBOW.shift(); return m; }
  if (k === 'cane') return withPos(gl(0xd9283c, { roughness: 0.35 }), 'skin-cane',   // röda och vita ränder; egen nyans: bake slår ihop lika material
    'float skinSt = step(0.5, fract((vSkinP.z * 0.8 + vSkinP.y * 0.6 + vSkinP.x * 0.3) * 3.2)); vec4 diffuseColor = vec4( mix(diffuse, vec3(0.97, 0.95, 0.92), skinSt), opacity );');
  if (k === 'stjarn') {                                 // guld med vita gnistor som glimmar (tickSkins)
    const m = withPos(new THREE.MeshStandardMaterial({ color: 0xffcf4f, emissive: 0xffa21a, emissiveIntensity: 0.35, metalness: 0.55, roughness: 0.28 }), 'skin-stjarn', SPARK);
    STAR.push(m); if (STAR.length > 6) STAR.shift(); return m;
  }
  if (k === 'silver') {                                 // blank silver med blå glöd och gnistor (s5 Vinterspelen)
    const m = withPos(new THREE.MeshStandardMaterial({ color: 0xdfe6ef, emissive: 0x3f7fd6, emissiveIntensity: 0.3, metalness: 0.75, roughness: 0.22 }), 'skin-silver', SPARK);
    STAR.push(m); if (STAR.length > 6) STAR.shift(); return m;
  }
  return null;
}
// regnbågsslädens färg vandrar runt färghjulet (anropas varje bildruta)
export function tickSkins(t) {
  for (const m of RAINBOW) { m.color.setHSL((t * 0.12) % 1, 0.85, 0.55); m.emissive.setHSL((t * 0.12) % 1, 0.9, 0.35); }
  for (const m of STAR) m.emissiveIntensity = 0.3 + 0.22 * Math.sin(t * 3.1);
}
// Släden för nivå i (index i SLEDS). Ger { group, flame, team, seatY }; lågan är dold tills tomten boostar.
export function sledModel(i, suit = {}) {
  const sk = SKINS[suit.skin] ? suit.skin : '';
  const S = BUILD[Math.max(0, Math.min(BUILD.length - 1, i | 0))](sk ? { ...suit, sled: MARK, metal: false } : suit);
  if (sk) {
    const mat = skinMat(sk), body = [MARK, ...[].concat(BODY[i | 0] || [])];
    S.group.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial && body.includes(o.material.color?.getHex())) o.material = mat; });
  }
  bake(S.flame); S.flame.visible = false; S.flame.userData.keep = true; S.team = S.team || null; S.seatY = S.seatY ?? 0.55;
  bake(S.group);
  return S;
}
