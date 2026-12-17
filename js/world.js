// Bygger 3D-världen för en bana: dalen, himlen, snön, föremålen, det som lever och dekoren.
import * as THREE from 'three';
import { PRE, W, baseY, groundY, cxAt, hAt, yawAt, rampH, mogulH, rng, bank, bankF, moverPos, MOVER } from './track.js';
import * as MD from './models.js';
import * as PR from './props.js';

export const P = (T, s, dx, y) => new THREE.Vector3(cxAt(T, s) + dx, y, -s);
const COLS = [-72, -54, -40, -30, -23, -18.5, -15, -12.5, -10.5, -8.8, -7, -5, -2.5, 0, 2.5, 5, 7, 8.8, 10.5, 12.5, 15, 18.5, 23, 30, 40, 54, 72];

// norrsken i himlens shader: tre ridåer runt hela horisonten med en skarp ljus underkant, strålar och veck som rör sig.
// night = 0 hoppar över allt nattligt, så att dagshimlen blir exakt som förut.
const SKY_FRAG = `uniform vec3 top, mid, bot; uniform float night, t; varying vec3 vp;
vec3 curtain(float az, float h, float i) {
  float base = 0.13 + 0.06 * i + 0.045 * sin(az * 2.0 + t * 0.06 + i * 2.1) + 0.02 * sin(az * 5.3 - t * 0.09 + i * 1.3);
  float y = h - base, H = 0.2 + 0.08 * sin(az * 1.6 + i * 0.7 + t * 0.04), v = max(y, 0.0) / H;
  float body = smoothstep(-0.015, 0.004, y) * (exp(-v * 1.7) + 0.8 * exp(-v * 12.0));
  float rays = 0.55 + 0.45 * sin(az * 36.0 + 3.0 * sin(az * 6.0 + t * 0.22 + i) + t * 0.45 + i * 4.0);
  rays *= 0.7 + 0.3 * sin(az * 91.0 - t * 0.8 + i * 7.0);
  float fold = smoothstep(0.1, 0.9, 0.5 + 0.5 * sin(az * 2.7 - t * 0.11 + i * 2.4));
  float shim = 0.8 + 0.2 * sin(t * 1.3 + az * 11.0 + i * 5.0);
  vec3 g = i < 0.5 ? vec3(0.25, 1.0, 0.62) : i < 1.5 ? vec3(0.2, 0.95, 0.8) : vec3(0.45, 0.95, 0.7);
  vec3 c = mix(g, vec3(0.6, 0.32, 1.0), smoothstep(0.15, 0.85, v));
  c = mix(c, vec3(1.0, 0.42, 0.85), smoothstep(0.8, 1.6, v) * 0.7);
  return c * body * rays * (0.25 + 0.75 * fold) * shim;
}
void main(){
  vec3 d = normalize(vp); float h = vp.y;
  vec3 c = h > 0.12 ? mix(mid, top, smoothstep(0.12, 0.7, h)) : mix(bot, mid, smoothstep(-0.05, 0.12, h));
  if (night > 0.0) {
    float az = atan(d.x, -d.z);
    vec3 a = curtain(az, d.y, 0.0) * 1.6 + curtain(az + 1.3, d.y, 1.0) * 1.25 + curtain(az - 2.2, d.y, 2.0) * 1.0;
    c += a * night * smoothstep(-0.02, 0.06, h);
  }
  gl_FragColor = vec4(c, 1.0);
}`;
export function buildSky(scene) {
  // dagsljus: klarblå himmel som bleknar mot ett ljust dis vid horisonten
  const geo = new THREE.SphereGeometry(900, 32, 16), tU = { value: 0 };
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x3f8fe6) }, mid: { value: new THREE.Color(0x9fd2fa) }, bot: { value: new THREE.Color(0xeef8ff) }, night: { value: 0 }, t: tU },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: SKY_FRAG });
  const sky = new THREE.Mesh(geo, mat); sky.renderOrder = -10; scene.add(sky);
  // stjärnor (bara i natten): följer himlen, eftersom de sitter i den
  const NS = 1400, sp = new Float32Array(NS * 3), sc = new Float32Array(NS * 3), sr = rng(91), cc = new THREE.Color();
  for (let i = 0; i < NS; i++) {
    const az = sr() * Math.PI * 2, el = Math.asin(0.04 + sr() * 0.96) , R = 860;
    sp[i * 3] = Math.cos(el) * Math.sin(az) * R; sp[i * 3 + 1] = Math.sin(el) * R; sp[i * 3 + 2] = -Math.cos(el) * Math.cos(az) * R;
    const b = 0.35 + Math.pow(sr(), 3) * 0.65; cc.setHSL(sr() < 0.3 ? 0.6 : 0.12, 0.5, 0.82).multiplyScalar(b); sc[i * 3] = cc.r; sc[i * 3 + 1] = cc.g; sc[i * 3 + 2] = cc.b;
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 3.2, sizeAttenuation: false, map: dot(), vertexColors: true, transparent: true, depthWrite: false, fog: false }));
  stars.renderOrder = -9; stars.visible = false; stars.frustumCulled = false; sky.add(stars);
  // berg långt bort i tre lager: blekare ju längre bort
  const far = new THREE.Group(); scene.add(far);
  const r = rng(77), mats = [];
  const layers = [[760, 0xd7e9fa, 0xffffff, 26], [620, 0xbcd9f3, 0xf4faff, 22], [500, 0xa9cdee, 0xffffff, 18]];
  for (const [R, rock, cap, n] of layers) {
    const mr = new THREE.MeshBasicMaterial({ color: rock, fog: false }), mc = new THREE.MeshBasicMaterial({ color: cap, fog: false }); mats.push([mr, rock, mc, cap]);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * 0.95 + (i / n) * Math.PI * 1.9 + r() * 0.1, h = 70 + r() * 150, w = 90 + r() * 120;
      const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5 + (r() * 3 | 0)), mr); m.position.set(Math.sin(a) * R, h / 2 - 60, -Math.cos(a) * R); m.rotation.y = r() * 6; m.renderOrder = -8; far.add(m);
      const c = new THREE.Mesh(new THREE.ConeGeometry(w * 0.4, h * 0.36, m.geometry.parameters.radialSegments), mc); c.position.copy(m.position); c.position.y += h * 0.33; c.rotation.y = m.rotation.y; c.renderOrder = -8; far.add(c);
    }
  }
  // norrskenet rör sig av sig självt: himlen räknar upp sin klocka varje gång den ritas (S.update(dt) går också)
  const S = { sky, far, mats, stars, theme: 'jul', aurora: { uniforms: mat.uniforms }, clock: 0, manual: false,
    update(dt) { S.manual = true; S.clock += Math.min(dt || 0, 0.1); tU.value = S.clock; } };
  sky.onBeforeRender = () => { if (!S.manual) tU.value = performance.now() / 1000; };
  return S;
}
// himlens tema: jul (dag), alp (djupare blå, högre gråa berg) eller norr (natt med stjärnor och norrsken).
// lights = { hemi, sun } från main.js; utelämnas de letas ljusen upp i scenen. Allt återställs när man byter tillbaka.
const NIGHT = { top: 0x070b26, mid: 0x1a1d58, bot: 0x2b3a7c, fog: 0x22306a, rock: [0x34448a, 0x2a3878, 0x222e66], cap: [0x6a80bf, 0x8095cb, 0x98acd9],
  hemi: [0xb4c8ff, 0x4a5aa8, 1.45], sun: [0xd2deff, 1.75] };
