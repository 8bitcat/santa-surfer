// Provar köp- och felmätningen (stats8 version 2, 19 dec): butiksplatserna, köpflödet och «Fler spel».
//   node tools/stats8-test.mjs [port]      (startar en egen webbserver på porten, standard en ledig port)
// Låtsas vara appen på telefonen (Capacitor med ett låtsat NativePurchases) med kanal dev, och fångar anropen till
// stats.8bitcat.io/p. Kropparna skickas vidare till servern som provappen prov-statistik (syns inte i Santa Surfers
// siffror) och rapporten för provappen läses tillbaka, så att vi ser att händelserna kommer fram.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), PORT = +(process.argv[2] || 0);
const NYCKEL = fs.readFileSync(path.join(os.homedir(), '.secrets', 'stats-nyckel.txt'), 'utf8').trim();
const srv = spawn(process.execPath, [path.join(ROOT, 'tools', 'serve.mjs'), String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const ok = [], bad = [], errs = [], kroppar = [];
const check = (c, msg) => (c ? ok : bad).push(msg);
const PROV_ID = 'prov-ss-' + Date.now().toString(36);
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
try {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'sv-SE' });
  await c.route('https://stats.8bitcat.io/p', async (route) => {
    const k = JSON.parse(route.request().postData() || '{}'); kroppar.push(k);
    const vidare = { ...k, a: 'prov-statistik', i: PROV_ID };   // provappen, aldrig santa-surfer
    const r = await route.fetch({ postData: JSON.stringify(vidare) });
    await route.fulfill({ response: r });
  });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });   // stats8 skickar aldrig från automatiska tester
    window.STATS8_KANAL = 'dev';
    localStorage.setItem('santasurfer.save', JSON.stringify({ level: 7, sel: 7, coins: 2400, races: 9, wins: 3, days: 3, sessions: 4, hints: { guide: 1, steer: 1, flip: 1 }, notisAsked: true, daily: { step: 2, last: '2099-01-01' } }));
    window.__svar = 'cancel';   // nästa köp: cancel | fel | ok
    const NP = {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, price: 29, currencyCode: 'SEK', priceString: '29,00 kr' })) }),
      purchaseProduct: async ({ productIdentifier }) => {
        if (window.__svar === 'cancel') throw new Error('User cancelled the purchase');
        if (window.__svar === 'fel') throw new Error('Network connection lost');
        return { productIdentifier, transactionId: 'prov' + Date.now() };
      },
      getPurchases: async () => ({ purchases: [] }), restorePurchases: async () => ({}), addListener: () => ({ remove() {} }),
    };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { NativePurchases: NP }, isPluginAvailable: () => false };
  });
  await p.goto(`http://localhost:${PORT}/?lang=sv&stats8=1&nog=1`);
  await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 });
  await p.waitForTimeout(2500);
  if (!(await p.locator('#panel').isHidden())) await p.click('#panelClose');
  await p.waitForTimeout(400);
  check(await p.evaluate(() => window.stats8?.version === 2), 'stats8 version 2 laddad');

  // butiken från mynten → startpaketet: avbrutet, fel, sedan köpt
  await p.click('#btnCoins'); await p.waitForTimeout(600);
  const btn = () => p.locator('#panelBody [data-buy="starter"]').first();
  await btn().click(); await p.waitForTimeout(400);
  await p.evaluate(() => { window.__svar = 'fel'; }); await btn().click(); await p.waitForTimeout(400);
  await p.evaluate(() => { window.__svar = 'ok'; }); await btn().click(); await p.waitForTimeout(600);
  // Återställ köp i butiken
  await p.locator('#btnRestore').click(); await p.waitForTimeout(400);
  // Inställningar: Fler spel och Betygsätt (länkarna öppnas inte, bara trycket räknas)
  await p.click('#panelClose'); await p.waitForTimeout(300);
  await p.evaluate(() => { window.open = () => null; document.addEventListener('click', (e) => { if (e.target.closest('a[target=_blank]')) e.preventDefault(); }, true); });
  await p.evaluate(() => window.__ss?.openPanel ? window.__ss.openPanel('settings') : document.querySelector('#btnSettings, [data-panel=settings]')?.click());
  await p.waitForTimeout(800);
  const fler = p.locator('#moreGames a').first();
  const href = await fler.getAttribute('href');
  check(/ct=santasurfer-flerspel/.test(href || ''), `Fler spel-länken har kampanjkoden (${href})`);
  await fler.click(); await p.waitForTimeout(200);
  await p.locator('#btnRateUs').click(); await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(ROOT, 'shots', 'stats8-installningar.png') });
  // ett eget fel (som ett okänt JS-fel skulle ge)
  await p.evaluate(() => setTimeout(() => { throw new Error('provfel från stats8-test'); }, 0));
  await p.waitForTimeout(4500);   // stats8 skickar 1,5 s efter senaste händelsen
} finally { await b.close(); srv.kill(); }

