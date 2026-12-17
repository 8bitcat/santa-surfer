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
// var fjärde bana (4, 8, 12 …) är ett alpint störtlopp: brantare, portar, linbana och chaléer
export const isAlp = (L) => L >= 4 && L % 4 === 0;

// hinder: halva bredden r (i sidled), höjd och från vilken bana de finns (modellerna i js/props.js)
export const OBST = {
  snogubbe: { r: 0.8, hgt: 1.7, from: 1 }, gran: { r: 0.9, hgt: 3, from: 1 }, paketstapel: { r: 1.1, hgt: 1.9, from: 2 },
  sten: { r: 1.0, hgt: 1.7, from: 3 }, isblock: { r: 1.0, hgt: 1.4, from: 3 }, vedtrave: { r: 1.8, hgt: 1.1, from: 4 },
  staket: { r: 2.4, hgt: 1.0, from: 5 }, pepparkaka: { r: 1.4, hgt: 2.4, from: 6 }, slade: { r: 1.3, hgt: 1.5, from: 7 }, snoskulptur: { r: 1.2, hgt: 2.0, from: 7 },
  // bara i Norrskensglaciären (w2)
  iskristall: { r: 1.0, hgt: 2.2, from: 1, w2: true }, igloo: { r: 1.6, hgt: 1.8, from: 1, w2: true }, isgran: { r: 0.9, hgt: 3.0, from: 1, w2: true },
  // bara i Pepparkaksbergen (w3)
  klubba: { r: 1.0, hgt: 2.6, from: 1, w3: true }, gele: { r: 1.2, hgt: 1.3, from: 1, w3: true }, pepparhus: { r: 1.7, hgt: 2.4, from: 1, w3: true }, polkastang: { r: 0.8, hgt: 2.8, from: 1, w3: true },
  // bara i Fjällvärlden (w4)
  snokanon: { r: 1.1, hgt: 2.6, from: 1, w4: true }, flaggor: { r: 1.6, hgt: 2.2, from: 1, w4: true },
};
const ALP_OBST = ['sten', 'gran', 'isblock', 'vedtrave', 'staket'];
const NORR_OBST = ['iskristall', 'igloo', 'isgran', 'isblock', 'sten', 'snogubbe'];
const PEP_OBST = ['klubba', 'gele', 'pepparhus', 'polkastang', 'klubba', 'gele', 'pepparkaka', 'paketstapel'];
const FJALL_OBST = ['snokanon', 'flaggor', 'sten', 'gran', 'staket', 'snokanon', 'vedtrave', 'isblock'];
// Norrskensglaciären: 15 banor, glaciärbana i har svårigheten av bana 5 + i
export const W2_LEVELS = 15, W2_OPEN = 6;
export const w2Diff = (i) => 5 + i;
export const w2Len = (i) => Math.round(levelLength(w2Diff(i)) * 0.9 / 10) * 10;
// Pepparkaksbergen: 15 banor, pepparkaksbana i har svårigheten av bana 10 + i (svårare än glaciären), fler hopp
export const W3_LEVELS = 15;
export const w3Diff = (i) => 10 + i;
export const w3Len = (i) => Math.round(levelLength(w3Diff(i)) * 0.82 / 10) * 10;
// Fjällvärlden (s5 Vinterspelen): 15 banor, fjällbana i har svårigheten av bana 13 + i, alltid alpint (portar, linbana)
export const W4_LEVELS = 15;
export const w4Diff = (i) => 13 + i;
export const w4Len = (i) => Math.round(levelLength(w4Diff(i)) * 0.85 / 10) * 10;
// gemensamt: världens bana i (w = 2 glaciären, 3 pepparkaksbergen, 4 fjällvärlden)
export const wDiff = (w, i) => (w === 4 ? w4Diff(i) : w === 3 ? w3Diff(i) : w2Diff(i));
export const wLen = (w, i) => (w === 4 ? w4Len(i) : w === 3 ? w3Len(i) : w2Len(i));
// det som lever och rör sig i sidled: tåget över banan, renar, älgen och den rullande snöbollen
export const MOVER = { tag: { r: 0, hgt: 3.9, len: 20.4, v: 13, RX: 48, pause: 3 }, ren: { r: 0.75, hgt: 1.7, v: 2.4 }, alg: { r: 1.15, hgt: 2.3, v: 1.6 }, snoboll: { r: 1.25, hgt: 2.5, v: 5.5 }, isbjorn: { r: 1.3, hgt: 2.0, v: 1.4 }, gris: { r: 0.95, hgt: 1.4, v: 2.1 } };
const pingpong = (d, A) => { const L = 2 * A, m = ((d % (2 * L)) + 2 * L) % (2 * L); return m < L ? [-A + m, 1] : [A - (m - L), -1]; };
// var en levande sak är vid tiden t (sekunder sedan starten): { x = dx (för tåget: loket), dir, hidden }
export function moverPos(o, t, j = 0) {
  const M = MOVER[o.kind];
  if (o.kind === 'tag') {
    const P = (2 * M.RX + M.len) / M.v + M.pause, u = (((t + o.ph) % P) + P) % P, d = u * M.v;
    if (d > 2 * M.RX + M.len) return { x: 0, dir: o.dir, hidden: true };
    return { x: o.dir * (-M.RX + d), dir: o.dir, hidden: false };
  }
  const [x, dir] = pingpong(t * M.v + o.ph - j * o.gap, o.span);
  return { x, dir, hidden: false };
}
// tågets utsträckning i sidled just nu (eller null)
export function trainSpan(o, t) {
  const p = moverPos(o, t); if (p.hidden) return null;
  const b = p.x - p.dir * MOVER.tag.len; return [Math.min(p.x, b), Math.max(p.x, b)];
}

