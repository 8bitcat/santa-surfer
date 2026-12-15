# Santa Surfer audio

All sound effects and music were made on our own machine with local AI models. Nothing is bought, stock or
cloud-generated, and no API keys were used. They were made on 2026-12-12 with the scripts in
`D:\GamesProjects\ai-ljud\`:

- `gen_santa_sfx.py` generates the effects.
- `gen_santa_musik.py` generates the music.
- `santa_valj.py` trims, analyses, sets loop points and encodes.
- `santa_kor.py` and `santa_las.py` take care of the shared `heavy.lock`, the RAM guard and BelowNormal priority.

Raw takes and analysis sheets are in `ai-ljud\ut-santa\`.

## Licences

- **Effects** were made with **Stable Audio Open 1.0** (`stabilityai/stable-audio-open-1.0`) under the Stability AI Community
  License. Commercial use is free below USD 1 M annual revenue, and the generated audio is ours.
- **Music** was made with **ACE-Step v1 3.5B** under Apache 2.0.

## Effects (`sfx/`)

All effects are Stable Audio Open 1.0, 120 steps, with a negative prompt against music, speech and distortion. Sounds
that are meant to be musical (`gold`, `count`, `go`, `finish`, `bell`) used a negative prompt against vocals instead.

- **Seeds:** four takes per sound, take *k* = seed + (*k* − 1), with a CPU generator and one take per pass.
- **Processing:** mono, trimmed so the sound starts immediately, cut at the first silence after the main event,
  faded out, and normalised to −1 dBFS peak.
- **Encoding:** AAC `.m4a`, 72 kbps; 96 kbps for loops, `gold` and `finish`.
- **Loops** (`wind`, `runners`, `drift`, `chug`) take a 1.5 s-in segment with a 0.4 s equal-power crossfade, so they loop
  seamlessly.

| File | Take | Seed | Prompt |
|---|---|---|---|
| gift | 4 | 7985 | Single bright magical sparkle chime, one high glockenspiel ding with a shimmering twinkle, cheerful video game coin pickup sound, clean and short |
| gold | 1 | 7954 | Bright golden reward jingle, sleigh bells shaking with a fast ascending glockenspiel arpeggio and magical sparkle shimmer, cheerful video game bonus sound |
| hit | 1 | 7275 | Heavy dull thump of a sled crashing into a snowman, soft body impact with a burst of powder snow puffing and falling, close up foley |
| hit2 | 4 | 7278 | (same as hit) |
| crash | 1 | 8703 | Person tumbling and rolling over in deep powder snow, body falls into snow, crunchy snow impacts, wooden sled clattering, close up foley |
| boost | 4 | 8860 | Small rocket thruster igniting, sharp ignition pop then a powerful fiery whoosh and roar of a rocket jet blast, close up |
| jump | 1 | 8108 | Fast air whoosh of a sled launching off a snow ramp into the air, rising wind swoosh |
| land | 2 | 7906 | Soft heavy landing on packed snow, crunchy snow thud of sled skis hitting the snow, close up foley |
| land2 | 4 | 7908 | (same as land) |
| flip | 4 | 7992 | Quick airy swish, fast whoosh of something spinning through the air, short swoosh |
| launch | 2 | 9446 | Wooden sled released and sliding fast down an icy slope, metal runners scraping on ice and snow, accelerating |
| count | 3 | 8873 | Single short sleigh bell ring, one bright jingle bell shake, clean, isolated |
| go | 4 | 6501 | Loud bright sleigh bells shaking hard with a ringing high bell chime, festive start signal |
| finish | 2 | 9488 | Short triumphant victory fanfare, bright brass trumpets and jingling sleigh bells, festive Christmas celebration jingle with a final ringing chord, video game level complete |
| buy | 2 | 7353 | Coins dropping into a pile and a bright cash register cha-ching bell, video game purchase sound |
| no | 2 | 6548 | Soft muted wooden bonk, single dull low knock on wood, short |
| click | 2 | 8627 | Single short crisp wooden click, tiny tap on a wooden button, close up |
| train | 4 | 8797 | Cheerful old steam train whistle blowing two short toots, toot toot, bright brass whistle, outdoors |
| chug (loop) | 4 | 7964 | Steam locomotive chugging steadily, rhythmic puffing of steam and clacking wheels on rails, constant speed, continuous |
| tackle | 2 | 9397 | Soft cartoon body bump, two people bumping into each other with a padded thud and a small puff of snow, short, close up foley |
| drift (loop) | 3 | 8761 | Skis carving sideways hard on snow, continuous spray of snow hissing, steady snowboard carve, close up |
| bell | 1 | 7905 | Jingle bells on a reindeer harness shaking once, bright sleigh bells jingle, short, isolated |
| moguls | 4 | 9644 | Soft bouncy thump of a sled going over a snow bump, short muffled wub, close up foley |
| wind (loop) | 2 | 8039 | Strong rushing wind blowing past at high speed, steady whooshing air rushing by the ears, fast downhill skiing wind noise, continuous |
| runners (loop) | 2 | 10468 | Sled runners gliding fast over packed snow and ice, continuous steady scraping and hissing of skis on snow, constant speed, close up |

### Round 2 effects (2026-12-12)

These are made the same way, with 3 takes each (4 for `whoosh`). Some sounds have their own trim settings, set in `OPT` in
`santa_valj.py`:

- `whoosh`, `jingle` and `slide` start just before the peak, so you hear the swell.
- `poof` and `crunch` keep their tails and get light compression, so the snow and debris after the hit can be heard.

Loops (`sparkle`, `airglide`) are 2.5 s, cut like the other loops.

| File | Take | Seed | Prompt |
|---|---|---|---|
| whoosh | 3 | 9650 | Fast close pass-by whoosh of a sled rushing past the listener, short doppler air swish, swoosh passing from left to right, close up |
| poof | 2 | 8053 | Big soft cartoon poof of powder snow, a snowman bursting into a cloud of snow, soft thump and snow falling, close up foley |
| crunch | 1 | 9501 | Hard crash into ice and rock, crunchy cracking ice shatter with a dull heavy rock thud, short, close up foley |
| sparkle (loop) | 2 | 10279 | Soft magical glitter shimmer, gentle continuous twinkling of tiny bells and sparkles, fairy dust trail, steady and calm, continuous |
| chime | 3 | 8628 | Magical unlock shimmer, bright ascending harp glissando ending in a sparkling bell chime, video game new item unlocked |
| levelup | 2 | 10356 | Short happy video game level up fanfare, quick ascending brass and glockenspiel notes ending on a bright major chord, cheerful |
| cheer | 3 | 8635 | Small happy crowd cheering and clapping at a finish line, people shouting hooray and applauding outdoors in the snow |
| horn | 1 | 8073 | Alpine horn blowing one long deep warm note in the snowy mountains, alphorn signal, outdoors with a mountain echo |
| chains | 1 | 9410 | Heavy iron chains rattling and clinking, shaking a bundle of metal chains, short, close up foley |
| jingle | 3 | 9433 | Sleigh bells jingling as a sleigh passes by quickly, jingle bells passing from left to right, short |
| crumble | 2 | 10223 | Crunchy cookie snapping and crumbling, gingerbread biscuit breaking into crumbs, close up foley |
| cashreg | 3 | 10133 | Old mechanical cash register cha-ching, till bell ding and drawer opening with coins, video game shop purchase sound, short |
| airglide (loop) | 3 | 10833 | Soft gentle airy whoosh, light breeze while gliding through the air, smooth continuous soft wind, calm and steady, continuous |
| bonk | 1 | 7982 | Cartoon bonk, hollow wooden knock on a head with a tiny comedic boing, short, isolated |
| slide | 2 | 8704 | Short skid on snow, skis sliding sideways and stopping with a spray of snow, close up foley |

## Voices (`voice/`)

Each racer has voice lines, made on 2026-12-12 with local text-to-speech models on our own machine. No cloud TTS and no
API keys were used. The lines are in English, short and kid-friendly. The scripts are in `D:\GamesProjects\ai-ljud\santa-rost\`:

- `repliker.py` holds the cast, the lines, the voices and each character's effect chain.
- `orpheus_gor.py` generates the Orpheus takes. It takes the shared `heavy.lock` per line and loads the model per line,
  so the GPU is free for other sessions in between.
- `kokoro_gor.py` generates the Kokoro takes on the CPU.
- `whisper_kontroll.py` transcribes every take with faster-whisper small.en, as a listening check.
- `valj.py` scores the takes, picks one, applies the effects, sets the loudness and encodes.

### Licences

- **Orpheus TTS 3B** (`unsloth/orpheus-3b-0.1-ft`, with the SNAC 24 kHz codec) is Apache 2.0.
- **Kokoro-82M v1.0** (ONNX) is Apache 2.0.
- **faster-whisper** is only used for checking and is not shipped.

### Characters

| Id | Character | Model and voice | Effect |
|---|---|---|---|
| `santa` | Santa (player and santa bots) | Orpheus `leo` | Pitched down to 0.86 for a big jolly body, low boost, small room |
| `grums` | Grumsen, a grumpy green furry troll (original character) | Orpheus `dan` | Pitched down to 0.84, nasal mid boost, soft-clip gravel |
| `pepparkaka` | Gingerbread man | Kokoro `am_puck` | Sped up and pitched up ×1.5 (tiny and squeaky) |
| `klumpen` | Big snowman | Kokoro `am_michael`, speed 0.88 | Pitched down to 0.78, low boost, soft echo |
| `nisse` | Swedish elf, speaks gibberish | Orpheus `zoe` | Pitched up ×1.42, tempo ×1.2 (fast and high) |
| `krampus` | Horned folklore beast (kid-friendly) | Orpheus `leo` | Down a fifth, plus a quiet layer an octave down, grit and echo, with the `chains` effect rattling underneath |
| `frost` | The Ice Queen | Kokoro `bf_isabella`, speed 0.9 | Bright air, shimmer chorus, icy hall echo |
| `mor` | Mother Christmas | Orpheus `leah` | Pitched down to 0.9, slightly slower, gentle vibrato |
| `knackare` | Nutcracker soldier | Kokoro `bm_lewis`, speed 1.08 | Pitched up to 1.12, boxy band-pass, short wooden resonance |

**Northern Lights Glacier rivals (2026-12-15, `ai-ljud/santa-rost2`):**

| Id | Character | Model and voice | Effect |
|---|---|---|---|
| `isbjorn` | Polar bear | Kokoro `am_michael` for now (Orpheus takes come from GPU job #38) | Pitched down to 0.78, slower, low boost, soft echo |
| `uggla` | Snowy owl | Kokoro `bf_emma`, speed 0.92 | Pitched up to 1.04, airy presence, double echo |
| `alva` | Northern-lights fairy | Kokoro `af_bella` for now (Orpheus takes come from GPU job #38) | Pitched up to 1.22, chorus shimmer, echo |
| `frostjatte` | Frost giant (boss) | Kokoro `am_onyx`, speed 0.86 | Down to 0.7 plus a quiet layer an octave lower, low boost, long cave echo |

All 48 lines passed the Whisper check. Two are weaker but kept: `frostjatte-start-1` ("Fee, fi, frost" is heard as
"Phi Phi Frost") and `alva-tackle-2` (Kokoro cannot laugh, so "Boop! <laugh>" is just "Boop!"). When job #38 has
run, `ai-ljud/santa2_efter.sh` re-picks the voices with the Orpheus takes and encodes the glacier music and effects.

**Gingerbread Mountains rivals (2026-12-15, `ai-ljud/santa-rost3`, all Kokoro on the CPU):**

| Id | Character | Model and voice | Effect |
|---|---|---|---|
| `marsipan` | Marzipan pig | Kokoro `am_eric`, speed 0.9 | Pitched down to 0.9, warm low boost, small room |
| `polkagris` | Peppermint-stick racer | Kokoro `am_liam`, speed 1.1 | Pitched up to 1.14, crisp presence, short slap echo |
| `sockerfe` | Sugar fairy | Kokoro `af_sky`, speed 0.95 | Pitched up to 1.16, chorus shimmer, soft double echo |
| `kakkung` | Cookie King (boss) | Kokoro `bm_george`, speed 0.85 | Down to 0.74 plus a quiet layer an octave lower, throne-room echo |

Kokoro spelled "Hmph" and "Grr" as letters, so those lines say "Harrumph!" and "Argh!" instead. All 48 lines passed the
Whisper check. The music `candy.m4a` and the effects `heart`/`pig` come from GPU job #54 (`ai-ljud/santa3_*`).

### Picking the takes

We could not listen to the takes, so they were chosen by measurement:

- **Orpheus:** 2 takes per line (3 for the first Santa line), at temperature 0.65–0.75. Each take got a score from:
  - how close the Whisper transcript is to the text;
  - whether the duration is plausible for the text (syllables plus the length of laugh tags);
  - pauses inside the line longer than 0.4 s;
  - clipping.

  The best-scoring take was kept. Nisse's gibberish is scored on timing only.
- **Kokoro:** this model is deterministic, so each Kokoro character got one voice for all its lines, chosen by average
  score. "Brrr-illiant" is given as phonemes (`bˈɜːɹ ˈɪliənt`), because the text version spelled out the letters.

### Processing and encoding

- **Trimming and effects:** silence is cut, then the character's ffmpeg chain is applied.
- **Loudness:** K-weighted (BS.1770) to −16 LUFS, with a peak limiter at −1 dBFS.
- **Encoding:** AAC `.m4a`, 64 kbps, mono, 24 kHz.

That is 113 files, 1.55 MB in total. `js/audio.js` lists them in `VOICE`.

| File | Length | Model, voice | Take / seed | Line |
|---|---|---|---|---|
| santa-start-1 | 2.7 s | Orpheus 3B, `leo` | take 1, seed 45847 | Ho ho ho! Here comes Santa! |
| santa-start-2 | 1.65 s | Orpheus 3B, `leo` | take 2, seed 45861 | Ho ho ho! Let's ride! |
| santa-start-3 | 2.01 s | Orpheus 3B, `leo` | take 2, seed 45874 | Hold on to your hats! Ho ho! |
| santa-pass-1 | 1.58 s | Orpheus 3B, `leo` | take 1, seed 44300 | Make way, make way! |
| santa-pass-2 | 1.84 s | Orpheus 3B, `leo` | take 1, seed 44313 | Merry Christmas, slowpoke! |
| santa-pass-3 | 1.87 s | Orpheus 3B, `leo` | take 1, seed 44326 | <laugh> Ho ho ho! |
| santa-passed-1 | 1.63 s | Orpheus 3B, `leo` | take 2, seed 46914 | Oh ho? Not so fast! |
| santa-passed-2 | 1.33 s | Orpheus 3B, `leo` | take 1, seed 46926 | Hey! Wait for Santa! |
| santa-tackle-1 | 1.5 s | Orpheus 3B, `leo` | take 2, seed 46758 | Ho ho, coming through! |
| santa-tackle-2 | 1.04 s | Orpheus 3B, `leo` | take 1, seed 46770 | Special delivery! |
| santa-tackled-1 | 1.41 s | Orpheus 3B, `leo` | take 2, seed 48058 | Oof! My cookies! |
| santa-tackled-2 | 2.17 s | Orpheus 3B, `leo` | take 1, seed 48070 | Whoa ho ho! Easy there! |
| santa-win-1 | 2.94 s | Orpheus 3B, `leo` | take 1, seed 42935 | <laugh> Ho ho ho! Merry Christmas, everyone! |
| santa-win-2 | 2.79 s | Orpheus 3B, `leo` | take 2, seed 42949 | Ho ho ho! Santa wins! |
| santa-win-3 | 1.76 s | Orpheus 3B, `leo` | take 1, seed 42961 | <laugh> Ho ho ho ho ho! |
| santa-smart-1 | 1.22 s | Orpheus 3B, `leo` | take 1, seed 45756 | Ho ho, bonk! |
| santa-smart-2 | 2.81 s | Orpheus 3B, `leo` | take 2, seed 45770 | <laugh> Ho ho ho! Oopsie daisy! |
| grums-start-1 | 1.59 s | Orpheus 3B, `dan` | take 1, seed 46146 | Bah! Christmas! |
| grums-start-2 | 2.14 s | Orpheus 3B, `dan` | take 2, seed 46160 | Hmph. Let's get this over with. |
| grums-pass-1 | 1.07 s | Orpheus 3B, `dan` | take 1, seed 44599 | Out of my way! |
| grums-pass-2 | 1.82 s | Orpheus 3B, `dan` | take 1, seed 44612 | Hah! Eat my snow! |
| grums-passed-1 | 1.63 s | Orpheus 3B, `dan` | take 2, seed 47213 | Grr! No fair! |
| grums-passed-2 | 3.51 s | Orpheus 3B, `dan` | take 2, seed 47226 | <groan> Bah! Jingle-jangle nonsense! |
| grums-tackle-1 | 1.43 s | Orpheus 3B, `dan` | take 1, seed 47056 | Hah! Got you! |
| grums-tackle-2 | 1.43 s | Orpheus 3B, `dan` | take 2, seed 47070 | Hmph! Move it! |
| grums-tackled-1 | 2.78 s | Orpheus 3B, `dan` | take 2, seed 48357 | <groan> Ugh! My fur! |
| grums-tackled-2 | 1.4 s | Orpheus 3B, `dan` | take 1, seed 48369 | Hey! Watch it! |
| grums-win-1 | 3.66 s | Orpheus 3B, `dan` | take 2, seed 43235 | Hah! Christmas is cancelled! <laugh> |
| grums-win-2 | 2.16 s | Orpheus 3B, `dan` | take 1, seed 43247 | Who's grumpy now? Hah! |
| pepparkaka-start-1 | 1.06 s | Kokoro-82M, `am_puck` | deterministic | Run, run, as fast as you can! |
| pepparkaka-start-2 | 0.74 s | Kokoro-82M, `am_puck` | deterministic | Ready, set, crumbs! |
| pepparkaka-pass-1 | 0.61 s | Kokoro-82M, `am_puck` | deterministic | Can't catch me! |
| pepparkaka-pass-2 | 0.47 s | Kokoro-82M, `am_puck` | deterministic | Whee! Whee! |
| pepparkaka-passed-1 | 0.52 s | Kokoro-82M, `am_puck` | deterministic | Oh crumbs! |
| pepparkaka-passed-2 | 0.56 s | Kokoro-82M, `am_puck` | deterministic | Hey, no fair! |
| pepparkaka-tackle-1 | 0.56 s | Kokoro-82M, `am_puck` | deterministic | Bonk! Hee hee! |
| pepparkaka-tackle-2 | 0.67 s | Kokoro-82M, `am_puck` | deterministic | Gingerbread power! |
| pepparkaka-tackled-1 | 0.72 s | Kokoro-82M, `am_puck` | deterministic | Ow! My gumdrops! |
| pepparkaka-tackled-2 | 0.78 s | Kokoro-82M, `am_puck` | deterministic | Oh crumbs, I cracked! |
| pepparkaka-win-1 | 0.95 s | Kokoro-82M, `am_puck` | deterministic | I'm the gingerbread champion! |
| pepparkaka-win-2 | 0.73 s | Kokoro-82M, `am_puck` | deterministic | Can't catch me! Wheee! |
| klumpen-start-1 | 1.61 s | Kokoro-82M, `am_michael` | deterministic | Okay... here I go... |
| klumpen-start-2 | 1.6 s | Kokoro-82M, `am_michael` | deterministic | Snow time, let's go! |
| klumpen-pass-1 | 1.08 s | Kokoro-82M, `am_michael` | deterministic | Coming through... |
| klumpen-pass-2 | 1.71 s | Kokoro-82M, `am_michael` | deterministic | Excuse me, big snowman! |
| klumpen-passed-1 | 1.43 s | Kokoro-82M, `am_michael` | deterministic | Huh? Where did they go? |
| klumpen-passed-2 | 1.09 s | Kokoro-82M, `am_michael` | deterministic | Oh. Bye-bye! |
| klumpen-tackle-1 | 1.05 s | Kokoro-82M, `am_michael` | deterministic | Bump! Sorry! |
| klumpen-tackle-2 | 1.31 s | Kokoro-82M, `am_michael` | deterministic | Oopsie... big hug! |
| klumpen-tackled-1 | 1.08 s | Kokoro-82M, `am_michael` | deterministic | Ouch! Oof! |
| klumpen-tackled-2 | 1.48 s | Kokoro-82M, `am_michael` | deterministic | Oh no... my carrot! |
| klumpen-win-1 | 1.06 s | Kokoro-82M, `am_michael` | deterministic | Brrr-illiant! |
| klumpen-win-2 | 1.15 s | Kokoro-82M, `am_michael` | deterministic | I won? Yay! |
| nisse-start-1 | 1.62 s | Orpheus 3B, `zoe` | take 1, seed 45990 | Nippa-tipp! Tomte-tomte, go go go! |
| nisse-start-2 | 1.54 s | Orpheus 3B, `zoe` | take 1, seed 46003 | Hihihi! Trollo-pollo! |
| nisse-pass-1 | 1.81 s | Orpheus 3B, `zoe` | take 1, seed 44443 | Nippa-tipp, nippa-tapp! Hihihi! |
| nisse-pass-2 | 1.27 s | Orpheus 3B, `zoe` | take 1, seed 44456 | Trollo-pollo, bye-bye-lo! |
| nisse-passed-1 | 0.9 s | Orpheus 3B, `zoe` | take 1, seed 47056 | Hmpf! Grummel-snummel! |
| nisse-passed-2 | 1.72 s | Orpheus 3B, `zoe` | take 2, seed 47070 | Nej nej nej! Skrumpa-dumpa! |
| nisse-tackle-1 | 1.64 s | Orpheus 3B, `zoe` | take 2, seed 46901 | Pippeli-pow! Hihi! |
| nisse-tackle-2 | 0.98 s | Orpheus 3B, `zoe` | take 1, seed 46913 | Boinka-doinka! |
| nisse-tackled-1 | 2.45 s | Orpheus 3B, `zoe` | take 2, seed 48201 | Oj oj oj! Huppsan-tuppsan! |
| nisse-tackled-2 | 1.07 s | Orpheus 3B, `zoe` | take 1, seed 48213 | Eeek! Flippa-floppa! |
| nisse-win-1 | 2.63 s | Orpheus 3B, `zoe` | take 2, seed 43079 | Nisse-nisse numero uno! Hihihi! |
| nisse-win-2 | 1.56 s | Orpheus 3B, `zoe` | take 1, seed 43091 | Jippi-jippi-jaa! Tomte-tipp! |
| krampus-start-1 | 1.69 s | Orpheus 3B, `leo` | take 1, seed 48915 | Hrrrah! Who's been naughty? |
| krampus-start-2 | 2.44 s | Orpheus 3B, `leo` | take 2, seed 48929 | Krampus is coming! Heh heh heh. |
| krampus-pass-1 | 0.9 s | Orpheus 3B, `leo` | take 1, seed 47368 | Naughty list! |
| krampus-pass-2 | 1.69 s | Orpheus 3B, `leo` | take 1, seed 47381 | Hrrrah! Too slow! |
| krampus-passed-1 | 1.93 s | Orpheus 3B, `leo` | take 2, seed 49982 | Grrr! Come back here! |
| krampus-passed-2 | 1.06 s | Orpheus 3B, `leo` | take 2, seed 49995 | Hrrm! Lucky you! |
| krampus-tackle-1 | 1.44 s | Orpheus 3B, `leo` | take 1, seed 49825 | Gotcha! Naughty list! |
| krampus-tackle-2 | 1.84 s | Orpheus 3B, `leo` | take 1, seed 49838 | Hrrah! Into the snow! |
| krampus-tackled-1 | 1.63 s | Orpheus 3B, `leo` | take 1, seed 51125 | Grrargh! My horns! |
| krampus-tackled-2 | 1.6 s | Orpheus 3B, `leo` | take 2, seed 51139 | Hrrmph! Rude! |
| krampus-win-1 | 3.54 s | Orpheus 3B, `leo` | take 1, seed 46003 | <laugh> Hrrah hah hah! Naughty wins! |
| krampus-win-2 | 1.65 s | Orpheus 3B, `leo` | take 1, seed 46016 | Who's naughty now? <laugh> |
| frost-start-1 | 1.8 s | Kokoro-82M, `bf_isabella` | deterministic | Let it snow, darlings. |
| frost-start-2 | 1.69 s | Kokoro-82M, `bf_isabella` | deterministic | Do try to keep up. |
| frost-pass-1 | 1.65 s | Kokoro-82M, `bf_isabella` | deterministic | Too slow, darling. |
| frost-pass-2 | 1.48 s | Kokoro-82M, `bf_isabella` | deterministic | Ice to meet you! |
| frost-passed-1 | 1.27 s | Kokoro-82M, `bf_isabella` | deterministic | How chilling. |
| frost-passed-2 | 1.59 s | Kokoro-82M, `bf_isabella` | deterministic | Well, that's frosty. |
| frost-tackle-1 | 1.61 s | Kokoro-82M, `bf_isabella` | deterministic | Chill out, darling. |
| frost-tackle-2 | 1.03 s | Kokoro-82M, `bf_isabella` | deterministic | Freeze! |
| frost-tackled-1 | 1.2 s | Kokoro-82M, `bf_isabella` | deterministic | How rude! |
| frost-tackled-2 | 1.29 s | Kokoro-82M, `bf_isabella` | deterministic | My crown! |
| frost-win-1 | 1.44 s | Kokoro-82M, `bf_isabella` | deterministic | Cool as ice. |
| frost-win-2 | 2.23 s | Kokoro-82M, `bf_isabella` | deterministic | Winter always wins, darling. |
| mor-start-1 | 2.74 s | Orpheus 3B, `leah` | take 1, seed 43234 | Bundle up, dears! Here we go! |
| mor-start-2 | 1.59 s | Orpheus 3B, `leah` | take 1, seed 43247 | Oh, this will be fun! |
| mor-pass-1 | 1.26 s | Orpheus 3B, `leah` | take 1, seed 41687 | Coming through, dear! |
| mor-pass-2 | 2.87 s | Orpheus 3B, `leah` | take 1, seed 41700 | Excuse me, sweetie! <chuckle> |
| mor-passed-1 | 0.86 s | Orpheus 3B, `leah` | take 1, seed 44300 | Oh my! |
| mor-passed-2 | 1.75 s | Orpheus 3B, `leah` | take 1, seed 44313 | Goodness, you're quick! |
| mor-tackle-1 | 2.09 s | Orpheus 3B, `leah` | take 1, seed 44144 | Oopsie, dear! <chuckle> |
| mor-tackle-2 | 1.2 s | Orpheus 3B, `leah` | take 1, seed 44157 | Sorry, sweetie! |
| mor-tackled-1 | 1.9 s | Orpheus 3B, `leah` | take 2, seed 45445 | Oh my! My knitting! |
| mor-tackled-2 | 1.44 s | Orpheus 3B, `leah` | take 1, seed 45457 | Goodness gracious! |
| mor-win-1 | 1.85 s | Orpheus 3B, `leah` | take 1, seed 40322 | Cookies for the winner! <chuckle> |
| mor-win-2 | 1.7 s | Orpheus 3B, `leah` | take 1, seed 40335 | Hot cocoa for everyone! |
| knackare-start-1 | 1.75 s | Kokoro-82M, `bm_lewis` | deterministic | Attention! Forward, march! |
| knackare-start-2 | 1.29 s | Kokoro-82M, `bm_lewis` | deterministic | Ready! Aim! Sled! |
| knackare-pass-1 | 1.31 s | Kokoro-82M, `bm_lewis` | deterministic | Left, right, left! |
| knackare-pass-2 | 1.34 s | Kokoro-82M, `bm_lewis` | deterministic | Make way for the guard! |
| knackare-passed-1 | 1.27 s | Kokoro-82M, `bm_lewis` | deterministic | Halt! Halt, I say! |
| knackare-passed-2 | 1.79 s | Kokoro-82M, `bm_lewis` | deterministic | Retreat! Er... advance! |
| knackare-tackle-1 | 1.42 s | Kokoro-82M, `bm_lewis` | deterministic | Clack clack! Charge! |
| knackare-tackle-2 | 1.18 s | Kokoro-82M, `bm_lewis` | deterministic | Attention! Ha! |
| knackare-tackled-1 | 1.05 s | Kokoro-82M, `bm_lewis` | deterministic | Clack! My jaw! |
| knackare-tackled-2 | 1.06 s | Kokoro-82M, `bm_lewis` | deterministic | Soldier down! |
| knackare-win-1 | 1.92 s | Kokoro-82M, `bm_lewis` | deterministic | Mission complete! Clack clack! |
| knackare-win-2 | 1.29 s | Kokoro-82M, `bm_lewis` | deterministic | Victory! At ease! |

## Music (`music/`)

Both tracks are ACE-Step v1 3.5B with `lyrics="[instrumental]"`, 60 steps, Euler scheduler and APG guidance 15. The melodies are the
model's own; no existing song or melody was named in the prompts. Two seeds were made of each track and the more even
one kept.

- **Loop points:** the loop length is a whole number of beat-periods, estimated from onsets. The seam is aligned on onset phase
  (to ±½ beat) and closed with a 1 s equal-power crossfade.
- **Encoding:** AAC 128 kbps, stereo.

| File | Seed | Generated | Loop | Prompt |
|---|---|---|---|---|
| menu | 14556 | 90 s | 0.00–69.19 s (69 s) | instrumental, festive Christmas, video game soundtrack, sleigh bells, original melody, joyful, high quality, cosy winter menu theme, warm and magical, glockenspiel lead melody, celesta, pizzicato strings, soft acoustic piano, light brushed drums, upright bass, F major, 100 bpm, snowy cabin, gentle swing, loopable |
| race | 13750 | 120 s | 3.98–97.76 s (94 s) | instrumental, festive Christmas, video game soundtrack, sleigh bells, original melody, joyful, high quality, energetic Christmas rock, upbeat pop punk, racing game music, driving electric guitars, punchy rock drums, bass guitar, bright glockenspiel and synth lead melody, E major, 150 bpm, fast, exciting downhill race, loopable |

## Playback

`js/audio.js` plays everything through Web Audio. Files are fetched by relative path and decoded after `unlock()`, and
each sound has a synthesized fallback until its file has loaded or if it fails to load. The total size is about 4.8 MB:

- 0.59 MB of effects (0.20 MB of them from round 2)
- 1.55 MB of voices
- 2.6 MB of music

Voices are played with `say(char, kind, {pan, vol, force})`:

- Only one voice plays at a time.
- There is at least 1.8 s between lines, and 5 s per character.
- They can be switched off with `setVoices(false)`, which is stored in `localStorage` as `santasurfer.voices`.
- A character's lines load the first time it speaks, or earlier with `preloadVoices([...])`. Santa's lines load after the menu music.
