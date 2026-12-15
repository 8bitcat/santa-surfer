// Balansprov för Pepparkaksbergen (kopia av w2-balance): varje glaciärbana med uppgraderingar som en spelare har där (≈ bana 5+i),
// skicklig och medelbra datortomte, och om norrskenskulan går att ta.  node tools/w2-balance.mjs
import { makeTrack, w3Diff as w2Diff, MOVER } from '../js/track.js';
import { placeOrb } from '../js/orb.js';
import { newRider, launch, step } from '../js/sim.js';
import { botInput } from '../js/bot.js';
const rows = [];
for (let i = 1; i <= 15; i++) {
  const L = w2Diff(i), T = placeOrb(makeTrack(L, { w3: i }), { hill: L - 2, sled: L - 2, trail: L - 3, income: 0 }), orb = T.objs.find((o) => o.orb);
  const kinds = {}; for (const o of T.objs) { const k = o.k === 'obst' ? o.kind : o.k === 'mover' ? o.kind : o.k; kinds[k] = (kinds[k] || 0) + 1; }
  const res = [];
  for (const [skill, lvMul] of [[1, 0.9], [0.8, 0.75]]) {
    const lv = Math.round((L - 1) * lvMul), up = { hill: lv, sled: lv, trail: Math.round(lv * 0.6), income: 0 };
    let fin = 0, orbs = 0; const N = 6;
    for (let k = 0; k < N; k++) {
      const R = newRider(T, up); launch(R, k % 2 === 0); const ev = [];
      for (let j = 0; j < 60 * 400 && R.done !== 'stop'; j++) { ev.length = 0; step(R, botInput(R, skill, Math.random), 1 / 60, ev); for (const e of ev) if (e.t === 'gift' && e.o.orb) orbs++; if (R.done === 'finish' && R.s > T.len + 5) break; }
      if (R.s >= T.len) fin++;
    }
    res.push(`${fin}/${N} mål, kula ${orbs}/${N}`);
  }
  rows.push({ i, L, len: T.len, theme: T.theme, gris: kinds.gris || 0, klubba: kinds.klubba || 0, gele: kinds.gele || 0, hus: kinds.pepparhus || 0, stang: kinds.polkastang || 0, is: T.ice.length, orb: orb ? `s${Math.round(orb.s)} luft ${orb.air.toFixed(1)}` : 'SAKNAS', skicklig: res[0], medel: res[1] });
}
console.table(rows);
