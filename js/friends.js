// Vänner, inbjudningar, julklappar och brevlåda mot santasurfer.8bitcat.io (kontraktet: server/API.md).
// Samma form som Knuffrakans js/vanner.js (2026-12-11), utan vänstreak och fordon. Ingen UI här – bara modulen.
// Spelaren identifieras av en hemlig nyckel som bara finns i telefonen/webbläsaren; servern ger en vänkod på 6 tecken.
// Allt sparas i localStorage med prefixet «santasurfer.» (alla 8bitcat-spel delar samma localStorage).
// Allt här tål att servern inte svarar: spelet fungerar som vanligt offline (anropen ger null, V.online = false).
//
// Servern: https://santasurfer.8bitcat.io, eller ?api=<adress> i sidans adress (bara för prov).

export const SERVER = (() => {
  try { const a = new URLSearchParams(location.search).get('api'); if (a && /^https?:\/\//.test(a)) return a.replace(/\/$/, ''); } catch { /* ingen location */ }
  return 'https://santasurfer.8bitcat.io';
})();
// code = min vänkod · friends = [{kod, namn, inne, rum, bana}] · mail = väntande brev [{id, typ:'mynt', belopp, coins, fran, namn, varfor}]
// online = senaste anropet nådde servern · error = senaste felet (serverns «fel» eller INGEN KONTAKT) · status = HTTP-status
export const V = { code: null, friends: [], mail: [], online: false, error: '', status: 0, fetched: 0 };
let nameFn = () => 'Tomte', roomFn = () => null, levelFn = () => null, beatT = null, visListen = false;

const P = 'santasurfer.';
const load = (k) => { try { return localStorage.getItem(P + k); } catch { return null; } };
const store = (k, v) => { try { if (v == null) localStorage.removeItem(P + k); else localStorage.setItem(P + k, String(v)); } catch { /* privat läge */ } };
const asFn = (v) => (typeof v === 'function' ? v : () => v);
const cleanCode = (k) => String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function secret() {
  let h = load('friendSecret');
  if (!/^[0-9a-f]{32}$/.test(h || '')) {
    const b = new Uint8Array(16);
    if (globalThis.crypto?.getRandomValues) crypto.getRandomValues(b); else b.forEach((_, i) => { b[i] = (Math.random() * 256) | 0; });
    h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    store('friendSecret', h);
  }
  return h;
}
async function api(path, body = {}, timeout = 8000) {
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null, to = ac && setTimeout(() => ac.abort(), timeout);
  try {
    const r = await fetch(SERVER + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hemlig: secret(), ...body }), signal: ac?.signal });
    const j = await r.json().catch(() => ({}));
    V.online = true; V.status = r.status;
    if (!r.ok || j.ok === false) { V.error = String(j.fel || r.status); return null; }
    V.error = '';
    return j;
  } catch { V.online = false; V.status = 0; V.error = 'INGEN KONTAKT MED SERVERN'; return null; } finally { if (to) clearTimeout(to); }
}

// Värvning: länken ?van=<kod> (inviteLink) sparas tills spelaren registreras första gången
export function saveRecruiter(code) {
  code = cleanCode(code);
  if (/^[A-Z2-9]{6}$/.test(code) && !load('friendCode')) store('recruitedBy', code);
}
try { const p = new URLSearchParams(location.search); if (p.get('van')) saveRecruiter(p.get('van')); } catch { /* ok */ }

