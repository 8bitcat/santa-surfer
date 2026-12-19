// Betygsfrågan i App Store (@capacitor-community/in-app-review, som Pixelcity). Ställs bara i ett glatt ögonblick
// (vunnit lopp, ny tomte, ny bana): vid första vinsten, och annars från andra speldagen (19 dec: förut krävdes 3 speldagar
// eller 4 glada ögonblick, och bara 5 av 63 spelare fick frågan). Högst var 120:e dag – och Apple själv visar rutan högst tre gånger om året. På webben händer ingenting.
const KEY = 'santasurfer.rate';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ok */ } };
const plug = () => { try { const C = window.Capacitor; return C?.isNativePlatform?.() ? C.Plugins?.InAppReview || null : null; } catch { return null; } };

export function happyMoment(why, days = 0) {
  const s = read(); s.happy = (s.happy | 0) + 1; write(s);
  const P = plug() || window.__betygTest || window.__rateTest;   // låtsaspluginen i proven
  if (!P?.requestReview) return false;
  if (days < 2 && why !== 'win') return false;
  if (s.last && Date.now() - s.last < 120 * 864e5) return false;
  s.last = Date.now(); s.n = (s.n | 0) + 1; s.why = String(why || '').slice(0, 12); write(s);
  try { window.stats8?.betyg('visad'); } catch { /* ingen statistik */ }
  setTimeout(() => { try { P.requestReview()?.catch?.(() => {}); } catch { /* ok */ } }, 1800);
  return true;
}
