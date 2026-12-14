// Skickar en nyhet som push till spelare som inte varit inne på några dagar (server /admin/nyhet, API.md).
// Adminnyckeln läses ur .secrets/admin-nyckel.txt (gitignorerad) och skrivs aldrig ut.
//   node tools/nyhet.mjs                       torrkörning: hur många spelare och telefoner som skulle få nyheten
//   node tools/nyhet.mjs --skicka              skicka på riktigt (i omgångar om 40 telefoner tills alla fått den)
//   --id norrskensglaciaren  --min-dagar 3  --sv "…"  --en "…"  --server https://santasurfer.8bitcat.io
// En spelare får samma nyhet (id) högst en gång. Servern vägrar 21–08 svensk tid (torrkörningen går alltid).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const BAS = opt('server', 'https://santasurfer.8bitcat.io').replace(/\/$/, '');
const SKICKA = args.includes('--skicka');
const kropp = {
  id: opt('id', 'norrskensglaciaren'),
  minDagar: Number(opt('min-dagar', 3)),
  sv: opt('sv', 'Ny värld öppen: Norrskensglaciären! 🌌 15 nya banor, isbjörnar och norrskenskulor väntar på dig.'),
  en: opt('en', 'A new world is open: Aurora Glacier! 🌌 15 new levels, polar bears and aurora orbs are waiting for you.'),
};
let nyckel;
try { nyckel = fs.readFileSync(path.join(ROT, '.secrets', 'admin-nyckel.txt'), 'utf8').trim(); } catch {
  console.error('saknar .secrets/admin-nyckel.txt – kör bash tools/server-deploy.sh --admin'); process.exit(1);
}
const anrop = async (extra) => {
  const r = await fetch(`${BAS}/admin/nyhet`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nyckel, ...kropp, ...extra }) });
  return { status: r.status, j: await r.json().catch(() => ({})) };
};

console.log(`nyhet «${kropp.id}» till spelare borta ≥ ${kropp.minDagar} dagar (${BAS})\n  sv: ${kropp.sv}\n  en: ${kropp.en}`);
if (!SKICKA) {
  const { status, j } = await anrop({ torr: true });
  if (status !== 200) { console.error(`FEL ${status}: ${j.fel || JSON.stringify(j)}`); process.exit(1); }
  console.log(`TORRKÖRNING: ${j.spelare} spelare (${j.telefoner} telefoner) skulle få den; ${j.redan} har redan fått den.${j.natt ? ' (Nu är det natt i Sverige – att skicka på riktigt vägras till 08.00.)' : ''}`);
  console.log('Skicka på riktigt: node tools/nyhet.mjs --skicka');
  process.exit(0);
}
let summa = 0, appleOk = 0, appleFel = 0;
for (let varv = 0; varv < 500; varv++) {
  const { status, j } = await anrop({});
  if (status !== 200) { console.error(`FEL ${status}: ${j.fel || JSON.stringify(j)}`); process.exit(1); }
  summa += j.skickade || 0; appleOk += j.apple?.ok || 0; appleFel += j.apple?.fel || 0;
  console.log(`omgång ${varv + 1}: ${j.skickade} spelare, Apple ok ${j.apple?.ok || 0} / fel ${j.apple?.fel || 0}, kvar ${j.kvar}`);
  if (!j.kvar || !j.skickade) break;
}
console.log(`KLART: ${summa} spelare fick nyheten (Apple tog emot ${appleOk}, ${appleFel} telefoner svarade fel och glömdes).`);
