// Omritningen (december 2026): ljus, material, himmel och berg. Allt ritas i kod.
// 1. Alla ytor får himmelsljus i kanterna, svalare undersidor och en ritad omgivning att spegla (blank leksaksyta).
// 2. Himlen: sol med sken, mjuka moln i två toner, dis vid horisonten. Glaciärens norrsken finns kvar.
// 3. Bergen: riktiga berg med åsar, snö på det som lutar uppåt och dis som går ner under dalen.
import * as THREE from 'three';

const C = (h) => new THREE.Color(h);
// ---------- ytornas ljus: gäller varje MeshStandardMaterial. defines.MARK = snön, som har egen yta (snowSurface) ----------
export const RIM = { value: new THREE.Color(0xbfe0ff) };
THREE.ShaderChunk.opaque_fragment = `#if defined( STANDARD ) && ! defined( MARK )
{
  vec3 lkUp = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float lkU = dot( normal, lkUp ) * 0.5 + 0.5, lkF = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.0 );
  outgoingLight *= mix( vec3( 0.80, 0.84, 1.0 ), vec3( 1.0 ), smoothstep( 0.05, 0.62, lkU ) );
  outgoingLight += lkF * lkU * vec3( 0.62, 0.78, 1.0 ) * ( 0.10 + 0.42 * diffuseColor.rgb );
}
#endif
` + THREE.ShaderChunk.opaque_fragment;

// omgivningen som blanka ytor speglar: himmel, snö och tre ljusrutor (en stor varm uppe till vänster)
export function environment(renderer, scene) {
  const s = new THREE.Scene(), box = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  const g = new THREE.SphereGeometry(20, 24, 16), p = g.attributes.position, a = new Float32Array(p.count * 3), c = new THREE.Color(), up = C(0x7fb4ea), hz = C(0xf0f7ff), dn = C(0xb9cbe2);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20; if (y > 0) c.copy(hz).lerp(up, Math.min(1, y * 1.4)); else c.copy(hz).lerp(dn, Math.min(1, -y * 2)); a.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  box(0xfff0d2, 7, 9, 6, -9, 12, 5); box(0xffffff, 2.5, 4, 9, 14, 6, -3); box(0xdcecff, 2, 12, 3, 0, 7, -14);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(s, 0.03).texture; pm.dispose(); scene.environmentIntensity = 0.42;
}

