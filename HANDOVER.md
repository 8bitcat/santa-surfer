# Överlämning – Santa Surfer (avslutande, santa-surfer-30, 2026-12-17)

> **⚠ Kör inte `tools/slapp.mjs` och inte `git add -A` förrän mappen är ren.** Ocommittade filer från en annan session ligger
> kvar: `app/ios/App/CapApp-SPM/Package.swift`, `ios-linux/macho-sdk.py`, `ios-linux/mall/Info.plist` och 12 bilder i
> `app/store/event/candy/`. Rör dem inte. Släpp för hand och committa bara spelets egna filer (`git commit -- <sökvägar>`),
> som 0.6.1–0.14.0 gjordes.

## Läget nu

Inget arbete pågår i den här sessionen. Den har inget bakgrundsskal, ingen vakt och ingen loop. Det enda som väntar är Apple och
inskicket av 1.3, som tornet väcker en session för.

| Del | Läge |
|---|---|
| Spelet (självuppdatering) | 0.14.0 «Fjällvärlden» ute (73584a9) |
| App Store 1.2 (Pepparkaksbergen, 15 språk) | Inskickad 17 dec 00:14, WAITING_FOR_REVIEW 05:40. Produktsidetestet i eget inskick `10df1d16` |
| Bygge 1.3 (5) | VALID 17 dec 06:16, IN_BETA_TESTING, Carl INSTALLED. **Inte inskickad**: väntar tills 1.2 lämnat granskningen |
| Rapporten | https://kingensdator.taildec823.ts.net/rapport/santa-surfer/, tornets jobb 37/37 klara (`framsteg.mjs --lista`) |

## Klart i den här sessionen

- UX-kontroll och försäljningsanalys 16 dec (artefakt FFUVUUhNFqKEybhu4ppDva, rad i BESLUT.md 44bab1f). Rapporten blev mallen
  i `rules/rapport.md`, och tornets version ligger i `kontrolltorn/app/rapporter/santa-surfer/`.
- Andra sessioner byggde rapportens förslag i 0.7.0–0.14.0 och 1.3. 17 dec bockades alla 37 valda delar av i tornet, mot commitsen
  (u1–u4, p1–p5, m1, m3–m10, m12, m14, m16, a1, a2, a5–a9, s1–s9).

## Nästa steg (när tornet väcker)

1. **När 1.2 inte längre står i granskning** (godkänd eller avvisad): skicka in 1.3 (5) med
   `node app/tools/asc-app.mjs skicka --utan pass2` (AFTER_APPROVAL). `pass2` (Vinterspelens guldstege) skickas för sig när
   säsongen börjar 7 feb. Kör `asc-gamecenter.mjs koppla 1.3` före inskicket (topplistan Dagens lavin). Läs `D:\GamesProjects\NAMNVAL.md`
   före inskicket (namnbyte om mappen står med «ja (byt)»).
2. **När 1.3 är ute:** skapa ikonprovet med AppIcon-Fart (p3). Apple kräver att den andra ikonen finns i versionen som är ute.
3. Avvisas 1.2: läs Apples skäl, rätta, skicka om, och skicka sedan 1.3.

## Öppet

- **a3 namnskyltar** byggdes inte (DU-pilen finns via m7). Det ingick inte i Carls val, så det finns inget att göra om han inte väljer det.
- **p6 belöningsvideo** ingick inte i valet. Rapporten säger «inte nu».
- **GPU-köns ljud** (#38 job-000072 glaciärens musik/ljud, #54 job-000148 candy.m4a + heart/pig): ingen ny commit i `audio/` sedan 3fa548d.
  Kolla `git log -- audio` och slutet av `ai-ljud/ut-santa2-kedja.log` / `ut-santa3-kedja.log` (`efter: KLAR rc=0`). Är jobbet
  FAILED: kör samma `ai-ljud/santa2_start.cmd` / `santa3_start.cmd` med samma jobb-id (kommandot står överst i filen). Färdigt ljud
  släpps med nästa självuppdatering, för hand (se varningen överst).
- Inga frågor till Carl, ingen ny kostnad och inga prisändringar.

## Bevis

- BESLUT.md: rapporten (44bab1f), omgång 1–2 och 1.3 (b3-avsnittet överst), bygge 1.3 (5) VALID.
- Provskript i `tools/` (rapport-test, batch2-test, guide-test, w3-test m.fl.), skärmbilder i `shots/`.
- Rapportens skärmbilder och mätningar: `kontrolltorn/app/rapporter/santa-surfer/b/`.
