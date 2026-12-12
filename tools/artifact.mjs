// Gör artifact.html av index.html: samma innehåll utan doctype/html/head/body (claude.ai-artefakten lägger själv ramen).
// Artefakten kan inte lämna ut .m4a, så alla ljud packas som base64 i audio-pack.js (läses av load() i audio.js).
import fs from 'node:fs';
import path from 'node:path';
const root = new URL('..', import.meta.url);
let h = fs.readFileSync(new URL('index.html', root), 'utf8');
h = h.replace(/<!doctype html>\s*/i, '').replace(/<\/?html[^>]*>\s*/gi, '').replace(/<\/?head>\s*/gi, '').replace(/<\/?body>\s*/gi, '')
  .replace(/<meta charset[^>]*>\s*/i, '').replace(/<meta name="viewport"[^>]*>\s*/i, '')
  .replace('<title>Santa Surfer</title>', '<title>Santa Surfer</title>\n<meta name="claude:search" content="Santa Surfer is a 3D sledding race game. Santa drops from a ski-jump start tower, steers down a snowy valley, collects presents, hits boost pads and does flips in the air while racing three computer Santas. Between runs you upgrade the start hill, the sled and your income, and unlock new levels and Santa suits. Similar to endless snow runner and downhill sled games.">\n<meta name="claude:viewport-fit-sides" content="cover">\n<script src="audio-pack.js"></script>');
fs.writeFileSync(new URL('artifact.html', root), h);
console.log('artifact.html', h.length, 'tecken');

const pack = {};
for (const dir of ['sfx', 'voice', 'music']) {
  const abs = path.join(new URL('audio', root).pathname.replace(/^\/([A-Z]:)/, '$1'), dir);
  for (const f of fs.readdirSync(abs).filter((f) => f.endsWith('.m4a'))) pack[`audio/${dir}/${f}`] = fs.readFileSync(path.join(abs, f)).toString('base64');
}
const js = 'globalThis.__SS_AUDIO=' + JSON.stringify(pack) + ';\n';
fs.writeFileSync(new URL('audio-pack.js', root), js);
console.log('audio-pack.js', Object.keys(pack).length, 'filer,', (js.length / 1e6).toFixed(1), 'MB');
