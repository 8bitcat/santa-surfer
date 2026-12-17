// Händelser i App Store (In-App Events) för Santa Surfer via API – kopierad från imperium/app/tools/asc-event.mjs
// (Kontrolltornet «Expandera allt» 2026-12-14, E5: händelsen som lanserar Norrskensglaciären). Syns på produktsidan,
// i sökresultaten och kan lyftas av Apple på fliken Spel. Nyckeln (94H7H2CY53) läses bara för att signera – skrivs aldrig ut.
//   node app/tools/asc-event.mjs lage                  händelserna och deras läge
//   node app/tools/asc-event.mjs skapa [id]            skapa/uppdatera händelsen, texterna och tiderna
//   node app/tools/asc-event.mjs bilder <id> <mapp>    kort.jpg (1920×1080) och sida.jpg (1080×1920), tas med tools/event-snap.mjs
//   node app/tools/asc-event.mjs skicka <id>           skicka händelsen till App Review
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846173985';   // Santa Surfer: Sled Race
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; } };

const LOC = { sv: 'sv', en: 'en-US', da: 'da', de: 'de-DE', es: 'es-ES', fi: 'fi', fr: 'fr-FR', it: 'it', nb: 'no', nl: 'nl-NL', pl: 'pl', pt: 'pt-BR', cs: 'cs', tr: 'tr', id: 'id' };
export const EVENTS = {
  // Norrskensveckan = spelets EVENT i js/save.js (18 dec – 6 jan): ett uppdrag och en gåva om dagen. Appen har inget
  // URL-schema (Apple kräver ändå deepLink), så länken går till webbspelet, där ?open=event öppnar Norrskensveckan
  // (js/main.js, 0.5.2). Nästa bygge bör få ett eget schema (santasurfer://). Syns från 15 dec (Apple: högst 14 dagar före start), 19 dagar.
  aurora: {
    ref: 'Norrskensveckan 2026', lank: 'https://8bitcat.github.io/santa-surfer/?open=event', badge: 'SPECIAL_EVENT', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2026-12-15T08:00:00Z', start: '2026-12-17T23:00:00Z', slut: '2027-01-06T22:59:00Z',
    text: {
      en: ['Aurora Week', 'A new glacier world under the northern lights', 'Race 15 night tracks on the Aurora Glacier, collect glowing orbs and get a new task and gift every day.'],
      sv: ['Norrskensveckan', 'En ny glaciärvärld under norrskenet', 'Kör 15 nattbanor på Norrskensglaciären, samla lysande kulor och få ett nytt uppdrag och en gåva varje dag.'],
    },
  },
  // Pepparkaksfesten = spelets EVENTS[1] i js/save.js (7–21 jan 2027), lanserar värld 3 Pepparkaksbergen (1.2).
  // 1.2 har URL-schemat santasurfer://, så länken öppnar händelsen i appen. Syns från 24 dec (högst 14 dagar före start).
  candy: {
    ref: 'Pepparkaksfesten 2027', lank: 'santasurfer://event', badge: 'MAJOR_UPDATE', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2026-12-24T08:00:00Z', start: '2027-01-06T23:00:00Z', slut: '2027-01-21T22:59:00Z',
    text: {
      en: ['Gingerbread Festival', 'A sweet new world opens in the sunset', 'Race 15 sunset tracks in Gingerbread Peaks, catch golden hearts and get a new task and gift every day.'],
      sv: ['Pepparkaksfesten', 'En söt ny värld öppnar i solnedgången', 'Kör 15 solnedgångsbanor i Pepparkaksbergen, fånga guldhjärtan och få ett nytt uppdrag och en gåva varje dag.'],
      da: ['Honningkagefesten', 'En sød ny verden åbner i solnedgangen', 'Kør 15 baner i Honningkagebjergene, fang guldhjerter og få en ny opgave og en gave hver dag.'],
      de: ['Lebkuchenfest', 'Eine süße neue Welt im Sonnenuntergang', 'Fahre 15 Strecken in den Lebkuchenbergen, fang goldene Herzen und hol dir täglich Aufgabe und Geschenk.'],
      es: ['Fiesta del Jengibre', 'Un dulce mundo nuevo al atardecer', 'Corre 15 pistas en los Picos de Jengibre, atrapa corazones dorados y gana una misión y un regalo al día.'],
      fi: ['Piparkakkujuhla', 'Makea uusi maailma auringonlaskussa', 'Laske 15 rataa Piparkakkuvuorilla, nappaa kultaisia sydämiä ja saa joka päivä uusi tehtävä ja lahja.'],
      fr: ['Fête du pain d’épice', 'Un monde sucré au coucher du soleil', 'Dévale 15 pistes des Monts Pain d’épice, attrape des cœurs dorés et gagne une mission et un cadeau par jour.'],
      it: ['Festa del Pan di Zenzero', 'Un dolce mondo nuovo al tramonto', 'Sfreccia su 15 piste nei Picchi di Pan di Zenzero, prendi cuori d’oro e ricevi missione e regalo ogni giorno.'],
      nb: ['Pepperkakefesten', 'En søt ny verden åpner i solnedgangen', 'Kjør 15 løyper i Pepperkakefjellene, fang gullhjerter og få et nytt oppdrag og en gave hver dag.'],
      nl: ['Peperkoekfeest', 'Een zoete nieuwe wereld bij zonsondergang', 'Race over 15 banen in de Peperkoekbergen, vang gouden harten en krijg elke dag een opdracht en een cadeau.'],
      pl: ['Piernikowy Festiwal', 'Słodki nowy świat o zachodzie słońca', 'Ścigaj się na 15 trasach Piernikowych Szczytów, łap złote serca i odbieraj codziennie zadanie i prezent.'],
      pt: ['Festa do Gengibre', 'Um doce mundo novo ao pôr do sol', 'Corra em 15 pistas nos Picos de Gengibre, pegue corações dourados e ganhe uma missão e um presente por dia.'],
      cs: ['Perníkový festival', 'Sladký nový svět při západu slunce', 'Projeď 15 tratí v Perníkových horách, chytej zlatá srdce a každý den získej nový úkol a dárek.'],
      tr: ['Kurabiye Festivali', 'Gün batımında tatlı yeni bir dünya', 'Kurabiye Dağları’nda 15 pistte yarış, altın kalpleri topla, her gün yeni bir görev ve hediye kazan.'],
      id: ['Festival Kue Jahe', 'Dunia baru yang manis saat senja', 'Balapan di 15 lintasan Puncak Kue Jahe, tangkap hati emas, dan dapatkan misi serta hadiah tiap hari.'],
    },
  },
  // Vinterspelen = spelets EVENTS 'vinterspelen' i js/save.js (7 feb – 8 mars 2027, sportlovet), lanserar värld 4 Fjällvärlden
  // (rapportens s5) och Tomtepassets säsong 2. Syns från 24 jan (högst 14 dagar före start). santasurfer://event öppnar händelsen.
  vinterspelen: {
    ref: 'Vinterspelen 2027', lank: 'santasurfer://event', badge: 'MAJOR_UPDATE', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2027-01-24T08:00:00Z', start: '2027-02-06T23:00:00Z', slut: '2027-03-08T22:59:00Z',
    text: {
      en: ["Winter Games", "A new mountain world for the winter break", "Race 15 alpine tracks in the Mountain World, grab gold medals and get a new task and gift every day."],
      sv: ["Vinterspelen", "En ny fjällvärld hela sportlovet", "Kör 15 alpina banor i Fjällvärlden, ta guldmedaljer och få ett nytt uppdrag och en gåva varje dag."],
      da: ["Vinterlegene", "En ny fjeldverden hele vinterferien", "Kør 15 alpine baner i Fjeldverdenen, tag guldmedaljer og få en ny opgave og en gave hver dag."],
      de: ["Winterspiele", "Eine neue Bergwelt für die Winterferien", "Fahre 15 Alpenstrecken in der Bergwelt, hol Goldmedaillen und täglich eine Aufgabe und ein Geschenk."],
      es: ["Juegos de Invierno", "Un nuevo mundo de montaña para el invierno", "Corre 15 pistas alpinas en el Mundo de Montaña, gana medallas de oro y una misión y un regalo al día."],
      fi: ["Talvikisat", "Uusi tunturimaailma koko hiihtolomaksi", "Laske 15 alppirataa Tunturimaailmassa, nappaa kultamitaleja ja saa joka päivä uusi tehtävä ja lahja."],
      fr: ["Jeux d'hiver", "Un nouveau monde de montagne cet hiver", "Dévale 15 pistes alpines du Monde Montagne, gagne des médailles d’or, une mission et un cadeau par jour."],
      it: ["Giochi Invernali", "Un nuovo mondo di montagna per l’inverno", "Sfreccia su 15 piste alpine nel Mondo Montagna, prendi medaglie d’oro e ricevi missione e regalo ogni giorno."],
      nb: ["Vinterlekene", "En ny fjellverden hele vinterferien", "Kjør 15 alpine løyper i Fjellverdenen, ta gullmedaljer og få et nytt oppdrag og en gave hver dag."],
      nl: ["Winterspelen", "Een nieuwe bergwereld voor de wintervakantie", "Race over 15 alpine banen in de Bergwereld, pak gouden medailles en krijg elke dag een opdracht en cadeau."],
      pl: ["Igrzyska Zimowe", "Nowy górski świat na ferie zimowe", "Ścigaj się na 15 alpejskich trasach Świata Gór, zdobywaj złote medale i codziennie zadanie i prezent."],
      pt: ["Jogos de Inverno", "Um novo mundo de montanha para o inverno", "Corra em 15 pistas alpinas no Mundo da Montanha, ganhe medalhas de ouro e uma missão e um presente por dia."],
      cs: ["Zimní hry", "Nový horský svět na jarní prázdniny", "Projeď 15 alpských tratí v Horském světě, sbírej zlaté medaile a každý den získej nový úkol a dárek."],
      tr: ["Kış Oyunları", "Kış tatili için yeni bir dağ dünyası", "Dağ Dünyası’nda 15 alp pistinde yarış, altın madalyaları topla, her gün yeni bir görev ve hediye kazan."],
      id: ["Pesta Musim Dingin", "Dunia gunung baru untuk liburan musim dingin", "Balapan di 15 lintasan alpen Dunia Gunung, raih medali emas, dan dapatkan misi serta hadiah tiap hari."],
    },
  },
};
// inga emojier (Apple) och högst 31 dagar
for (const [id, E] of Object.entries(EVENTS)) {
  if (/\p{Extended_Pictographic}/u.test(JSON.stringify(E.text))) throw new Error(`${id}: emojier i texten`);
  if ((new Date(E.slut) - new Date(E.start)) / 864e5 > 31) throw new Error(`${id}: längre än 31 dagar`);
}
for (const [id, E] of Object.entries(EVENTS)) for (const [l, [n, k, lang]] of Object.entries(E.text)) {
  if ([...n].length > 30 || [...k].length > 50 || [...lang].length > 120) throw new Error(`${id} ${l}: ${[...n].length}/30 ${[...k].length}/50 ${[...lang].length}/120`);
}

