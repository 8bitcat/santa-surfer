// Produktsidetest (Product Page Optimization, grundregel bonus 13) för Santa Surfer via App Store Connect API.
// Ett test med en variant («treatment») mot dagens produktsida: andra skärmbilder (nya världarna först). Apple visar
// varianten för en andel av besökarna och mäter nedladdningar. Testet granskas av App Review (asc-app.mjs skicka tar
// med det i samma inskick som appversionen) och startas när det är godkänt.
// Nyckeln (94H7H2CY53) läses bara för att signera – skrivs aldrig ut.
//   node app/tools/asc-ppo.mjs lage                     testen, deras läge och varianter
//   node app/tools/asc-ppo.mjs skapa                    skapa testet + varianten + språken + bilderna ur app/store/ppo/<spelspråk>/
//   node app/tools/asc-ppo.mjs skapa --om               byt ut bilderna i varianten
//   node app/tools/asc-ppo.mjs skicka                   eget inskick för testet (får inte ligga i appversionens)
//   node app/tools/asc-ppo.mjs starta                   starta ett godkänt test (Apple kräver att det är godkänt först)
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6846173985';   // Santa Surfer: Sled Race
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const args = process.argv.slice(2), cmd = args[0] || 'lage';

// testet: namn (syns bara i App Store Connect), andel besökare som ser varianten (Apples rekommendation för ett test: 50 %)
const TEST = { name: 'Nya världar först (1.2)', trafficProportion: 50 };
const VARIANT = 'Nya världar först';
// App Store-språk → spelets språkmapp (samma som SPELSPRAK i asc-app.mjs)
const SPRAK = { 'en-US': 'en', sv: 'sv', da: 'da', 'de-DE': 'de', 'es-ES': 'es', fi: 'fi', 'fr-FR': 'fr', it: 'it', no: 'nb', 'nl-NL': 'nl', pl: 'pl', 'pt-BR': 'pt', cs: 'cs', tr: 'tr', id: 'id' };
// samma bildstorlekar som produktsidan (asc-app.mjs BILDSET)
const BILDSET = [
  { typ: 'APP_IPHONE_61', prefix: 'iphone-' },
  { typ: 'APP_IPAD_PRO_3GEN_129', prefix: 'ipad-' },
];

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n - 60, exp: n + 1140, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body, forsok = 0) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  // nyckeln delas av alla app-sessioner: vid 429 vänta och försök igen
  if (r.status === 429 && forsok < 6) { await new Promise((res) => setTimeout(res, 20000 * (forsok + 1))); return call(method, p, body, forsok + 1); }
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const rel = (type, id) => ({ data: { type, id } });
async function alla(p) { const out = []; let next = p; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }

const testen = () => alla(`/v1/apps/${APP}/appStoreVersionExperimentsV2?limit=50`);
const varianter = (xid) => alla(`/v2/appStoreVersionExperiments/${xid}/appStoreVersionExperimentTreatments?limit=50`);
const sprakAv = (tid) => alla(`/v1/appStoreVersionExperimentTreatments/${tid}/appStoreVersionExperimentTreatmentLocalizations?limit=50`);

