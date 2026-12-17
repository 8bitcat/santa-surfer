// s7 Veckoligan: grupper om 20 som samlar poäng i alla lopp under veckan (måndag–måndag, UTC).
// Gruppen = du + vänner som åkt den här veckan (upp till 8, från servern) + datortomtar som räknas fram ur veckan och
// ett eget frö, så att gruppen är densamma varje gång du öppnar den. Topp 5 går upp en division, de sista 5 går ner.
// Bara logik här – ingen DOM. main.js ritar rutan och skickar poängen till servern.

export const DIVS = ['brons', 'silver', 'guld', 'norrsken'];
export const DIV_ICON = ['🥉', '🥈', '🥇', '🌌'];
export const SIZE = 20, UP = 5, DOWN = 5, FRIENDS_MAX = 8;
const BASE = [450, 700, 1000, 1400];                 // en vanlig datortomtes veckopoäng per division (spridning 0,15–1,85×)
const REWARD = [500, 300, 300, 200, 200];            // mynt för plats 1–5; plats 6–15 får 80, resten 40 (× divisionen)
const DAY = 864e5, WEEK = 7 * DAY;

// ISO-vecka i UTC: «2026-W51». Veckan börjar måndag 00:00 UTC.
export function weekStart(now = Date.now()) { const d = new Date(now); const wd = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - wd * DAY; }
export function weekKey(now = Date.now()) {
  const d = new Date(weekStart(now) + 3 * DAY), y = d.getUTCFullYear();   // torsdagen avgör året
  const w = Math.floor((d - Date.UTC(y, 0, 1)) / WEEK) + 1;
  return `${y}-W${String(w).padStart(2, '0')}`;
}
export const weekEnd = (now = Date.now()) => weekStart(now) + WEEK;
export const prevWeekKey = (now = Date.now()) => weekKey(weekStart(now) - DAY);

const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// datortomtarnas namn: ser ut som namn spelare skriver (förnamn, ibland med siffror eller ett tillägg)
const NAMES = ['Alva', 'Leo', 'Maja', 'Noah', 'Ella', 'Liam', 'Saga', 'Hugo', 'Mila', 'Oskar', 'Emma', 'Lucas', 'Nora', 'Elias', 'Lea', 'Theo',
  'Ida', 'Axel', 'Sofia', 'Finn', 'Mia', 'Jonas', 'Lina', 'Max', 'Anna', 'Ben', 'Zoe', 'Emil', 'Nina', 'Sam', 'Juno', 'Milo', 'Freja', 'Otto',
  'Lou', 'Tim', 'Iris', 'Kai', 'Elin', 'Vera', 'Sixten', 'Tove', 'Malte', 'Ronja', 'Nils', 'Ebba', 'Arvid', 'Klara', 'Aron', 'Wilma'];
const TAILS = ['', '', '', '', '7', '12', '99', '_x', ' 🎅', ' ❄️', 'X', '2010', ' 🦌'];

export function ligaOf(save) {
  const l = (save.liga ||= {});
  l.wk ||= ''; l.pts ||= 0; l.div ||= 0; l.races ||= 0; l.fr ||= []; l.best ||= 0;
  if (!l.seed) l.seed = (Math.random() * 2 ** 31) >>> 0;
  return l;
}

// datortomtarna i gruppen, med poäng vid tiden `now` (växer under veckan, dag för dag, olika för varje tomte).
// Gruppen bildas när du går med (l.join): tomtarna börjar då på 0 och deras mål krymper med den del av veckan som är kvar,
// så den som börjar en torsdag inte ligger sist bakom tomtar som åkt sedan måndag.
export function bots(l, wk, n, now = Date.now(), endOfWeek = false) {
  const r = rng(hash(`${wk}:${l.div}:${l.seed}`)), start = weekStart(now), end = start + WEEK;
  const join = l.join >= start && l.join < end ? Math.min(l.join, end - 0.15 * WEEK) : start, span = end - join;
  const frac = endOfWeek ? 1 : Math.min(1, Math.max(0, (now - join) / span)), scale = span / WEEK;
  const used = new Set(), out = [];
  for (let i = 0; i < n; i++) {
    let nm; do { nm = NAMES[Math.floor(r() * NAMES.length)]; } while (used.has(nm) && used.size < NAMES.length); used.add(nm);
    const name = nm + TAILS[Math.floor(r() * TAILS.length)], target = BASE[l.div] * (0.15 + 1.7 * r()) * scale;
    const w = Array.from({ length: 7 }, () => r() ** 2), sw = w.reduce((a, b) => a + b, 0) || 1, early = r() * 0.5;   // vilka dagar tomten åker
    const day = Math.min(6, Math.floor(frac * 7)), inDay = Math.min(1, Math.max(0, (frac * 7 - day - 0.33 - early * 0.3) / 0.55));   // åker mest 08–21
    let done = 0; for (let d = 0; d < day; d++) done += w[d]; done += w[day] * inDay;
    out.push({ kind: 'bot', name, pts: Math.round(target * done / sw) });
  }
  return out;
}

