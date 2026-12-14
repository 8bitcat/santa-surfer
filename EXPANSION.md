# Utbyggnaden «Norrskensglaciären» (spel 0.5.0 / app 1.1) – kontraktet mellan delarna

Kontrolltornet «Expandera allt» 2026-12-14 (grundreglerna E1–E6). Id:n här får inte bytas: koden, App Store Connect
och Game Center använder samma namn. Svenska/engelska (spelets två språk).

## E1 Ny värld: Norrskensglaciären / Aurora Glacier (tema `norr`)

- 15 nya banor i en egen värld. Öppnas när spelaren gått i mål på bana 5 i Tomteland (`save.level >= 6`) eller med
  köpet `aurora`. Banväljaren (Banor) får två flikar: 🎄 Tomteland och 🌌 Norrskensglaciären.
- Glaciärbana *i* (1–15) = `makeTrack(5 + i, { w2: i })`: svårighet som bana 6–20, ~90 % av längden, eget frö.
  `T.theme === 'norr'`, `T.w2 === i`.
- Tema `norr`: natt med norrsken (grönt/lila band som rör sig), stjärnor, mörkblå dimma, blankare blå is (mer is i
  banan), isiga klippor, igloor i stället för hus.
- Nya hinder (bara i glaciären): `iskristall` (r 1.0, h 2.2), `igloo` (r 1.6, h 1.8), `isgran` (r 0.9, h 3.0), och
  därtill `isblock`, `sten`, `snogubbe`. Modeller: `PR.obstGeo(kind)` i js/props.js.
- Ny levande sak: `isbjorn` (r 1.3, h 2.0, v 1.4) – en isbjörn som korsar banan som älgen. `PR.polarBear()` med samma
  gränssnitt som `PR.moose()`. Ersätter renar/älg i glaciären.
- Spara: `save.w2 = { level: 1, stars: {}, best: {}, orbs: [], seen: false }` (level = högsta öppna glaciärbana).

## E2 Nya figurer

Fyra rivaler i glaciären (js/cast.js, `w: 2`, `meet` = glaciärbana). Slå en rival 3 gånger → åk som den.
Modeller i js/chars.js (`rider(id, tier)`), röster i audio/voice/<id>-<sort>-<n>.m4a (start/pass/passed/tackle/tackled/win).

| id | sv | en | meet | personlighet |
|---|---|---|---|---|
| `isbjorn` | Isbjörnen | Polar Bear | 1 | Tung (mass 2.1), långsam start, går inte att tackla |
| `uggla` | Snöugglan | Snowy Owl | 3 | Lätt, svävar längst av alla (glide 7) |
| `alva` | Norrskensälvan | Aurora Sprite | 6 | Snabb på is, volter, kvick |
| `frostjatte` | Frostjätten | Frost Giant | 10 | Bossen: stor, tung, blockerar bakifrån |

Tre nya tomtedräkter (js/models.js SUITS 9–11): 9 Glaciär (glaciärbana 5), 10 Norrsken (glaciärbana 12),
11 Polarstjärnan (EXKLUSIV: köpet `aurora`; `allsuits` ger alla dräkter).

## E3 Föremål och samlingen

- **Norrskenskulorna**: en glödande julgranskula per glaciärbana (15), oftast högt efter ett stort hopp. Gift-objekt
  med `orb: true` (v 25) – samma upplockning som paketen. `save.w2.orbs` = glaciärbanor där kulan tagits.
  Komplett samling (15/15) → 15 000 mynt + glitterspåret Polarljus.
- Tre nya glitterspår (TRAILS 8–10): `iskristall` 40 000, `polarljus` 70 000, `frostbrand` 120 000 mynt.

## E4 Nya köp (io.eightbitcat.santasurfer.<id>, priser ur spelets befintliga stege, gamla köp oförändrade)