// o (störtloppet): { seed, len, dh: true } – alltid alpint, fler portar, och en missad port kostar tid
// o (Grand Snow Prix): { seed, len, gp: true } – brant och snabb, inga uppförsbackar, tåg eller djurflockar, rader med fartplattor
// o (s6 Julklappsrundan): { seed, len, jr: true } – en by: hus med skorstenar längs banan (houses), inga tåg
// o (s8 Trickparken): { seed, len, park: true } – bara utför, ett hopp var 45–60 m och fler stup, inga hinder, tåg eller djur
// o (s3 Lavinen): { seed, len, lav: true } – en lång backe som bara går nedför, med fler stup, tåg och flockar längs hela vägen
// o (Norrskensglaciären): { w2: i } – glaciärbana i (1–15), L ska vara w2Diff(i): natt, mer is och stup, isbjörnar, en norrskenskula
export function makeTrack(L, o = {}) {
  const w2 = o.w2 | 0, norr = w2 > 0, w3 = o.w3 | 0, pep = w3 > 0, w4 = o.w4 | 0, fj = w4 > 0;
  const seed = o.seed ?? (norr ? 770011 + w2 * 7919 : pep ? 880021 + w3 * 6911 : fj ? 990031 + w4 * 5923 : L * 9301 + 49297), dh = !!o.dh, gp = !!o.gp, lav = !!o.lav, jr = !!o.jr, park = !!o.park;
  const r = rng(seed), alp = fj || (!norr && !pep && (dh || (!gp && isAlp(L))));
  const len = o.len ?? (norr ? w2Len(w2) : pep ? w3Len(w3) : fj ? w4Len(w4) : levelLength(L)), N = PRE + len + 320;
  // 1) lutning per meter: segment av utför, brant, flackt och uppför
  const segs = []; let s = 0;
  const push = (l, k, kind) => { segs.push({ s0: s, s1: s + l, k, kind }); s += l; };
  push(70, -0.36, 'brant');
  const climbK = Math.min(0.085 + 0.006 * L, 0.17) * (norr ? 0.85 : pep ? 0.8 : 1), climbL = Math.min(45 + 11 * L, 240) * (norr ? 0.7 : pep ? 0.6 : 1), pClimb = dh || gp || lav || park ? 0 : Math.min(0.17 + 0.013 * L, 0.36) * (alp ? 0.45 : norr ? 0.6 : pep ? 0.55 : 1);   // glaciären: färre och kortare backar, mer is och stup   // störtloppet går bara nedför
  while (s < len - 140) {
    const q = r(), prev = segs[segs.length - 1].kind;
    if (prev === 'upp' || prev === 'flack' && segs[segs.length - 2]?.kind === 'upp') { push(50 + 40 * r(), -0.3 - 0.1 * r(), 'brant'); continue; } // aldrig två backar i rad
    if (q < pClimb && s > 120) { const k = climbK * (0.8 + 0.4 * r()); push(Math.min(climbL * (0.6 + 0.6 * r()), (20 + 2.2 * L) / k), k, 'upp'); } // backens höjd högst 20+2,2·L m
    else if (q < pClimb + (alp ? 0.4 : gp ? 0.5 : 0.25)) push(40 + 50 * r(), (alp ? -0.46 : -0.38) - 0.1 * r(), 'brant');
    else if (q < pClimb + (alp ? 0.5 : gp ? 0.56 : 0.42)) push(30 + 40 * r(), -0.05, 'flack');
    else push(60 + 70 * r(), (alp ? -0.26 : -0.18) - 0.08 * r(), 'utfor');
  }
  push(Math.max(40, len + 30 - s), -0.14, 'mal');
  push(N, 0.22, 'broms');                          // uppförsbacke efter målet som bromsar
  const raw = new Float32Array(N), slope = new Float32Array(N), h = new Float32Array(N), cx = new Float32Array(N), bf = new Float32Array(N).fill(1);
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
  const drops = [], nDrops = park ? Math.round(len / 320) : lav ? Math.round(len / 550) : L < 2 ? 0 : Math.min(1 + Math.floor(L / 3), 7);
  for (let k = 0; k < nDrops; k++) {
    const at = 160 + (len - 320) * (k + 0.3 + 0.4 * r()) / nDrops, D = Math.min(4 + 0.7 * L, 15) * (0.8 + 0.4 * r()), Lc = 12 + D * 0.6;
    drops.push({ s: at, D, len: Lc });
    for (let i = 0; i < N; i++) { const ss = i - PRE; if (ss > at) h[i] -= D * sstep(at, at + Lc, ss); }
  }
  for (let i = 1; i < N; i++) slope[i] = h[i] - h[i - 1];
  const p1 = r() * 6.28, p2 = r() * 6.28, A1 = 14, A2 = 6 * Math.min(1, L / 4);
  for (let i = 0; i < N; i++) { const ss = i - PRE; cx[i] = sstep(0, 90, ss) * (A1 * (Math.sin(ss / 170 + p1) - Math.sin(p1)) + A2 * (Math.sin(ss / 70 + p2) - Math.sin(p2))); }

  // 2) det stora som tar plats: järnvägsövergångar, puckelpister och djur som korsar. Läggs först, inte på stupen.
  const busy = drops.map((d) => [d.s - 15, d.s + d.len + 25]);
  const free = (a, b) => a > 110 && b < len - 70 && !busy.some(([x, y]) => a < y && b > x);
  const spot = (need, pre = 0) => { for (let k = 0; k < (dh ? 120 : 40); k++) { const at = 130 + r() * (len - 260); if (free(at - pre, at + need)) { busy.push([at - pre, at + need]); return at; } } return null; };
  const objs = [], ramps = [], ice = [], moguls = [], cross = [];
  const nTrain = alp || gp || norr || jr || park || L < 3 ? 0 : lav ? Math.round(len / 1400) : 1 + (L >= 10 ? 1 : 0) + (L >= 18 ? 1 : 0);
  for (let k = 0; k < nTrain; k++) {
    const at = spot(30, 45); if (at === null) continue;
    cross.push({ s: at });
    objs.push({ k: 'mover', kind: 'tag', s: at, dir: r() < 0.5 ? 1 : -1, ph: r() * 20 });
    // ett stort snöhopp före spåret: flyg över tåget (eller chansa runt hoppet)
    const rp = { k: 'ramp', s: at - 26, dx: 0, w: 6, len: 10, back: 4, h: 3.2 + Math.min(L, 15) * 0.06, big: true }; ramps.push(rp); objs.push(rp);
  }
  // banken planas ut där tåget går över, så att rälsen går rakt genom dalen
  for (const c of cross) for (let i = 0; i < N; i++) { const ss = i - PRE; bf[i] = Math.min(bf[i], 1 - sstep(c.s - 30, c.s - 8, ss) * (1 - sstep(c.s + 8, c.s + 30, ss))); }
  const nMog = L < 3 || gp || park ? 0 : (alp ? 2 : 1) + (L >= 8 ? 1 : 0);
  for (let k = 0; k < nMog; k++) { const l = 45 + r() * 35 + Math.min(L, 12) * 2, at = spot(l); if (at !== null) moguls.push({ s0: at, s1: at + l, A: 0.45 + Math.min(L, 16) * 0.02 }); }
  moguls.sort((a, b) => a.s0 - b.s0);
  const herds = L < 2 || gp || park ? 0 : lav ? Math.round(len / 700) : 1 + (L >= 7 ? 1 : 0) + (alp ? 0 : L >= 13 ? 1 : 0) + (norr && L >= 10 ? 1 : 0);
  for (let k = 0; k < herds; k++) {
    const at = spot(10, 5); if (at === null) continue;
    if (norr) objs.push({ k: 'mover', kind: 'isbjorn', s: at, n: 1, gap: 0, ds: [0], span: 8.5, ph: r() * 40 });
    else if (pep) { const n = 2 + (r() * 2 | 0); objs.push({ k: 'mover', kind: 'gris', s: at, n, gap: 2.2, ds: Array.from({ length: n }, (_, j) => (j % 2 ? 1.2 : -1.0) * (j > 1 ? 1.5 : 1)), span: 8.5, ph: r() * 40 }); }
    else if (L >= 6 && r() < 0.3) objs.push({ k: 'mover', kind: 'alg', s: at, n: 1, gap: 0, ds: [0], span: 8.5, ph: r() * 40 });
    else { const n = 3 + (r() * 2 | 0); objs.push({ k: 'mover', kind: 'ren', s: at, n, gap: 2.6, ds: Array.from({ length: n }, (_, j) => (j % 2 ? 1.3 : -1.1) * (j > 1 ? 1.6 : 1)), span: 8.5, ph: r() * 40 }); }
  }
  if (L >= 5) for (let k = 0; k < 1 + (L >= 12 ? 1 : 0); k++) { const at = spot(8, 4); if (at !== null) objs.push({ k: 'mover', kind: 'snoboll', s: at, n: 1, gap: 0, ds: [0], span: 9, ph: r() * 40 }); }
  // portar i störtloppet: åk igenom för mynt (inga hinder, bara poäng)
  if (alp) for (let k = 0; k < (dh ? 5 + Math.floor(len / 500) : 3); k++) {
    // störtloppet: glesare och bredare portar (de är obligatoriska – en missad port kostar tid)
    const gap = dh ? 26 : 17, n = dh ? 4 + (r() * 3 | 0) : 5 + (r() * 3 | 0), at = spot(n * gap + 5); if (at === null) continue;
    for (let j = 0; j < n; j++) objs.push({ k: 'gate', s: at + j * gap, dx: (j % 2 ? 1 : -1) * (dh ? 2.1 + r() * 0.9 : 2.6 + r() * 1.2), w: dh ? 4.4 : 3.4, red: j % 2 === 0, v: 4 });
  }

  // 3) föremål: paket, snöhopp, fartplattor, is, hinder och polkagrisar som sticker ut från kanten
  const kinds = norr ? NORR_OBST : pep ? PEP_OBST : fj ? FJALL_OBST : (alp ? ALP_OBST : Object.keys(OBST).filter((k) => !OBST[k].w2 && !OBST[k].w3 && !OBST[k].w4)).filter((k) => OBST[k].from <= L);
  const pObst = Math.min(0.14 + 0.028 * L, 0.46);
  const inBusy = (x) => busy.find(([a, b]) => x > a - 6 && x < b + 6);
  let p = 90;
  while (p < len - 50) {
    const hit = inBusy(p); if (hit) { p = hit[1] + 8; continue; }
    const q = r(), d = (r() * 2 - 1) * 5;
    // s8 Trickparken: bara hopp (vartannat stort), med paket i luften och ibland en fartplatta före
    if (park) {
      const big = r() < 0.5, rp = { k: 'ramp', s: p + 8, dx: clamp(d * 0.5, -3, 3), w: 5.2, len: big ? 9 : 7, back: big ? 4 : 3, h: big ? 3.8 : 2.9, big };
      if (inBusy(rp.s + 30)) { p += 10; continue; }
      if (r() < 0.35) objs.push({ k: 'boost', s: p - 4, dx: rp.dx, len: 3.5 });
      ramps.push(rp); objs.push(rp);
      for (let j = 0; j < 4; j++) objs.push({ k: 'gift', s: rp.s + 8 + j * 5, dx: rp.dx, air: 2.4 + Math.sin((j + 0.5) / 4 * Math.PI) * 2.8, v: 1 });
      p += 45 + r() * 15; continue;
    }
    // Grand Snow Prix: en rad fartplattor tvärs över banan – alla slåss om dem
    if (gp && r() < 0.16) { const n = 2 + (r() * 2 | 0); for (let j = 0; j < n; j++) objs.push({ k: 'boost', s: p, dx: (j - (n - 1) / 2) * 4.6 + d * 0.3, len: 3.5 }); p += 26; continue; }
    if (q < (alp ? 0.16 : gp ? 0.14 : 0.24)) {
      const n = 4 + (r() * 3 | 0), wig = r() < 0.5 ? 0 : 2.5, ph = r() * 6;
      for (let j = 0; j < n; j++) objs.push({ k: 'gift', s: p + j * 3.2, dx: clamp(d + wig * Math.sin(j * 0.9 + ph), -6, 6), air: 0, v: 1 });
      p += n * 3.2;
    } else if (q < (pep ? 0.44 : 0.38)) {
      // snöhopp: oftast mellan, ibland ett litet och på senare banor ett stort (Pepparkaksbergen: fler och större)
      const big = L >= 4 && r() < (pep ? 0.4 : 0.25), small = !big && r() < 0.3;
      const rp = { k: 'ramp', s: p + 8, dx: clamp(d * 0.6, -3.5, 3.5), w: big ? 5.2 : 4.4, len: big ? 9 : small ? 5 : 7, back: big ? 4 : 3, h: (big ? 3.6 : small ? 1.5 : 2.6) + Math.min(L, 15) * 0.07, big };
      if (inBusy(rp.s + 30)) { p += 10; continue; }
      ramps.push(rp); objs.push(rp);
      for (let j = 0; j < 4; j++) objs.push({ k: 'gift', s: rp.s + 8 + j * 5, dx: rp.dx, air: 2.2 + Math.sin((j + 0.5) / 4 * Math.PI) * (small ? 1.2 : 2.6), v: 1 });
      p += 36;
    } else if (q < 0.47) { objs.push({ k: 'boost', s: p, dx: clamp(d * 0.8, -5, 5), len: 3.5 }); p += 6; }
    else if (q < (norr ? 0.55 : pep ? 0.5 : 0.52) && !alp) { const l = (norr ? 35 : 25) + 20 * r(); ice.push({ s0: p, s1: p + l }); p += l; }
    else if (q < 0.6 && L >= 2) {
      // polkagrisar som sticker ut från kanten: en, eller två från var sin sida i sicksack
      const both = L >= 4 && r() < 0.45, side = r() < 0.5 ? -1 : 1, l0 = 3.6 + Math.min(L, 12) * 0.3;
      const bar = (sd, at) => { const l = l0 * (0.85 + 0.3 * r()), x0 = 10.6 - l; objs.push({ k: 'obst', kind: 'polka', side: sd, s: at, l, dx: sd * (x0 + 10.6) / 2, r: (10.6 - x0) / 2, hgt: 1.45 }); };
      bar(side, p); if (both) bar(-side, p + 11);
      p += both ? 16 : 5;
    } else if (q < 0.6 + pObst) {
      const add = (x) => { const kind = kinds[r() * kinds.length | 0], O = OBST[kind]; objs.push({ k: 'obst', kind, s: p, dx: clamp(x, -7 + O.r * 0.5, 7 - O.r * 0.5), r: O.r, hgt: O.hgt }); };
      add(d);
      if (L > 2 && r() < 0.5) add(d + (d > 0 ? -1 : 1) * (4.2 + r()));
      if (L > 6 && r() < 0.25) { p += 9; add(-d * 0.8); }      // en till strax efter: sicksack
      p += 4;
    } else if (q < 0.97) { const n = 3 + (r() * 3 | 0); for (let j = 0; j < n; j++) objs.push({ k: 'gift', s: p + j * 3.2, dx: clamp(d, -6, 6), air: 0, v: 1 }); p += n * 3.2; }
    else { objs.push({ k: 'gift', gold: true, s: p, dx: clamp(d, -6, 6), air: 0.4, v: 10 }); p += 3; }
    p += 13 + r() * 20 - Math.min(L, 8);
  }
  // m8 (rapporten 16 dec): bana 1 hade 28 s utan hopp, hinder eller paket. På Tomtelands bana 1–3 händer något
  // ungefär var 6:e sekund (≈ 90 m i bana 1:s fart): ett litet hopp med paket i luften, en rad paket mitt i banan
  // eller (från bana 2) en renflock, så att första loppen visar allt spelet kan.
  if (!norr && !pep && !fj && !dh && !gp && !alp && L <= 3) {
    const evS = () => objs.filter((o) => o.k !== 'gift' || o.row0).map((o) => o.s).concat(objs.filter((o) => o.k === 'gift').map((o) => o.s)).sort((a, b) => a - b);
    const GAP = 95, kinds8 = L >= 2 ? ['ramp', 'row', 'ren', 'ramp', 'row'] : ['ramp', 'row', 'ramp', 'row'];
    let cur = 60, k8 = 0;
    for (let guard = 0; guard < 40 && cur < len - 90; guard++) {
      const nx = evS().find((x) => x > cur + 4) ?? len;
      if (nx - cur <= GAP) { cur = nx; continue; }
      const at = cur + 62 + r() * 16;
      if (inBusy(at) || cross.some((c) => Math.abs(c.s - at) < 40) || drops.some((d) => at > d.s - 20 && at < d.s + d.len + 20)) { cur = at; continue; }
      const kind = kinds8[k8++ % kinds8.length], d0 = (r() * 2 - 1) * 2.5;
      if (kind === 'ramp') {
        const small = L === 1 || r() < 0.5, rp = { k: 'ramp', s: at + 8, dx: clamp(d0, -3, 3), w: 4.6, len: small ? 5 : 7, back: 3, h: (small ? 1.6 : 2.6) + L * 0.07, big: false };
        ramps.push(rp); objs.push(rp);
        for (let j = 0; j < 4; j++) objs.push({ k: 'gift', s: rp.s + 7 + j * 4.5, dx: rp.dx, air: 2 + Math.sin((j + 0.5) / 4 * Math.PI) * (small ? 1.1 : 2.2), v: 1 });
        busy.push([at - 4, at + 40]); cur = at + 40;
      } else if (kind === 'row') {
        const n = 6, ph = r() * 6;
        for (let j = 0; j < n; j++) objs.push({ k: 'gift', s: at + j * 3.2, dx: clamp(d0 + 2 * Math.sin(j * 0.8 + ph), -5, 5), air: 0, v: 1, row0: j === 0 });
        cur = at + n * 3.2;
      } else {
        const n = 3; objs.push({ k: 'mover', kind: 'ren', s: at, n, gap: 2.6, ds: [-1.1, 1.3, -1.8], span: 8.5, ph: r() * 40 });
        busy.push([at - 5, at + 10]); cur = at + 10;
      }
    }
  }
  // mer is på senare banor: långa blanka sträckor (inte i puckelpisten)
  if (!alp) for (let k = 0; k < Math.min(Math.floor(L / 3), 6) + (norr ? 3 : pep ? -3 : 0); k++) { const s0 = 120 + r() * (len - 220); if (!moguls.some((m) => s0 < m.s1 && s0 + 80 > m.s0)) ice.push({ s0, s1: s0 + 40 + 40 * r() }); }
  ice.sort((a, b) => a.s0 - b.s0);
  ramps.sort((a, b) => a.s - b.s);
  // norrskenskulan: en per glaciärbana. Här läggs den mitt i banan; js/orb.js (placeOrb) flyttar den till ett hopp som går att nå.
  if (norr || pep || fj) objs.push({ k: 'gift', orb: true, s: len * 0.6, dx: 0, air: 1.5, v: 25 });
  // valv och broar över banan (bara dekor)
  const arches = []; for (let s = 150 + r() * 100; s < len - 60; s += 160 + r() * 160) if (!cross.some((c) => Math.abs(c.s - s) < 25)) arches.push({ s, kind: r() < 0.5 ? 'valv' : 'bro' });
  // s6 Julklappsrundan: hus med skorsten längs banan, var 70–100 m, oftast vartannat på var sin sida. Inte vid stup.
  const houses = [];
  if (jr) {
    let side = r() < 0.5 ? -1 : 1;
    for (let hs = 110 + r() * 30; hs < len - 70; hs += 70 + r() * 30) {
      if (drops.some((d) => hs > d.s - 14 && hs < d.s + d.len + 14)) continue;
      if (r() < 0.75) side = -side;
      houses.push({ s: hs, side, dx: side * (12.6 + r() * 0.6), col: r() * 3 | 0 });   // nära kanten, så att huset syns i bild när man kastar
    }
  }
  objs.sort((a, b) => a.s - b.s);
  objs.forEach((o, i) => { o.id = i; });
  return { L, alp, dh, gp, lav, jr, park, houses, w2, w3, w4, theme: norr ? 'norr' : pep ? 'peppar' : fj ? 'fjall' : alp ? 'alp' : 'jul', len, N, h, cx, slope, bf, objs, ramps, ice, moguls, cross, drops, arches, segs, seed };
}

