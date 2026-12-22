// Santa Surfers köp i App Store Connect via App Store Connect API (nyckeln "Codemagic", App Manager) – kopierad från
// jupiter-incident/app/tools/asc-iap.mjs och mobilfabriken/app/tools/asc-iap.mjs, men tar en lista med köp.
// Priser i USD med USA som basland (Apple räknar om övriga länder). Alla länder utom Kina. Spelets sida: js/shop.js + js/save.js (PRODUCTS).
// Nyckelfilen läses bara här för att signera anropen – den skrivs aldrig ut. Verktyget skickar aldrig in något
// (köpen följer med första appversionen: node app/tools/asc-app.mjs skicka, bara på Carls ja).
//   node app/tools/asc-iap.mjs lista            vad som finns: produkter, språk, pris, länder, bild
//   node app/tools/asc-iap.mjs allt             skapa det som saknas: produkter, språk, pris, länder (+ bild och
//                                               Review Notes om app/store/iap/granskning.jpg och REVIEW finns)
//   node app/tools/asc-iap.mjs bild <fil> [del av produkt-id]   byt/lägg granskningsbild (JPEG, t.ex. 2208×1242)
//   node app/tools/asc-iap.mjs not "<text>" [del av produkt-id]   Review Notes på alla köp eller de valda (ersätter)
//   node app/tools/asc-iap.mjs skicka <slut>    ett READY_TO_SUBMIT-köp ensamt till granskning (t.ex. pass2; Carls ja 22 dec)
//   node app/tools/asc-iap.mjs versioner        köpens versioner och läge
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const HAR = path.dirname(fileURLToPath(import.meta.url)), STORE = path.join(HAR, '..', 'store');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846173985';   // Santa Surfer: Sled Race
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const BILD = path.join(STORE, 'iap', 'granskning.jpg');   // läggs till senare (spelets butik i riktig iPhone-storlek)
const REVIEW = 'Tap the coin counter (top left) or SHOP on the left side of the main screen. Coins are the in-game currency used for the three upgrades (Start Hill, Sled, Income) on the main screen; they are also earned in every race and from the daily gift. Non-consumables (Starter Pack, Double Coins, All Santas, Aurora Pack, Frost Trails, Explorer\'s Box, Gingerbread Pack, Candy Glitter) can be restored with RESTORE PURCHASES at the bottom of the shop. Version 1.2 adds Gingerbread Pack (opens the third world Gingerbread Peaks, otherwise unlocked by finishing Aurora Glacier level 5, and gives 10,000 coins and the Sugar King Santa) and Candy Glitter (three sled trails), both in the NEW section of the shop, and Santa\'s Treasure (80,000 coins, consumable) among the coin packs. The Aurora Glacier purchases are in the NEW section at the top of the shop: Aurora Pack opens the second world (Aurora Glacier, otherwise unlocked by finishing Santa Land level 5) and gives 10,000 coins and the Polar Star Santa; Frost Trails gives three sled trails; Explorer\'s Box gives 3,000 coins and three of each power-up (magnet, shield, turbo). No account needed.';
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now - 60, exp: now + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
// samma API-nyckel delas av alla app-sessioner: vid 429 väntar vi och försöker igen
async function call(method, p, body, forsok = 0) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
  if (r.status === 429 && forsok < 12) { const s = 20 + forsok * 20; console.log(`  (429 – väntar ${s} s)`); await new Promise((ok) => setTimeout(ok, s * 1000)); return call(method, p, body, forsok + 1); }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (pr) => pr.catch((e) => { if (e.status === 404) return null; throw e; });

