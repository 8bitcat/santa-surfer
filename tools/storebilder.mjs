// Stående skärmbilder till App Store ur spelet självt, med en rubrik i spelets typsnitt överst (planen «fler
// nedladdningar» 2026-12-07: stående bilder med rubrik).
//   node tools/serve.mjs   (port 8964, i ett annat fönster)
//   node tools/storebilder.mjs [en|sv|de|…|all] [iphone|ipad]  (all = alla 15 språk)   → app/store/skarmbilder/<en|sv>/iphone-N.png (1206×2622) + ipad-N.png (2064×2752)
//   GRANSKNING=1 node tools/storebilder.mjs en iphone   → också app/store/iap/granskning.jpg (butiken, 1242×2208)
// En bot styr tomten (samma botInput som datortomtarna). Vännerna i bilderna är påhittade (servern mockas).
import { createRequire } from 'module';
import { mkdirSync } from 'fs';
import { execFileSync } from 'child_process';
const require = createRequire('D:/GamesProjects/sifferkriget/tools/_npm/');
const { chromium } = require('playwright');
const ROOT = 'D:/GamesProjects/santa-surfer/';
const base = process.env.BASE || 'http://localhost:8964/';
const SPRAK = process.argv[2] === 'all' ? Object.keys(RUBRIK_KODER()) : process.argv[2] ? process.argv[2].split(',') : ['en', 'sv'];
function RUBRIK_KODER() { return { en: 1, sv: 1, da: 1, de: 1, es: 1, fi: 1, fr: 1, it: 1, nb: 1, nl: 1, pl: 1, pt: 1, cs: 1, tr: 1, id: 1 }; }
const ENHETER = process.argv[3] ? [process.argv[3]] : ['iphone', 'ipad'];
const BARA = process.env.BARA ? process.env.BARA.split(',').map(Number) : null;   // BARA=4 → bara bild 4
const med = (n) => !BARA || BARA.includes(n);
const ENHET = { iphone: { vp: [402, 874], dpr: 3 }, ipad: { vp: [1032, 1376], dpr: 2 } };
const RUBRIK = {
  en: ['Christmas sled racing!', 'Tap at the edge for a perfect jump', 'Flip for speed and coins', 'Race your friends', 'Unlock nine Santas', 'Win all the stars'],
  sv: ['Slädrace i juletid!', 'Tryck vid kanten – perfekt hopp', 'Volter ger fart och mynt', 'Tävla mot dina vänner', 'Lås upp nio tomtar', 'Vinn alla stjärnor'],
  // 13 språk till (app 1.2, 2026-12-15) – mappen heter som spelets språkkod (js/lang), asc-app.mjs SPELSPRAK kopplar till App Store
  da: ['Juleræs på slæde!', 'Tryk ved kanten – perfekt hop', 'Saltoer giver fart og mønter', 'Kør ræs mod dine venner', 'Lås op for nye julemænd', 'Vind alle stjernerne'],
  de: ['Schlittenrennen zu Weihnachten!', 'An der Kante tippen – perfekter Sprung', 'Saltos bringen Tempo und Münzen', 'Fahr gegen deine Freunde', 'Neue Weihnachts­männer freischalten', 'Hol dir alle Sterne'],
  es: ['¡Carreras navideñas en trineo!', 'Toca en el borde: salto perfecto', 'Volteretas = velocidad y monedas', 'Compite con tus amigos', 'Desbloquea nuevos Papá Noel', 'Gana todas las estrellas'],
  fi: ['Joulun rekikisat!', 'Napauta reunalla – täydellinen hyppy', 'Voltit tuovat vauhtia ja kolikoita', 'Kisaa kavereitasi vastaan', 'Avaa uusia joulupukkeja', 'Voita kaikki tähdet'],
  fr: ['Courses de luge de Noël !', 'Touche au bord : saut parfait', 'Saltos = vitesse et pièces', 'Défie tes amis', 'Débloque de nouveaux Pères Noël', 'Gagne toutes les étoiles'],
  it: ['Corse in slitta di Natale!', 'Tocca sul bordo: salto perfetto', 'Capriole = velocità e monete', 'Sfida i tuoi amici', 'Sblocca nuovi Babbi Natale', 'Vinci tutte le stelle'],
  nb: ['Sledeløp i juletiden!', 'Trykk ved kanten – perfekt hopp', 'Salto gir fart og mynter', 'Kjør mot vennene dine', 'Lås opp nye julenisser', 'Vinn alle stjernene'],
  nl: ['Kerstraces op de slee!', 'Tik bij de rand: perfecte sprong', 'Salto’s geven snelheid en munten', 'Race tegen je vrienden', 'Ontgrendel nieuwe kerstmannen', 'Win alle sterren'],
  pl: ['Świąteczne wyścigi sań!', 'Stuknij na krawędzi – idealny skok', 'Salta dają prędkość i monety', 'Ścigaj się z przyjaciółmi', 'Odblokuj nowych Mikołajów', 'Zdobądź wszystkie gwiazdki'],
  pt: ['Corridas de trenó no Natal!', 'Toque na borda: salto perfeito', 'Piruetas dão velocidade e moedas', 'Corra contra seus amigos', 'Desbloqueie novos Papais Noéis', 'Ganhe todas as estrelas'],
  cs: ['Vánoční závody na saních!', 'Ťukni na hraně – dokonalý skok', 'Salta dávají rychlost a mince', 'Závoď s kamarády', 'Odemkni nové Santy', 'Získej všechny hvězdy'],
  tr: ['Noel kızak yarışı!', 'Kenarda dokun: mükemmel atlayış', 'Takla at, hız ve altın kazan', 'Arkadaşlarınla yarış', 'Yeni Noel Babaları aç', 'Tüm yıldızları kazan'],
  id: ['Balapan kereta luncur Natal!', 'Ketuk di tepi: lompatan sempurna', 'Salto = kecepatan dan koin', 'Balapan dengan temanmu', 'Buka Sinterklas baru', 'Raih semua bintang'],
};
// PPO (bonus 13, produktsidetest 1.2): PPO=1 → app/store/ppo/<lang>/; bild 1–3 visar världarna, 4–6 som kontrollen
const PPO = !!process.env.PPO;
const PPO_RUBRIK = {
  en: ['3 worlds to race', 'Race under the northern lights', 'New worlds to unlock'],
  sv: ['3 världar att åka', 'Lopp under norrskenet', 'Nya världar att låsa upp'],
  da: ['3 verdener at køre i', 'Ræs under nordlyset', 'Nye verdener at låse op'],
  de: ['3 Welten voller Rennen', 'Rennen unter dem Polarlicht', 'Neue Welten freischalten'],
  es: ['3 mundos para correr', 'Carreras bajo la aurora', 'Desbloquea nuevos mundos'],
  fi: ['3 maailmaa kisattavaksi', 'Kisoja revontulten alla', 'Avaa uusia maailmoja'],
  fr: ['3 mondes à dévaler', 'Courses sous les aurores', 'Débloque de nouveaux mondes'],
  it: ['3 mondi da sfrecciare', "Corse sotto l'aurora", 'Sblocca nuovi mondi'],
  nb: ['3 verdener å kjøre i', 'Løp under nordlyset', 'Lås opp nye verdener'],
  nl: ['3 werelden om te racen', 'Racen onder het noorderlicht', 'Ontgrendel nieuwe werelden'],
  pl: ['3 światy do zjechania', 'Wyścigi pod zorzą polarną', 'Odblokuj nowe światy'],
  pt: ['3 mundos para correr', 'Corridas sob a aurora', 'Desbloqueie novos mundos'],
  cs: ['3 světy k závodění', 'Závody pod polární září', 'Odemkni nové světy'],
  tr: ['Yarışacak 3 dünya', 'Kuzey ışıkları altında yarış', 'Yeni dünyaların kilidini aç'],
  id: ['3 dunia untuk balapan', 'Balapan di bawah aurora', 'Buka dunia baru'],
};
const ALLA3 = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 3]));
// sparfil med alla tre världarna öppna (tools/w3-test.mjs: w2.level 7 öppnar Pepparkaksbergen)
const VARLDAR = (world, sel) => ({ level: 21, sel: 20, coins: 9800, up: { hill: 12, sled: 11, income: 6 }, stars: ALLA3(20), best: {}, races: 60, wins: 25, name: 'Santa',
  suit: world === 3 ? 12 : world === 2 ? 10 : 0, kop: { allsuits: true }, hints: { steer: 1, flip: 1, guide: 1 }, world,
  w2: { level: 16, sel: world === 2 ? sel : 15, stars: ALLA3(15), best: {}, orbs: [1, 2, 3, 4, 5, 6, 7, 8], seen: true },
  w3: { level: 6, sel: world === 3 ? sel : 5, stars: { 1: 3, 2: 3, 3: 2, 4: 3, 5: 2 }, best: {}, orbs: [1, 2, 3], seen: true } });
