# Beslut tagna utan att fråga Carl (rekommenderat val, rules/appstore.md)

## 2026-12-23 – Balansrundan (gren `balans`, inte släppt)

- **Uppgraderingarna räcker längre för nya spelare:** över nivå 15 växer priset ×1,2 extra per nivå (js/sim.js STEEP_FROM, STEEP). Nivå 1–15
  kostar som förut, så de första fem minuterna är oförändrade. Den som redan spelar behåller sina gamla priser på alla nivåer (`save.eko` = 1).
- **Tre kurvor provades:** ×1,07 från nivå 10 (allt slut dag 15), ×1,15 från nivå 10 (dag 25, men färre vinster och tomma dagar) och ×1,2 från nivå 14
  (dag 21, vinsterna nära de gamla). Den sista valdes.
- **Inget straff för en missad dag:** gåvan fortsätter där den var, sviten räknar speldagar, och kvällsnotiserna om att sviten bryts är borta.
- **Inget påhittat:** 72-timmarsklockan på startpaketet är borta (paketet säljs vidare till samma pris) och «Populärast» likaså.
  Högst ett erbjudande per speltillfälle visar sig självt. Mynt visas också i pengar. Inga köp eller priser i App Store är ändrade.
- **Banorna räcker inte tre veckor:** en vanlig spelare har klarat alla banor med eget innehåll efter ungefär fem dagar. Det kräver nya banor, inte balans.

## 2026-12-22 – Omritningen med Opus 5.6 (OMRITNING.md, tornets start-1797944677166)

- **Omritat i spelets egen leksaksstil, allt i kod:** ljus och himmel (js/look.js), berg, klippor, granar, hus, lyktor, snögubbe och paket
  (js/natur.js), tomten, rivalernas päls, slädarnas ryggtavla och över 100 egna ikoner i stället för emojier (js/ikoner.js).
  Småsakerna i props.js (tåg, djur, staket) har fått nytt ljus och material men samma form.
- **Tyngre grafik upptäcktes och rättades:** första versionen ritade 1,9 miljoner trianglar i ett vanligt lopp (förut 0,55). Nu delas granar,
  klippor och lyktor i bitar om 120 m längs banan (`spridd` i js/world.js) och får enklare form på håll: 0,42 miljoner (Grand Prix 0,76, förut 0,94).
- **Självuppdatering:** 0.15.0–0.15.2. 0.14.1 (köp- och felmätning) hade aldrig pushats av den förra sessionen och gick ut först nu, med 0.15.0.
- **Rekommenderade val:** Game Center-bilderna är fristående symboler, inte spelgrafik, och behölls. Appikonen (båda) och App Store-bilderna på
  15 språk visade den gamla tomten, så **1.4 (6)** byggdes hemma med nya bilder. Stats8Brygga (TestFlight-kanalen) följer med. Namnet behålls (NAMNVAL).
  `pass2` hålls utanför inskicket (väntar till 7 feb). Inskick 81eba213, AFTER_APPROVAL.
- **Prov:** guide, w3, stats8 18/18, fjall 20/20, pass 21/21, skin 12/12, stall 17, lavin 15, jr 13, trick 15, hopp 9, ghost, gp och ljud0 gröna. e, v4, batch2
  och liga har röda rader även mot den gamla koden. mp-test (två spelare i samma rum) är rättat och grönt.
  dela grönt vid omkörning. rapport-test stannar som förut. mp-gp-test kördes inte.
- **Släppa när mappen har andras ocommittade filer:** `bash tools/slapp-egna.sh <version> "<rubrik>" "<vad>"` tar bara med spelets egna filer.
- **Tornsidan:** https://kingensdator.taildec823.ts.net/rapport/santa-surfer-omritning/

## 2026-12-22 – pass2 väntar till 7 feb (uppdrag från App Store-läget, Carl: «dessa kan du släppa eller göra resterande»)

- Koden för pass2 finns i 1.3 och självuppdateringen 0.14.1 (js/pass.js säsong s2, js/save.js). Appen har godkända förbrukningsköp
  (coins1–4 APPROVED), så pass2 kan skickas ensamt utan appversion.
- **Rekommenderat val: skicka inte nu.** Guldstegen syns i spelet först 7 feb (säsongen s2, 7 feb–8 mars), så en granskare kan inte hitta
  köpet i dag och det skulle avvisas (2.1 «could not locate the IAP»). Ett förköp före säsongen byggdes inte: det säljer något som inte
  går att använda än.
- Förberett: en egen granskningsnot på pass2 (Butik → Tomtepasset → Visa → Guldstegen, och Dagens lägen från bana 2), och
  `asc-iap.mjs skicka <slut>` som skickar ett READY_TO_SUBMIT-köp ensamt (stoppar om köpet är tillgängligt i Kina).
- **Nästa:** 7 feb 2027 `node app/tools/asc-iap.mjs skicka pass2`. Pris $4.99 som pass1, oförändrat.


## 2026-12-19 – 1.3 (5) inskickad (tornets appvakt 02:33)

- **1.2 var READY_FOR_SALE**, så 1.3 skickades in 02:39: version 1.3 skapad, texter och nyheter på 15 språk, granskningsnoter,
  bygge 5 kopplat, Game Center på 1.3, bilder på alla 15 språk (ärvda från 1.2). AFTER_APPROVAL. Inskick a9514726, WAITING_FOR_REVIEW.
- Med i inskicket: köpen skinneon, skincane, skinrainbow, pass1 och fjall samt händelsen Vinterspelen 2027. **pass2 hålls utanför**
  (rekommenderat val, se 1.3-avsnittet nedan) och skickas när säsongen börjar 7 feb.
