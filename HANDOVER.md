# Överlämning – Santa Surfer

> **⚠ Kör inte `tools/slapp.mjs` just nu (16 dec, ljudfix-sessionen).** Mappen har ocommittade ändringar från en annan
> session: `ios-linux/macho-sdk.py`, `ios-linux/mall/Info.plist`, `ios-linux/paketera.sh` och 12 bilder i
> `app/store/event/candy/`. `slapp.mjs` kör `git add -A` och skulle ta med dem i släppcommiten. Rör inte filerna.
> Ägaren committar dem först. Ljudfixen 0.6.1 «Ljudet spelas nu på iPhone» släpptes därför för hand (1a93fd3, BESLUT.md).

Varje session som arbetat i mappen har ett eget avsnitt. Skriv bara i ditt eget.

## AI-ljud (santa-surfer-9b, 2026-12-15, Kontrolltornet start-1797341241550) – avslutad

**Läget nu:** sessionen är klar. Inget körs i den. Två GPU-jobb väntar i kön, fristående under `jobb.mjs kor`, båda
QUEUED kl. 21:09 och vid liv.

**Klart och committat (bara audio/):**
- 7220dd1: 48 röstrepliker för Norrskensglaciärens rivaler isbjorn, uggla, alva och frostjatte (Kokoro, Whisper-kontrollerade).
- 3fa548d: 48 röstrepliker för Pepparkaksbergens rivaler marsipan, polkagris, sockerfe och kakkung (Kokoro).
- js/audio.js har nycklarna för alla nya röster och heart/pig (e5, 4995907). Bygge 1.2 (bygg:111) tar med rösterna.
- Beslut: BESLUT.md (d593f05).

**Väntar på grafikkortet (inget att göra för en session):**

| Kö | Jobb | Exekverare | Gör | Startfil / logg |
|---|---|---|---|---|
| gpu #38 | job-000072 | node PID 115412 | aurora.m4a, orb/bear/unlock/icecrack, Orpheus-röster för isbjorn + alva | `ai-ljud/santa2_start.cmd`, `ai-ljud/ut-santa2-kedja.log` |
| gpu #54 | job-000148 | node PID 55060 | candy.m4a, heart/pig | `ai-ljud/santa3_start.cmd`, `ai-ljud/ut-santa3-kedja.log` |

- Vakter: köns stoppvakt i `jobb.mjs kor`, och kedjan skriver en rad var 5:e minut (`ai-ljud/ut-santa2-vakt.log`,
  `ut-santa3-vakt.log`).
- När GPU-delen är klar kör kedjan `santa2_efter.sh` / `santa3_efter.sh` (CPU):
  - väljer tagningar efter mått och kodar till `audio/`;
  - committar BARA `audio/sfx`, `audio/music` och `audio/voice` med `git commit -- <sökvägar>`;
  - meddelar tornet med `klart.mjs`.

**Nästa steg när tornet väcker någon (jobbet klart):**
1. Kolla att commiten «feat(ljud): Norrskensglaciärens …» / «… Pepparkaksbergens loppmusik candy.m4a …» finns
   (`git log -- audio`), och slutet av loggen (`efter: KLAR rc=0`; rc=1 = något saknas, raden «SAKNAS:» säger vad).
2. Släpp ljudet med nästa självuppdatering: `node tools/slapp.mjs <x.y.z> "AI-musik för glaciären/Pepparkaksbergen"`.
   Kör den bara när `git status` är ren, eftersom den gör `git add -A`. e5 äger släppet.
3. Har jobbet blivit FAILED: kör samma `.cmd` igen med samma jobb-id (kommandot står överst i filen). Färdiga filer
   hoppas över.

**Öppna frågor:** inga. Ingen ny kostnad och inga prisändringar.

**Bevis:** commits ovan; röstvalen med Whisper-transkript i `ai-ljud/santa-rost2/ut/val.json` och
`ai-ljud/santa-rost3/ut/val.json`; spektrogram i `ut/ark_<figur>.png`; röstbeskrivningar i `audio/README.md`.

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