async function loppBild(p, R, n, spara, tema) {
  await p.evaluate(() => document.getElementById('btnPlay').click());
  await p.waitForFunction(() => window.__ss.G.me.drop?.u > 0.82, null, { timeout: 30000 });
  await p.keyboard.press('Space'); await bot(p);
  await p.waitForFunction(() => { const G = window.__ss.G; return G.mode === 'run' && G.me.R.s > 120; }, null, { timeout: 120000 });
  await p.waitForFunction(() => { const G = window.__ss.G; return G.mode === 'run' && G.me.R.air && G.me.R.airT > 0.25; }, null, { timeout: 60000, polling: 'raf' }).catch(() => {});
  await rubrik(p, R, tema); await spara(p, n);
}
const LOCALE = { en: 'en-US', sv: 'sv-SE', da: 'da-DK', de: 'de-DE', es: 'es-ES', fi: 'fi-FI', fr: 'fr-FR', it: 'it-IT', nb: 'nb-NO', nl: 'nl-NL', pl: 'pl-PL', pt: 'pt-BR', cs: 'cs-CZ', tr: 'tr-TR', id: 'id-ID' };
const browser = await chromium.launch({ headless: true, channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const fel = [];

async function sida(enhet, lang, save) {
  const E = ENHET[enhet];
  const ctx = await browser.newContext({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dpr, isMobile: true, hasTouch: true, locale: LOCALE[lang] || 'en-US' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => fel.push(`${enhet}/${lang}: ${e.message}`));
  await p.route('https://santasurfer.8bitcat.io/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const svar = u === '/registrera' ? { ok: true, kod: 'SANTA7' }
      : u === '/van/lista' ? { ok: true, vanner: [{ kod: 'HENRY2', namn: 'Henry', inne: true, rum: null }, { kod: 'DORIS4', namn: 'Doris', inne: true, rum: null }, { kod: 'SAMMY9', namn: 'Sam', inne: false, rum: null }] }
        : u === '/brevlada' ? { ok: true, saker: [] } : { ok: true };
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(svar) });
  });
  await p.addInitScript((s) => { localStorage.setItem('santasurfer.save', JSON.stringify(s)); }, save);
  await p.goto(`${base}?lang=${lang}`);
  await p.waitForSelector('#menu:not([hidden]), #panel:not([hidden])', { timeout: 60000 });
  await p.waitForTimeout(1500);
  // en ruta som öppnas av sig själv (dagens gåva, ny värld) stängs, som i tools/w3-test.mjs
  if (!(await p.locator('#panel').isHidden())) { await p.click('#panelClose'); await p.waitForTimeout(500); }
  return p;
}
// bandets färger: blått som standard, varmt för Pepparkaksbergen och nattblått för glaciären (PPO)
const BAND = { bla: 'rgba(21,86,168,.92) 0%,rgba(47,134,230,.78) 70%,rgba(47,134,230,0) 100%', sol: 'rgba(196,72,120,.92) 0%,rgba(244,140,96,.78) 70%,rgba(244,140,96,0) 100%', natt: 'rgba(14,20,60,.94) 0%,rgba(40,60,140,.78) 70%,rgba(40,60,140,0) 100%' };
async function rubrik(p, text, tema = 'bla') {
  await p.evaluate(([text, grad]) => {
    let el = document.getElementById('__rubrik');
    if (!el) {
      el = document.createElement('div'); el.id = '__rubrik';
      el.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:50;padding:calc(env(safe-area-inset-top) + 4.2vh) 6vw 5vh;text-align:center;font-family:"Lilita One",sans-serif;font-size:min(9.5vw,74px);line-height:1.02;color:#fff;letter-spacing:.5px;pointer-events:none;' +
        'background:linear-gradient(' + grad + ');' +
        'text-shadow:3px 3px 0 #a3121f,-3px 3px 0 #a3121f,3px -3px 0 #a3121f,-3px -3px 0 #a3121f,0 4px 0 #a3121f,0 7px 0 #6b0a14,0 10px 18px rgba(0,0,0,.3)';
      document.body.appendChild(el);
    }
    el.style.background = 'linear-gradient(' + grad + ')';
    el.textContent = text;
    for (const s of ['.mtop', '.logo', '#hud .top', '#levelTitle']) document.querySelectorAll(s).forEach((x) => { x.style.visibility = 'hidden'; });
  }, [text, BAND[tema]]);
  await p.waitForTimeout(300);
}
async function bot(p) {
  await p.evaluate(async () => {
    const { botInput } = await import('/js/bot.js'); const { G } = window.__ss;
    const press = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); let held = new Set();
    window.__flipLock = false;
    setInterval(() => {
      if (G.mode !== 'run') return; const i = botInput(G.me.R, 1); const want = new Set();
      if (i.steer < -0.3) want.add('ArrowLeft'); if (i.steer > 0.3) want.add('ArrowRight'); if (i.flip > 0 || window.__flipLock) want.add('ArrowUp');
      for (const k of held) if (!want.has(k)) press(k, false); for (const k of want) if (!held.has(k)) press(k, true); held = want;
    }, 30);
  });
}
const START = { level: 9, sel: 9, coins: 4250, up: { hill: 9, sled: 8, income: 4 }, stars: { 1: 3, 2: 3, 3: 3, 4: 2, 5: 3, 6: 3, 7: 2, 8: 3 }, best: { 9: 1400 }, races: 0, name: 'Santa', suit: 0, kop: {}, hints: { steer: 1, flip: 1, guide: 1 } };

