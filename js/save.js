// Sparfilen (localStorage 'santasurfer.save' – alla 8bitcat-spel delar samma lagring, därför prefixet) och ekonomin
// runt den: köp i appen, dagens gåva och vad som är upplåst. Delas av main.js, shop.js och notify.js.
export const KEY = 'santasurfer.save';
export const UNLOCKS = [1, 3, 5, 8, 11, 15, 20, 25];   // tomtedräkt i låses upp när bana UNLOCKS[i] nås
export const GOLD = 8;                                  // guldtomten (models.js SUITS[8]) – bara via köp
export const SUIT_W2 = { 9: 5, 10: 12 };                // dräkterna Glaciär och Norrsken: gå i mål på glaciärbana 5 / 12
export const POLAR = 11;                                // Polarstjärnetomten – bara via köpet «aurora» (eller «allsuits»)
export const W2_N = 15, W2_OPEN = 6;                    // glaciärens banor; öppnas när bana 5 är klar (save.level >= 6)
export const w2Open = () => save.level >= W2_OPEN || !!save.kop.aurora;
export const w2Fin = () => Object.values(save.w2.stars).filter((x) => x >= 1).length;

const DEF = () => ({
  level: 1, sel: 1, coins: 0, up: { hill: 0, sled: 0, trail: 0, income: 0 }, best: {}, stars: {}, suit: 0, name: '', mute: false, musicOff: false, hints: {},
  kop: {}, tx: [],                                       // engångsköp (true) och bokförda transaktions-id
  daily: { step: 0, last: '' },                          // dagens gåva: steg 1–7 i följd, last = senast hämtad dag
  streak: { n: 0, last: '', best: 0 },                   // svit: dagar i rad med minst ett lopp
  notis: { daily: true, back: true, friends: true, streak: true }, notisAsked: false, pushToken: '',
  races: 0, wins: 0, firstDay: '', days: 0, lastDay: '',
  trail: 0, trails: [0],                                 // glittersläpets färg (TRAILS) och de man köpt
  boost: { magnet: 0, shield: 0, turbo: 0 }, armed: { magnet: false, shield: false, turbo: false },   // engångssaker i loppet
  xp: 0, plv: 1,                                         // tomtenivå: erfarenhet från alla lopp
  rivals: {}, char: '',                                  // rivalerna: { id: { met, beat } } och vilken figur man åker som ('' = tomten)
  dh: { day: '', best: 0, medal: 0, runs: 0, total: 0 },  // dagens störtlopp
  gp: { races: 0, wins: 0, podium: 0, best: 0 },          // Grand Snow Prix (best = bästa placering)
  // Norrskensglaciären (EXPANSION.md): world = vald värld (1 Tomteland, 2 glaciären), level = högsta öppna glaciärbana
  world: 1, w2: { level: 1, sel: 1, stars: {}, best: {}, orbs: [], seen: false },
  ach: {}, feat: {},                                     // uppdragen/prestationerna ('done' | 'claimed') och bedrifter (dhGold, flip3)
  ev: { day: '', p: 0, claimed: '', gift: '' },          // händelsen Norrskensveckan: dagens uppdrag och gåva
});
export const save = (() => {
  let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* privat läge */ }
  const d = DEF(), out = Object.assign(d, s);
  for (const k of ['up', 'daily', 'notis', 'streak', 'boost', 'armed', 'dh', 'gp', 'w2', 'ach', 'feat', 'ev']) out[k] = Object.assign(DEF()[k], s[k] || {});
  if (!Array.isArray(out.w2.orbs)) out.w2.orbs = [];
  if (!Array.isArray(out.trails)) out.trails = [0];
  if (out.up.sling !== undefined) { out.up.hill = out.up.sling; delete out.up.sling; }   // äldre sparfil (slangbellan)
  if (!Array.isArray(out.tx)) out.tx = [];
  return out;
})();
export const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privat läge */ } };

