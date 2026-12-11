// Ljud och musik: filer gjorda med vår lokala AI (Stable Audio Open + ACE-Step, se audio/README.md),
// spelade med Web Audio. Laddas i bakgrunden efter unlock(); tills en fil finns (eller om den inte går att
// ladda) spelas den gamla syntetiserade versionen. Carls regel: inga köpta ljud, inget från molnet.
let ac, master, sfxBus, musicBus, windG, windF, windNoise;
export let muted = false;
export let musicMuted = false;
const MASTER = 0.8, MUSIC = 0.32;
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : MASTER, ac.currentTime, 0.03); }
export function setMusicMuted(m) { musicMuted = m; if (musicBus) musicBus.gain.setTargetAtTime(m ? 0 : MUSIC, ac.currentTime, 0.1); }

// ---- filer -------------------------------------------------------------------------------------
// namn: [filer (slumpas om flera), volym]
const SFX = {
  gift: [['gift'], 0.5], gold: [['gold'], 0.6], hit: [['hit', 'hit2'], 0.7], crash: [['crash'], 0.7],
  boost: [['boost'], 0.55], jump: [['jump'], 0.45], land: [['land', 'land2'], 0.45], flip: [['flip'], 0.4],
  launch: [['launch'], 0.55], count: [['count'], 0.5], go: [['go'], 0.6], finish: [['finish'], 0.6],
  buy: [['buy'], 0.5], no: [['no'], 0.5], click: [['click'], 0.4],
  train: [['train'], 0.55], tackle: [['tackle'], 0.65], bell: [['bell'], 0.5], bump: [['moguls'], 0.45],
};
const LOOPS = ['wind', 'runners', 'drift', 'chug'];
const SONGS = ['menu', 'race'];
const buf = {};            // fil → AudioBuffer (null = gick inte att ladda)
const pending = {};        // fil → Promise
const url = (p) => new URL(p, document.baseURI).href;

