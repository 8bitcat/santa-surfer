// Rivalerna: julfigurer med egna personligheter som man möter på banorna (modellerna byggs i chars.js).
// Ren JS utan three – delas av main.js, bot.js och balansprovet.
//   meet: banan där man möter figuren första gången (då är den banans rival)
//   mass: tyngd i knuffar och tacklingar (tacklar man någon 1,4 gånger tyngre studsar man själv)
//   aggro: hur gärna den söker upp andra och tacklar · block: lägger sig framför den som kommer bakifrån
//   gifts / ramps / flips: hur mycket den bryr sig om paket, hopp och volter
//   iceMul: friktion på is (lägre = snabbare) · glide: extra nivåer på glittersläpet · launch/drag: start och toppfart
export const CAST = [
  { id: 'mor', meet: 1, color: 0xd8283b, mass: 1.0, skill: 0.8, aggro: 0, gifts: 1.7, ramps: 0.8, flips: 0.6 },
  { id: 'nisse', meet: 1, color: 0x8a8f99, mass: 0.75, skill: 0.86, aggro: 0.3, gifts: 1.5, ramps: 1, flips: 0.9 },
  { id: 'pepparkaka', meet: 2, color: 0xa0612a, mass: 0.7, skill: 0.9, aggro: 0.25, gifts: 0.8, ramps: 1.7, flips: 1.3, glide: 3 },
  { id: 'klumpen', meet: 3, color: 0x3f8fe6, mass: 1.9, skill: 0.86, aggro: 0.15, gifts: 0.7, ramps: 0.6, flips: 0.25, launch: 0.88, drag: 0.86 },
  { id: 'frost', meet: 4, color: 0x8fd3ff, mass: 0.9, skill: 1, aggro: 0.3, gifts: 1, ramps: 1.2, flips: 1, iceMul: 0.35, glide: 5 },
  { id: 'knackare', meet: 5, color: 0xc81e2e, mass: 1.35, skill: 0.95, aggro: 0.45, block: 1, gifts: 0.9, ramps: 0.9, flips: 0.2 },
  { id: 'grums', meet: 6, color: 0x4f7a2a, mass: 1.15, skill: 1, aggro: 1, gifts: 1.2, ramps: 1, flips: 0.7 },
  { id: 'krampus', meet: 9, color: 0x5a3a24, mass: 1.3, skill: 1.06, aggro: 0.85, gifts: 0.8, ramps: 1.3, flips: 0.9, drag: 0.95 },
  // Norrskensglaciären (w: 2, meet = glaciärbana)
  { id: 'isbjorn', w: 2, meet: 1, color: 0xf2f4f8, mass: 2.1, skill: 0.9, aggro: 0.35, gifts: 0.8, ramps: 0.6, flips: 0.2, launch: 0.85, drag: 0.88 },
  { id: 'uggla', w: 2, meet: 3, color: 0xe9eef5, mass: 0.7, skill: 0.97, aggro: 0.2, gifts: 1.1, ramps: 1.6, flips: 1.2, glide: 7 },
  { id: 'alva', w: 2, meet: 6, color: 0x3dffb0, mass: 0.8, skill: 1.04, aggro: 0.5, gifts: 1.3, ramps: 1.2, flips: 1.4, iceMul: 0.3, glide: 4 },
  { id: 'frostjatte', w: 2, meet: 10, color: 0x7fb8e6, mass: 2.4, skill: 1.1, aggro: 0.9, block: 1, gifts: 0.7, ramps: 1.0, flips: 0.3, drag: 0.93 },
  // Pepparkaksbergen (w: 3, meet = pepparkaksbana)
  { id: 'marsipan', w: 3, meet: 1, color: 0xffb6c8, mass: 2.0, skill: 0.95, aggro: 0.3, gifts: 1.2, ramps: 0.8, flips: 0.3, launch: 0.86, drag: 0.9 },
  { id: 'polkagris', w: 3, meet: 3, color: 0xe2223a, mass: 0.8, skill: 1.03, aggro: 0.45, gifts: 1.0, ramps: 1.8, flips: 1.6, launch: 1.04 },
  { id: 'sockerfe', w: 3, meet: 6, color: 0xff9ccf, mass: 0.7, skill: 1.05, aggro: 0.25, gifts: 1.3, ramps: 1.5, flips: 1.1, glide: 8 },
  { id: 'kakkung', w: 3, meet: 10, color: 0xb8692f, mass: 2.5, skill: 1.13, aggro: 0.95, block: 1, gifts: 0.8, ramps: 1.2, flips: 0.5, drag: 0.92 },
  // Fjällvärlden (s5): fjällets djur i sportkläder
  { id: 'rav', w: 4, meet: 1, color: 0xf07a26, mass: 0.8, skill: 1.05, aggro: 0.35, gifts: 1.3, ramps: 1.2, flips: 1.0, iceMul: 0.5 },
  { id: 'jarv', w: 4, meet: 3, color: 0x4a2f22, mass: 1.45, skill: 1.06, aggro: 1, gifts: 0.9, ramps: 1.0, flips: 0.5 },
  { id: 'stenbock', w: 4, meet: 6, color: 0x9a8268, mass: 0.95, skill: 1.08, aggro: 0.3, gifts: 1.0, ramps: 1.9, flips: 1.7, launch: 1.05, glide: 4 },
  { id: 'myskoxe', w: 4, meet: 10, color: 0x3a2a20, mass: 2.6, skill: 1.15, aggro: 0.95, block: 1, gifts: 0.8, ramps: 1.0, flips: 0.3, drag: 0.92 },
];
const W1 = CAST.filter((c) => !c.w), WX = { 2: CAST.filter((c) => c.w === 2), 3: CAST.filter((c) => c.w === 3), 4: CAST.filter((c) => c.w === 4) }, BOSS = { 2: 'frostjatte', 3: 'kakkung', 4: 'myskoxe' };
export const byId = (id) => CAST.find((c) => c.id === id);
export const BEAT_TO_UNLOCK = 3;                     // slå en rival så många gånger, så kan man åka som den

