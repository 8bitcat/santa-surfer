// Testar Santa Surfers server (API.md) med tre påhittade spelare «test-…» och JSON-reläet för rummen. Node 22, inget ramverk.
//   node test.mjs                                               # mot https://santasurfer.8bitcat.io
//   node test.mjs https://santasurfer.pixelcity-kbk-push.workers.dev
//   node test.mjs http://127.0.0.1:8799                         # mot `npm run dev` (ingen APNS_KEY, ingen städning)
// Testspelarna tas bort på slutet med /test/stada (nyckeln i C:\Users\palss\.secrets\santasurfer-test.txt).
// /admin/nyhet provas bara mot testspelarna (koder) med adminnyckeln i ../.secrets/admin-nyckel.txt.
// Push-tokens är påhittade: Apple svarar BadDeviceToken (400), och servern glömmer dem.
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const BAS = (process.argv[2] || 'https://santasurfer.8bitcat.io').replace(/\/$/, '');
const WSBAS = BAS.replace(/^http/, 'ws');
const LOKAL = /\/\/(127\.0\.0\.1|localhost)[:/]/.test(BAS + '/');
let NYCKEL = '';
try { NYCKEL = readFileSync('C:/Users/palss/.secrets/santasurfer-test.txt', 'utf8').trim(); } catch { /* ingen städning */ }
let ADMIN = '';   // /admin/nyhet (tools/server-deploy.sh --admin skapar den)
try { ADMIN = readFileSync(new URL('../.secrets/admin-nyckel.txt', import.meta.url), 'utf8').trim(); } catch { /* bara 403-provet */ }

let antalOk = 0, antalFel = 0;
const ok = (v, text) => { console.log((v ? '✓ ' : '✗ ') + text); if (v) antalOk++; else antalFel++; };
async function api(vag, body) {
  const r = await fetch(BAS + vag, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, j: await r.json().catch(() => ({})) };
}
const hemlig = () => randomBytes(16).toString('hex');
const token = () => randomBytes(32).toString('hex');
// Apple svarar BadDeviceToken på påhittade token och servern glömmer dem – ge en ny före varje push-test
const nyToken = (p, lang = 'sv') => api('/token', { hemlig: p.h, token: token(), lang });
const pushText = (p) => (p || []).map((x) => `${x.typ}→${x.status}${x.reason ? ' ' + x.reason : ''}`).join(', ') || 'ingen push';
// på riktigt: Apple ska ha tagit emot JWT:n (400 BadDeviceToken = nyckeln fungerar, token påhittad). Lokalt: ingen nyckel.
const appleSvarade = (p) => LOKAL || (p || []).every((x) => x.status === 400 && x.reason === 'BadDeviceToken');
const timme = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Stockholm', hour: '2-digit', hourCycle: 'h23' }).format(new Date());
const natt = timme >= 21 || timme < 8;
console.log(`Server: ${BAS}${LOKAL ? ' (lokalt)' : ''}`);
if (natt) console.log(`(klockan är ${timme} i Sverige – nattspärr: inga push för inne/present)`);

