// Balansprov: en datortomte spelar karriären (bana 1, 2, …), köper uppgraderingar mellan åken och räknar försök.
//   node tools/balance.mjs [antal banor=20] [skicklighet=1]
import { makeTrack } from '../js/track.js';
import { newRider, launch, step, upCost, UPS, MAXUP } from '../js/sim.js';
import { botInput } from '../js/bot.js';
import { finishBonus } from '../js/rules.js';

const MAXL = +(process.argv[2] || 20), SKILL = +(process.argv[3] || 1);
const up = { hill: 0, sled: 0, trail: 0, income: 0 }; let coins = 0, L = 1, tries = 0, total = 0;
const rows = [];
function run(T) {
  const R = newRider(T, up); launch(R, SKILL > 0.8); const ev = [];
  let topV = 0, airs = 0, flips = 0, hits = 0, crashes = 0;
  for (let i = 0; i < 60 * 400 && R.done !== 'stop'; i++) {
    ev.length = 0; step(R, botInput(R, SKILL), 1 / 60, ev);
    topV = Math.max(topV, R.v);
    for (const e of ev) { if (e.t === 'takeoff') airs++; if (e.t === 'hit') hits++; if (e.t === 'crash') crashes++; }
    if (R.done === 'finish' && R.s > T.len + 5) break;
  }
  return { R, topV, airs, hits, crashes };
}
while (L <= MAXL && total < 2000) {
  const T = makeTrack(L); tries++; total++;
  const { R, topV, airs, hits, crashes } = run(T);
  const fin = !!R.done && R.s >= T.len;
  let earned = R.coins + (fin ? finishBonus(L) * R.st.income : 0);
  coins += Math.round(earned);
  if (fin) { rows.push({ L, len: T.len, tries, tid: R.finishT.toFixed(0) + 's', top: Math.round(topV * 3.6) + 'km/h', hopp: airs, volter: R.flips, hinder: hits, krasch: crashes, mynt: Math.round(earned), up: `${up.hill}/${up.sled}/${up.trail || 0}/${up.income}` }); L++; tries = 0; }
  else if (tries > 60) { console.log('fastnade på bana', L, 'kom', Math.round(R.s), 'av', T.len); break; }
  // köp billigaste uppgraderingen så länge det går
  for (;;) { const k = UPS.filter((u) => up[u] < MAXUP).sort((a, b) => upCost(a, up[a]) - upCost(b, up[b]))[0]; if (!k || upCost(k, up[k]) > coins) break; coins -= upCost(k, up[k]); up[k]++; }
  if (!fin && tries === 1) rows.push({ L, len: T.len, tries: 'miss', tid: '', top: Math.round(topV * 3.6) + 'km/h', hopp: airs, volter: R.flips, hinder: hits, krasch: crashes, mynt: Math.round(earned), up: `kom ${Math.round(R.s)} m` });
}
console.table(rows);
console.log('åk totalt', total);
