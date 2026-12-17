// s4 Renstallet: renarna man samlar, matar med renlav och sätter i spannet. Ren JS utan three, så att provet kan köra den i node.
//   • Renlav (🌿) ligger på några ställen i varje bana (main.js märker några paket som lav) och läggs i stallet efter loppet.
//   • En ren blir din när du når banan i `at` (Blixten från start). Mata den med renlav för att höja nivån (1–5).
//   • Spannet: högst tre renar. Varje nivå hos renarna i spannet ger +1 km/h när tomten lämnar hoppkanten (högst +15).
//   • Stjärnan lyser upp nattbanorna (Norrskensglaciären) när hon är med i spannet.
// Namnet Rudolf används inte (varumärke). Nattljuset heter Stjärnan.
export const RENAR = [
  { id: 'blixt', color: 0x8a5a3a, level: 1 },
  { id: 'kanel', color: 0xc07a3e, level: 4 },
  { id: 'stjarna', color: 0xe0cba4, level: 6, light: true },
  { id: 'snoboll', color: 0xf4f1ea, level: 9 },
  { id: 'tufsen', color: 0x5b3b28, level: 12 },
  { id: 'norrsken', color: 0x9ad8ff, w2: 5 },
];
export const STALL_FROM = 2, TEAM_MAX = 3, REN_MAX = 5;
export const feedCost = (lv) => 6 * lv;                          // renlav till nästa nivå: 6, 12, 18, 24 (60 för en ren på 5)
export const lichenPer = (len) => 2 + Math.min(4, Math.floor(len / 900));   // renlav per bana: 2 på de kortaste, högst 6

export function stallOf(save) {
  const s = (save.stall ||= {});
  if (typeof s.lichen !== 'number') s.lichen = 0;
  if (!s.rens || typeof s.rens !== 'object') s.rens = {};
  if (!Array.isArray(s.team)) s.team = [];
  return s;
}
// renen har blivit din (banan nådd)
export const renOpen = (save, r) => (r.w2 ? (save.w2?.level || 1) > r.w2 || (save.w2?.stars?.[r.w2] || 0) >= 1 : (save.level || 1) >= r.level);
// nya renar som just blev ens: läggs i stallet på nivå 1 och i spannet om det finns plats. Svar: listan med de nya.
export function claimRens(save) {
  const s = stallOf(save), nya = [];
  if ((save.level || 1) < STALL_FROM) return nya;
  for (const r of RENAR) if (!s.rens[r.id] && renOpen(save, r)) { s.rens[r.id] = 1; nya.push(r); if (s.team.length < TEAM_MAX) s.team.push(r.id); }
  return nya;
}
export function feed(save, id) {
  const s = stallOf(save), lv = s.rens[id] || 0, c = feedCost(lv);
  if (!lv || lv >= REN_MAX || s.lichen < c) return false;
  s.lichen -= c; s.rens[id] = lv + 1; return true;
}
export function toggleTeam(save, id) {
  const s = stallOf(save); if (!s.rens[id]) return false;
  const i = s.team.indexOf(id);
  if (i >= 0) { s.team.splice(i, 1); return true; }
  if (s.team.length >= TEAM_MAX) return false;
  s.team.push(id); return true;
}
export const teamBonus = (save) => { const s = stallOf(save); return s.team.reduce((a, id) => a + (s.rens[id] || 0), 0); };   // km/h i starten
export const hasLight = (save) => stallOf(save).team.some((id) => RENAR.find((r) => r.id === id)?.light);
// något att göra i stallet: en ren som går att mata eller en ny ren som inte är sedd
export const stallReady = (save) => { const s = stallOf(save); return (save.level || 1) >= STALL_FROM && (Object.entries(s.rens).some(([, lv]) => lv < REN_MAX && s.lichen >= feedCost(lv)) || RENAR.some((r) => (s.rens[r.id] || renOpen(save, r)) && !(s.seen || []).includes(r.id))); };