- Kollen före inskick: namnvalet «behåll», bygge 5 klarade inskickskoll.py i bygget, de nya raderna i APPLE-FEL.md (widgettillägg,
  4.3-spam) gäller inte appen, och TestFlight: bygge 5 IN_BETA_TESTING, Carl INSTALLED.
- **Nästa:** när 1.3 är ute skapas ikonprovet med AppIcon-Fart (p3).
## 2026-12-19 – Köp- och felmätningen (stats8 version 2), självuppdatering 0.14.1

- **Uppdrag via «Flytt av iPhone-appar»:** ny js/stats8.js (oförändrad från stats-server/klient). Köpflödet i js/shop.js: kop_start → kop
  (sku, pris och valuta från App Store) / kop_avbrutet / kop_fel / kop_vantar, aterstall bara vid tryck. De gamla kop:<produkt>, kop_pris:<cent>
  och kop_start:<produkt> är borta. JS-fel skickas av sig själva (högst 5 per dag). App Privacy: Other Diagnostic Data tillagd och publicerad
  (privacy-statistik.rb) före släppet.
- **Butiksplatserna (stats8.butik):** butiken med varifrån (meny, mynt, lapp, tomte, resultat, verkstan), resultat_startpaket (erbjudandet med
  nedräkning), efter_vinst (Dubbla mynt), karta_aurora/candy/fjall (låst värld), och rutorna med köp: pass, tomtar, verkstan, handelse, lagen.
  Startpaketet mäts för sig: startpaket_visat med plats butik, butik_nedrakning, resultat och meny_nedrakning (nedräkningen på Butik-knappen).
- **«Fler spel»:** fler_spel_tryck med målappen vid tryck, kampanjkoden santasurfer-flerspel finns på alla länkar (behölls, så att
  tidigare siffror i App Store Connect hänger ihop).
- **Betygsfrågan, rekommenderat val:** ställs vid första vinsten och från andra speldagen (förut 3 speldagar eller 4 glada ögonblick; 5 av 63
  spelare fick den), men inte samtidigt som notisfrågan efter första loppet. Betygsätt-knappen mäts (betyg_knapp).
- **Prov:** tools/stats8-test.mjs (18/18, tratten skickad till provappen på stats.8bitcat.io och läst tillbaka), skin-test 12/12.
  rapport-test stannar på #btnMenu utanför skärmen mitt i loppet, även på 0.14.0 (fanns före den här ändringen).
- **Nästa bygge:** Stats8Brygga (TestFlight-kanalen, README steg 4) tas med i nästa App Store-bygge, inte nu.
## 2026-12-16 – Rapportens förslag byggs (Kontrolltornet start-1797458498670, session santa-surfer-b3)

- **Omgång 1 = självuppdatering 0.7.0** «Paus, ny startskärm och kort väg efter loppet» (p1, u1, u2, u3, u4, p2):
  mätning av butik och köp (butik_oppnad + varifrån, erbjudande_visat, kop:<produkt>, kop_pris:<cent>); ⚙️ «Meny» alltid synlig,
  text under ikonerna, 3+3 sidoknappar (Rivaler blev flik i Tomtar, Verkstan flik i Butik), ◀ ▶ i banbandet, sviten som märke på Gåva,
  tryck på himlen startar inte loppet; ⏸ paus (Fortsätt, Börja om, Lämna loppet, ljud) och självpaus i bakgrunden; resultatet föreslår
  uppgraderingen och köper den direkt, vinnaren ser vad Dubbla mynt hade gett, Meny är en knapp; butiken med startpaketet först.
- **Erbjudandet (p2), rekommenderat val:** startpaketet ($1.99, redan ute) visas en gång efter första vinsten från tredje speltillfället
  (start, eller tillbaka efter 30 min), med 72 timmars nedräkning på resultatet, i butiken och på Butik. Inget pris ändrat, inget nytt köp.
- **Släpps för hand, inte med slapp.mjs** (HANDOVER: ios-linux-filerna och candy-bilderna tillhör en annan session). Bara spelets filer committas.
- Prov: `tools/rapport-test.mjs` (sv/en, 390/430, ny/bana7) alla gröna, `guide-test.mjs` sv och de ALLT GRÖNT.
- **Omgång 2 = självuppdatering 0.8.0** «Kraschar, målgång, tips under loppet och störtlopp från bana 2» (m1, m3–m10, m12, m14, m16,
  a1, a2, a5–a9, s1). a3 (namnskyltarna) och m11/m15 (= a1+a2, a7) byggdes inte som egna saker.
  - Hinder far framåt och åt sidan. Tomten far av släden vid krasch, och en misslyckad landning snurrar färdigt. Den tacklade snurrar ett varv.
  - Sköldbubbla och magnetdrag.
  - Målgången: datortomtarna räknas klart i en kopia och åker vidare synligt. Kameran svänger fram, tomten sträcker upp armarna och kastar hatten.
  - En lapp åt gången, «TRYCK!» vid stapeln, DU-pil de första fem loppen och tipsen när spelaren kan använda dem.
  - «Farten tar slut! Tryck för att sparka» med högst 15 sparkar.
  - Resultatet: mynten räknas upp, och ny tomtenivå visas i en egen ruta med stjärnregn.
- **Rekommenderade val i omgång 2:**
  - Sparken ger +0,9 m/s under 4,5 m/s, högst 15 per lopp, så att den hjälper ur stopp utan att bli ett sätt att åka.
  - Dag 2-notisen om störtloppet går under «påminnelser», som är på från början. «Dagliga» är avstängda från början.
  - Resultatet för datortomtarna räknas fortfarande i förväg (rättvist), bara visningen är ny.
- Prov 0.8.0:
  - `tools/batch2-test.mjs` sv 390 och en 430: 14/14 gröna.
  - `rapport-test.mjs` sv 390 bana7, sv 390 ny och en 430 ny: 53/53.
  - `guide-test.mjs` sv: ALLT GRÖNT.
  - Störtloppet startar från bana 2, och notisplanen innehåller dag 2-notisen.