// banans rival: figuren man möter första gången här, annars en av dem man redan mött (Krampus oftare längre fram)
// wl = bana i en extra värld (1–15), wn = världen (2 glaciären, 3 pepparkaksbergen): där möter man världens figurer,
// bossen (Frostjätten / Pepparkakskungen) oftare mot slutet
export function rivalOf(L, wl = 0, wn = 2) {
  if (wl) {
    const W = WX[wn] || WX[2], f = W.find((c) => c.meet === wl); if (f) return f;
    const m = W.filter((c) => c.meet <= wl);
    if (wl >= 12 && wl % 2 === 0) return byId(BOSS[wn] || BOSS[2]);
    return m[(wl * 5) % m.length];
  }
  const first = W1.find((c) => c.meet === L && c.id !== 'mor'); if (first) return first;
  const met = W1.filter((c) => c.meet <= L && c.meet > 1);
  if (L >= 9 && L % 3 === 0) return byId('krampus');
  return met.length ? met[(L * 7) % met.length] : byId('nisse');
}
// startfältet: rivalen + några andra figurer man mött + vanliga tomtar. rnd = deterministisk slump för banan.
export function lineup(L, n, rnd, wl = 0, wn = 2) {
  const W = WX[wn] || WX[2], rival = rivalOf(L, wl, wn), pool = wl ? [...W.filter((c) => c.meet <= wl && c !== rival), ...W1.filter((c) => c.meet > 1 && c.meet <= L && c !== rival).slice(0, 3)] : W1.filter((c) => c.meet <= L && c !== rival);
  const out = [{ c: rival, rival: true }];
  while (out.length < n) {
    if (pool.length && rnd() < 0.6) out.push({ c: pool.splice(rnd() * pool.length | 0, 1)[0] });
    else out.push({ c: null });                      // en vanlig tomte
  }
  return out;
}
// ge en åkare figurens egenskaper (efter newRider)
export function applyCast(R, c) {
  if (!c) return R;
  R.mass = c.mass; R.iceMul = c.iceMul ?? 1;
  if (c.launch) R.st.launch *= c.launch;
  if (c.drag) R.st.drag *= c.drag;
  if (c.glide) { R.st.glide -= 0.016 * c.glide; R.st.airDrag *= 1 - 0.012 * c.glide; }
  return R;
}
