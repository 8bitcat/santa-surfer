// Fysiken för en åkare (spelaren, datortomtarna och balansprovet använder samma kod). Ren JS utan three.
import { groundY, slopeAt, bankSlope, bankF, EDGE, onIce, onMogul, moverPos, trainSpan, MOVER } from './track.js';

export const G = 9.8, TAU = Math.PI * 2, FLIP = 7.2; // volt: radianer per sekund
export const SPIN = 8.4, GRAB_MIN = 0.3;             // s8: skruv (varv runt höjdled) och grepp (minst så många sekunder)

export const UPS = ['hill', 'sled', 'trail', 'income'];
export const MAXUP = 25;
// Balansrundan 23 dec: över nivå STEEP_FROM växer priset fortare (gånger STEEP per nivå) för den som börjar spela nu, så att allt
// räcker i ungefär tre veckor i stället för en och en halv. Nivå 1–15 kostar som förut. Den som redan spelar behåller sina gamla
// priser på alla nivåer (save.eko = 1, save.js).
export const STEEP_FROM = 14, STEEP = 1.2;
let steep = true;
export const setUpCurve = (ny) => { steep = ny; };
export function upCost(kind, lvl) { return Math.round({ hill: 34, sled: 50, trail: 42, income: 66 }[kind] * Math.pow(1.38, lvl) * (steep && lvl > STEEP_FROM ? Math.pow(STEEP, lvl - STEEP_FROM) : 1)); }
export function stats(up) {
  return {
    launch: 13 + 3.2 * up.hill,                 // m/s när man lämnar startbackens kant
    mu: 0.075 * Math.pow(0.93, up.sled),          // friktion
    drag: 0.0042 * Math.pow(0.935, up.sled),      // luftmotstånd (styr toppfarten)
    income: 1 + 0.5 * up.income,                 // gånger mynt
    glide: 1 - 0.016 * (up.trail || 0),          // glittersläpet: tyngdkraften när man sjunker i luften (svävar längre)
    airDrag: 0.6 * (1 - 0.012 * (up.trail || 0)),
  };
}

export function newRider(T, up) {
  return { T, st: stats(up), s: 0, dx: 0, y: groundY(T, 0, 0), vy: 0, v: 0, vx: 0, air: false, airT: 0, rot: 0, goal: 0, dir: 0,
    spin: 0, sgoal: 0, sdir: 0, grab: false, grabT: 0, spins: 0, grabs: 0, trickPts: 0, combo: 0,
    crashT: 0, boostT: 0, stillT: 0, coins: 0, flips: 0, done: null, oi: 0, t: 0, finishT: 0, taken: new Set(),
    drift: 0, tackleT: 0, tackleCD: 0, tackles: 0, gates: 0, bumpT: 0,
    mass: 1, pushBy: null, pushT: 0, smart: 0, pen: 0, miss: 0, magnet: 0, shield: 0, iceMul: 1,
    cu: 1 };   // cu: Grand Snow Prix – toppfarten gånger cu (sist i fältet får mest)
}
// startbacken: tomten lämnar hoppkanten (LIP m över marken) i luften. Perfekt hopp (tryck vid kanten) ger mer fart och höjd.
export const LIP = 0.9, towerH = (lvl) => 5 + 2 * lvl;
export function launch(R, perfect = false) {
  R.v = R.st.launch * (perfect ? 1.12 : 1); R.t = 0; R.s = 0;
  R.air = true; R.y = groundY(R.T, 0, R.dx) + LIP; R.vy = R.v * (perfect ? 0.3 : 0.2); R.airT = 0; R.rot = 0; R.goal = 0; R.dir = 0;
}
function knock(R, v, crash, vx, ev, e) {
  if (R.shield > 0) { R.shield--; R.v *= 0.92; ev.push({ t: 'shield', o: e.o }); return; }   // skölden tar smällen
  R.v *= v; R.crashT = Math.max(R.crashT, crash); R.vx = vx; R.tackleT = 0; ev.push(e);
  // smart tackling: åkaren knuffades nyss in i det här av någon annan
  if (R.pushT > 0 && R.pushBy) { ev.push({ t: 'smart', by: R.pushBy, o: e.o }); R.pushBy.smart++; R.pushT = 0; R.pushBy = null; }
}

