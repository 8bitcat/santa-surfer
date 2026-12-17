// p4 Tomtepasset: ett säsongspass med 25 nivåer. Poäng i varje lopp (samma räkning som Veckoligan). Varje nivå har en
// gratisbelöning och en guldbelöning; guldstegen låses upp med säsongens köp (pass1 = $4.99) och ger då också allt man
// redan nått. Det man inte hämtat när säsongen tar slut läggs in av sig själv nästa gång spelet startar.
import { save, persist, today, TRAILS, BOOSTS } from './save.js';

export const SEASONS = [
  { id: 's1', from: '2026-12-18', to: '2027-01-31', kop: 'pass1', icon: '🎅', trail: 'tomteglitter', skin: 'stjarn' },   // Julsäsongen (Norrskensveckan + Pepparkaksfesten)
  { id: 's2', from: '2027-02-07', to: '2027-03-08', kop: 'pass2', icon: '🏅', trail: 'sportlov', skin: 'silver' },        // Vinterspelen (s5, sportlovet)
];
export const TIERS = 25, STEP = 200;
const BK = Object.keys(BOOSTS);
// belöning: { c: mynt } | { b: 'magnet'|'shield'|'turbo'|'all', n } | { tr: spårets index } | { skin: säsongens släde }
export const free = (i) => i === TIERS ? { c: 5000 } : i % 5 === 0 ? { b: BK[(i / 5 - 1) % 3], n: 2 } : { c: 200 + i * 20 };
export const paid = (i, S = SEASONS[0]) => i === 1 ? { tr: TRAILS.findIndex((x) => x.id === S.trail) } : i === 15 ? { skin: S.skin } : i === TIERS ? { c: 15000 } : i % 5 === 0 ? { b: 'all', n: 2 } : { c: 500 + i * 40 };
export const paidCoins = () => { let c = 0; for (let i = 1; i <= TIERS; i++) c += paid(i).c || 0; return c; };

const dnum = (d) => Math.round(new Date(d + 'T12:00:00') / 864e5);
export const season = () => { const d = today(); return SEASONS.find((x) => d >= x.from && d <= x.to) || null; };
const lvOf = (pts) => Math.min(TIERS, Math.floor(pts / STEP));

function grant(r, out) {
  if (r.c) save.coins += r.c;
  if (r.b) for (const k of r.b === 'all' ? BK : [r.b]) save.boost[k] = (save.boost[k] || 0) + r.n;
  if (r.tr >= 0 && r.tr !== undefined && !save.trails.includes(r.tr)) { save.trails.push(r.tr); save.trail = r.tr; }
  if (r.skin && !save.skins.includes(r.skin)) { save.skins.push(r.skin); save.skin = r.skin; }
  out.push(r);
}
// hämta allt som är nått (gratis + guld om köpt). Svar: listan med belöningarna.
function claimAll(S) {
  const P = save.pass, lv = lvOf(P.pts), gold = !!save.kop[S.kop], out = [];
  for (let i = 1; i <= lv; i++) {
    if (!P.got.includes(i)) { P.got.push(i); grant(free(i), out); }
    if (gold && !P.gotP.includes(i)) { P.gotP.push(i); grant(paid(i, S), out); }
  }
  if (out.length) persist();
  return out;
}
// en ny säsong (eller ingen): det som inte hämtades från förra säsongen läggs in, sedan börjar passet om
function settle(S) {
  const P = save.pass;
  if (P.s && (!S || P.s !== S.id)) { const old = SEASONS.find((x) => x.id === P.s); if (old) claimAll(old); }
  if (S && P.s !== S.id) { save.pass = { s: S.id, pts: 0, got: [], gotP: [] }; persist(); }
  else if (!S && P.s) { save.pass = { s: '', pts: 0, got: [], gotP: [] }; persist(); }
}
export function passState() {
  const S = season(); settle(S); if (!S) return null;
  const P = save.pass, lv = lvOf(P.pts), gold = !!save.kop[S.kop];
  let ready = 0; for (let i = 1; i <= lv; i++) ready += (P.got.includes(i) ? 0 : 1) + (gold && !P.gotP.includes(i) ? 1 : 0);
  return { S, pts: P.pts, lv, gold, into: lv >= TIERS ? STEP : P.pts - lv * STEP, ready, left: dnum(S.to) - dnum(today()) + 1, got: P.got, gotP: P.gotP };
}
// poäng efter ett lopp. Svar: { from, to } (nivåerna före och efter) eller null utan säsong.
export function passAdd(n) {
  const s = passState(); if (!s || n <= 0) return null;
  save.pass.pts += Math.round(n); persist();
  return { from: s.lv, to: lvOf(save.pass.pts) };
}
export function passClaim() { const S = season(); settle(S); return S ? claimAll(S) : []; }