const koder = [];
try {
  // ---------- identitet ----------
  console.log('\n— Identitet');
  const A = { h: hemlig() }, B = { h: hemlig() }, C = { h: hemlig() };
  const rot = await fetch(BAS + '/');
  ok(rot.status === 200 && (await rot.json()).tjanst === 'Santa Surfer', 'GET / svarar {tjanst:"Santa Surfer"}');
  let r = await api('/registrera', { hemlig: A.h, namn: 'test-Anna' });
  ok(r.status === 200 && r.j.ok && /^[A-HJ-NP-Z2-9]{6}$/.test(r.j.kod), `A registrerad, kod ${r.j.kod}`);
  A.kod = r.j.kod; koder.push(A.kod);
  r = await api('/registrera', { hemlig: B.h, namn: 'test-Bo\u0007<b>', vervadAv: A.kod.toLowerCase() });
  B.kod = r.j.kod; koder.push(B.kod);
  ok(r.status === 200 && B.kod && B.kod !== A.kod, `B registrerad (värvad av A), kod ${B.kod}`);
  r = await api('/registrera', { hemlig: C.h, namn: 'test-Cia med ett mycket långt namn' });
  C.kod = r.j.kod; koder.push(C.kod);
  ok(r.status === 200 && C.kod, `C registrerad, kod ${C.kod}`);
  r = await api('/registrera', { hemlig: A.h, namn: 'test-Anna2' });
  ok(r.j.kod === A.kod, 'A byter namn – samma kod');
  ok((await api('/van/lista', { hemlig: 'nej' })).status === 400, 'trasig hemlig → 400');
  ok((await api('/van/lista', { hemlig: hemlig() })).status === 403, 'okänd hemlig → 403');
  ok((await api('/finns-inte', { hemlig: A.h })).status === 404, 'okänd adress → 404');
  for (const gammal of ['/lopp', '/rekord']) ok((await api(gammal, { hemlig: A.h })).status === 404, `${gammal} finns inte i Santa Surfer → 404`);
  for (const [p, lang] of [[A, 'sv'], [B, 'sv'], [C, 'en']]) {
    r = await api('/token', { hemlig: p.h, token: token(), lang });
    ok(r.status === 200 && r.j.ok, `token sparad (${lang})`);
  }
  ok((await api('/token', { hemlig: A.h, token: 'xyz', lang: 'sv' })).status === 400, 'ogiltig token → 400');

  // ---------- vänner ----------
  console.log('\n— Vänner');
  r = await api('/van/lagg-till', { hemlig: A.h, kod: B.kod, vanta: true });
  ok(r.status === 200 && r.j.van?.kod === B.kod && r.j.van?.namn === 'test-Bob', `A lägger till B → ${JSON.stringify(r.j.van)} (namnet tvättat)`);
  ok(r.j.push?.length === 1 && r.j.push[0].typ === 'van' && r.j.push[0].till === B.kod && appleSvarade(r.j.push), `push «lade till dig» till B: ${pushText(r.j.push)}`);
  r = await api('/van/lagg-till', { hemlig: A.h, kod: C.kod.toLowerCase() });
  ok(r.status === 200 && r.j.van?.namn === 'test-Cia med ett', `A lägger till C → namn kortat till 16 tecken «${r.j.van?.namn}»`);
  ok((await api('/van/lagg-till', { hemlig: A.h, kod: A.kod })).status === 400, 'lägga till sig själv → 400');
  ok((await api('/van/lagg-till', { hemlig: A.h, kod: 'ZZZZZZ' })).status === 404, 'okänd kod → 404');
  r = await api('/inne', { hemlig: B.h, rum: 'abcd', bana: 'Pepparkaksbacken' });
  ok(r.status === 200 && r.j.ok, 'B hjärtslag med rum abcd, bana Pepparkaksbacken');
  r = await api('/van/lista', { hemlig: A.h });
  const lb = r.j.vanner?.find((v) => v.kod === B.kod), lc = r.j.vanner?.find((v) => v.kod === C.kod);
  ok(r.j.vanner?.length === 2 && r.j.vanner[0].kod === B.kod && lb?.inne === true && lb?.rum === 'ABCD' && lb?.bana === 'Pepparkaksbacken',
    `A:s lista: B först och inne, rum ${lb?.rum}, bana ${lb?.bana}`);
  ok(lc && lc.inne === false && lc.rum === null && lc.bana === null, `A:s lista: C inte inne (rum ${lc?.rum})`);
  ok((await api('/van/lista', { hemlig: B.h })).j.vanner?.[0]?.kod === A.kod, 'vänskapen gäller åt båda hållen (B ser A)');
  r = await api('/inne', { hemlig: C.h, rum: 'PUBLIK' });
  ok(r.status === 200 && (await api('/van/lista', { hemlig: A.h })).j.vanner?.find((v) => v.kod === C.kod)?.rum === null, 'ogiltigt rum i /inne sparas inte (rum null)');

  // ---------- bjud ----------
  console.log('\n— Bjud');
  await nyToken(B); await nyToken(C, 'en');
  r = await api('/bjud', { hemlig: A.h, till: [B.kod, C.kod, 'ZZZZZZ'], rum: 'TEST', bana: 'Nordpolen', vanta: true });
  const tillBjud = new Set((r.j.push || []).map((x) => x.till));
  ok(r.status === 200 && r.j.skickade === 2 && tillBjud.size === 2 && tillBjud.has(B.kod) && tillBjud.has(C.kod) && r.j.push.every((x) => x.typ === 'bjud') && appleSvarade(r.j.push),
    `A bjuder B och C (och en okänd) → skickade ${r.j.skickade}, push: ${pushText(r.j.push)}`);
  ok((await api('/bjud', { hemlig: A.h, till: [B.kod], rum: 'AB1', bana: 'x' })).status === 400, 'ogiltigt rum → 400');
  r = await api('/bjud', { hemlig: B.h, till: [C.kod], rum: 'TEST' });
  ok(r.status === 200 && r.j.skickade === 0, 'bjuda en som inte är vän → skickade 0');

  // ---------- inne → «din vän åker» ----------
  console.log('\n— Hjärtslag och «din vän åker»');
  await nyToken(B); await nyToken(C, 'en');
  r = await api('/inne', { hemlig: A.h, rum: 'TEST', bana: 'Nordpolen', vanta: true });
  const tillInne = new Set((r.j.push || []).map((x) => x.till));
  if (natt) ok(r.status === 200 && !r.j.push, 'nattspärr: ingen inne-push');
  else ok(r.status === 200 && r.j.push?.length === 2 && tillInne.has(B.kod) && tillInne.has(C.kod) && r.j.push.every((x) => x.typ === 'inne') && appleSvarade(r.j.push),
    `A:s första hjärtslag → push till B och C: ${pushText(r.j.push)}`);
  r = await api('/inne', { hemlig: A.h, vanta: true });
  ok(r.status === 200 && !r.j.push, 'andra hjärtslaget → ingen push');

  // ---------- present → brevlåda ----------
  console.log('\n— Julklapp och brevlåda');
  await nyToken(B);
  r = await api('/present', { hemlig: A.h, till: B.kod, vanta: true });
  ok(r.status === 200 && r.j.ok && (natt ? !r.j.push : r.j.push?.length === 1 && r.j.push[0].typ === 'present' && appleSvarade(r.j.push)),
    `A skickar julklapp till B, push: ${pushText(r.j.push)}`);
  ok((await api('/present', { hemlig: A.h, till: B.kod })).status === 429, 'andra julklappen samma dag → 429');
  ok((await api('/present', { hemlig: B.h, till: C.kod })).status === 403, 'julklapp till icke-vän → 403');
  r = await api('/present', { hemlig: B.h, till: A.kod });
  ok(r.status === 200, 'B skickar tillbaka till A (A→B och B→A räknas var för sig)');
  r = await api('/brevlada', { hemlig: B.h });
  const s0 = r.j.saker?.[0];
  ok(r.j.saker?.length === 1 && s0.typ === 'mynt' && s0.belopp === 100 && s0.fran === A.kod && s0.namn === 'test-Anna2' && s0.varfor === 'present' && s0.id,
    `B:s brevlåda: ${JSON.stringify(r.j.saker)}`);
  ok((await api('/brevlada', { hemlig: B.h })).j.saker?.length === 0, 'brevlådan tömd');
  r = await api('/brevlada', { hemlig: A.h });
  ok(r.j.saker?.length === 1 && r.j.saker[0].belopp === 100 && r.j.saker[0].fran === B.kod, `A:s brevlåda: ${JSON.stringify(r.j.saker)}`);

  // ---------- första vinsten med värvning ----------
  console.log('\n— Första vunna loppet och värvning');
  r = await api('/forsta-vinst', { hemlig: B.h });
  ok(r.status === 200 && r.j.ok, 'B vinner sitt första lopp');
  const ga = (await api('/brevlada', { hemlig: A.h })).j.saker, gb = (await api('/brevlada', { hemlig: B.h })).j.saker;
  ok(ga?.length === 1 && ga[0].typ === 'mynt' && ga[0].belopp === 500 && ga[0].varfor === 'vervning' && ga[0].fran === B.kod, `A (värvaren) fick ${JSON.stringify(ga)}`);
  ok(gb?.length === 0, 'B (värvad) får inget');
  await api('/forsta-vinst', { hemlig: B.h });
  await api('/forsta-vinst', { hemlig: C.h });
  ok((await api('/brevlada', { hemlig: A.h })).j.saker?.length === 0, 'en gång: andra /forsta-vinst och en ovärvad spelare ger inget');

  // ---------- spökåk (s2) ----------
  console.log('\n— Spökåk');
  const sd = '1,2,3,4,a,-b,c,d';
  r = await api('/spok/spara', { hemlig: A.h, bana: 't7', tid: 40, data: sd });
  ok(r.status === 200 && r.j.sparad === true && r.j.forbi === 0, 'A sparar sitt spöke på bana 7 (40 s)');
  r = await api('/spok/spara', { hemlig: A.h, bana: 't7', tid: 45, data: sd });
  ok(r.status === 200 && r.j.sparad === false && r.j.basta === 40, 'sämre tid sparas inte');
  r = await api('/spok/spara', { hemlig: B.h, bana: 't7', tid: 42, data: sd });
  ok(r.status === 200 && r.j.sparad && r.j.forbi === 0, 'B sparar 42 s (A är snabbare, ingen notis)');
  r = await api('/spok/hamta', { hemlig: B.h, bana: 't7', min: 42 });
  ok(r.j.spok?.kod === A.kod && r.j.spok.tid === 40 && r.j.spok.data === sd && r.j.antal === 1, `B hämtar vännen före sig: ${r.j.spok?.namn} ${r.j.spok?.tid} s`);
  await nyToken(A);
  r = await api('/spok/spara', { hemlig: B.h, bana: 't7', tid: 38, data: sd, vanta: true });
  ok(r.status === 200 && r.j.forbi === 1 && (natt ? !r.j.push : r.j.push?.length === 1 && r.j.push[0].typ === 'spok' && appleSvarade(r.j.push)), `B slår A:s tid (38 s), notis till A: ${pushText(r.j.push)}`);
  r = await api('/spok/spara', { hemlig: B.h, bana: 't7', tid: 37, data: sd, vanta: true });
  ok(r.status === 200 && r.j.forbi === 0 && !r.j.push, 'B förbättrar igen: A redan passerad, ingen ny notis');
  r = await api('/spok/hamta', { hemlig: A.h, bana: 't7', min: 40 });
  ok(r.j.spok?.kod === B.kod && r.j.spok.tid === 37, 'A hämtar B (37 s)');
  r = await api('/spok/hamta', { hemlig: C.h, bana: 't7' });
  ok(r.j.spok?.kod === A.kod && r.j.antal === 1, 'C ser bara sina vänners spöken (A, inte B)');
  ok((await api('/spok/hamta', { hemlig: A.h, bana: 'w2:3' })).j.spok === null, 'ingen vän på glaciärbana 3 → spok null');
  ok((await api('/spok/spara', { hemlig: A.h, bana: 'x', tid: 40, data: sd })).status === 400, 'ogiltig bana → 400');
  ok((await api('/spok/spara', { hemlig: A.h, bana: 't8', tid: 40, data: 'A<B' })).status === 400, 'ogiltigt spöke → 400');
  ok((await api('/spok/spara', { hemlig: A.h, bana: 't8', tid: 2, data: sd })).status === 400, 'orimlig tid → 400');

  // ---------- Veckoligan (s7) ----------
  console.log('\n— Veckoligan');
  r = await api('/liga/spara', { hemlig: A.h, vecka: '2026-W51', poang: 340, div: 1 });
  ok(r.status === 200 && r.j.sparad === true && r.j.poang === 340, 'A sparar 340 poäng vecka 51');
  r = await api('/liga/spara', { hemlig: A.h, vecka: '2026-W51', poang: 200, div: 1 });
  ok(r.status === 200 && r.j.sparad === false && r.j.poang === 340, 'lägre poäng skriver inte över');
  r = await api('/liga/spara', { hemlig: B.h, vecka: '2026-W51', poang: 90, div: 0 });
  ok(r.status === 200 && r.j.sparad === true, 'B sparar 90 poäng');
  r = await api('/liga/hamta', { hemlig: B.h, vecka: '2026-W51' });
  ok(r.status === 200 && r.j.vanner?.length === 1 && r.j.vanner[0].kod === A.kod && r.j.vanner[0].poang === 340 && r.j.jag?.poang === 90, `B ser vännen A (${r.j.vanner?.[0]?.namn} ${r.j.vanner?.[0]?.poang}) och sig själv (90)`);
  r = await api('/liga/hamta', { hemlig: C.h, vecka: '2026-W51' });
  ok(r.j.vanner?.length === 1 && r.j.vanner[0].kod === A.kod && r.j.jag === null, 'C ser bara sina vänner (A, inte B)');
  ok((await api('/liga/hamta', { hemlig: A.h, vecka: '2026-W50' })).j.vanner?.length === 0, 'annan vecka → inga vänner');
  ok((await api('/liga/spara', { hemlig: A.h, vecka: '2026-51', poang: 5, div: 0 })).status === 400, 'ogiltig vecka → 400');
  ok((await api('/liga/spara', { hemlig: A.h, vecka: '2026-W51', poang: -3, div: 0 })).status === 400, 'negativa poäng → 400');
  ok((await api('/liga/spara', { hemlig: A.h, vecka: '2026-W51', poang: 5, div: 7 })).status === 400, 'ogiltig division → 400');

  // ---------- ta bort vän ----------
  console.log('\n— Ta bort vän');
  r = await api('/van/ta-bort', { hemlig: A.h, kod: C.kod });
  ok(r.status === 200 && (await api('/van/lista', { hemlig: A.h })).j.vanner?.length === 1 && (await api('/van/lista', { hemlig: C.h })).j.vanner?.length === 0,
    'A tar bort C → borta åt båda hållen');

  // ---------- notiser av ----------
  console.log('\n— Notiser av (tom token)');
  r = await api('/token', { hemlig: A.h, token: '' });
  ok(r.status === 200 && r.j.borttagna === true, `A skickar tom token → ${JSON.stringify(r.j)}`);
  r = await api('/van/lagg-till', { hemlig: C.h, kod: A.kod, vanta: true });
  ok(r.status === 200 && !r.j.push, `C lägger till A → ingen push (A har inga telefoner kvar): ${pushText(r.j.push)}`);

  // ---------- /admin/nyhet (bara testspelarna: koder, så att inga riktiga spelare får något) ----------
  console.log('\n— Nyhet till spelare som varit borta (/admin/nyhet)');
  const nyhet = { id: 'test-' + randomBytes(4).toString('hex'), sv: 'Testnyhet 🌌', en: 'Test news 🌌', minDagar: 0, koder: [A.kod, B.kod, C.kod] };
  ok((await api('/admin/nyhet', { ...nyhet, nyckel: 'fel', torr: true })).status === 403, '/admin/nyhet med fel nyckel → 403');
  if (ADMIN) {
    await nyToken(B); await nyToken(C, 'en');
    ok((await api('/admin/nyhet', { ...nyhet, nyckel: ADMIN, id: 'å ä' , torr: true })).status === 400, 'ogiltigt id → 400');
    r = await api('/admin/nyhet', { ...nyhet, nyckel: ADMIN, minDagar: 3, torr: true });
    ok(r.status === 200 && r.j.torr && r.j.spelare === 0, `minDagar 3: testspelarna var nyss inne → ${r.j.spelare} spelare`);
    r = await api('/admin/nyhet', { ...nyhet, nyckel: ADMIN, torr: true });
    ok(r.status === 200 && r.j.torr && r.j.spelare === 2 && r.j.telefoner === 2 && r.j.redan === 0 && !r.j.push,
      `torrkörning minDagar 0: ${r.j.spelare} spelare, ${r.j.telefoner} telefoner (A har ingen telefon), inget skickat`);
    r = await api('/admin/nyhet', { ...nyhet, nyckel: ADMIN, vanta: true });
    if (natt) ok(r.status === 409 && /nattspärr/.test(r.j.fel || ''), `nattspärr: skicka vägras → ${r.status} «${r.j.fel}»`);
    else {
      const till = new Set((r.j.push || []).map((x) => x.till));
      ok(r.status === 200 && r.j.skickade === 2 && r.j.kvar === 0 && till.has(B.kod) && till.has(C.kod) && r.j.push.every((x) => x.typ === 'nyhet') && appleSvarade(r.j.push),
        `skickad till B och C: ${pushText(r.j.push)}`);
      await nyToken(B); await nyToken(C, 'en');
      r = await api('/admin/nyhet', { ...nyhet, nyckel: ADMIN, torr: true });
      ok(r.status === 200 && r.j.spelare === 0 && r.j.redan === 2, `samma nyhet igen → ${r.j.spelare} spelare, ${r.j.redan} har redan fått den`);
    }
  } else console.log('(ingen adminnyckel i .secrets/admin-nyckel.txt – bara 403-provet)');
} catch (e) {
  ok(false, 'undantag: ' + (e.stack || e));
}