// ?idag=2026-12-20 låtsas att det är en annan dag (provspelningen av händelsen)
const FAKE_DAY = (() => { try { const v = new URLSearchParams(location.search).get('idag'); return /^\d{4}-\d\d-\d\d$/.test(v || '') ? v : ''; } catch { return ''; } })();
export const today = (d) => (!d && FAKE_DAY) ? FAKE_DAY : (d ||= new Date(), `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return today(d); };
// speldagar (för betygsfrågan och notiserna)
(function speldag() { const t = today(); if (!save.firstDay) save.firstDay = t; if (save.lastDay !== t) { save.days++; save.lastDay = t; persist(); } })();

// ---------- upplåst ----------
export const suitOpen = (i) => i === GOLD ? !!(save.kop.starter || save.kop.allsuits) : i === POLAR ? !!(save.kop.aurora || save.kop.allsuits)
  : SUIT_W2[i] ? !!(save.kop.allsuits || (save.w2.stars[SUIT_W2[i]] || 0) >= 1) : (save.kop.allsuits || save.level >= UNLOCKS[i]);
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
  // utbyggnaden Norrskensglaciären (1.1): visas i appen först när App Store har gett ett pris (shop.js known())
  aurora: { once: true, usd: '$2.99', coins: 10000, icon: '🌌', fresh: true },          // glaciären direkt + 10 000 mynt + Polarstjärnetomten
  frostkit: { once: true, usd: '$1.99', icon: '❄️', fresh: true },                     // glitterspåren Iskristall, Polarljus och Frostbrand
  explorer: { once: true, usd: '$0.99', coins: 3000, icon: '🎒', fresh: true },        // Upptäckarlådan: 3 000 mynt + 3 av varje engångssak
};
export const FROST_TRAILS = [8, 9, 10];
export function grantProduct(k) {
  const p = PRODUCTS[k]; if (!p) return false;
  if (p.once) { if (save.kop[k]) return false; save.kop[k] = true; }
  if (p.coins) save.coins += p.coins;
  if (k === 'starter') save.suit = GOLD;
  if (k === 'aurora') save.suit = POLAR;
  if (k === 'frostkit') for (const i of FROST_TRAILS) if (!save.trails.includes(i)) save.trails.push(i);
  if (k === 'explorer') for (const b of ['magnet', 'shield', 'turbo']) save.boost[b] += 3;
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

// ---------- glittersläpet: färger man köper för mynt (själva svävandet uppgraderas på startskärmen) ----------
export const TRAILS = [
  { id: 'sno', cost: 0, c: [0x8fc8f5, 0xffffff] },
  { id: 'guld', cost: 4000, c: [0xffd34a, 0xfff2a8] },
  { id: 'godis', cost: 9000, c: [0xff2d55, 0xffffff], stripe: true },
  { id: 'mint', cost: 16000, c: [0x3fe0a8, 0xe9fff6] },
  { id: 'regnbage', cost: 30000, c: [0xff3b3b, 0xffa630, 0xffe14a, 0x4cd964, 0x3fa9ff, 0xa45cff] },
  { id: 'norrsken', cost: 55000, c: [0x3dffb0, 0x2ad4ff, 0x7a5cff] },
  { id: 'eld', cost: 90000, c: [0xff4a1c, 0xffb02e, 0xffe08a] },
  { id: 'stjarn', cost: 150000, c: [0xffffff, 0xfff3b0, 0xbfe3ff], stars: true },
  // Norrskensglaciären: köps för mynt, alla tre med köpet «frostkit»; Polarljus också för hela kulsamlingen
  { id: 'iskristall', cost: 40000, c: [0xbfe9ff, 0xffffff, 0x8fd3ff] },
  { id: 'polarljus', cost: 70000, c: [0x3dffb0, 0xa45cff, 0x2ad4ff, 0xffffff] },
  { id: 'frostbrand', cost: 120000, c: [0x2ad4ff, 0xffffff, 0x6a5cff], stars: true },
];
export function buyTrail(i) {
  const tr = TRAILS[i]; if (!tr || save.trails.includes(i)) { save.trail = i; persist(); return 'sel'; }
  if (save.coins < tr.cost) return 'poor';
  save.coins -= tr.cost; save.trails.push(i); save.trail = i; persist(); return 'ok';
}

// ---------- engångssaker: köps för mynt och används i nästa lopp ----------
//   magnet: drar till sig paket på 3 m håll · shield: tar första smällen · turbo: raketstart
export const BOOSTS = { magnet: { icon: '🧲', base: 150 }, shield: { icon: '🛡️', base: 200 }, turbo: { icon: '🚀', base: 120 } };
export const boostCost = (k, n = 1) => Math.round(BOOSTS[k].base * (1 + (save.level - 1) * 0.18) * n * (n >= 5 ? 0.8 : 1) / 10) * 10;
export function buyBoost(k, n = 1) { const c = boostCost(k, n); if (save.coins < c) return false; save.coins -= c; save.boost[k] += n; save.armed[k] = true; persist(); return true; }
// vid starten: förbruka det som är laddat. Svar: lista med de som användes.
export function useBoosts() {
  const used = [];
  for (const k of Object.keys(BOOSTS)) if (save.armed[k] && save.boost[k] > 0) { save.boost[k]--; used.push(k); if (!save.boost[k]) save.armed[k] = false; }
  if (used.length) persist(); return used;
}

// ---------- tomtenivå: erfarenhet från varje lopp, belöning vid varje ny nivå ----------
export const xpNeed = (n) => Math.round(200 * Math.pow(1.22, n - 1) / 10) * 10;
export const plvReward = (n) => ({ coins: 150 * n, boost: n % 3 === 0 ? ['magnet', 'shield', 'turbo'][(n / 3) % 3 | 0] : null });
// lägg till xp. Svar: lista med nya nivåer och deras belöningar (belöningarna är redan utdelade)
export function addXp(x) {
  const ups = []; save.xp += Math.round(x);
  while (save.xp >= xpNeed(save.plv)) {
    save.xp -= xpNeed(save.plv); save.plv++;
    const rw = plvReward(save.plv); save.coins += rw.coins; if (rw.boost) save.boost[rw.boost]++;
    ups.push({ n: save.plv, ...rw });
  }
  persist(); return ups;
}

// ---------- rivalerna ----------
export const rival = (id) => (save.rivals[id] ||= { met: 0, beat: 0 });

// ---------- dagens störtlopp: samma bana för alla i dag ----------
export const dhSeed = () => { const t = today(); let h = 7; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
export function dhToday() { if (save.dh.day !== today()) save.dh = { day: today(), best: 0, medal: 0, runs: 0, total: save.dh.total || 0 }; return save.dh; }

// ---------- Norrskensglaciären: kulsamlingen (en norrskenskula per glaciärbana) ----------
export const ORB_REWARD = 15000, ORB_TRAIL = 9;
// tog kulan på glaciärbana i. Svar: null (redan tagen) eller { n, done } – done = samlingen just blev komplett (belöningen utdelad)
export function takeOrb(i) {
  if (!i || save.w2.orbs.includes(i)) return null;
  save.w2.orbs.push(i); const n = save.w2.orbs.length, done = n === W2_N;
  if (done) { save.coins += ORB_REWARD; if (!save.trails.includes(ORB_TRAIL)) save.trails.push(ORB_TRAIL); }
  persist(); return { n, done };
}

// ---------- uppdragen = Game Center-prestationerna (santasurfer.ach.<id>, se EXPANSION.md) ----------
// p() → [har, behöver]. c = mynt när man hämtar belöningen (orbs_all belönas av samlingen).
const unlockedRivals = () => Object.values(save.rivals).filter((r) => r.beat >= 3).length;
export const MISSIONS = [
  { id: 'w2_enter', ic: '🌌', c: 500, p: () => [Math.min(w2Fin(), 1), 1] },
  { id: 'w2_5', ic: '🧊', c: 1500, p: () => [Math.min(w2Fin(), 5), 5] },
  { id: 'w2_all', ic: '🏔️', c: 8000, p: () => [w2Fin(), W2_N] },
  { id: 'w2_stars', ic: '⭐', c: 15000, p: () => [Object.values(save.w2.stars).filter((x) => x >= 3).length, W2_N] },
  { id: 'orbs_5', ic: '🔮', c: 1500, p: () => [Math.min(save.w2.orbs.length, 5), 5] },
  { id: 'orbs_all', ic: '💎', c: 0, p: () => [save.w2.orbs.length, W2_N] },
  { id: 'ride_giant', ic: '🥶', c: 5000, p: () => [Math.min((save.rivals.frostjatte?.beat) || 0, 3), 3] },
  { id: 'rivals_all', ic: '😈', c: 20000, p: () => [unlockedRivals(), 12] },
  { id: 'gp_win', ic: '🏁', c: 2000, p: () => [Math.min(save.gp.wins, 1), 1] },
  { id: 'dh_gold', ic: '🥇', c: 1500, p: () => [save.feat.dhGold ? 1 : 0, 1] },
  { id: 'streak_7', ic: '🔥', c: 2000, p: () => [Math.min(Math.max(save.streak.best || 0, save.streak.n || 0), 7), 7] },
  { id: 'flip3', ic: '🤸', c: 1000, p: () => [save.feat.flip3 ? 1 : 0, 1] },
  { id: 'level_25', ic: '🎄', c: 5000, p: () => [Math.min(save.level, 25), 25] },
];
// markera nya avklarade uppdrag. Svar: listan med de nya.
export function checkMissions() {
  const nya = [];
  for (const m of MISSIONS) { const [a, b] = m.p(); if (a >= b && !save.ach[m.id]) { save.ach[m.id] = m.c ? 'done' : 'claimed'; nya.push(m); } }
  if (nya.length) persist(); return nya;
}
export function claimMission(id) { const m = MISSIONS.find((x) => x.id === id); if (!m || save.ach[id] !== 'done') return 0; save.ach[id] = 'claimed'; save.coins += m.c; persist(); return m.c; }
export const missionsReady = () => MISSIONS.filter((m) => save.ach[m.id] === 'done').length;

// ---------- händelsen Norrskensveckan (In-App Event i App Store, samma datum): dagligt uppdrag + daglig gåva ----------
export const EVENT = { id: 'norrskensveckan', from: '2026-12-18', to: '2027-01-06' };
const dnum = (d) => Math.round(new Date(d + 'T12:00:00') / 864e5);
export const eventOn = () => { const d = today(); return d >= EVENT.from && d <= EVENT.to; };
export const eventDay = () => dnum(today()) - dnum(EVENT.from) + 1;
export const EVENT_TASKS = [{ k: 'w2race', n: 1 }, { k: 'flips', n: 5 }, { k: 'gifts', n: 40 }, { k: 'win', n: 1 }, { k: 'w2race', n: 2 }, { k: 'tackles', n: 3 }, { k: 'gifts', n: 60 }];
export const EVENT_TASK_C = 1500;
export const eventGiftC = () => 500 * Math.min(Math.max(1, eventDay()), 6);
export function eventState() {
  if (!eventOn()) return null;
  const t0 = today(); if (save.ev.day !== t0) { save.ev.day = t0; save.ev.p = 0; persist(); }
  const task = EVENT_TASKS[(eventDay() - 1) % EVENT_TASKS.length];
  return { day: eventDay(), task, p: Math.min(save.ev.p, task.n), done: save.ev.p >= task.n, claimed: save.ev.claimed === t0, gift: save.ev.gift !== t0 };
}
// efter ett lopp: räkna upp dagens uppdrag. a = { w2race, flips, gifts, win, tackles }. Svar: true när uppdraget just blev klart.
export function eventProgress(a) {
  const s = eventState(); if (!s || s.done) return false;
  save.ev.p += a[s.task.k] || 0; persist();
  return save.ev.p >= s.task.n;
}
export function eventClaimTask() { const s = eventState(); if (!s || !s.done || s.claimed) return 0; save.ev.claimed = today(); save.coins += EVENT_TASK_C; persist(); return EVENT_TASK_C; }
export function eventClaimGift() { const s = eventState(); if (!s || !s.gift) return 0; save.ev.gift = today(); const c = eventGiftC(); save.coins += c; persist(); return c; }
