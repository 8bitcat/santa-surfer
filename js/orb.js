// Norrskenskulan: var på glaciärbanan den ska sväva. En provåkare med spelarens uppgraderingar åker banan först
// (samma fysik som spelet, ~10 ms), och kulan läggs på krönet av ett hopp där provåkaren har haft marken under sig
// en bra bit före hoppet – annars svävar man förbi högt över kulan efter ett tidigare stup. Ute vid ena kanten av
// hoppet, så att man måste sikta. Körs innan världen byggs (objektens id räknas om).
import { rng } from './track.js';
import { newRider, launch, step } from './sim.js';
import { botInput } from './bot.js';

export function placeOrb(T, up) {
  const orb = T.objs.find((o) => o.orb); if (!orb) return T;
  const R = newRider(T, up), ev = [], rnd = rng(T.seed + 99), N = Math.ceil(T.len) + 400, ground = new Uint8Array(N);
  launch(R, true);
  let last = 0;
  for (let j = 0; j < 60 * 400 && R.done !== 'stop'; j++) {
    ev.length = 0; step(R, botInput(R, 1, rnd), 1 / 60, ev);
    const s = Math.max(0, Math.round(R.s)); if (!R.air) for (let k = Math.max(0, last); k <= s && k < N; k++) ground[k] = 1; last = s + 1;
    if (R.s > T.len) break;
  }
  const grounded = (a, b) => { for (let s = Math.max(0, Math.round(a)); s < b && s < N; s++) if (!ground[s]) return false; return true; };
  const r = rng(T.seed + 7), side = r() < 0.5 ? -1 : 1, w2 = T.w2 || T.w3 || T.w4 || 1;
  const ok = T.ramps.filter((x) => x.s > T.len * 0.3 && x.s < T.len * 0.92 && grounded(x.s - x.len - 30, x.s - x.len));
  const pick = ok.find((x) => x.big) || ok[ok.length >> 1];
  if (pick) {
    const off = Math.max(0, pick.w / 2 - 0.9 + Math.min(w2, 15) * 0.03);
    Object.assign(orb, { s: pick.s + 1.2, dx: Math.max(-6, Math.min(6, pick.dx + side * off)), air: 1.5 });
  } else {
    // inget hopp passar: på marken ute vid kanten där provåkaren åker, i andra halvan
    let s = Math.round(T.len * 0.75); while (s > T.len * 0.4 && !grounded(s - 20, s + 2)) s -= 5;
    Object.assign(orb, { s, dx: side * 5.8, air: 0.4 });
  }
  T.objs.sort((a, b) => a.s - b.s); T.objs.forEach((o, i) => { o.id = i; });
  return T;
}