| id | typ | pris | innehåll |
|---|---|---|---|
| `aurora` | engångs | $2.99 | Norrskensglaciären öppnas direkt + 10 000 mynt + Polarstjärnetomten |
| `frostkit` | engångs | $1.99 | Glitterspåren Iskristall, Polarljus och Frostbrand direkt |
| `explorer` | engångs | $0.99 | Upptäckarlådan: 3 000 mynt + 3 magneter + 3 sköldar + 3 raketstarter |

I appen visas ett nytt köp först när App Store returnerat priset (annars syns det inte – köpen granskas med 1.1).

## E5 Uppdrag, prestationer, topplistor, händelse

Uppdragen (panelen 🎯 Uppdrag i spelet, mynt som belöning) = Game Center-prestationerna `santasurfer.ach.<id>`:

| id | mål | mynt | GC-poäng |
|---|---|---|---|
| `w2_enter` | Gå i mål på glaciärbana 1 | 500 | 50 |
| `w2_5` | Gå i mål på glaciärbana 5 | 1 500 | 75 |
| `w2_all` | Gå i mål på alla 15 glaciärbanor | 8 000 | 100 |
| `w2_stars` | Tre stjärnor på alla 15 glaciärbanor | 15 000 | 100 |
| `orbs_5` | Ta 5 norrskenskulor | 1 500 | 50 |
| `orbs_all` | Ta alla 15 norrskenskulor | (samlingen) | 100 |
| `ride_giant` | Lås upp Frostjätten | 5 000 | 100 |
| `rivals_all` | Lås upp alla 12 rivaler | 20 000 | 100 |
| `gp_win` | Vinn ett Grand Snow Prix | 2 000 | 50 |
| `dh_gold` | Guld i dagens störtlopp | 1 500 | 50 |
| `streak_7` | Svit på 7 dagar | 2 000 | 50 |
| `flip3` | Trippelvolt | 1 000 | 25 |
| `level_25` | Nå bana 25 i Tomteland | 5 000 | 50 |

Spara: `save.ach = { <id>: 'done' | 'claimed' }`, `save.feat = { dhGold, flip3 }` (sätts av spelet).
GC-poängen: Apple tillåter högst 100 per prestation (w2_all och w2_stars hade 150) – summa 900 av högst 1000.
Topplistan `level` = `save.level − 1` (antal klarade banor i Tomteland; `save.level` är högsta öppna banan).

Topplistor `santasurfer.lb.<id>`: `level` (högsta bana i Tomteland), `aurorastars` (stjärnor i glaciären, 0–45),
`gpwins` (vinster i Grand Snow Prix). js/gamecenter.js läser sparfilen (`localStorage['santasurfer.save']`) var 5:e s
och rapporterar – spelet väntar aldrig på Game Center. Knappen 🏆 Game Center i Inställningar (`window.SSGC.show()`).

Händelsen **Norrskensveckan / Aurora Week**, 18 dec 2026 – 6 jan 2027 (In-App Event + i spelet): banderoll på
startskärmen, ett dagligt händelseuppdrag och en daglig gåva (500 mynt × händelsedag, max 3 000).

## E6 Säga till spelarna

- «NY!»-märke på Banor-knappen och glaciärfliken tills spelaren öppnat den (`save.w2.seen`), och på 🎯 Uppdrag.
- Lokala påminnelser (notify.js): «Ny värld öppen: Norrskensglaciären! 🌌» i stället för 3/7-dagarspåminnelsen tills
  glaciären är besökt.
- Server: `/admin/nyhet` skickar en push till spelare som inte varit inne på ≥ 3 dagar (en gång per spelare och nyhet).
- «Nyheter i versionen» för 1.1 på en-US och sv.

## Ljud (GPU-kön)

Musik `audio/music/aurora.m4a` (glaciärens lopp-loop), effekter `orb`, `bear`, `unlock`, `icecrack`, röster för de fyra
rivalerna. audio.js: `AU.sfx.orb()`, `AU.sfx.bear()`, `AU.sfx.unlock()`, `AU.sfx.icecrack()`, `AU.setTheme('norr'|'jul')`
väljer loppmusik. Saknas en fil är anropet tyst.
