// Banan: höjd, sidled och föremål per meter. Ren JS utan three, så att balansprovet (tools/balance.mjs) kan köra den i node.
// Koordinater: s = meter längs banan (framåt), dx = meter i sidled från mittlinjen. I 3D: x = cx(s)+dx, y = höjd, z = -s.
export const PRE = 90;            // meter före start (där starttornen står)
export const W = 7;               // halva bredden på den plana delen
export const EDGE = 12.5;         // längst ut man kan åka (upp på kanten)

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// dalens tvärsnitt: plant i mitten, sedan kanter som reser sig
export function bank(dx) { const t = Math.abs(dx) - W; if (t <= 0) return 0; return t < 6 ? 0.1 * t * t : 3.6 + 1.2 * (t - 6); }
export function bankSlope(dx) { const t = Math.abs(dx) - W; if (t <= 0) return 0; return Math.sign(dx) * (t < 6 ? 0.2 * t : 1.2); }

export function levelLength(L) { return Math.round(Math.min(600 + 200 * (L - 1), 4200) / 10) * 10; }

export function makeTrack(L) {
  const r = rng(L * 9301 + 49297);
  const len = levelLength(L), N = PRE + len + 320;
  // 1) lutning per meter: segment av utför, brant, flackt och uppför
  const segs = []; let s = 0;
  const push = (l, k, kind) => { segs.push({ s0: s, s1: s + l, k, kind }); s += l; };
  push(70, -0.36, 'brant');
  const climbK = Math.min(0.085 + 0.006 * L, 0.17), climbL = Math.min(45 + 11 * L, 240), pClimb = Math.min(0.17 + 0.013 * L, 0.36);
  while (s < len - 140) {
    const q = r(), prev = segs[segs.length - 1].kind;
    if (prev === 'upp' || prev === 'flack' && segs[segs.length - 2]?.kind === 'upp') { push(50 + 40 * r(), -0.3 - 0.1 * r(), 'brant'); continue; } // aldrig två backar i rad
    if (q < pClimb && s > 120) { const k = climbK * (0.8 + 0.4 * r()); push(Math.min(climbL * (0.6 + 0.6 * r()), (20 + 2.2 * L) / k), k, 'upp'); } // backens höjd högst 20+2,2·L m
    else if (q < pClimb + 0.25) push(40 + 50 * r(), -0.38 - 0.1 * r(), 'brant');
    else if (q < pClimb + 0.42) push(30 + 40 * r(), -0.05, 'flack');
    else push(60 + 70 * r(), -0.18 - 0.08 * r(), 'utfor');
  }
  push(Math.max(40, len + 30 - s), -0.14, 'mal');
  push(N, 0.22, 'broms');                          // uppförsbacke efter målet som bromsar
  const raw = new Float32Array(N), slope = new Float32Array(N), h = new Float32Array(N), cx = new Float32Array(N);
  let si = 0;
  for (let i = 0; i < N; i++) {
    const ss = i - PRE; if (ss < 0) { raw[i] = 0; continue; }
    while (si < segs.length - 1 && ss >= segs[si].s1) si++;
    raw[i] = segs[si].k;
  }
  const HW = 11; // mjuka övergångar (glidande medel ±11 m)
  for (let i = 0; i < N; i++) { let a = 0, n = 0; for (let j = i - HW; j <= i + HW; j++) if (j >= 0 && j < N) { a += raw[j]; n++; } slope[i] = (i - PRE < -HW) ? 0 : a / n; }
  for (let i = 1; i < N; i++) h[i] = h[i - 1] + slope[i];
  const h0 = h[PRE]; for (let i = 0; i < N; i++) h[i] -= h0;
  // stup: en skarp kant och sedan ett fall – ger långa luftfärder. Fler och djupare på senare banor.
  const drops = [], nDrops = L < 2 ? 0 : Math.min(1 + Math.floor(L / 3), 7);
  for (let k = 0; k < nDrops; k++) {
    const at = 160 + (len - 320) * (k + 0.3 + 0.4 * r()) / nDrops, D = Math.min(4 + 0.7 * L, 15) * (0.8 + 0.4 * r()), Lc = 12 + D * 0.6;
    drops.push({ s: at, D, len: Lc });
    for (let i = 0; i < N; i++) { const ss = i - PRE; if (ss > at) h[i] -= D * sstep(at, at + Lc, ss); }
  }
  for (let i = 1; i < N; i++) slope[i] = h[i] - h[i - 1];
  const p1 = r() * 6.28, p2 = r() * 6.28, A1 = 14, A2 = 6 * Math.min(1, L / 4);
  for (let i = 0; i < N; i++) { const ss = i - PRE; cx[i] = sstep(0, 90, ss) * (A1 * (Math.sin(ss / 170 + p1) - Math.sin(p1)) + A2 * (Math.sin(ss / 70 + p2) - Math.sin(p2))); }

  // 2) föremål: paket, hopp, fartplattor, is och hinder
  const objs = [], ramps = [], ice = [];
  const pObst = Math.min(0.12 + 0.025 * L, 0.42);
  let p = 90;
  while (p < len - 50) {
    const q = r(), d = (r() * 2 - 1) * 5;
    if (q < 0.26) {
      const n = 4 + (r() * 3 | 0), wig = r() < 0.5 ? 0 : 2.5, ph = r() * 6;
      for (let j = 0; j < n; j++) objs.push({ k: 'gift', s: p + j * 3.2, dx: clamp(d + wig * Math.sin(j * 0.9 + ph), -6, 6), air: 0, v: 1 });
      p += n * 3.2;
    } else if (q < 0.42) {
      const rp = { k: 'ramp', s: p + 7, dx: clamp(d * 0.6, -3.5, 3.5), w: 4.4, len: 7, h: 2.6 + Math.min(L, 15) * 0.07 };
      ramps.push(rp); objs.push(rp);
      for (let j = 0; j < 4; j++) objs.push({ k: 'gift', s: rp.s + 8 + j * 5, dx: rp.dx, air: 2.2 + Math.sin((j + 0.5) / 4 * Math.PI) * 2.6, v: 1 });
      p += 34;
    } else if (q < 0.52) { objs.push({ k: 'boost', s: p, dx: clamp(d * 0.8, -5, 5), len: 3.5 }); p += 6; }
    else if (q < 0.59) { const l = 25 + 20 * r(); ice.push({ s0: p, s1: p + l }); p += l; }
    else if (q < 0.59 + pObst) {
      const kinds = ['snogubbe', 'sten', 'gran'];
      const add = (x) => { const kind = kinds[r() * 3 | 0]; objs.push({ k: 'obst', kind, s: p, dx: clamp(x, -6.5, 6.5), r: kind === 'gran' ? 0.9 : kind === 'sten' ? 1.0 : 0.8, hgt: kind === 'gran' ? 3 : 1.7 }); };
      add(d);
      if (L > 2 && r() < 0.45) add(d + (d > 0 ? -1 : 1) * (4 + r()));
      p += 4;
    } else if (q < 0.97) { const n = 3 + (r() * 3 | 0); for (let j = 0; j < n; j++) objs.push({ k: 'gift', s: p + j * 3.2, dx: clamp(d, -6, 6), air: 0, v: 1 }); p += n * 3.2; }
    else { objs.push({ k: 'gift', gold: true, s: p, dx: clamp(d, -6, 6), air: 0.4, v: 10 }); p += 3; }
    p += 14 + r() * 22 - Math.min(L, 8);
  }
  // mer is på senare banor: långa blanka sträckor
  for (let k = 0; k < Math.min(Math.floor(L / 3), 6); k++) { const s0 = 120 + r() * (len - 220); ice.push({ s0, s1: s0 + 40 + 40 * r() }); }
  ice.sort((a, b) => a.s0 - b.s0);
  // valv och broar över banan (bara dekor)
  const arches = []; for (let s = 150 + r() * 100; s < len - 60; s += 160 + r() * 160) arches.push({ s, kind: r() < 0.5 ? 'valv' : 'bro' });
  objs.sort((a, b) => a.s - b.s);
  objs.forEach((o, i) => { o.id = i; });
  return { L, len, N, h, cx, slope, objs, ramps, ice, drops, arches, segs, seed: L * 9301 + 49297 };
}

