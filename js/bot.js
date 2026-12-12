// Datortomtarna och rivalerna (och balansprovet): styr mot paket, fartplattor, hopp och portar, väjer för hinder, djur
// och tåget, och gör volter när det hinns. P = personligheten (cast.js): aggressiva söker upp andra åkare för att tackla,
// blockerare lägger sig framför den som kommer bakifrån. others = alla åkares R (för aggro/block).
import { airLeft, TAU, FLIP } from './sim.js';
import { moverPos, trainSpan, MOVER } from './track.js';

const P0 = { gifts: 1, ramps: 1, flips: 1, aggro: 0.35, block: 0 };
export function botInput(R, skill = 1, rnd = Math.random, bias = 0, P = P0, others = null) {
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
    const base = o.k === 'boost' ? 6 : o.k === 'ramp' ? (o.big ? 7 : 5) * (P.ramps ?? 1) : o.k === 'gate' ? 4 : (o.gold ? 8 : 2) * (P.gifts ?? 1);
    // störtloppet: närmaste port går före allt annat
    const val = T.dh && o.k === 'gate' ? 40 * skill - d * 0.6 : base * skill - d * 0.08 - Math.abs(o.dx - R.dx) * 0.15 - Math.abs(o.dx - bias) * 0.12;
    if (val > best) { best = val; target = o.dx; }
  }
  // personligheten: sök upp någon att tackla, eller blockera den som kommer bakifrån
  if (others && !R.air && R.crashT <= 0) for (const X of others) {
    if (X === R || X.air || X.crashT > 0 || X.done) continue;
    const ds = X.s - R.s, dd = X.dx - R.dx;
    if ((P.aggro ?? 0) > 0.2 && !T.dh && ds > -3 && ds < 12 && Math.abs(dd) < 7) {
      const val = 6 * P.aggro * skill - Math.abs(ds) * 0.25 - Math.abs(dd) * 0.2;
      if (val > best) { best = val; target = X.dx - Math.sign(dd || 1) * 1.6; }   // lägg dig bredvid, inte rakt på
    }
    if (P.block && ds < -1.5 && ds > -14 && Math.abs(dd) < 6) {
      const val = 5 * P.block - Math.abs(ds) * 0.15;
      if (val > best) { best = val; target = X.dx; }
    }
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
  const fl = P.flips ?? 1;
  if (R.air && R.crashT <= 0 && skill > 0.3 && fl > 0.2) {
    const left = airLeft(R), need = (Math.abs(R.goal) - Math.abs(R.rot)) / FLIP;
    const margin = 0.12 + (1 - skill) * 0.25 + Math.max(0, 1 - fl) * 0.35;
    if (left - need > TAU / FLIP + margin) flip = R.dir || 1;
  }
  return { steer, flip };
}

// ska åkaren R tackla nu? Svar: -1/1 (åt vilket håll) eller 0. Smarta åkare väntar tills offret har ett hinder på sidan.
export function wantTackle(R, others, P, skill, rnd, dt) {
  if (R.tackleCD > 0 || R.crashT > 0 || R.air) return 0;
  const ag = P.aggro ?? 0.35; if (ag <= 0) return 0;
  for (const X of others) {
    if (X === R || X.air || X.crashT > 0 || X.done === 'stop') continue;
    const ds = Math.abs(X.s - R.s), dd = X.dx - R.dx;
    if (ds > 1.5 || Math.abs(dd) > 3.4 || Math.abs(dd) < 0.5) continue;
    if ((X.mass || 1) > (R.mass || 1) * 1.4) continue;               // ingen idé att tackla snögubben
    const dir = Math.sign(dd); let rate = (0.4 + 2.2 * ag) * skill;
    if (ag > 0.4 && obstacleBeside(X, dir)) rate *= 5;              // smart: knuffa in den i något
    else if (ag > 0.6 && skill > 0.9) rate *= 0.35;                // de smarta väntar på ett bättre läge
    if (rnd() < rate * dt) return dir;
  }
  return 0;
}
// finns det ett hinder framför X åt sidan dir (dit X skulle glida om den tacklades)?
export function obstacleBeside(X, dir) {
  const O = X.T.objs;
  for (let i = X.oi; i < O.length; i++) {
    const o = O[i], d = o.s - X.s; if (d < 3) continue; if (d > 22) break;
    if (o.k !== 'obst' || X.taken.has(o.id)) continue;
    const off = (o.dx - X.dx) * dir; if (off > 0.8 && off < 6.5) return true;
  }
  return false;
}
