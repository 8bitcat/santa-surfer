# Utbyggnad 3 – Pepparkaksbergen (version 1.2)

Kontrolltornet «Bygg om och skicka in» 15 dec 2026: E1–E6 + bonus 13 (PPO). Samma kontrakt som EXPANSION.md (Norrskensglaciären), en värld till.

## E1 Ny värld
- **Pepparkaksbergen**, 15 banor i solnedgång (rosa sockersnö, pepparkaksbruna klippor, karamellis). Svårighet `w3Diff(i) = 10 + i`,
  alltså fortsättningen efter glaciären (Tomteland 1–25 → glaciär 6–20 → pepparkaksberg 11–25). Banlängd ×0,82 av motsvarande Tomteland-bana.
- Fler och större hopp, mindre is, branta backar. Hinder: klubbor, gelégodis, pepparkakshus, polkagrisstänger. Tåget finns kvar.
- Öppnas när man gått i mål på glaciärbana 5 eller Tomteland bana 15, eller med köpet Pepparkakspaketet (`candy`).
- Världsknappen roterar Tomteland → glaciären → Pepparkaksbergen. Kartan har tre flikar.

## E2 Nya figurer
- Rivaler: Marsipangrisen (bana 1, tung), Polkagrisen (bana 3, volter), Sockerfén (bana 6, svävar), Pepparkakskungen (bana 10, boss).
- Marsipangrisar korsar banan i flock om 2–3 (som isbjörnarna).
- Tomtar: Pepparkakstomten (pepparkaksbana 5), Polkagristomten (bana 12), Sockerkungen (exklusiv: Pepparkakspaketet eller Alla tomtar).

## E3 Samling
- Ett guldhjärta per bana (15). Alla 15 ger 25 000 mynt och glitterspåret Sockerglitter.
- Tre nya glitterspår: Strössel (50 000), Karamell (90 000), Sockerglitter (150 000 eller samlingen).

## E4 Köp (priser på spelets befintliga trappa, inga befintliga priser ändrade)
| id | namn | pris | innehåll |
|---|---|---|---|
| candy | Pepparkakspaketet | $2.99 | Pepparkaksbergen direkt + 10 000 mynt + Sockerkungen |
| sweetkit | Godisglitter | $1.99 | glitterspåren Strössel, Karamell och Sockerglitter direkt |
| coins4 | Tomtens skattkammare | $19.99 | 80 000 mynt (grundregel G3: ett köp ≥ $19.99), märkt «Bäst» |

## E5 Uppdrag, Game Center, händelse
- Uppdrag/prestationer (20 p vardera, totalt 1000 av Apples 1000): `w3_enter`, `w3_all`, `w3_stars`, `hearts_all`, `ride_king`.
- Topplista `santasurfer.lb.candystars` (summan av stjärnorna i Pepparkaksbergen, 0–45).
- In-App Event **Pepparkaksfesten** 7–21 jan 2027 (deepLink `santasurfer://event`), i spelet en händelse med egna uppgifter (`ev3`).

## E6 Nytt-märke, notiser, nyheter
- NY! på världsknappen och kartfliken tills världen besökts.
- Lokal påminnelse efter 3 och 7 dagar: «Ny värld öppen: Pepparkaksbergen!» (öppnar `candy`), går före glaciärens.
- «Nyheter i versionen» på alla 15 språk (app/store/nytt-1.2.md + app/store/sprak/).

## Det som också kom med i 1.2
- **15 språk** i spelet (`js/lang/*.js`) och i App Store (grundregel 0).
- **Guiden gjord om enligt regel 1c:** spelaren trycker på den utpekade knappen (uppgradering, Uppdrag, världsknappen, KÖR!) för att
  komma vidare; resten är nedtonat. Bara styrnings-steget har «Nästa».
- **URL-schemat `santasurfer://`** (event, aurora, candy): krävs för In-App Events.

## Ljud
Spelet laddar `candy.m4a`, `heart.m4a`, `pig.m4a` och rösterna för de fyra nya rivalerna. Tills filerna finns spelas
race-musiken och reservljud. Filerna görs i GPU-kön och kommer med en självuppdatering.