- **p3 + inskicket av 1.2 (17 dec 00:14).** e5, som ägde inskicket, fanns inte längre, och 1.2 stod kvar i
  PREPARE_FOR_SUBMISSION. Därför skickade b3 in den utan att fråga, enligt rules/appstore.md.
  - Före inskicket:
    - bygge 4 är VALID och IN_BETA_TESTING, och Carl har det INSTALLED
    - APPLE-FEL.md och grundreglerna är avbockade (säsongspasset kommer med p4 i 1.3)
    - Game Center har 18 × 15 prestationsbilder COMPLETE och är kopplat till 1.2
  - Inskicket `035b31c0`: version 1.2 med bygge 4, de 12 köpen (nya: candy $2.99, sweetkit $1.99, coins4 $19.99,
    redan prissatta av e5) och händelsen Pepparkaksfesten 2027. Släpps efter godkännande (AFTER_APPROVAL).
  - Produktsidetestet «Nya världar först (1.2)», 50 % av besökarna, med bild 1 från loppet i Pepparkaksbergen, har ett
    eget inskick `10df1d16`. Apple tar inte ett test i samma inskick som en version, och `asc-ppo.mjs skicka` gör det nu.
  - Testet gäller versionen som är ute (1.1 har bara en-US och sv), så bara de två språken är med.
    `asc-ppo.mjs skapa` hoppar nu över de andra.
  - Nästa: kör `asc-ppo.mjs starta` när testet är godkänt. När 1.2 är ute kan ett nytt test ta med de 13 nya språken.
    Ikonprovet (tomten i fart) kräver att den andra ikonen finns i bygget, så det följer med bygge 1.3 (p4/p5).
  - Apple Search Ads är inte påslaget, eftersom det är en ny kostnad som kräver Carls ja.
- **Omgång 3: s2 Spökåk som självuppdatering 0.9.0 (17 dec 00:40).** Du kör mot ett halvgenomskinligt spöke av ditt
  bästa lopp på banan (sparas i telefonen) och mot spöket av vännen som ligger närmast före dig (servern
  `/spok/spara` och `/spok/hamta`). Kör du om en vän får hen en notis («Carl slog din tid på Bana 3 👻»), högst en per
  dag och aldrig 21–08. Notisen öppnar banan. Spökena går att stänga av i pausmenyn.
  - Rekommenderade val: inga spöken i störtlopp, Grand Prix och nätlopp (andra banor varje gång). Spöket sparas bara
    när loppet var bättre.
  - Prov: `tools/ghost-test.mjs` 5/5, serverns spökprov 12/12 lokalt och mot prod. rapport-test sv 390 bana7 53/53,
    batch2-test en 430 14/14 och guide-test grönt. Ett fel i serverprovet för /admin/nyhet kom av nattspärren (00:31:
    inga notiser skickas, så testtelefonerna ligger kvar). Det har inget med spökena att göra.
  - paket.mjs behåller paketen efter filtid. 0.7.0 hade fått en ny tid när det lades tillbaka för hand i förra
    omgången, så 0.8.0 lades tillbaka och 0.7.0 togs bort.
- **Omgång 4: s3 Lavinen och s4 Renstallet som självuppdatering 0.10.0 (17 dec).**
  - **Lavinen** (knappen 🏔️ till höger, från bana 3): en lavin jagar tomten nedför en 4,4 km lång backe utan
    uppförsbackar. Backen är ny varje dygn och samma för alla.
    - Lavinen blir snabbare hela tiden (upp till 1,6 gånger toppfarten efter 3 min) och drar ikapp när man är långt
      före, så att den alltid känns nära. Rött avstånd, skakande kamera och snörök när den är nära.
    - Stjärnor vid 800, 1 600 och 2 600 m. Når man målet har man kommit undan.
  - **Topplistan «Dagens lavin»** (`santasurfer.lb.avalanche`) är skapad i App Store Connect med 15 språk. Den börjar
    om 00:00 UTC varje dygn (`PT24H`, från 18 dec), och backen följer samma UTC-dygn.
    - Rekommenderat val: dagslista i stället för alla tiders, eftersom backen byts varje dag.
    - En ny topplista syns för spelarna först när den följer med en version till granskning. Den kopplas därför till
      1.3 med `asc-gamecenter.mjs koppla 1.3`. Spelet skickar redan sträckan, men Game Center tar emot den först då.
  - **Renstallet** (knappen 🦌 till vänster, från bana 2): renlav 🌿 ligger på 2–6 ställen i varje bana och läggs i
    stallet efter loppet.
    - Sex renar kommer på bana 1, 4, 6, 9 och 12 och på glaciärbana 5. De matas till nivå 5 (6, 12, 18 och 24 renlav).
    - Högst tre renar i spannet. Varje nivå ger +1 km/h när tomten lämnar hoppkanten (högst +15).
    - Stjärnan lyser upp glaciärens nattbanor när hon är med i spannet.
    - Rekommenderat val: namnet Rudolf används inte, eftersom «Rudolph the Red-Nosed Reindeer» är ett varumärke och
      grundreglerna förbjuder andras varumärken. Nattljuset heter Stjärnan.
  - Sidoknapparna blir lite lägre på telefoner under 800 punkters höjd. Annars hamnade den fjärde knappen bakom
    banraden på en 6,1-tumstelefon (751 punkter utan notch och hemlinje).
  - Prov:
    - nya `tools/lavin-test.mjs` (sv 390 och en 430) 14/14 och `tools/stall-test.mjs` (sv 390 och en 430) 17/17
    - rapport-test sv 390 bana7, sv 390 ny och en 430 ny 57/57, guide-test grönt, ghost-test 5/5
    - batch2-test 14/14. m6 (tacklingstipset) blir ibland rött: tipset kommer 350 ms efter tacklingen och kan bytas ut av
      ett annat tips innan provet läser det. Det hände en gång före s3/s4 också och gick igenom vid omkörning.
  - `app/paket.mjs` behåller nu det förra paketet efter versionsnummer i stället för filtid. Med filtiden stod 0.8.0 kvar
    och 0.9.0 försvann, eftersom 0.8.0 hade lagts tillbaka med git checkout. 0.9.0 är tillbaka och 0.8.0 borttaget.