// inp: { steer: -1..1, flip: -1|0|1, tackle: -1|0|1, spin: -1|0|1, grab: bool }. ev: lista som får händelser
// ({t:'gift'|'hit'|'boost'|'land'|'crash'|'flip'|'air'|'takeoff'|'finish'|'stop'|'gate'|'dash'|'bump', ...})
export function step(R, inp, dt, ev) {
  const T = R.T, st = R.st;
  if (R.done === 'stop') return;
  R.t += dt;
  const crashed = R.crashT > 0; if (crashed) R.crashT -= dt;
  const ice = onIce(T, R.s), mog = onMogul(T, R.s);
  // sidled: släden glider efter (sladdar), mer på is
  const steer = crashed ? 0 : (inp.steer || 0);
  const latMax = 7 + R.v * 0.2;
  const target = steer * latMax - (R.air ? 0 : bankSlope(R.dx) * bankF(T, R.s) * 7);
  if (R.tackleT > 0) R.tackleT -= dt; if (R.tackleCD > 0) R.tackleCD -= dt; if (R.pushT > 0) R.pushT -= dt;
  if (inp.tackle && R.tackleCD <= 0 && !crashed) { R.tackleT = 0.4; R.tackleCD = 1.4; R.vx = inp.tackle * 12; ev.push({ t: 'dash', dir: inp.tackle }); }
  const grip = (R.air ? 3 : ice ? 2.2 : 4.5) * (R.tackleT > 0 ? 0.25 : 1) * (crashed ? 0.4 : 1);   // vält: glider iväg åt sidan
  R.vx += (target - R.vx) * Math.min(1, dt * grip);
  R.dx += R.vx * dt;
  if (Math.abs(R.dx) > EDGE) { R.dx = Math.sign(R.dx) * EDGE; R.vx = 0; }
  const dWant = R.air || crashed ? 0 : steer * Math.min(1, R.v / 22) * (ice ? 0.8 : 0.5);
  R.drift += (dWant - R.drift) * Math.min(1, dt * (ice ? 2.5 : 4.5));
  // framåt
  const sl = slopeAt(T, R.s);
  let a;
  if (!R.air) {
    const c = 1 / Math.sqrt(1 + sl * sl), sn = sl * c;
    const mu = st.mu * (ice ? 0.2 * R.iceMul : 1) + 0.04 * Math.abs(bankSlope(R.dx) * bankF(T, R.s)) + (mog ? 0.022 : 0);
    a = -G * sn - mu * G * c - st.drag * R.v * R.v / (R.cu * R.cu);
    if (R.v > 8) a -= Math.abs(R.drift) * 0.9;           // sladden kostar lite fart
  } else a = -st.drag * st.airDrag * R.v * R.v / (R.cu * R.cu);
  if (R.boostT > 0) { a += 7; R.boostT -= dt; }
  if (R.done === 'finish') a -= 3;                     // bromsar in efter målet
  R.v = Math.max(0, R.v + a * dt);
  const s0 = R.s; R.s += R.v * dt;
  // höjd: följ marken, eller flyg om marken faller bort fortare än en kastbana (aldrig på pucklarna)
  const gy = groundY(T, R.s, R.dx);
  if (R.air) {
    R.vy -= G * (R.vy < 0 ? st.glide : 1) * dt; R.y += R.vy * dt; R.airT += dt;
    if (!crashed && inp.flip) {
      if (!R.dir) R.dir = inp.flip;
      R.rot += R.dir * FLIP * dt;
      R.goal = R.dir * Math.ceil(Math.abs(R.rot) / TAU - 0.03) * TAU;
    } else if (R.dir && Math.abs(R.rot) < Math.abs(R.goal)) {
      R.rot += R.dir * FLIP * dt; if (Math.abs(R.rot) > Math.abs(R.goal)) R.rot = R.goal;
    }
    // s8: skruv (svep hårt åt sidan) och grepp (ett finger till). Skruven gör färdigt sitt varv själv, som volten.
    if (!crashed && inp.spin) {
      if (!R.sdir) R.sdir = inp.spin;
      R.spin += R.sdir * SPIN * dt;
      R.sgoal = R.sdir * Math.ceil(Math.abs(R.spin) / TAU - 0.03) * TAU;
    } else if (R.sdir && Math.abs(R.spin) < Math.abs(R.sgoal)) {
      R.spin += R.sdir * SPIN * dt; if (Math.abs(R.spin) > Math.abs(R.sgoal)) R.spin = R.sgoal;
    }
    R.grab = !crashed && !!inp.grab; if (R.grab) R.grabT += dt;
    if (R.y <= gy) land(R, gy, ev);
  } else {
    const yb = R.y + R.vy * dt - 0.5 * G * dt * dt;
    if (gy < yb - 0.05 && R.v > 6 && !mog) { R.air = true; R.y = yb; R.vy -= G * dt; R.airT = 0; R.rot = 0; R.goal = 0; R.dir = 0; R.spin = 0; R.sgoal = 0; R.sdir = 0; R.grabT = 0; R.grab = false; ev.push({ t: 'takeoff' }); }
    else {
      const vy = (gy - R.y) / dt;
      if (mog && R.vy > 1.5 && vy < 0 && R.bumpT <= 0) { ev.push({ t: 'bump' }); R.bumpT = 0.25; }
      R.vy = vy; R.y = gy; if (R.vy > 0 && R.vy > R.v * 0.7) R.vy = R.v * 0.7;
    }
  }
  if (R.bumpT > 0) R.bumpT -= dt;
  // föremål som passerades den här bildrutan
  const O = T.objs;
  while (R.oi < O.length && O[R.oi].s < s0 - 4) R.oi++;
  for (let i = R.oi; i < O.length && O[i].s <= R.s + 2; i++) {
    const o = O[i]; if (R.taken.has(o.id)) continue;
    if (o.k === 'gift') {
      if (o.s > R.s || o.s < s0 - 0.6) continue;
      const gyo = groundY(T, o.s, o.dx) + o.air + 0.5;
      if (Math.abs(R.dx - o.dx) < 1.5 + R.magnet && Math.abs(R.y + 0.6 - gyo) < 1.9 + R.magnet * 0.5) { R.taken.add(o.id); const c = o.v * st.income; R.coins += c; ev.push({ t: 'gift', o, c }); }
    } else if (o.k === 'obst') {
      if (o.s > R.s || o.s < s0 - 0.6) continue;
      if (Math.abs(R.dx - o.dx) < o.r + 0.55 && R.y - groundY(T, o.s, o.dx) < o.hgt) {
        R.taken.add(o.id); knock(R, 0.55, 0.5, Math.sign(R.dx - o.dx || 1) * 4, ev, { t: 'hit', o });
      }
    } else if (o.k === 'boost') {
      if (R.air || R.s < o.s || s0 > o.s + o.len) continue;
      if (Math.abs(R.dx - o.dx) < 1.9) { R.taken.add(o.id); R.boostT = 1.2; R.v += 3; ev.push({ t: 'boost', o }); }
    } else if (o.k === 'gate') {
      if (o.s > R.s || o.s < s0) continue;
      R.taken.add(o.id);
      if (Math.abs(R.dx - o.dx) < o.w / 2) { R.gates++; const c = o.v * st.income; R.coins += c; ev.push({ t: 'gate', o, c }); }
      else if (T.dh) { R.pen += 1.5; R.miss++; ev.push({ t: 'gateMiss', o }); }   // störtloppet: missad port = +1,5 s
    } else if (o.k === 'mover') {
      const M = MOVER[o.kind];
      if (o.kind === 'tag') {
        if (o.s > R.s || o.s < s0 - 0.6) continue;
        const sp = trainSpan(o, R.t);
        if (sp && R.dx > sp[0] - 0.7 && R.dx < sp[1] + 0.7 && R.y - groundY(T, o.s, R.dx) < M.hgt) { R.taken.add(o.id); knock(R, 0.35, 1.1, Math.sign(R.dx - (sp[0] + sp[1]) / 2 || 1) * 6, ev, { t: 'hit', o, train: true }); }
        continue;
      }
      for (let j = 0; j < o.n; j++) {
        const sj = o.s + o.ds[j]; if (sj > R.s || sj < s0 - 0.6) continue;
        const x = moverPos(o, R.t, j).x;
        if (Math.abs(R.dx - x) < M.r + 0.55 && R.y - groundY(T, sj, x) < M.hgt) { R.taken.add(o.id); knock(R, o.kind === 'snoboll' ? 0.5 : 0.6, 0.7, Math.sign(R.dx - x || 1) * 5, ev, { t: 'hit', o, j, x }); break; }
      }
    }
  }
  // mål och stopp
  if (!R.done && R.s >= T.len) { R.done = 'finish'; R.finishT = R.t; ev.push({ t: 'finish' }); }
  if (!R.air && R.v < 1.0) { R.stillT += dt; if (R.stillT > 1.0) { if (R.done !== 'finish') { R.done = 'stop'; ev.push({ t: 'stop' }); } else R.done = 'stop'; } }
  else R.stillT = 0;
}

