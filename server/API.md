# Santa Surfers server – kontraktet mellan spelet och servern

Bas: `https://santasurfer.8bitcat.io` (Cloudflare Worker + SQLite-Durable Objects, gratisnivån; samma Worker nås också
på `https://santasurfer.pixelcity-kbk-push.workers.dev`). Allt är JSON, `POST`, CORS `*` (webbversionen på
8bitcat.github.io använder samma server). Svar `{ ok: true, ... }` eller `{ ok: false, fel: "..." }` med 4xx.
Klienten är `js/friends.js` (vänner/notiser) och `js/net.js` (reläet). `GET /` → `{ok:true, tjanst:"Santa Surfer"}`.

## Identitet

Spelet skapar själv `hemlig` (32 hex) första gången och sparar den (`localStorage` `santasurfer.friendSecret`). Den
skickas i varje anrop. Servern sparar bara `sha256(hemlig)`. Servern ger spelaren en **vänkod**: 6 tecken ur
`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. `namn` = spelarens namn i spelet (högst 16 tecken, servern kortar och tar bort
styrtecken och `<>`). Rumskoder är samma som reläets: **fyra bokstäver A–Z** (gemener görs om till versaler).

| Anrop | Kropp | Svar |
|---|---|---|
| `/registrera` | `{hemlig, namn, vervadAv?: kod}` | `{kod}` – skapar eller byter namn. `vervadAv` gäller bara första gången |
| `/token` | `{hemlig, token, lang}` | `{}` – telefonens APNs-token (en spelare kan ha flera telefoner, högst 5). `lang` väljer notisernas språk: `sv`, annars engelska. **Tom `token`** = notiserna avstängda: alla spelarens token glöms (`{borttagna: true}`) |
| `/van/lagg-till` | `{hemlig, kod}` | `{van:{kod, namn}}` – vänskap åt båda hållen direkt; push «X lade till dig som vän 🎄» |
| `/van/ta-bort` | `{hemlig, kod}` | `{}` – borta åt båda hållen |
| `/van/lista` | `{hemlig}` | `{vanner:[{kod, namn, inne, rum, bana}]}` – `inne` = hjärtslag < 2 min; `rum`/`bana` = det vännen skickade i senaste `/inne` (`null` när vännen inte är inne). De som är inne först, sedan i namnordning |
| `/inne` | `{hemlig, rum?, bana?}` | `{}` – hjärtslag var 60:e s när spelet syns. Första hjärtslaget efter > 30 min tystnad skickar push «X åker Santa Surfer just nu – häng med i backen! 🛷» till **alla vänner**, högst en gång per 3 timmar och vänpar, aldrig 21–08 svensk tid. Data `{typ:'inne', open:'rum', rum}` när `rum` är satt |
| `/bjud` | `{hemlig, till:[kod], rum, bana?}` | `{skickade}` – push «X bjuder in dig till ett lopp på {bana} – rum {rum} 🎅», data `{typ:'bjud', open:'rum', rum}` (ett tryck öppnar rummet). Koder som inte är vänner hoppas över. Går även på natten |
| `/present` | `{hemlig, till}` | `{}` – en julklapp på **100 mynt** i vännens brevlåda, högst en per avsändare, mottagare och dag (svensk tid). A→B och B→A räknas var för sig. Push «X gav dig en julklapp: 100 mynt! 🎁» (inte 21–08), data `{typ:'present', open:'brevlada'}` |
| `/brevlada` | `{hemlig}` | `{saker:[{id, typ:'mynt', belopp, fran, namn, varfor:'present'\|'vervning'}]}` – och tömmer lådan. `fran`/`namn` = vännens kod och namn |
| `/forsta-vinst` | `{hemlig}` | `{}` – spelaren vann sitt första lopp. Är spelaren värvad (`vervadAv`) och värvaren har < 10 belönade: **500 mynt** i värvarens brevlåda (`varfor:'vervning'`, `fran` = den värvade), en gång |

Gränser: högst 100 vänner, högst 20 inbjudningar per timme, högst 100 saker i en brevlåda. Push aldrig 21–08 svensk tid
utom `bjud` och vänförfrågan. Token som Apple svarar 410/`BadDeviceToken`/`Unregistered` på tas bort.

Förtydliganden:
- Felkoder: 400 trasig kropp/ogiltigt värde (t.ex. rum som inte är fyra bokstäver), 403 okänd `hemlig` (registrera
  först) eller inte vänner, 404 okänd vänkod eller adress, 429 en gräns är nådd (vänner, inbjudningar, julklapp i dag,
  full brevlåda).
- Alla anrop tar också `vanta: true` (bara för test): svaret får `push:[{till, typ, status, reason}]` med Apples svar.
- `/test/stada {nyckel, koder}` tar bort testspelare – bara med hemligheten `TEST_NYCKEL`, annars 403.

## Nyheter till spelare som varit borta (`/admin/nyhet`, EXPANSION.md E6)

`POST /admin/nyhet {nyckel, id, sv, en, minDagar?: 3, torr?: false, max?: 40, koder?: [kod]}` – bara med hemligheten
`ADMIN_NYCKEL` (annars 403). Nyckeln ligger i `.secrets/admin-nyckel.txt` (gitignorerad) och sätts med
`bash tools/server-deploy.sh --admin`. Skicka med `node tools/nyhet.mjs` (torrkörning) / `node tools/nyhet.mjs --skicka`.

- Mottagare: spelare med minst en telefon vars senaste hjärtslag (`/inne`; den som aldrig skickat ett räknas från
  registreringen) är **minst `minDagar` dagar** gammalt (0–365) och som **inte redan fått nyheten `id`**
  (`id` = 1–40 tecken `a–z 0–9 _ -`; spärren `sparr` typ `nyhet`, `fran` = id). En spelare får samma nyhet högst en gång.
- Text: `sv` till telefoner med `lang` sv, annars `en` (högst 178 tecken var). Push `{typ:'nyhet', id}`, collapse `nyhet-<id>`.
- **Aldrig 21–08 svensk tid**: då svarar servern `409 {fel:"nattspärr: …"}` (torrkörning går alltid, svaret har `natt`).
- `torr: true` skickar inget och sparar inget: `{torr, spelare, telefoner, redan, kvar}`.
- Annars högst `max` (≤ 40) telefoner per anrop (gratisnivåns gräns för utgående anrop): `{spelare, telefoner, redan,
  skickade, kvar, apple:{ok, fel}}` – anropa igen tills `kvar` = 0 (`tools/nyhet.mjs` gör det). `vanta: true` lägger
  Apples svar per telefon i `push`. `koder` begränsar mottagarna till de vänkoderna (för `test.mjs`).
- 400 vid ogiltigt `id`, saknad text eller `minDagar` utanför 0–365.
- Finns inte (fanns i Knuffrakan): `/lopp` (vänstreak) → 404.

## Spökåk (`/spok/*`, rapportens s2)

Ett spöke = en inspelning av ett lopp (`js/ghost.js`: base36-delta, 4 tal per 0,1 s). Banan heter `t<nivå>` (värld 1)
eller `w2:<nivå>` / `w3:<nivå>`. Störtlopp, Grand Prix och nätlopp har inga spöken.

- `POST /spok/spara {hemlig, bana, tid, data}` – sparar bara om `tid` (sekunder, 5–900) är bättre än spelarens förra
  på banan. `data` högst 30 000 tecken. Vänner som just blev omkörda får push `{typ:'spok', bana}` («Carl slog din tid
  på Bana 3 👻 Ta tillbaka den!», data `{open:'spok', bana}`), högst en per par och dag (`sparr` typ `spok`) och aldrig
  21–08. Svar `{sparad:true, forbi:<antal omkörda vänner>}`, eller `{sparad:false, basta}` om det gamla var bättre.
- `POST /spok/hamta {hemlig, bana, min?}` – vännen som ligger närmast före `min` (din bästa tid), annars den snabbaste.
  Svar `{spok:{kod, namn, tid, data} | null, antal}`.
- 400 vid ogiltig bana, tid eller data. `/test/stada` tar också bort testspelarnas spöken.

## Veckoligan (`/liga/*`, rapportens s7)

Veckan är ISO-veckan i UTC (`2026-W51`, måndag–måndag). Gruppen om 20 räknas fram i spelet (`js/liga.js`): spelaren,
upp till 8 vänner med poäng den veckan och datortomtar. Servern sparar bara poängen.

- `POST /liga/spara {hemlig, vecka, poang, div}` – sparar veckans poäng (0–200 000) och division (0 Brons … 3 Norrsken),
  bara uppåt. Svar `{sparad:true, poang}`, eller `{sparad:false, poang}` om servern redan har mer.
- `POST /liga/hamta {hemlig, vecka}` – vännerna med poäng den veckan, mest först (högst 20):
  `{vanner:[{kod, namn, poang, div}], jag:{poang, div} | null}`.
- 400 vid ogiltig vecka, poäng eller division. Rader äldre än 60 dagar städas bort. `/test/stada` tar också bort testspelarnas rader.

## Relä för rummen (oförändrat, `js/net.js`)

`wss://santasurfer.8bitcat.io/rum/ABCD?namn=Carl` (fyra versaler A–Z). En Durable Object per rumskod, högst 8 spelare
(den nionde får 409 i handslaget). JSON-text. Utan `Upgrade: websocket` → 426.

- Servern → klienten: `{t:'hej', id, alla:[{id, namn}], vard}` först, sedan `{t:'in', id, namn}` och
  `{t:'ut', id, vard}` när andra kommer och går. `vard` = lägsta id i rummet (värden bestämmer bana och startar).
- Allt en spelare skickar (ett JSON-objekt, högst 20 000 tecken) går till de andra som `{f: <avsändarens id>, d: <meddelandet>}`.
  Har meddelandet `till: <id>` går det bara dit. Annat än JSON-objekt ignoreras.
- Inget sparas: när sista spelaren går är rummet tomt och id:na börjar om på 1.

## Push (APNs)

Topic `io.eightbitcat.santasurfer`, produktion (`api.push.apple.com`). Varje push har
`aps.alert {title:'Santa Surfer', body}`, `sound: 'default'`, `apns-collapse-id` per typ+avsändare och egna fält `typ`
(`van`|`inne`|`bjud`|`present`|`nyhet`) och vid behov `open` (`'rum'`|`'brevlada'`), `rum`, `kod`.

| typ | sv | en |
|---|---|---|
| van | X lade till dig som vän 🎄 | X added you as a friend 🎄 |
| inne | X åker Santa Surfer just nu – häng med i backen! 🛷 | X is playing Santa Surfer right now – hop on a sled! 🛷 |
| bjud | X bjuder in dig till ett lopp på {bana} – rum {rum} 🎅 | X invites you to a race on {bana} – room {rum} 🎅 |
| present | X gav dig en julklapp: 100 mynt! 🎁 | X sent you a Christmas gift: 100 coins! 🎁 |

## Driftsätta och testa

```bash
bash tools/server-deploy.sh             # ny kod (Git Bash)
bash tools/server-deploy.sh --secrets   # första gången: APNS_KEY, TEST_NYCKEL och ADMIN_NYCKEL
bash tools/server-deploy.sh --admin     # ny kod + ADMIN_NYCKEL (för /admin/nyhet)
cd server && node test.mjs              # mot https://santasurfer.8bitcat.io (städar sina testspelare)
node test.mjs https://santasurfer.pixelcity-kbk-push.workers.dev
npm run dev & node test.mjs http://127.0.0.1:8799   # lokalt: ingen APNS_KEY, ingen städning
```

Push-tokens i testet är påhittade, så Apple svarar `400 BadDeviceToken` – det visar att JWT:n och nyckeln fungerar.
Mellan 21 och 08 svensk tid skickas inga push för inne och julklapp (nattspärren) – testet räknar med det.
