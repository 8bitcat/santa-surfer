// s2 (rapporten 16 dec): spökåk – en genomskinlig tomte åker ditt bästa lopp på banan, eller en väns.
// Läget sparas tio gånger i sekunden under loppet (sträcka, sidled, höjd över marken, volt). Ditt bästa per bana ligger i
// telefonen (localStorage «santasurfer.spok»), och med vänkod skickas det till servern (/spok/spara) så att vännerna kan
// åka mot det (/spok/hamta). Ett spöke gäller bara samma bana: banans längd och frö sparas med och jämförs.
import { groundY } from './track.js';
import { P } from './world.js';

const KEY = 'santasurfer.spok', DT = 0.1, MAX_FRAMES = 1800;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
let store = load();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* fullt: hoppa över */ } };

// kodning: fyra heltal per bild (s·10, dx·20, höjd över marken·20, volt·10), deltakodade och i bas 36 med komma emellan
export function encode(fr) {
  const out = []; let p = [0, 0, 0, 0];
  for (const f of fr) { const q = [Math.round(f[0] * 10), Math.round(f[1] * 20), Math.round(f[2] * 20), Math.round(f[3] * 10)]; for (let i = 0; i < 4; i++) out.push((q[i] - p[i]).toString(36)); p = q; }
  return out.join(',');
}
export function decode(str) {
  const v = String(str || '').split(',').map((x) => parseInt(x, 36)); const fr = []; const p = [0, 0, 0, 0];
  for (let i = 0; i + 3 < v.length; i += 4) { for (let k = 0; k < 4; k++) p[k] += v[i + k] || 0; fr.push([p[0] / 10, p[1] / 20, p[2] / 20, p[3] / 10]); }
  return fr;
}

// ---------- inspelning ----------
let rec = null;
export function recStart() { rec = { fr: [], next: 0 }; }
export function recStep(T, R) {
  if (!rec || R.t < rec.next || rec.fr.length >= MAX_FRAMES) return;
  rec.next = (rec.fr.length + 1) * DT;
  rec.fr.push([R.s, R.dx, Math.max(0, R.y - groundY(T, R.s, R.dx)), R.rot]);
}
export const recData = () => (rec && rec.fr.length > 5 ? encode(rec.fr) : null);

// ---------- ditt bästa per bana ----------
export const bestOf = (key, T) => { const g = store[key]; return g && g.len === Math.round(T.len) && g.seed === T.seed ? g : null; };
// sparar om tiden är bättre; svarar med förra tiden (0 om ingen) eller null om den inte var bättre
export function keepBest(key, T, tid) {
  const d = recData(); if (!d) return null;
  const old = bestOf(key, T); if (old && old.tid <= tid) return null;
  store[key] = { tid: +tid.toFixed(2), len: Math.round(T.len), seed: T.seed, d }; persist();
  return old ? old.tid : 0;
}

// ---------- uppspelning ----------
// spöket: tomtens modell med genomskinliga material, utan skuggor, och en namnskylt
export function makeGhost(model, tag, frames, tid, who) {
  model.root.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = false; o.receiveShadow = false;
    o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.38; o.material.depthWrite = false;
    if (o.material.emissive) { o.material.emissive.setHex(0x6fb7ff); o.material.emissiveIntensity = 0.25; }
  });
  if (tag) { tag.position.y = (model.tagY ?? 2.6) + 0.1; model.root.add(tag); }
  model.root.renderOrder = 4;
  return { m: model, fr: frames, tid, who, done: false };
}
// läget vid tiden t (sekunder sedan hoppkanten), mjukt mellan bilderna
export function placeGhost(g, T, t, yawAt) {
  const fr = g.fr; if (!fr.length) return;
  const x = Math.max(0, t / DT), i = Math.min(fr.length - 1, Math.floor(x)), j = Math.min(fr.length - 1, i + 1), k = Math.min(1, x - i);
  const a = fr[i], b = fr[j], s = a[0] + (b[0] - a[0]) * k, dx = a[1] + (b[1] - a[1]) * k, h = a[2] + (b[2] - a[2]) * k, rot = a[3] + (b[3] - a[3]) * k;
  const p = P(T, s, dx, groundY(T, s, dx) + h);
  g.m.root.position.copy(p); g.m.root.rotation.set(0, 0, 0); g.m.root.rotation.order = 'YXZ'; g.m.root.rotation.y = -yawAt(T, s);
  g.m.pivot.rotation.x = -rot;
  g.s = s; g.done = x >= fr.length - 1;
}