// ---------- reläet (JSON-text, oförändrat protokoll från js/net.js) ----------
console.log('\n— Relä');
function oppna(rum, namn) {
  const ws = new WebSocket(`${WSBAS}/rum/${rum}?namn=${encodeURIComponent(namn)}`);
  const k = { ws, in: [], vantare: [] };
  ws.onmessage = (e) => { const m = JSON.parse(e.data); const v = k.vantare.shift(); if (v) v(m); else k.in.push(m); };
  // (ett nekat handslag, t.ex. 409 fullt, ger bara 'error' i Node – inget 'close')
  k.stangd = new Promise((res) => { ws.onclose = (e) => res(e.code); ws.onerror = () => res('fel'); });
  // (en väntare som gett upp tas bort, så att ett sent meddelande inte försvinner)
  k.nasta = (ms = 15000) => k.in.length ? Promise.resolve(k.in.shift()) : new Promise((res) => {
    const v = (m) => { clearTimeout(t); res(m); };
    const t = setTimeout(() => { k.vantare = k.vantare.filter((x) => x !== v); res(null); }, ms);
    k.vantare.push(v);
  });
  k.tyst = async (ms = 800) => { await new Promise((r) => setTimeout(r, ms)); return k.in.length === 0; };
  return k;
}
try {
  const rum = Array.from(randomBytes(4), (b) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[b % 26]).join('');
  const r426 = await fetch(`${BAS}/rum/${rum}`);
  ok(r426.status === 426, `GET /rum/${rum} utan websocket → ${r426.status}`);
  const p1 = oppna(rum, 'test-Ett');
  let m = await p1.nasta();
  ok(m?.t === 'hej' && m.id === 1 && m.vard === 1 && m.alla?.length === 1 && m.alla[0].namn === 'test-Ett', `spelare 1 → ${JSON.stringify(m)} (rum ${rum})`);
  const p2 = oppna(rum, 'test-<Två>');
  m = await p2.nasta();
  ok(m?.t === 'hej' && m.id === 2 && m.vard === 1 && m.alla?.length === 2, `spelare 2 → ${JSON.stringify(m)}`);
  m = await p1.nasta();
  ok(m?.t === 'in' && m.id === 2 && m.namn === 'test-Två', `spelare 1 får ${JSON.stringify(m)} (namnet tvättat)`);
  p1.ws.send(JSON.stringify({ t: 'start', bana: 3 }));
  m = await p2.nasta();
  ok(m?.f === 1 && m.d?.t === 'start' && m.d.bana === 3, `1 → alla: spelare 2 får ${JSON.stringify(m)}`);
  ok(await p1.tyst(300), 'avsändaren får inte sitt eget meddelande');
  const p3 = oppna(rum, 'test-Tre');
  ok((await p3.nasta())?.id === 3 && (await p1.nasta())?.t === 'in' && (await p2.nasta())?.t === 'in', 'spelare 3 in, de andra får {t:"in"}');
  p1.ws.send(JSON.stringify({ t: 'info', till: 3 }));
  m = await p3.nasta();
  ok(m?.f === 1 && m.d?.till === 3 && await p2.tyst(), `meddelande med till:3 → bara spelare 3 (${JSON.stringify(m)})`);
  p2.ws.send('inte json'); p2.ws.send('[1,2]');
  ok(await p1.tyst(500) && await p3.tyst(1), 'annat än JSON-objekt ignoreras');
  p1.ws.close(1000);
  const [u2, u3] = await Promise.all([p2.nasta(), p3.nasta()]);
  ok(u2?.t === 'ut' && u2.id === 1 && u2.vard === 2 && u3?.t === 'ut' && u3.vard === 2, `spelare 1 går → ${JSON.stringify(u2)} (ny värd 2)`);
  // fullt: högst 8 i rummet
  const fler = [];
  for (let i = 0; i < 6; i++) { const p = oppna(rum, 'test-' + i); fler.push(p); await p.nasta(); }
  const kod = await Promise.race([oppna(rum, 'test-nio').stangd, new Promise((r) => setTimeout(() => r('timeout'), 20000))]);
  ok(kod !== 'timeout' && kod !== 1000, `spelare nummer 9 nekas (rummet fullt, handslaget → ${kod})`);
  for (const p of [p2, p3, ...fler]) p.ws.close(1000);
} catch (e) {
  ok(false, 'relä-undantag: ' + (e.stack || e));
}

// ---------- städa ----------
console.log('\n— Städning');
if (LOKAL) console.log('(lokalt – ingen städning, den lokala databasen är bara för prov)');
else if (NYCKEL && koder.length) {
  const r = await api('/test/stada', { nyckel: NYCKEL, koder });
  ok(r.status === 200 && r.j.borttagna === koder.length, `testspelarna borttagna: ${r.j.borttagna}`);
} else console.log('(ingen testnyckel – testspelarna «test-…» ligger kvar)');
ok((await api('/test/stada', { nyckel: 'fel', koder })).status === 403, '/test/stada med fel nyckel → 403');

console.log(`\n${antalOk} ok, ${antalFel} fel`);
process.exit(antalFel ? 1 : 0);
