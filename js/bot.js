// Datortomtarna (och balansprovet): styr mot paket, fartplattor och hopp, väjer för hinder och gör volter när det hinns.
import { airLeft, TAU, FLIP } from './sim.js';

export function botInput(R, skill = 1, rnd = Math.random, bias = 0) {
  const T = R.T, O = T.objs;
  let target = 0, best = -1e9, danger = [];
  for (let i = R.oi; i < O.length; i++) {
    const o = O[i]; const d = o.s - R.s; if (d < 1) continue; if (d > 40) break;
    if (R.taken.has(o.id)) continue;
    if (o.k === 'obst') { if (d < 28) danger.push(o); continue; }
    if (o.k === 'gift' && o.air > 1.5 && !R.air) continue;
    const val = (o.k === 'boost' ? 6 : o.k === 'ramp' ? 5 : o.gold ? 8 : 2) * skill - d * 0.08 - Math.abs(o.dx - R.dx) * 0.15 - Math.abs(o.dx - bias) * 0.12;
    if (val > best) { best = val; target = o.dx; }
  }
  if (best < 0) target = bias;
  // väj: välj den sida av hindret som har plats
  for (const o of danger) {
    if (Math.abs(target - o.dx) < o.r + 1.4) {
      const l = o.dx - (o.r + 1.8), r = o.dx + (o.r + 1.8);
      const free = (x) => Math.abs(x) < 6.8 && !danger.some((p) => p !== o && Math.abs(p.dx - x) < p.r + 1.2);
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
