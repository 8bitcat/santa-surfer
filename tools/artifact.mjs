// Gör artifact.html av index.html: samma innehåll utan doctype/html/head/body (claude.ai-artefakten lägger själv ramen).
import fs from 'node:fs';
let h = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
h = h.replace(/<!doctype html>\s*/i, '').replace(/<\/?html[^>]*>\s*/gi, '').replace(/<\/?head>\s*/gi, '').replace(/<\/?body>\s*/gi, '')
  .replace(/<meta charset[^>]*>\s*/i, '').replace(/<meta name="viewport"[^>]*>\s*/i, '')
  .replace('<title>Santa Surfer</title>', '<title>Santa Surfer</title>\n<meta name="claude:search" content="Santa Surfer is a 3D sledding race game. Santa drops from a ski-jump start tower, steers down a snowy valley, collects presents, hits boost pads and does flips in the air while racing three computer Santas. Between runs you upgrade the start hill, the sled and your income, and unlock new levels and Santa suits. Similar to endless snow runner and downhill sled games.">\n<meta name="claude:viewport-fit-sides" content="cover">');
fs.writeFileSync(new URL('../artifact.html', import.meta.url), h);
console.log('artifact.html', h.length, 'tecken');