// Pepparkaksbergen: varm solnedgång – rosa himmel, persikofärgat dis och pepparkaksbruna berg med glasyrtoppar
const SUNSET = { top: 0xd2649a, mid: 0xffa98a, bot: 0xffe3c4, fog: 0xffdccb, rock: [0xe0a080, 0xc98266, 0xb86a50], cap: [0xfff2f6, 0xfff6fa, 0xffffff],
  hemi: [0xffe6d6, 0xd89aa8, 1.55], sun: [0xffcf9a, 2.25] };
// Fjällvärlden (s5): klar vinterdag – djupblå himmel, höga snötäckta fjäll och starkare sol
const FJALL = { top: 0x1c5ccc, mid: 0x7cc0f8, bot: 0xf4fbff, fog: 0xe8f4ff, rock: [0xe6eef8, 0xcbd8e8, 0xb3c3d9], sun: 1.18 };
export function setSkyTheme(S, theme, scene, lights) {
  const fj = theme === 'fjall', alp = theme === 'alp' || fj, norr = theme === 'norr', pep = theme === 'peppar', u = S.sky.material.uniforms;
  const hemi = lights?.hemi || scene?.children.find((o) => o.isHemisphereLight), sun = lights?.sun || scene?.children.find((o) => o.isDirectionalLight);
  // dagens värden sparas första gången, så att de kan läggas tillbaka
  if (!S.base) S.base = { fog: scene?.fog ? [scene.fog.near, scene.fog.far] : null, hemi: hemi && [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity], sun: sun && [sun.color.clone(), sun.intensity] };
  S.theme = theme; u.night.value = norr ? 1 : 0; S.stars.visible = norr;
  if (norr) {
    // ShaderMaterial skriver färgen rakt ut: sätt värdena som de ska synas
    u.top.value.setHex(NIGHT.top, THREE.LinearSRGBColorSpace); u.mid.value.setHex(NIGHT.mid, THREE.LinearSRGBColorSpace); u.bot.value.setHex(NIGHT.bot, THREE.LinearSRGBColorSpace);
    S.mats.forEach(([m, , mc], i) => { m.color.set(NIGHT.rock[i]); mc.color.set(NIGHT.cap[i]); });
  } else if (pep) {
    u.top.value.set(SUNSET.top); u.mid.value.set(SUNSET.mid); u.bot.value.set(SUNSET.bot);
    S.mats.forEach(([m, , mc], i) => { m.color.set(SUNSET.rock[i]); mc.color.set(SUNSET.cap[i]); });
  } else if (fj) {
    u.top.value.set(FJALL.top); u.mid.value.set(FJALL.mid); u.bot.value.set(FJALL.bot);
    S.mats.forEach(([m, , mc, cc], i) => { m.color.set(FJALL.rock[i]); mc.color.set(cc); });
  } else {
    u.top.value.set(alp ? 0x2a6fd6 : 0x3f8fe6); u.mid.value.set(alp ? 0x8cc4f5 : 0x9fd2fa); u.bot.value.set(0xeef8ff);
    S.mats.forEach(([m, c, mc, cc], i) => { m.color.set(alp ? [0xc9d6e6, 0xa9bad0, 0x8c9fba][i] : c); mc.color.set(cc); });
  }
  S.far.scale.set(1, fj ? 2.1 : alp ? 1.7 : 1, 1);
  if (scene?.fog) {
    scene.fog.color.set(norr ? NIGHT.fog : pep ? SUNSET.fog : fj ? FJALL.fog : alp ? 0xe3f0ff : 0xe9f5ff);
    if (S.base.fog) { scene.fog.near = S.base.fog[0] + (norr ? 20 : 0); scene.fog.far = S.base.fog[1] + (norr ? 40 : 0); }
  }
  if (hemi && S.base.hemi) { const [c, g, k] = norr ? NIGHT.hemi : pep ? SUNSET.hemi : S.base.hemi; hemi.color.set(c); hemi.groundColor.set(g); hemi.intensity = k; }
  if (sun && S.base.sun) { const [c, k] = norr ? NIGHT.sun : pep ? SUNSET.sun : S.base.sun; sun.color.set(c); sun.intensity = fj ? k * FJALL.sun : k; }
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
// ett rutnät över (s, dx) med höjd och färg per punkt – snöhoppen och puckelpisten
function gridMesh(T, s0, s1, ds, dx0, dx1, ddx, yFn, colFn, mat) {
  const rows = [], cols = []; for (let s = s0; s <= s1 + 1e-6; s += ds) rows.push(s); for (let d = dx0; d <= dx1 + 1e-6; d += ddx) cols.push(d);
  const nc = cols.length, pos = new Float32Array(rows.length * nc * 3), col = new Float32Array(rows.length * nc * 3), uv = new Float32Array(rows.length * nc * 2), ix = [], c = new THREE.Color();
  rows.forEach((s, i) => cols.forEach((dx, j) => {
    const k = i * nc + j, y = yFn(s, dx); pos[k * 3] = cxAt(T, s) + dx; pos[k * 3 + 1] = y; pos[k * 3 + 2] = -s;
    colFn(s, dx, c); col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b; uv[k * 2] = dx / 24; uv[k * 2 + 1] = s / 30;
  }));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + nc; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = false; return m;
}

export function buildWorld(T, scene, opts = {}) {
  const g = new THREE.Group(); scene.add(g);
  const r = rng(T.seed + 5), end = T.len + 300, fj = T.theme === 'fjall', alp = T.theme === 'alp' || fj, norr = T.theme === 'norr', pep = T.theme === 'peppar';
  const nearCross = (s, pad = 14) => (T.cross || []).some((c) => Math.abs(c.s - s) < pad);
  // ---------- marken ----------
  const rows = []; for (let s = -PRE; s <= end; s += 2) rows.push(s);
  const nc = COLS.length, pos = new Float32Array(rows.length * nc * 3), colr = new Float32Array(rows.length * nc * 3), uvs = new Float32Array(rows.length * nc * 2), idx = [];
  // isblå åkbana i mitten, vita snövallar, lite blåare längre upp på dalväggarna (gråblått i alperna, djupblå blank is och blåvit snö i glaciären)
  // Pepparkaksbergen: rosa sockersnö i åkbanan, gräddvita vallar och ljust kanelbruna dalväggar
  const ice = new THREE.Color(norr ? 0xa2caf0 : pep ? 0xffd9e6 : alp ? 0xd3ebfd : 0xbfe3fb), snow = new THREE.Color(norr ? 0xeef4ff : pep ? 0xfff8f2 : 0xffffff), wall = new THREE.Color(norr ? 0xc2d4f4 : pep ? 0xf2dccb : alp ? 0xd6e3f2 : 0xe4f0fc), tmp = new THREE.Color();
  rows.forEach((s, i) => COLS.forEach((dx, j) => {
    const k = (i * nc + j) * 3, x = cxAt(T, s) + dx, y = hAt(T, s) + bank(dx) * bankF(T, s), a = Math.abs(dx);
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = -s; uvs[(i * nc + j) * 2] = dx / 24; uvs[(i * nc + j) * 2 + 1] = s / 30;
    if (a <= W - 1) tmp.copy(ice); else if (a <= W + 1.5) tmp.copy(ice).lerp(snow, (a - W + 1) / 2.5); else tmp.copy(snow).lerp(wall, Math.min(1, (a - 12) / 30));
    colr[k] = tmp.r; colr[k + 1] = tmp.g; colr[k + 2] = tmp.b;
  }));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < nc - 1; j++) { const a = i * nc + j, b = a + nc; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.BufferAttribute(colr, 3)); gg.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); gg.setIndex(idx); gg.computeVertexNormals();
  const snowMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: snowTexture(), roughness: norr ? 0.42 : 0.55, metalness: 0.02 });
  const ground = new THREE.Mesh(gg, snowMat); ground.receiveShadow = true; g.add(ground);
  // klippor längs dalväggarna: bruna med snötoppar, i alperna grå toppar som reser sig högt
  const cliffs = [];
  for (let s = -PRE; s < end; s += 9 + r() * 8) for (const side of [-1, 1]) if (r() < 0.7 && !nearCross(s, 16) && !T.houses?.some((h) => h.side === side && Math.abs(h.s - s) < 24)) cliffs.push([s, side * (19 + r() * 16), 5 + r() * 7, (6 + r() * 12) * (alp ? 1.7 : norr ? 1.35 : 1), r() * 6]);
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = new THREE.Vector3(), yax = new THREE.Vector3(0, 1, 0);
  if (alp || norr) {
    // alperna: grå toppar. Glaciären: istoppar som lyser svagt (MAT_GLOW)
    const pk = new THREE.InstancedMesh(norr ? PR.peakGeo(7, true) : PR.peakGeo(), norr ? PR.MAT_GLOW : MD.MAT.vcol, cliffs.length); pk.castShadow = true; pk.receiveShadow = true;
    // toppen är ~1.25·w bred åt varje håll – håll innerkanten utanför näten (dx 10.2)
    cliffs.forEach(([s, dx, w, h, ry], i) => { dx = Math.sign(dx) * Math.max(Math.abs(dx), 12.5 + w * 1.3); qq.setFromAxisAngle(yax, ry); m4.compose(P(T, s, dx, baseY(T, s, dx) - 1.5), qq, sv.set(w, h, w)); pk.setMatrixAt(i, m4); });
    g.add(pk);
  } else {
    const rockG = new THREE.IcosahedronGeometry(1, 1); { const p = rockG.attributes.position; for (let i = 0; i < p.count; i++) { const n = 0.8 + 0.35 * Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.7 + p.getZ(i) * 4.3); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } rockG.computeVertexNormals(); }
    const capG = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const rockM = new THREE.InstancedMesh(rockG, new THREE.MeshStandardMaterial({ color: pep ? 0xa8622e : 0xc2895a, roughness: 0.85, flatShading: true }), cliffs.length);
    const capM = new THREE.InstancedMesh(capG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), cliffs.length);
    cliffs.forEach(([s, dx, w, h, ry], i) => {
      const base = P(T, s, dx, baseY(T, s, dx) - 1.5); qq.setFromAxisAngle(yax, ry);
      m4.compose(base.clone().setY(base.y + h * 0.45), qq, sv.set(w, h, w * 0.9)); rockM.setMatrixAt(i, m4);
      m4.compose(base.clone().setY(base.y + h * 0.45 + h * 0.62), qq, sv.set(w * 0.82, h * 0.5, w * 0.74)); capM.setMatrixAt(i, m4);
    });
    rockM.castShadow = true; rockM.receiveShadow = capM.receiveShadow = true; g.add(rockM, capM);
  }
  // remsor längs banan (is och fartplattor)
  const strip = (s0, s1, dx0, dx1, lift, mat, vScale = 0) => {
    const rr = []; for (let s = s0; s <= s1 + 0.01; s += Math.min(2, (s1 - s0) / 4)) rr.push(s);
    const p = [], uv = [], ix = [];
    rr.forEach((s, i) => { for (const [j, dx] of [dx0, dx1].entries()) { const v = P(T, s, dx, baseY(T, s, dx) + lift); p.push(v.x, v.y, v.z); uv.push(j, vScale ? (s - s0) / vScale : 0); } if (i) { const a = (i - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m); return m;
  };
  // ---------- is, fartplattor ----------
  // glaciären: djupare blå blankis som lyser lite i mörkret (en spegelblank yta utan omgivning blir svart, så inte för blank)
  // Pepparkaksbergen: blank karamellis
  const iceMat = pep ? new THREE.MeshStandardMaterial({ color: 0xffb45a, emissive: 0x8a4a10, emissiveIntensity: 0.15, roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })
    : norr ? new THREE.MeshStandardMaterial({ color: 0x9fd4ff, emissive: 0x2f6cb8, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0, transparent: true, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })
    : new THREE.MeshStandardMaterial({ color: 0x8fd3ff, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.78, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const z of T.ice) strip(z.s0, z.s1, -W - 0.5, W + 0.5, 0.03, iceMat);
  const bt = MD.boostTexture(); const boostMat = new THREE.MeshBasicMaterial({ map: bt, polygonOffset: true, polygonOffsetFactor: -3 });
  for (const o of T.objs) if (o.k === 'boost') strip(o.s, o.s + o.len, o.dx - 1.6, o.dx + 1.6, 0.05, boostMat, 1.75);
  // ---------- snöhopp: packad snö med en blå linje vid kanten och flaggor på sidorna ----------
  const kickMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: snowTexture(), roughness: 0.5 });
  const flagG = PR.flagGeo ? PR.flagGeo() : null;
  for (const o of T.ramps) {
    const s0 = o.s - o.len - 0.3, s1 = o.s + o.back + 0.3, x0 = o.dx - o.w / 2 - 1.5, x1 = o.dx + o.w / 2 + 1.5;
    const lipBlue = new THREE.Color(0x3d8be0), face = new THREE.Color(0xeaf5ff), white = new THREE.Color(0xffffff);
    const k = gridMesh(T, s0, s1, 0.5, x0, x1, 0.45, (s, dx) => baseY(T, s, dx) + rampH(T, s, dx) + 0.02,
      (s, dx, c) => { const h = rampH(T, s, dx) / o.h; if (Math.abs(s - o.s) < 0.35 && h > 0.6) c.copy(lipBlue); else c.copy(white).lerp(face, Math.min(1, h * 1.4)); }, kickMat);
    k.castShadow = true; g.add(k);
    // flaggor vid kanten (röd till vänster, grön till höger) – stora hopp får dubbla
    for (const [sx, c] of [[o.dx - o.w / 2 - 0.6, 0xd8283b], [o.dx + o.w / 2 + 0.6, 0x2a8a4a]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 6), MD.MAT.white); pole.position.copy(P(T, o.s, sx, baseY(T, o.s, sx) + 0.9)); g.add(pole);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 3).rotateZ(Math.PI / 2 * Math.sign(o.dx - sx)), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); fl.position.copy(pole.position).add(new THREE.Vector3(Math.sign(o.dx - sx) * 0.3, 0.6, 0)); fl.scale.set(1, 1, 0.25); g.add(fl);
    }
  }
  // ---------- puckelpisten: tätare rutnät, blå skugga i gropen ----------
  for (const z of T.moguls || []) {
    const lo = new THREE.Color(0xc4e2fb), hi = new THREE.Color(0xffffff);
    g.add(gridMesh(T, z.s0, z.s1, 0.6, -W - 1.2, W + 1.2, 0.6, (s, dx) => baseY(T, s, dx) + mogulH(T, s, dx) + 0.02,
      (s, dx, c) => c.copy(lo).lerp(hi, Math.min(1, mogulH(T, s, dx) / (z.A * 0.7))), snowMat));
    // skylt före pisten
    for (const sd of [-1, 1]) { const sg = PR.signGeo ? new THREE.Mesh(PR.signGeo('mogul'), MD.MAT.vcol) : null; if (sg) { sg.position.copy(P(T, z.s0 - 6, sd * 9.2, baseY(T, z.s0 - 6, sd * 9.2))); sg.rotation.y = -yawAt(T, z.s0); g.add(sg); } }
  }
  // ---------- paket (instanser) ----------
  const gifts = T.objs.filter((o) => o.k === 'gift' && !o.orb && !o.lichen);
  const GCOL = [0xd8283b, 0x2a8a4a, 0x2f6fd6, 0x8a3fd0, 0xf08a1c, 0xe24c9a];
  const boxM = new THREE.InstancedMesh(MD.giftGeo(), new THREE.MeshStandardMaterial({ roughness: 0.5 }), gifts.length || 1);
  const ribM = new THREE.InstancedMesh(MD.ribbonGeo(), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.3 }), gifts.length || 1);
  // instanserna flyttas varje bildruta: utan detta räknar three gränsen en gång och slutar rita alla paket längre ner
  boxM.frustumCulled = ribM.frustumCulled = false;
  boxM.castShadow = ribM.castShadow = true; boxM.count = ribM.count = gifts.length;
  const giftBase = gifts.map((o, i) => {
    const y = groundY(T, o.s, o.dx) + o.air + 0.5;
    boxM.setColorAt(i, new THREE.Color(o.gold ? 0xffc94a : GCOL[i % GCOL.length])); ribM.setColorAt(i, new THREE.Color(o.gold ? 0xd8283b : 0xffe08a));
    return { o, p: P(T, o.s, o.dx, y), scale: o.gold ? 1.5 : 1, gone: 0 };
  });
  g.add(boxM, ribM);
  const giftById = new Map(giftBase.map((b, i) => [b.o.id, i]));
  // ---------- norrskenskulor (gåvor med orb: true): egen modell som snurrar, guppar och glöder ----------
  const orbs = new Map();
  for (const o of T.objs) if (o.k === 'gift' && o.orb) {
    const m = pep ? PR.heart() : fj ? PR.medal() : PR.orb(), y = groundY(T, o.s, o.dx) + o.air + 0.75; m.group.position.copy(P(T, o.s, o.dx, y)); m.group.scale.setScalar(1.25); g.add(m.group);
    orbs.set(o.id, { o, m, y, gone: 0, burst: null });
  }
  // ---------- s4 renlav (gåvor med lichen: true, märkta i main.js): en grön tuva på en snöhög med en ljus ring ----------
  const lichens = new Map();
  if (T.objs.some((o) => o.lichen)) {
    const lm = [0xa9c47c, 0xc8d99c, 0x8fae66].map((c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
    const snowM = new THREE.MeshLambertMaterial({ color: 0xfafcff }), ringM = new THREE.MeshBasicMaterial({ color: 0xd8ffb0, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    const tuft = new THREE.IcosahedronGeometry(0.28, 0), mound = new THREE.SphereGeometry(0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), ring = new THREE.RingGeometry(0.75, 0.95, 24);
    for (const o of T.objs) if (o.k === 'gift' && o.lichen) {
      const gr = new THREE.Group(), body = new THREE.Group(); gr.add(body);
      body.add(new THREE.Mesh(mound, snowM));
      for (let k = 0; k < 7; k++) { const a = k * 2.4, rr = k ? 0.26 : 0, m = new THREE.Mesh(tuft, lm[k % 3]); m.position.set(Math.cos(a) * rr, 0.42 + (k ? 0 : 0.12), Math.sin(a) * rr); m.scale.set(1, 1.3, 1); m.castShadow = true; body.add(m); }
      const rg = new THREE.Mesh(ring, ringM); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.05; gr.add(rg);
      const y = groundY(T, o.s, o.dx); gr.position.copy(P(T, o.s, o.dx, y)); gr.scale.setScalar(1.7); g.add(gr);
      lichens.set(o.id, { o, gr, body, rg, y, gone: 0 });
    }
  }
  // ---------- hinder: allt från js/props.js, polkagrisarna som sticker ut från kanten byggs här ----------
  const geoCache = {};
  const obstGeo = (kind) => geoCache[kind] ||= ({ snogubbe: MD.snowmanGeo, sten: MD.rockGeo, gran: MD.pineGeo }[kind]?.() || PR.obstGeo(kind));
  const obst = new Map();
  for (const o of T.objs) if (o.k === 'obst') {
    if (o.kind === 'polka') { const m = candyBar(T, o); g.add(m); obst.set(o.id, { m, wob: 0, bar: true }); continue; }
    const m = new THREE.Mesh(obstGeo(o.kind), PR.GLOW_OBST?.has(o.kind) ? PR.MAT_GLOW : MD.MAT.vcol); m.position.copy(P(T, o.s, o.dx, baseY(T, o.s, o.dx)));
    m.rotation.y = ['snogubbe', 'sten', 'gran', 'isgran'].includes(o.kind) ? r() * 6.28 : -yawAt(T, o.s) + (r() - 0.5) * 0.3;   // props.js: framsidan mot +z, mot åkaren
    if (o.kind === 'gran') m.scale.setScalar(0.85); m.castShadow = true; g.add(m); obst.set(o.id, { m, fly: null });
  }
  // ---------- det som lever: tåg, renar, älgar, snöbollar ----------
  const movers = [];
  for (const o of T.objs) if (o.k === 'mover') {
    if (o.kind === 'tag') {
      const tr = PR.train(), y0 = hAt(T, o.s);
      const rails = new THREE.Mesh(PR.railsGeo(140), MD.MAT.vcol); rails.position.set(cxAt(T, o.s), y0, -o.s); rails.receiveShadow = true; g.add(rails);
      tr.group.traverse((x) => { if (x.isMesh) x.castShadow = true; }); g.add(tr.group);
      const signs = [];
      for (const sd of [-1, 1]) { const c = PR.crossing(); c.group.position.copy(P(T, o.s - 5, sd * 9.4, baseY(T, o.s - 5, sd * 9.4))); c.group.rotation.y = -yawAt(T, o.s); if (sd > 0) c.group.scale.x = -1; g.add(c.group); signs.push(c); }
      movers.push({ o, tr, y0, signs, scale: MOVER.tag.len / (tr.len || MOVER.tag.len) });
    } else {
      const parts = [];
      for (let j = 0; j < o.n; j++) {
        const a = o.kind === 'snoboll' ? { group: PR.snowball() } : o.kind === 'alg' ? PR.moose() : o.kind === 'isbjorn' ? PR.polarBear() : o.kind === 'gris' ? PR.marzipanPig() : PR.reindeer();
        a.group.traverse?.((x) => { if (x.isMesh) x.castShadow = true; }); if (a.isMesh) a.castShadow = true;
        if (o.kind === 'snoboll') a.group.scale.setScalar(MOVER.snoboll.r);
        g.add(a.group); parts.push({ ...a, hop: 0, ph: j * 1.7 });
      }
      movers.push({ o, parts });
    }
  }
  // ---------- portar i störtloppet ----------
  const gates = new Map();
  for (const o of T.objs) if (o.k === 'gate') {
    const m = new THREE.Mesh(PR.gateGeo(o.red ? 0xd8283b : 0x2f6fd6), MD.MAT.vcol); m.position.copy(P(T, o.s, o.dx, groundY(T, o.s, o.dx))); m.rotation.y = -yawAt(T, o.s);
    m.scale.set(o.w, 1, 1); m.castShadow = true; g.add(m); gates.set(o.id, { m, pass: 0 });
  }
  // ---------- dekor ----------
  const trees = [];
  for (let s = -PRE; s < end; s += 2.6) for (const side of [-1, 1]) {
    if (r() < (alp ? 0.55 : norr ? 0.45 : pep ? 0.5 : 0.35) || nearCross(s, 12)) continue;
    const far = r() < 0.55, dx = side * (far ? 22 + r() * 48 : 14.2 + r() * 7);
    trees.push([s + r() * 2, dx, 0.8 + r() * (far ? 1.1 : 0.7), r() * 6.28]);
  }
  // glaciären: frostiga granar
  // Pepparkaksbergen: klubbor i stället för granar
  const treeM = new THREE.InstancedMesh(norr ? PR.obstGeo('isgran') : pep ? PR.obstGeo('klubba') : MD.pineGeo(), MD.MAT.vcol, trees.length); treeM.castShadow = !opts.low;
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  trees.forEach(([s, dx, k, ry], i) => { q.setFromAxisAngle(up, ry); sc.setScalar(norr ? k * 1.15 : pep ? k * 1.25 : k); mm.compose(P(T, s, dx, baseY(T, s, dx) - 0.2), q, sc); treeM.setMatrixAt(i, mm); });
  g.add(treeM);
  // s6 Julklappsrundan: husen man kastar paket till (T.houses), framsidan mot banan och en ring över skorstenen
  const houses = [];
  if (T.houses?.length) {
    const geos = [0xb5523b, 0x5b7fb5, 0xd9a441].map((c) => MD.houseGeo(c)), ringGeo = new THREE.TorusGeometry(2.3, 0.26, 8, 32);
    for (const h of T.houses) {
      const m = new THREE.Mesh(geos[h.col], MD.MAT.vcol); m.position.copy(P(T, h.s, h.dx, baseY(T, h.s, h.dx) - 0.2));
      m.rotation.y = -h.side * Math.PI / 2; m.scale.setScalar(1.3); m.castShadow = true; g.add(m); m.updateMatrixWorld(true);
      const chim = new THREE.Vector3(1.1, 4.7, 0.4).applyMatrix4(m.matrixWorld);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
      const ring = new THREE.Mesh(ringGeo, mat); ring.rotation.x = Math.PI / 2; ring.position.copy(chim).setY(chim.y + 1.6); ring.visible = false; g.add(ring);
      houses.push({ h, m, chim, ring, mat });
    }
  }
  // hus i byn: stugor, chaléer i alperna och igloor i glaciären (ingången mot banan)
  const houseGeos = alp ? [PR.chaletGeo()] : norr ? [PR.obstGeo('igloo')] : pep ? [PR.obstGeo('pepparhus')] : [MD.houseGeo(0xb5523b), MD.houseGeo(0x5b7fb5), MD.houseGeo(0xd9a441)];
  for (let s = 60 + r() * 60; s < end - 40; s += (alp ? 120 : norr ? 70 : pep ? 65 : 90) + r() * 90) {
    if (nearCross(s, 20) || houses.some((x) => Math.abs(x.h.s - s) < 30)) continue;
    const side = r() < 0.5 ? -1 : 1, dx = side * ((alp ? 22 : 19) + r() * 8);
    const m = new THREE.Mesh(houseGeos[r() * houseGeos.length | 0], norr ? PR.MAT_GLOW : MD.MAT.vcol); m.position.copy(P(T, s, dx, baseY(T, s, dx) - 0.3 - Math.abs(dx) * 0.06));
    m.rotation.y = -side * Math.PI / 2 + (r() - 0.5) * 0.4; m.castShadow = true; g.add(m);
    if (norr) { m.scale.setScalar(2.1); m.position.y += 0.2; }
    if (pep) m.scale.setScalar(1.8);
  }
  if (norr) {
    // isfacklor längs kanterna (där lyktorna står i Tomteland): ispelare med en lysande kristall, och kristallklungor på sluttningarna
    const lamps = []; for (let s = 20; s < end; s += 30) for (const side of [-1, 1]) if (!nearCross(s + (side > 0 ? 15 : 0), 10)) lamps.push([s + (side > 0 ? 15 : 0), side * 9.8]);
    const lampM = new THREE.InstancedMesh(PR.lanternGeo(), MD.MAT.vcol, lamps.length), glowM = new THREE.InstancedMesh(PR.lanternGlowGeo(), new THREE.MeshBasicMaterial({ color: 0x9dffe0 }), lamps.length);
    const GC = [0x9dffe0, 0xd0b0ff, 0x9fe4ff], gc = new THREE.Color();
    lamps.forEach(([s, dx], i) => { mm.compose(P(T, s, dx, baseY(T, s, dx)), q.identity(), sc.setScalar(1)); lampM.setMatrixAt(i, mm); glowM.setMatrixAt(i, mm); glowM.setColorAt(i, gc.set(GC[i % 3])); });
    lampM.castShadow = true; g.add(lampM, glowM);
    const cr = []; for (let s = -PRE + 10; s < end; s += 22 + r() * 30) { const side = r() < 0.5 ? -1 : 1, dx = side * (15.5 + r() * 30); if (!nearCross(s, 14)) cr.push([s, dx, 1.3 + r() * 1.6, r() * 6.28]); }
    const crM = new THREE.InstancedMesh(PR.obstGeo('iskristall'), PR.MAT_GLOW, cr.length);
    cr.forEach(([s, dx, k, ry], i) => { q.setFromAxisAngle(up, ry); sc.setScalar(k); mm.compose(P(T, s, dx, baseY(T, s, dx) - 0.15), q, sc); crM.setMatrixAt(i, mm); }); g.add(crM);
  } else if (pep) {
    // godis längs kanterna: polkagrisar (som i Tomteland men tätare) och högar med gelégodis på sluttningarna
    for (let s = 30; s < end - 20; s += 38 + r() * 26) for (const side of [-1, 1]) { if (nearCross(s, 10)) continue; const c = MD.candyCane(2.6); c.position.copy(P(T, s, side * 8.6, baseY(T, s, side * 8.6))); c.rotation.y = side > 0 ? Math.PI : 0; g.add(c); }
    const gm = []; for (let s = -PRE + 10; s < end; s += 18 + r() * 26) { const side = r() < 0.5 ? -1 : 1, dx = side * (15.5 + r() * 30); if (!nearCross(s, 14)) gm.push([s, dx, 1.2 + r() * 1.4, r() * 6.28]); }
    const gmM = new THREE.InstancedMesh(PR.obstGeo('gele'), MD.MAT.vcol, gm.length);
    gm.forEach(([s, dx, k, ry], i) => { q.setFromAxisAngle(up, ry); sc.setScalar(k); mm.compose(P(T, s, dx, baseY(T, s, dx) - 0.1), q, sc); gmM.setMatrixAt(i, mm); }); gmM.castShadow = !opts.low; g.add(gmM);
  } else if (alp) {
    // skyddsnät längs kanterna, en linbana med gondoler längs dalen och flaggor vid målet
    const netG = PR.netGeo(12);
    for (let s = 10; s < end - 20; s += 12) for (const sd of [-1, 1]) {
      if (nearCross(s, 10)) continue;
      const m = new THREE.Mesh(netG, MD.MAT.vcol); m.position.copy(P(T, s + 6, sd * 10.2, baseY(T, s + 6, sd * 10.2) - 0.1)); m.rotation.y = -yawAt(T, s + 6); g.add(m);
    }
  } else {
    const lamps = []; for (let s = 20; s < end; s += 34) for (const side of [-1, 1]) if (!nearCross(s + (side > 0 ? 17 : 0), 10)) lamps.push([s + (side > 0 ? 17 : 0), side * 9.6]);
    const lampM = new THREE.InstancedMesh(MD.lampGeo(), MD.MAT.vcol, lamps.length);
    lamps.forEach(([s, dx], i) => { mm.compose(P(T, s, dx, baseY(T, s, dx)), q.identity(), sc.setScalar(1)); lampM.setMatrixAt(i, mm); }); g.add(lampM);
    for (let s = 40; s < end - 20; s += 70 + r() * 40) for (const side of [-1, 1]) { if (nearCross(s, 10)) continue; const c = MD.candyCane(2.4); c.position.copy(P(T, s, side * 8.4, baseY(T, s, side * 8.4))); c.rotation.y = side > 0 ? Math.PI : 0; g.add(c); }
  }
  const lift = alp ? gondolaLift(T, g, end, r) : null;
  // mål och start
  const arch = MD.finishArch(opts.finishText || 'MÅL'); arch.position.copy(P(T, T.len, 0, hAt(T, T.len))); arch.rotation.y = -yawAt(T, T.len); g.add(arch);
  if (alp && PR.bannerGeo) for (const sd of [-1, 1]) { const b = new THREE.Mesh(PR.bannerGeo(30), MD.MAT.vcol); b.position.copy(P(T, T.len - 30, sd * 9.8, baseY(T, T.len - 30, sd * 9.8))); b.rotation.y = -yawAt(T, T.len); if (sd > 0) b.scale.x = -1; g.add(b); }
  const setBand = () => {}; // (slangbellan ersattes av starttornen, se models.startTower)
  // ---------- uppdatering per bildruta ----------
  const e = new THREE.Euler(), one = new THREE.Vector3(), tv = new THREE.Vector3();
  // rt = loppets tid (samma klocka som fysiken använder för tåget och djuren), fx = rökpuffar
  // mag (a5): { p: åkarens läge, r: magnetens räckvidd } – paket inom räckhåll glider in mot tomten
  function update(dt, t, s, rt = t, fx = null, mag = null) {
    bt.offset.y = -t * 1.5;
    for (let i = 0; i < giftBase.length; i++) {
      const b = giftBase[i]; const d = b.o.s - s; if (d < -15 || d > 220) { if (!b.parked) { mm.makeScale(0, 0, 0); boxM.setMatrixAt(i, mm); ribM.setMatrixAt(i, mm); b.parked = true; } continue; }
      b.parked = false;
      let k = b.scale, y = b.p.y + Math.sin(t * 3 + i) * 0.12, x = b.p.x, z = b.p.z;
      if (b.gone) { b.gone += dt; k *= Math.max(0, 1 - b.gone * 3); y += b.gone * 6; }
      if (mag && !b.gone && d > -2 && d < 9) {
        const dd = Math.hypot(b.p.x - mag.p.x, b.p.z - mag.p.z), reach = mag.r + 3.5;
        if (dd < reach) { const f = (1 - dd / reach) ** 0.7 * 0.85; x += (mag.p.x - x) * f; z += (mag.p.z - z) * f; y += (mag.p.y + 0.8 - y) * f; }
      }
      e.set(0.15, t * 1.8 + i, 0.1); q.setFromEuler(e); one.set(x, y, z); sc.setScalar(k); mm.compose(one, q, sc);
      boxM.setMatrixAt(i, mm); ribM.setMatrixAt(i, mm);
    }
    boxM.instanceMatrix.needsUpdate = ribM.instanceMatrix.needsUpdate = true;
    for (const [, b] of orbs) {
      if (b.burst && !b.burst.update(dt)) { g.remove(b.burst.group); b.burst.dispose(); b.burst = null; }
      const d = b.o.s - s, M = b.m, gr = M.group; gr.visible = d > -15 && d < 260 && b.gone < 0.35; if (!gr.visible) continue;
      gr.position.y = b.y + Math.sin(t * 2.2 + b.o.s) * 0.16;
      M.ball.rotation.y = t * 1.3; M.ring.rotation.y = -t * 2.4;
      const pulse = 1 + 0.12 * Math.sin(t * 4 + b.o.s); M.halos[0].scale.setScalar(2.3 * pulse); M.halos[1].scale.setScalar(3.6 * (2 - pulse));
      // tagen: sväller lite och krymper sedan bort medan gnistorna flyger
      if (b.gone) { b.gone += dt; gr.scale.setScalar(1.25 * (b.gone < 0.1 ? 1 + b.gone * 3 : Math.max(0, 1.3 - (b.gone - 0.1) * 5.2))); }
    }
    for (const x of houses) if (x.ring.visible) { x.ring.position.y = x.chim.y + 1.6 + Math.sin(t * 3 + x.h.s) * 0.2; }
    for (const [, b] of lichens) {
      const d = b.o.s - s; b.gr.visible = d > -15 && d < 220 && b.gone < 0.35; if (!b.gr.visible) continue;
      b.body.rotation.y = t * 1.6 + b.o.s; b.body.position.y = 0.15 + Math.abs(Math.sin(t * 3 + b.o.s)) * 0.22;
      b.rg.scale.setScalar(1 + 0.15 * Math.sin(t * 4 + b.o.s));
      if (b.gone) { b.gone += dt; b.gr.scale.setScalar(1.7 * Math.max(0, 1 - b.gone * 2.8)); b.gr.position.y = b.y + b.gone * 4; }
    }
    for (const [, h] of obst) {
      if (h.fly) { h.fly.t += dt; const f = h.fly; h.m.position.addScaledVector(f.v, dt); f.v.y -= 14 * dt; h.m.rotation.x += f.spin * dt; h.m.rotation.z += f.spin * 0.6 * dt; if (f.t > 1.6) { h.m.visible = false; h.fly = null; } }
      if (h.wob > 0) { h.wob = Math.max(0, h.wob - dt); h.m.rotation.x = Math.sin(h.wob * 30) * h.wob * 0.25; }
    }
    for (const M of movers) {
      const o = M.o, d = o.s - s, show = d > -60 && d < 260;
      if (o.kind === 'tag') {
        const p = moverPos(o, rt), gr = M.tr.group;
        gr.visible = show && !p.hidden;
        if (gr.visible) {
          gr.position.set(cxAt(T, o.s) + p.x, M.y0, -o.s); gr.rotation.y = p.dir > 0 ? 0 : Math.PI;
          for (const w of M.tr.wheels || []) w.rotation.z -= dt * MOVER.tag.v / 0.5;
          if (fx && M.tr.smoke && Math.random() < dt * 14) { M.tr.smoke.getWorldPosition(tv); fx(tv, 'smoke'); }
        }
        // bommens lampor blinkar när tåget är nära banan
        const on = !p.hidden && Math.abs(p.x) < MOVER.tag.RX + 2, blink = Math.floor(t * 3) % 2;
        for (const c of M.signs) c.lamps?.forEach((l, i) => { const lit = on && (i === blink); if (l.material?.emissive) { l.material.emissive.setHex(lit ? 0xff2020 : 0x000000); l.material.emissiveIntensity = lit ? 2.2 : 0; } });
        M.near = show && on ? Math.abs(d) : 999;
        continue;
      }
      M.parts.forEach((a, j) => {
        a.group.visible = show; if (!show) return;
        const sj = o.s + o.ds[j], p = moverPos(o, rt, j);
        let y = groundY(T, sj, p.x);
        if (a.hop > 0) { a.hop = Math.max(0, a.hop - dt); y += Math.sin((1 - a.hop) * Math.PI) * 1.6; }
        a.group.position.set(cxAt(T, sj) + p.x, y + (o.kind === 'snoboll' ? MOVER.snoboll.r * 0.92 : 0), -sj);
        if (o.kind === 'snoboll') a.group.rotation.z -= p.dir * MOVER.snoboll.v / MOVER.snoboll.r * dt;
        else {
          a.group.rotation.y = p.dir > 0 ? 0 : Math.PI;
          const sp = (MOVER[o.kind]?.v ?? 1.4) * (o.kind === 'alg' ? 2.6 : o.kind === 'isbjorn' ? 3.0 : o.kind === 'gris' ? 4.2 : 3.4), bear = o.kind === 'isbjorn';
          a.legs?.forEach((l, k) => { l.rotation.z = Math.sin(rt * sp + a.ph + (k === 0 || k === 3 ? 0 : Math.PI)) * (bear ? 0.45 : 0.55); });
          if (a.head) a.head.rotation.z = Math.sin(rt * sp * 0.5 + a.ph) * 0.08;
          // isbjörnen vaggar med kroppen när den lufsar fram
          if (bear) { a.group.rotation.x = Math.sin(rt * sp + a.ph) * 0.05; a.head.rotation.y = Math.sin(rt * sp * 0.25 + a.ph) * 0.25; }
        }
      });
    }
    if (lift) lift.update(dt, t);
  }
  function takeGift(o) {
    const l = lichens.get(o.id); if (l) { if (!l.gone) l.gone = 0.001; return; }
    const b = orbs.get(o.id);
    if (b) { if (!b.gone) { b.gone = 0.001; b.burst = PR.orbBurst(pep ? [0xffd36b, 0xff8ac8, 0xfff0c0, 0xffffff] : T.theme === 'fjall' ? [0xffd36b, 0x8fd3ff, 0xfff0c0, 0xffffff] : undefined); b.burst.group.position.copy(b.m.group.position); g.add(b.burst.group); } return; }
    const i = giftById.get(o.id); if (i !== undefined && !giftBase[i].gone) giftBase[i].gone = 0.001;
  }
  // a2 (rapporten 16 dec): ett påkört hinder flög bakåt mot kameran och täckte skärmen. Nu far det ut åt sidan (bort från
  // åkaren) och framåt längs banan, fortare än åkaren (v = åkarens fart), så att det aldrig hamnar mellan kameran och tomten.
  function hitObst(o, dir = 1, j = 0, v = 0) {
    if (o.k === 'mover') { const M = movers.find((x) => x.o === o); if (M?.parts?.[j]) M.parts[j].hop = 1; return; }
    const h = obst.get(o.id); if (!h) return;
    if (h.bar) { h.wob = 0.8; return; }
    if (h.fly) return;
    const yaw = yawAt(T, o.s), fx = Math.sin(yaw), fz = -Math.cos(yaw), side = -dir, fw = v + 6;   // framåt längs banan, och åt höger = (-fz, fx)
    h.fly = { t: 0, v: new THREE.Vector3(fx * fw - fz * side * 9, 6, fz * fw + fx * side * 9), spin: 7 * side };
  }
  function passGate(o) { const h = gates.get(o.id); if (h) h.m.rotation.x = -0.25; }
  // hur nära närmaste tåg är (för ljudet)
  const trainNear = () => movers.reduce((m, x) => Math.min(m, x.near ?? 999), 999);
  function reset() {
    for (const b of giftBase) b.gone = 0; for (const [, h] of obst) { h.fly = null; h.m.visible = true; }
    for (const [, b] of lichens) { b.gone = 0; b.gr.scale.setScalar(1.7); b.gr.position.y = b.y; }
    for (const [, b] of orbs) { b.gone = 0; b.m.group.scale.setScalar(1.25); if (b.burst) { g.remove(b.burst.group); b.burst.dispose(); b.burst = null; } }
  }
  for (const [, h] of obst) h.home = h.m.position.clone();
  const reset2 = reset; function resetAll() { reset2(); for (const [, h] of obst) { h.m.position.copy(h.home); h.m.rotation.x = h.m.rotation.z = 0; } }
  function dispose() { scene.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  return { group: g, update, takeGift, hitObst, passGate, trainNear, reset: resetAll, dispose, setBand, movers, arch, houses };
}

// polkagris som sticker ut från snövallen in över banan, med kroken nedåt i spetsen
function candyBar(T, o) {
  const sd = o.side, y0 = hAt(T, o.s) + 1.0, tip = sd * (10.6 - o.l);
  const pts = [], n = 10;
  for (let i = 0; i <= n; i++) { const dx = sd * 11.6 + (tip - sd * 11.6) * (i / n); pts.push(P(T, o.s, dx, y0 + 0.15 * Math.sin(i / n * Math.PI))); }
  const end = pts[pts.length - 1], inw = -sd;
  pts.push(end.clone().add(new THREE.Vector3(inw * 0.35, 0.3, 0)), end.clone().add(new THREE.Vector3(inw * 0.75, 0.05, 0)), end.clone().add(new THREE.Vector3(inw * 0.8, -0.4, 0)));
  const t = MD.stripes().clone(); t.repeat.set(1, o.l * 2.2); t.needsUpdate = true;
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.24, 10), new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 })); m.castShadow = true; g.add(m);
  const lump = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 7), MD.MAT.snow); lump.position.copy(P(T, o.s, sd * 10.9, baseY(T, o.s, sd * 10.9) + 0.4)); lump.scale.set(1, 0.7, 1); g.add(lump);
  return g;
}