const finns = async () => alla(`/v1/apps/${APP}/appEvents?limit=50`);
const [, , cmd, a1, a2] = process.argv;
if (cmd === 'lage') {
  for (const e of await finns()) {
    console.log(e.id, e.attributes.referenceName, e.attributes.eventState, e.attributes.badge);
    // bildernas läge per språk (COMPLETE = klar hos Apple)
    const lage = {};
    for (const l of await alla(`/v1/appEvents/${e.id}/localizations?limit=50`)) {
      for (const s of await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`)) {
        const k = `${s.attributes.appEventAssetType} ${s.attributes.assetDeliveryState?.state}`;
        (lage[k] ||= []).push(l.attributes.locale);
      }
    }
    for (const [k, v] of Object.entries(lage)) console.log(`  ${k}: ${v.length} (${v.join(' ')})`);
  }
}
if (cmd === 'skapa') {
  // bara länderna där appen finns (Kina m.fl. är otillgängliga och ska inte få händelsen heller)
  const tillg = (await get(`/v1/apps/${APP}/appAvailabilityV2`)).data;
  const terr = (await alla(`/v2/appAvailabilities/${tillg.id}/territoryAvailabilities?limit=200&include=territory`))
    .filter((t) => t.attributes.available).map((t) => t.relationships?.territory?.data?.id).filter(Boolean);
  if (terr.length < 10) throw new Error(`för få länder (${terr.length}) – kolla tillgängligheten`);
  console.log(`länder: ${terr.length}${terr.includes('CHN') ? ' (MED Kina)' : ' (utan Kina)'}`);
  const har = await finns();
  if (a1 && !EVENTS[a1]) throw new Error(`okänd händelse: ${a1}`);
  for (const [id, E] of Object.entries(EVENTS).filter(([id]) => !a1 || id === a1)) {
    let ev = har.find((x) => x.attributes.referenceName === E.ref);
    const attrs = { referenceName: E.ref, ...(E.lank ? { deepLink: E.lank } : {}), badge: E.badge, primaryLocale: 'en-US', priority: E.priority, purpose: E.purpose, purchaseRequirement: 'NO_COST_ASSOCIATED',
      territorySchedules: [{ territories: terr, publishStart: E.publish, eventStart: E.start, eventEnd: E.slut }] };
    await steg(`händelse ${id}`, async () => {
      if (ev) { await call('PATCH', `/v1/appEvents/${ev.id}`, { data: { type: 'appEvents', id: ev.id, attributes: attrs } }); return `uppdaterad ${ev.id}`; }
      ev = (await call('POST', '/v1/appEvents', { data: { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      return `skapad ${ev.id}`;
    });
    if (!ev) continue;
    const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
    for (const [l, [name, shortDescription, longDescription]] of Object.entries(E.text)) {
      const locale = LOC[l], f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${id} ${locale}`, async () => {
        if (f) { await call('PATCH', `/v1/appEventLocalizations/${f.id}`, { data: { type: 'appEventLocalizations', id: f.id, attributes: { name, shortDescription, longDescription } } }); return 'uppdaterad'; }
        await call('POST', '/v1/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale, name, shortDescription, longDescription }, relationships: { appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
        return 'ny';
      });
    }
  }
}
if (cmd === 'bilder') {
  const E = EVENTS[a1], mapp = a2;
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte – kör skapa först');
  const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
  for (const l of lok) {
    for (const [typ, fil] of [['EVENT_CARD', 'kort.jpg'], ['EVENT_DETAILS_PAGE', 'sida.jpg']]) {
      const loc = l.attributes.locale, egen = path.join(mapp, loc, fil), fall = path.join(mapp, fil);
      const f = fs.existsSync(egen) ? egen : fall;
      await steg(`  ${a1} ${loc} ${typ}`, async () => {
        const gamla = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`);
        for (const g of gamla.filter((x) => x.attributes.appEventAssetType === typ)) await call('DELETE', `/v1/appEventScreenshots/${g.id}`);
        const buf = fs.readFileSync(f);
        const res = (await call('POST', '/v1/appEventScreenshots', { data: { type: 'appEventScreenshots', attributes: { fileName: path.basename(f), fileSize: buf.length, appEventAssetType: typ }, relationships: { appEventLocalization: { data: { type: 'appEventLocalizations', id: l.id } } } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/appEventScreenshots/${res.id}`, { data: { type: 'appEventScreenshots', id: res.id, attributes: { uploaded: true } } });
        return path.relative(mapp, f);
      });
    }
  }
}
if (cmd === 'skicka') {
  const E = EVENTS[a1];
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte');
  await steg(`${a1} → App Review`, async () => {
    // återanvänd ett osänt utkast (Apple låter inte tomma utkast avbrytas), annars ett nytt
    const utkast = (await alla(`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&limit=50`)).find((r) => r.attributes.state === 'READY_FOR_REVIEW');
    const sub = utkast ? { data: utkast } : await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.data.id } }, appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
    await call('PATCH', `/v1/reviewSubmissions/${sub.data.id}`, { data: { type: 'reviewSubmissions', id: sub.data.id, attributes: { submitted: true } } });
    return `inskickad (${sub.data.id})`;
  });
}