for (const lang of SPRAK) for (const enhet of ENHETER) {
  const ut = `${ROOT}app/store/${PPO ? 'ppo' : 'skarmbilder'}/${lang}/`; mkdirSync(ut, { recursive: true });
  const R = RUBRIK[lang];
  const spara = async (p, n) => { await p.screenshot({ path: `${ut}${enhet}-${n}.png` }); console.log(`${lang}/${enhet}-${n}`); };

  let p;
  if (PPO) {
    const PR = PPO_RUBRIK[lang];
    // 1 lopp i Pepparkaksbergen, 2 nattlopp på glaciären, 3 kartan med de tre världarna
    if (med(1)) { p = await sida(enhet, lang, VARLDAR(3, 4)); await loppBild(p, PR[0], 1, spara, 'sol'); await p.context().close(); }
    if (med(2)) { p = await sida(enhet, lang, VARLDAR(2, 9)); await loppBild(p, PR[1], 2, spara, 'natt'); await p.context().close(); }
    if (med(3)) {
      p = await sida(enhet, lang, VARLDAR(3, 5));
      await p.evaluate(() => document.getElementById('lvlRibbon').click()); await p.waitForTimeout(700);
      await p.evaluate(() => document.querySelector('.wtabs button[data-w="3"]')?.click()); await p.waitForTimeout(900);
      await rubrik(p, PR[2]); await spara(p, 3); await p.context().close();
    }
  }
  if (!PPO && (med(1) || med(2) || med(3))) {
  // 1 startskärmen
  p = await sida(enhet, lang, START);
  await rubrik(p, R[0]); await spara(p, 1);

  // 2 nedfarten i hoppbacken med perfekt hopp
  await p.evaluate(() => document.getElementById('btnPlay').click());
  await p.waitForFunction(() => window.__ss.G.me.drop?.u > 0.82, null, { timeout: 20000 });
  await p.keyboard.press('Space');
  await p.waitForTimeout(120);
  await rubrik(p, R[1]); await spara(p, 2);

  // 3 en volt i luften med de andra tomtarna
  await bot(p);
  await p.waitForFunction(() => { const R = window.__ss.G.me.R; return window.__ss.G.mode === 'run' && R.s > 60; }, null, { timeout: 90000 });
  await p.evaluate(() => { const G = window.__ss.G; setInterval(() => { window.__flipLock = G.mode === 'run' && G.me.R.air && G.me.R.airT < 0.5; }, 20); });
  const volt = await p.waitForFunction(() => { const G = window.__ss.G, R = G.me.R, a = Math.abs(R.rot) % 6.283; return G.mode === 'run' && R.air && a > 1.3 && a < 2.3; }, null, { timeout: 150000, polling: 'raf' }).then(() => true, () => false);
  if (!volt) fel.push(`${enhet}/${lang}: ingen volt fångad`);
  await rubrik(p, R[2]); await spara(p, 3);
  await p.context().close();
  }

  // 4 vänner: rummet med inbjudningar
  if (med(4)) {
  p = await sida(enhet, lang, { ...START, name: lang === 'sv' ? 'Carl' : 'Carl' });
  await p.evaluate(() => document.querySelector('.side-btn[data-panel=friends]').click());
  await p.waitForTimeout(600);
  await p.evaluate(() => document.getElementById('btnCreate').click());
  await p.waitForFunction(() => window.__ss.G.online?.me > 0, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(800);
  // koden slumpas; i butiksbilden visar vi alltid ett neutralt ord
  await p.evaluate(() => { const b = document.querySelector('.roomcode b'); if (b) b.textContent = 'SNOW'; });
  await rubrik(p, R[3]); await spara(p, 4);
  await p.context().close();
  }

  // 5 tomtarna (alla köpta, guld vald)
  if (med(5)) {
  p = await sida(enhet, lang, { ...START, level: 26, sel: 9, suit: 8, kop: { allsuits: true } });
  await p.evaluate(() => document.querySelector('.side-btn[data-panel=santas]').click());
  await p.waitForTimeout(800);
  await rubrik(p, R[4]); await spara(p, 5);
  await p.context().close();
  }

  // 6 resultat: vinst med tre stjärnor på en kort bana
  if (med(6)) {
  p = await sida(enhet, lang, { ...START, level: 3, sel: 2, up: { hill: 14, sled: 14, income: 6 } });
  await p.evaluate(() => document.getElementById('btnPlay').click());
  await p.waitForFunction(() => window.__ss.G.me.drop?.u > 0.82, null, { timeout: 20000 });
  await p.keyboard.press('Space'); await bot(p);
  await p.waitForSelector('#results:not([hidden])', { timeout: 240000 });
  await p.waitForTimeout(1300);
  await rubrik(p, R[5]); await spara(p, 6);
  await p.context().close();
  }

  // granskningsbilden för köpen: butiken
  if (process.env.GRANSKNING && enhet === 'iphone' && lang === 'en') {
    p = await sida(enhet, lang, { ...START, kop: {} });
    await p.evaluate(() => document.getElementById('btnCoins').click());
    await p.waitForTimeout(800);
    mkdirSync(`${ROOT}app/store/iap`, { recursive: true });
    const tmp = `${ROOT}app/store/iap/granskning.png`;
    await p.screenshot({ path: tmp });
    execFileSync('python', ['-c', `from PIL import Image; Image.open(r'${tmp}').convert('RGB').resize((1242, 2208)).save(r'${ROOT}app/store/iap/granskning.jpg', quality=90)`]);
    console.log('app/store/iap/granskning.jpg');
    await p.context().close();
  }
}
await browser.close();
console.log(fel.length ? 'FEL:\n' + fel.join('\n') : 'inga fel');