const idx = (T, s) => { const f = clamp(s + PRE, 0, T.N - 1.001), i = f | 0; return [i, f - i]; };
export function hAt(T, s) { const [i, t] = idx(T, s); return T.h[i] + (T.h[i + 1] - T.h[i]) * t; }
export function cxAt(T, s) { const [i, t] = idx(T, s); return T.cx[i] + (T.cx[i + 1] - T.cx[i]) * t; }
export function slopeAt(T, s) { const [i, t] = idx(T, s); return T.slope[i] + (T.slope[i + 1] - T.slope[i]) * t; }
export function yawAt(T, s) { return Math.atan2(cxAt(T, s + 2) - cxAt(T, s - 2), 4); }
export function baseY(T, s, dx) { return hAt(T, s) + bank(dx); }
export function rampH(T, s, dx) {
  for (const r of T.ramps) { if (r.s < s) continue; if (r.s - r.len > s) break; if (Math.abs(dx - r.dx) < r.w / 2) return r.h * (s - (r.s - r.len)) / r.len; }
  return 0;
}
export function groundY(T, s, dx) { return baseY(T, s, dx) + rampH(T, s, dx); }
export function onIce(T, s) { for (const z of T.ice) { if (s < z.s0) return false; if (s <= z.s1) return true; } return false; }
