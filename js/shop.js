// Köpen i App Store (StoreKit 2 via @capgo/native-purchases, samma tillägg som Backstreet Racing och Kurvkungen).
// Produkterna skapas i App Store Connect med app/tools/asc-iap.mjs (id io.eightbitcat.santasurfer.<nyckel>).
// Engångsköpen går att återställa; myntpåsarna är förbrukningsköp och bokförs per transaktions-id, så att samma köp
// aldrig ger mynt två gånger. Webben har inga köp ("Finns i appen"). ?testkop=1 låtsas köpa (testerna).
import { save, persist, grantProduct, PRODUCTS } from './save.js';

const PFX = 'io.eightbitcat.santasurfer.';
const consumable = (k) => !PRODUCTS[k]?.once;
const TEST = new URLSearchParams(location.search).has('testkop');
const plug = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; } };
export const canBuy = () => !!plug() || TEST;
const prices = {};
const st8 = (h) => { try { window.stats8?.h(h); } catch { /* ingen statistik */ } };
const cent = (k) => String(PRODUCTS[k]?.usd || '').replace(/\D/g, '');
// ett genomfört köp: «kop» i tratten, och produkt + prisnivå för sig
const kopKlar = (k) => { st8('kop'); st8('kop:' + k); st8('kop_pris:' + cent(k)); };
let kopPagar = false;                                   // ett köp via buy() pågår (statistiken räknar det där)
export const priceText = (k) => prices[k] || PRODUCTS[k].usd;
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
export async function buy(k) {
  const p = PRODUCTS[k];
  if (!p) return 'error';
  if (p.once && save.kop[k]) return 'owned';
  const NP = plug();
  // mätningen (G1): vilket köp som trycks, och hur det går. Priset i dollar står i namnet (199 = $1.99), så att
  // statistiken visar vilken prisnivå som säljer, oavsett valutan i spelarens land.
  st8('kop_start:' + k);
  if (!NP) { if (TEST) { grantProduct(k); kopKlar(k); return 'ok'; } return 'web'; }
  kopPagar = true;
  try {
    const tx = await NP.purchaseProduct({ productIdentifier: PFX + k, productType: 'inapp', quantity: 1, isConsumable: consumable(k) });
    if (!book(tx) && !tx?.transactionId) grantProduct(k);
    kopKlar(k);
    return 'ok';
  } catch (e) {
    const m = String(e?.message || e || '');
    const r = /pending|deferred/i.test(m) ? 'pending' : /cancel/i.test(m) ? 'cancel' : 'error';
    st8((r === 'cancel' ? 'kop_avbrutet:' : r === 'pending' ? 'kop_vantar:' : 'kop_fel:') + k);
    return r;
  } finally { kopPagar = false; }
}
// → antal engångsköp som kom tillbaka, eller 'web' / 'error'
export async function restore(quiet = false) {
  const NP = plug();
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
  NP.getProducts({ productIdentifiers: Object.keys(PRODUCTS).map((k) => PFX + k), productType: 'inapp' })
    .then((r) => { for (const pr of r?.products || []) { const k = String(pr.identifier || pr.productIdentifier || '').slice(PFX.length); if (PRODUCTS[k] && pr.priceString) prices[k] = pr.priceString; }
      st8(Object.keys(prices).length ? 'priser_hamtade' : 'priser_saknas'); onBought?.(null); })
    .catch(() => st8('priser_fel'));
  setTimeout(() => { restore(true).then((n) => { if (n > 0) onBought?.(null); }).catch(() => {}); }, 3000);
}
