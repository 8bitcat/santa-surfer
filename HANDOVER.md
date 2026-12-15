# Överlämning – Santa Surfer

Varje session som arbetat i mappen har ett eget avsnitt. Skriv bara i ditt eget.

## AI-ljud (santa-surfer-9b, 2026-12-15, Kontrolltornet start-1797341241550)

**Klart och committat (bara audio/):**
- 7220dd1: 48 röstrepliker för Norrskensglaciärens rivaler isbjorn, uggla, alva och frostjatte (Kokoro, Whisper-kontrollerade).
- 3fa548d: 48 röstrepliker för Pepparkaksbergens rivaler marsipan, polkagris, sockerfe och kakkung (Kokoro).
- d593f05: BESLUT.md.

**Pågår, fristående (överlever att sessionerna stängs):**

| Kö | Jobb | Gör | Startfil / logg |
|---|---|---|---|
| gpu #38 | job-000072 | aurora.m4a, orb/bear/unlock/icecrack, Orpheus-röster för isbjorn + alva | `ai-ljud/santa2_start.cmd`, `ai-ljud/ut-santa2-kedja.log` |
| gpu #54 | job-000148 | candy.m4a, heart/pig | `ai-ljud/santa3_start.cmd`, `ai-ljud/ut-santa3-kedja.log` |

- Båda körs med `jobb.mjs kor`, som väntar på turen och har en stoppvakt. Kedjan skriver dessutom en vaktrad var
  5:e minut (`ut-santa2-vakt.log`, `ut-santa3-vakt.log`).
- När GPU-delen är klar kör kedjan `santa2_efter.sh` / `santa3_efter.sh` (CPU). Den väljer tagningar efter mått,
  kodar till `audio/`, committar BARA `audio/sfx`, `audio/music` och `audio/voice` med `git commit -- <sökvägar>` och
  meddelar tornet med `klart.mjs`.

**För den som släpper (e5):**
- js/audio.js har nycklarna för de nya rösterna och heart/pig (e5, 4995907). Bygge 1.2 (bygg:111) tar med rösterna.
  candy.m4a och heart/pig följer med självuppdateringen efter 1.2.
- Ljudet från köerna når spelarna med nästa självuppdatering efter att commiten finns. Kör `tools/slapp.mjs` först när
  mappen är ren, eftersom den gör `git add -A`.
- Gick en kedja fel: se loggen ovan. Starta om med samma startfil och jobb-id, så hoppar den över färdiga filer.
  Startkommandot står överst i `.cmd`-filen.

## 15 språk i App Store (santa-surfer-b2, 2026-12-15, Kontrolltornet start-1797341231552)

**Klart i App Store Connect (version 1.2, PREPARE_FOR_SUBMISSION, AFTER_APPROVAL):**
- Texter på 15 språk (en-US, sv, da, de-DE, es-ES, fi, fr-FR, it, no, nl-NL, pl, pt-BR, cs, tr, id): namn, undertitel,
  beskrivning, nyckelord, kampanjtext och «Nyheter» (värld 3 + 15 språk). Källor: `app/appstore-en.md`, `app/appstore.md`,
  `app/store/sprak/<locale>.md`. Granskningsanteckningen (en-US) säger 15 språk och nämner de nya köpen.
- Köp: alla 12 har namn och beskrivning på 15 språk (`app/store/sprak/data/<locale>.json` → `asc-iap.mjs allt`).
  De nya `candy` $2.99, `sweetkit` $1.99 och `coins4` $19.99 är READY_TO_SUBMIT med granskningsbild
  (`app/store/iap/granskning-pepparkak.jpg`, `granskning-coins4.jpg`). De godkända köpen har nya språkversioner som
  följer med inskicket (`asc-app.mjs skicka` tar med varje köp med en version i PREPARE_FOR_SUBMISSION).
- Game Center: 18 prestationer (5 nya à 20 p, totalt 1000) och 4 topplistor (ny: `santasurfer.lb.candystars`) på
  15 språk, med bilder (`app/tools/gamecenter-bilder.py`). Kör `asc-gamecenter.mjs koppla 1.2` före inskicket så
  att de nya följer med.
- Skärmbilder på 1.2: en-US och sv behåller 1.0-bilderna, och de 13 nya språken har samma sex motiv på sitt språk
  (`tools/storebilder.mjs <lang>`, iPhone 6,1" + iPad 13").
- PPO-bilder: `app/store/ppo/<spelspråk>/` (bild 1 Pepparkaksbergen, 2 glaciären, 3 kartan med tre världar, 4–6 som
  kontrollen) för e5:s `asc-ppo.mjs`. Ligger i .gitignore (~400 MB) och tas fram igen med
  `PPO=1 node tools/storebilder.mjs <lang>`.

**För den som skickar in (e5):**
- Kör inte stora ASC-jobb samtidigt: nyckeln 94H7H2CY53 delas av alla app-sessioner, och 429 kom ofta 15 dec.
  asc-app, asc-iap och asc-gamecenter väntar och försöker igen själva.
- `asc-app.mjs koll` visar läget per språk (beskrivning, bilder).