function land(R, gy, ev) {
  R.air = false; R.y = gy;
  const left = Math.abs(R.goal - R.rot), n = Math.round(Math.abs(R.goal) / TAU), st = R.st;
  // skruven förlåter: ett ofärdigt varv (man styrde hårt i luften) kostar lite fart och ger inget, men vält gör man inte
  const sleft = Math.abs(R.sgoal - R.spin), spinOk = sleft <= 0.9, m = spinOk ? Math.round(Math.abs(R.sgoal) / TAU) : 0, g = R.grabT >= GRAB_MIN ? 1 : 0;
  if (!spinOk) R.v *= 0.8;
  if (left > 0.9 || R.grab) { R.v *= 0.45; R.crashT = 0.9; R.combo = 0; ev.push({ t: 'crash', grab: R.grab && left <= 0.9 }); }
  else {
    // s8: kombination = flera sorters trick i samma hopp (volt, skruv, grepp): ×1,5 för två, ×2 för alla tre
    const kinds = (n > 0) + (m > 0) + g, mult = kinds >= 3 ? 2 : kinds === 2 ? 1.5 : 1;
    if (n > 0 || m > 0 || g) {
      R.v += 3 * n + 2 * m + 2 * g; R.boostT = Math.max(R.boostT, 0.5 + 0.4 * (n + m + g)); R.flips += n; R.spins += m; R.grabs += g;
      const c = Math.round((5 * n + 4 * m + (g ? 4 + Math.floor(R.grabT * 4) : 0)) * mult * st.income);
      const pts = Math.round((100 * n + 80 * m + (g ? 50 + Math.round(R.grabT * 50) : 0)) * mult);
      R.coins += c; R.trickPts += pts; R.combo = kinds >= 2 ? R.combo + 1 : R.combo;
      ev.push({ t: 'flip', n, m, g, mult, c, pts, back: R.dir < 0 });
    }
    if (R.airT > 0.8) { const c = Math.round(R.airT * 2) * st.income; R.coins += c; ev.push({ t: 'air', time: R.airT, c }); }
    ev.push({ t: 'land' });
  }
  R.rot = 0; R.goal = 0; R.dir = 0; R.spin = 0; R.sgoal = 0; R.sdir = 0; R.grab = false; R.grabT = 0; R.vy = slopeAt(R.T, R.s) * R.v;
}