- **Omgång 5: s6 Julklappsrundan och s7 Veckoligan som självuppdatering 0.11.0 (18 dec).**
  - **Lägen** (knappen 🎿 till höger) samlar Veckoligan, Dagens störtlopp, Lavinen och Julklappsrundan, med en prick
    för det som inte är åkt i dag. Knapparna för Störtlopp och Lavinen är borta från högerspalten, så den får plats.
  - **Julklappsrundan** (från bana 4): en ny by varje dag (lokal dag). Tryck 🎁 Kasta när ringen över skorstenen lyser
    grön (34–62 m fram), guld (42–54 m) ger mest. Ett försök per hus, stjärnor vid 50, 75 och 95 % levererade.
    - Husen står vid kanten och fönstret ligger långt fram, eftersom kameran bara ser 15–22° åt sidan i stående läge.
      Med det första fönstret (4–18 m) var huset utanför bild när ringen var grön.
    - Ringen vänds mot kameran (liggande syntes den bara som ett streck), och inga klippor står på husets sida intill
      det (ringen hamnade annars inne i berget).
  - **Veckoligan** (först i Lägen, från bana 2): varje lopp ger ligapoäng: mål 20 (8 utan), vinst +30, 2:a +20,
    3:a +12, volter upp till +10, 3 per paket, lavinmeter/150 och 5 per medalj.
    - Gruppen om 20 är du, upp till 8 vänner med poäng samma vecka och datortomtar. Veckan är ISO-veckan i UTC
      (slutar 01:00 svensk tid natten mot måndag). Topp 5 går upp och de sista 5 ner (Brons, Silver, Guld, Norrsken).
      Alla får mynt (500 för etta, 300/200 för 2–5, 80 för 6–15, 40 för resten, +50 % per division).
    - Rekommenderat val: gruppen bildas när spelaren går med. Datortomtarna börjar då på 0 och deras mål krymper med den
      del av veckan som är kvar. Annars låg den som började en torsdag sist med 0 mot tomtar som åkt sedan måndag.
    - Servern har två nya vägar, `/liga/spara` och `/liga/hamta` (server/API.md). Den är driftsatt (version 936872ca),
      och serverprovet mot prod är 81 ok / 1 fel. Felet är nattspärren för /admin/nyhet (01:33), samma som förut.
    - Ingen Game Center-topplista och ingen push för ligan i den här omgången.
  - Prov:
    - nya `tools/jr-test.mjs` 13/13 och `tools/liga-test.mjs` 18/18 (sv 390 och en 430)
    - rapport-test ×3 55/55 (två färre prov än förut, eftersom knapparna för Störtlopp och Lavinen flyttat in i Lägen)
    - guide-test grönt, ghost-test 5/5, stall-test 17/17, lavin-test 15/15 (sv och en) och batch2-test 14/14
    - batch2 m6 och a7 blev röda när två webbläsare körde samtidigt och gröna när provet kördes ensamt
    - lavin-provets kontroll av «4 400» krävde mellanslag och föll på engelskans «4,400»; regexen är rättad
- **Omgång 6: s8 Trick och s9 Dela hoppet som självuppdatering 0.12.0 (18 dec).**
  - **Grepp** = ett finger till i luften. Det räknas från 0,3 s, och greppet måste släppas före landningen, annars
    välter man med besked «Släpp greppet före landningen!». Tangent G på dator.
  - **Skruv** = dra hela vägen åt sidan i luften (över 80 px, styrningen är full redan vid 50 px). Tangenterna Z/X.
    Skruven gör färdigt sitt varv själv, som volten.
    - Rekommenderat val: ett ofärdigt skruvvarv ger ingen vurpa, bara 20 % lägre fart och inga poäng. Den som styr hårt
      i luften i ett vanligt lopp kan då inte vurpa av misstag.
  - **Kombination**: två sorters trick i samma hopp ger ×1,5, alla tre ger ×2. Det gäller både mynt och trickpoäng
    (volt 100, skruv 80, grepp 50 + 50/s).
  - **Trickparken** (Lägen, från bana 3): en ny park varje dag med ett hopp var 45–60 m och 60 sekunder. Stjärnor vid
    1 000, 3 000 och 6 000 trickpoäng, och mynt = loppets mynt + poängen/40. Ger ligapoäng (högst +40).
    - Provåket med volt + skruv + grepp i varje hopp gav 12 hopp och omkring 4 500 poäng (2 stjärnor).
  - Tipsen «Två fingrar i luften = grepp» och «Dra hela vägen åt sidan = skruv» visas en gång per lopp tills tricket
    är gjort. De visas aldrig över ett annat tips; tacklingstipset (m6) blev annars ibland utbytt.
  - **Dela hoppet**: hoppen spelas in medan tomten är i luften (till 0,9 s efter landningen) i en duk som är 360 px bred
    och har texten «Santa Surfer». Loppets bästa hopp sparas.
    - Efter ett lopp med 5 volter eller fler visar resultatet «🎬 Dela hoppet – Slå mig!». Knappen delar filmen med
      texten «Slå mig! N volter …» och vänlänken (`?van=<kod>`, gör er till vänner).
    - Rekommenderat val: «5 volter» räknas på hela loppet. 5 volter i ett och samma hopp kräver över 4 s i luften och
      händer nästan aldrig.
    - Kan webbläsaren inte dela filer delas texten med länken i stället. Saknas MediaRecorder visas ingen knapp.
    - Om appens webbvy (WKWebView) kan dela filer med `navigator.share` är inte provat på en telefon. Bygge 1.3 får
      därför @capacitor/share och @capacitor/filesystem, så att filmen alltid går att dela i appen.
  - Rättat på vägen: Julklappsrundans räknare (🎁 3/14) syntes aldrig, eftersom hud() skrev över den varje bildruta.
  - Prov:
    - nya `tools/trick-test.mjs` 15/15 och `tools/hopp-test.mjs` 9/9 (sv 390 och en 430). Filmen (MP4, ~450 kB) och en
      bild ur den är granskade.
    - rapport-test 55/55, batch2 14/14 (3 av 3 efter tipsrättningen), guide grönt, ghost 5/5, jr 13/13, lavin 15/15,
      liga 18/18 och stall 17/17
  - Känt sedan tidigare, inte rättat: sex ljud saknas i `audio/sfx/` (bear, heart, icecrack, orb, pig, unlock) och har
    aldrig funnits i repot. Spelet hämtar dem förgäves (404) och är tyst där, eftersom `bear` och `unlock` saknar
    syntljud.