function decode(ab) {      // Safari äldre än 14.1 har bara callback-varianten
  return new Promise((res, rej) => { const p = ac.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
}
function load(file, path) {
  if (file in buf) return Promise.resolve(buf[file]);
  if (pending[file]) return pending[file];
  return (pending[file] = fetch(url(path)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(decode).then((b) => (buf[file] = b)).catch(() => (buf[file] = null)));
}
const sfxPath = (f) => `audio/sfx/${f}.m4a`;
function preload() {
  // slingorna först (hörs hela loppet), sedan effekterna, sist menymusiken; inget av det blockerar starten
  LOOPS.forEach((f) => load(f, sfxPath(f)).then((b) => b && setLoop(f, b)));
  const files = [...new Set(Object.values(SFX).flatMap(([f]) => f))];
  files.reduce((p, f) => p.then(() => load(f, sfxPath(f))), Promise.resolve())
    .then(() => load('m_menu', 'audio/music/menu.m4a'));
}

// ---- grund -------------------------------------------------------------------------------------
export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ac.createGain(); master.gain.value = muted ? 0 : MASTER; master.connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.connect(master);
  musicBus = ac.createGain(); musicBus.gain.value = musicMuted ? 0 : MUSIC; musicBus.connect(master);
  // reservvind (brus) tills vindfilen är laddad
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  windNoise = ac.createBufferSource(); windNoise.buffer = nb; windNoise.loop = true;
  windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 500; windF.Q.value = 0.7;
  windG = ac.createGain(); windG.gain.value = 0; windNoise.connect(windF).connect(windG).connect(sfxBus); windNoise.start();
  // reservslingor för snöspray och tåget tills filerna finns
  setLoop('drift', synthBuf(1, (i, sr) => (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / sr * 2 * Math.PI * 3)), 4000));
  setLoop('chug', synthBuf(1, (i, sr) => { const p = (i / sr * 4) % 1; return (Math.random() * 2 - 1) * Math.exp(-p * 9); }, 900));
  preload();
  if (want !== undefined) { const w = want; want = undefined; music(w); }
}

// ---- vind + medar --------------------------------------------------------------------------------
const loop = {};           // namn → {src, g}
function trimLoop(src, b) { // AAC kan ha tystnad i början/slutet; hoppa över den så att slingan inte klickar
  const x = b.getChannelData(0), eps = 1e-4; let a = 0, e = x.length - 1;
  while (a < e && Math.abs(x[a]) < eps) a++; while (e > a && Math.abs(x[e]) < eps) e--;
  if (e - a > b.sampleRate) { src.loopStart = a / b.sampleRate; src.loopEnd = (e + 1) / b.sampleRate; }
  return src.loopStart;
}
function synthBuf(sec, fn, lowpass) {   // reservslinga: brus genom ett enkelt lågpass, bakat i en buffert
  const sr = ac.sampleRate, b = ac.createBuffer(1, sr * sec, sr), x = b.getChannelData(0), a = Math.exp(-2 * Math.PI * lowpass / sr);
  let y = 0; for (let i = 0; i < x.length; i++) { y = a * y + (1 - a) * fn(i, sr); x[i] = y * 2.5; }
  b.synth = true; return b;
}
function setLoop(n, b) {     // byter slingans buffert utan att ändra dess volymreglage
  const L = loop[n] || (loop[n] = { g: ac.createGain() });
  if (!L.src) { L.g.gain.value = 0; L.g.connect(sfxBus); } else { const o = L.src; try { o.stop(ac.currentTime + 0.05); } catch { } }
  const src = ac.createBufferSource(); src.buffer = b; src.loop = true; src.connect(L.g);
  src.start(0, b.synth ? 0 : trimLoop(src, b)); L.src = src; L.synth = !!b.synth;
  if (n === 'wind' && windNoise) { windG.gain.setTargetAtTime(0, ac.currentTime, 0.05); try { windNoise.stop(ac.currentTime + 0.3); } catch { } windNoise = null; }
}
// Slingor som spelet styr varje bildruta, som wind(): 0 = tyst, 1 = fullt.
export function drift(x) {   // snöspray när släden glider sidledes
  const L = loop.drift; if (!L) return; const k = Math.min(1, Math.max(0, x || 0)), t = ac.currentTime;
  L.g.gain.setTargetAtTime(k * (L.synth ? 0.12 : 0.45), t, 0.06); L.src.playbackRate.setTargetAtTime(0.85 + 0.3 * k, t, 0.1);
}
export function chug(x) {    // ångloket; volymen (t.ex. efter avstånd) sätter spelet
  const L = loop.chug; if (!L) return; const k = Math.min(1, Math.max(0, x || 0));
  L.g.gain.setTargetAtTime(k * (L.synth ? 0.25 : 0.6), ac.currentTime, 0.1);
}
export function wind(v, air) {
  if (!ac) return; const t = ac.currentTime, k = Math.min(1, Math.max(0, v) / 40);
  if (loop.wind) {
    loop.wind.g.gain.setTargetAtTime(k * k * (air ? 0.55 : 0.4), t, 0.12);
    loop.wind.src.playbackRate.setTargetAtTime(0.75 + 0.45 * k + (air ? 0.12 : 0), t, 0.2);
  } else if (windNoise) {
    windG.gain.setTargetAtTime(k * (air ? 0.1 : 0.2), t, 0.1); windF.frequency.setTargetAtTime(300 + k * 1200 + (air ? 600 : 0), t, 0.1);
  }
  if (loop.runners) {   // medarna hörs bara på snön, aldrig i luften
    loop.runners.g.gain.setTargetAtTime(air ? 0 : Math.min(1, v / 8) * (0.25 + 0.3 * k), t, air ? 0.04 : 0.08);
    loop.runners.src.playbackRate.setTargetAtTime(0.7 + 0.6 * k, t, 0.15);
  }
}

// ---- effekter ------------------------------------------------------------------------------------
const last = {};
function play(name, rate = 1, vol = 1) {     // true om filen spelades, annars ska reserven ta över
  if (!ac || !(name in SFX)) return false;
  const [files, base] = SFX[name], f = files[(Math.random() * files.length) | 0];
  const b = buf[f] || buf[files[0]]; if (!b) return false;
  if (muted) return true;
  const now = ac.currentTime; if (last[name] && now - last[name] < 0.035) return true; last[name] = now;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = base * vol;
  s.connect(g).connect(sfxBus); s.start(); return true;
}
const jitter = (a = 0.04) => 1 + (Math.random() * 2 - 1) * a;

// syntetiserad reserv (den gamla ljudbilden); pull har ingen fil
function tone(f, d = 0.12, type = 'sine', vol = 0.25, when = 0, slide = 0) {
  if (!ac || muted) return; const t0 = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t0 + d);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + d); o.connect(g).connect(sfxBus); o.start(t0); o.stop(t0 + d + 0.02);
}
function noise(d = 0.2, vol = 0.3, f = 800) {
  if (!ac || muted) return; const t0 = ac.currentTime, b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length);
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; fl.type = 'lowpass'; fl.frequency.value = f; g.gain.value = vol; s.connect(fl).connect(g).connect(sfxBus); s.start(t0);
}
const synth = {
  gift: (n = 0) => { const f = 880 * Math.pow(2, (n % 5) / 12); tone(f, 0.09, 'triangle', 0.18); tone(f * 1.5, 0.12, 'sine', 0.12, 0.05); },
  gold: () => [0, 4, 7, 12].forEach((s, i) => tone(660 * Math.pow(2, s / 12), 0.14, 'triangle', 0.2, i * 0.05)),
  hit: () => { noise(0.3, 0.5, 600); tone(120, 0.2, 'square', 0.15, 0, 0.5); },
  crash: () => { noise(0.5, 0.5, 400); tone(200, 0.4, 'sawtooth', 0.12, 0, 0.3); },
  boost: () => { tone(300, 0.35, 'sawtooth', 0.12, 0, 3); noise(0.3, 0.15, 3000); },
  jump: () => tone(400, 0.15, 'triangle', 0.15, 0, 1.8),
  land: () => noise(0.15, 0.3, 500),
  flip: (n) => [0, 4, 7, 12, 16].slice(0, 2 + n).forEach((s, i) => tone(523 * Math.pow(2, s / 12), 0.12, 'square', 0.1, i * 0.06)),
  pull: (k) => tone(200 + k * 300, 0.05, 'triangle', 0.06),
  launch: () => { tone(180, 0.4, 'triangle', 0.25, 0, 3); noise(0.3, 0.2, 1500); },
  count: (go) => tone(go ? 880 : 440, go ? 0.4 : 0.18, 'square', 0.12),
  finish: () => [0, 4, 7, 12, 7, 12].forEach((s, i) => tone(523 * Math.pow(2, s / 12), 0.2, 'triangle', 0.2, i * 0.11)),
  buy: () => { tone(660, 0.08, 'square', 0.12); tone(990, 0.15, 'square', 0.12, 0.07); },
  no: () => tone(160, 0.18, 'square', 0.12),
  click: () => tone(700, 0.05, 'triangle', 0.1),
  train: () => [0, 0.42].forEach((w) => { tone(587, 0.32, 'triangle', 0.14, w); tone(740, 0.32, 'triangle', 0.1, w); tone(880, 0.32, 'sine', 0.08, w); }),
  tackle: () => { noise(0.18, 0.45, 450); tone(140, 0.14, 'sine', 0.3, 0, 0.6); },
  bell: () => [0, 0.06, 0.13, 0.19, 0.26].forEach((w, i) => tone(2100 + (i % 2) * 450, 0.12, 'triangle', 0.07, w)),
  bump: () => tone(110, 0.14, 'sine', 0.25, 0, 0.7),
};