// ---------- snöns yta: pistmaskinens räfflor i åkbanan, vindrännilar på vallarna, blå svackor och glitter ----------
// bygger på uv (x = dx/24, y = s/30), som marken, hoppen och puckelpisten delar
export function snowSurface(mat, o = {}) {
  mat.defines = { ...(mat.defines || {}), MARK: '' };
  const u = { uGrip: { value: o.grip ?? 1 }, uSkugga: { value: C(o.shade ?? 0x9cc6f2) }, uGlitter: { value: C(o.glint ?? 0xffffff) } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSn; varying float vSd;').replace('#include <project_vertex>', '#include <project_vertex>\nvSn = vec2( uv.x * 24.0, uv.y * 30.0 ); vSd = - mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vSn; varying float vSd; uniform float uGrip; uniform vec3 uSkugga, uGlitter;
float sh( vec2 p ){ vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float sn( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( sh( i ), sh( i + vec2( 1, 0 ) ), f.x ), mix( sh( i + vec2( 0, 1 ) ), sh( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float gSn;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float ax = abs( vSn.x ), pist = ( 1.0 - smoothstep( 6.2, 7.6, ax ) ) * uGrip;
float near = 1.0 - smoothstep( 9.0, 34.0, vSd );
float big = sn( vSn * vec2( 0.22, 0.05 ) ) * 0.6 + sn( vSn * vec2( 0.7, 0.16 ) + 9.0 ) * 0.4;      // stora mjuka svackor
float rib = 0.5 + 0.5 * sin( vSn.x * 34.0 + sin( vSn.y * 0.35 ) * 0.7 );                          // räfflor längs banan
float wind = sn( vec2( vSn.y * 0.5 + vSn.x * 0.35, vSn.x * 2.2 ) );
gSn = mix( wind * 0.8 + big * 0.5, big * 0.8 + ( rib - 0.5 ) * 0.2 * near, pist );
diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * mix( vec3( 1.0 ), uSkugga, 0.62 ), smoothstep( 0.62, 0.12, gSn ) * 0.75 );
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.0 ), smoothstep( 0.62, 0.95, gSn ) * 0.35 );`)
      .replace('#include <opaque_fragment>', `float gl = sh( floor( vSn * 13.0 ) ); vec2 gc = fract( vSn * 13.0 ) - 0.5;
float tw = 0.5 + 0.5 * sin( gl * 90.0 + vSd * 1.7 + vSn.x * 2.0 );
outgoingLight += uGlitter * step( 0.985, gl ) * smoothstep( 0.3, 0.05, length( gc ) ) * tw * ( 1.0 - smoothstep( 10.0, 42.0, vSd ) ) * 0.9;
#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'snow2'; return mat;
}

// ---------- päls: korta strån i ytan (läget i modellen), används av rivalerna och djuren ----------
export function furSurface(mat, k = 1) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vFp;
float fh( vec3 p ){ p = fract( p * 0.3183 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float fn( vec3 p ){ vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( fh( i ), fh( i + vec3( 1, 0, 0 ) ), f.x ), mix( fh( i + vec3( 0, 1, 0 ) ), fh( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( fh( i + vec3( 0, 0, 1 ) ), fh( i + vec3( 1, 0, 1 ) ), f.x ), mix( fh( i + vec3( 0, 1, 1 ) ), fh( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float a = fn( vFp * vec3( 34.0, 9.0, 34.0 ) + vFp.y * 6.0 ), b = fn( vFp * vec3( 11.0, 5.0, 11.0 ) + 4.0 ); diffuseColor.rgb *= 1.0 + ${k.toFixed(2)} * ( ( a - 0.5 ) * 0.42 + ( b - 0.5 ) * 0.22 ); }`);
  };
  mat.customProgramCacheKey = () => 'fur' + k; return mat;
}

// ---------- himlen ----------
const SKY_FRAG = `uniform vec3 top, mid, bot, sunC, cl, cs; uniform vec3 sunD; uniform float night, moln, t; varying vec3 vp;
float h2( vec2 p ){ vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float vn( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float fbm( vec2 p ){ return vn( p ) * 0.52 + vn( p * 2.1 + 5.0 ) * 0.27 + vn( p * 4.3 + 9.0 ) * 0.14 + vn( p * 8.9 ) * 0.07; }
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
  vec3 d = normalize( vp ); float h = d.y;
  vec3 c = h > 0.16 ? mix( mid, top, smoothstep( 0.16, 0.78, h ) ) : mix( bot, mid, smoothstep( -0.04, 0.16, h ) );
  float s = max( 0.0, dot( d, sunD ) );
  c = mix( c, sunC, ( pow( s, 5.0 ) * 0.34 + pow( s, 40.0 ) * 0.42 ) * ( 1.0 - night ) );
  if ( moln > 0.0 && h > 0.0 ) {                         // bomullsmoln: ljus ovansida, svalare undersida, tunnare mot horisonten
    vec2 q = d.xz / ( h + 0.22 ) * 1.35 + vec2( t * 0.006, 0.0 );
    float f = fbm( q ), k = smoothstep( 0.52, 0.60, f ) * smoothstep( 0.02, 0.2, h ), lit = smoothstep( -0.05, 0.10, f - fbm( q + sunD.xz * 0.22 ) + 0.03 );
    c = mix( c, mix( cs, cl, lit ), k * moln );
  }
  c = mix( c, vec3( 1.0, 0.98, 0.9 ), smoothstep( 0.9972, 0.9982, s ) * ( 1.0 - night ) );
  if ( night > 0.0 ) {
    float az = atan( d.x, -d.z );
    vec3 a = curtain(az, d.y, 0.0) * 1.6 + curtain(az + 1.3, d.y, 1.0) * 1.25 + curtain(az - 2.2, d.y, 2.0) * 1.0;
    c += a * night * smoothstep(-0.02, 0.06, h);
    vec3 md = normalize( vec3( 0.42, 0.5, -0.78 ) ); float m = dot( d, md );                      // månen
    c = mix( c, vec3( 0.95, 0.97, 1.0 ) * ( 0.86 + 0.14 * vn( d.xy * 60.0 ) ), smoothstep( 0.99865, 0.99885, m ) ); c += vec3( 0.35, 0.45, 0.8 ) * pow( max( 0.0, m ), 90.0 ) * 0.5;
  }
  gl_FragColor = vec4( c, 1.0 );
}`;
export function skyDome() {
  const L = () => ({ value: new THREE.Color() }), u = { top: L(), mid: L(), bot: L(), sunC: L(), cl: L(), cs: L(), sunD: { value: new THREE.Vector3(-0.36, 0.42, -0.83).normalize() }, night: { value: 0 }, moln: { value: 1 }, t: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, fragmentShader: SKY_FRAG,
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize( position ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }' });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), mat); m.renderOrder = -10; return m;
}
// färgerna skrivs rakt ut på skärmen (ingen omräkning), så de anges precis som de ska synas
export const THEMES = {
  jul: { top: 0x3b8fe8, mid: 0x93cdf8, bot: 0xeaf6ff, sun: 0xfff0c8, cl: 0xffffff, cs: 0xcfe3f7, moln: 0.95, fog: 0xe4f2ff, hemi: [0xffffff, 0xa6c6ec, 1.12], key: [0xfff1d6, 2.7], env: 0.42,
    rock: [0x7f97bf, 0x9ab0d2, 0xb7cae4], rock2: [0x566d98, 0x7a92ba, 0xa0b6d6], snow: 0xffffff, shade: 0xbcd4f0, haze: 0xd9ebfc, h: 1 },
  alp: { top: 0x2470d8, mid: 0x7fbdf4, bot: 0xeaf5ff, sun: 0xfff3d4, cl: 0xffffff, cs: 0xc6dcf3, moln: 0.7, fog: 0xdfeefd, hemi: [0xffffff, 0x9dbde4, 1.08], key: [0xfff4e0, 2.8], env: 0.42,
    rock: [0x6b7c9c, 0x8c9fbf, 0xadbfd9], rock2: [0x465675, 0x6a7d9f, 0x94a8c6], snow: 0xffffff, shade: 0xb0caec, haze: 0xd2e6fa, h: 1.35 },
  fjall: { top: 0x1a5fcf, mid: 0x6fb6f4, bot: 0xf0f8ff, sun: 0xfff6dc, cl: 0xffffff, cs: 0xcadff5, moln: 0.45, fog: 0xe2f0ff, hemi: [0xffffff, 0x9cbfe8, 1.1], key: [0xfff6e4, 3.0], env: 0.44,
    rock: [0x74839f, 0x93a4c0, 0xb1c1d8], rock2: [0x4e5d7b, 0x7284a4, 0x99abc7], snow: 0xffffff, shade: 0xa9c6ec, haze: 0xd8eafc, h: 1.6 },
  peppar: { top: 0x8a5fc4, mid: 0xff9db0, bot: 0xffe6bd, sun: 0xfff0b0, cl: 0xffeedd, cs: 0xf59fb4, moln: 0.95, fog: 0xffdcc8, hemi: [0xfff0e6, 0xd9a2ae, 1.12], key: [0xffd9a6, 2.6], env: 0.36,
    rock: [0xb8704a, 0xcf8f70, 0xe4b09c], rock2: [0x8e4c30, 0xb06c54, 0xd09484], snow: 0xfff6f0, shade: 0xf3c0c0, haze: 0xffd9c0, h: 1 },
  norr: { top: 0x070b26, mid: 0x1a1d58, bot: 0x2f4088, sun: 0xffffff, cl: 0xffffff, cs: 0xffffff, moln: 0, fog: 0x26356f, hemi: [0xb4c8ff, 0x4a5aa8, 1.25], key: [0xd2deff, 1.8], env: 0.2,
    rock: [0x2a3a78, 0x2c3d80, 0x2d4086], rock2: [0x1c2858, 0x222f68, 0x283878], snow: 0x9db4ea, shade: 0x4a62ac, haze: 0x2c3d82, h: 1.15 },
};

// ---------- bergen: tre led, närmast mörkast. Varje berg är en taggig kon med åsar; färgen räknas per triangel ----------
const rnd = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function mountains() {
  const far = new THREE.Group(), r = rnd(4711), layers = [];
  for (const [li, [R, n, hMin, hMax]] of [[500, 19, 40, 92], [630, 21, 95, 175], [770, 19, 150, 265]].entries()) {
    const pos = [], meta = [];                               // meta per triangel: [höjd 0–1, lutning, ljus, slump]
    for (let i = 0; i < n; i++) {
      const a = -Math.PI + (i + r() * 0.7) / n * Math.PI * 2, mitt = Math.abs(a) < 0.3 ? (li === 2 ? 1.15 : li ? 0.75 : 0.42) : 1;     // lägre närmast rakt fram, så att man ser djupet
      const H = (hMin + r() * (hMax - hMin)) * mitt, wd = H * (0.62 + r() * 0.35) + 26, seg = 11, rings = [1, 0.9, 0.74, 0.56, 0.36, 0.14, -0.35], ph = r() * 9, cx = Math.sin(a) * R, cz = -Math.cos(a) * R, topX = (r() - 0.5) * wd * 0.2;
      const P = rings.map((y, k) => Array.from({ length: seg }, (_, j) => {
        const b = j / seg * Math.PI * 2 + ph, as = j % 2 ? 0.72 : 1.12, rr = k === 0 ? 0 : wd * Math.pow(1 - Math.max(0, y), 0.86) * (0.86 + 0.28 * Math.sin(b * 3 + ph + k * 0.9)) * (k > 3 ? 1 : as) * (0.9 + r() * 0.2) + (y < 0 ? wd * 0.5 : 0);
        return [cx + Math.cos(b) * rr + topX * Math.max(0, y), y * H * (k ? 0.97 + r() * 0.06 : 1), cz + Math.sin(b) * rr * 0.8];
      }));
      const tri = (A, B, D, y) => {
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
        pos.push(...A, ...B, ...D); meta.push([y, ny, nx * -0.72 + ny * 0.45 + nz * 0.5, r()]);
      };
      for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < seg; j++) { const q = (j + 1) % seg, y = (rings[k] + rings[k + 1]) / 2; if (k) tri(P[k][j], P[k + 1][j], P[k][q], y); tri(P[k][q], P[k + 1][j], P[k + 1][q], y); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length), 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = -8 + (2 - li) * -0.0 - li * 0.1; m.frustumCulled = false; far.add(m); layers.push({ m, meta, li, pos });
  }
  // färgerna sätts om för varje värld. Nedre delen går över i diset och fortsätter långt ner under dalen.
  far.userData.paint = (T) => {
    const c = new THREE.Color(), sn = C(T.snow), sh = C(T.shade), hz = C(T.haze), d = new THREE.Color();
    for (const { m, meta, li, pos } of layers) {
      const a = m.geometry.attributes.color, r1 = C(T.rock[li]), r2 = C(T.rock2[li]);
      meta.forEach(([y, ny, lj, q], i) => {
        const ljus = Math.max(0, Math.min(1, 0.5 + lj * 0.75)), snow = y > 0.62 + q * 0.12 || (ny > 0.42 + q * 0.12 && y > 0.22);
        if (snow) c.copy(sh).lerp(sn, ljus); else c.copy(r2).lerp(r1, ljus);
        for (let k = 0; k < 3; k++) {
          const Y = pos[i * 9 + k * 3 + 1], f = Math.max(0, Math.min(1, 1 - (Y + 14) / (44 + li * 22))); d.copy(c).lerp(hz, Math.min(1, f * 1.05 + li * 0.13)); a.setXYZ(i * 3 + k, d.r, d.g, d.b);
        }
      });
      a.needsUpdate = true;
    }
    far.scale.set(1, T.h, 1);
  };
  // dis under bergen: en skål i disets färg, så att ingen kant syns när banan stupar
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(485, 300, 520, 40, 1, true), new THREE.MeshBasicMaterial({ fog: false, side: THREE.BackSide, toneMapped: false })); bowl.position.y = -280; bowl.renderOrder = -7.5; bowl.frustumCulled = false; far.add(bowl); far.userData.bowl = bowl.material;
  return far;
}