// ---------- köpen (2026-12-11, Carl: «ingame purchasables»; innehållet som i js/save.js PRODUCTS). Namn ≤ 30, beskrivning ≤ 45 tecken. ----------
const PFX = 'io.eightbitcat.santasurfer.';
const PRODUKTER = [
  { sku: PFX + 'starter', typ: 'NON_CONSUMABLE', usd: 1.99, loc: {
    'en-US': ['Starter Pack', '5,000 coins + Golden Santa with golden sled'], sv: ['Startpaketet', '5 000 mynt + Guldtomten med guldsläde'] } },
  { sku: PFX + 'double', typ: 'NON_CONSUMABLE', usd: 3.99, loc: {
    'en-US': ['Double Coins', 'All coins from every race ×2, forever'], sv: ['Dubbla mynt', 'Alla mynt i varje lopp ×2, för alltid'] } },
  { sku: PFX + 'allsuits', typ: 'NON_CONSUMABLE', usd: 2.99, loc: {
    'en-US': ['All Santas', 'All nine Santa suits right away'], sv: ['Alla tomtar', 'Alla nio tomtedräkter direkt'] } },
  { sku: PFX + 'coins1', typ: 'CONSUMABLE', usd: 0.99, loc: {
    'en-US': ['2,000 Coins', 'A sack of 2,000 coins for upgrades.'], sv: ['2 000 mynt', 'En säck med 2 000 mynt till uppgraderingar.'] } },
  { sku: PFX + 'coins2', typ: 'CONSUMABLE', usd: 4.99, loc: {
    'en-US': ['12,000 Coins', 'A sleigh full of 12,000 coins.'], sv: ['12 000 mynt', 'En släde full med 12 000 mynt.'] } },
  { sku: PFX + 'coins3', typ: 'CONSUMABLE', usd: 9.99, loc: {
    'en-US': ['30,000 Coins', "Santa's vault: 30,000 coins."], sv: ['30 000 mynt', 'Tomtens valv: 30 000 mynt.'] } },
  // Norrskensglaciären (app 1.1, 2026-12-14) – priser på spelets befintliga trappa ($0.99/$1.99/$2.99)
  { sku: PFX + 'aurora', typ: 'NON_CONSUMABLE', usd: 2.99, loc: {
    'en-US': ['Aurora Pack', 'Aurora Glacier now, 10,000 coins + a Santa'], sv: ['Norrskenspaketet', 'Glaciären direkt, 10 000 mynt + en tomte'] } },
  { sku: PFX + 'frostkit', typ: 'NON_CONSUMABLE', usd: 1.99, loc: {
    'en-US': ['Frost Trails', 'Three sparkling ice trails for your sled'], sv: ['Frostspåren', 'Tre glittrande isspår till släden'] } },
  { sku: PFX + 'explorer', typ: 'NON_CONSUMABLE', usd: 0.99, loc: {
    'en-US': ["Explorer's Box", '3,000 coins + 3 of each power-up'], sv: ['Upptäckarlådan', '3 000 mynt + 3 av varje kraftsak'] } },
  // Pepparkaksbergen (app 1.2, 2026-12-15, app/store/nytt-1.2.md) – $2.99/$1.99 som Norrskenspaketet/Frostspåren, $19.99 = stegens topp (G3)
  { sku: PFX + 'candy', typ: 'NON_CONSUMABLE', usd: 2.99, loc: {
    'en-US': ['Gingerbread Pack', 'Gingerbread Peaks, 10,000 coins + a Santa'], sv: ['Pepparkakspaketet', 'Pepparkaksbergen, 10 000 mynt + en tomte'] } },
  { sku: PFX + 'sweetkit', typ: 'NON_CONSUMABLE', usd: 1.99, loc: {
    'en-US': ['Candy Glitter', 'Sprinkles, Caramel and Sugar Sparkle trails'], sv: ['Godisglitter', 'Spåren Strössel, Karamell och Sockerglitter'] } },
  { sku: PFX + 'coins4', typ: 'CONSUMABLE', usd: 19.99, loc: {
    'en-US': ["Santa's Treasure", 'A treasure chest of 80,000 coins.'], sv: ['Tomtens skattkammare', 'En skattkista med 80 000 mynt.'] } },
  // Slädutseenden (rapportens p5, app 1.3, 2026-12-17) – $0.99/$0.99/$1.99 på spelets befintliga trappa
  { sku: PFX + 'skinneon', typ: 'NON_CONSUMABLE', usd: 0.99, loc: {
    'en-US': ['Neon Sled', 'Your sled glows turquoise on every level'], sv: ['Neonsläde', 'Släden lyser turkos på alla slädnivåer'] } },
  { sku: PFX + 'skincane', typ: 'NON_CONSUMABLE', usd: 0.99, loc: {
    'en-US': ['Candy Cane Sled', 'Red and white stripes on every sled level'], sv: ['Polkagrissläde', 'Röda och vita ränder på alla slädnivåer'] } },
  { sku: PFX + 'skinrainbow', typ: 'NON_CONSUMABLE', usd: 1.99, loc: {
    'en-US': ['Rainbow Sled', 'Your sled shifts through every colour'], sv: ['Regnbågssläde', 'Släden skiftar i alla regnbågens färger'] } },
  // Tomtepasset säsong 1 (rapportens p4, app 1.3): guldstegen 18 dec–31 jan, $4.99 på trappan
  { sku: PFX + 'pass1', typ: 'NON_CONSUMABLE', usd: 4.99, loc: {
    'en-US': ['Santa Pass: Christmas', 'Gold track: Star Sled, trail, 34,460 coins'], sv: ['Tomtepasset: Julsäsongen', 'Guldstegen: Stjärnsläden, spår, 34 460 mynt'] } },
  // Fjällvärlden (rapportens s5, app 1.3): $2.99 som Norrskens- och Pepparkakspaketet
  { sku: PFX + 'fjall', typ: 'NON_CONSUMABLE', usd: 2.99, loc: {
    'en-US': ['Mountain Pack', 'Mountain World, 10,000 coins + Champion'], sv: ['Fjällpaketet', 'Fjällvärlden, 10 000 mynt + Mästartomten'] } },
  // Tomtepasset säsong 2 = Vinterspelen 7 feb–8 mars 2027, $4.99 som säsong 1
  { sku: PFX + 'pass2', typ: 'NON_CONSUMABLE', usd: 4.99, loc: {
    'en-US': ['Santa Pass: Winter Games', 'Gold track: Silver Sled, trail, 34,460 coins'], sv: ['Tomtepasset: Vinterspelen', 'Guldstegen: Silversläden, spår, 34 460 mynt'] } },
];
// de övriga 13 språken: app/store/sprak/data/<locale>.json { kop: { <sku-slut>: [namn, beskrivning] } } (översatt 2026-12-15)
{
  const DATA = path.join(STORE, 'sprak', 'data');
  if (fs.existsSync(DATA)) for (const f of fs.readdirSync(DATA).filter((x) => x.endsWith('.json')).sort()) {
    const loc = f.slice(0, -5), kop = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')).kop || {};
    for (const P of PRODUKTER) { const t = kop[P.sku.slice(PFX.length)]; if (t) P.loc[loc] = t; else console.log(`(${loc} saknar ${P.sku})`); }
  }
}
for (const P of PRODUKTER) {
  P.namn = P.loc['en-US'][0];   // referensnamnet i App Store Connect
  for (const [l, [n, d]] of Object.entries(P.loc)) if (!n || !d || n.length > 30 || d.length > 45) throw new Error(`fel längd (${P.sku} ${l}): "${n}" ${n?.length}/30, "${d}" ${d?.length}/45`);
}

