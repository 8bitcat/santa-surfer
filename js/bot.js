// Datortomtarna (och balansprovet): styr mot paket, fartplattor, hopp och portar, väjer för hinder, djur och tåget,
// och gör volter när det hinns.
import { airLeft, TAU, FLIP } from './sim.js';
import { moverPos, trainSpan, MOVER } from './track.js';

export function botInput(R, skill = 1, rnd = Math.random, bias = 0) {
  const T = R.T, O = T.objs;
  let target = 0, best = -1e9; const danger = [];
  for (let i = R.oi; i < O.length; i++) {
    const o = O[i]; const d = o.s - R.s; if (d < 1) continue; if (d > 45) break;
    if (R.taken.has(o.id)) continue;
    if (o.k === 'obst') { if (d < 28) danger.push(o); continue; }
    if (o.k === 'mover') {
      if (d > 34) continue;
      const tA = R.t + d / Math.max(4, R.v);                    // när vi är där
      if (o.kind === 'tag') {
        // tåget: ta hoppet före spåret om det går, annars väj bort från vagnarna
        const sp = trainSpan(o, tA); if (sp && skill > 0.5) danger.push({ dx: (sp[0] + sp[1]) / 2, r: (sp[1] - sp[0]) / 2 + 0.4, wide: true });
      } else for (let j = 0; j < o.n; j++) danger.push({ dx: moverPos(o, tA, j).x, r: MOVER[o.kind].r });
      continue;
    }
    if (o.k === 'gift' && o.air > 1.5 && !R.air) continue;
    const val = (o.k === 'boost' ? 6 : o.k === 'ramp' ? (o.big ? 7 : 5) : o.k === 'gate' ? 4 : o.gold ? 8 : 2) * skill - d * 0.08 - Math.abs(o.dx - R.dx) * 0.15 - Math.abs(o.dx - bias) * 0.12;
    if (val > best) { best = val; target = o.dx; }
  }
  if (best < 0) target = bias;
  // väj: välj den sida av hindret som har plats
  for (const o of danger) {
    if (Math.abs(target - o.dx) < o.r + 1.4) {
      const l = o.dx - (o.r + 1.8), r = o.dx + (o.r + 1.8);
      const free = (x) => Math.abs(x) < (o.wide ? 12 : 6.8) && !danger.some((p) => p !== o && Math.abs(p.dx - x) < p.r + 1.2);
      target = free(l) && (Math.abs(l - R.dx) < Math.abs(r - R.dx) || !free(r)) ? l : r;
    }
  }
  if (skill < 1) target += (rnd() - 0.5) * (1 - skill) * 3;
  const steer = Math.max(-1, Math.min(1, (target - R.dx) / 2.2));
  let flip = 0;
  if (R.air && R.crashT <= 0 && skill > 0.3) {
    const left = airLeft(R), need = (Math.abs(R.goal) - Math.abs(R.rot)) / FLIP;
    const margin = 0.12 + (1 - skill) * 0.25;
    if (left - need > TAU / FLIP + margin) flip = R.dir || 1;
  }
  return { steer, flip };
}
