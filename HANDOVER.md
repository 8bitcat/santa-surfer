# Överlämning – Santa Surfer (avslutande, kingensdator-compressed-spark, 2026-12-22 em: inget pågår, omritningen tas av en session med Opus 5.6)

> **⚠ Kör inte `tools/slapp.mjs` och inte `git add -A` förrän mappen är ren.** Ocommittade filer från andra sessioner ligger
> kvar: `app/ios/App/CapApp-SPM/Package.swift`, `app/tools/asc-ppo.mjs`, `ios-linux/macho-sdk.py`, `ios-linux/mall/Info.plist`,
> `tools/storebilder.mjs` och bilderna i `app/store/event/candy/` och `app/store/event/fjall/`. Rör dem inte. Släpp för hand och
> committa bara spelets egna filer (`git commit -- <sökvägar>`).

## Läget nu

Inget arbete pågår. Sessionen har inget bakgrundsskal, ingen vakt, ingen loop och inget jobb i byggkön eller på grafikkortet.
Det som väntar är inskicket av pass2 7 feb 2027 och ikonprovet nu när 1.3 är ute.

| Del | Läge |
|---|---|
| Spelet (självuppdatering) | 0.14.1 «Köp- och felmätning» ute (79d1f05) |
| App Store 1.2 (Pepparkaksbergen) | READY_FOR_SALE (19 dec) |
| App Store 1.3 (5) | Ute (App Store-läget 22 dec). Köpen skinneon, skincane, skinrainbow, pass1 och fjall APPROVED |
| Köpet pass2 | READY_TO_SUBMIT, granskningsnot satt 22 dec, skickas 7 feb 2027 |
| Rapporten | https://kingensdator.taildec823.ts.net/rapport/santa-surfer/, 37/37 valda delar klara |

Ikonprovet (p3) är inte gjort. `app/tools/asc-ppo.mjs` har ocommittade ändringar från en annan session, så kolla först att ingen
annan session redan arbetar med produktsidetestet.

## Nästa steg (när tornet väcker)

1. **1.3 är ute (22 dec):** skapa ikonprovet med AppIcon-Fart (p3). Apple kräver att den andra ikonen finns i versionen som är ute.
2. **7 feb 2027 (Vinterspelen börjar):** `node app/tools/asc-iap.mjs skicka pass2`. Köpet står READY_TO_SUBMIT med en egen
   granskningsnot (satt 22 dec). Det skickas inte förr, eftersom granskaren inte kan hitta guldstegen före säsongen (BESLUT 22 dec).
   Kolla först att högst ett annat inskick väntar.
3. **Omritningen (OMRITNING.md, tornets start-1797944677166, 22 dec 14:02) är INTE påbörjad.** Uppdraget kräver modellen
   Opus 5.6 (claude-opus-5-6). Sessionen som väcktes (kingensdator-compressed-spark) kör Opus 5.5 (claude-opus-5-5), så den ritade
   inget. Väck en session med Opus 5.6 och följ D:\GamesProjects\OMRITNING.md. Tornsidan:
   `kontrolltorn\app\rapporter\santa-surfer-omritning\index.html`. När den är klar:
   `node D:/GamesProjects/kontrolltorn/app/tools/framsteg.mjs --id omritning --klar santa-surfer`, och svara KLAR till «Mapp för implementerade rapporter».
4. **Nästa App Store-bygge:** ta med Stats8Brygga (TestFlight-kanalen, README steg 4), enligt BESLUT 19 dec.
5. Läs `D:\GamesProjects\NAMNVAL.md` före varje nytt inskick (står «behåll» 19 dec).

## Öppet

- **a3 namnskyltar** och **p6 belöningsvideo** ingick inte i Carls val. Inget att göra om han inte väljer dem.
- **GPU-köns ljud** (#38 glaciärens musik/ljud, #54 candy.m4a + heart/pig): ingen ny commit i `audio/` sedan 3fa548d, och
  kedjeloggarna `ai-ljud/ut-santa2-kedja.log` / `ut-santa3-kedja.log` finns inte i mappen. Kolla i tornets jobblista
  (`node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs`) om jobben finns kvar innan något startas om.
- `rapport-test.mjs` stannar på #btnMenu utanför skärmen mitt i loppet (fanns redan i 0.14.0, BESLUT 19 dec).
- Inga frågor till Carl, ingen ny kostnad och inga prisändringar.

## Bevis

- BESLUT.md: 1.3 (5) inskickad (27595ab), 0.14.1 köp- och felmätning (79d1f05), rapporten och omgångarna 1–2.
- Provskript i `tools/` (stats8-test 18/18, skin-test 12/12, rapport-test, batch2-test, guide-test), skärmbilder i `shots/`.
- Rapportens skärmbilder och mätningar: `kontrolltorn/app/rapporter/santa-surfer/b/`.