// start: registrera (namnet följer spelets namn), hämta vänner och brevlåda, hjärtslag var 60:e s när sidan syns.
// opts: { name, room?, level? } – värden eller funktioner (name() → spelarens namn, room() → rumskod|null,
// level() → banans namn|null). Svarar med vänkoden, eller null offline.
export async function startFriends(opts = {}) {
  if (opts.name != null) nameFn = asFn(opts.name);
  if (opts.room != null) roomFn = asFn(opts.room);
  if (opts.level != null) levelFn = asFn(opts.level);
  V.code = load('friendCode') || null;
  const recruiter = !V.code ? load('recruitedBy') || undefined : undefined;
  const j = await api('/registrera', { namn: nameFn(), vervadAv: recruiter });
  if (j?.kod) { V.code = j.kod; store('friendCode', j.kod); store('recruitedBy', null); }
  if (!V.code) return null;
  await Promise.all([list(), mailbox()]);
  heartbeat();
  clearInterval(beatT);
  beatT = setInterval(() => { if (typeof document === 'undefined' || !document.hidden) heartbeat(); }, 60000);
  if (!visListen && typeof document !== 'undefined') {
    visListen = true;
    document.addEventListener('visibilitychange', () => { if (!document.hidden && V.code) { heartbeat(); list(); mailbox(); } });
  }
  return V.code;
}
// spelaren bytte namn i spelet
export const rename = () => api('/registrera', { namn: nameFn() });
// «jag är inne» – rum och bana följer med, så vänner ser var man är (och första gången efter 30 min får vännerna en notis)
export const heartbeat = () => (V.code ? api('/inne', { rum: roomFn() || undefined, bana: levelFn() || undefined }) : Promise.resolve(null));
export async function list() { const j = await api('/van/lista'); if (j) V.friends = j.vanner || []; return V.friends; }
// lägg till en vän med vänkoden → {kod, namn} eller null (V.error säger varför)
export async function addFriend(code) {
  code = cleanCode(code);
  if (code && code === V.code) { V.error = 'DET ÄR DIN EGEN KOD'; return null; }
  const j = await api('/van/lagg-till', { kod: code });
  if (j) await list();
  return j?.van || null;
}
export async function removeFriend(code) { const j = await api('/van/ta-bort', { kod: cleanCode(code) }); if (j) await list(); return !!j; }
// bjud vänner (vänkoder) till rummet (fyra bokstäver); levelName = banans namn i notisen → antal som fick inbjudan
export async function invite(codes, room, levelName) {
  const j = await api('/bjud', { till: (codes || []).map(cleanCode), rum: cleanCode(room), bana: levelName || undefined });
  return j ? j.skickade : null;
}
// julklapp: 100 mynt till vännen, en per vän och dag → true/false
export async function gift(code) { return !!(await api('/present', { till: cleanCode(code) })); }
// brevlådan: julklappar (100 mynt) och värvningsmynt (500). Anroparen ger dem till spelaren med takeMail().
// Varje brev får också `coins` (= belopp när typ är 'mynt'), så att spelet kan summera m.coins.
export async function mailbox() {
  const j = await api('/brevlada');
  if (j?.saker?.length) V.mail.push(...j.saker.map((s) => ({ ...s, coins: s.typ === 'mynt' ? s.belopp | 0 : 0 })));
  V.fetched = Date.now();
  return V.mail;
}
export const takeMail = () => V.mail.splice(0);
// spelarens första vunna lopp (värvningsbelöningen till den som bjöd in); servern bryr sig bara om första gången
export const firstWin = () => api('/forsta-vinst');
// telefonens APNs-token; tom token = stäng av notiserna (servern glömmer alla telefoner för spelaren)
export const pushToken = (token, lang = 'sv') => api('/token', { token: token || '', lang });
export const friend = (code) => V.friends.find((v) => v.kod === code);
// länk som öppnar rummet (appen via ?rum=, annars webbspelet) och lägger till avsändaren som vän / värvar
export const inviteLink = (room) => `https://8bitcat.github.io/santa-surfer/?${room ? 'rum=' + encodeURIComponent(cleanCode(room)) + '&' : ''}van=${V.code || ''}`;
// s2: spökåk – ditt bästa lopp på en bana till servern, och den vän som ligger närmast före dig (eller snabbast)
export const spokSpara = (bana, tid, data) => (V.code ? api('/spok/spara', { bana, tid, data }, 10000) : Promise.resolve(null));
export const spokHamta = (bana, min = 0) => (V.code ? api('/spok/hamta', { bana, min }, 4000) : Promise.resolve(null));
// s7 Veckoligan: veckans poäng upp till servern, vännernas poäng ner (API.md «Veckoligan»)
export const ligaSpara = (vecka, poang, div) => (V.code ? api('/liga/spara', { vecka, poang, div }, 6000) : Promise.resolve(null));
export const ligaHamta = (vecka) => (V.code ? api('/liga/hamta', { vecka }, 5000) : Promise.resolve(null));