- **Ändrad ordning (rekommenderat val, 18 dec):** s5 Vinterspelen (ny värld och sportlovshändelse), p4 Tomtepasset och
  p5 slädar att köpa kräver nytt bygge och nya köp. De samlas därför i bygge 1.3 efter självuppdateringarna (s8 Trick,
  s9 Dela hoppet). 1.3 skickas in när 1.2 inte längre ligger i granskning.
- **Omgång 7: p5 Slädutseenden och p4 Tomtepasset som självuppdatering 0.13.0 (17 dec), köpen i App Store Connect.**
  - **Slädutseenden** (p5): Neonsläde $0.99, Polkagrissläde $0.99 och Regnbågssläde $1.99 (`skinneon`, `skincane`,
    `skinrainbow`). Priserna är rekommenderat val på spelets befintliga trappa. Utseendet målar om den släde man har,
    på alla tio slädnivåer, och bara den egna släden (rivalerna och figurerna påverkas inte). Butiken har en ny del,
    «🛷 Slädutseenden», med «Använd» och «✓ Används». Ett tryck på «Används» tar av utseendet.
  - **Tomtepasset** (p4), säsong 1, 18 dec–31 jan:
    - 25 nivåer à 200 poäng. Poängen räknas som i Veckoligan (mål 20, placering, volter, lägen), ungefär 110 lopp till nivå 25.
    - Gratisstegen ger mynt och kraftsaker (14 000 mynt totalt).
    - Guldstegen (`pass1`, $4.99, rekommenderat val på trappan) ger glitterspåret Tomteglitter direkt, Stjärnsläden
      (guld med gnistor) på nivå 15, kraftsaker och 34 460 mynt. Köper man sent får man allt man redan nått.
    - Det man inte hämtat läggs in av sig själv när säsongen är slut.
    - Kortet ligger först i Lägen, med en prick när något finns att hämta. Butiken har raden «Tomtepasset – Visa».
  - **Gratisstegen går ut nu som självuppdatering**, så den är igång när säsongen börjar 18 dec. Köpen är
    READY_TO_SUBMIT och följer med app 1.3. I app 1.2 och på webben syns de inte, eftersom köp utan pris i App Store
    döljs. Passet visar i stället «Guldstegen går snart att låsa upp i appen».
  - Att göra efter säsongen: ta bort `pass1` från försäljning efter 31 jan. Säsong 2 (Vinterspelen) får ett nytt köp, `pass2`.
  - Prov:
    - nya `tools/skin-test.mjs` 12/12 och `tools/pass-test.mjs` 21/21 (sv 390 och en 430)
    - rapport-test 55/55, batch2 14/14, guide grönt, liga 18/18, trick 15/15, jr 13/13, lavin 15/15, stall 17/17,
      hopp 9/9 och ghost 5/5
    - granskningsbilderna `app/store/iap/granskning-skin.jpg` och `granskning-pass.jpg` är uppladdade (COMPLETE)

