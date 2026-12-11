// Sparfilen (localStorage 'santasurfer.save' – alla 8bitcat-spel delar samma lagring, därför prefixet) och ekonomin
// runt den: köp i appen, dagens gåva och vad som är upplåst. Delas av main.js, shop.js och notify.js.
export const KEY = 'santasurfer.save';
export const UNLOCKS = [1, 3, 5, 8, 11, 15, 20, 25];   // tomtedräkt i låses upp när bana UNLOCKS[i] nås
export const GOLD = 8;                                  // guldtomten (models.js SUITS[8]) – bara via köp

const DEF = () => ({
  level: 1, sel: 1, coins: 0, up: { hill: 0, sled: 0, income: 0 }, best: {}, stars: {}, suit: 0, name: '', mute: false, musicOff: false, hints: {},
  kop: {}, tx: [],                                       // engångsköp (true) och bokförda transaktions-id
  daily: { step: 0, last: '' },                          // dagens gåva: steg 1–7 i följd, last = senast hämtad dag
  streak: { n: 0, last: '', best: 0 },                   // svit: dagar i rad med minst ett lopp
  notis: { daily: true, back: true, friends: true, streak: true }, notisAsked: false, pushToken: '',
  races: 0, wins: 0, firstDay: '', days: 0, lastDay: '',
});
export const save = (() => {
  let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* privat läge */ }
  const d = DEF(), out = Object.assign(d, s);
  for (const k of ['up', 'daily', 'notis', 'streak']) out[k] = Object.assign(DEF()[k], s[k] || {});
  if (out.up.sling !== undefined) { out.up.hill = out.up.sling; delete out.up.sling; }   // äldre sparfil (slangbellan)
  if (!Array.isArray(out.tx)) out.tx = [];
  return out;
})();
export const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat läge */ } };

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return today(d); };
// speldagar (för betygsfrågan och notiserna)
(function speldag() { const t = today(); if (!save.firstDay) save.firstDay = t; if (save.lastDay !== t) { save.days++; save.lastDay = t; persist(); } })();

// ---------- upplåst ----------
export const suitOpen = (i) => i === GOLD ? !!(save.kop.starter || save.kop.allsuits) : (save.kop.allsuits || save.level >= UNLOCKS[i]);
export const coinMul = () => save.kop.double ? 2 : 1;

// ---------- köp i appen (priserna i USD; App Store visar lokal valuta) ----------
// Carls regel: köpen ska hjälpa en att nå progressionen och följa med redan i 1.0.
export const PRODUCTS = {
  starter: { once: true, usd: '$1.99', coins: 5000, icon: '🎅', hot: true },          // startpaket: 5 000 mynt + guldtomten
  double: { once: true, usd: '$3.99', icon: '✖️2' },                                   // dubbla mynt i alla lopp, för alltid
  allsuits: { once: true, usd: '$2.99', icon: '🎨' },                                  // alla tomtar direkt (även guld)
  coins1: { usd: '$0.99', coins: 2000, icon: '🪙' },
  coins2: { usd: '$4.99', coins: 12000, icon: '💰', tag: 'popular' },
  coins3: { usd: '$9.99', coins: 30000, icon: '🏦', tag: 'best' },
};
export function grantProduct(k) {
  const p = PRODUCTS[k]; if (!p) return false;
  if (p.once) { if (save.kop[k]) return false; save.kop[k] = true; }
  if (p.coins) save.coins += p.coins;
  if (k === 'starter') save.suit = GOLD;
  persist(); return true;
}

// ---------- dagens gåva: sju dagar i följd, missar man en dag börjar det om ----------
export const DAILY = [100, 150, 250, 350, 500, 700, 1200];
const dailyScale = () => 1 + Math.floor((save.level - 1) / 4) * 0.5;   // växer med banorna så att gåvan alltid känns
export function dailyState() {
  const t = today(), d = save.daily;
  if (d.last === t) return { ready: false, step: d.step, coins: 0 };
  const step = d.last === yesterday() ? (d.step % 7) + 1 : 1;
  return { ready: true, step, coins: Math.round(DAILY[step - 1] * dailyScale() / 10) * 10 };
}
export const dailyPreview = (step) => Math.round(DAILY[step - 1] * dailyScale() / 10) * 10;
export function claimDaily() {
  const s = dailyState(); if (!s.ready) return 0;
  save.daily = { step: s.step, last: today() }; save.coins += s.coins; persist(); return s.coins;
}

// ---------- svit: kör minst ett lopp varje dag. Missar man en dag börjar den om. Milstolpar ger mynt. ----------
export const STREAK_MILES = [3, 7, 14, 30, 50, 100];
export const streakBonus = (n) => n * 100 * (1 + Math.floor((save.level - 1) / 6));
// gäller sviten fortfarande? (spelade i dag eller i går)
export function streakState() {
  const s = save.streak, t = today(), alive = s.last === t || s.last === yesterday();
  return { n: alive ? s.n : 0, today: s.last === t, alive, atRisk: alive && s.last !== t && s.n > 0 };
}
// efter ett lopp: räkna upp svit (en gång per dag). Svar: { n, up, bonus } där bonus > 0 vid en milstolpe.
export function streakRace() {
  const s = save.streak, t = today();
  if (s.last === t) return { n: s.n, up: false, bonus: 0 };
  s.n = s.last === yesterday() ? s.n + 1 : 1; s.last = t; s.best = Math.max(s.best || 0, s.n);
  const bonus = STREAK_MILES.includes(s.n) ? streakBonus(s.n) : 0;
  save.coins += bonus; persist();
  return { n: s.n, up: true, bonus };
}
