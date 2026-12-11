// Bygger 3D-världen för en bana: dalen, himlen, snön, föremålen och dekoren.
import * as THREE from 'three';
import { PRE, W, baseY, cxAt, hAt, yawAt, rampH, rng, bank } from './track.js';
import * as MD from './models.js';

export const P = (T, s, dx, y) => new THREE.Vector3(cxAt(T, s) + dx, y, -s);
const COLS = [-72, -54, -40, -30, -23, -18.5, -15, -12.5, -10.5, -8.8, -7, -5, -2.5, 0, 2.5, 5, 7, 8.8, 10.5, 12.5, 15, 18.5, 23, 30, 40, 54, 72];

export function buildSky(scene) {
  // dagsljus: klarblå himmel som bleknar mot ett ljust dis vid horisonten
  const geo = new THREE.SphereGeometry(900, 32, 16);
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x3f8fe6) }, mid: { value: new THREE.Color(0x9fd2fa) }, bot: { value: new THREE.Color(0xeef8ff) } },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top, mid, bot; varying vec3 vp; void main(){ float h = vp.y; vec3 c = h > 0.12 ? mix(mid, top, smoothstep(0.12, 0.7, h)) : mix(bot, mid, smoothstep(-0.05, 0.12, h)); gl_FragColor = vec4(c, 1.0); }' });
  const sky = new THREE.Mesh(geo, mat); sky.renderOrder = -10; scene.add(sky);
  // berg långt bort i tre lager: blekare ju längre bort
  const far = new THREE.Group(); scene.add(far);
  const r = rng(77);
  const layers = [[760, 0xd7e9fa, 0xffffff, 26], [620, 0xbcd9f3, 0xf4faff, 22], [500, 0xa9cdee, 0xffffff, 18]];
  for (const [R, rock, cap, n] of layers) {
    const mr = new THREE.MeshBasicMaterial({ color: rock, fog: false }), mc = new THREE.MeshBasicMaterial({ color: cap, fog: false });
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * 0.95 + (i / n) * Math.PI * 1.9 + r() * 0.1, h = 70 + r() * 150, w = 90 + r() * 120;
      const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5 + (r() * 3 | 0)), mr); m.position.set(Math.sin(a) * R, h / 2 - 60, -Math.cos(a) * R); m.rotation.y = r() * 6; m.renderOrder = -8; far.add(m);
      const c = new THREE.Mesh(new THREE.ConeGeometry(w * 0.4, h * 0.36, m.geometry.parameters.radialSegments), mc); c.position.copy(m.position); c.position.y += h * 0.33; c.rotation.y = m.rotation.y; c.renderOrder = -8; far.add(c);
    }
  }
  return { sky, far, aurora: { uniforms: { t: { value: 0 } } } };
}

