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