const befintliga = () => alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
async function status(iap) {
  const id = iap.id;
  const loc = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  let pris = '–', lander = '–';
  if (sched?.data) {
    const mp = await call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/manualPrices?include=inAppPurchasePricePoint,territory&limit=5`);
    const bas = await tyst404(call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/baseTerritory`));
    const pp = (mp.included || []).find((x) => x.type === 'inAppPurchasePricePoints');
    pris = `${pp?.attributes?.customerPrice ?? 'satt'} (${bas?.data?.id || '?'})`;
  }
  if (avail?.data) {
    const t = await alla(`/v1/inAppPurchaseAvailabilities/${avail.data.id}/availableTerritories?limit=200`);
    lander = t.length + (avail.data.attributes.availableInNewTerritories ? '+nya' : '') + (t.some((x) => x.id === 'CHN') ? ' MED KINA' : ' utan Kina');
  }
  return { sku: iap.attributes.productId, typ: iap.attributes.inAppPurchaseType, state: iap.attributes.state, sprak: loc.map((l) => l.attributes.locale).sort().join(' ') || '–', pris, lander, bild: bild?.data ? (bild.data.attributes.assetDeliveryState?.state || 'finns') : '–', note: iap.attributes.reviewNote ? 'ja' : '–', id };
}

// Laddar upp en granskningsbild (jpg/png) till ett köp och väntar på Apples besked (COMPLETE eller FAILED + fel).
async function laddaUppBild(id, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 20; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return `COMPLETE (${fileName})`;
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)} (${fileName})`;
  }
  return 'väntar fortfarande';
}

const cmd = process.argv[2] || 'lista';
if (cmd === 'lista') {
  const list = await befintliga();
  for (const iap of list) console.log(await status(iap));
  if (!list.length) console.log('(inga köp än)');
}
if (cmd === 'versioner') {
  for (const iap of await befintliga()) {
    const v = await alla(`/v2/inAppPurchases/${iap.id}/versions?limit=20`).catch((e) => [{ attributes: { state: 'FEL ' + e.status } }]);
    console.log(iap.attributes.productId, iap.attributes.state, v.map((x) => x.attributes.state).join(' | '));
  }
}
if (cmd === 'bild') {
  const fil = process.argv[3], filt = process.argv[4] || '';
  if (!fil || !fs.existsSync(fil)) throw new Error('ange bilden: node app/tools/asc-iap.mjs bild <fil.jpg> [del av produkt-id]');
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt))) {
    const bild = await tyst404(call('GET', `/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`));
    if (bild?.data) { await call('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${bild.data.id}`); console.log(`- gammal bild borttagen (${bild.data.attributes.assetDeliveryState?.state})`); }
    console.log(iap.attributes.productId, await laddaUppBild(iap.id, fil));
  }
}
// Ett köp ensamt till granskning (appen har redan godkända köp, så inAppPurchaseSubmissions går; det första köpet måste följa med en appversion).
if (cmd === 'skicka') {
  const filt = process.argv[3];
  if (!filt) throw new Error('ange köpet: node app/tools/asc-iap.mjs skicka <slutet av produkt-id, t.ex. pass2>');
  const iap = (await befintliga()).find((x) => x.attributes.productId === PFX + filt);
  if (!iap) throw new Error(`hittar inte ${PFX + filt}`);
  const s = await status(iap);
  console.log(s);
  if (s.state !== 'READY_TO_SUBMIT') throw new Error(`${s.sku} står ${s.state}, inte READY_TO_SUBMIT – skickar inte`);
  if (s.lander.includes('MED KINA')) throw new Error(`${s.sku} är tillgängligt i Kina – stäng av CHN först`);
  const r = await call('POST', '/v1/inAppPurchaseSubmissions', { data: { type: 'inAppPurchaseSubmissions', relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: iap.id } } } } });
  console.log(`✓ inskickat: ${s.sku} (inskick ${r?.data?.id})`);
  const efter = (await call('GET', `/v2/inAppPurchases/${iap.id}`)).data.attributes.state;
  console.log(`  läge nu: ${efter}`);
}
if (cmd === 'not') {
  const text = process.argv[3], filt = process.argv[4] || '';   // [del av produkt-id] = bara de köpen
  if (!text) throw new Error('ange texten: node app/tools/asc-iap.mjs not "…" [del av produkt-id]');
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt))) {
    await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: text } } });
    console.log(`✓ Review Notes: ${iap.attributes.productId}`);
  }
}
if (cmd === 'allt') {
  const list = await befintliga();
  const terr = (await alla('/v1/territories?limit=200')).filter((t) => t.id !== 'CHN');   // utom Kina (se APPSTORE-AUTOMATION.md)
  for (const P of PRODUKTER) {
    let iap = list.find((x) => x.attributes.productId === P.sku);
    if (!iap) {
      const attributes = { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, ...(REVIEW ? { reviewNote: REVIEW } : {}) };
      iap = (await call('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      console.log(`+ skapad: ${P.sku} (${iap.id}, ${P.typ})`);
    } else console.log(`✓ finns: ${P.sku} (${iap.id})`);
    const id = iap.id;
    // språken
    const har = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
    for (const [locale, [name, description]] of Object.entries(P.loc)) {
      const fin = har.find((x) => x.attributes.locale === locale);
      if (!fin) { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } }); console.log(`  + ${locale}: ${name} – ${description}`); }
      else if (fin.attributes.name !== name || fin.attributes.description !== description) {
        // en-US/sv på köp som redan är godkända lämnas (texten är granskad); övriga språk rättas
        if (['en-US', 'sv'].includes(locale) && !process.argv.includes('--texter')) console.log(`  (${locale} finns redan: "${fin.attributes.name}" / "${fin.attributes.description}" – lämnas, --texter byter)`);
        else { await call('PATCH', `/v1/inAppPurchaseLocalizations/${fin.id}`, { data: { type: 'inAppPurchaseLocalizations', id: fin.id, attributes: { name, description } } }); console.log(`  ~ ${locale}: ${name} – ${description}`); }
      }
    }
    // priset: USA som basland, exakt Apple-prispunkt i USD
    const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
    if (!sched?.data) {
      const pts = await alla(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=USA&limit=200`);
      const pt = pts.find((p) => Math.abs(+p.attributes.customerPrice - P.usd) < 0.001);
      if (!pt) throw new Error(`ingen prispunkt $${P.usd} för ${P.sku}`);
      await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
      console.log(`  + pris $${P.usd} (basland USA)`);
    }
    // alla länder utom Kina, även nya
    const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
    if (!avail?.data) { await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr.map((t) => ({ type: 'territories', id: t.id })) } } } }); console.log(`  + ${terr.length} länder (inte Kina)`); }
    // granskningsbilden, när den finns
    if (fs.existsSync(BILD)) {
      const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
      if (!bild?.data) console.log('  + granskningsbild:', await laddaUppBild(id, BILD));
    }
  }
  console.log('--- läget nu:');
  for (const iap of await befintliga()) console.log(await status(iap));
  if (!fs.existsSync(BILD)) console.log(`(ingen granskningsbild än: lägg ${path.relative(process.cwd(), BILD)} och kör allt igen, eller bild <fil>)`);
}
