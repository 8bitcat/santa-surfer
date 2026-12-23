// Köpen i App Store (StoreKit 2 via @capgo/native-purchases, samma tillägg som Backstreet Racing och Kurvkungen).
// Produkterna skapas i App Store Connect med app/tools/asc-iap.mjs (id io.eightbitcat.santasurfer.<nyckel>).
// Engångsköpen går att återställa; myntpåsarna är förbrukningsköp och bokförs per transaktions-id, så att samma köp
// aldrig ger mynt två gånger. Webben har inga köp ("Finns i appen"). ?testkop=1 låtsas köpa (testerna).
import { save, persist, grantProduct, PRODUCTS } from './save.js';
import { LOCALE } from './i18n.js';

const PFX = 'io.eightbitcat.santasurfer.';
const consumable = (k) => !PRODUCTS[k]?.once;
const TEST = new URLSearchParams(location.search).has('testkop');
const plug = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; } };
export const canBuy = () => !!plug() || TEST;
const prices = {};
const belopp = {}, valuta = {};                         // kundpriset som tal och valutan, från App Store (getProducts)
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
// köpflödet i statistiken (stats8 version 2, 19 dec): kop_start → kop / kop_avbrutet / kop_fel / kop_vantar, med sku,
// pris, valuta och plats (varifrån: senaste stats8.butik() eller platsen som skickas med)
const S8 = (fn, ...a) => { try { window.stats8?.[fn]?.(...a); } catch { /* ingen statistik */ } };
// ett genomfört köp: kundpriset i spelarens valuta när App Store har gett det, annars dollarpriset appen visar
const kopKlar = (k, plats) => S8('kop', PFX + k, belopp[k] ?? PRODUCTS[k]?.usd, valuta[k] || (belopp[k] == null ? 'USD' : undefined), plats);
let kopPagar = false;                                   // ett köp via buy() pågår (statistiken räknar det där)
// vad mynt kostar i pengar, räknat på den minsta myntpåsen («≈ 12 kr»). Tomt när App Store inte har gett något pris.
export function moneyFor(coins) {
  const c = belopp.coins1 ?? (TEST ? 0.99 : 0), cur = valuta.coins1 || (TEST ? 'USD' : ''); if (!c || !cur || !(coins > 0)) return '';
  try { return '≈ ' + new Intl.NumberFormat(LOCALE, { style: 'currency', currency: cur }).format(coins / PRODUCTS.coins1.coins * c); } catch { return ''; }
}
export const priceText = (k) => prices[k] || (plug() ? '...' : PRODUCTS[k].usd);   // kopkollen: inget pris förrän App Store har svarat
// nya köp (fresh) visas i appen först när App Store har gett ett pris – innan 1.1 är granskad finns de inte att köpa
export const showProduct = (k) => !PRODUCTS[k]?.fresh || !plug() || TEST || !!prices[k];

function book(tx) {
  const id = String(tx?.productIdentifier || '');
  if (!id.startsWith(PFX)) return null;
  const k = id.slice(PFX.length);
  if (!PRODUCTS[k] || tx.revocationDate) return null;
  const tid = String(tx.transactionId || tx.id || '');
  if (tid && save.tx.includes(tid)) return null;
  const ok = grantProduct(k);
  if (tid) { save.tx.push(tid); if (save.tx.length > 400) save.tx.splice(0, save.tx.length - 400); }
  persist();
  return ok ? k : null;
}

// → 'ok' | 'cancel' | 'pending' | 'error' | 'web' | 'owned'
// plats: varifrån köpet trycktes (resultat_startpaket, efter_vinst, karta_aurora …); utan plats gäller senaste butik()
export async function buy(k, plats) {
  const p = PRODUCTS[k];
  if (!p) return 'error';
  if (p.once && save.kop[k]) return 'owned';
  const NP = plug();
  // mätningen: vilket köp som trycks (före StoreKit-rutan), och hur det går
  S8('kopStart', PFX + k, plats);
  if (!NP) { if (TEST) { grantProduct(k); kopKlar(k, plats); return 'ok'; } return 'web'; }
  kopPagar = true;
  try {
    const tx = await NP.purchaseProduct({ productIdentifier: PFX + k, productType: 'inapp', quantity: 1, isConsumable: consumable(k) });
    if (!book(tx) && !tx?.transactionId) grantProduct(k);
    kopKlar(k, plats);
    return 'ok';
  } catch (e) {
    const m = String(e?.message || e || '');
    const r = /pending|deferred/i.test(m) ? 'pending' : /cancel/i.test(m) ? 'cancel' : 'error';
    if (r === 'cancel') S8('kopAvbrutet', PFX + k, plats, 'avbrutet');
    else if (r === 'pending') S8('kopVantar', PFX + k, plats);
    else S8('kopFel', PFX + k, plats, m.slice(0, 80));
    return r;
  } finally { kopPagar = false; }
}
// → antal engångsköp som kom tillbaka, eller 'web' / 'error'
export async function restore(quiet = false) {
  const NP = plug();
  if (!quiet) S8('aterstall');                            // bara när spelaren trycker, inte den tysta vid start
  if (!NP) return TEST ? 0 : 'web';
  try {
    if (!quiet) await NP.restorePurchases();
    const r = await NP.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
    let n = 0;
    for (const tx of r?.purchases || []) if (!consumable(String(tx.productIdentifier || '').slice(PFX.length)) && book(tx)) n++;
    return n;
  } catch { return 'error'; }
}
// vid start: priser i rätt valuta och köp som blir klara senare (t.ex. när en förälder godkänner)
export function startShop(onBought) {
  const NP = plug();
  if (!NP) return;
  // köp som blir klara senare (t.ex. förälder godkänner) räknas här; under ett vanligt köp räknar buy() det
  try { NP.addListener?.('transactionUpdated', (tx) => { const k = book(tx); if (k) { if (!kopPagar) kopKlar(k); onBought?.(k); } }); } catch { /* ok */ }
  NP.getProducts({ productIdentifiers: Object.keys(PRODUCTS).map((k) => PFX + k), productType: 'inapp', vantaTills: true })
    .then((r) => { for (const pr of r?.products || []) { const k = String(pr.identifier || pr.productIdentifier || '').slice(PFX.length); if (!PRODUCTS[k]) continue; if (pr.priceString) prices[k] = pr.priceString;
        const n = Number(pr.price); if (Number.isFinite(n) && n > 0) belopp[k] = n; if (pr.currencyCode) valuta[k] = String(pr.currencyCode); }
      st8(Object.keys(prices).length ? 'priser_hamtade' : 'priser_saknas'); onBought?.(null); })
    .catch(() => st8('priser_fel'));
  setTimeout(() => { restore(true).then((n) => { if (n > 0) onBought?.(null); }).catch(() => {}); }, 3000);
}
