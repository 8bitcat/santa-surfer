// App Store-bilderna på många språk parallellt: node tools/storebilder-alla.mjs <språk,…> [samtidigt=4]
// Edge hänger ibland i browser.close() när allt redan är taget, så varje barn stängs när det skrivit alla sex bilderna.
import { spawn, execFileSync } from 'child_process'; import fs from 'fs';
const [L, N = '4'] = process.argv.slice(2), PORT = 21000 + process.pid % 20000;
const srv = spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { stdio: 'ignore' });
const ko = L.split(',').flatMap((l) => l.includes('/') ? [l.split('/')] : [[l, 'iphone'], [l, 'ipad']]), fel = [];
const kor = ([l, e], forsok = 1) => new Promise((klar) => {
  const c = spawn(process.execPath, ['tools/storebilder.mjs', l, e], { env: { ...process.env, BASE: `http://localhost:${PORT}/` } }); let ut = '', slut = false;
  const stang = (ok) => { if (slut) return; slut = true; clearTimeout(t); try { execFileSync('taskkill', ['/PID', String(c.pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* redan stängd */ }
    if (!ok && forsok < 3) { console.log(`${l}/${e}: försök ${forsok + 1}`); return kor([l, e], forsok + 1).then(klar); }
    console.log(`${ok ? '✓' : '✗'} ${l}/${e}`); if (!ok) fel.push(`${l}/${e}: ${ut.slice(-300)}`); klar(); };
  const t = setTimeout(() => stang(false), 300000);
  c.stdout.on('data', (d) => { ut += d; if ([1, 2, 3, 4, 5, 6].every((n) => ut.includes(`${l}/${e}-${n}`))) setTimeout(() => stang(!/ingen volt|FEL/.test(ut)), 3000); });
  c.stderr.on('data', (d) => { ut += d; }); c.on('exit', () => stang(/inga fel/.test(ut)));
});
await Promise.all(Array.from({ length: +N }, async () => { while (ko.length) await kor(ko.shift()); }));
srv.kill(); console.log(fel.length ? 'FEL\n' + fel.join('\n') : 'ALLA KLARA'); process.exit(fel.length ? 1 : 0);