// hela gruppen sorterad: [{kind:'me'|'friend'|'bot', name, pts}]
export function group(l, myName, now = Date.now(), endOfWeek = false, wk = weekKey(now), mePts = l.pts, friends = l.fr) {
  const fr = (friends || []).slice().sort((a, b) => b.poang - a.poang).slice(0, FRIENDS_MAX).map((f) => ({ kind: 'friend', name: f.namn, pts: f.poang, kod: f.kod }));
  const all = [{ kind: 'me', name: myName, pts: mePts }, ...fr, ...bots(l, wk, SIZE - 1 - fr.length, now, endOfWeek)];
  return all.sort((a, b) => b.pts - a.pts || (a.kind === 'me' ? -1 : b.kind === 'me' ? 1 : 0));   // lika poäng: du först
}
export const rankOf = (g) => g.findIndex((x) => x.kind === 'me') + 1;
export const zone = (rank, div) => (rank <= UP && div < DIVS.length - 1 ? 'up' : rank > SIZE - DOWN && div > 0 ? 'down' : '');   // CSS-klassen blir z-up / z-down
export const reward = (rank, div) => Math.round((REWARD[rank - 1] || (rank <= 15 ? 80 : 40)) * (1 + div * 0.5));

// poäng för ett lopp: mål 20 (8 utan mål), placering, volter, och lägenas egna mått
export function racePoints({ fin, place, n, flips = 0, lav = 0, jr = 0, dh = 0, park = 0 }) {
  let p = fin ? 20 : 8;
  if (fin && n > 1) p += [30, 20, 12, 6][place - 1] || 0;
  p += Math.min(10, flips);
  if (lav) p += Math.min(30, Math.floor(lav / 150));
  if (jr) p += jr * 3;
  if (dh) p += dh * 5;
  if (park) p += Math.min(40, Math.floor(park / 150));   // s8 Trickparken
  return p;
}
export function addPoints(l, p, now = Date.now()) { l.pts += p; l.races++; l.t = now; return l.pts; }

// ny vecka? Räkna fram förra veckans slutplats, flytta upp/ner och ge mynt. `prevFriends` = vännernas slutpoäng
// (från servern), annars det som sparades senast. Returnerar resultatet (eller null om inget att visa).
export function rollover(save, myName, now = Date.now(), prevFriends = null) {
  const l = ligaOf(save), wk = weekKey(now);
  if (l.wk === wk) return null;
  let res = null;
  if (l.wk && l.pts > 0) {
    const last = l.wk, at = l.join && weekKey(l.join) === last ? l.join : weekStart(now) - WEEK + 1;   // en tid i den veckan (tomtarnas frö är veckans namn)
    const g = group(l, myName, at, true, last, l.pts, prevFriends || l.fr);
    const rank = rankOf(g), z = zone(rank, l.div), from = l.div, coins = reward(rank, from);
    l.div = Math.max(0, Math.min(DIVS.length - 1, from + (z === 'up' ? 1 : z === 'down' ? -1 : 0)));
    res = { wk: last, rank, pts: l.pts, from, to: l.div, coins, seen: false };
    l.best = Math.max(l.best || 0, l.div);
    save.coins = (save.coins || 0) + coins;
  }
  l.last = res || l.last || null; l.wk = wk; l.pts = 0; l.races = 0; l.fr = []; l.sent = 0; l.join = now;
  return res;
}