// två åkare som möts: de knuffas isär. Den som tacklar (tackleT > 0) välter den andra.
// Svar: null (ingen kontakt), { bump: true } eller { win: a|b, lose: b|a, dir } (dir = åt vilket håll förloraren knuffas)
export function contact(a, b, auto = false) {
  if (a.done === 'stop' || b.done === 'stop' || a.air !== b.air) return null;
  const ds = a.s - b.s, dd = a.dx - b.dx;
  if (Math.abs(ds) > 1.7 || Math.abs(dd) > 1.25 || (a.air && Math.abs(a.y - b.y) > 1.2)) return null;
  const dir = Math.sign(dd) || 1, push = 1.25 - Math.abs(dd), ma = a.mass || 1, mb = b.mass || 1;
  a.dx += dir * push * mb / (ma + mb); b.dx -= dir * push * ma / (ma + mb);   // den tyngre flyttar sig minst
  const ta = a.tackleT > 0 && a.crashT <= 0, tb = b.tackleT > 0 && b.crashT <= 0;
  if (ta !== tb) {
    let win = ta ? a : b, lose = ta ? b : a, d = ta ? -dir : dir;
    // tackla någon mycket tyngre (snögubben): man studsar själv
    if ((lose.mass || 1) > (win.mass || 1) * 1.4) { [win, lose] = [lose, win]; d = -d; return { win, lose, dir: d, bounce: true }; }
    return { win, lose, dir: d };
  }
  if (auto) { const r = ram(a, b, ds, dd, dir, ma, mb); if (r) return r; }
  a.vx = dir * 3.5 * mb / ((ma + mb) / 2); b.vx = -dir * 3.5 * ma / ((ma + mb) / 2); a.tackleT = b.tackleT = 0;
  return { bump: true };
}
// Grand Snow Prix: ingen knapp – den som styr in i någon i fart tacklar eller knuffar. Svar som contact(), eller null (vanlig stöt).
// En knuff (shove) välter inte men skjuter iväg åt sidan – in i en snögubbe räknas som smart.
function ram(a, b, ds, dd, dir, ma, mb) {
  const close = (b.vx - a.vx) * dir;                              // hur fort de närmar sig i sidled
  const ia = ma * Math.max(0, -a.vx * dir), ib = mb * Math.max(0, b.vx * dir);   // vem som kör in i vem
  if (close > 2.5 && ia !== ib) {
    let win = ia > ib ? a : b, lose = win === a ? b : a, d = win === a ? -dir : dir;
    if (win.crashT > 0 || lose.crashT > 0) return null;
    if (close > 6.5) {
      if ((lose.mass || 1) > (win.mass || 1) * 1.4) return { win: lose, lose: win, dir: -d, bounce: true };
      return { win, lose, dir: d, ram: true };
    }
    lose.vx = d * (4 + close * 0.9) * Math.sqrt((win.mass || 1) / (lose.mass || 1)); win.vx *= 0.3; lose.v *= 0.97;
    lose.pushBy = win; lose.pushT = 1.0;
    return { win, lose, dir: d, shove: true };
  }
  // påkörning bakifrån: den framför knuffas åt sidan, den bakom tappar fart
  if (Math.abs(dd) < 0.95) {
    const front = ds > 0 ? a : b, rear = front === a ? b : a, dv = rear.v - front.v;
    if (dv > 3 && front.crashT <= 0) {
      const d = Math.sign(front.dx - rear.dx) || (front.t * 7 % 2 > 1 ? 1 : -1);
      front.vx = d * (6 + dv * 0.6); front.v += dv * 0.25; rear.v -= dv * 0.55;
      front.pushBy = rear; front.pushT = 1.0;
      return { win: rear, lose: front, dir: d, shove: true, rear: true };
    }
  }
  return null;
}
// effekten av en tackling på den som blir tacklad, och belöningen till den som tacklar
// den tacklade välter och glider iväg åt sidan – rakt in i en snögubbe eller sten om tacklaren var smart (by = tacklarens R)
export function tackled(R, dir, by = null) {
  if (R.shield > 0) { R.shield--; R.vx = dir * 5; R.tackleT = 0; return false; }
  R.v *= 0.72; R.crashT = Math.max(R.crashT, 0.9); R.vx = dir * 11 / Math.sqrt(R.mass || 1); R.tackleT = 0; R.pushBy = by; R.pushT = 1.5; return true;
}
export function tackleWin(R) { R.tackleT = 0; R.v += 1.5; R.tackles++; const c = Math.round(15 * R.st.income); R.coins += c; return c; }

// hur länge åkaren flyger till (ungefär) – för datortomtarna och provet
export function airLeft(R) {
  let y = R.y, vy = R.vy, s = R.s, t = 0;
  while (t < 4) { t += 0.05; vy -= G * (vy < 0 ? R.st.glide : 1) * 0.05; y += vy * 0.05; s += R.v * 0.05; if (y <= groundY(R.T, s, R.dx)) break; }
  return t;
}
