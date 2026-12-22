# Överlämning – Santa Surfer (avslutande, santa-surfer-50, 2026-12-22)

> **⚠ Kör inte `tools/slapp.mjs` och inte `git add -A` förrän mappen är ren.** Ocommittade filer från andra sessioner ligger
> kvar: `app/ios/App/CapApp-SPM/Package.swift`, `app/tools/asc-ppo.mjs`, `ios-linux/macho-sdk.py`, `ios-linux/mall/Info.plist`,
> `tools/storebilder.mjs` och bilderna i `app/store/event/candy/` och `app/store/event/fjall/`. Rör dem inte. Släpp för hand och
> committa bara spelets egna filer (`git commit -- <sökvägar>`).

## Läget nu

Inget arbete pågår. Sessionen har inget bakgrundsskal, ingen vakt, ingen loop och inget jobb i byggkön eller på grafikkortet.
Det enda som väntar är Apples granskning av 1.3, och tornet väcker en session när läget ändras.

| Del | Läge |
|---|---|
| Spelet (självuppdatering) | 0.14.1 «Köp- och felmätning» ute (79d1f05) |
| App Store 1.2 (Pepparkaksbergen) | READY_FOR_SALE (19 dec) |
| App Store 1.3 (5) | Inskickad 19 dec 02:39, inskick `a9514726`, WAITING_FOR_REVIEW, AFTER_APPROVAL. Köpen skinneon, skincane, skinrainbow, pass1, fjall och händelsen Vinterspelen 2027 med. **pass2 utanför** |
| Rapporten | https://kingensdator.taildec823.ts.net/rapport/santa-surfer/, 37/37 valda delar klara |

`asc-app.mjs koll` svarade inte inom 90 s 22 dec 01:00 (avbröts), så granskningsläget för 1.3 är inte omkontrollerat i dag.
Tornets appvakt följer det.

## Nästa steg (när tornet väcker)

1. **1.3 godkänd och ute:** skapa ikonprovet med AppIcon-Fart (p3). Apple kräver att den andra ikonen finns i versionen som är ute.
2. **1.3 avvisad:** läs Apples skäl, rätta, skicka om med `node app/tools/asc-app.mjs skicka --utan pass2`.
3. **7 feb 2027 (Vinterspelen börjar):** skicka köpet `pass2` (Vinterspelens guldstege) för sig.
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