async function laddaUppBild(setId, fil) {
  const buf = fs.readFileSync(fil), fileName = path.basename(fil);
  const r = await call('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { appScreenshotSet: rel('appScreenshotSets', setId) } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen av ${fileName}: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/appScreenshots/${r.data.id}`, { data: { type: 'appScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 30; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const st = (await call('GET', `/v1/appScreenshots/${r.data.id}`)).data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return 'COMPLETE';
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)}`;
  }
  return 'väntar fortfarande';
}

if (cmd === 'lage') {
  const xs = await testen();
  if (!xs.length) console.log('inga produktsidetest');
  for (const x of xs) {
    const a = x.attributes;
    console.log(`${x.id}  ${a.name}  ${a.state}  ${a.trafficProportion} %${a.startDate ? '  start ' + a.startDate : ''}${a.endDate ? '  slut ' + a.endDate : ''}`);
    for (const t of await varianter(x.id)) {
      const lok = await sprakAv(t.id);
      console.log(`  variant ${t.attributes.name}: ${lok.length} språk (${lok.map((l) => l.attributes.locale).join(', ')})`);
    }
  }
} else if (cmd === 'skapa') {
  const mapp = path.join(ROT, 'store', 'ppo');
  if (!fs.existsSync(mapp)) throw new Error(`${mapp} saknas – ta bilderna först (PPO=1 node tools/storebilder.mjs all)`);
  let x = (await testen()).find((e) => e.attributes.name === TEST.name);
  if (!x) {
    x = (await call('POST', '/v2/appStoreVersionExperiments', { data: { type: 'appStoreVersionExperiments', attributes: { ...TEST, platform: 'IOS' }, relationships: { app: rel('apps', APP) } } })).data;
    console.log(`✓ test skapat ${x.id}`);
  } else console.log(`✓ testet finns ${x.id} (${x.attributes.state})`);
  let t = (await varianter(x.id)).find((v) => v.attributes.name === VARIANT);
  if (!t) {
    t = (await call('POST', '/v1/appStoreVersionExperimentTreatments', { data: { type: 'appStoreVersionExperimentTreatments', attributes: { name: VARIANT }, relationships: { appStoreVersionExperimentV2: rel('appStoreVersionExperiments', x.id) } } })).data;
    console.log(`✓ variant skapad ${t.id}`);
  } else console.log(`✓ varianten finns ${t.id}`);
  const lok = await sprakAv(t.id);
  for (const [locale, sp] of Object.entries(SPRAK)) {
    const dir = path.join(mapp, sp);
    if (!fs.existsSync(dir)) { console.log(`- ${locale}: ingen mapp store/ppo/${sp}, hoppar över`); continue; }
    let l = lok.find((v) => v.attributes.locale === locale);
    // testet gäller versionen som är ute: ett språk som den versionen saknar (1.1 har bara en-US och sv) går inte att lägga till
    if (!l) try { l = (await call('POST', '/v1/appStoreVersionExperimentTreatmentLocalizations', { data: { type: 'appStoreVersionExperimentTreatmentLocalizations', attributes: { locale }, relationships: { appStoreVersionExperimentTreatment: rel('appStoreVersionExperimentTreatments', t.id) } } })).data; }
    catch (e) { if (e.status === 409 && /not configured in app version/i.test(e.message)) { console.log(`- ${locale}: finns inte i versionen som är ute, hoppar över`); continue; } throw e; }
    const sets = await alla(`/v1/appStoreVersionExperimentTreatmentLocalizations/${l.id}/appScreenshotSets?limit=50`);
    for (const B of BILDSET) {
      const filer = fs.readdirSync(dir).filter((f) => f.startsWith(B.prefix) && f.endsWith('.png')).sort((a, b) => +a.split('-')[1].split('.')[0] - +b.split('-')[1].split('.')[0]).slice(0, 10);
      if (!filer.length) { console.log(`- ${locale} ${B.typ}: inga ${B.prefix}*.png`); continue; }
      let set = sets.find((s) => s.attributes.screenshotDisplayType === B.typ);
      if (!set) set = (await call('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: B.typ }, relationships: { appStoreVersionExperimentTreatmentLocalization: rel('appStoreVersionExperimentTreatmentLocalizations', l.id) } } })).data;
      const gamla = await alla(`/v1/appScreenshotSets/${set.id}/appScreenshots`);
      if (gamla.length && !args.includes('--om')) { console.log(`- ${locale} ${B.typ}: ${gamla.length} bilder finns (--om byter)`); continue; }
      for (const g of gamla) await call('DELETE', `/v1/appScreenshots/${g.id}`);
      const ut = []; for (const f of filer) ut.push(await laddaUppBild(set.id, path.join(dir, f)));
      const fel = ut.filter((s) => s !== 'COMPLETE');
      console.log(`${fel.length ? '✗' : '✓'} ${locale} ${B.typ}: ${filer.length} bilder${fel.length ? ' – ' + fel.join('; ') : ''}`);
      if (fel.length) process.exitCode = 1;
    }
  }
  console.log('Klart. Testet följer med nästa «node app/tools/asc-app.mjs skicka» och startas med «asc-ppo.mjs starta» när det är godkänt.');
} else if (cmd === 'skicka') {
  // Apple tar inte ett produktsidetest i samma inskick som en appversion («Only one of appStoreVersion or
  // appStoreVersionExperimentV2»), så testet får ett eget inskick. Går det inte medan en version granskas: kör igen efteråt.
  const x = (await testen()).find((e) => e.attributes.name === TEST.name);
  if (!x) throw new Error('inget test – kör skapa');
  if (!['PREPARE_FOR_SUBMISSION', 'READY_FOR_REVIEW', 'REJECTED'].includes(x.attributes.state)) { console.log(`- testet är ${x.attributes.state}, inget att skicka`); process.exit(0); }
  const rs = (await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: rel('apps', APP) } } })).data;
  await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: rel('reviewSubmissions', rs.id), appStoreVersionExperimentV2: rel('appStoreVersionExperiments', x.id) } } });
  await call('PATCH', `/v1/reviewSubmissions/${rs.id}`, { data: { type: 'reviewSubmissions', id: rs.id, attributes: { submitted: true } } });
  console.log(`✓ produktsidetestet inskickat (${rs.id.slice(0, 8)}). Starta det med «asc-ppo.mjs starta» när det är godkänt.`);
} else if (cmd === 'starta') {
  const x = (await testen()).find((e) => e.attributes.name === TEST.name);
  if (!x) throw new Error('inget test – kör skapa');
  if (x.attributes.state !== 'ACCEPTED') { console.log(`- testet är ${x.attributes.state}, inte godkänt än`); process.exit(0); }
  await call('PATCH', `/v2/appStoreVersionExperiments/${x.id}`, { data: { type: 'appStoreVersionExperiments', id: x.id, attributes: { started: true } } });
  console.log(`✓ testet startat ${x.id}`);
} else {
  console.log('använd: lage | skapa [--om] | skicka | starta');
  process.exit(2);
}
