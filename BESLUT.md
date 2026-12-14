# Beslut tagna utan att fråga Carl (rekommenderat val, rules/appstore.md)

## 2026-12-14 – Expansionen Norrskensglaciären (Kontrolltornet «Expandera allt», E1–E6), plan i EXPANSION.md

- **Ny värld (E1):** Norrskensglaciären, 15 nattbanor (svårighet som Tomteland bana 6–20), öppnas efter Tomteland bana 5 eller med köpet Norrskenspaketet. Alla 15 banor provkörda med bot (6/6 i mål, skicklig och medel) med `tools/w2-balance.mjs`.
- **Nya figurer (E2):** rivalerna Isbjörnen, Snöugglan, Norrskensälvan och Frostjätten (boss), isbjörnar som korsar banan, tre nya tomtar (Glaciär, Norrsken, Polarstjärne).
- **Samling (E3):** en norrskenskula per bana, utplacerad med simulering vid ett hopp som en åkare faktiskt når. Alla 15 ger 15 000 mynt och glitterspåret Polarljus. Tre nya glitterspår.
- **Köp (E4), priser på spelets befintliga trappa:** Norrskenspaketet $2.99 (som Alla tomtar), Frostspåren $1.99 (som Startpaketet), Upptäckarlådan $0.99 (som 2 000 mynt). Inga befintliga priser ändrade. Alla tre är NON_CONSUMABLE och visas i spelet först när App Store ger ett pris.
- **«Alla tomtar» ger nu även de tre nya tomtarna.** Köpets text i spelet ändrad till «Alla dräkter direkt». Texten i App Store («All nine…») är orörd, eftersom köpet redan är godkänt.
- **Uppdrag och Game Center (E5):** 13 uppdrag = 13 prestationer (totalt 900 poäng, Apple tillåter högst 100 per prestation) och 3 topplistor. Händelsen Norrskensveckan 18 dec–6 jan: ett uppdrag och en gåva om dagen, i spelet och som In-App Event (SPECIAL_EVENT, inget djuplänk-schema i appen).
- **E6:** märket NY! på världsknappen, påminnelser «Ny värld öppen!» lokalt, och servern `/admin/nyhet` (push till den som varit borta i 3+ dagar, nattspärr 21–08). «Nyheter i versionen» på en-US och sv.
- **Släpp:** spelet som självuppdatering 0.5.0 (når 1.0-spelare direkt) och appversion 1.1 (krävs för Game Center-pluginet), bygge hemma via BYGGKO, AFTER_APPROVAL.
- **Ljud:** glaciärens musik, ljud och röster ligger i GPU-kön (#38, långt bak). Spelet är tyst för de nya ljuden tills filerna finns och kommer med en senare självuppdatering.
- **Kameran:** stannar minst 1,5 m ovan marken vid krön (var under marken ibland, gällde även Tomteland).

- **Guide (regel i rules/appstore.md):** appen saknade guide. Nu 5 steg första gången (KÖR!, styra/volter, uppgraderingar, glaciären, uppdrag), «Hoppa över», och «Visa guiden» under Inställningar. Med i 0.5.1 och bygge 1.1 (3).
- **Bygge 1.1 (3):** första uppladdningen stoppades av Apples API-gräns (429, nyckelns timkvot slut för alla sessioner). Bygget gjordes om med guiden inbakad och laddas upp med omförsök.
- **Avbockat före inskick (APPLE-FEL.md + grundreglerna):** inskickskoll 0 fel; iPad 13"-bilder finns (6 per språk); Kina otillgängligt (174 länder); nya köp och händelsen i samma inskick; inga andras varumärken; egna menyer, korta vägar, lokala AI-ljud, lokala notiser, servernotiser, progression, köp, betygsfråga (js/rate.js), «Fler spel», stats8. Bonus 11 (händelse) och 12 (Game Center) klara; 13 (Product Page Optimization) görs efter släppet.
- **Skärmbilderna i App Store** är kvar från 1.0 (visar riktigt spel, godkända). Nya glaciärbilder kan tas med i ett PPO-test senare.

Provspelning (Playwright, `tools/e-test.mjs` sv och en, alla kontroller ✓):

| Meny i glaciären | Karta | Uppdrag | Norrskensveckan | Butik |
|---|---|---|---|---|
| ![](docs/expansion/meny-glaciar.jpg) | ![](docs/expansion/karta.jpg) | ![](docs/expansion/uppdrag.jpg) | ![](docs/expansion/handelse.jpg) | ![](docs/expansion/butik.jpg) |

| Lopp i natten | Isbjörn | Rivaler | Resultat |
|---|---|---|---|
| ![](docs/expansion/lopp.jpg) | ![](docs/expansion/isbjorn.jpg) | ![](docs/expansion/rivaler.jpg) | ![](docs/expansion/resultat.jpg) |

- 2026-12-13 17:50 – Artefakten 3JF78CaRi8EbMiDwAmUZT9 fanns inte längre (borttagen eller annat konto). Ny artefakt med spelet 0.4.1 och AI-ljuden: https://claude.ai/artifact/2B9eV6XstsoWT8xm2fpLBg (privat).
- 2026-12-13 14:53 – 1.0 inskickad med hemmabygge 2 (0.4.1 inbakat) i stället för Codemagic-bygge 1, så att granskaren ser det nya spelet direkt. Ingen granskningsfilm (inte krav).