const hand = kroppar.flatMap((k) => k.h || []);
const namn = (e) => (typeof e === 'string' ? e : e.n);
const hitta = (n, f = () => true) => hand.find((e) => namn(e) === n && f(e));
const SKU = 'io.eightbitcat.santasurfer.starter';
check(kroppar.every((k) => k.a === 'santa-surfer' && k.p === 'ios' && k.k === 'dev'), 'kroppen: a=santa-surfer, p=ios, k=dev');
check(kroppar.some((k) => k.sn >= 1), 'kroppen har sessioner (sn)');
check(!!hitta('butik_oppnad', (e) => e.plats === 'mynt'), 'butik_oppnad med plats mynt');
check(!!hitta('startpaket_visat', (e) => e.plats === 'butik' && e.sku === SKU), 'startpaket_visat med plats butik');
check(!!hitta('kop_start', (e) => e.sku === SKU && e.plats === 'mynt'), 'kop_start med sku och plats');
check(!!hitta('kop_avbrutet', (e) => e.sku === SKU && e.orsak === 'avbrutet'), 'kop_avbrutet');
check(!!hitta('kop_fel', (e) => e.sku === SKU && /Network/.test(e.fel || '')), 'kop_fel med feltext');
check(!!hitta('kop', (e) => e.sku === SKU && e.pris === 29 && e.valuta === 'SEK' && e.plats === 'mynt'), 'kop med pris 29 SEK och plats');
check(!hand.some((e) => typeof e === 'string' && /^kop(_start|_avbrutet|_fel|_pris)?:/.test(e)), 'inga gamla köpnamn (kop:…, kop_start:…)');
check(!!hitta('aterstall'), 'aterstall vid tryck');
check(!!hitta('fler_spel_tryck', (e) => !!e.app), 'fler_spel_tryck med målappen');
check(!!hitta('betyg_knapp'), 'betyg_knapp');
check(!!hitta('fel', (e) => /provfel/.test(e.text || '')), 'okänt JS-fel skickas som fel');

// kom det fram? rapporten för provappen
const r = await fetch(`https://stats.8bitcat.io/r?nyckel=${encodeURIComponent(NYCKEL)}&app=prov-statistik&alla=1&dagar=1`).then((x) => x.json()).catch(() => null);
const a = r?.appar?.['prov-statistik'];
const sku = (a?.kop_per_sku || []).find((x) => x.sku === SKU) || (a?.kop_per_sku || {})[SKU];
check(!!a && (a.kop_tratt?.kop?.antal || 0) >= 1 && (a.kop_tratt?.kop_start?.antal || 0) >= 3, `servern: köptratten för provappen (${JSON.stringify(a?.kop_tratt || null).slice(0, 220)})`);
check(!!sku, `servern: kop_per_sku har startpaketet (${JSON.stringify(sku || null).slice(0, 160)})`);
check((a?.fel?.totalt || 0) >= 1, `servern: felet räknat (${JSON.stringify(a?.fel?.topp?.[0] || null).slice(0, 120)})`);

console.log('händelser:', hand.map((e) => (typeof e === 'string' ? e : `${e.n}{${Object.entries(e).filter(([k]) => k !== 'n' && k !== 't').map(([k, v]) => k + '=' + v).join(',')}}`)).join('\n  '));
if (errs.length) console.log('sidfel:', errs.slice(0, 5));
for (const m of ok) console.log('✓', m);
for (const m of bad) console.log('✗', m);
console.log(bad.length ? `${bad.length} FEL` : `ALLT OK (${ok.length})`);
process.exit(bad.length ? 1 : 0);