// linbana i alperna: stolpar längs dalen, en vajer och gondoler som glider
function gondolaLift(T, g, end, r) {
  const side = r() < 0.5 ? -1 : 1, dx = side * 30, H = 16, pyl = [];
  for (let s = 0; s < end; s += 70) { const y = baseY(T, s, dx); const m = new THREE.Mesh(PR.pylonGeo(H), MD.MAT.vcol); m.position.copy(P(T, s, dx, y)); m.rotation.y = -yawAt(T, s); m.castShadow = true; g.add(m); pyl.push(P(T, s, dx - side * 1.75, y + H - 0.7)); }
  if (pyl.length < 2) return null;
  const curve = new THREE.CatmullRomCurve3(pyl); curve.curveType = 'catmullrom'; curve.tension = 0;
  const cable = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(pyl.length * 8)), new THREE.LineBasicMaterial({ color: 0x3a3f4a })); g.add(cable);
  const cars = []; const n = Math.max(4, Math.round(pyl.length * 1.2));
  for (let i = 0; i < n; i++) { const c = PR.gondola(); c.traverse?.((x) => { if (x.isMesh) x.castShadow = true; }); g.add(c); cars.push({ c, u: i / n }); }
  const tmp = new THREE.Vector3();
  const last = pyl.length - 1;
  return { update(dt, t) { const d = Number.isFinite(dt) ? Math.min(dt, 0.1) : 0; for (const k of cars) { k.u = (k.u + d * 0.006) % 1; if (!(k.u >= 0)) k.u = 0; const f = k.u * last, i = Math.min(last - 1, f | 0); tmp.lerpVectors(pyl[i], pyl[i + 1], f - i); k.c.position.copy(tmp); k.c.rotation.y = -yawAt(T, Math.max(0, -tmp.z)); } } };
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
export function sprayer(scene, n = 320) {
  const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3).fill(-9999), c = new Float32Array(n * 3).fill(1), parts = [];
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.42, map: dot(), vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  for (let i = 0; i < n; i++) parts.push({ x: 0, y: -9999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, g: 9 });
  let k = 0;
  const emit = (at, vel, color = 0xffffff, spread = 2, grav = 9) => {
    const i = k, P0 = parts[k], cc = new THREE.Color(color); k = (k + 1) % n;
    P0.x = at.x; P0.y = at.y; P0.z = at.z; P0.vx = vel.x + (Math.random() - 0.5) * spread; P0.vy = vel.y + Math.random() * spread; P0.vz = vel.z + (Math.random() - 0.5) * spread; P0.life = 0.6 + Math.random() * 0.4; P0.g = grav;
    const j = i * 3; c[j] = cc.r; c[j + 1] = cc.g; c[j + 2] = cc.b;
  };
  const update = (dt) => {
    for (let i = 0; i < n; i++) { const q = parts[i]; if (q.life <= 0) { p[i * 3 + 1] = -9999; continue; } q.life -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; p[i * 3] = q.x; p[i * 3 + 1] = q.y; p[i * 3 + 2] = q.z; }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  return { emit, update };
}
