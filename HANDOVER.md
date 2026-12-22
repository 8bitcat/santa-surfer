# Överlämning – Santa Surfer (omritningen klar 2026-12-22, Opus 5.6)

> **⚠ Kör inte `tools/slapp.mjs` och inte `git add -A` förrän mappen är ren.** Ocommittade filer från andra sessioner ligger
> kvar: `app/ios/App/CapApp-SPM/Package.swift`, `app/tools/asc-ppo.mjs`, `ios-linux/macho-sdk.py`, `ios-linux/mall/Info.plist`,
> `tools/storebilder.mjs` och bilderna i `app/store/event/candy/` och `app/store/event/fjall/`. Rör dem inte. Släpp med
> `bash tools/slapp-egna.sh <version> "<rubrik>" "<vad>"`, som bara tar med spelets egna filer.

## Läget nu

All grafik är omritad (BESLUT 22 dec). Före och efter: https://kingensdator.taildec823.ts.net/rapport/santa-surfer-omritning/

| Del | Läge |
|---|---|
| Spelet (självuppdatering) | 0.15.2 «Helt ny grafik» ute |
| App Store 1.3 (5) | Ute |
| App Store 1.4 (6) | Inskickad 22 dec sent (inskick 81eba213), AFTER_APPROVAL. Ny appikon och nya App Store-bilder på 15 språk |
| Köpet pass2 | READY_TO_SUBMIT, skickas 7 feb 2027 (hålls utanför 1.4) |
| Rapporten | https://kingensdator.taildec823.ts.net/rapport/santa-surfer/, 37/37 valda delar klara |

## Nästa steg (när tornet väcker)

1. **När 1.4 är ute: produktsidetestet «Ikon och nya världar (1.3)»** (f4bcfe8a, PREPARE_FOR_SUBMISSION, inte startat). Varianten «Nya världar
   först» har bilder med den gamla grafiken. Ta nya med `PPO=1 node tools/storebilder.mjs all` (servern på 8964), sedan
   `node app/tools/asc-ppo.mjs skapa --om`, `skicka` och `starta`. AppIcon-Fart finns omritad i 1.4.
   `app/tools/asc-ppo.mjs` har ocommittade ändringar från en annan session.
2. **7 feb 2027 (Vinterspelen börjar):** `node app/tools/asc-iap.mjs skicka pass2`. Kolla först att högst ett annat inskick väntar.
3. **App Store-bilder på alla språk:** `node tools/storebilder-alla.mjs en,sv,… 4` (stänger webbläsare som hänger), sedan `asc-app.mjs bilder --om`.
4. Läs `D:\GamesProjects\NAMNVAL.md` före varje nytt inskick (står «behåll» 22 dec).

## Öppet

- **a3 namnskyltar** och **p6 belöningsvideo** ingick inte i Carls val. Inget att göra om han inte väljer dem.
- **GPU-köns ljud är PAUSAT i jobbsystemet** (kollat 22 dec): job-000072 (gpu:38, glaciärens låt, ljud och röster) och job-000148 (gpu:54,
  Pepparkaksbergens låt och ljud). Starta dem inte själv: en pausad rad hoppas över tills Carl eller tornet fortsätter den.
- **Byggjobbet job-000452 (1.4) är klart och omhändertaget:** inget mer att göra med det.
- `rapport-test.mjs` stannar på #btnMenu utanför skärmen mitt i loppet (fanns redan i 0.14.0, BESLUT 19 dec).
- Inga frågor till Carl, ingen ny kostnad och inga prisändringar.

## Bevis

- BESLUT.md: 1.3 (5) inskickad (27595ab), 0.14.1 köp- och felmätning (79d1f05), rapporten och omgångarna 1–2.
- Provskript i `tools/` (stats8-test 18/18, skin-test 12/12, rapport-test, batch2-test, guide-test), skärmbilder i `shots/`.
- Rapportens skärmbilder och mätningar: `kontrolltorn/app/rapporter/santa-surfer/b/`.
