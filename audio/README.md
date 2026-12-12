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
each sound has a synthesized fallback until its file has loaded or if it fails to load. The total size is about 3.0 MB:
0.39 MB of effects and 2.6 MB of music.
