// Notiserna (Carls grundregler: notiser som får folk att komma tillbaka + kompisnotiser från vår egen server).
// - Lokala notiser schemaläggs i telefonen när appen går i bakgrunden: dagens gåva väntar (och snart bruten svit),
//   «du har råd med en uppgradering», och «kom tillbaka» efter 3, 7 och 14 dagar.
// - Kompisnotiserna (vän spelar nu, inbjudan till lopp, vän lade till dig, present) skickas som push från
//   santasurfer.8bitcat.io – här registreras pushkoden och tas emot vad ett tryck på notisen ska öppna.
// Regler (som Backstreet Racing): högst 2 lokala per dag, inga 21–08, lov frågas efter första loppet (inte vid
// start), varje slag kan stängas av i inställningarna, efter 14 dagar utan appen kommer inget mer.
import { save, persist, dailyState, dailyPreview, streakState, today, w3Open, w4Open } from './save.js';
import { upCost, UPS, MAXUP } from './sim.js';
import { pushToken } from './friends.js';
import { t, LANG } from './i18n.js';

const plugins = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins || {} : {}; } catch { return {}; } };
const LN = () => plugins().LocalNotifications || null;
const PN = () => plugins().PushNotifications || null;
export const notifyApp = () => !!LN();
const H = 3600000, DAY = 24 * H;
const IDS = { daily: 301, streak: 302, upgrade: 303, back3: 304, back7: 305, back14: 306, play: 307, play2: 308, dh2: 309 };
let onOpen = () => {};
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };

function allowed(ms) {
  const d = new Date(ms);
  if (d.getHours() >= 21) { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); } else if (d.getHours() < 8) d.setHours(9, 0, 0, 0);
  return d.getTime();
}
const at = (daysAhead, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(h, m, 0, 0); return d.getTime(); };
const usualHour = () => { const h = new Date().getHours(); return Math.min(20, Math.max(9, h)); };

// alla notiser som borde ligga i kö just nu: [{ id, prio, t, body, data }]
export function plan(now = Date.now()) {
  const N = save.notis, out = [];
  // svit: påminn om att köra ett lopp så att den inte bryts. Högsta prio – det är det som får folk att komma tillbaka.
  if (N.streak !== false) {
    const ss = streakState(), evening = (d) => at(d, 18, 30);
    if (ss.today && ss.n >= 1) {
      out.push({ id: IDS.play, prio: 0, t: evening(1), body: t(ss.n >= 2 ? 'nStreakKeep' : 'nStreakStart', { n: ss.n, m: ss.n + 1 }), data: { open: 'play' } });
      if (ss.n >= 3) out.push({ id: IDS.play2, prio: 0, t: at(1, 20, 15), body: t('nStreakLast', { n: ss.n }), data: { open: 'play' } });
    } else if (ss.atRisk) {
      const late = new Date(now).getHours() >= 18 ? now + 45 * 60000 : evening(0);
      if (new Date(late).getHours() < 21) out.push({ id: IDS.play, prio: 0, t: late, body: t('nStreakRisk', { n: ss.n }), data: { open: 'play' } });
    }
  }
  if (N.daily) {
    const ds = dailyState(), next = ds.ready ? ds.step : (save.daily.step % 7) + 1;
    out.push({ id: IDS.daily, prio: 1, t: at(ds.ready ? 0 : 1, usualHour()), body: t('nDaily', { c: dailyPreview(next), d: next }), data: { open: 'daily' } });
    if (save.daily.step >= 2) out.push({ id: IDS.streak, prio: 2, t: at(1, 19), body: t('nStreak', { n: save.daily.step }), data: { open: 'daily' } });
    const can = UPS.filter((k) => save.up[k] < MAXUP && upCost(k, save.up[k]) <= save.coins);
    if (can.length) out.push({ id: IDS.upgrade, prio: 3, t: now + 20 * H, body: t('nUpgrade', { u: t(can[0]) }), data: { open: 'menu' } });
  }
  if (N.back) {
    // Norrskensglaciären är öppen men inte besökt: påminnelsen säger det i stället (E6, «Ny värld öppen!»)
    // 1.2: Pepparkaksbergen öppen men inte besökt går före («Ny värld öppen: Pepparkaksbergen!»)
    // s5: Fjällvärlden öppen men inte besökt går före allt annat («Ny värld öppen: Fjällvärlden!»)
    const ny4 = w4Open() && !save.w4?.seen;
    const ny3 = !ny4 && w3Open() && !save.w3?.seen;
    const nyVarld = !ny4 && !ny3 && (save.level >= 6 || save.kop?.aurora) && !save.w2?.seen;
    const b3 = ny4 ? t('nNewWorld4') : ny3 ? t('nNewWorld3') : nyVarld ? t('nNewWorld') : t('nBack3', { n: save.level });
    const b7 = ny4 ? t('nNewWorld4b') : ny3 ? t('nNewWorld3b') : nyVarld ? t('nNewWorld2') : t('nBack7');
    const o = ny4 ? 'fjall' : ny3 ? 'candy' : nyVarld ? 'aurora' : null;
    out.push({ id: IDS.back3, prio: 4, t: at(3, 17), body: b3, data: { open: o || 'play' } });
    out.push({ id: IDS.back7, prio: 4, t: at(7, 17), body: b7, data: { open: o || 'daily' } });
    out.push({ id: IDS.back14, prio: 5, t: at(14, 17), body: t('nBack14'), data: { open: 'menu' } });
    // s1: dag 2 – dagens störtlopp (öppet från bana 2) är skälet att komma tillbaka
    if ((save.days || 1) <= 1 && save.level >= 2) out.push({ id: IDS.dh2, prio: 0.5, t: at(1, usualHour()), body: t('nDh2'), data: { open: 'downhill' } });
  }
  for (const n of out) { n.t = allowed(n.t); n.title = 'Santa Surfer'; }
  const perDay = new Map(), keep = [];
  for (const n of out.sort((a, b) => a.prio - b.prio)) { const d = new Date(n.t).toDateString(), c = perDay.get(d) || 0; if (c < 2) { perDay.set(d, c + 1); keep.push(n); } }
  return keep.filter((n) => n.t > now && n.t < now + 15 * DAY).sort((a, b) => a.t - b.t);
}