const idx = (T, s) => { const f = clamp(s + PRE, 0, T.N - 1.001), i = f | 0; return [i, f - i]; };
export function hAt(T, s) { const [i, t] = idx(T, s); return T.h[i] + (T.h[i + 1] - T.h[i]) * t; }
export function cxAt(T, s) { const [i, t] = idx(T, s); return T.cx[i] + (T.cx[i + 1] - T.cx[i]) * t; }
export function slopeAt(T, s) { const [i, t] = idx(T, s); return T.slope[i] + (T.slope[i + 1] - T.slope[i]) * t; }
export function bankF(T, s) { if (!T.bf) return 1; const [i, t] = idx(T, s); return T.bf[i] + (T.bf[i + 1] - T.bf[i]) * t; }
export function yawAt(T, s) { return Math.atan2(cxAt(T, s + 2) - cxAt(T, s - 2), 4); }
export function baseY(T, s, dx) { return hAt(T, s) + bank(dx) * bankF(T, s); }
// snöhopp: en mjuk kurva upp till kanten, en kort baksida ner och rundade sidor
export function rampH(T, s, dx) {
  for (const r of T.ramps) {
    if (s > r.s + r.back) continue; if (s < r.s - r.len) break;
    const ax = Math.abs(dx - r.dx) - r.w / 2; if (ax >= 1.4) continue;
    const side = ax <= 0 ? 1 : 1 - sstep(0, 1.4, ax);
    const y = s <= r.s ? Math.pow((s - (r.s - r.len)) / r.len, 1.5) : 1 - sstep(0, 1, (s - r.s) / r.back);
    return r.h * y * side;
  }
  return 0;
}
// puckelpisten: pucklar i sicksack (äggkartong), som man åker över utan att lyfta
export function mogulH(T, s, dx) {
  if (!T.moguls) return 0;
  for (const z of T.moguls) {
    if (s < z.s0) return 0; if (s > z.s1) continue;
    const a = Math.abs(dx); if (a > W + 1) return 0;
    const f = sstep(z.s0, z.s0 + 10, s) * (1 - sstep(z.s1 - 10, z.s1, s)) * (1 - sstep(W - 1.5, W + 1, a));
    return z.A * f * (0.5 + 0.5 * Math.sin(s * 1.05) * Math.sin(dx * 0.92 + 0.6));
  }
  return 0;
}
export function onMogul(T, s) { if (!T.moguls) return false; for (const z of T.moguls) { if (s < z.s0) return false; if (s <= z.s1) return true; } return false; }
export function groundY(T, s, dx) { return baseY(T, s, dx) + rampH(T, s, dx) + mogulH(T, s, dx); }
export function onIce(T, s) { for (const z of T.ice) { if (s < z.s0) return false; if (s <= z.s1) return true; } return false; }