- **Omgång 8: s5 Fjällvärlden (Vinterspelen efter jul) som självuppdatering 0.14.0 (17 dec), köp och händelse i App Store Connect.**
  - **Fjällvärlden** = värld 4: 15 alpina banor i klart vinterväder (slalomflaggor, snökanoner, linbana), en guldmedalj
    per bana (alla 15 = 30 000 mynt och glitterspåret Medaljglans), tre nya tomtar (Slalom, Backhopp, Mästartomten) och
    fyra rivaler: Räven Rask, Järven, Stenbocken och bossen Myskoxen. Inga röster till de nya rivalerna än.
  - Öppnas efter pepparkaksbana 5 eller bana 20 i Tomteland, eller med **Fjällpaketet** (`fjall`, $2.99 som de andra
    världspaketen: världen, 10 000 mynt och Mästartomten). Notisen «Ny värld öppen: Fjällvärlden!» går före de andra.
  - **Vinterspelen** 7 feb–8 mars 2027 (sportlovet) i spelet: ett uppdrag och en gåva om dagen. Tomtepassets säsong 2
    samma dagar, guldstegen = `pass2` ($4.99 som säsong 1: spåret Sportlov, Silversläden, 34 460 mynt).
  - Rekommenderade val: inga varumärken (räven heter Räven Rask, inga olympiska ringar eller ord). Händelsen i App Store
    heter «Vinterspelen 2027» (MAJOR_UPDATE, santasurfer://event), syns från 24 jan och är skapad som utkast med 15 språk
    och bilder (COMPLETE). Den skickas till granskning när 1.3 skickas in.
  - Köpen `fjall` och `pass2` är READY_TO_SUBMIT med granskningsbilder och följer med 1.3. I 1.2 syns de inte (köp utan
    pris döljs), så låset visar bara vägen dit.
  - Prov: `tools/fjall-test.mjs` 20/20. Hela provserien efter s5: pass 21/21, skin 12/12, rapport 55/55, guide och dela
    grönt, w3 grönt, och liga, trick, jr, lavin, stall, hopp, ghost och batch2 utan röda.
    - w3-testet hade blivit gammalt (tre kartflikar, Rivaler som egen knapp, guiden före 0.7.0, en bot som inte sparkar)
      och följer nu spelet.
- **Bygge 1.3 förbereds:** @capacitor/share + @capacitor/filesystem (filmen i s9 delas med iOS delningsruta), den andra
  ikonen AppIcon-Fart för produktsidetestet (p3, `ALT_IKONER=AppIcon-Fart` till bygg.sh; paketera.sh rör bara accord när
  variabeln är satt), topplistan Dagens lavin kopplas med `asc-gamecenter.mjs koppla 1.3`, och nyheterna på 15 språk i
  `app/store/nytt-1.3.md`. Inskicket väntar tills 1.2 inte längre ligger i granskning (WAITING_FOR_REVIEW 17 dec 05:40).
  - **Bygge 1.3 (5) VALID 17 dec 06:16** (job-000206, `ALT_IKONER=AppIcon-Fart`), IN_BETA_TESTING, Carl INSTALLED.
    Ipa:n har CFBundleAlternateIcons AppIcon-Fart, URL-schemat santasurfer och Share/Filesystem.
  - Nyheterna och granskningsnoterna för 1.3 ligger i `appstore*.md` och `sprak/*.md` (commit ab8a37f).
  - **Rekommenderat val: `pass2` följer inte med 1.3** (`asc-app.mjs skicka --utan pass2`). Guldstegen för Vinterspelen
    syns i spelet först 7 feb, så granskaren skulle inte hitta köpet. Det skickas för sig när säsongen börjar.
  - Ikonprovet kan skapas först när 1.3 är ute (Apple kräver att den andra ikonen finns i versionen som är ute).

## 2026-12-16 – UX-kontroll och försäljningsanalys (Kontrolltornet start-1797446202710, session santa-surfer-30)

- **Bara granskning, ingen kod ändrad.** Artefakt med flikarna UX och Försäljning: https://claude.ai/artifact/FFUVUUhNFqKEybhu4ppDva (privat).
  Skärmbilderna togs med Playwright (390×844, 430×932 och telefonhöjd utan notch/hemlinje). Skriptet ligger i sessionens scratchpad, inte i repot.
- **Fynd UX:** ⚙️ Inställningar hamnar utanför skärmen vid 390 så fort 🔥-sviten syns, alltså efter första loppet. Den är 75 % synlig vid 430.
  ◀ ▶ (byt bana) ligger bakom sidoknapparna och syns inte alls på telefonhöjd. Det finns ingen paus eller väg ut ur ett lopp. Startpaketet
  ligger 1,5 skärm ner i butiken. Resultatskärmen visar varken uppgradering eller erbjudande.
- **Fynd försäljning:** 1 030 visningar, 3,5 % öppnar produktsidan, 83 % av dem hämtar, 43 installationer, D1 19 % och 0 köp.
  `butik_oppnad` och `erbjudande_visat` saknas (G1).
- **Rekommenderad ordning (1–5 är OTA):** 1 mätning, 2 startpaketet som erbjudande (G2), 3 butiksordning, 4 kort väg efter åket,
  5 startskärm + paus, 6 PPO/ikon, 7 säsongspass, 8 slädar att köpa, 9 belöningsvideo (inte nu). Mockups för startskärm, paus, resultat och butik
  finns i artefakten. Inget är byggt. Nästa session gör det när Carl klickar i tornet.

## 2026-12-15 – Version 1.2 Pepparkaksbergen (Kontrolltornet start-1797341228178, session santa-surfer-e5), plan i EXPANSION-3.md

- **Värld 3 (E1–E3):** Pepparkaksbergen med 15 solnedgångsbanor (svårighet 11–25), fyra rivaler (Marsipangrisen, Polkagrisen,
  Sockerfén, Pepparkakskungen som boss), marsipangrisar över banan, ett guldhjärta per bana (alla 15 ger 25 000 mynt och
  Sockerglitter), tre tomtar och tre glitterspår. Öppnas efter glaciärbana 5 eller Tomteland bana 15, eller med köpet.
  Balans (`tools/w3-balance.mjs`): den skickliga datortomten går i mål 6/6 på alla 15, den medelbra 6/6 utom bana 7 (3/6).
- **Köp (E4), priser på spelets trappa:** Pepparkakspaketet $2.99 (som Norrskenspaketet), Godisglitter $1.99 (som Frostglitter),
  Tomtens skattkammare $19.99 med 80 000 mynt. Det sista är grundregel G3 (ett köp på minst $19.99), som spelet saknade. Det
  har märket «Bäst», som flyttades från 30 000-paketet. Inga priser på köp som redan är ute har ändrats.
- **Game Center (E5):** 5 nya prestationer à 20 poäng, så att summan blir exakt Apples tak på 1000 (900 + 100), och topplistan
  Pepparkaksstjärnor. Uppdraget «Lås upp alla 12 rivaler» står kvar som det är: prestationen är redan ute, och 12 av 16 räcker.
- **Händelsen:** Pepparkaksfesten 7–21 jan 2027 (direkt efter Norrskensveckan), både i spelet och som In-App Event med
  länken `santasurfer://event`.
- **Svenska tomtenamn som hela ord** (Pepparkakstomte, Glaciärtomte, Midnattstomte). «Pepparkaks tomte» var fel svenska.
- **Guiden (regel 1c):** den gamla guiden hade «Nästa» på varje steg. Nu trycker spelaren på den utpekade knappen
  (uppgradering, Uppdrag, världsknappen, KÖR!). Första uppgraderingen bjuder guiden på, så att steget aldrig fastnar.
  Bara styrnings-steget har «Nästa». Provat med `tools/guide-test.mjs` sv, en och de: ALLT GRÖNT.
- **Fel som hittades i provet och rättades:** guidens lager tog alla tryck, även i hålet över knappen. Långa namn på 15 språk
  tryckte tomtarnas rutnät utanför skärmen.
- **Släpp:** självuppdatering 0.6.0 direkt. De nya köpen syns i appen först när Apple har godkänt dem
  (`showProduct` kräver ett pris från App Store), så 1.0- och 1.1-spelare får världen nu utan köp som inte går att köpa.
  Appversion 1.2 (URL-schemat och språken i Info.plist kräver ett nytt bygge) byggs hemma via BYGGKO.
  `tools/slapp.mjs` körs inte, eftersom `git add -A` skulle få med b2:s skärmbilder som inte är klara. Stegen görs för hand
  med bara spelets filer.

## 2026-12-15 – Grundregel 3, AI-ljud (Kontrolltornet start-1797341241550, session santa-surfer-9b)

- **Läget:** tornets «inga ljudfiler» stämde inte. Tomteland har 156 egna AI-ljud (Stable Audio, ACE-Step, Orpheus,
  Kokoro) sedan 1.0. Det som saknades var Norrskensglaciären: kö #38 stod 6:a och ingen session skulle ta emot filerna.
- **Glaciärens röster nu (7220dd1):** 48 repliker för Isbjörnen, Snöugglan, Norrskensälvan och Frostjätten med Kokoro
  på CPU (ingen kö). Alla klarade Whisper-kontrollen. Isbjörnen och Älvan har Kokoro-reserven tills Orpheus-tagningarna
  från #38 finns.
- **Kö #38 gör klart sig själv:** `ai-ljud/santa2_kedja.sh` kör nu `santa2_efter.sh` efter GPU-delen. Den väljer röster
  (Orpheus), ljud och musik efter mått (`santa2_valj.py auto`), kodar dem till audio/, committar bara audio/ och säger
  till tornet.
- **Pepparkaksbergen (e5:s nya värld i 1.2):** fyra rivalers röster med Kokoro på CPU (`ai-ljud/santa-rost3`). Loppmusiken
  candy.m4a och ljuden heart/pig ligger i GPU-kön #54 (job-000148), med samma automatiska efterbehandling (`santa3_*`).
- **Släpp:** `tools/slapp.mjs` körs inte härifrån. Den gör `git add -A` och skulle få med e5:s halvfärdiga js-ändringar.
  Ljudet följer med e5:s bygge 1.2 och självuppdatering, och det som kommer ur köerna senare följer med nästa släpp.

## 2026-12-15 – 15 språk i App Store (Kontrolltornet start-1797341231552, session santa-surfer-b2)

- **Uppdelning med santa-surfer-e5** (som samtidigt gör värld 3 Pepparkaksbergen): e5 äger js/ (spelets 13 nya språk i
  `js/lang/`), bygget 1.2, TestFlight och inskicket. b2 gör App Store-sidan. Ett bygge och ett inskick med allt, så att inte
  två versioner krockar.
- **Språken:** da, de-DE, es-ES, fi, fr-FR, it, no, nl-NL, pl, pt-BR, cs, tr, id + en-US och sv = 15. De översattes av
  tre agenter, och namnen på världar, figurer och köp följer spelets egna `js/lang`-filer. Namnen för värld 3 valdes i
  butikstexten och skickades till e5, så att spelet får samma namn.
- **I App Store Connect (1.2 skapad, PREPARE_FOR_SUBMISSION):** namn, undertitel, beskrivning, nyckelord, kampanjtext och
  «Nyheter» på alla 15 språk. Alla 12 köp har namn och beskrivning på 15 språk. Game Center har 18 prestationer (5 nya à 20 p,
  totalt 1000) och 4 topplistor (ny: candystars) på 15 språk med bilder. Granskningsanteckningen säger nu 15 språk.
- **Nya köp (E4)** med priser på spelets trappa: Pepparkakspaketet $2.99 och Godisglitter $1.99 (som Norrskenspaketet och
  Frostspåren), Tomtens skattkammare 80 000 mynt $19.99 (prisstegens topp, G3). Inga befintliga priser ändrade.
- **Spanska namnet** blev «Santa Surfer: Trineo veloz», eftersom «Carrera de trineos» inte ryms i 30 tecken. Det indonesiska blev
  «Balap Salju» av samma skäl.
- **Turkiska och indonesiska:** marsipangrisarna nämns inte i kampanjtexten och listorna (där står klubbor och marsipanfigurer),
  eftersom gris är känsligt på de marknaderna. Rivalens namn i spelet står kvar.
- **«Lås upp alla 12 rivaler»** står kvar med 12 (prestationen är redan ute, och 12 av 16 räcker), enligt e5.
- **Beskrivningen:** «elva olika tomtar» och «13 uppdrag» blev «ett helt gäng tomtar» och «uppdrag», så att texten håller när fler kommer.
- **Skärmbilder:** en-US och sv behåller 1.0-bilderna (godkända). De 13 nya språken får samma sex motiv på sitt eget språk
  (`tools/storebilder.mjs`, guiden dold). De och PPO-bilderna (~400 MB) ligger utanför git och tas fram igen med verktyget.
- **PPO (e5:s test):** bild 1 visar loppet i Pepparkaksbergen («3 världar att åka»), bild 2 glaciären och bild 3 kartan med
  tre världar. Rubrikbandet har världens färg (solnedgång, natt) i stället för det blå.
- **API-kvoten** (nyckeln delas av alla app-sessioner) tog slut flera gånger 15 dec. Verktygen väntar och försöker igen vid 429,
  och skärmbildsuppladdningen frågar Apple var 10:e sekund i stället för var 3:e.
- **Klart 15 dec kväll:** allt ovan ligger i App Store Connect på 1.2 (texter 15/15, skärmbilder 15/15, köp 12 × 15 språk,
  Game Center 270/270 bilder). Överlämnat till e5 för koppla + PPO + inskick.

## 2026-12-15 – Dela + Fler spel (Kontrolltornet 01:24)

- **Delning:** «Dela» vid vänkoden och «Dela länk till rummet» delar nu `https://apps.apple.com/app/id6846173985` via `js/flerspel8.js` (kopierad oförändrad), med koden i texten. Förut delades `8bitcat.github.io/santa-surfer/?van=…`. Appen har inte `@capacitor/share`, så delningen går via `navigator.share` (iOS delningsruta i webbvyn) och annars kopiering. Därför räcker det med en självuppdatering och inget nytt bygge.
- **Fler spel:** rutan läser `appar.8bitcat.io/flerspel` (31 spel 15 dec, Apples ikoner, utan Santa Surfer). Den gamla inbyggda listan med 13 spel och egna ikoner är bara reserv utan nät. Om en mzstatic-ikon inte laddas, och spelet finns i reserven, visas den egna ikonen. Ingen CSP finns i index.html, så inget att lägga till.
- **Prov:** `tools/dela-test.mjs` sv och en: ALLT GRÖNT (delning, servern, reserven utan nät, inga konsolfel). Skärmbilder i `shots/dela-*`.
- **Släpp:** självuppdatering 0.5.3. 1.1 ligger hos Apple och dras inte tillbaka; 1.1 tar emot 0.5.3 när den är ute.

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
- **2026-12-14 18:07 – 1.1 (bygge 3) inskickad**, inskick c3dd1968-c824-4765-8ea9-ffd57a40de9d (version + Norrskenspaketet, Frostspåren, Upptäckarlådan), AFTER_APPROVAL. TestFlight: bygge 3 IN_BETA_TESTING, Carl INSTALLED.
- **Händelsen Norrskensveckan** (6847217499) gick inte att lägga i samma inskick: Apple kräver deepLink och appen saknar URL-schema. Att dra tillbaka 1.1 för ett schema är förbjudet, så länken går till webbspelet `https://8bitcat.github.io/santa-surfer/?open=event`, som öppnar händelsen (0.5.2). Inskickad separat 18:08, inskick 44687410-454a-44f0-9ac2-0a58b1538704. **Nästa bygge: lägg till `santasurfer://` och byt länken.**
- **Servernotisen «Ny värld öppen!»** är inte skickad: torrkörningen 18:10 gav 0 spelare (spelet kom ut 13 dec, ingen har varit borta 3 dagar). Spelets lokala påminnelser efter 3 och 7 dagar säger redan «Ny värld öppen». Kör `node tools/nyhet.mjs --skicka` från 17 dec (08–21).
- Ett tomt utkast (035b31c0) ligger kvar i App Store Connect. Apple tillåter inte att det avbryts, och det återanvänds vid nästa inskick.
- **2026-12-14 19:15 – «Pusha alla» igen:** inget kvar att bygga eller skicka in; 1.1 och händelsen väntar på Apple. Ljudagenten avslutades innan dess GPU-jobb (#38, job-000072) fick sin tur, och inget färdigt ljudskript fanns. Jobbet sattes först på PAUSED, men det var fel: ljudagenten levde och skripten fanns (`ai-ljud/santa2_kedja.sh`). 19:15 lades jobbet tillbaka som QUEUED med en fristående exekverare, `ai-ljud/santa2_start.cmd job-000072`, som överlever att sessionen slutar (samma mönster som Pebblepond). Ljudagenten tar hand om resten när kedjan är klar: välja tagningar, e-test och OTA via slapp.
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
- **2026-12-16 – Ljudet på iPhone (superprio):** f430bc2 (godta status 0 från Capacitors filserver) släppt som självuppdatering **0.6.1** «Ljudet spelas nu på iPhone». Pages och sha256 kontrollerade (9b561f87…). Ingen annan ljudhämtning finns (bara `load()` i js/audio.js). Nytt prov `tools/ljud0-test.mjs` låtsas vara filservern: 71/71 ljudfiler avkodas, 0/71 med den gamla raden. guide-test och w3 är gröna. e-test har ett gammalt fel om världsknappen sedan värld 3 (fanns före rättningen). Släppet gjordes för hand, inte med slapp.mjs: dess `git add -A` hade tagit med en annan sessions ocommittade ios-linux-ändringar och candy-bilder. Nästa App Store-bygge får rättningen inbakad automatiskt.

- **2026-12-16 kväll – Rapporten utökad till fem flikar** (Carl: rapporten ska vara grunden för alla spel): Spelmoment (17 moment som guiden), Animationer (filmat bild för bild med pausad klocka, 10 rätt, 9 fel, 7 saknas, 9 nya animationer) och Utbyggnad (9 förslag). Ingen kodändring. Störst: ingen «DU»-markering, 28 s utan händelse på bana 1, krascher utan rörelse och hinder som flyger in i kameran, de andra tomtarna som dyker upp vid mållinjen (finishBots). Tornet: https://kingensdator.taildec823.ts.net/rapport/santa-surfer/#spelmoment