async function granted() { const ln = LN(); if (!ln) return false; try { return (await ln.checkPermissions())?.display === 'granted'; } catch { return false; } }
export async function schedule() {
  const ln = LN(); if (!ln || !(await granted())) return;
  try {
    await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }).catch(() => {});
    const list = plan();
    if (list.length) await ln.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, extra: n.data, schedule: { at: new Date(n.t), allowWhileIdle: true } })) });
  } catch (e) { console.warn('notiser:', e?.message || e); }
}
async function clearLocal() { const ln = LN(); if (!ln) return; try { await ln.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) }); } catch { /* ok */ } }

// efter första loppet (eller när man lägger till en vän / bjuder in): iOS-rutan en gång, sedan push
export async function askOnce() {
  const ln = LN(); if (!ln) return;
  if (save.notisAsked) return;
  save.notisAsked = true; persist();
  try {
    if ((await ln.checkPermissions())?.display === 'prompt') {
      const r = await ln.requestPermissions();
      st8(r?.display === 'granted' ? 'notis_ja' : 'notis_nej');   // svaret på iOS-rutan (statistiken)
    }
  } catch { /* ok */ }
  registerPush();
}
async function registerPush() {
  const pn = PN(); if (!pn) return;
  try {
    const p = await pn.checkPermissions();
    if (p?.receive === 'prompt') await pn.requestPermissions();
    if ((await pn.checkPermissions())?.receive === 'granted') await pn.register();
  } catch { /* ok */ }
}

// vid start: lyssna på tryck (lokala + push), pushkoden till servern, schemalägg när appen göms
export function startNotify(open) {
  onOpen = open;
  const ln = LN(), pn = PN();
  if (ln) ln.addListener?.('localNotificationActionPerformed', (e) => { st8('notis_oppnad'); onOpen(e?.notification?.extra || {}); });
  if (pn) {
    pn.addListener?.('registration', (tok) => { if (tok?.value) { save.pushToken = tok.value; persist(); if (save.notis.friends) pushToken(tok.value, LANG); } });
    pn.addListener?.('pushNotificationActionPerformed', (e) => { st8('notis_oppnad'); onOpen(e?.notification?.data || {}); });
    if (save.notisAsked) registerPush();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) schedule(); else clearLocal(); });
  clearLocal();
}
// vännernas push av/på: tom kod till servern = inga push
export function friendPush(on) { save.notis.friends = !!on; persist(); if (on && save.pushToken) pushToken(save.pushToken, LANG); else if (!on) pushToken(''); }