// snöstruktur: mjuka ränder längs åkriktningen och små glittriga prickar (multipliceras med markens färg)
let snowTex;
function snowTexture() {
  if (snowTex) return snowTex;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = rng(9);
  x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { const px = r() * 256, w = 2 + r() * 6; x.fillStyle = `rgba(150,190,235,${0.04 + r() * 0.07})`; x.fillRect(px, 0, w, 256); }
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(170,205,240,${r() * 0.35})`; x.fillRect(r() * 256, r() * 256, 2, 2); }
  snowTex = new THREE.CanvasTexture(c); snowTex.wrapS = snowTex.wrapT = THREE.RepeatWrapping; snowTex.anisotropy = 4; snowTex.colorSpace = THREE.SRGBColorSpace; return snowTex;
}

export function buildWorld(T, scene, opts = {}) {
  const g = new THREE.Group(); scene.add(g);
  const r = rng(T.seed + 5), end = T.len + 300;
  // ---------- marken ----------
  const rows = []; for (let s = -PRE; s <= end; s += 2) rows.push(s);
  const nc = COLS.length, pos = new Float32Array(rows.length * nc * 3), colr = new Float32Array(rows.length * nc * 3), uvs = new Float32Array(rows.length * nc * 2), idx = [];
  // isblå åkbana i mitten, vita snövallar, lite blåare längre upp på dalväggarna
  const ice = new THREE.Color(0xbfe3fb), snow = new THREE.Color(0xffffff), wall = new THREE.Color(0xe4f0fc), tmp = new THREE.Color();
  rows.forEach((s, i) => COLS.forEach((dx, j) => {
    const k = (i * nc + j) * 3, x = cxAt(T, s) + dx, y = hAt(T, s) + bank(dx), a = Math.abs(dx);
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = -s; uvs[(i * nc + j) * 2] = dx / 24; uvs[(i * nc + j) * 2 + 1] = s / 30;
    if (a <= W - 1) tmp.copy(ice); else if (a <= W + 1.5) tmp.copy(ice).lerp(snow, (a - W + 1) / 2.5); else tmp.copy(snow).lerp(wall, Math.min(1, (a - 12) / 30));
    colr[k] = tmp.r; colr[k + 1] = tmp.g; colr[k + 2] = tmp.b;
  }));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + nc; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.BufferAttribute(colr, 3)); gg.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); gg.setIndex(idx); gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, map: snowTexture(), roughness: 0.55, metalness: 0.02 })); ground.receiveShadow = true; g.add(ground);
  // klippor med snötoppar längs dalväggarna
  const cliffs = [];
  for (let s = -PRE; s < end; s += 9 + r() * 8) for (const side of [-1, 1]) if (r() < 0.7) cliffs.push([s, side * (19 + r() * 16), 5 + r() * 7, 6 + r() * 12, r() * 6]);
  const rockG = new THREE.IcosahedronGeometry(1, 1); { const p = rockG.attributes.position; for (let i = 0; i < p.count; i++) { const n = 0.8 + 0.35 * Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.7 + p.getZ(i) * 4.3); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } rockG.computeVertexNormals(); }
  const capG = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.42);
  const rockM = new THREE.InstancedMesh(rockG, new THREE.MeshStandardMaterial({ color: 0xc2895a, roughness: 0.85, flatShading: true }), cliffs.length);
  const capM = new THREE.InstancedMesh(capG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), cliffs.length);
  { const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = new THREE.Vector3(), yax = new THREE.Vector3(0, 1, 0);
    cliffs.forEach(([s, dx, w, h, ry], i) => {
      const base = P(T, s, dx, baseY(T, s, dx) - 1.5); qq.setFromAxisAngle(yax, ry);
      m4.compose(base.clone().setY(base.y + h * 0.45), qq, sv.set(w, h, w * 0.9)); rockM.setMatrixAt(i, m4);
      m4.compose(base.clone().setY(base.y + h * 0.45 + h * 0.62), qq, sv.set(w * 0.82, h * 0.5, w * 0.74)); capM.setMatrixAt(i, m4);
    }); }
  rockM.castShadow = true; rockM.receiveShadow = capM.receiveShadow = true; g.add(rockM, capM);
  // spårlinjer i mitten (svaga blå ränder som visar farten)
  const strip = (s0, s1, dx0, dx1, lift, mat, vScale = 0) => {
    const rr = []; for (let s = s0; s <= s1 + 0.01; s += Math.min(2, (s1 - s0) / 4)) rr.push(s);
    const p = [], uv = [], ix = [];
    rr.forEach((s, i) => { for (const [j, dx] of [dx0, dx1].entries()) { const v = P(T, s, dx, baseY(T, s, dx) + lift); p.push(v.x, v.y, v.z); uv.push(j, vScale ? (s - s0) / vScale : 0); } if (i) { const a = (i - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m); return m;
  };
  // ---------- is, fartplattor, hopp ----------
  const iceMat = new THREE.MeshStandardMaterial({ color: 0x8fd3ff, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.78, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const z of T.ice) strip(z.s0, z.s1, -W - 0.5, W + 0.5, 0.03, iceMat);
  const bt = MD.boostTexture(); const boostMat = new THREE.MeshBasicMaterial({ map: bt, polygonOffset: true, polygonOffsetFactor: -3 });
  for (const o of T.objs) if (o.k === 'boost') strip(o.s, o.s + o.len, o.dx - 1.6, o.dx + 1.6, 0.05, boostMat, 1.75);
  const rampMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true, side: THREE.DoubleSide });
  for (const o of T.ramps) {
    const s0 = o.s - o.len, s1 = o.s, l = o.dx - o.w / 2, rr = o.dx + o.w / 2;
    const v = (s, dx, top) => P(T, s, dx, baseY(T, s, dx) + (top ? rampH(T, s - 0.001, dx) : 0) - (top ? 0 : 0.3));
    const A = v(s0, l, 1), B = v(s0, rr, 1), C = v(s1, l, 1), D = v(s1, rr, 1), Cb = v(s1, l, 0), Db = v(s1, rr, 0), Ab = v(s0, l, 0), Bb = v(s0, rr, 0);
    const tris = [[A, B, C, 0xe6b070], [C, B, D, 0xe6b070], [C, D, Cb, 0xd8283b], [Cb, D, Db, 0xd8283b], [A, C, Cb, 0xf7f5f0], [A, Cb, Ab, 0xf7f5f0], [B, Db, D, 0xf7f5f0], [B, Bb, Db, 0xf7f5f0]];
    const p = [], c = []; for (const [a, b, d, cc] of tris) { for (const q of [a, b, d]) p.push(q.x, q.y, q.z); const k = new THREE.Color(cc); for (let i = 0; i < 3; i++) c.push(k.r, k.g, k.b); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, rampMat); m.castShadow = m.receiveShadow = true; g.add(m);
    // två polkagrisar vid hoppet
    for (const sx of [l - 0.4, rr + 0.4]) { const cc = MD.candyCane(1.4); cc.position.copy(P(T, s1, sx, baseY(T, s1, sx))); cc.rotation.y = sx < o.dx ? 0 : Math.PI; g.add(cc); }
  }
  // ---------- paket (instanser) ----------
  const gifts = T.objs.filter((o) => o.k === 'gift');
  const GCOL = [0xd8283b, 0x2a8a4a, 0x2f6fd6, 0x8a3fd0, 0xf08a1c, 0xe24c9a];
  const boxM = new THREE.InstancedMesh(MD.giftGeo(), new THREE.MeshStandardMaterial({ roughness: 0.5 }), gifts.length || 1);
  const ribM = new THREE.InstancedMesh(MD.ribbonGeo(), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.3 }), gifts.length || 1);
  boxM.castShadow = ribM.castShadow = true; boxM.count = ribM.count = gifts.length;
  const giftBase = gifts.map((o, i) => {
    const y = baseY(T, o.s, o.dx) + rampH(T, o.s, o.dx) + o.air + 0.5;
    boxM.setColorAt(i, new THREE.Color(o.gold ? 0xffc94a : GCOL[i % GCOL.length])); ribM.setColorAt(i, new THREE.Color(o.gold ? 0xd8283b : 0xffe08a));
    return { o, p: P(T, o.s, o.dx, y), scale: o.gold ? 1.5 : 1, gone: 0 };
  });
  g.add(boxM, ribM);
  const giftById = new Map(giftBase.map((b, i) => [b.o.id, i]));
  // ---------- hinder ----------
  const obstGeo = { snogubbe: MD.snowmanGeo(), sten: MD.rockGeo(), gran: MD.pineGeo() };
  const obst = new Map();
  for (const o of T.objs) if (o.k === 'obst') {
    const m = new THREE.Mesh(obstGeo[o.kind], MD.MAT.vcol); m.position.copy(P(T, o.s, o.dx, baseY(T, o.s, o.dx))); m.rotation.y = r() * 6.28;
    if (o.kind === 'gran') m.scale.setScalar(0.85); m.castShadow = true; g.add(m); obst.set(o.id, { m, fly: null });
  }
  // ---------- dekor ----------
  const trees = [];
  for (let s = -PRE; s < end; s += 2.6) for (const side of [-1, 1]) {
    if (r() < 0.35) continue;
    const far = r() < 0.55, dx = side * (far ? 22 + r() * 48 : 14.2 + r() * 7);
    trees.push([s + r() * 2, dx, 0.8 + r() * (far ? 1.1 : 0.7), r() * 6.28]);
  }
  const treeM = new THREE.InstancedMesh(MD.pineGeo(), MD.MAT.vcol, trees.length); treeM.castShadow = !opts.low;
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  trees.forEach(([s, dx, k, ry], i) => { q.setFromAxisAngle(up, ry); sc.setScalar(k); mm.compose(P(T, s, dx, baseY(T, s, dx) - 0.2), q, sc); treeM.setMatrixAt(i, mm); });
  g.add(treeM);
  const houseGeos = [MD.houseGeo(0xb5523b), MD.houseGeo(0x5b7fb5), MD.houseGeo(0xd9a441)];
  for (let s = 60 + r() * 60; s < end - 40; s += 90 + r() * 90) {
    const side = r() < 0.5 ? -1 : 1, dx = side * (19 + r() * 8);
    const m = new THREE.Mesh(houseGeos[r() * 3 | 0], MD.MAT.vcol); m.position.copy(P(T, s, dx, baseY(T, s, dx) - 0.3 - Math.abs(dx) * 0.06));
    m.rotation.y = -side * Math.PI / 2 + (r() - 0.5) * 0.4; m.castShadow = true; g.add(m);
  }
  const lamps = []; for (let s = 20; s < end; s += 34) for (const side of [-1, 1]) lamps.push([s + (side > 0 ? 17 : 0), side * 9.6]);
  const lampM = new THREE.InstancedMesh(MD.lampGeo(), MD.MAT.vcol, lamps.length);
  lamps.forEach(([s, dx], i) => { mm.compose(P(T, s, dx, baseY(T, s, dx)), q.identity(), sc.setScalar(1)); lampM.setMatrixAt(i, mm); }); g.add(lampM);
  for (let s = 40; s < end - 20; s += 70 + r() * 40) for (const side of [-1, 1]) { const c = MD.candyCane(2.4); c.position.copy(P(T, s, side * 8.4, baseY(T, s, side * 8.4))); c.rotation.y = side > 0 ? Math.PI : 0; g.add(c); }
  // mål och start
  const arch = MD.finishArch(opts.finishText || 'MÅL'); arch.position.copy(P(T, T.len, 0, hAt(T, T.len))); arch.rotation.y = -yawAt(T, T.len); g.add(arch);
  const setBand = () => {}; // (slangbellan ersattes av starttornen, se models.startTower)
  // ---------- uppdatering per bildruta ----------
  const e = new THREE.Euler(), one = new THREE.Vector3();
  function update(dt, t, s) {
    bt.offset.y = -t * 1.5;
    for (let i = 0; i < giftBase.length; i++) {
      const b = giftBase[i]; const d = b.o.s - s; if (d < -15 || d > 160) { if (!b.parked) { mm.makeScale(0, 0, 0); boxM.setMatrixAt(i, mm); ribM.setMatrixAt(i, mm); b.parked = true; } continue; }
      b.parked = false;
      let k = b.scale, y = b.p.y + Math.sin(t * 3 + i) * 0.12;
      if (b.gone) { b.gone += dt; k *= Math.max(0, 1 - b.gone * 3); y += b.gone * 6; }
      e.set(0.15, t * 1.8 + i, 0.1); q.setFromEuler(e); one.set(b.p.x, y, b.p.z); sc.setScalar(k); mm.compose(one, q, sc);
      boxM.setMatrixAt(i, mm); ribM.setMatrixAt(i, mm);
    }
    boxM.instanceMatrix.needsUpdate = ribM.instanceMatrix.needsUpdate = true;
    for (const [, h] of obst) if (h.fly) { h.fly.t += dt; const f = h.fly; h.m.position.addScaledVector(f.v, dt); f.v.y -= 14 * dt; h.m.rotation.x += f.spin * dt; h.m.rotation.z += f.spin * 0.6 * dt; if (f.t > 1.6) { h.m.visible = false; h.fly = null; } }
  }
  function takeGift(o) { const i = giftById.get(o.id); if (i !== undefined && !giftBase[i].gone) giftBase[i].gone = 0.001; }
  function hitObst(o, dir = 1) { const h = obst.get(o.id); if (h && !h.fly) h.fly = { t: 0, v: new THREE.Vector3(dir * 5, 7, -6), spin: 6 }; }
  function reset() { for (const b of giftBase) b.gone = 0; for (const [, h] of obst) { h.fly = null; h.m.visible = true; } }
  // obstaklens startlägen sparas för reset
  for (const [id, h] of obst) h.home = h.m.position.clone();
  const reset2 = reset; function resetAll() { reset2(); for (const [, h] of obst) { h.m.position.copy(h.home); h.m.rotation.x = h.m.rotation.z = 0; } }
  function dispose() { scene.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  return { group: g, update, takeGift, hitObst, reset: resetAll, dispose, setBand };
}

// ---------- snöfall och snöyra ----------
let dotTex;
function dot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  dotTex = new THREE.CanvasTexture(c); return dotTex;
}
export function snowfall(scene, n = 1100) {
  const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 70; p[i * 3 + 1] = Math.random() * 40 - 8; p[i * 3 + 2] = (Math.random() - 0.5) * 90; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, map: dot(), transparent: true, opacity: 0.9, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  return (dt, cam, v = 0) => {
    for (let i = 0; i < n; i++) {
      let y = p[i * 3 + 1] - dt * 2.2, z = p[i * 3 + 2] + dt * v, x = p[i * 3] + Math.sin(y * 0.5 + i) * dt * 0.4;
      if (y < -10) y += 48; if (z > 30) z -= 90;
      p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z;
    }
    pts.position.set(cam.position.x, cam.position.y, cam.position.z - 25); geo.attributes.position.needsUpdate = true;
  };
}
export function sprayer(scene, n = 260) {
  const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3).fill(-9999), c = new Float32Array(n * 3).fill(1), parts = [];
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.42, map: dot(), vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  for (let i = 0; i < n; i++) parts.push({ x: 0, y: -9999, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
  let k = 0;
  const emit = (at, vel, color = 0xffffff, spread = 2) => {
    const P0 = parts[k], cc = new THREE.Color(color); k = (k + 1) % n;
    P0.x = at.x; P0.y = at.y; P0.z = at.z; P0.vx = vel.x + (Math.random() - 0.5) * spread; P0.vy = vel.y + Math.random() * spread; P0.vz = vel.z + (Math.random() - 0.5) * spread; P0.life = 0.6 + Math.random() * 0.4;
    const j = (parts.indexOf(P0)) * 3; c[j] = cc.r; c[j + 1] = cc.g; c[j + 2] = cc.b;
  };
  const update = (dt) => {
    for (let i = 0; i < n; i++) { const q = parts[i]; if (q.life <= 0) { p[i * 3 + 1] = -9999; continue; } q.life -= dt; q.vy -= 9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; p[i * 3] = q.x; p[i * 3 + 1] = q.y; p[i * 3 + 2] = q.z; }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  return { emit, update };
}