const STEG = [0, 2, 4, 7, 9, 12, 14, 16];   // gåvokombo klättrar i en durpentaton
export const sfx = {
  gift: (n = 0) => play('gift', Math.pow(2, STEG[n % STEG.length] / 12)) || synth.gift(n),
  gold: () => play('gold') || synth.gold(),
  hit: () => play('hit', jitter()) || synth.hit(),
  crash: () => play('crash', jitter(0.03)) || synth.crash(),
  boost: () => play('boost') || synth.boost(),
  jump: () => play('jump', jitter(0.05)) || synth.jump(),
  land: () => play('land', jitter(0.06)) || synth.land(),
  flip: (n = 1) => {
    if (!play('flip', 1 + 0.07 * Math.min(4, Math.max(0, n - 1)))) return synth.flip(n);
    if (n >= 2) play('gift', Math.pow(2, (7 + 2 * Math.min(n, 5)) / 12), 0.6);   // gnistra för dubbla och fler
  },
  pull: (k) => synth.pull(k),
  launch: () => play('launch') || synth.launch(),
  count: (go) => play(go ? 'go' : 'count') || synth.count(go),
  finish: () => play('finish') || synth.finish(),
  buy: () => play('buy') || synth.buy(),
  no: () => play('no') || synth.no(),
  click: () => play('click', jitter(0.03)) || synth.click(),
  train: () => play('train') || synth.train(),                 // ångvisslan, toot-toot
  tackle: () => play('tackle', jitter(0.06)) || synth.tackle(), // tomte knuffar tomte
  bell: () => play('bell', jitter(0.03)) || synth.bell(),       // bjällror, renar över banan
  bump: () => play('bump', jitter(0.08)) || synth.bump(),       // puckel i backen
};

// ---- musik ---------------------------------------------------------------------------------------
let want;                  // önskad låt innan unlock() (undefined = ingen önskan)
let cur = null, curName = null, token = 0;
const FADE = 1.2;
export function music(name) {
  if (name && !SONGS.includes(name)) name = null;
  if (!ac) { want = name || null; return; }
  if (name === curName) return;
  curName = name; const my = ++token, t = ac.currentTime;
  if (cur) { const o = cur; o.g.gain.cancelScheduledValues(t); o.g.gain.setValueAtTime(o.g.gain.value, t); o.g.gain.linearRampToValueAtTime(0, t + FADE); try { o.src.stop(t + FADE + 0.05); } catch { } cur = null; }
  if (!name) return;
  load('m_' + name, `audio/music/${name}.m4a`).then((b) => {
    if (!b || my !== token) return;
    const src = ac.createBufferSource(), g = ac.createGain(), t0 = ac.currentTime; src.buffer = b; src.loop = true;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + FADE);
    src.connect(g).connect(musicBus); src.start(t0, trimLoop(src, b)); cur = { src, g };
  });
}
